import { useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { Art } from "./Art";
import { WritingLine } from "./Tag";
import { useSettled } from "./useSettled";
import { makeGapAsk, makeItemAsk, type AskDraft } from "./ask";
import { BRAND_GROUPS, searchFeaturedItems, type PublishedItem } from "./data";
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
            {item.name}
          </span>
          <span className="pg-facing-unit">{item.unitShown}</span>
          <span className="pg-facing-ask">Ask</span>
        </span>
      </button>
    </li>
  );
}

/** The empty place at the end of a row. */
function Gap({ children, after, onClick }: { children: string; after: number; onClick: () => void }) {
  // When it starts a row of its own (two across on phones, four on tablets) it needs no height to match.
  return (
    <li className="pg-facing pg-facing-gap" data-alone-2={after % 2 === 0} data-alone-4={after % 4 === 0} data-alone-5={after % 5 === 0}>
      <button type="button" onClick={onClick}>
        <span className="pg-facing-deck" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="pg-facing-tag">
          <span className="pg-facing-name">{children}</span>
          <span className="pg-facing-ask">Ask us</span>
        </span>
      </button>
    </li>
  );
}

export function LinesPage({ onAsk }: { onAsk: (draft: AskDraft) => void }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const brand = parseBrand(searchParams.get("brand"));
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");

  const wanted = query.trim();
  const searching = wanted.length > 0;

  function selectBrand(next: BrandFilter) {
    const params = new URLSearchParams(searchParams);
    params.delete("q");
    if (next === "All") params.delete("brand");
    else params.set("brand", next);
    setSearchParams(params);
  }

  // Typing looks through every brand, whichever one is showing, and keeps the closest first.
  const results = useMemo(() => (searching ? searchFeaturedItems(wanted) : []), [searching, wanted]);
  const nothing = searching && results.length === 0;
  const groups = BRAND_GROUPS.filter((g) => brand === "All" || g.brand === brand);
  const spoken = useSettled(!searching ? "" : nothing ? `${wanted} isn’t one of these items. You can ask if we carry it.` : `${results.length} of our featured items match ${wanted}.`);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (nothing || !searching) onAsk(makeGapAsk(wanted));
    else if (results.length === 1 && results[0]) onAsk(makeItemAsk(results[0]));
    else (document.activeElement as HTMLElement | null)?.blur();
  }

  return (
    <>
      <section className="pg-head pg-wrap" aria-labelledby="pg-lines-title">
        <h1 id="pg-lines-title">Eleven we’ve featured</h1>
        <p>All from our 2024 and 2025 promotions, and only a small part of what we supply. If yours isn’t here, write it on the tag.</p>
      </section>

      <div className="pg-find">
        <form className="pg-wrap" onSubmit={submit} role="search">
          <div className="pg-find-tag">
            <WritingLine value={query} onChange={setQuery} label="Search the featured items, or write what you need" placeholder="What do you need?" question={nothing} />
          </div>
          <div className="pg-find-brands" role="group" aria-label="Show one brand">
            {BRAND_FILTERS.map((b) => (
              <button
                key={b}
                type="button"
                aria-pressed={!searching && brand === b}
                onClick={() => {
                  if (searching) setQuery("");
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
      </div>

      {nothing ? (
        <section className="pg-missing" aria-label="Not one of our featured items">
          <div className="pg-missing-picture">
            <Art name="shelf-wide" mobileName="shelf-phone" />
          </div>
          <div className="pg-missing-tag">
            <h2>
              Do you carry <span>{wanted}</span>?
            </h2>
            <p>It isn’t one of these eleven, so we can’t say from here. Ask and find out.</p>
            <div className="pg-tag-do">
              <button type="button" className="pg-btn" onClick={() => onAsk(makeGapAsk(wanted))}>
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
            <section aria-label="Matching items">
              <ul className="pg-facings" style={rowHeight(results)}>
                {results.map((item) => (
                  <Facing key={item.id} item={item} withBrand onAsk={onAsk} />
                ))}
                <Gap after={results.length} onClick={() => onAsk(makeGapAsk(wanted))}>{`Not the ${wanted} you need?`}</Gap>
              </ul>
            </section>
          ) : (
            groups.map((group) => (
              <section key={group.brand} aria-labelledby={`pg-${group.brand}`}>
                <h2 id={`pg-${group.brand}`} className="pg-wrap pg-unit-name">
                  {group.brand}
                </h2>
                <ul className="pg-facings" style={rowHeight(group.items)}>
                  {group.items.map((item) => (
                    <Facing key={item.id} item={item} withBrand={false} onAsk={onAsk} />
                  ))}
                  <Gap
                    after={group.items.length}
                    onClick={() =>
                      onAsk({
                        title: `Ask about ${group.brand}`,
                        about: [["Brand", group.brand]],
                        question: `Which other ${group.brand} products do you carry, and how are they packed?`,
                      })
                    }
                  >{`Another ${group.brand} product?`}</Gap>
                </ul>
              </section>
            ))
          )}
        </div>
      )}
    </>
  );
}
