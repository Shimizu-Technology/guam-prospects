import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useLocation, useSearchParams } from "react-router";
import { Art } from "./Art";
import { Answered, kept, WritingLine } from "./Tag";
import { useHeard, useSettled } from "./useSettled";
import { askFor, askForAnother, makeBrandAsk, type AskDraft } from "./ask";
import { answerTo, askLabel, sameAnswer, spokenFor, wordsFor, type Answer } from "./answer";
import { BRAND_GROUPS, type PublishedItem } from "./data";
import { rowHeight, SOLO } from "./sizes";

const BRAND_FILTERS = ["All", "Armour", "AriZona", "Clorox"] as const;
type BrandFilter = (typeof BRAND_FILTERS)[number];

function parseBrand(value: string | null): BrandFilter {
  if (value === "Armour" || value === "AriZona" || value === "Clorox") return value;
  return "All";
}

/** What's on the shelf below, counted and no more. A long line isn't said again: it's right above. */
function headingFor(answer: Answer, heard: string): string {
  const of = heard.length > 32 ? "" : ` for “${heard}”`;
  if (answer.kind === "found") return `1 match${of}`;
  if (answer.kind === "many") return `${answer.items.length} matches${of}`;
  if (answer.kind === "related" || answer.kind === "partly") return `Closest match${answer.items.length > 1 ? "es" : ""}${of}`;
  return "";
}

/** How many of one item stand across a shelf it has to itself. Those that don't fit aren't seen. */
const ACROSS = Array.from({ length: 11 }, (_, i) => i);

function Facing({ item, withBrand, named, faced, onAsk }: { item: PublishedItem; withBrand: boolean; /** There's another button for the whole request, so this one says which item it's for. */ named?: boolean; /** It has the shelf, or half of it, to itself: one or two in all, or the last of an odd number on a phone. */ faced?: boolean; onAsk: (item: PublishedItem) => void }) {
  return (
    <li className="pg-facing" data-faced={faced}>
      <button type="button" onClick={() => onAsk(item)}>
        <span className="pg-facing-deck">
          {(faced ? ACROSS : [0]).map((i) => (
            <span key={i} className="pg-solo" style={SOLO[item.id]} aria-hidden={i > 0}>
              <Art name={`solo-${item.id}`} sizes="240px" />
            </span>
          ))}
        </span>
        <span className="pg-facing-tag">
          <span className="pg-facing-name">
            {withBrand && `${item.brand} `}
            {item.short}
          </span>
          {item.rest && <span className="pg-facing-unit">{item.rest}</span>}
          <span className="pg-facing-ask">{named ? `Ask about ${item.short}` : "Ask"}</span>
        </span>
      </button>
    </li>
  );
}

/** One yellow strip across the shelf, its button beside its words. It ends every shelf, or leads it when the line says more than an item. */
function Strip({ lead, words, ask, onClick }: { lead?: string; words: string; ask: string; onClick: () => void }) {
  return (
    <div className="pg-strip">
      <p>
        {lead && <strong>{kept(lead)}</strong>} {kept(words)}
      </p>
      <button type="button" className="pg-btn" onClick={onClick}>
        {ask}
      </button>
    </div>
  );
}
const MORE = "We carry over 5,000 products.";

export function LinesPage({ onAsk }: { onAsk: (draft: AskDraft) => void }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { key } = useLocation();
  const brand = parseBrand(searchParams.get("brand"));
  const given = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(given);
  const [reached, setReached] = useState(false);
  // Back, Forward and the brand buttons all arrive as a new entry, and the line follows its address.
  const [entry, setEntry] = useState(key);
  if (entry !== key) {
    setEntry(key);
    setQuery(given);
  }

  const wanted = query.trim();
  const heard = useHeard(wanted, given.trim());
  const rested = useSettled(wanted, 2600) === wanted;
  // The same reading as Home. While they're still writing, it shows what it could become without calling that a match.
  const answer = useMemo(() => answerTo(heard, heard === given.trim() || (rested && heard === wanted)), [heard, wanted, rested, given]);
  const results = "items" in answer ? answer.items : answer.kind === "writing" && heard ? answer.likely : [];
  const nothing = answer.kind === "question";
  const searching = nothing || results.length > 0;
  // What's showing belongs to the line as it was. Until it catches up, it can't be pressed by mistake.
  const stale = heard !== wanted && !sameAnswer(answerTo(wanted), answer);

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
  const paused = useSettled(wanted, 250);
  useEffect(() => {
    if (paused) keep(paused);
  }, [paused]);
  const send = (draft: AskDraft) => {
    if (wanted) keep(wanted);
    onAsk(draft);
  };
  function write(value: string) {
    setQuery(value);
    if (!value.trim()) keep("");
  }
  function selectBrand(next: BrandFilter) {
    if (wanted) keep(wanted);
    setSearchParams(next === "All" ? {} : { brand: next });
  }

  // From far down the page, a new answer starts just under the line, not behind it.
  const shown = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const answered = useRef(heard);
  useEffect(() => {
    if (answered.current === heard) return;
    answered.current = heard;
    const under = bar.current?.getBoundingClientRect().bottom ?? 0;
    const top = shown.current?.getBoundingClientRect().top ?? under;
    if (top < under - 1) window.scrollBy(0, top - under);
  }, [heard]);

  const shelves = BRAND_GROUPS.filter((group) => brand === "All" || group.brand === brand);
  const said = wordsFor(answer);
  const together = answer.kind === "many" && answer.asks > 1;
  const asWritten = answer.kind === "related" || answer.kind === "partly" || together;

  function submit(e: FormEvent) {
    e.preventDefault();
    const now = answerTo(wanted, true);
    if (now.kind === "many" && now.asks === 1) (document.activeElement as HTMLElement | null)?.blur();
    else send(askFor(query));
  }

  return (
    <>
      <section className="pg-head pg-wrap" data-tucked={nothing} aria-labelledby="pg-lines-title">
        <h1 id="pg-lines-title">Eleven items we’ve featured</h1>
        <p>All from our 2024 and 2025 promotions, and only a small part of what we supply. If yours isn’t here, write it on the tag.</p>
      </section>

      <form className="pg-find" onSubmit={submit} role="search">
        <div className="pg-find-bar" ref={bar}>
          <div className="pg-find-tag">
            <WritingLine value={query} onChange={write} onFocus={() => setReached(true)} label="Search the featured items, or write what you need" placeholder="What do you need?" />
          </div>
        </div>
        <div className="pg-find-brands" role="group" aria-label="Show one brand">
          {BRAND_FILTERS.map((b) => (
            <button
              key={b}
              type="button"
              aria-pressed={!searching && brand === b}
              onClick={() => selectBrand(b)}
            >
              {b}
            </button>
          ))}
        </div>
        <span className="pg-sr" role="status">
          {spokenFor(answer, heard)}
        </span>
      </form>

      {/* The empty shelf is fetched as soon as the line is touched, so it's there if the answer is a question. */}
      {reached && !nothing && (
        <div hidden>
          <Art name="shelf-wide" mobileName="shelf-phone" priority />
        </div>
      )}
      <div ref={shown} inert={stale} data-stale={stale}>
        {nothing ? (
          <section className="pg-missing" data-found="none" aria-label="Your question">
            <div className="pg-missing-picture">
              <Art name="shelf-wide" mobileName="shelf-phone" />
            </div>
            <div className="pg-missing-tag">
              <h2 data-long={heard.length > 32}>“{heard}”</h2>
              <Answered words={said} />
              <div className="pg-tag-do">
                <button type="button" className="pg-btn" onClick={() => send(askFor(query))}>
                  {askLabel(answer)}
                </button>
                <button type="button" className="pg-quiet" onClick={() => selectBrand("All")}>
                  Show all eleven
                </button>
              </div>
            </div>
          </section>
        ) : (
          <div className="pg-unit">
            {searching ? (
              <section className="pg-bay pg-wrap" aria-label={headingFor(answer, heard) || "Featured items it could be"} style={rowHeight(results)}>
                {headingFor(answer, heard) && <h2 className="pg-matches">{headingFor(answer, heard)}</h2>}
                {asWritten && (
                  <Strip
                    lead={(answer.kind === "partly" && answer.said?.lead) || "It goes to the office just as you wrote it."}
                    words={(answer.kind === "partly" && answer.said?.more) || ""}
                    ask="Ask about my whole request"
                    onClick={() => send(askFor(query))}
                  />
                )}
                <ul className="pg-facings" data-count={results.length}>
                  {results.map((item, i) => (
                    <Facing key={item.id} item={item} withBrand named={asWritten} faced={results.length < 3 || (i === results.length - 1 && i % 2 === 0)} onAsk={(one) => send(askFor(query, one))} />
                  ))}
                </ul>
                {!asWritten && <Strip lead={answer.kind === "writing" ? "Need a different one?" : results.length === 1 ? "Not the one you need?" : "Not one of these?"} words={MORE} ask="Ask us" onClick={() => send(askForAnother(query))} />}
              </section>
            ) : (
              shelves.map((group) => (
                <section key={group.brand} className="pg-bay pg-wrap" data-brand={group.brand} aria-labelledby={`pg-${group.brand}`} style={rowHeight(group.items)}>
                  <h2 id={`pg-${group.brand}`} className="pg-unit-name">
                    {group.brand}
                  </h2>
                  <ul className="pg-facings" data-count={group.items.length}>
                    {group.items.map((item, i) => (
                      <Facing key={item.id} item={item} withBrand={false} faced={i === group.items.length - 1 && i % 2 === 0} onAsk={(one) => send(askFor(query, one))} />
                    ))}
                  </ul>
                  <Strip lead={MORE} words="" ask="Ask us" onClick={() => send(wanted ? askFor(query) : makeBrandAsk(group.brand))} />
                </section>
              ))
            )}
          </div>
        )}
      </div>
    </>
  );
}
