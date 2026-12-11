import { useEffect, useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Info, Plus, Search, ShoppingBag, SlidersHorizontal, X } from "lucide-react";
import { useSearchParams } from "react-router";
import { ScrollRow } from "../components/ScrollRow";
import { useDistributor } from "../context";
import {
  formatCount,
  formatPackSummary,
  matchesCatalogQuery,
  pluralize,
  resolveDeskForItem,
} from "../utils";

const PAGE_SIZE = 40;

export function CatalogPage() {
  const {
    site,
    catalog,
    catalogStatus,
    catalogItems,
    desks,
    quoteItems,
    addToQuote,
    openPriceRequest,
    setQuoteSheetOpen,
  } = useDistributor();

  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [selectedCategory, setSelectedCategory] = useState(() => searchParams.get("category") ?? "All");
  const [selectedBrand, setSelectedBrand] = useState(() => searchParams.get("brand") ?? "All");
  const [page, setPage] = useState(1);

  // Keep state aligned if user navigates via brand link or quick-finder link
  useEffect(() => {
    const qParam = searchParams.get("q") ?? "";
    const catParam = searchParams.get("category") ?? "All";
    const brandParam = searchParams.get("brand") ?? "All";
    setQuery(qParam);
    setSelectedCategory(catParam);
    setSelectedBrand(brandParam);
    setPage(1);
  }, [searchParams]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of catalogItems) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return [
      { name: "All", count: catalogItems.length },
      ...[...counts.entries()].map(([name, count]) => ({ name, count })),
    ];
  }, [catalogItems]);

  const brands = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of catalogItems) {
      if (selectedCategory !== "All" && item.category !== selectedCategory) continue;
      if (!item.brand.trim()) continue;
      counts.set(item.brand, (counts.get(item.brand) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [catalogItems, selectedCategory]);

  const filteredItems = useMemo(() => {
    return catalogItems.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) return false;
      if (selectedBrand !== "All" && item.brand !== selectedBrand) return false;
      return matchesCatalogQuery(item, query);
    });
  }, [catalogItems, query, selectedBrand, selectedCategory]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const visibleItems = useMemo(
    () => filteredItems.slice(startIndex, startIndex + PAGE_SIZE),
    [filteredItems, startIndex],
  );

  const quoteMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of quoteItems) {
      map.set(entry.item.id, entry.quantity);
    }
    return map;
  }, [quoteItems]);

  function syncUrl(nextQuery: string, nextCat: string, nextBrand: string) {
    const next = new URLSearchParams(searchParams);
    if (nextQuery.trim()) next.set("q", nextQuery.trim());
    else next.delete("q");
    if (nextCat && nextCat !== "All") next.set("category", nextCat);
    else next.delete("category");
    if (nextBrand && nextBrand !== "All") next.set("brand", nextBrand);
    else next.delete("brand");
    setSearchParams(next, { replace: true });
  }

  function handleCategoryChange(cat: string) {
    setSelectedCategory(cat);
    setSelectedBrand("All");
    setPage(1);
    syncUrl(query, cat, "All");
  }

  function handleBrandChange(brand: string) {
    setSelectedBrand(brand);
    setPage(1);
    syncUrl(query, selectedCategory, brand);
  }

  function handleQueryChange(val: string) {
    setQuery(val);
    setPage(1);
  }

  function clearAllFilters() {
    setQuery("");
    setSelectedCategory("All");
    setSelectedBrand("All");
    setPage(1);
    syncUrl("", "All", "All");
  }

  const hasActiveFilters = Boolean(query.trim() || selectedCategory !== "All" || selectedBrand !== "All");

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--dist-primary)]">
            Product Catalog
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--dist-navy)] sm:text-3xl">
            {site.shortName} Wholesale Catalog
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--dist-muted)]">
            Search by product description, brand name, or item number. Tap “Ask for a price” on any
            line or build a quote list to send in one request.
          </p>
        </div>

        {quoteItems.length > 0 && (
          <button
            type="button"
            onClick={() => setQuoteSheetOpen(true)}
            className="pressable inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--dist-navy)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--dist-primary)]"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">Review quote list ({quoteItems.length})</span>
          </button>
        )}
      </div>

      {/* Published stock/pricing disclaimer */}
      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[var(--dist-border)] bg-[var(--dist-tint)]/70 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--dist-navy)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--dist-primary)]" aria-hidden="true" />
        <p className="min-w-0">
          {catalog?.disclaimer ??
            `Lists show items ${site.businessName} may carry. For current pricing and available stock, request a quote or call ${site.primaryPhone}.`}
        </p>
      </div>

      {/* Search & Filter Controls */}
      <div className="mt-5 rounded-2xl border border-[var(--dist-border)] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Instant Search */}
          <div className="relative md:col-span-7">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="catalog-search" className="sr-only">
              Search product description, brand, or item number
            </label>
            <input
              id="catalog-search"
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Search shrimp, soy sauce, rice, McCormick, or item #..."
              className="h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] pl-10 pr-10 text-base text-[var(--dist-ink)] placeholder:text-slate-500 focus:border-[var(--dist-primary)] focus:bg-white"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleQueryChange("")}
                aria-label="Clear search"
                className="pressable absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Brand Select */}
          <div className="flex items-center gap-2 md:col-span-5">
            <SlidersHorizontal
              className="hidden h-4 w-4 shrink-0 text-[var(--dist-muted)] sm:block"
              aria-hidden="true"
            />
            <label htmlFor="catalog-brand" className="sr-only">
              Filter by brand
            </label>
            <select
              id="catalog-brand"
              value={selectedBrand}
              onChange={(e) => handleBrandChange(e.target.value)}
              className="h-11 w-full min-w-0 rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3 text-base font-medium text-[var(--dist-ink)] focus:border-[var(--dist-primary)] focus:bg-white"
            >
              <option value="All">All brands ({formatCount(brands.length)})</option>
              {brands.map(([brandName, count]) => (
                <option key={brandName} value={brandName}>
                  {brandName} ({formatCount(count)})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category ScrollRow (never wraps raggedly on phones) */}
        <div className="mt-3">
          <ScrollRow label="Product categories" activeKey={selectedCategory} fadeBg="#ffffff">
            {categories.map((cat) => {
              const active = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleCategoryChange(cat.name)}
                  className={`pressable inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${
                    active
                      ? "bg-[var(--dist-navy)] text-white"
                      : "border border-[var(--dist-border)] bg-[var(--dist-page)] text-[var(--dist-navy)] hover:bg-[var(--dist-tint)]"
                  }`}
                >
                  <span>{cat.name}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-xs tabular-nums ${
                      active ? "bg-white/20 text-white" : "bg-white text-[var(--dist-muted)]"
                    }`}
                  >
                    {formatCount(cat.count)}
                  </span>
                </button>
              );
            })}
          </ScrollRow>
        </div>
      </div>

      {/* Results count & filter clear */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="font-medium text-[var(--dist-muted)] tabular-nums" role="status" aria-live="polite">
          {catalogStatus === "loading" ? (
            "Loading catalog…"
          ) : filteredItems.length === 0 ? (
            "0 items found"
          ) : (
            <>
              Showing{" "}
              <strong className="font-semibold text-[var(--dist-ink)]">
                {formatCount(startIndex + 1)}–{formatCount(Math.min(startIndex + PAGE_SIZE, filteredItems.length))}
              </strong>{" "}
              of{" "}
              <strong className="font-semibold text-[var(--dist-ink)]">
                {pluralize(filteredItems.length, "item")}
              </strong>
            </>
          )}
        </p>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="pressable inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[var(--dist-primary)] hover:bg-[var(--dist-tint)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset filters</span>
          </button>
        )}
      </div>

      {/* Catalog List */}
      <div className="mt-3">
        {catalogStatus === "loading" ? (
          <div role="status" aria-label="Loading products" className="space-y-2.5">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="h-24 rounded-2xl border border-[var(--dist-border)] bg-white p-4 motion-safe:animate-pulse"
              />
            ))}
          </div>
        ) : catalogStatus === "error" ? (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm font-semibold text-red-900">
              The product catalog could not be loaded right now.
            </p>
            <p className="mt-1 text-sm text-red-800">
              Please refresh the page or call {site.primaryPhone}.
            </p>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="rounded-2xl border border-[var(--dist-border)] bg-white px-6 py-12 text-center">
            <p className="text-base font-bold text-[var(--dist-navy)]">No matching items</p>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--dist-muted)]">
              {query.trim()
                ? `Nothing matched “${query.trim()}”${selectedCategory !== "All" ? ` in ${selectedCategory}` : ""}. Try fewer words or clear filters.`
                : "No items are available for the selected filters."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="pressable mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--dist-navy)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--dist-primary)]"
              >
                Show all catalog items
              </button>
            )}
          </div>
        ) : (
          <ul className="space-y-2.5" aria-label="Catalog items">
            {visibleItems.map((item) => {
              const desk = resolveDeskForItem(item, desks);
              const inQuoteQty = quoteMap.get(item.id) ?? 0;

              return (
                <li
                  key={item.id}
                  className="rounded-2xl border border-[var(--dist-border)] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    {/* Left: Item details */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono-tabular shrink-0 rounded-md bg-[var(--dist-page)] px-2 py-0.5 text-xs font-semibold text-[var(--dist-navy)] ring-1 ring-[var(--dist-border)]">
                          #{item.itemNumber}
                        </span>
                        <span className="shrink-0 whitespace-nowrap rounded-md bg-[var(--dist-tint)] px-2 py-0.5 text-xs font-medium text-[var(--dist-navy)]">
                          {item.category}
                        </span>
                        {item.brand.trim() ? (
                          <span className="min-w-0 break-words text-xs font-semibold text-[var(--dist-muted)]">
                            {item.brand}
                          </span>
                        ) : null}
                      </div>

                      <h2 className="mt-1.5 [overflow-wrap:anywhere] text-sm font-bold leading-snug text-[var(--dist-ink)] sm:text-base">
                        {item.description}
                      </h2>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--dist-muted)]">
                        <span className="font-mono-tabular font-semibold text-[var(--dist-navy)]">
                          Pack: {formatPackSummary(item.packSize, item.uom)}
                        </span>
                        {desk && (
                          <span className="truncate">Desk: {desk.shortLabel}</span>
                        )}
                      </div>
                    </div>

                    {/* Right: Actions (always ≥44px tall, never pushed off-screen) */}
                    <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
                      <button
                        type="button"
                        onClick={() => openPriceRequest(item)}
                        className="pressable inline-flex min-h-[44px] flex-1 items-center justify-center whitespace-nowrap rounded-xl bg-[var(--dist-primary)] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[var(--dist-primary-hover)] sm:flex-none"
                      >
                        Ask for a price
                      </button>

                      <button
                        type="button"
                        onClick={() => addToQuote(item, 1, desk?.id)}
                        className={`pressable inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-sm font-semibold ${
                          inQuoteQty > 0
                            ? "border-emerald-700/30 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                            : "border-[var(--dist-border)] bg-[var(--dist-page)] text-[var(--dist-navy)] hover:bg-[var(--dist-tint)]"
                        }`}
                        aria-label={
                          inQuoteQty > 0
                            ? `Add another ${item.description} to quote list (${inQuoteQty} in list)`
                            : `Add ${item.description} to quote list`
                        }
                      >
                        {inQuoteQty > 0 ? (
                          <>
                            <Check className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                            <span className="tabular-nums">In list ({inQuoteQty})</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Quote list</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          aria-label="Catalog pagination"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--dist-border)] bg-white px-4 py-3"
        >
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3.5 py-2 text-sm font-semibold text-[var(--dist-navy)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Previous</span>
          </button>

          <span className="text-sm font-semibold tabular-nums text-[var(--dist-muted)]">
            Page <strong className="text-[var(--dist-ink)]">{formatCount(safePage)}</strong> of{" "}
            <strong className="text-[var(--dist-ink)]">{formatCount(totalPages)}</strong>
          </span>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => {
              setPage((p) => Math.min(totalPages, p + 1));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3.5 py-2 text-sm font-semibold text-[var(--dist-navy)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
