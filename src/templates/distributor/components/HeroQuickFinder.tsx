import { useMemo, useState } from "react";
import { ArrowRight, Search, Tag } from "lucide-react";
import { Link } from "react-router";
import { useDistributor } from "../context";
import { formatCount, formatPackSummary, matchesCatalogQuery, resolveDeskForItem } from "../utils";
import { ScrollRow } from "./ScrollRow";

/**
 * Signature moment on the distributor homepage:
 * A visitor-driven live lookup into the distributor's real product catalog.
 * - Still version IS the real interactive widget (no auto-loops, no fake data).
 * - Tap a kitchen-need preset or type any item to see real SKUs, pack sizes,
 *   and the exact routed desk immediately.
 */
export function HeroQuickFinder() {
  const { site, basePath, catalogItems, catalogStatus, desks, openPriceRequest } = useDistributor();
  const [selectedPresetId, setSelectedPresetId] = useState<string>(site.quickLooks[0]?.id ?? "");
  const [customQuery, setCustomQuery] = useState("");

  const activePreset = useMemo(
    () => site.quickLooks.find((p) => p.id === selectedPresetId) ?? site.quickLooks[0],
    [selectedPresetId, site.quickLooks],
  );

  const effectiveQuery = customQuery.trim() || activePreset?.query || "";
  const effectiveCategory = customQuery.trim() ? "" : activePreset?.category || "";

  const matches = useMemo(() => {
    if (catalogItems.length === 0) return [];
    const results = [];
    for (const item of catalogItems) {
      if (effectiveCategory && item.category !== effectiveCategory) continue;
      if (!matchesCatalogQuery(item, effectiveQuery)) continue;
      results.push(item);
      if (results.length >= 4) break;
    }
    return results;
  }, [catalogItems, effectiveCategory, effectiveQuery]);

  const totalMatchCount = useMemo(() => {
    if (catalogItems.length === 0) return 0;
    let count = 0;
    for (const item of catalogItems) {
      if (effectiveCategory && item.category !== effectiveCategory) continue;
      if (matchesCatalogQuery(item, effectiveQuery)) count++;
    }
    return count;
  }, [catalogItems, effectiveCategory, effectiveQuery]);

  const catalogLinkQuery = customQuery.trim()
    ? `?q=${encodeURIComponent(customQuery.trim())}`
    : activePreset
      ? `?category=${encodeURIComponent(activePreset.category)}&q=${encodeURIComponent(activePreset.query)}`
      : "";

  return (
    <div className="min-w-0 rounded-2xl border border-white/15 bg-white p-4 text-[var(--dist-ink)] shadow-[0_18px_40px_rgba(8,18,46,0.32)] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--dist-primary)]">
            Live Catalog Lookup
          </p>
          <p className="text-xs text-[var(--dist-muted)] tabular-nums">
            {catalogStatus === "ready"
              ? `${formatCount(catalogItems.length)} real items · instant pack size & desk routing`
              : "Loading product catalog…"}
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--dist-tint)] px-2.5 py-1 text-[11px] font-semibold text-[var(--dist-navy)]">
          <Tag className="h-3 w-3" aria-hidden="true" />
          No hold music
        </span>
      </div>

      {/* Live search input */}
      <div className="relative mt-3">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <label htmlFor="hero-quick-search" className="sr-only">
          Search catalog items, brands, or item numbers
        </label>
        <input
          id="hero-quick-search"
          type="search"
          enterKeyHint="search"
          value={customQuery}
          onChange={(e) => setCustomQuery(e.target.value)}
          placeholder="Try “shrimp”, “mccormick”, “rice”, or item #..."
          className="h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] pl-10 pr-3 text-base text-[var(--dist-ink)] placeholder:text-slate-500 focus:border-[var(--dist-primary)] focus:bg-white"
        />
      </div>

      {/* Preset chips (horizontal ScrollRow — never ragged wrapping) */}
      <div className="mt-2.5">
        <ScrollRow label="Quick catalog categories" activeKey={customQuery ? "" : selectedPresetId} fadeBg="#ffffff">
          {site.quickLooks.map((preset) => {
            const active = !customQuery.trim() && preset.id === activePreset?.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setCustomQuery("");
                  setSelectedPresetId(preset.id);
                }}
                className={`pressable min-h-[38px] whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
                  active
                    ? "bg-[var(--dist-navy)] text-white"
                    : "border border-[var(--dist-border)] bg-white text-[var(--dist-navy)] hover:bg-[var(--dist-tint)]"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </ScrollRow>
      </div>

      {/* Live matching SKU rows */}
      <div className="mt-3 divide-y divide-[var(--dist-border)] rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)]">
        {catalogStatus === "loading" ? (
          <div role="status" aria-label="Loading catalog items" className="space-y-2 p-3">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="h-12 rounded-lg bg-slate-200/70 motion-safe:animate-pulse" />
            ))}
          </div>
        ) : matches.length === 0 ? (
          <div className="px-3.5 py-5 text-center text-sm text-[var(--dist-muted)]">
            No items match “{effectiveQuery}”. Try another keyword or browse the full catalog.
          </div>
        ) : (
          matches.map((item) => {
            const desk = resolveDeskForItem(item, desks);
            return (
              <div
                key={item.id}
                className="flex min-w-0 items-center justify-between gap-2.5 px-3.5 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-mono-tabular text-[11px] font-semibold text-[var(--dist-primary)]">
                      #{item.itemNumber}
                    </span>
                    {item.brand ? (
                      <span className="truncate text-[11px] font-semibold text-[var(--dist-muted)]">
                        {item.brand}
                      </span>
                    ) : null}
                    <span className="font-mono-tabular text-[11px] text-[var(--dist-muted)]">
                      {formatPackSummary(item.packSize, item.uom)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs font-semibold text-[var(--dist-ink)] sm:text-sm">
                    {item.description}
                  </p>
                  {desk && (
                    <p className="truncate text-[11px] text-[var(--dist-muted)]">
                      Routes to {desk.shortLabel} ({desk.email})
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openPriceRequest(item)}
                  className="pressable min-h-[38px] shrink-0 whitespace-nowrap rounded-lg border border-[var(--dist-primary)]/25 bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--dist-primary)] hover:bg-[var(--dist-tint)]"
                >
                  Ask price
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Footer link into full catalog */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-xs text-[var(--dist-muted)] tabular-nums">
          {catalogStatus === "ready"
            ? `${formatCount(totalMatchCount)} matching ${totalMatchCount === 1 ? "item" : "items"}`
            : ""}
        </span>
        <Link
          to={`${basePath}/catalog${catalogLinkQuery}`}
          className="pressable inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-[var(--dist-primary)] hover:underline sm:text-sm"
        >
          <span>Open full catalog</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
