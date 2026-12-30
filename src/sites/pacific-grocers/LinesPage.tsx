import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useLocation, useSearchParams } from "react-router";
import { BrandMark, Stack } from "./Pack";
import { Answered, kept, WhichOnes, WritingLine } from "./Tag";
import { useHeard, useSettled } from "./useSettled";
import { askAsWritten, askFor, askForAnother, makeBrandAsk, type AskDraft } from "./ask";
import { type Answer } from "./answer";
import { type Which } from "./plainly";
import { AS_TYPED, BRAND_GROUPS, CONTACT, SHOW_GUESS, telHref, type PublishedItem } from "./data";
import { useWarehouseStatus } from "./hours";
import { callsSaipan, routeOf } from "./places";
import { loadReading, UNREAD, useReading } from "./reading";
import { isOnlyClose, photoFits } from "./photo";
import { COUNTS, highOf, rowHeight } from "./sizes";

const BRAND_FILTERS = ["All", "Armour", "AriZona", "Clorox"] as const;
type BrandFilter = (typeof BRAND_FILTERS)[number];

function parseBrand(value: string | null): BrandFilter {
  return BRAND_GROUPS.find((group) => group.brand.toLowerCase() === value?.trim().toLowerCase())?.brand ?? "All";
}

/** What's on the shelf below, counted, and no claim made for it. */
const countOf = (items: readonly unknown[]) => `${items.length} item${items.length === 1 ? "" : "s"}`;
const closestOf = (items: readonly unknown[]) => (items.length === 1 ? "This comes closest." : "These come closest.");

/** Side by side on a shelf an item has to itself. Those that don't fit aren't seen. */
const ACROSS = [0, 1, 2];

function Facing({ item, withBrand, named, faced, onAsk }: { item: PublishedItem; withBrand: boolean; /** There's another button for the whole request, so this one says which item it's for. */ named?: boolean; /** It has the shelf, or half of it, to itself: one or two in all, or the last of an odd number on a phone. */ faced?: boolean; onAsk: (item: PublishedItem) => void }) {
  return (
    <li className="pg-facing" data-faced={faced}>
      <button type="button" onClick={() => onAsk(item)}>
        <span className="pg-facing-deck">
          {(faced ? ACROSS : [0]).map((i) => (
            <Stack key={i} ids={Array.from({ length: highOf(item.id) }, () => item.id)} />
          ))}
        </span>
        <span className="pg-facing-tag">
          <span className="pg-facing-name">
            {withBrand && `${item.brand} `}
            {item.short}
          </span>
          {item.rest && <span className="pg-facing-unit">{item.rest}</span>}
          <span className="pg-facing-ask">
            Ask
            {/* A phone has no room for the name twice. It's still read out. */}
            {named && <span className="pg-facing-about">{` about ${item.short}`}</span>}
          </span>
        </span>
      </button>
    </li>
  );
}

/** The office on the island they named, and both when they named both. */
function Calls({ typed }: { typed: string }) {
  const saipan = callsSaipan(typed);
  const { to } = routeOf(typed);
  // Saipan's number is given for Saipan alone, and the main one for every other island.
  const guam = to.some((island) => (island === "Guam" ? saipan : island !== "Saipan"));
  return (
    <>
      {saipan && (
        <a className="pg-quiet" href={telHref(CONTACT.saipanPhone)}>
          Call Saipan {CONTACT.saipanPhone}
        </a>
      )}
      {guam && (
        <a className="pg-quiet" href={telHref(CONTACT.primaryPhone)}>
          Call Guam {CONTACT.primaryPhone}
        </a>
      )}
    </>
  );
}
/** One yellow strip across the shelf, its button beside its words. It ends every shelf, or leads it when the line says more than an item. */
function Strip({ lead, words, ask, onClick, calls = "", which, onPick }: { lead?: string; words: string; ask: string; onClick: () => void; calls?: string; which?: Which; onPick?: (wants: boolean) => void }) {
  return (
    <div className="pg-strip">
      <p>
        {lead && <strong>{kept(lead)}</strong>} {kept(words)}
      </p>
      {which && onPick && <WhichOnes which={which} onPick={onPick} />}
      <button type="button" className="pg-btn" onClick={onClick}>
        {ask}
      </button>
      {callsSaipan(calls) && (
        <div className="pg-strip-calls">
          <Calls typed={calls} />
        </div>
      )}
    </div>
  );
}
const MORE = "We carry over 5,000 products.";
const WAITING: Answer = { kind: "writing", likely: [] };

export function LinesPage({ onAsk }: { onAsk: (draft: AskDraft) => void }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { key } = useLocation();
  const brand = parseBrand(searchParams.get("brand"));
  const given = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(given);
  const [reached, setReached] = useState(false);
  const read = useReading(reached || query !== "");
  const { alsoSaid, answerTo, askLabel, opened, rulesOut, sentence, spokenFor, stillTrue, wordsFor } = read;
  // "Are you open now" is on the page as words, so the page keeps the clock.
  useWarehouseStatus();
  // Back, Forward and the brand buttons all arrive as a new entry, and the line follows its address.
  const [entry, setEntry] = useState(key);
  if (entry !== key) {
    setEntry(key);
    setQuery(given);
  }

  const wanted = query.trim();
  // Enter says they're done, so there's no pause to wait out.
  const [entered, setEntered] = useState({ words: "", times: 0 });
  const done = entered.words !== "" && entered.words === wanted;
  const paused = useHeard(wanted, given.trim());
  const heard = done ? wanted : paused;
  const rested = useSettled(wanted, 1500) === wanted || done;
  // The same reading as Home. While they're still writing, it shows what it could become without counting it as an answer.
  // Our guess at a sentence we weren't sure of comes out only on a tap, and only for those words.
  const [openFor, setOpenFor] = useState("");
  if (openFor && openFor !== wanted) setOpenFor("");
  // What they said to "Do you want bleach and Treet, or no bleach and Treet?", for those words only.
  const [picked, setPicked] = useState({ words: "", wants: false });
  const wants = picked.words !== "" && picked.words === heard ? picked.wants : undefined;
  const last = useMemo(() => opened(answerTo(heard, heard === given.trim() || (rested && heard === wanted), wants), openFor === heard), [answerTo, opened, heard, wanted, rested, given, openFor, wants]);
  // The moment the words change, what's showing goes unless it still answers them.
  const answer = useMemo(() => (heard === wanted ? last : (stillTrue(last, wanted) ?? WAITING)), [stillTrue, last, heard, wanted]);
  const searching = wanted !== "";
  // A brand narrows the search it was tapped for and never clears it, so what they ruled out can't come back. New words look
  // through all three again, unless there's a "no" in them.
  const ruled = searching && rulesOut(wanted);
  const holding = ruled || (searching && given.trim() === wanted);
  const showing: BrandFilter = searching && !holding ? "All" : brand;
  const listed = "items" in answer ? answer.items : answer.kind === "writing" ? answer.likely : [];
  const results = holding && brand !== "All" ? listed.filter((item) => item.brand === brand) : listed;
  // With nothing to stand on the shelf, their own words and the way to ask do.
  // Another flavor, type or size than ours gets words too: ours under their search would look like the answer.
  const unlike = searching && "items" in answer && !photoFits(answer, wanted);
  const nothing = searching && (unlike || results.length === 0);
  // "AriZona no mango", then Armour: what they searched for is under another brand, and what they ruled out stays out.
  const elsewhere = nothing && !unlike && listed.length > 0;
  const from = listed.every((item) => item.brand === listed[0]?.brand) ? ` ${listed[0]?.brand}` : "";

  /**
   * The address follows the line after a short pause, in the entry they're on, so Back returns to these words. It's written
   * past the router on purpose: the router would send the old words back while more are being typed.
   */
  function keep(value: string) {
    const url = new URL(window.location.href);
    if ((url.searchParams.get("q") ?? "") === value) return;
    if (value) url.searchParams.set("q", value);
    else url.searchParams.delete("q");
    // Typing looks everywhere, so a brand left in the address would be wrong.
    url.searchParams.delete("brand");
    window.history.replaceState(window.history.state, "", url);
  }
  const written = useSettled(wanted, 250);
  useEffect(() => {
    if (written) keep(written);
  }, [written]);
  const send = (draft: AskDraft) => {
    if (wanted) keep(wanted);
    onAsk(draft);
  };
  function write(value: string) {
    void loadReading();
    setQuery(value);
    if (!value.trim()) keep("");
  }
  function selectBrand(next: BrandFilter) {
    // The one that's on already. Another entry for it would leave Back with nothing to show for itself.
    if (next === showing) return;
    chose.current = true;
    if (wanted) keep(wanted);
    setSearchParams({ ...(searching && { q: wanted }), ...(next !== "All" && { brand: next }) });
  }
  const pick = (yes: boolean) => setPicked({ words: wanted, wants: yes });
  function showAll() {
    if (wanted) keep(wanted);
    setSearchParams({});
  }
  function showMatches() {
    chose.current = true;
    setSearchParams({ q: wanted });
  }

  // From far down the page, a new answer or another brand starts just under the line, not behind it.
  const shown = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLFormElement>(null);
  const answered = useRef({ heard, times: 0, brand });
  // Back and Forward go to where they were, so only a tap on a brand counts.
  const chose = useRef(false);
  const head = useRef<HTMLElement>(null);
  useEffect(() => {
    const pressed = answered.current.times !== entered.times;
    const turned = chose.current && answered.current.brand !== brand;
    if (answered.current.heard === heard && !pressed && !turned) return;
    answered.current = { heard, times: entered.times, brand };
    chose.current = false;
    const under = bar.current?.getBoundingClientRect().bottom ?? 0;
    // A brand's own heading and count come to rest just below the bar. While they search it's tucked away, and the shelf does.
    const top = (turned && !searching ? head : shown).current?.getBoundingClientRect().top ?? under;
    if (top < under - 1) window.scrollBy(0, top - under);
    if (!pressed) return;
    // On a small phone the header makes way, so the first one stands on the screen whole.
    const first = shown.current?.querySelector(".pg-facing-deck, .pg-missing-tag .pg-btn")?.getBoundingClientRect().bottom ?? 0;
    const above = bar.current?.getBoundingClientRect().top ?? 0;
    if (first > window.innerHeight && above > 0) window.scrollBy(0, above);
  }, [heard, entered.times, brand, searching]);

  const shelves = BRAND_GROUPS.filter((group) => brand === "All" || group.brand === brand);
  const said = answer.kind === "writing" ? { before: "", lead: "", more: heard === wanted && read !== UNREAD ? "Keep writing, or ask us." : "Looking along the shelf…" } : wordsFor(answer);
  const together = answer.kind === "many" && answer.asks > 1;
  const published = answer.kind === "closest" ? answer.said : null;
  // Some of a longer order is here. The strip says how much of it, and what isn't.
  const partly = answer.kind === "closest" && !published && answer.asks > 1 && answer.also.length + answer.missed.length > 0;
  const heading = answer.kind === "closest" && (answer.exact || answer.also.length + answer.missed.length > 0) ? countOf(results) : answer.kind === "closest" ? `${closestOf(results)}${published ? ` ${AS_TYPED}` : ""}` : isOnlyClose(answer, wanted) ? closestOf(results) : answer.kind === "found" || answer.kind === "many" ? countOf(results) : "";
  const { size, but } = answer.kind === "closest" ? answer : { size: undefined, but: "" };
  // What was left out is the news, so it leads.
  const told = alsoSaid(answer);
  const [leftOut = ""] = /^We left out [^.]+\./.exec(told) ?? [];
  const asWritten = answer.kind === "closest" || together;

  /** The keyboard's search key puts the keyboard away and shows what's here. Asking is always a button of its own. */
  function submit(e: FormEvent) {
    e.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur();
    if (!wanted) return;
    setEntered({ words: wanted, times: entered.times + 1 });
    keep(wanted);
  }

  return (
    <>
      {/* First on the page, so it stays under the finger whatever is chosen: the heading below it comes in three heights. */}
      <form className="pg-find" ref={bar} onSubmit={submit} role="search">
        <div className="pg-find-bar">
          <div className="pg-find-tag">
            <WritingLine value={query} onChange={write} onFocus={() => setReached(true)} label="Search the featured items, or write what you need" placeholder="Search items or ask us" enter="search" />
          </div>
        </div>
        <div className="pg-find-brands" role="group" aria-label="Show one brand">
          {BRAND_FILTERS.map((b) => (
            <button
              key={b}
              type="button"
              aria-pressed={showing === b}
              onClick={() => selectBrand(b)}
            >
              {b}
            </button>
          ))}
        </div>
        <span className="pg-sr" role="status">
          {answer.kind === "writing" ? "" : elsewhere ? `No ${brand} items match this search.` : spokenFor(answer, wanted)}
        </span>
      </form>

      <section ref={head} className="pg-head pg-wrap" data-tucked={searching} aria-labelledby="pg-lines-title">
        {brand !== "All" && !searching ? (
          <h1 id="pg-lines-title" data-brand={brand}>
            {COUNTS[shelves[0]?.items.length ?? 0]} {brand} item{shelves[0]?.items.length === 1 ? "" : "s"}
          </h1>
        ) : (
          <>
            <h1 id="pg-lines-title">Eleven items we’ve featured</h1>
            <p>All from our 2024 and 2025 promotions, and only a small part of what we supply. If yours isn’t shown, type it above and ask us.</p>
          </>
        )}
      </section>

      <div ref={shown}>
        {nothing ? (
          <section className="pg-missing" data-found="none" aria-label="Your question">
            <div className="pg-said">
              <h2 data-long={wanted.length > 32 || wanted.includes("\n")}>“{wanted}”</h2>
            </div>
            <div className="pg-missing-tag">
              <Answered words={elsewhere ? { before: "", lead: `No ${brand} items match this search.`, more: alsoSaid(answer) } : said} />
              <div className="pg-tag-do">
                {"which" in answer && answer.which && <WhichOnes which={answer.which} onPick={pick} />}
                <button type="button" className="pg-btn" onClick={() => send(askFor(query))}>
                  {askLabel(answer, wanted)}
                </button>
                <Calls typed={wanted} />
                {elsewhere ? (
                  <button type="button" className="pg-quiet" onClick={showMatches}>
                    {`See ${listed.length}${from} match${listed.length === 1 ? "" : "es"}`}
                  </button>
                ) : answer.kind === "question" && answer.guess ? (
                  <button type="button" className="pg-quiet" onClick={() => setOpenFor(wanted)}>
                    {SHOW_GUESS}
                  </button>
                ) : (
                  <button type="button" className="pg-quiet" onClick={showAll}>
                    {ruled ? "Clear search" : "Show all eleven"}
                  </button>
                )}
              </div>
            </div>
          </section>
        ) : (
          <div className="pg-unit" data-one={(!searching && brand !== "All") || undefined}>
            {searching ? (
              <section className="pg-bay pg-wrap" aria-label={heading || "Featured items it could be"} style={rowHeight(results)}>
                {heading && <h2 className="pg-count">{heading}</h2>}
                {asWritten && (
                  <Strip
                    lead={published?.lead ?? (partly ? (said.before ? sentence(said) : said.lead) : (size?.ours ?? (leftOut || AS_TYPED)))}
                    words={partly ? (said.before ? "" : said.more) : [published?.more, published || size ? told : told.slice(leftOut.length).trim(), size?.theirs, but && `We’ve featured ${results.length === 1 ? "it" : "them"} ${but}.`, !published && !size && leftOut && !("which" in answer && answer.which) && AS_TYPED].filter(Boolean).join(" ")}
                    ask={askLabel(answer, wanted)}
                    calls={wanted}
                    which={answer.kind === "closest" ? answer.which : undefined}
                    onPick={pick}
                    onClick={() => send(askFor(query))}
                  />
                )}
                <ul className="pg-facings" data-count={results.length}>
                  {results.map((item, i) => (
                    <Facing key={item.id} item={item} withBrand named={asWritten} faced={results.length < 3 || (i === results.length - 1 && i % 2 === 0)} onAsk={(one) => send(askFor(query, one))} />
                  ))}
                </ul>
                {!asWritten && <Strip lead={answer.kind === "writing" ? "Need a different one?" : results.length === 1 ? "Not the one you need?" : "Not one of these?"} words={MORE} ask="Ask in your own words" onClick={() => send(askForAnother(query))} />}
              </section>
            ) : (
              shelves.map((group) => (
                <section key={group.brand} className="pg-bay pg-wrap" data-brand={group.brand} aria-labelledby={`pg-${group.brand}`} style={rowHeight(group.items)}>
                  <h2 id={`pg-${group.brand}`} className="pg-unit-name">
                    <BrandMark brand={group.brand} />
                  </h2>
                  <ul className="pg-facings" data-count={group.items.length === 1 ? "beside" : group.items.length}>
                    {group.items.map((item, i) => (
                      <Facing key={item.id} item={item} withBrand={false} faced={group.items.length > 1 && i === group.items.length - 1 && i % 2 === 0} onAsk={(one) => send(askFor(query, one))} />
                    ))}
                    {group.items.length === 1 && (
                      <li className="pg-panel">
                        <p>
                          <strong>Need something else?</strong> Tell us the item, size, and how many cases.
                        </p>
                        <button type="button" className="pg-btn" onClick={() => send(askAsWritten(""))}>
                          Ask us
                        </button>
                      </li>
                    )}
                  </ul>
                  {group.items.length > 1 && <Strip lead={`Need another ${group.brand} item?`} words="" ask={`Ask about ${group.brand}`} onClick={() => send(makeBrandAsk(group.brand))} />}
                </section>
              ))
            )}
            {!searching && (brand === "Armour" || brand === "AriZona") && (
              <div className="pg-more pg-wrap">
                <p>{MORE}</p>
                <button type="button" className="pg-quiet" onClick={() => send(askAsWritten(""))}>
                  Ask us
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
