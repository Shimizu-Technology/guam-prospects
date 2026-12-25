import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { Pencil, X } from "lucide-react";
import { makeGapAsk, makeItemAsk, type AskDraft } from "./ask";
import { PUBLISHED_ITEMS, searchFeaturedItems, type PublishedItem } from "./data";
import { formatCartonLines } from "./shelfText";

const BRAND_FILTERS = ["All", "Armour", "AriZona", "Clorox"] as const;
type BrandFilter = (typeof BRAND_FILTERS)[number];

function parseBrand(value: string | null): BrandFilter {
  if (value === "Armour" || value === "AriZona" || value === "Clorox") return value;
  return "All";
}

export function LinesPage({ onAsk }: { onAsk: (draft: AskDraft) => void }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const brand = parseBrand(searchParams.get("brand"));
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [focused, setFocused] = useState(false);

  const trimmed = query.trim();
  const isSearching = trimmed.length > 0;
  const isActive = focused || isSearching;

  function selectBrand(next: BrandFilter) {
    const params = new URLSearchParams(searchParams);
    if (next === "All") {
      params.delete("brand");
    } else {
      params.set("brand", next);
    }
    setSearchParams(params);
  }

  /**
   * Typing searches EVERY brand regardless of active brand filter and preserves
   * searchItems's relevance order. Without a query, filter by URL brand param.
   */
  const searchResults = useMemo(
    () => (isSearching ? searchFeaturedItems(trimmed) : []),
    [isSearching, trimmed],
  );

  const groupedByBrand = useMemo(() => {
    const order: PublishedItem["brand"][] = ["Armour", "AriZona", "Clorox"];
    return order
      .filter((b) => brand === "All" || b === brand)
      .map((b) => ({
        brand: b,
        items: PUBLISHED_ITEMS.filter((i) => i.brand === b),
      }));
  }, [brand]);

  const hasVisibleItems = isSearching ? searchResults.length > 0 : groupedByBrand.length > 0;

  const isEmptySearch = isSearching && searchResults.length === 0;

  return (
    <>
      <section className="pg-page-head pg-page-head-lines" data-empty={isEmptySearch} aria-labelledby="pg-lines-title">
        <div className="pg-wrap pg-page-head-grid">
          <h1 id="pg-lines-title" className="pg-display pg-h1">
            A few we’ve featured.
          </h1>
          <p className="pg-page-head-copy">
            Eleven items from 2024 and 2025 promotions, out of over 5,000 food and non-food products Pacific Grocers
            supplies in bulk. Everything else is a question away.
          </p>
        </div>
      </section>

      {/* Steel shelf deck + extruded price rail carrying the yellow shelf-tag search input */}
      <div className="pg-contact-deck pg-lines-deck" data-empty={isEmptySearch} aria-hidden="true" />
      <div className="pg-lines-rail" data-empty={isEmptySearch}>
        <div className="pg-wrap pg-lines-rail-inner">
          <div className="pg-tag-slot pg-lines-tag-slot" data-idle={!isActive}>
            <div className="pg-tag-paper">
              <Pencil className="pg-tag-pencil" size={17} strokeWidth={2.2} aria-hidden="true" />
              <div className="pg-tag-input-wrap">
                {!isActive && <span className="pg-tag-caret" aria-hidden="true" />}
                <input
                  id="pg-lines-search"
                  type="search"
                  className="pg-tag-input pg-lines-search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  placeholder="Search items or ask…"
                  aria-label="Search featured items"
                  autoComplete="off"
                />
              </div>
              {query.length > 0 && (
                <button
                  type="button"
                  className="pg-tag-clear"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="pg-filter-row" role="group" aria-label="Filter by brand">
            {BRAND_FILTERS.map((b) => (
              <button
                key={b}
                type="button"
                className="pg-filter-btn"
                aria-pressed={!isSearching && brand === b}
                onClick={() => {
                  if (isSearching) setQuery("");
                  selectBrand(b);
                }}
              >
                {b}
              </button>
            ))}
          </div>
        </div>
      </div>

      <section className="pg-section-paper pg-lines-body" aria-label="Featured product lines">
        <div className="pg-wrap">
          {isSearching && searchResults.length > 0 ? (
            <>
              <p className="pg-search-summary" role="status">
                {searchResults.length === 1
                  ? "1 featured item matches"
                  : `${searchResults.length} featured items match`}{" "}
                “{trimmed}”{brand !== "All" ? " across all brands" : ""}.
              </p>
              <ul className="pg-item-list pg-search-results-list">
                {searchResults.map((item) => (
                  <li key={item.id} className="pg-item-row">
                    <div className="pg-item-main">
                      <span className="pg-item-name">
                        <strong className="pg-item-brand-prefix">{item.brand}</strong> {item.name}
                      </span>
                      <span className="pg-item-unit">{item.unitShown}</span>
                    </div>
                    <button type="button" className="pg-brand-ask" onClick={() => onAsk(makeItemAsk(item))}>
                      Ask
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : !isSearching ? (
            <div className="pg-brand-groups">
              {groupedByBrand.map((group) => (
                <div key={group.brand} className="pg-brand-shelf-group">
                  <h2 className="pg-brand-shelf-title">{group.brand}</h2>
                  <ul className="pg-item-list">
                    {group.items.map((item) => (
                      <li key={item.id} className="pg-item-row">
                        <div className="pg-item-main">
                          <span className="pg-item-name">{item.name}</span>
                          <span className="pg-item-unit">{item.unitShown}</span>
                        </div>
                        <button type="button" className="pg-brand-ask" onClick={() => onAsk(makeItemAsk(item))}>
                          Ask
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            /* Empty search state: Ask button sits directly beneath heading so it stays above the phone keyboard */
            <div className="pg-empty-shelf" role="status">
              <div className="pg-empty-main">
                <h2 className="pg-display pg-h3">“{trimmed}” isn’t among these 11 featured items.</h2>
                <div className="pg-empty-actions">
                  <button
                    type="button"
                    className="pg-btn pg-btn-yellow"
                    onClick={() => onAsk(makeGapAsk(trimmed))}
                  >
                    Ask if they carry “{trimmed}”
                  </button>
                  <button
                    type="button"
                    className="pg-brand-ask"
                    onClick={() => {
                      setQuery("");
                      selectBrand("All");
                    }}
                  >
                    Show all 11 items
                  </button>
                </div>
                <p>
                  These 11 items are a small sample of Pacific Grocers’ 5,000+ food and non-food products. Ask
                  Barrigada directly whether they carry what you need.
                </p>
              </div>
              <div className="pg-empty-carton" aria-hidden="true">
                <span className="pg-empty-carton-q">?</span>
                {formatCartonLines(trimmed, 12).map((line, i) => (
                  <span key={`${line}-${i}`} className="pg-empty-carton-word">
                    {line}
                  </span>
                ))}
              </div>
            </div>
          )}

          {hasVisibleItems && (
            <div className="pg-lines-end-ask">
              <p>
                Need something outside these 11 featured items? Pacific Grocers supplies over 5,000 food and non-food
                products.
              </p>
              <button type="button" className="pg-btn" onClick={() => onAsk(makeGapAsk(trimmed))}>
                Ask about another item
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
