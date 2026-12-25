import { useState } from "react";
import { useSearchParams } from "react-router";
import { X } from "lucide-react";
import type { AskRequest } from "./Layout";
import { BUSINESS, GROUP_LABELS, PRODUCTS, type ProductGroup, type ProductLine } from "./data";

interface RangePageProps {
  onAskProduct: (product: ProductLine) => void;
  onAsk: (req: AskRequest) => void;
}

const GROUPS: (ProductGroup | "all")[] = ["all", "fountain", "harmon", "cooler", "gatorade"];

function initialGroupFrom(param: string | null): ProductGroup | "all" {
  if (param && GROUPS.includes(param as ProductGroup | "all")) {
    return param as ProductGroup | "all";
  }
  return "all";
}

export function RangePage({ onAskProduct, onAsk }: RangePageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [group, setGroup] = useState<ProductGroup | "all">(() => initialGroupFrom(searchParams.get("group")));
  const [query, setQuery] = useState("");

  function selectGroup(next: ProductGroup | "all") {
    setGroup(next);
    if (next === "all") {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ group: next }, { replace: true });
    }
  }

  const needle = query.trim().toLowerCase();
  const filtered = PRODUCTS.filter((item) => {
    if (group !== "all" && item.group !== group) return false;
    if (!needle) return true;
    const hay = `${item.name} ${item.brand} ${item.category} ${item.pack ?? ""} ${item.guamNote ?? ""} ${item.seal ? "2026 guam product seal harmon" : ""}`.toLowerCase();
    return needle.split(/\s+/).every((tok) => hay.includes(tok));
  });

  function countFor(g: ProductGroup | "all") {
    if (g === "all") return PRODUCTS.length;
    return PRODUCTS.filter((p) => p.group === g).length;
  }

  return (
    <>
      <section className="pg-page-head" aria-labelledby="pg-range-heading">
        <div className="pg-wrap">
          <div className="pg-section-head">
            <h1 id="pg-range-heading" className="pg-h1-sub">
              Full beverage &amp; ice lineup.
            </h1>
            <p className="pg-section-lede">
              Twenty-six lines supplied on Guam by Pepsi Guam Bottling, from 5-gallon fountain syrups and
              Harmon-bottled Guam Product Seal drinks to cans, 20 oz bottles, and Gatorade. Ask to confirm current
              availability and unlisted pack sizes.
            </p>
          </div>
        </div>
      </section>

      <section className="pg-band-white" aria-label="Searchable lineup">
        <div className="pg-wrap">
          <div className="pg-filter-bar">
            <div className="pg-tabs" role="group" aria-label="Filter by section">
              {GROUPS.map((g) => (
                <button
                  key={g}
                  type="button"
                  className="pg-tab"
                  aria-pressed={group === g}
                  onClick={() => selectGroup(g)}
                >
                  {GROUP_LABELS[g]} ({countFor(g)})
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
                placeholder="Search Dr Pepper, Gatorade, ice…"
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

          <p className="pg-results-count" aria-live="polite">
            Showing {filtered.length} of {PRODUCTS.length} lines
            {group !== "all" ? ` in ${GROUP_LABELS[group]}` : ""}
            {query.trim() ? ` matching “${query.trim()}”` : ""}.
          </p>

          {filtered.length > 0 ? (
            <ul className="pg-ledger">
              {filtered.map((item) => (
                <li key={item.id} className="pg-ledger-row">
                  <div className="pg-ledger-main">
                    <p className="pg-row-name">{item.name}</p>
                    <p className="pg-row-meta">
                      {item.brand} · {item.pack ?? item.category}
                      {item.seal ? " · 2026 Guam Product Seal" : ""}
                    </p>
                    {item.guamNote && <p className="pg-row-note">{item.guamNote}</p>}
                  </div>
                  <button type="button" className="pg-row-ask" onClick={() => onAskProduct(item)}>
                    Ask
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="pg-empty-state">
              <h2 className="pg-h3">No line matches “{query.trim()}”.</h2>
              <p>
                Only published lines from Pepsi Guam Bottling are listed here. If you&apos;re looking for another
                flavor, bottle size, or case pack, ask the Harmon office directly.
              </p>
              <div className="pg-inline-actions">
                <button
                  type="button"
                  className="pg-btn pg-btn-ink"
                  onClick={() => {
                    setQuery("");
                    selectGroup("all");
                  }}
                >
                  Show all 26 lines
                </button>
                <button
                  type="button"
                  className="pg-btn pg-btn-red"
                  onClick={() =>
                    onAsk({
                      title: "Ask about another product",
                      about: [
                        ["Looking for", query.trim() || GROUP_LABELS[group]],
                        ["Office", `${BUSINESS.shortAddress} · ${BUSINESS.phone}`],
                      ],
                      question: `Do you currently supply ${query.trim() || "this beverage"} on Guam, and what pack sizes are available?`,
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
