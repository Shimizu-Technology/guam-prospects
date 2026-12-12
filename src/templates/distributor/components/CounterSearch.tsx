import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Phone, Plus, Search, X } from "lucide-react";
import { Link } from "react-router";
import { useDistributor } from "../context";
import { formatCount, matchesCatalogQuery, pluralize, toTelHref } from "../utils";
import { zoneStyle } from "../zone";
import { LabelRow } from "./CaseLabel";
import { ScrollRow } from "./ScrollRow";

/**
 * The counter: one search over every catalog line, with zone filters and quick picks.
 * Inline on the home page (set over the warehouse photo) it shows a few rows once you type;
 * in the dock's sheet it shows a longer list. The catalog loads on intent (focus, a pick, a filter), never at first paint.
 */
export function CounterSearch({
  id,
  limit,
  autoFocus = false,
  onNavigate,
  tone = "paper",
}: {
  id: string;
  limit: number;
  /** Opened on purpose (the dock's sheet): load the list now. The sheet itself moves focus to the field. */
  autoFocus?: boolean;
  /** Called when a link inside leaves for another page (the sheet closes itself). */
  onNavigate?: () => void;
  /** "photo": set over the home page's warehouse photo, so controls read light and results sit on a paper card. */
  tone?: "paper" | "sheet" | "photo";
}) {
  const {
    site,
    basePath,
    catalogItems,
    catalogStatus,
    catalogMeta,
    requestCatalog,
    openPriceRequest,
    addToQuote,
    quoteItems,
    zoneFor,
    desks,
  } = useDistributor();
  const [text, setText] = useState("");
  const [zone, setZone] = useState("");
  const query = useDeferredValue(text.trim());
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (autoFocus) requestCatalog();
  }, [autoFocus, requestCatalog]);

  const active = query.length > 0 || zone !== "";
  const onPhoto = tone === "photo";
  const { shown, total } = useMemo(() => {
    if (!active) return { shown: [], total: 0 };
    const found = [];
    let count = 0;
    for (const item of catalogItems) {
      if (zone && item.category !== zone) continue;
      if (!matchesCatalogQuery(item, query)) continue;
      count++;
      if (found.length < limit) found.push(item);
    }
    return { shown: found, total: count };
  }, [active, catalogItems, limit, query, zone]);

  const loading = active && (catalogStatus === "idle" || catalogStatus === "loading");
  const salesDesk = desks[0];
  const qtyFor = (itemId: string) => quoteItems.find((q) => q.item.id === itemId)?.quantity ?? 0;
  const catalogHref = `${basePath}/catalog?${new URLSearchParams({
    ...(zone ? { category: zone } : {}),
    ...(query ? { q: query } : {}),
  }).toString()}`;

  function pick(value: string) {
    requestCatalog();
    setText(value);
    inputRef.current?.focus({ preventScroll: true });
  }

  const status = !active
    ? `${formatCount(catalogMeta.total)} lines · ${formatCount(catalogMeta.brandCount)} brands`
    : loading
      ? "Loading the list…"
      : `${formatCount(total)} ${total === 1 ? "match" : "matches"}${zone ? ` in ${zoneFor(zone)?.label.toLowerCase() ?? zone}` : ""}`;

  return (
    <div className="min-w-0">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          inputRef.current?.blur();
        }}
        className="relative"
      >
        <label htmlFor={id} className="sr-only">
          Search {formatCount(catalogMeta.total)} catalog lines by name, brand or item number
        </label>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-2" aria-hidden="true" />
        <input
          ref={inputRef}
          id={id}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={text}
          onFocus={requestCatalog}
          onPointerEnter={requestCatalog}
          onChange={(e) => setText(e.target.value)}
          placeholder={site.copy.placeholders.lookup}
          className={`field h-[60px] border-[1.5px] pl-12 pr-12 text-[17px] ${
            tone === "sheet"
              ? "border-ink bg-ice"
              : onPhoto
                ? "border-white bg-ice shadow-[4px_4px_0_var(--d-accent)]"
                : "border-ink bg-ice shadow-[4px_4px_0_var(--d-ink)]"
          }`}
        />
        {text ? (
          <button
            type="button"
            onClick={() => pick("")}
            aria-label="Clear search"
            className="pressable absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[3px] text-ink-2 hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : null}
      </form>

      <div className="mt-3 flex items-center gap-2">
        <div role="group" aria-label="Zone" className="flex shrink-0 gap-1.5">
          {site.zones.map((z) => {
            const on = zone === z.category;
            return (
              <button
                key={z.category}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  requestCatalog();
                  setZone(on ? "" : z.category);
                }}
                style={zoneStyle(z)}
                className={`pressable stencil inline-flex h-11 min-w-11 items-center justify-center rounded-[3px] border-[1.5px] px-2.5 text-[1.05rem] ${
                  on
                    ? "border-[var(--z)] bg-[var(--z)] text-white"
                    : onPhoto
                      ? "border-[var(--z)] bg-[var(--z-tint)] text-[var(--z-ink)]"
                      : "border-[var(--z)] text-[var(--z-ink)]"
                }`}
              >
                {z.code}
                <span className="sr-only"> {z.label}</span>
              </button>
            );
          })}
        </div>
        <span aria-hidden="true" className={`h-7 w-px shrink-0 ${onPhoto ? "bg-white/35" : "bg-line"}`} />
        <div className="min-w-0 flex-1">
          <ScrollRow label="Quick picks" fadeBg={onPhoto ? "rgb(12 10 32)" : "var(--d-paper)"}>
            {site.quickLooks.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={text === p.query}
                onClick={() => pick(text === p.query ? "" : p.query)}
                className={`pressable min-h-[44px] whitespace-nowrap rounded-[3px] px-2.5 text-[14.5px] font-semibold underline decoration-[1.5px] underline-offset-4 ${
                  text === p.query
                    ? onPhoto
                      ? "bg-white text-ink no-underline"
                      : "bg-ink text-white no-underline"
                    : onPhoto
                      ? "text-white decoration-white/40 hover:decoration-white"
                      : "text-ink decoration-ink/30 hover:decoration-ink"
                }`}
              >
                {p.label}
              </button>
            ))}
          </ScrollRow>
        </div>
      </div>

      <p className={`mt-2 font-mono text-[12px] font-medium tracking-[0.06em] ${onPhoto ? "text-white/80" : "text-ink-2"}`} aria-live="polite">
        {status}
      </p>

      {active ? (
        <div
          className={`mt-2 border-y-[1.5px] border-ink ${onPhoto ? "on-paper rounded-[2px] bg-paper px-3 text-ink shadow-[0_24px_48px_-24px_rgba(12,10,32,0.8)] sm:px-4" : ""}`}
          aria-busy={loading}
        >
          {catalogStatus === "error" ? (
            <p className="py-6 text-[15px] text-ink-2">
              The list didn&rsquo;t load. Refresh, or call {site.primaryPhone}.
            </p>
          ) : loading ? (
            <div role="status" aria-label="Loading catalog lines" className="flex h-[88px] items-center">
              <span className="h-2 w-40 rounded-sm bg-line motion-safe:animate-pulse" />
            </div>
          ) : shown.length === 0 ? (
            <div className="py-5">
              <p className="display text-[1.6rem] text-ink">Not listed.</p>
              <p className="mt-1.5 max-w-md text-[15px] text-ink-2">
                Nothing matches &ldquo;{query || zoneFor(zone)?.label}&rdquo;. The list doesn&rsquo;t show everything the
                warehouse has: ask the {salesDesk?.shortLabel ?? "sales desk"}.
              </p>
              <a href={salesDesk?.phone ? toTelHref(salesDesk.phone) : site.primaryPhoneHref} className="btn btn-ink btn-sm mt-3">
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span className="mono">{salesDesk?.phone || site.primaryPhone}</span>
              </a>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {shown.map((item) => {
                const qty = qtyFor(item.id);
                return (
                  <li key={item.id}>
                    <LabelRow
                      item={item}
                      action={
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => openPriceRequest(item)}
                            className="btn btn-sm btn-outline px-3"
                            aria-label={`Ask price: ${item.description}`}
                          >
                            Ask price
                          </button>
                          <button
                            type="button"
                            onClick={() => addToQuote(item)}
                            className={`btn btn-sm min-w-[44px] px-0 ${qty > 0 ? "btn-ink" : "btn-outline"}`}
                            aria-label={
                              qty > 0 ? `Add another ${item.description} (${qty} in quote list)` : `Add ${item.description} to quote list`
                            }
                          >
                            {qty > 0 ? (
                              <span className="flex items-center gap-1 px-2.5">
                                <Check className="h-4 w-4" aria-hidden="true" />
                                <span className="tabular-nums">{qty}</span>
                              </span>
                            ) : (
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      }
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}

      {active && total > shown.length ? (
        <Link to={catalogHref} onClick={onNavigate} className={`link-arrow mt-2 text-[15px] ${onPhoto ? "text-white" : "text-brand"}`}>
          All {pluralize(total, "match", "matches")} in the catalog <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}
