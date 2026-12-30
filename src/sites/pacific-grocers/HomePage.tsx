import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { type Answer } from "./answer";
import { Shelf, type TagState } from "./Shelf";
import { Answered, WhichOnes, WritingLine } from "./Tag";
import { askFor, askForAnother, type AskDraft } from "./ask";
import { BRANCHES, BRAND_GROUPS, CONTACT, EXPORT_ISLANDS, formatList, SHOW_GUESS, telHref, type PublishedItem } from "./data";
import { useWarehouseStatus } from "./hours";
import { callsSaipan } from "./places";
import { isOnlyClose, photoFits, shelfIsBare } from "./photo";
import { loadReading, reading, UNREAD, useReading } from "./reading";
import { BrandMark, Stack } from "./Pack";
import { COUNTS } from "./sizes";
import { useHeard, useSettled } from "./useSettled";
import { WarehouseFallback } from "./WarehouseFallback";

const BASE = "/pacific-grocers";

/** How each brand's featured items stand on its shelf, top one first. */
const STACKS: Record<PublishedItem["brand"], string[][]> = {
  Armour: [
    ["armour-treet", "armour-premium-luncheon"],
    ["armour-vienna-chicken", "armour-vienna-original"],
    ["armour-potted-meat", "armour-beef-stew"],
  ],
  AriZona: [["arizona-fruit-punch"], ["arizona-watermelon"], ["arizona-mucho-mango"], ["arizona-golden-bear"]],
  Clorox: [["clorox-toilet-bowl-bleach"]],
};
/** A few they can put on the shelf with one tap. Each is written on the tag for them, as if they'd typed it. */
const PICKS = ["Treet", "Beef Stew", "Mucho Mango"];

/** Said over the names of two or more, in place of the same words under the line. */
const FEATURED = "We’ve featured these";
/** The line they wrote on finishes it: "Two items" vienna, "You asked" do you deliver to Yigo. It never says more than that. */
function headingFor(state: TagState, answer: Answer, written: string): string {
  if (state === "found") return "Is this it?";
  if (state === "many" && answer.kind === "many") return answer.asks === 1 ? `${COUNTS[answer.items.length] ?? answer.items.length} items` : FEATURED;
  if (state === "closest" && answer.kind === "closest" && !answer.said) return answer.also.length + answer.missed.length > 0 ? "Some of these" : !answer.exact ? "The closest" : answer.items.length > 1 ? FEATURED : "Is this it?";
  if (state === "closest" || (state === "asking" && reading().isQuestion(written))) return "You asked";
  return "What ran out?";
}

/** Kept while the site is open, so Back from another page finds the tag as it was left. */
let lastWritten = "";

function stateFor(answer: Answer, arrived: boolean): TagState {
  if (answer.kind === "writing") return "writing";
  if (answer.kind === "question") return "asking";
  if (!arrived) return "looking";
  return answer.kind;
}

export function HomePage({ onAsk }: { onAsk: (draft: AskDraft) => void }) {
  const [written, setWritten] = useState(lastWritten);
  const [focused, setFocused] = useState(false);
  const read = useReading(focused || written !== "");
  const { answerTo, askLabel, opened, pictureFor, refuses, rulesOut, sameAnswer, spokenFor, stillTrue, wordsFor } = read;
  const status = useWarehouseStatus();
  const navigate = useNavigate();

  const wanted = written.trim();
  // A tap on one of ours is a whole answer, so there's no pause to wait out.
  const [tapped, setTapped] = useState("");
  const heard = useHeard(wanted, tapped);
  const rested = useSettled(wanted, 1500) === wanted;
  // Our guess at a sentence we weren't sure of comes out only on a tap, and only for those words.
  const [openFor, setOpenFor] = useState("");
  if (openFor && openFor !== wanted) setOpenFor("");
  // What they said to "Do you want bleach and Treet, or no bleach and Treet?", for those words only.
  const [picked, setPicked] = useState({ words: "", wants: false });
  const wants = picked.words !== "" && picked.words === heard ? picked.wants : undefined;
  const settled = useMemo(() => opened(answerTo(heard, rested && heard === wanted, wants), openFor === heard), [answerTo, opened, heard, wanted, rested, openFor, wants]);
  const next = "items" in settled && photoFits(settled, heard) ? pictureFor(settled.items) : null;
  const likely = useMemo(() => {
    if (next || wanted.length < 3) return next;
    const now = answerTo(wanted);
    return pictureFor("items" in now ? now.items : now.kind === "writing" ? now.likely : []);
  }, [answerTo, pictureFor, next, wanted]);
  const [arrived, setArrived] = useState<string[]>([]);
  const onArrive = useCallback((id: string) => setArrived((ids) => (ids.includes(id) ? ids : [...ids, id])), []);

  // What's on the shelf stays only while it still answers the line as it stands, letter by letter. The next
  // thing comes out once there's a pause and its picture is ready.
  const [held, setHeld] = useState<{ text: string; answer: Answer } | null>(null);
  const ready = heard !== "" && settled.kind !== "writing" && (next === null || arrived.includes(next));
  if (!wanted) {
    if (held) setHeld(null);
  } else if (ready && (held?.text !== heard || !sameAnswer(held.answer, settled))) setHeld({ text: heard, answer: settled });
  const stands = useMemo(() => held && (held.text === wanted ? held.answer : stillTrue(held.answer, wanted)), [stillTrue, held, wanted]);
  const answer: Answer = stands ?? (heard === wanted ? settled : { kind: "writing", likely: [] });
  const picture = "items" in answer && photoFits(answer, wanted) ? pictureFor(answer.items) : null;
  const state: TagState = wanted ? stateFor(answer, picture === null || arrived.includes(picture)) : "empty";
  const spoken = useSettled(state === "found" || state === "many" || state === "closest" || state === "asking" ? spokenFor(answer, heard) : "", 150);
  const heading = state === "closest" && picture === null ? "You asked" : state === "found" && isOnlyClose(answer, wanted) ? "The closest" : headingFor(state, answer, wanted);
  const words = wordsFor(answer);
  const said = heading === FEATURED ? { ...words, before: "", lead: words.lead.replace(/^all/, "All"), more: words.more.replace(/^\. /, "") } : words;
  const picking = state === "many" && answer.kind === "many" && answer.asks === 1;
  const ruled = rulesOut(wanted);
  const saipan = callsSaipan(wanted);
  const list = `${BASE}/lines?q=${encodeURIComponent(wanted)}`;

  // With a phone's keyboard up there is little room: keep the answer under the line in sight.
  const say = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const view = window.visualViewport;
    if (!focused || !view || window.innerWidth > 699) return;
    const keep = () => {
      const hidden = (say.current?.getBoundingClientRect().bottom ?? 0) - (view.offsetTop + view.height) + 8;
      if (hidden > 0) window.scrollBy(0, hidden);
    };
    keep();
    view.addEventListener("resize", keep);
    return () => view.removeEventListener("resize", keep);
  }, [focused, state]);

  function write(value: string) {
    void loadReading();
    lastWritten = value;
    setWritten(value);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    // Enter can beat the pause, so it goes by what's written now.
    const now = answerTo(wanted, true);
    if (now.kind === "many" && now.asks === 1) void navigate(list);
    else onAsk(askFor(wanted));
  }

  const button = useRef<HTMLButtonElement>(null);
  function pick(words: string) {
    setTapped(words);
    write(words);
    // The row of names gives way to the answer, so the cursor goes to what they'd press next.
    button.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <section className="pg-hero" aria-labelledby="pg-title">
        <form className="pg-tag" data-state={state} onSubmit={submit}>
          <div className="pg-hero-head pg-wrap">
            <h1 id="pg-title" data-long={heading === FEATURED}>
              {heading}
            </h1>
            <p>Wholesale food and supplies for stores, restaurants, and hotels.</p>
          </div>
          <Shelf state={state} picture={picture} likely={likely} onArrive={onArrive} alone={ruled} bare={wanted !== "" && shelfIsBare(answer, wanted, ruled)} story />
          <div className="pg-counter">
            <div className="pg-tag-ask">
              <WritingLine
                value={written}
                onChange={write}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                label="What ran out? Search our featured items, or write what you need and ask us."
                placeholder="Search items or ask us"
              />
            </div>
            <div className="pg-tag-say" data-name-only={state === "found" && !said.more} ref={say}>
              {state === "empty" && (
                <>
                  <div className="pg-picks" role="group" aria-label="Or pick one">
                    {PICKS.map((words) => (
                      <button key={words} type="button" onClick={() => pick(words)}>
                        {words}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {state === "writing" && <p>{read === UNREAD ? "Looking along the shelf…" : "Keep writing. We’ll look along the shelf."}</p>}
              {state === "looking" && <p>Looking along the shelf…</p>}
              {(state === "found" || state === "many" || state === "closest" || state === "asking") && <Answered words={said} />}
            </div>
            <div className="pg-tag-do">
              {"which" in answer && answer.which && <WhichOnes which={answer.which} onPick={(yes) => setPicked({ words: wanted, wants: yes })} />}
              <button ref={button} type="submit" className="pg-btn">
                {picking && "items" in answer ? (answer.items.length === 2 ? "See both" : `See all ${answer.items.length}`) : state === "looking" || state === "empty" ? "Ask us" : askLabel(answer, wanted)}
              </button>
              {saipan && (
                <a className="pg-tag-call" href={telHref(CONTACT.saipanPhone)}>
                  Call Saipan {CONTACT.saipanPhone}
                </a>
              )}
              <a className="pg-tag-call" href={telHref(CONTACT.primaryPhone)}>
                Call Guam {CONTACT.primaryPhone}
              </a>
              {answer.kind === "question" && answer.guess && (
                <span className="pg-tag-more">
                  <button type="button" onClick={() => setOpenFor(wanted)}>
                    {SHOW_GUESS}
                  </button>
                </span>
              )}
              {(state === "found" || picking) && (
                <span className="pg-tag-more">
                  <button type="button" onClick={() => onAsk(askForAnother(written))}>
                    Something else
                  </button>
                </span>
              )}
            </div>
            {state === "empty" && <p className="pg-delivers">Free local delivery anywhere on Guam, emergency runs included.</p>}
            <span className="pg-sr" role="status">
              {spoken}
            </span>
          </div>
        </form>
      </section>

      <section className="pg-brands" aria-labelledby="pg-brands-title">
        <h2 id="pg-brands-title" className="pg-wrap">
          Three brands we’ve featured. Over 5,000 products in all.
        </h2>
        <div className="pg-brand-row">
          {BRAND_GROUPS.map((group) => (
            <Link key={group.brand} to={`${BASE}/lines?brand=${group.brand}`} className="pg-brand" data-brand={group.brand} onClick={(e) => e.detail > 1 && e.preventDefault()}>
              <BrandMark brand={group.brand} />
              <span className="pg-brand-goods" aria-hidden="true">
                {STACKS[group.brand].map((stack, i) => {
                  // What they've turned down is off these shelves too, and its place stays empty.
                  const left = stack.filter((id) => !(wanted && refuses(wanted, id)));
                  return left.length > 0 && <Stack key={i} ids={left} />;
                })}
              </span>
              <span className="pg-brand-see">
                <span>
                  See {group.items.length} featured<span className="pg-sr"> from {group.brand}</span>
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="pg-yard" id="delivery" aria-labelledby="pg-yard-title">
        <div className="pg-yard-photo">
          <SitePhoto
            slug="pacific-grocers"
            name="warehouse"
            mobileName="warehouse-phone"
            sizes="100vw"
            alt="Our Barrigada warehouse under a blue sky, with shipping containers backed up to it and two white delivery trucks beside the ramp."
            fallback={<WarehouseFallback />}
          />
          <h2 id="pg-yard-title" className="pg-wrap">
            In by container, out by truck.
          </h2>
        </div>
        <dl className="pg-moves pg-wrap">
          <div>
            <dt>Comes in</dt>
            <dd>From the United States, Japan, Korea, the Philippines, and other countries.</dd>
          </div>
          <div>
            <dt>Goes out</dt>
            <dd>Order by phone, or through your sales rep. We drive it from one end of Guam to the other.</dd>
          </div>
          <div>
            <dt>Pick it up</dt>
            <dd>Walk-in and pickup customers are welcome. Our Guam address is 196 Juan C. Fejeran St., Barrigada.</dd>
          </div>
          <div>
            <dt>Ships on</dt>
            <dd>We export by air cargo and by sea to {formatList(EXPORT_ISLANDS)}.</dd>
          </div>
        </dl>
      </section>

      <section className="pg-who" aria-labelledby="pg-who-title">
        <div className="pg-wrap">
          <h2 id="pg-who-title">From small hot dog stands to large chain supermarkets.</h2>
          <div>
            <p>Our merchandisers restock and organize the shelves that hold our goods in local supermarkets. Our sales reps can help you price your shelf.</p>
            <p>We’ve been at it on Guam for over 30 years.</p>
          </div>
        </div>
      </section>

      <section className="pg-two" aria-labelledby="pg-two-title">
        <div className="pg-wrap">
          <h2 id="pg-two-title" className="pg-sr">
            Guam and Saipan
          </h2>
          {BRANCHES.map((branch) => (
            <p key={branch.id} className="pg-island">
              <span>{branch.island}</span> <a href={telHref(branch.primaryPhone)}>{branch.primaryPhone}</a>
            </p>
          ))}
          <p className="pg-two-now">
            <strong>{status.open ? "Usually open now." : "Usually closed now."}</strong> {status.detail}. Same hours on Guam and Saipan. {status.holidayNote}
          </p>
          <Link to={`${BASE}/contact`}>Hours, addresses, and all phone numbers</Link>
        </div>
      </section>
    </>
  );
}
