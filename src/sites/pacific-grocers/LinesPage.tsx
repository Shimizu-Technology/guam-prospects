import { useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { Art } from "./Art";
import { WritingLine } from "./Tag";
import { useHeard, useSettled } from "./useSettled";
import { askAsTyped, askFor, makeBrandAsk, type AskDraft } from "./ask";
import { answerTo, askLabel, requestIn, spokenFor, wordsFor, type Request } from "./answer";
import { BRAND_GROUPS, type PublishedItem } from "./data";
import { rowHeight, SOLO } from "./sizes";

const BRAND_FILTERS = ["All", "Armour", "AriZona", "Clorox"] as const;
type BrandFilter = (typeof BRAND_FILTERS)[number];

function parseBrand(value: string | null): BrandFilter {
  if (value === "Armour" || value === "AriZona" || value === "Clorox") return value;
  return "All";
}

/** What they wrote, ready for a question mark. */
const asText = ({ whole, typed, wanted }: Request) => (whole ? typed.replace(/[\s?!.,]+$/, "") : wanted);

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
function Gap({ children, after, more = "We supply far more than we show.", ask = "Ask us", onClick }: { children: string; after: number; more?: string; ask?: string; onClick: () => void }) {
  return (
    <li className="pg-facing pg-facing-gap" data-alone-2={after > 0 && after % 2 === 0} data-alone-4={after > 0 && after % 4 === 0}>
      <button type="button" onClick={onClick}>
        <span className="pg-facing-tag">
          <span className="pg-facing-name" style={{ "--longest": Math.max(...children.split(/\s+/).map((word) => word.length)) } as CSSProperties}>
            {children}
          </span>
          <span className="pg-facing-unit">{more}</span>
          <span className="pg-facing-ask">{ask}</span>
        </span>
      </button>
    </li>
  );
}

export function LinesPage({ onAsk }: { onAsk: (draft: AskDraft) => void }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const brand = parseBrand(searchParams.get("brand"));
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [reached, setReached] = useState(false);

  const wanted = query.trim();
  const heard = useHeard(wanted);
  const rested = useSettled(wanted, 2600) === wanted;
  // The same reading as Home. While they're still writing, it shows what it could become without calling that a match.
  const answer = useMemo(() => answerTo(heard, rested && heard === wanted), [heard, wanted, rested]);
  const results = "items" in answer ? answer.items : answer.kind === "writing" && heard ? answer.likely : [];
  const nothing = answer.kind === "question";
  const searching = nothing || results.length > 0;

  /** Typing looks everywhere, so a brand or an old search left in the address would be wrong. */
  function write(value: string) {
    setQuery(value);
    if (!value || (!searchParams.has("brand") && !searchParams.has("q"))) return;
    const params = new URLSearchParams(searchParams);
    params.delete("brand");
    params.delete("q");
    setSearchParams(params, { replace: true, preventScrollReset: true });
  }

  function selectBrand(next: BrandFilter) {
    const params = new URLSearchParams(searchParams);
    params.delete("q");
    if (next === "All") params.delete("brand");
    else params.set("brand", next);
    setSearchParams(params);
  }

  // With everything showing, the brands with fewer items share a shelf on wide screens.
  const [cans, ...bottles] = BRAND_GROUPS;
  const shelves = brand === "All" ? [cans ? [cans] : [], bottles] : [BRAND_GROUPS.filter((g) => g.brand === brand)];
  // The question on the big tag is always the one on the line, since that's what goes to the office.
  const request = requestIn(nothing ? wanted : heard);
  const said = wordsFor(answer);
  /** Every Ask goes by what's on the line at that moment, not by the last answer. */
  const askAbout = (item: PublishedItem) => onAsk(askFor(query, item));

  const together = answer.kind === "many" && answer.list;
  const related = (answer.kind === "related" || together) && (
    <Gap after={results.length > 1 ? results.length : 0} more={together ? "One message can ask about all of them." : `${said.lead} ${said.more}`} ask={askLabel(answer, heard)} onClick={() => onAsk(askFor(query))}>
      {`${asText(request)}?`}
    </Gap>
  );

  function submit(e: FormEvent) {
    e.preventDefault();
    const now = answerTo(wanted, true);
    if (now.kind === "many" && !now.list) (document.activeElement as HTMLElement | null)?.blur();
    else onAsk(askFor(query));
  }

  return (
    <>
      <section className="pg-head pg-wrap" data-tucked={nothing} aria-labelledby="pg-lines-title">
        <h1 id="pg-lines-title">Eleven items we’ve featured</h1>
        <p>All from our 2024 and 2025 promotions, and only a small part of what we supply. If yours isn’t here, write it on the tag.</p>
      </section>

      <form className="pg-find" onSubmit={submit} role="search">
          <div className="pg-find-bar">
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
                onClick={() => {
                  setQuery("");
                  selectBrand(b);
                }}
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
      {nothing ? (
        <section className="pg-missing" data-found="none" aria-label="Your question">
          <div className="pg-missing-picture">
            <Art name="shelf-wide" mobileName="shelf-phone" />
          </div>
          <div className="pg-missing-tag">
            <h2>
              {request.whole ? "" : "Do you carry "}
              <span>{asText(request)}</span>?
            </h2>
            <p>{said.more}</p>
            <div className="pg-tag-do">
              <button type="button" className="pg-btn" onClick={() => onAsk(askFor(query))}>
                {askLabel(answer, wanted)}
              </button>
              <button
                type="button"
                className="pg-quiet"
                onClick={() => {
                  setQuery("");
                  selectBrand("All");
                }}
              >
                Show all eleven
              </button>
            </div>
          </div>
        </section>
      ) : (
        <div className="pg-unit">
          {searching ? (
            <section className="pg-bay pg-wrap" aria-label={answer.kind === "related" ? "Featured in another size or count" : "Featured items for what you wrote"} style={rowHeight(results)}>
              <ul className="pg-facings" data-count={results.length + 1}>
                {related && results.length === 1 && related}
                {results.map((item) => (
                  <Facing key={item.id} item={item} withBrand onAsk={askAbout} />
                ))}
                {related ? (
                  results.length > 1 && related
                ) : (
                  <Gap after={results.length} onClick={() => onAsk(askAsTyped(query))}>
                    {answer.kind === "writing" ? "Need a different one?" : `Not the ${request.wanted} you need?`}
                  </Gap>
                )}
              </ul>
            </section>
          ) : (
            shelves.map((shelf) => (
              <div key={shelf[0]?.brand} className={shelf.length > 1 ? "pg-shared" : undefined}>
                {shelf.map((group) => (
                  <section key={group.brand} className="pg-bay pg-wrap" data-brand={group.brand} data-all={brand === "All"} aria-labelledby={`pg-${group.brand}`} style={rowHeight(shelf.flatMap((g) => g.items))}>
                    <h2 id={`pg-${group.brand}`} className="pg-unit-name">
                      {group.brand}
                    </h2>
                    <ul className="pg-facings" data-count={group.items.length + 1}>
                      {group.items.map((item) => (
                        <Facing key={item.id} item={item} withBrand={false} onAsk={askAbout} />
                      ))}
                      <Gap after={group.items.length} onClick={() => onAsk(makeBrandAsk(group.brand))}>
                        {`Need another ${group.brand} product?`}
                      </Gap>
                    </ul>
                  </section>
                ))}
              </div>
            ))
          )}
        </div>
      )}
    </>
  );
}
