import { Fragment, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import { useDistributor } from "../context";
import type { SheetBoardConfig, SystemLane, SystemSheet } from "../types";
import { dateParts, isOnOrAfter } from "../utils";
import { SheetTag } from "./SheetTag";

type Phase = "still" | "armed" | "play";

function motionAllowed(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return typeof IntersectionObserver !== "undefined";
}

/** "THU DEC 10" as split-flap cells; each character carries its own delay index. */
function FlapDate({ iso, row }: { iso: string; row: number }) {
  const parts = dateParts(iso);
  if (!parts) return <span className="mono">—</span>;
  const words = [parts.weekday.toUpperCase(), parts.month.toUpperCase(), parts.day];
  let i = 0;
  return (
    <span className="inline-flex items-center font-mono text-[15px] font-medium text-white md:text-[17px]" aria-hidden="true">
      {words.map((word, w) => (
        <Fragment key={w}>
          {w > 0 ? <span className="flap-gap" /> : null}
          {[...word].map((ch, c) => {
            const idx = i++;
            return (
              <span key={c} className="flap">
                <span className="flap-char" style={{ "--row": row, "--i": idx } as CSSProperties}>
                  {ch}
                </span>
              </span>
            );
          })}
        </Fragment>
      ))}
    </span>
  );
}

/** The lane's board code in its own board color, or a dash for a sheet with no lane. */
function LaneCode({ lane }: { lane: SystemLane | undefined }) {
  if (!lane) return <span className="text-white/35">—</span>;
  return <span style={{ color: lane.boardColor }}>{lane.code}</span>;
}

/**
 * Signature moment: a departures board of the business's published sheets and the day
 * each last changed. When it scrolls into view the dates flip in row by row and the
 * "this week" stamps land last (under 900 ms, transform and opacity only). The still
 * version, used for reduced motion, is the same complete timetable.
 */
export function SheetBoard({ config }: { config: SheetBoardConfig }) {
  const { site, sheets, openSheetRequest } = useDistributor();
  const headingId = useId();
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<Phase>("still");
  const lanes = site.system?.lanes ?? [];
  const asOf = dateParts(config.asOf);

  useLayoutEffect(() => {
    const el = boardRef.current;
    if (!el || !motionAllowed()) return;
    setPhase("armed");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setPhase("play");
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const laneFor = (sheet: SystemSheet) => lanes.find((l) => l.id === sheet.lane);

  return (
    <section aria-labelledby={headingId} className="on-dark relative overflow-hidden bg-brand-deep text-white">
      <div className="wrap py-[var(--space)]">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end lg:gap-14">
          <div className="lg:col-span-7">
            <p className="eyebrow flex items-center gap-3 text-signal">
              <span aria-hidden="true" className="speed-stripes h-3 w-7" />
              {config.eyebrow}
            </p>
            <h2 id={headingId} className="display display-lg mt-4 max-w-[13em]">
              {config.heading}
            </h2>
          </div>
          <p className="lede max-w-md text-white/80 lg:col-span-5 lg:pb-1">{config.lede}</p>
        </div>

        <div
          ref={boardRef}
          data-phase={phase}
          className="sheet-board mt-10 rounded-[3px] border border-white/15 bg-[var(--d-brand-night)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] lg:mt-14"
        >
          <div
            aria-hidden="true"
            className="hidden grid-cols-[7rem_minmax(0,1fr)_5rem_14rem_7.5rem_8.5rem] items-center gap-x-5 border-b border-white/15 px-5 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-white/55 lg:grid"
          >
            <span>Code</span>
            <span>Sheet</span>
            <span>Lane</span>
            <span>Last updated</span>
            <span />
            <span />
          </div>
          {sheets.length === 0 ? (
            <p className="px-5 py-6 font-mono text-[13px] tracking-[0.04em] text-white/70">No sheets are posted right now.</p>
          ) : null}
          <ul>
            {sheets.map((sheet, row) => {
              const lane = laneFor(sheet);
              const fresh = isOnOrAfter(sheet.updated, config.stampSince);
              const date = dateParts(sheet.updated);
              return (
                <li key={sheet.code} className="border-b border-white/10 last:border-b-0">
                  {/*
                   * Phones: code, name and stamp on top; the date, lane and "Request" below.
                   * Desktop: one timetable line per sheet.
                   */}
                  <button
                    type="button"
                    onClick={() => openSheetRequest(sheet.code)}
                    className="group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2.5 px-4 py-4 text-left transition-colors duration-150 hover:bg-white/[0.04] lg:grid-cols-[7rem_minmax(0,1fr)_5rem_14rem_7.5rem_8.5rem] lg:gap-x-5 lg:px-5 lg:py-3.5"
                  >
                    <span className="col-start-1 row-start-1">
                      <SheetTag sheet={sheet} onDark />
                    </span>
                    <span
                      className={`col-start-2 row-start-1 min-w-0 font-display text-[1.2rem] font-extrabold italic leading-[1.1] [font-stretch:108%] line-clamp-2 lg:col-span-1 lg:line-clamp-none lg:truncate lg:text-[1.45rem] lg:[font-stretch:112%] ${fresh ? "" : "col-span-2"}`}
                    >
                      {sheet.name}
                    </span>
                    <span className="hidden font-mono text-[13px] font-medium tracking-[0.12em] text-white/70 lg:col-start-3 lg:row-start-1 lg:block">
                      <LaneCode lane={lane} />
                    </span>
                    <span className="col-span-2 col-start-1 row-start-2 flex items-center gap-3 lg:col-span-1 lg:col-start-4 lg:row-start-1">
                      <span className="sr-only">{date ? `Last updated ${date.long}.` : "Not dated."}</span>
                      <FlapDate iso={sheet.updated} row={row} />
                      <span className="font-mono text-[12px] font-medium tracking-[0.12em] text-white/70 lg:hidden">
                        <LaneCode lane={lane} />
                      </span>
                    </span>
                    {fresh ? (
                      <span className="col-start-3 row-start-1 justify-self-end lg:col-start-5 lg:justify-self-start">
                        <span className="sheet-stamp inline-block rounded-[2px] bg-accent-ink px-2 py-1 font-mono text-[11px] font-medium uppercase leading-none tracking-[0.12em] text-white shadow-[0_0_0_1px_rgba(255,255,255,0.18)]">
                          {config.stampLabel}
                        </span>
                      </span>
                    ) : null}
                    <span className="col-start-3 row-start-2 inline-flex items-center justify-end gap-1.5 font-display text-[14px] font-bold italic text-white/85 transition-colors group-hover:text-white lg:col-start-6 lg:row-start-1">
                      Request <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-4 flex flex-col gap-1 font-mono text-[12px] tracking-[0.04em] text-white/60 sm:flex-row sm:justify-between">
          <p>
            {asOf ? `As of ${asOf.month} ${asOf.dayNumber}, ${asOf.year} · ` : null}
            {site.timezoneLabel}
          </p>
          <p>Dates only. Prices stay with the sales desk.</p>
        </div>
      </div>
    </section>
  );
}
