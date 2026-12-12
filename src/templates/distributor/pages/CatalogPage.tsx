import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useSearchParams } from "react-router";
import { CaseLabel } from "../components/CaseLabel";
import { zoneStyle } from "../zone";
import { ScrollRow } from "../components/ScrollRow";
import { useDistributor } from "../context";
import { formatCount, formatDisplayDate, matchesCatalogQuery, pluralize, resolveDeskForItem } from "../utils";

const PAGE_SIZE = 36;

export function CatalogPage() {
  const {
    site,
    catalog,
    catalogStatus,
    catalogItems,
    catalogMeta,
    requestCatalog,
    zoneFor,
    desks,
    quoteItems,
    addToQuote,
    openPriceRequest,
    setQuoteSheetOpen,
  } = useDistributor();

  useEffect(() => {
    requestCatalog();
  }, [requestCatalog]);

  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [selectedCategory, setSelectedCategory] = useState(() => searchParams.get("category") ?? "All");
  const [selectedBrand, setSelectedBrand] = useState(() => searchParams.get("brand") ?? "All");
  const [page, setPage] = useState(1);
  const deferredQuery = useDeferredValue(query);
  const listTopRef = useRef<HTMLDivElement | null>(null);

  // Follow links that change the filters (brand wall, lookup, zone links)
  useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
    setSelectedCategory(searchParams.get("category") ?? "All");
    setSelectedBrand(searchParams.get("brand") ?? "All");
    setPage(1);
  }, [searchParams]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of catalogItems) counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    // Zone order first, then anything the zones don't cover
    const ordered = [
      ...site.zones.map((z) => z.category).filter((c) => counts.has(c)),
      ...[...counts.keys()].filter((c) => !site.zones.some((z) => z.category === c)),
    ];
    return [
      { name: "All", count: catalogItems.length },
      ...ordered.map((name) => ({ name, count: counts.get(name) ?? 0 })),
    ];
  }, [catalogItems, site.zones]);

  const brands = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of catalogItems) {
      if (selectedCategory !== "All" && item.category !== selectedCategory) continue;
      if (!item.brand.trim()) continue;
      counts.set(item.brand, (counts.get(item.brand) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [catalogItems, selectedCategory]);

  const filteredItems = useMemo(
    () =>
      catalogItems.filter((item) => {
        if (selectedCategory !== "All" && item.category !== selectedCategory) return false;
        if (selectedBrand !== "All" && item.brand !== selectedBrand) return false;
        return matchesCatalogQuery(item, deferredQuery);
      }),
    [catalogItems, deferredQuery, selectedBrand, selectedCategory],
  );

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const visibleItems = useMemo(() => filteredItems.slice(startIndex, startIndex + PAGE_SIZE), [filteredItems, startIndex]);

  const quoteMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of quoteItems) map.set(entry.item.id, entry.quantity);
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

  function goToPage(next: number) {
    setPage(next);
    const top = listTopRef.current;
    if (top) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      top.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  }

  const hasActiveFilters = Boolean(query.trim() || selectedCategory !== "All" || selectedBrand !== "All");
  const busy = catalogStatus === "idle" || catalogStatus === "loading";
  const importedAt = catalog?.importedAt ?? catalogMeta.importedAt;

  return (
    <div className="pb-[var(--space)]">
      <header className="border-b-[1.5px] border-ink">
        <div className="wrap pb-6 pt-8 md:pb-8 md:pt-14">
          <p className="eyebrow text-accent-ink">Product catalog</p>
          <div className="mt-3 flex items-end justify-between gap-6 md:mt-4">
            <h1 className="display display-xl text-ink">The catalog</h1>
            <div className="shrink-0 pb-1 text-right">
              <p className="display text-[2.4rem] leading-none text-brand md:text-[3.6rem]">{formatCount(catalogMeta.total)}</p>
              <p className="eyebrow mt-1.5 text-[10.5px] text-ink-2 md:text-[12px]">
                Lines<span className="hidden md:inline"> · listed {formatDisplayDate(importedAt)}</span>
              </p>
            </div>
          </div>
          <p className="mt-4 hidden max-w-xl text-[15.5px] leading-relaxed text-ink-2 md:block">
            Search by description, brand or item number. Ask for a case price on any line, or build a quote list and send
            it in one request.
          </p>
        </div>
      </header>

      <div className="wrap">
        <p className="mt-4 max-w-3xl font-mono text-[11.5px] leading-relaxed tracking-[0.01em] text-ink-2 md:mt-5 md:text-[12.5px]">
          {catalog?.disclaimer ??
            `Lists show items ${site.businessName} may carry. For current pricing and available stock, request a quote or call ${site.primaryPhone}.`}
        </p>

        {/* Controls */}
        <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-8">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-2" aria-hidden="true" />
            <label htmlFor="catalog-search" className="sr-only">
              Search product description, brand, or item number
            </label>
            <input
              id="catalog-search"
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Shrimp, soy sauce, rice, McCormick, item #"
              className="field h-14 pl-11 pr-12 text-[17px]"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  handleQueryChange("");
                  syncUrl("", selectedCategory, selectedBrand);
                }}
                aria-label="Clear search"
                className="pressable absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[3px] text-ink-2 hover:text-ink"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <div className="md:col-span-4">
            <label htmlFor="catalog-brand" className="sr-only">
              Filter by brand
            </label>
            <select
              id="catalog-brand"
              value={selectedBrand}
              onChange={(e) => handleBrandChange(e.target.value)}
              className="field h-14 font-medium"
            >
              <option value="All">All brands ({formatCount(brands.length)})</option>
              {selectedBrand !== "All" && !brands.some(([b]) => b === selectedBrand) ? (
                <option value={selectedBrand}>{selectedBrand}</option>
              ) : null}
              {brands.map(([brandName, count]) => (
                <option key={brandName} value={brandName}>
                  {brandName} ({formatCount(count)})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Zone tabs */}
        <div className="mt-4">
          <ScrollRow label="Zones" activeKey={selectedCategory}>
            {categories.map((cat) => {
              const active = selectedCategory === cat.name;
              const zone = cat.name === "All" ? undefined : zoneFor(cat.name);
              return (
                <button
                  key={cat.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleCategoryChange(cat.name)}
                  style={zone ? zoneStyle(zone) : undefined}
                  className={`pressable inline-flex min-h-[48px] items-center gap-2.5 rounded-[3px] border-[1.5px] px-3.5 text-[15px] font-semibold ${
                    active
                      ? zone
                        ? "border-[var(--z)] bg-[var(--z)] text-white"
                        : "border-ink bg-ink text-white"
                      : "border-line-strong/30 text-ink hover:border-ink"
                  }`}
                >
                  {zone ? (
                    <span
                      className={`mono rounded-[2px] px-1.5 text-[11px] leading-[18px] tracking-[0.08em] ${
                        active ? "bg-white/20 text-white" : "zone-band"
                      }`}
                    >
                      {zone.code}
                    </span>
                  ) : null}
                  <span>{zone?.label ?? cat.name}</span>
                  <span className={`mono text-[12.5px] ${active ? "text-white/85" : "text-ink-2"}`}>{formatCount(cat.count)}</span>
                </button>
              );
            })}
          </ScrollRow>
        </div>

        {/* Result count */}
        <div ref={listTopRef} className="mt-6 flex min-h-[44px] flex-wrap items-center justify-between gap-2 border-t-[1.5px] border-ink pt-3" style={{ scrollMarginTop: "calc(var(--hdr) + 12px)" }}>
          <p className="mono text-[13.5px] text-ink-2" role="status" aria-live="polite">
            {busy
              ? "Loading the catalog…"
              : filteredItems.length === 0
                ? "0 lines found"
                : `Showing ${formatCount(startIndex + 1)}–${formatCount(Math.min(startIndex + PAGE_SIZE, filteredItems.length))} of ${pluralize(filteredItems.length, "line")}`}
          </p>
          <div className="flex items-center gap-1">
            {hasActiveFilters ? (
              <button type="button" onClick={clearAllFilters} className="link-arrow px-1 text-[14px] text-brand">
                Reset filters
              </button>
            ) : null}
            {quoteItems.length > 0 ? (
              <button type="button" onClick={() => setQuoteSheetOpen(true)} className="btn btn-sm btn-ink ml-2 hidden sm:inline-flex">
                Quote list · {quoteItems.length}
              </button>
            ) : null}
          </div>
        </div>

        {/* Labels */}
        <div className="mt-4">
          {busy ? (
            <ul aria-label="Loading products" className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, idx) => (
                <li key={idx} className="h-[262px] rounded-[3px] border-[1.5px] border-line bg-ice motion-safe:animate-pulse" />
              ))}
            </ul>
          ) : catalogStatus === "error" ? (
            <div role="alert" className="border-y-[1.5px] border-accent-ink py-10">
              <p className="display display-sm text-ink">The catalog didn&rsquo;t load.</p>
              <p className="mt-2 text-[15.5px] text-ink-2">
                Refresh the page, or call{" "}
                <a href={site.primaryPhoneHref} className="mono text-brand underline underline-offset-4">
                  {site.primaryPhone}
                </a>
                .
              </p>
              <button type="button" onClick={requestCatalog} className="btn btn-outline mt-5">
                Try again
              </button>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="py-14">
              <p className="display display-md text-ink">No matching lines.</p>
              <p className="mt-3 max-w-md text-[15.5px] text-ink-2">
                {deferredQuery.trim()
                  ? `Nothing matched “${deferredQuery.trim()}”${selectedCategory !== "All" ? ` in ${zoneFor(selectedCategory)?.label ?? selectedCategory}` : ""}. Try fewer words, or clear the filters.`
                  : "No lines match these filters."}
              </p>
              {hasActiveFilters ? (
                <button type="button" onClick={clearAllFilters} className="btn btn-ink mt-6">
                  Show every line
                </button>
              ) : null}
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Catalog items">
              {visibleItems.map((item) => {
                const desk = resolveDeskForItem(item, desks);
                return (
                  <li key={item.id} className="min-w-0">
                    <CaseLabel
                      item={item}
                      deskLabel={desk?.shortLabel}
                      inQuoteQty={quoteMap.get(item.id) ?? 0}
                      onAskPrice={() => openPriceRequest(item)}
                      onAddToQuote={() => addToQuote(item, 1, desk?.id)}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {totalPages > 1 && !busy ? (
          <nav aria-label="Catalog pages" className="mt-8 flex items-center justify-between gap-3 border-t-[1.5px] border-ink pt-4">
            <button type="button" disabled={safePage <= 1} onClick={() => goToPage(Math.max(1, safePage - 1))} className="btn btn-outline disabled:cursor-not-allowed disabled:opacity-40">
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </button>
            <span className="mono text-[13.5px] text-ink-2">
              Page <span className="text-ink">{formatCount(safePage)}</span> of <span className="text-ink">{formatCount(totalPages)}</span>
            </span>
            <button type="button" disabled={safePage >= totalPages} onClick={() => goToPage(Math.min(totalPages, safePage + 1))} className="btn btn-outline disabled:cursor-not-allowed disabled:opacity-40">
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </nav>
        ) : null}
      </div>
    </div>
  );
}
