import { useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { Art } from "./Art";
import { WritingLine } from "./Tag";
import { useHeard, useSettled } from "./useSettled";
import { makeBrandAsk, makeGapAsk, makeItemAsk, type AskDraft } from "./ask";
import { answerTo, listFor } from "./answer";
import { BRAND_GROUPS, type PublishedItem } from "./data";
import { rowHeight, SOLO } from "./sizes";

const BRAND_FILTERS = ["All", "Armour", "AriZona", "Clorox"] as const;
type BrandFilter = (typeof BRAND_FILTERS)[number];

function parseBrand(value: string | null): BrandFilter {
  if (value === "Armour" || value === "AriZona" || value === "Clorox") return value;
  return "All";
}

function Facing({ item, withBrand, onAsk }: { item: PublishedItem; withBrand: boolean; onAsk: (draft: AskDraft) => void }) {
  return (
    <li className="pg-facing">
      <button type="button" onClick={() => onAsk(makeItemAsk(item))}>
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
function Gap({ children, after, ask = "Ask us", onClick }: { children: string; after: number; ask?: string; onClick: () => void }) {
  return (
    <li className="pg-facing pg-facing-gap" data-alone-2={after % 2 === 0} data-alone-4={after % 4 === 0}>
      <button type="button" onClick={onClick}>
        <span className="pg-facing-tag">
          <span className="pg-facing-name" style={{ "--longest": Math.max(...children.split(/\s+/).map((word) => word.length)) } as CSSProperties}>
            {children}
          </span>
          <span className="pg-facing-unit">We supply far more than we show.</span>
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
  const searching = heard.length > 0;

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

  // Typing looks through every brand, whichever one is showing, and keeps the closest first.
  const results = useMemo(() => (searching ? listFor(heard) : []), [searching, heard]);
  const nothing = searching && results.length === 0;
  const asked = nothing ? answerTo(heard, true) : null;
  const near = asked?.kind === "question" ? asked.near : undefined;
  // With everything showing, the brands with fewer items share a shelf on wide screens.
  const [cans, ...bottles] = BRAND_GROUPS;
  const shelves = brand === "All" ? [cans ? [cans] : [], bottles] : [BRAND_GROUPS.filter((g) => g.brand === brand)];
  const spoken = useSettled(!searching ? "" : nothing ? `${heard} isn’t one of these items. You can ask if we carry it.` : `${results.length} of our featured items match ${heard}.`);

  function submit(e: FormEvent) {
    e.preventDefault();
    // Enter can beat the pause, so the ask goes by what's written now.
    const now = wanted ? listFor(wanted) : [];
    if (now.length === 0) onAsk(makeGapAsk(wanted));
    else if (now.length === 1 && now[0]) onAsk(makeItemAsk(now[0]));
    else (document.activeElement as HTMLElement | null)?.blur();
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
            {spoken}
          </span>
      </form>

      {/* The empty shelf is fetched as soon as the line is touched, so it's there if the answer is a question. */}
      {reached && !nothing && (
        <div hidden>
          <Art name="shelf-wide" mobileName="shelf-phone" priority />
        </div>
      )}
      {nothing ? (
        <section className="pg-missing" data-found="none" aria-label="Not one of our featured items">
          <div className="pg-missing-picture">
            <Art name="shelf-wide" mobileName="shelf-phone" />
          </div>
          <div className="pg-missing-tag">
            <h2>
              Do you carry <span>{heard}</span>?
            </h2>
            <p>
              {near ? `The one we’ve featured is ${near.brand} ${near.short}. For this, ask us.` : "It isn’t one of these eleven, so we can’t say from here. Ask and find out."}
            </p>
            <div className="pg-tag-do">
              <button type="button" className="pg-btn" onClick={() => onAsk(makeGapAsk(heard))}>
                Ask if we carry it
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
            <section className="pg-bay pg-wrap" aria-label="Matching items" style={rowHeight(results)}>
              <ul className="pg-facings" data-count={results.length + 1}>
                {results.map((item) => (
                  <Facing key={item.id} item={item} withBrand onAsk={onAsk} />
                ))}
                <Gap after={results.length} onClick={() => onAsk(makeGapAsk(heard))}>{`Not the ${heard} you need?`}</Gap>
              </ul>
            </section>
          ) : (
            shelves.map((shelf) => (
              <div key={shelf[0]?.brand} className={shelf.length > 1 ? "pg-shared" : undefined}>
                {shelf.map((group, i) => (
                  <section key={group.brand} className="pg-bay pg-wrap" data-brand={group.brand} aria-labelledby={`pg-${group.brand}`} style={rowHeight(shelf.flatMap((g) => g.items))}>
                    <h2 id={`pg-${group.brand}`} className="pg-unit-name">
                      {group.brand}
                    </h2>
                    <ul className="pg-facings" data-count={group.items.length + 1}>
                      {group.items.map((item) => (
                        <Facing key={item.id} item={item} withBrand={false} onAsk={onAsk} />
                      ))}
                      <Gap after={group.items.length} onClick={() => onAsk(i > 0 ? makeGapAsk("") : makeBrandAsk(group.brand))}>
                        Need a different one?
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
