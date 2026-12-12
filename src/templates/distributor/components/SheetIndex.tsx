import { ArrowRight } from "lucide-react";
import { useDistributor } from "../context";
import { dateParts, isOnOrAfter } from "../utils";
import { SheetTag } from "./SheetTag";

/**
 * The published sheets as ruled rows on paper (the catalog page's version of the board):
 * code, name, the day it last changed, and a request action. Not catalog items.
 */
export function SheetIndex({ headingId }: { headingId?: string }) {
  const { site, sheets, openSheetRequest } = useDistributor();
  const lanes = site.system?.lanes ?? [];
  const sig = site.signatureMoment;
  if (sheets.length === 0) return null;

  return (
    <ul className="border-t-[1.5px] border-ink" aria-labelledby={headingId}>
      {sheets.map((sheet) => {
        const date = dateParts(sheet.updated);
        const lane = lanes.find((l) => l.id === sheet.lane);
        const fresh = sig ? isOnOrAfter(sheet.updated, sig.stampSince) : false;
        return (
          <li key={sheet.code} className="border-b border-line">
            <button
              type="button"
              onClick={() => openSheetRequest(sheet.code)}
              className="group grid min-h-[60px] w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 py-3 text-left mid:grid-cols-[6.5rem_minmax(0,1fr)_12rem_15rem] mid:gap-x-5"
            >
              <SheetTag sheet={sheet} />
              <span className="min-w-0">
                <span className="block font-display text-[1.05rem] font-extrabold italic leading-tight [font-stretch:108%] text-ink mid:truncate mid:text-[1.15rem] mid:[font-stretch:112%]">
                  {sheet.name}
                  {lane ? <span className="ml-2 hidden font-mono text-[11px] not-italic tracking-[0.12em] text-ink-2 mid:inline">{lane.code}</span> : null}
                </span>
                <span className="mt-0.5 block font-mono text-[12px] tracking-[0.04em] text-ink-2 mid:hidden">
                  {lane ? `${lane.code} · ` : ""}
                  {date ? `Updated ${date.short}` : "Not dated"}
                  {fresh && sig ? <span className="block uppercase tracking-[0.12em] text-accent-ink">{sig.stampLabel}</span> : null}
                </span>
              </span>
              <span className="hidden font-mono text-[13px] tracking-[0.04em] text-ink mid:block">
                {date?.short ?? sheet.updated}
                {fresh && sig ? (
                  <span className="ml-2 rounded-[2px] bg-accent-ink px-1.5 py-0.5 text-[10.5px] uppercase tracking-[0.12em] text-white">{sig.stampLabel}</span>
                ) : null}
              </span>
              <span className="inline-flex items-center justify-end gap-1.5 font-display text-[14.5px] font-bold italic text-brand group-hover:text-ink">
                <span className="hidden mid:inline">Request this week&rsquo;s sheet</span>
                <span className="mid:hidden">Request</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
