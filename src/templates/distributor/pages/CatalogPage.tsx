import { Fragment, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useSearchParams } from "react-router";
import { CaseLabel, PickListRow } from "../components/CaseLabel";
import { Photo } from "../components/Photo";
import { SheetIndex } from "../components/SheetIndex";
import { ScrollRow } from "../components/ScrollRow";
import { usePhotoAspect } from "../useSiteImage";
import { zoneStyle } from "../zone";
import { useDistributor } from "../context";
import { useInlineSearch } from "../frames/dockSearch";
import type { ContactDesk } from "../types";
import { formatCount, formatDisplayDate, matchesCatalogQuery, pluralize, resolveDeskForItem } from "../utils";

const DEFAULT_PAGE_SIZE = 24;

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
  const [selectedCategory, setSelectedCategory] = useState(() => searchParams.get("category") || "All");
  const [selectedBrand, setSelectedBrand] = useState(() => searchParams.get("brand") ?? "All");
  const [page, setPage] = useState(1);
  const deferredQuery = useDeferredValue(query);
  const pageSize = site.catalogCopy?.pageSize ?? DEFAULT_PAGE_SIZE;
  const listTopRef = useRef<HTMLDivElement | null>(null);

  // Follow links that change the filters (brand wall, lookup, zone links)
  useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
    setSelectedCategory(searchParams.get("category") || "All");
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

  const groupByCategory = site.catalogCopy?.rowStyle === "pickList";
  const filteredItems = useMemo(() => {
    const matches = catalogItems.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) return false;
      if (selectedBrand !== "All" && item.brand !== selectedBrand) return false;
      return matchesCatalogQuery(item, deferredQuery);
    });
    if (!groupByCategory) return matches;
    // Pick lists print one heading per category: keep each category together, in first-seen order.
    const order = new Map<string, number>();
    for (const item of matches) if (!order.has(item.category)) order.set(item.category, order.size);
    return matches
      .map((item, idx) => ({ item, idx }))
      .sort((a, b) => order.get(a.item.category)! - order.get(b.item.category)! || a.idx - b.idx)
      .map(({ item }) => item);
  }, [catalogItems, deferredQuery, groupByCategory, selectedBrand, selectedCategory]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const visibleItems = useMemo(() => filteredItems.slice(startIndex, startIndex + pageSize), [filteredItems, startIndex, pageSize]);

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
  const copy = site.catalogCopy;
  const pickList = copy?.rowStyle === "pickList";
  const hasSheets = (site.system?.sheets?.length ?? 0) > 0;
  const unitWord = copy ? copy.countLabel.toLowerCase().replace(/s$/, "") : "line";
  const photoAspect = usePhotoAspect(copy?.photo, "1 / 1");
  const headerPhoto = copy ? undefined : site.imagery.catalog;
  const searchFieldRef = useRef<HTMLDivElement>(null);
  useInlineSearch(searchFieldRef);

  return (
    <div className="pb-[var(--space)]">
      {copy ? (
        <header className="border-b-[1.5px] border-ink">
          <div className="wrap grid grid-cols-1 gap-10 pb-7 pt-9 mid:pb-10 mid:pt-14 sm:grid-cols-12 sm:items-end">
            <div className={copy.photo ? "sm:col-span-7" : "sm:col-span-12"}>
              <p className="eyebrow flex items-center gap-3 text-accent-ink">
                <span aria-hidden="true" className="speed-stripes h-3 w-7 text-ink" />
                {copy.eyebrow}
              </p>
              <h1 className="display display-xl mt-4 max-w-[12em] text-ink">{copy.heading}</h1>
              <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-ink-2 mid:text-[19px]">{copy.lede}</p>
            </div>
            {copy.photo ? (
              <figure
                className="relative m-0 hidden overflow-hidden rounded-[2px] shadow-[0_24px_50px_-30px_color-mix(in_srgb,var(--d-brand-deep)_60%,transparent)] sm:col-span-5 sm:block"
                style={{ aspectRatio: photoAspect }}
              >
                {/* Deferred: hidden on phones, so they never fetch it. */}
                <Photo photo={copy.photo} defer sizes="460px" className="absolute inset-0 block h-full w-full" />
              </figure>
            ) : null}
          </div>
        </header>
      ) : (
        <header className="border-b-[1.5px] border-ink">
          <div className={`wrap pb-6 pt-8 mid:pb-8 mid:pt-14 ${headerPhoto ? "wide:grid wide:grid-cols-12 wide:items-end wide:gap-10" : ""}`}>
            <div className={headerPhoto ? "wide:col-span-7" : undefined}>
              <p className="eyebrow text-accent-ink">Product catalog</p>
              <div className="mt-3 flex items-end justify-between gap-6 mid:mt-4">
                <h1 className="display display-xl text-ink">The catalog</h1>
                <div className="shrink-0 pb-1 text-right">
                  <p className="display text-[2.4rem] leading-none text-brand mid:text-[3.6rem]">{formatCount(catalogMeta.total)}</p>
                  <p className="eyebrow mt-1.5 text-[10.5px] text-ink-2 mid:text-[12px]">
                    Lines<span className="hidden mid:inline"> · listed {formatDisplayDate(importedAt)}</span>
                  </p>
                </div>
              </div>
              <p className="mt-4 hidden max-w-xl text-[15.5px] leading-relaxed text-ink-2 mid:block">
                Search by description, brand or item number. Ask for a case price on any line, or build a quote list and send
                it in one request.
              </p>
            </div>
            {headerPhoto ? (
              <figure className="relative m-0 hidden h-[188px] overflow-hidden rounded-[2px] shadow-[0_24px_50px_-30px_color-mix(in_srgb,var(--d-brand-deep)_60%,transparent)] wide:col-span-5 wide:block">
                {/* Deferred: hidden below lg, so phones never fetch it. */}
                <Photo photo={headerPhoto} defer sizes="480px" className="absolute inset-0 block h-full w-full" />
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-accent" />
              </figure>
            ) : null}
          </div>
        </header>
      )}

      {hasSheets ? (
        <section className="catalog-sheets bg-paper-2 py-10 mid:py-14" aria-labelledby="sheets-heading">
          <div className="wrap">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <h2 id="sheets-heading" className="display display-md text-ink">
                {copy?.sheetsHeading ?? "Price sheets"}
              </h2>
              <p className="font-mono text-[12.5px] tracking-[0.04em] text-ink-2">
                {site.signatureMoment ? `Dates as of ${formatDisplayDate(site.signatureMoment.asOf)} · ` : ""}No prices shown
              </p>
            </div>
            <div className="mt-5">
              <SheetIndex headingId="sheets-heading" />
            </div>
          </div>
        </section>
      ) : null}

      <div className="wrap">
        {copy ? (
          <div className="mt-12 flex items-end justify-between gap-6 mid:mt-16">
            <h2 className="display display-md text-ink">
              {copy.listHeading ?? "Catalog"}
            </h2>
            <p className="shrink-0 pb-1 text-right font-mono text-[12.5px] tracking-[0.04em] text-ink-2">
              {formatCount(catalogMeta.total)} {copy.countLabel.toLowerCase()} · {catalogMeta.brandCount} brands
            </p>
          </div>
        ) : null}
        <p className="mt-4 max-w-3xl font-mono text-[11.5px] leading-relaxed tracking-[0.01em] text-ink-2 mid:mt-5 mid:text-[12.5px]">
          {catalog?.disclaimer ??
            `Lists show items ${site.businessName} may carry. For current pricing and available stock, request a quote or call ${site.primaryPhone}.`}
        </p>

        {/* Controls */}
        <div className="mt-6 grid grid-cols-1 gap-3 mid:grid-cols-12">
          <div ref={searchFieldRef} className="relative mid:col-span-8">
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
              placeholder={site.copy.placeholders.catalogSearch}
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
          <div className="mid:col-span-4">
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

        {/* Zone tabs: 2×2 grid on phones when 4 or fewer tabs, horizontal scroll row for more */}
        {(() => {
          const useGrid = categories.length <= 4;
          const buttons = categories.map((cat) => {
            const active = selectedCategory === cat.name;
            const zone = cat.name === "All" ? undefined : zoneFor(cat.name);
            return (
              <button
                key={cat.name}
                type="button"
                aria-pressed={active}
                onClick={() => handleCategoryChange(cat.name)}
                style={zone ? zoneStyle(zone) : undefined}
                className={`pressable inline-flex min-h-[48px] items-center justify-between gap-2 rounded-[3px] border-[1.5px] px-2.5 text-[14px] font-semibold mid:justify-start mid:gap-2.5 mid:px-3.5 mid:text-[15px] ${
                  useGrid ? "min-w-0" : "shrink-0 whitespace-nowrap"
                } ${
                  active
                    ? zone
                      ? "border-[var(--z)] bg-[var(--z)] text-white"
                      : "border-ink bg-ink text-white"
                    : "border-line-strong/30 text-ink hover:border-ink"
                }`}
              >
                <span className="flex min-w-0 items-center gap-1.5 mid:gap-2">
                  {zone?.code ? (
                    <span
                      className={`mono shrink-0 rounded-[2px] px-1 text-[10.5px] leading-[18px] tracking-[0.08em] mid:px-1.5 mid:text-[11px] ${
                        active ? "bg-white/20 text-white" : "zone-band"
                      }`}
                    >
                      {zone.code}
                    </span>
                  ) : null}
                  <span className="truncate">{zone?.label ?? (cat.name === "All" ? (copy ? `All ${copy.countLabel.toLowerCase()}` : "All lines") : cat.name)}</span>
                </span>
                <span className={`mono shrink-0 text-[12px] mid:text-[12.5px] ${active ? "text-white/85" : "text-ink-2"}`}>{formatCount(cat.count)}</span>
              </button>
            );
          });

          if (useGrid) {
            return (
              <div role="group" aria-label="Zones" className="mt-3 grid grid-cols-2 gap-2 mid:flex mid:flex-wrap">
                {buttons}
              </div>
            );
          }

          return (
            <ScrollRow label="Zones" activeKey={selectedCategory} className="mt-3 -mr-[var(--gutter)] mid:mr-0">
              {buttons}
            </ScrollRow>
          );
        })()}

        {/* Result count */}
        <div ref={listTopRef} className="mt-6 flex min-h-[44px] flex-wrap items-center justify-between gap-2 border-t-[1.5px] border-ink pt-3" style={{ scrollMarginTop: "calc(var(--hdr) + 12px)" }}>
          <p className="mono text-[13.5px] text-ink-2" role="status" aria-live="polite">
            {busy
              ? "Loading the catalog…"
              : filteredItems.length === 0
                ? `0 ${unitWord}s found`
                : `Showing ${formatCount(startIndex + 1)}–${formatCount(Math.min(startIndex + pageSize, filteredItems.length))} of ${pluralize(filteredItems.length, unitWord)}`}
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
          {busy && pickList ? (
            <div aria-label="Loading products" role="status" className="py-6">
              <div className="stripe-loading h-3 w-full max-w-xs text-ink/40" />
            </div>
          ) : busy ? (
            <ul aria-label="Loading products" className="divide-y divide-line">
              {Array.from({ length: 8 }, (_, idx) => (
                <li key={idx} className="flex h-[118px] items-center gap-4 pl-4 mid:h-[76px]">
                  <span className="h-full max-h-[90px] w-1 rounded-full bg-line" />
                  <span className="flex-1 space-y-2">
                    <span className="block h-3 w-1/4 rounded-sm bg-line motion-safe:animate-pulse" />
                    <span className="block h-3.5 w-2/3 rounded-sm bg-line motion-safe:animate-pulse" />
                  </span>
                </li>
              ))}
            </ul>
          ) : catalogStatus === "error" ? (
            <div role="alert" className="border-y-[1.5px] border-accent-ink py-10">
              <p className="display display-sm text-ink">The catalog didn&rsquo;t load.</p>
              <p className="mt-2 text-[15.5px] text-ink-2">
                Refresh the page, or call{" "}
                <a href={site.primaryPhoneHref} className="mono inline-flex min-h-[44px] items-center text-brand underline underline-offset-4">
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
              <p className="display display-md text-ink">No matching {copy ? copy.countLabel.toLowerCase() : "lines"}.</p>
              <p className="mt-3 max-w-md text-[15.5px] text-ink-2">
                {deferredQuery.trim()
                  ? `Nothing matched “${deferredQuery.trim()}”${selectedCategory !== "All" ? ` in ${zoneFor(selectedCategory)?.label ?? selectedCategory}` : ""}. Try fewer words, or clear the filters.`
                  : "No lines match these filters."}
              </p>
              {hasActiveFilters ? (
                <button type="button" onClick={clearAllFilters} className="btn btn-ink mt-6">
                  Show every {unitWord}
                </button>
              ) : null}
            </div>
          ) : (
            <ul aria-label="Catalog items">
              {pickList ? (
                <li aria-hidden="true" className="hidden grid-cols-[11rem_minmax(0,1fr)_10rem_11.5rem] gap-x-6 pb-2 mid:grid">
                  <span className="case-cell-caption">Brand</span>
                  <span className="case-cell-caption">Item</span>
                  <span className="case-cell-caption">Pack</span>
                  <span />
                </li>
              ) : (
                <li aria-hidden="true" className="hidden grid-cols-[7.5rem_minmax(0,1fr)_9.5rem_12rem] gap-x-6 pb-2 pl-5 mid:grid">
                  <span className="case-cell-caption">Item no.</span>
                  <span className="case-cell-caption">Description · brand</span>
                  <span className="case-cell-caption">Pack</span>
                  <span />
                </li>
              )}
              {visibleItems.map((item, idx) => {
                const startsGroup = idx === 0 || visibleItems[idx - 1]?.category !== item.category;
                const zone = zoneFor(item.category);
                let groupDeskLabel: string | null = null;
                if (startsGroup) {
                  const groupDeskIds = new Set<string>();
                  let firstDesk: ContactDesk | undefined;
                  for (let j = idx; j < visibleItems.length; j++) {
                    const row = visibleItems[j];
                    if (!row || row.category !== item.category) break;
                    const resolved = resolveDeskForItem(row, desks);
                    if (resolved) {
                      if (!firstDesk) firstDesk = resolved;
                      groupDeskIds.add(resolved.id);
                    }
                  }
                  if (groupDeskIds.size === 1 && firstDesk) {
                    groupDeskLabel = `Quoted by ${firstDesk.shortLabel}`;
                  } else if (groupDeskIds.size > 1) {
                    groupDeskLabel = "Quoted by desk on each line";
                  }
                }
                return (
                  <Fragment key={item.id}>
                    {startsGroup && pickList ? (
                      <li className={`flex items-center justify-between gap-3 border-b-[1.5px] border-ink pb-2 ${idx > 0 ? "mt-8" : "mt-2"}`}>
                        <span className="flex min-w-0 items-center gap-3">
                          <span aria-hidden="true" className="speed-stripes h-3.5 w-7 text-ink" />
                          <span className="truncate font-display text-[1.3rem] font-extrabold italic [font-stretch:112%] text-ink">
                            {zone?.label ?? item.category}
                          </span>
                        </span>
                        {groupDeskLabel ? (
                          <span className="hidden max-w-[45%] truncate font-mono text-[11.5px] uppercase tracking-[0.1em] text-ink-2 sm:inline">{groupDeskLabel}</span>
                        ) : null}
                      </li>
                    ) : startsGroup ? (
                      <li
                        style={zoneStyle(zone)}
                        className={`zone-band flex items-center justify-between gap-3 rounded-[2px] px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] ${idx > 0 ? "mt-5" : ""}`}
                      >
                        <span className="truncate">
                          {zone?.code ?? item.category} <span aria-hidden="true">▸</span> {zone?.handling ?? item.category}
                        </span>
                        {groupDeskLabel ? <span className="shrink-0 opacity-90">{groupDeskLabel}</span> : null}
                      </li>
                    ) : null}
                    <li className={`min-w-0 ${startsGroup ? "" : "border-t border-line"}`}>
                      {pickList ? (
                        <PickListRow
                          item={item}
                          inQuoteQty={quoteMap.get(item.id) ?? 0}
                          onAskPrice={() => openPriceRequest(item)}
                          onAddToQuote={() => addToQuote(item, 1, resolveDeskForItem(item, desks)?.id)}
                        />
                      ) : (
                        <CaseLabel
                          item={item}
                          inQuoteQty={quoteMap.get(item.id) ?? 0}
                          onAskPrice={() => openPriceRequest(item)}
                          onAddToQuote={() => addToQuote(item, 1, resolveDeskForItem(item, desks)?.id)}
                        />
                      )}
                    </li>
                  </Fragment>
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
