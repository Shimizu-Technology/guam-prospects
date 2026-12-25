import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { answerTo, listFor, pictureFor, sameAnswer, type Answer } from "./answer";
import { Art } from "./Art";
import { Shelf, type TagState } from "./Shelf";
import { WritingLine } from "./Tag";
import { makeGapAsk, makeItemAsk, makeSizeAsk, type AskDraft } from "./ask";
import { BRANCHES, BRAND_GROUPS, CONTACT, EXPORT_ISLANDS, formatList, telHref, type PublishedItem } from "./data";
import { useWarehouseStatus } from "./hours";
import { SOLO } from "./sizes";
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

/** With the word on the line after it: "Two match vienna." */
const COUNTS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven"];
const HEADINGS: Record<TagState, string> = {
  empty: "What ran out?",
  writing: "What ran out?",
  looking: "What ran out?",
  found: "Is this it?",
  many: "",
  size: "Do you carry",
  asking: "Do you carry",
};

/** Kept while the site is open, so Back from another page finds the tag as it was left. */
let lastWritten = "";

function stateFor(answer: Answer, arrived: boolean): TagState {
  if (answer.kind === "writing") return "writing";
  if (answer.kind === "question") return "asking";
  return arrived ? answer.kind : "looking";
}

const named = (item: PublishedItem) => `${item.brand} ${item.short}`;

function spokenFor(state: TagState, answer: Answer, heard: string): string {
  if (state === "asking" && answer.kind === "question" && answer.near) return `We’ve featured ${named(answer.near)}. You can ask if we carry ${heard}.`;
  if (state === "asking") return `${heard} isn’t one of the items we’ve featured. You can ask if we carry it.`;
  if (state === "found" && answer.kind === "found" && answer.items[0]) return `${answer.items[0].brand} ${answer.items[0].name}${answer.items[0].unitShown && `, ${answer.items[0].unitShown},`} is one we’ve featured.`;
  if (state === "many" && answer.kind === "many") return `${answer.items.length} of our featured items match ${heard}${answer.items.length < 5 ? `: ${formatList(answer.items.map((item) => item.short))}` : ""}. Which one?`;
  if (state === "size" && answer.kind === "size") return `We’ve featured ${answer.featured}. Ask about ${answer.asked}.`;
  return "";
}

export function HomePage({ onAsk }: { onAsk: (draft: AskDraft) => void }) {
  const [written, setWritten] = useState(lastWritten);
  const [focused, setFocused] = useState(false);
  const status = useWarehouseStatus();
  const navigate = useNavigate();

  const wanted = written.trim();
  const heard = useHeard(wanted);
  const rested = useSettled(wanted, 2600) === wanted;
  const settled = useMemo(() => answerTo(heard, rested && heard === wanted), [heard, wanted, rested]);
  const next = "items" in settled ? pictureFor(settled.items) : null;
  const likely = useMemo(() => next ?? (wanted.length > 2 ? pictureFor(listFor(wanted)) : null), [next, wanted]);
  const [arrived, setArrived] = useState<string[]>([]);
  const onArrive = useCallback((id: string) => setArrived((ids) => (ids.includes(id) ? ids : [...ids, id])), []);

  // The shelf holds its last answer while more words are written after it, and changes once: when the
  // next answer is known and the thing itself is ready to stand there.
  const [held, setHeld] = useState<{ text: string; answer: Answer } | null>(null);
  const ready = heard !== "" && settled.kind !== "writing" && (next === null || arrived.includes(next));
  if (!wanted) {
    if (held) setHeld(null);
  } else if (ready && (held?.text !== heard || !sameAnswer(held.answer, settled))) setHeld({ text: heard, answer: settled });
  const holds = held !== null && (wanted.startsWith(held.text) || sameAnswer(answerTo(wanted), held.answer));
  const answer: Answer = holds ? held.answer : heard === wanted ? settled : { kind: "writing" };
  const picture = "items" in answer ? pictureFor(answer.items) : null;
  const state: TagState = wanted ? stateFor(answer, picture !== null && arrived.includes(picture)) : "empty";
  const spoken = useSettled(spokenFor(state, answer, heard));
  const found = state === "found" && answer.kind === "found" ? answer.items[0] : undefined;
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
    lastWritten = value;
    setWritten(value);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    // Enter can beat the pause, so it goes by what's written now.
    const now = wanted ? answerTo(wanted, true) : null;
    if (now?.kind === "many") void navigate(list);
    else if (now?.kind === "size") onAsk(makeSizeAsk(now.what, now.sizes, now.asked));
    else onAsk(now?.kind === "found" && now.items[0] ? makeItemAsk(now.items[0]) : makeGapAsk(wanted));
  }

  return (
    <>
      <section className="pg-hero" aria-labelledby="pg-title">
        <Shelf state={state} picture={picture} likely={likely} onArrive={onArrive} reaching={focused || wanted.length > 0}>
          <form className="pg-tag" data-state={state} onSubmit={submit}>
            <div className="pg-tag-ask">
              <h1 id="pg-title">{state === "many" && answer.kind === "many" ? `${COUNTS[answer.items.length] ?? answer.items.length} match` : HEADINGS[state]}</h1>
              <WritingLine
                value={written}
                onChange={write}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                label="What ran out? Type an item."
                placeholder="Type it here"
                question={state === "asking" || state === "size"}
              />
            </div>
            <div className="pg-tag-say" ref={say}>
              {state === "empty" && (
                <p>
                  <b>Free local delivery anywhere on Guam, emergency runs included.</b> Wholesale food and supplies for stores, restaurants and hotels.
                </p>
              )}
              {state === "writing" && <p>Keep writing. We’ll look along the shelf.</p>}
              {state === "looking" && <p>Looking along the shelf…</p>}
              {found && (
                <p>
                  <strong>
                    {found.brand} {found.short}
                  </strong>
                  {found.rest}
                </p>
              )}
              {state === "many" && answer.kind === "many" && (
                <p>
                  <strong>Which one?</strong>
                  {answer.items.length < 5 ? `We’ve featured ${formatList(answer.items.map((item) => item.short))}.` : "See the ones we’ve featured side by side, or ask for something else."}
                </p>
              )}
              {state === "size" && answer.kind === "size" && (
                <p>
                  <strong>We’ve featured {answer.featured}.</strong>
                  Ask about {answer.asked}.
                </p>
              )}
              {state === "asking" && (
                <p>
                  {answer.kind === "question" && answer.near
                    ? `The one we’ve featured is ${named(answer.near)}. We supply far more than we show, so ask us.`
                    : "We haven’t featured this one here, but we supply far more than we show. Ask us."}
                </p>
              )}
            </div>
            <div className="pg-tag-do">
              <button type="submit" className="pg-btn">
                {found ? "Ask about this" : state === "many" && answer.kind === "many" ? answer.items.length === 2 ? "See both" : `See all ${answer.items.length}` : state === "size" ? "Ask about that size" : state === "asking" ? "Ask if we carry it" : "Ask us"}
              </button>
              <a className="pg-tag-call" href={telHref(CONTACT.primaryPhone)}>
                Call {CONTACT.primaryPhone}
              </a>
              {(state === "found" || state === "many") && (
                <span className="pg-tag-more">
                  <button type="button" onClick={() => onAsk(makeGapAsk(wanted))}>
                    Something else
                  </button>
                </span>
              )}
            </div>
            <span className="pg-sr" role="status">
              {spoken}
            </span>
          </form>
        </Shelf>
      </section>

      <section className="pg-brands" aria-labelledby="pg-brands-title">
        <h2 id="pg-brands-title" className="pg-wrap">
          Three featured brands, out of over 5,000 products.
        </h2>
        <div className="pg-brand-row pg-wrap">
          {BRAND_GROUPS.map((group) => (
            <Link key={group.brand} to={`${BASE}/lines?brand=${group.brand}`} className="pg-brand" data-brand={group.brand}>
              <span className="pg-brand-name">{group.brand}</span>
              <span className="pg-brand-goods" aria-hidden="true">
                {STACKS[group.brand].map((stack, i) => (
                  <span key={i} className="pg-stack">
                    {stack.map((id) => (
                      <span key={id} className="pg-solo" style={SOLO[id]}>
                        <Art name={`solo-${id}`} sizes="280px" />
                      </span>
                    ))}
                  </span>
                ))}
              </span>
              <span className="pg-rail">
                <span className="pg-rail-tag">{group.items.length === 1 ? "See the one we’ve featured" : `See the ${group.items.length} we’ve featured`}</span>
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
        <ul className="pg-yard-tags pg-wrap">
          <li>
            <h3>Comes in</h3>
            <p>We import from makers and distributors in the United States, Japan, Korea, the Philippines and other countries.</p>
          </li>
          <li>
            <h3>Goes out</h3>
            <p>Order by phone, or through your sales rep. We drive it from one end of Guam to the other.</p>
          </li>
          <li>
            <h3>Pick it up</h3>
            <p>Walk-in and pickup customers are welcome at the Barrigada warehouse.</p>
          </li>
          <li>
            <h3>Ships on</h3>
            <p>We export by air cargo and by sea to {formatList(EXPORT_ISLANDS)}.</p>
          </li>
        </ul>
      </section>

      <section className="pg-who" aria-labelledby="pg-who-title">
        <div className="pg-wrap">
          <h2 id="pg-who-title" className="pg-grow">
            <span>From small hot dog stands,</span> <span>cafes and bakeries,</span> <span>gas stations, caterers,</span> <span>restaurants, hotels,</span> <span>food retailers on base</span> <span>and grocery stores</span>{" "}
            <span>to large chain</span> <span>supermarkets.</span>
          </h2>
          <div className="pg-stockers">
            <h3>And we’ll stock the shelf.</h3>
            <p>Our merchandisers restock and organize the shelves that hold our goods in local supermarkets. Our marketing team sets up food sampling in the store, and our sales reps can help you price your shelf.</p>
            <p>We’ve been at it on Guam for over 30 years.</p>
          </div>
        </div>
      </section>

      <section className="pg-two" aria-labelledby="pg-two-title">
        <h2 id="pg-two-title" className="pg-sr">
          Guam and Saipan
        </h2>
        {BRANCHES.map((branch) => (
          <div key={branch.id} className="pg-island">
            <div className="pg-wrap pg-island-deck">
              <h3>{branch.island}</h3>
              <a href={telHref(branch.primaryPhone)}>{branch.primaryPhone}</a>
            </div>
            <div className="pg-rail">
              <div className="pg-wrap">
                <p className="pg-rail-tag" data-open={status.open}>
                  <strong>{status.open ? "Usually open now" : "Usually closed now"}</strong> <span className="pg-nowrap">{status.detail}.</span> <span className="pg-nowrap">{status.holidayNote}</span>
                </p>
              </div>
            </div>
          </div>
        ))}
        <p className="pg-wrap pg-two-more">
          <Link to={`${BASE}/contact`}>Hours, addresses and all phone numbers</Link>
        </p>
      </section>
    </>
  );
}
