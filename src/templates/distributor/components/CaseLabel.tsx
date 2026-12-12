import type { ReactNode } from "react";
import { Check, Plus } from "lucide-react";
import { useDistributor } from "../context";
import type { CatalogItem } from "../types";
import { zoneStyle } from "../zone";

/** Small zone mark: colored code block plus label, e.g. [FRZ] Frozen. */
export function ZoneTag({ category, showLabel = true }: { category: string; showLabel?: boolean }) {
  const { zoneFor } = useDistributor();
  const zone = zoneFor(category);
  return (
    <span style={zoneStyle(zone)} className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className="zone-band rounded-[2px] px-1.5 py-0.5 font-mono text-[10.5px] font-medium tracking-[0.1em]">
        {zone?.code ?? category.slice(0, 3).toUpperCase()}
      </span>
      {showLabel ? (
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--z-ink)]">
          {zone?.label ?? category}
        </span>
      ) : null}
    </span>
  );
}

/**
 * A catalog item drawn as a shipping case label: zone band, item number in the
 * label-printer face, pack size as a stencil mark, and the price request as its action.
 */
export function CaseLabel({
  item,
  deskLabel,
  inQuoteQty,
  onAskPrice,
  onAddToQuote,
  headingLevel = "h2",
}: {
  item: CatalogItem;
  deskLabel?: string;
  inQuoteQty: number;
  onAskPrice: () => void;
  onAddToQuote: () => void;
  headingLevel?: "h2" | "h3";
}) {
  const { zoneFor } = useDistributor();
  const zone = zoneFor(item.category);
  const Heading = headingLevel;
  const brand = item.brand.trim();

  return (
    <article className="case-label h-full" style={zoneStyle(zone)}>
      <div className="zone-band flex items-center justify-between gap-3 px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em]">
        <span className="truncate">
          {zone?.code ?? "—"} <span aria-hidden="true">▸</span> {zone?.handling ?? item.category}
        </span>
        <span className="shrink-0 opacity-90">{item.uom.trim() || "CS"}</span>
      </div>

      <div className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] border-b-[1.5px] border-ink">
        <div className="min-w-0 border-r-[1.5px] border-ink px-3 pb-2.5 pt-2">
          <p className="case-cell-caption">Item no.</p>
          <p
            className={`mono mt-0.5 leading-none tracking-tight text-ink [overflow-wrap:anywhere] ${
              item.itemNumber.length > 9 ? "text-[1.05rem]" : "text-[1.45rem]"
            }`}
          >
            {item.itemNumber}
          </p>
        </div>
        <div className="min-w-0 px-3 pb-2.5 pt-2">
          <p className="case-cell-caption">Pack</p>
          <p
            className={`stencil mt-0.5 text-ink [overflow-wrap:anywhere] ${
              item.packSize.trim().length > 12 ? "text-[1.15rem]" : "text-[1.6rem]"
            }`}
          >
            {item.packSize.trim() || "—"}
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5">
        <Heading className="text-[15px] font-semibold leading-snug text-ink [overflow-wrap:anywhere]">
          {item.description}
        </Heading>
        <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          <div className="flex min-w-0 items-baseline gap-1.5">
            <dt className="case-cell-caption">Brand</dt>
            <dd className="min-w-0 truncate font-mono text-[12.5px] font-medium text-ink">{brand || "—"}</dd>
          </div>
          {deskLabel ? (
            <div className="flex min-w-0 items-baseline gap-1.5">
              <dt className="case-cell-caption">Desk</dt>
              <dd className="min-w-0 truncate font-mono text-[12.5px] font-medium text-ink">{deskLabel}</dd>
            </div>
          ) : null}
        </dl>

        <div className="mt-auto flex items-stretch gap-2 pt-3.5">
          <button type="button" onClick={onAskPrice} className="btn btn-ink btn-sm flex-1">
            Ask for a price
          </button>
          <button
            type="button"
            onClick={onAddToQuote}
            aria-label={
              inQuoteQty > 0
                ? `Add another ${item.description} to quote list (${inQuoteQty} in list)`
                : `Add ${item.description} to quote list`
            }
            className={`btn btn-sm min-w-[44px] gap-1.5 px-3 ${
              inQuoteQty > 0 ? "border-ink bg-ink text-white" : "btn-outline"
            }`}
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
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <span className="mono text-[15px] text-ink">{item.itemNumber}</span>
          <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[var(--z-ink)]">
            {zone?.code ?? item.category}
          </span>
          <span className="stencil text-[15px] text-ink-2">
            {[item.packSize.trim(), item.uom.trim()].filter(Boolean).join(" ") || "—"}
          </span>
        </div>
        <p className="mt-0.5 line-clamp-2 text-[14.5px] font-semibold leading-snug text-ink [overflow-wrap:anywhere]">{item.description}</p>
        {item.brand.trim() ? (
          <p className="truncate font-mono text-[11.5px] font-medium uppercase tracking-[0.06em] text-ink-2">
            {item.brand}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
