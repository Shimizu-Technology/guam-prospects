import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { Link } from "react-router";
import { useDistributor } from "../context";
import { formatCount, matchesCatalogQuery } from "../utils";
import { LabelRow } from "./CaseLabel";
import { ScrollRow } from "./ScrollRow";

const SHOWN = 4;

/**
 * Live lookup into the real catalog. The catalog loads when this section comes near
 * the viewport (or the field is focused), never during the home page's first paint.
 */
export function CatalogLookup() {
  const { site, basePath, catalogItems, catalogStatus, catalogMeta, requestCatalog, openPriceRequest } =
    useDistributor();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [presetId, setPresetId] = useState<string>(site.quickLooks[0]?.id ?? "");
  const [text, setText] = useState("");
  const query = useDeferredValue(text);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || catalogStatus !== "idle") return;
    if (typeof IntersectionObserver === "undefined") {
      requestCatalog();
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          requestCatalog();
          io.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [catalogStatus, requestCatalog]);

  const preset = site.quickLooks.find((p) => p.id === presetId) ?? site.quickLooks[0];
  const usingText = query.trim().length > 0;
  const effectiveQuery = usingText ? query.trim() : (preset?.query ?? "");
  const effectiveCategory = usingText ? "" : (preset?.category ?? "");

  const { shown, total } = useMemo(() => {
    const found = [];
    let count = 0;
    for (const item of catalogItems) {
      if (effectiveCategory && item.category !== effectiveCategory) continue;
      if (!matchesCatalogQuery(item, effectiveQuery)) continue;
      count++;
      if (found.length < SHOWN) found.push(item);
    }
    return { shown: found, total: count };
  }, [catalogItems, effectiveCategory, effectiveQuery]);

  const catalogHref = usingText
    ? `${basePath}/catalog?q=${encodeURIComponent(query.trim())}`
    : preset
      ? `${basePath}/catalog?category=${encodeURIComponent(preset.category)}&q=${encodeURIComponent(preset.query)}`
      : `${basePath}/catalog`;

  const loading = catalogStatus === "idle" || catalogStatus === "loading";

  return (
    <div ref={rootRef} className="min-w-0">
      <div className="relative">
        <label htmlFor="lookup-search" className="sr-only">
          Search catalog items, brands or item numbers
        </label>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-2" aria-hidden="true" />
        <input
          id="lookup-search"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          value={text}
          onFocus={requestCatalog}
          onChange={(e) => setText(e.target.value)}
          placeholder={site.copy.placeholders.lookup}
          className="field h-14 pl-11 text-[17px]"
        />
      </div>

      <div className="mt-3">
        <ScrollRow label="Common lookups" activeKey={usingText ? "" : presetId}>
          {site.quickLooks.map((p) => {
            const active = !usingText && p.id === preset?.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setText("");
                  setPresetId(p.id);
                }}
                className={`pressable min-h-[44px] whitespace-nowrap rounded-[3px] border-[1.5px] px-3.5 text-[14px] font-semibold ${
                  active ? "border-ink bg-ink text-white" : "border-line-strong/40 bg-transparent text-ink hover:border-ink"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </ScrollRow>
      </div>

      <div className="mt-4 border-y-[1.5px] border-ink" aria-live="polite" aria-busy={loading}>
        {catalogStatus === "error" ? (
          <p className="py-6 text-[15px] text-ink-2">
            The catalog didn&rsquo;t load. Refresh, or call {site.primaryPhone}.
          </p>
        ) : loading && site.catalogCopy?.rowStyle === "pickList" ? (
          <div role="status" aria-label="Loading catalog items" className="flex h-[336px] items-center">
            <div className="stripe-loading h-3 w-full max-w-[14rem] text-ink/40" />
          </div>
        ) : loading ? (
          <ul aria-label="Loading catalog items" className="divide-y divide-line">
            {Array.from({ length: SHOWN }, (_, idx) => (
              <li key={idx} className="flex h-[84px] items-center gap-3 pl-4">
                <span className="h-11 w-1 rounded-full bg-line" />
                <span className="flex-1 space-y-2">
                  <span className="block h-3 w-1/3 rounded-sm bg-line motion-safe:animate-pulse" />
                  <span className="block h-3.5 w-3/4 rounded-sm bg-line motion-safe:animate-pulse" />
                </span>
              </li>
            ))}
          </ul>
        ) : shown.length === 0 ? (
          <p className="py-6 text-[15px] text-ink-2">
            Nothing matches &ldquo;{effectiveQuery}&rdquo;. Try fewer words, or open the full catalog.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {shown.map((item) => (
              <li key={item.id}>
                <LabelRow
                  item={item}
                  action={
                    <button
                      type="button"
                      onClick={() => openPriceRequest(item)}
                      className="btn btn-sm btn-outline"
                      aria-label={`Ask price: ${item.description}`}
                    >
                      Ask price
                    </button>
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-3 flex min-h-[44px] items-center justify-between gap-3">
        <span className="font-mono text-[12.5px] font-medium tracking-[0.04em] text-ink-2">
          {catalogStatus === "ready"
            ? `${formatCount(total)} ${total === 1 ? "match" : "matches"} of ${formatCount(catalogItems.length)}`
            : `${formatCount(catalogMeta.total)} lines listed`}
        </span>
        <Link to={catalogHref} className="link-arrow text-[15px] text-brand">
          Open in the catalog
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
