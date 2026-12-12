import type { ReactNode } from "react";
import { Check, Plus } from "lucide-react";
import { useDistributor } from "../context";
import type { CatalogItem } from "../types";
import { zoneStyle } from "../zone";

/**
 * A catalog line printed like a pick-ticket row off a case label: zone stripe, item
 * number in the label-printer face, pack as a stencil mark, and the price request as
 * its action. Rows sit under a zone header, so the zone handling and the desk that
 * quotes it print once per group instead of on every line.
 */
export function CaseLabel({
  item,
  inQuoteQty,
  onAskPrice,
  onAddToQuote,
  headingLevel = "h2",
}: {
  item: CatalogItem;
  inQuoteQty: number;
  onAskPrice: () => void;
  onAddToQuote: () => void;
  headingLevel?: "h2" | "h3";
}) {
  const { zoneFor } = useDistributor();
  const zone = zoneFor(item.category);
  const Heading = headingLevel;
  const brand = item.brand.trim();
  const pack = item.packSize.trim();
  const uom = item.uom.trim() || "CS";

  return (
    <article className="case-row" style={zoneStyle(zone)}>
      <p className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 [grid-area:num]">
        <span className="mono text-[1.05rem] leading-tight tracking-tight text-ink mid:text-[1.3rem]">{item.itemNumber}</span>
        <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[var(--z-ink)] mid:hidden">
          {zone?.code || item.category}
        </span>
        <span className="stencil text-[1.05rem] text-ink-2 mid:hidden">
          {pack || "—"} <span className="font-mono text-[10.5px] font-medium tracking-[0.1em]">{uom}</span>
        </span>
      </p>

      <div className="mt-1 min-w-0 [grid-area:desc] mid:mt-0">
        <Heading className="text-[14.5px] font-semibold leading-snug text-ink [overflow-wrap:anywhere] mid:text-[15.5px]">
          {item.description}
        </Heading>
        {brand ? (
          <p className="mt-0.5 truncate font-mono text-[11.5px] font-medium uppercase tracking-[0.06em] text-ink-2">{brand}</p>
        ) : null}
      </div>

      <p className="hidden items-baseline gap-2 [grid-area:pack] mid:flex">
        <span className={`stencil text-ink [overflow-wrap:anywhere] ${pack.length > 12 ? "text-[1.05rem]" : "text-[1.35rem]"}`}>
          {pack || "—"}
        </span>
        <span className="font-mono text-[11px] font-medium tracking-[0.1em] text-ink-2">{uom}</span>
      </p>

      <div className="flex w-[6.75rem] flex-col gap-1.5 [grid-area:actions] mid:w-[12rem] mid:flex-row mid:justify-end mid:gap-2">
        <button
          type="button"
          onClick={onAskPrice}
          className="btn btn-ink btn-sm px-3"
          aria-label={`Ask for a price on ${item.description}`}
        >
          Ask price
        </button>
        <button
          type="button"
          onClick={onAddToQuote}
          aria-label={
            inQuoteQty > 0
              ? `Add another ${item.description} to quote list (${inQuoteQty} in list)`
              : `Add ${item.description} to quote list`
          }
          className={`btn btn-sm min-w-[44px] gap-1.5 px-3 ${inQuoteQty > 0 ? "border-ink bg-ink text-white" : "btn-outline"}`}
        >
          {inQuoteQty > 0 ? (
            <>
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">{inQuoteQty}</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>List</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}

/**
 * One-line case label for short lists (home lookup, specials, quote list):
 * zone stripe, item number, description, pack mark.
 */
export function LabelRow({
  item,
  action,
}: {
  item: Pick<CatalogItem, "itemNumber" | "description" | "brand" | "packSize" | "uom" | "category">;
  action?: ReactNode;
}) {
  const { zoneFor } = useDistributor();
  const zone = zoneFor(item.category);
  return (
    <div
      style={zoneStyle(zone)}
      className="relative flex min-w-0 items-center gap-3 py-3 pl-4 pr-1 before:absolute before:inset-y-2.5 before:left-0 before:w-1 before:rounded-full before:bg-[var(--z)]"
    >
      <div className="min-w-0 flex-1">
        {item.itemNumber.trim() ? (
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <span className="mono text-[15px] text-ink">{item.itemNumber}</span>
            <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[var(--z-ink)]">
              {zone?.code || item.category}
            </span>
            <span className="stencil text-[15px] text-ink-2">
              {[item.packSize.trim(), item.uom.trim()].filter(Boolean).join(" ") || "—"}
            </span>
          </div>
        ) : (
          <p className="truncate font-mono text-[11.5px] font-medium uppercase tracking-[0.08em] text-ink-2">
            {[item.brand.trim(), zone?.code || item.category, item.packSize.trim()].filter(Boolean).join(" · ")}
          </p>
        )}
        <p
          className={`mt-0.5 line-clamp-2 leading-snug text-ink [overflow-wrap:anywhere] ${
            item.itemNumber.trim() ? "text-[14.5px] font-semibold" : "text-[16.5px] font-medium"
          }`}
        >
          {item.description}
        </p>
        {item.brand.trim() && item.itemNumber.trim() ? (
          <p className="truncate font-mono text-[11.5px] font-medium uppercase tracking-[0.06em] text-ink-2">
            {item.brand}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/**
 * A catalog line as a ruled pick-list row, for catalogs listed by brand and pack rather
 * than item number: brand, item, pack, and the price request as its action.
 */
export function PickListRow({
  item,
  inQuoteQty,
  onAskPrice,
  onAddToQuote,
  headingLevel = "h2",
}: {
  item: CatalogItem;
  inQuoteQty: number;
  onAskPrice: () => void;
  onAddToQuote: () => void;
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  const brand = item.brand.trim();
  const pack = item.packSize.trim();

  return (
    <article className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3 mid:grid-cols-[11rem_minmax(0,1fr)_10rem_auto] mid:gap-x-6 mid:gap-y-0">
      <p className="hidden truncate font-mono text-[12px] font-medium uppercase tracking-[0.08em] text-ink-2 mid:block">{brand || "—"}</p>
      {/* Phones: brand and pack across the row, then the item beside its two actions. */}
      <p className="col-span-2 font-mono text-[11.5px] font-medium uppercase tracking-[0.08em] text-ink-2 [overflow-wrap:anywhere] mid:hidden">
        {[brand, pack].filter(Boolean).join(" · ") || "—"}
      </p>
      <Heading className="min-w-0 text-[17px] font-medium leading-snug text-ink [overflow-wrap:anywhere] mid:text-[17.5px]">
        {item.description}
      </Heading>
      <p className="hidden font-mono text-[13.5px] text-ink [overflow-wrap:anywhere] mid:block">{pack || "—"}</p>
      <div className="flex flex-row justify-end gap-1.5 mid:gap-2">
        <button type="button" onClick={onAskPrice} className="btn btn-ink btn-sm px-3" aria-label={`Ask price: ${brand} ${item.description}`.replace(/\s+/g, " ")}>
          Ask price
        </button>
        <button
          type="button"
          onClick={onAddToQuote}
          aria-label={
            inQuoteQty > 0
              ? `Add another ${item.description} to quote list (${inQuoteQty} in list)`
              : `Add ${item.description} to quote list`
          }
          className={`btn btn-sm min-w-[44px] gap-1.5 px-3 ${inQuoteQty > 0 ? "border-ink bg-ink text-white" : "btn-outline"}`}
        >
          {inQuoteQty > 0 ? (
            <>
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">{inQuoteQty}</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden mid:inline">List</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}
