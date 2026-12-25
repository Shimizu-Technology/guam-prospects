import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { makeGapAsk, type AskDraft } from "./ask";
import { PUBLISHED_ITEMS, type PublishedItem } from "./data";

const BRAND_FILTERS = ["All", "Armour", "AriZona", "Clorox"] as const;
type BrandFilter = (typeof BRAND_FILTERS)[number];

export function LinesPage({ onAsk }: { onAsk: (draft: AskDraft) => void }) {
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState<BrandFilter>("All");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PUBLISHED_ITEMS.filter((item) => {
      if (brand !== "All" && item.brand !== brand) return false;
      if (!q) return true;
      const hay = `${item.brand} ${item.name} ${item.category} ${item.unitShown}`.toLowerCase();
      return q.split(/\s+/).every((term) => hay.includes(term));
    });
  }, [brand, query]);

  const grouped = useMemo(() => {
    const order: PublishedItem["brand"][] = ["Armour", "AriZona", "Clorox"];
    return order
      .map((b) => ({
        brand: b,
        items: filtered.filter((i) => i.brand === b),
      }))
      .filter((g) => g.items.length > 0);
  }, [filtered]);

  function askItem(item: PublishedItem) {
    onAsk({
      title: `Ask about ${item.name}`,
      about: [
        ["Brand", item.brand],
        ["Item", item.name],
        ["Unit shown", item.unitShown],
      ],
      question: `Looking for wholesale case pack size and availability for ${item.brand} ${item.name}.`,
    });
  }

  return (
    <>
      <section className="pg-page-head" aria-labelledby="pg-lines-title">
        <div className="pg-wrap">
          <h1 id="pg-lines-title" className="pg-display pg-h1">
            What&rsquo;s listed online.
          </h1>
          <p>
            Pacific Grocers supplies over 5,000 food and non-food products imported from the United States, Japan,
            Korea, the Philippines, and other markets. These eleven items are the ones shown on their site—ask Pacific
            Grocers for wholesale case pack sizes, pricing, or any item not listed below.
          </p>
        </div>
      </section>

      <section className="pg-section-paper" aria-label="Published product list">
        <div className="pg-wrap">
          <div className="pg-lines-controls">
            <div className="pg-search-wrap">
              <input
                type="search"
                className="pg-search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search items or type what ran out…"
                aria-label="Search listed items"
              />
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

            <div className="pg-filter-row" role="group" aria-label="Filter by brand">
              {BRAND_FILTERS.map((b) => (
                <button
                  key={b}
                  type="button"
                  className="pg-filter-btn"
                  aria-pressed={brand === b}
                  onClick={() => setBrand(b)}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          {grouped.length > 0 ? (
            <div className="pg-brand-groups">
              {grouped.map((group) => (
                <div key={group.brand} className="pg-brand-shelf-group">
                  <h2 className="pg-brand-shelf-title">{group.brand}</h2>
                  <ul className="pg-item-list">
                    {group.items.map((item) => (
                      <li key={item.id} className="pg-item-row">
                        <div className="pg-item-main">
                          <span className="pg-item-name">{item.name}</span>
                          <span className="pg-item-unit">{item.unitShown}</span>
                        </div>
                        <button type="button" className="pg-brand-ask" onClick={() => askItem(item)}>
                          Ask
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <div className="pg-empty-shelf" role="status">
              <h2 className="pg-display pg-h3">
                {query.trim()
                  ? `“${query.trim()}” isn’t on this short published list.`
                  : "No listed items match that filter."}
              </h2>
              <p>
                Only eleven products are shown publicly here out of more than 5,000 food and non-food lines. You can
                ask Pacific Grocers directly whether they carry what you need.
              </p>
              <div className="pg-empty-actions">
                <button
                  type="button"
                  className="pg-btn pg-btn-yellow"
                  onClick={() => onAsk(makeGapAsk(query.trim()))}
                >
                  {query.trim() ? `Ask if they carry “${query.trim()}”` : "Ask Pacific Grocers"}
                </button>
                <button
                  type="button"
                  className="pg-brand-ask"
                  onClick={() => {
                    setQuery("");
                    setBrand("All");
                  }}
                >
                  Show all 11 listed items
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
