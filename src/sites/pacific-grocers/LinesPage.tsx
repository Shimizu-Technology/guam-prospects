import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useLocation, useSearchParams } from "react-router";
import { Art } from "./Art";
import { Answered, kept, WritingLine } from "./Tag";
import { useHeard, useSettled } from "./useSettled";
import { askFor, askForAnother, makeBrandAsk, type AskDraft } from "./ask";
import { answerTo, askLabel, sameAnswer, sentence, spokenFor, wordsFor, type Answer } from "./answer";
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

function Facing({ item, withBrand, onAsk }: { item: PublishedItem; withBrand: boolean; onAsk: (item: PublishedItem) => void }) {
  return (
    <li className="pg-facing">
      <button type="button" onClick={() => onAsk(item)}>
        <span className="pg-facing-deck">
          <span className="pg-solo" style={SOLO[item.id]}>
            <Art name={`solo-${item.id}`} sizes="240px" />
          </span>
        </span>
        <span className="pg-facing-tag">
          <span className="pg-facing-name">
            {withBrand && `${item.brand} `}
            {item.short}
          </span>
          {item.rest && <span className="pg-facing-unit">{item.rest}</span>}
          <span className="pg-facing-ask">Ask</span>
        </span>
      </button>
    </li>
  );
}

/** A yellow card that fills the rest of the row, shelf and rail. Alone in a row (two across on phones, four beyond that) it needs no shelf. */
function Gap({ title, after = 0, first = false, more = "We supply far more than we show.", ask = "Ask us", onClick }: { title: string; after?: number; /** It leads the row, so it isn't stretched to fill it. */ first?: boolean; more?: string; ask?: string; onClick: () => void }) {
  return (
    <li className="pg-facing pg-facing-gap" data-first={first} data-alone-2={after > 0 && after % 2 === 0} data-alone-4={after > 0 && after % 4 === 0}>
      <button type="button" onClick={onClick}>
        <span className="pg-facing-tag">
          <span className="pg-facing-name" style={{ "--longest": Math.max(...title.split(/\s+/).map((word) => word.length)) } as CSSProperties}>
            {kept(title)}
          </span>
          <span className="pg-facing-unit">{kept(more)}</span>
          <span className="pg-facing-ask">{ask}</span>
        </span>
      </button>
    </li>
  );
}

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
   * The address keeps up with the line, in the entry they're on, so Back returns to these words. It's written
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
  useEffect(() => {
    if (heard) keep(heard);
  }, [heard]);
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
  const alone = results.length === 1;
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
                <ul className="pg-facings" data-count={results.length + 1}>
                  {asWritten && (
                    <Gap
                      first
                      title={together ? askLabel(answer) : answer.kind === "related" ? `Ask about ${answer.asked}` : "Ask it your way"}
                      more={together ? "One message asks about them together." : answer.kind === "related" ? `We’ve featured ${answer.featured.names}${answer.featured.unit}.` : answer.kind === "partly" && answer.said ? sentence({ before: "", ...answer.said }) : "The whole line goes to the office, just as you wrote it."}
                      ask="Ask"
                      onClick={() => send(askFor(query))}
                    />
                  )}
                  {results.map((item) => (
                    <Facing key={item.id} item={item} withBrand onAsk={(one) => send(askFor(query, one))} />
                  ))}
                  {!asWritten && <Gap after={results.length} title={answer.kind === "writing" ? "Need a different one?" : alone ? "Not the one you need?" : "Not one of these?"} onClick={() => send(askForAnother(query))} />}
                </ul>
              </section>
            ) : (
              shelves.map((group) => (
                <section key={group.brand} className="pg-bay pg-wrap" data-brand={group.brand} aria-labelledby={`pg-${group.brand}`} style={rowHeight(group.items)}>
                  <h2 id={`pg-${group.brand}`} className="pg-unit-name">
                    {group.brand}
                  </h2>
                  <ul className="pg-facings" data-count={group.items.length + 1}>
                    {group.items.map((item) => (
                      <Facing key={item.id} item={item} withBrand={false} onAsk={(one) => send(askFor(query, one))} />
                    ))}
                    <Gap after={group.items.length} title={`Need another ${group.brand} product?`} onClick={() => send(makeBrandAsk(group.brand))} />
                  </ul>
                </section>
              ))
            )}
          </div>
        )}
      </div>
    </>
  );
}
