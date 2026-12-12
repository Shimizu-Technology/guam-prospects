import { useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Phone } from "lucide-react";
import { Link, NavLink } from "react-router";
import { useDistributor } from "../context";
import { useBoardPages } from "../frames/useBoardPages";
import type { SitePhoto } from "../types";
import { dateParts, formatCount, isOnOrAfter, motionAllowed, zoneShort } from "../utils";
import { BrandWordmark } from "./BrandWordmark";
import { IslandCodes } from "./HomeSections";
import { Photo } from "./Photo";
import { FlapDate, LaneCode } from "./SheetBoard";
import { SheetTag } from "./SheetTag";

/** The fleet photo's `sizes`: the right 7/12 on desktop, full width on phones. Its preload uses the same. */
export const BOARD_PHOTO_SIZES = "(min-width: 1024px) 58vw, 100vw";

/** "SAT DEC 12, 2026" for the masthead. */
function mastheadDate(iso: string | undefined) {
  const d = iso ? dateParts(iso) : null;
  return d ? `${d.weekday.toUpperCase()} ${d.month.toUpperCase()} ${d.dayNumber}, ${d.year}` : null;
}


/** The page rows as board lines: code tag, label, count. The current page carries `aria-current`. */
export function BoardPageList({ onNavigate, className = "" }: { onNavigate?: () => void; className?: string }) {
  const rows = useBoardPages();
  return (
    <ul className={`border-t border-white/15 ${className}`}>
      {rows.map((row) => (
        <li key={row.to} className="border-b border-white/10">
          <NavLink to={row.to} onClick={onNavigate} className="board-page group">
            <span className="board-code">{row.code}</span>
            <span className="min-w-0 flex-1 truncate">{row.label}</span>
            {row.count !== undefined ? <span className="font-mono text-[12.5px] font-medium text-white/60">{formatCount(row.count)}</span> : null}
            <ArrowRight className="h-4 w-4 shrink-0 text-white/50 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-white" aria-hidden="true" />
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

/**
 * board-split's board: the business's dated sheets as a departures board, then its pages as
 * board lines, then the one call. It is the site's navigation: pinned as the left half on
 * desktop, the first screen on phones, and a drawer on phone sub-pages. On first load the dates
 * flip in row by row and the stamps land last; the drawer copy and reduced motion show it still.
 */
export function Board({
  id,
  still = false,
  photo,
  onNavigate,
  onPagesSheet,
}: {
  id?: string;
  still?: boolean;
  /** The phone board opens on this photo, with the lockup over it. */
  photo?: SitePhoto;
  onNavigate?: () => void;
  /** Desktop screens too short for the page rows show one "Pages" line that opens them as a sheet. */
  onPagesSheet?: () => void;
}) {
  const { site, basePath, sheets, openSheetRequest, quoteItems, setQuoteSheetOpen } = useDistributor();
  const config = site.signatureMoment;
  const lanes = site.system?.lanes ?? [];
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<"still" | "armed" | "play">("still");
  const asOf = mastheadDate(config?.asOf);

  useLayoutEffect(() => {
    const el = boardRef.current;
    if (still || !el || !motionAllowed()) return;
    setPhase("armed");
    // A board that starts hidden (a phone sub-page) arms now and plays when it is first shown.
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setPhase("play");
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [still]);

  return (
    <nav id={id} aria-label="Sheets and pages" className="board @container/board flex flex-1 flex-col">
      <div className={`relative isolate ${photo ? "board-photo" : ""}`}>
        {photo ? (
          <div className="absolute inset-0 -z-10 lg:hidden">
            <Photo photo={{ ...photo, media: "(max-width: 1023px)" }} priority sizes={BOARD_PHOTO_SIZES} className="block h-full w-full" />
            <div aria-hidden="true" className="board-photo-scrim absolute inset-0" />
          </div>
        ) : null}
        <div className={`board-lockup board-pad flex items-end justify-between gap-3 pb-4 pt-5 lg:pb-4 lg:pt-6 ${still ? "pr-16" : ""}`}>
          <Link to={basePath} onClick={onNavigate} className="flex min-h-[44px] min-w-0 items-center" aria-label={`${site.businessName} home`}>
            <BrandWordmark site={site} onDark large />
          </Link>
          {/* The request list sits beside the lockup, so it appearing never moves a row. */}
          {quoteItems.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                onNavigate?.();
                setQuoteSheetOpen(true);
              }}
              aria-haspopup="dialog"
              className="pressable flex min-h-[44px] shrink-0 items-center gap-2 rounded-[2px] bg-accent-ink px-3 font-mono text-[12px] font-semibold uppercase tracking-[0.1em] text-white"
            >
              List
              <span className="flex h-5 min-w-5 items-center justify-center rounded-[2px] bg-white px-1 text-[11.5px] text-ink">
                {quoteItems.length}
                <span className="sr-only"> {quoteItems.length === 1 ? "line" : "lines"} in the request list</span>
              </span>
            </button>
          ) : null}
        </div>
      </div>

      <div ref={boardRef} data-phase={phase} className="sheet-board board-pad">
        <table className="board-table w-full border-collapse text-left">
          <caption className="board-masthead">
            <span aria-hidden="true" className="board-live" />
            {site.board?.mastheadLabel ?? "As of"} {asOf ? <time dateTime={config?.asOf}>{asOf}</time> : null}
            <span className="text-white/55"> · {zoneShort(site.timezoneLabel)}</span>
          </caption>
          <thead className="@max-lg/board:sr-only">
            <tr>
              <th scope="col">Sheet</th>
              <th scope="col" className="w-[7.7rem]">
                Last updated
              </th>
              <th scope="col" className="w-[5.5rem]">
                <span className="sr-only">This week</span>
              </th>
              <th scope="col" className="w-8">
                <span className="sr-only">Request</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {sheets.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-5 font-mono text-[13px] text-white/70">
                  No sheets are posted right now.
                </td>
              </tr>
            ) : null}
            {sheets.map((sheet, row) => {
              const lane = lanes.find((l) => l.id === sheet.lane);
              const fresh = Boolean(config) && isOnOrAfter(sheet.updated, config?.stampSince ?? "");
              const date = dateParts(sheet.updated);
              return (
                <tr key={sheet.code} className="board-row">
                  <th scope="row" className="w-full max-w-0 py-2.5 pr-2 font-normal @lg/board:w-auto @lg/board:max-w-none @lg/board:py-2">
                    <span className="flex min-w-0 items-center gap-2.5 @lg/board:gap-3">
                      <SheetTag sheet={sheet} onDark size="sm" />
                      <span className="min-w-0">
                        <span className="board-sheet-name line-clamp-2 [overflow-wrap:anywhere]">{sheet.name}</span>
                        {/* Phones: the date and lane sit under the name. */}
                        <span className="mt-1 flex items-center gap-2 @lg/board:hidden">
                          <FlapDate iso={sheet.updated} row={row} className="board-flaps" />
                          {lane ? (
                            <span className="font-mono text-[11px] font-medium tracking-[0.12em]">
                              <LaneCode lane={lane} />
                            </span>
                          ) : null}
                        </span>
                        {lane ? (
                          <span className="hidden font-mono text-[10.5px] font-medium tracking-[0.14em] text-white/60 @lg/board:block">
                            {lane.heading.toUpperCase()}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </th>
                  <td className="hidden py-2 @lg/board:table-cell">
                    <span className="sr-only">{date ? `${date.long}.` : "Not dated."}</span>
                    <FlapDate iso={sheet.updated} row={row} className="board-flaps" />
                  </td>
                  <td className="py-2 text-right @lg/board:text-left">
                    {date ? <span className="sr-only @lg/board:hidden">Updated {date.long}. </span> : null}
                    {fresh ? (
                      <span className="sheet-stamp inline-block whitespace-nowrap rounded-[2px] bg-accent-ink px-1.5 py-1 font-mono text-[10px] font-semibold uppercase leading-none tracking-[0.1em] text-white shadow-[0_0_0_1px_rgba(255,255,255,0.18)]">
                        {config?.stampLabel}
                      </span>
                    ) : null}
                  </td>
                  <td className="py-2 text-right">
                    <button type="button" onClick={() => openSheetRequest(sheet.code)} className="board-request" aria-label={`Request the ${sheet.name} sheet`}>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="board-pad pt-4 lg:hidden">
        <CallButton />
      </div>

      <div className="board-pad pb-6 pt-5 lg:pb-0">
        <BoardPageList onNavigate={onNavigate} className="board-pages-list" />
        {onPagesSheet ? (
          <button type="button" onClick={onPagesSheet} aria-haspopup="dialog" className="board-page board-pages-toggle w-full border-y border-white/15 text-left">
            <span className="board-code">PGS</span>
            <span className="min-w-0 flex-1">Pages</span>
            <ArrowRight className="h-4 w-4 shrink-0 text-white/50" aria-hidden="true" />
          </button>
        ) : null}
        <IslandCodes className="mt-5 text-white/75 lg:hidden" />
      </div>

      <div className="board-pad hidden pb-5 pt-4 lg:mt-auto lg:block">
        <CallButton />
        <IslandCodes className="mt-2.5 text-white/75" />
      </div>
    </nav>
  );
}

/** The board's one action. */
function CallButton() {
  const { site } = useDistributor();
  return (
    <a href={site.primaryPhoneHref} className="btn btn-accent h-12 w-full justify-between px-4 text-[15.5px]">
      <span className="flex items-center gap-2">
        <Phone className="h-4 w-4" aria-hidden="true" />
        {site.board?.callLabel ?? "Call"}
      </span>
      <span className="font-mono text-[14px] font-semibold not-italic">{site.primaryPhone}</span>
    </a>
  );
}
