import { useState } from "react";
import { X } from "lucide-react";
import type { AskRequest } from "./Layout";
import { BUSINESS, GROUP_LABELS, PRODUCTS, type ProductGroup, type ProductLine } from "./data";

interface RangePageProps {
  onAskProduct: (product: ProductLine) => void;
  onAsk: (req: AskRequest) => void;
}

const GROUPS: (ProductGroup | "all")[] = ["all", "fountain", "harmon", "cooler", "gatorade"];

export function RangePage({ onAskProduct, onAsk }: RangePageProps) {
  const [group, setGroup] = useState<ProductGroup | "all">("all");
  const [query, setQuery] = useState("");

  const needle = query.trim().toLowerCase();
  const filtered = PRODUCTS.filter((item) => {
    if (group !== "all" && item.group !== group) return false;
    if (!needle) return true;
    const hay = `${item.code} ${item.name} ${item.brand} ${item.category} ${item.pack} ${item.sourceLabel} ${item.guamCallout ?? ""}`.toLowerCase();
    return needle.split(/\s+/).every((tok) => hay.includes(tok));
  });

  function countFor(g: ProductGroup | "all") {
    if (g === "all") return PRODUCTS.length;
    return PRODUCTS.filter((p) => p.group === g).length;
  }

  return (
    <>
      <section className="pg-band-navy" style={{ paddingBlock: "clamp(30px, 4.5vw, 56px)" }} aria-labelledby="pg-range-heading">
        <div className="pg-wrap">
          <div className="pg-section-head" style={{ borderBottom: 0, paddingBottom: 0 }}>
            <div>
              <p className="pg-kicker" style={{ margin: "0 0 8px", color: "var(--pg-lemon)" }}>
                26 verified lines · Harmon plant &amp; Guam wholesale
              </p>
              <h1 id="pg-range-heading" className="pg-h2">
                Full beverage &amp; ice lineup.
              </h1>
            </div>
            <p className="pg-section-lede">
              Filter by fountain &amp; CO2, locally packaged Harmon lines (2026 Guam Product Seal), packaged cans &amp;
              20 oz bottles, or Gatorade. Items marked &ldquo;Line supplied&rdquo; come from verified 2026 Guam supply
              records—ask Pepsi Guam Bottling to confirm current stock and case sizes.
            </p>
          </div>
        </div>
      </section>

      <section className="pg-band-light" aria-label="Searchable product directory">
        <div className="pg-wrap">
          <div className="pg-filter-bar" style={{ marginTop: 0 }}>
            <div className="pg-tabs" role="group" aria-label="Filter by operation">
              {GROUPS.map((g) => (
                <button
                  key={g}
                  type="button"
                  className="pg-tab"
                  aria-pressed={group === g}
                  onClick={() => setGroup(g)}
                >
                  {GROUP_LABELS[g]}{" "}
                  <span className="pg-mono" style={{ opacity: 0.72, fontSize: "0.78rem" }}>
                    ({countFor(g)})
                  </span>
                </button>
              ))}
            </div>

            <div className="pg-search-wrap">
              <label htmlFor="pg-range-search" className="sr-only">
                Search drinks, brands, or pack sizes
              </label>
              <input
                id="pg-range-search"
                type="search"
                className="pg-search-input"
                placeholder="Search Dr Pepper, BIB, Gatorade, ice…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  type="button"
                  className="pg-search-clear"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <p
            className="pg-mono"
            style={{ margin: "16px 0 6px", fontSize: "0.78rem", color: "var(--pg-muted)" }}
            aria-live="polite"
          >
            SHOWING {filtered.length} OF {PRODUCTS.length} LINES
            {group !== "all" ? ` · ${GROUP_LABELS[group].toUpperCase()}` : ""}
            {query.trim() ? ` · FILTER “${query.trim().toUpperCase()}”` : ""}
          </p>

          {filtered.length > 0 ? (
            <ul className="pg-ledger">
              {filtered.map((item) => (
                <li key={item.id} className="pg-ledger-row">
                  <span className="pg-row-code">{item.code}</span>
                  <div>
                    <p className="pg-row-name">{item.name}</p>
                    <p className="pg-row-sub">
                      {item.brand} · {item.category} · {item.sourceLabel}
                    </p>
                    {item.guamCallout && <span className="pg-row-guam-note">{item.guamCallout}</span>}
                  </div>
                  <span className="pg-row-pack">{item.pack}</span>
                  <button type="button" className="pg-row-ask" onClick={() => onAskProduct(item)}>
                    Ask
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div
              style={{
                marginTop: "24px",
                padding: "28px 24px",
                background: "var(--pg-steel)",
                border: "1px solid var(--pg-line)",
                borderRadius: "3px",
              }}
            >
              <h2 className="pg-display" style={{ margin: "0 0 8px", fontSize: "1.8rem" }}>
                No line matches “{query.trim()}”.
              </h2>
              <p style={{ margin: "0 0 18px", maxWidth: "56ch", color: "var(--pg-muted)" }}>
                Only verified lines from public 2026 Guam Product Seal and Guam supply records are listed here. If
                you&apos;re looking for another flavor, bottle size, or case pack, ask Pepsi Guam Bottling directly.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                <button
                  type="button"
                  className="pg-btn pg-btn-ink"
                  onClick={() => {
                    setQuery("");
                    setGroup("all");
                  }}
                >
                  Reset filters
                </button>
                <button
                  type="button"
                  className="pg-btn pg-btn-red"
                  onClick={() =>
                    onAsk({
                      title: "Ask about another product or pack",
                      about: [
                        ["Searched for", query.trim() || GROUP_LABELS[group]],
                        ["Office", `${BUSINESS.shortAddress} · ${BUSINESS.phone}`],
                      ],
                      question: `Do you currently supply ${query.trim() || "this item"} on Guam, and what pack sizes are available?`,
                    })
                  }
                >
                  Ask about “{query.trim() || "another item"}”
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
