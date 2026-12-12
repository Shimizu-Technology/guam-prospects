import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { X } from "lucide-react";
import { Link, useLocation } from "react-router";
import { getPrivateImage } from "../../../lib/privateAssets";
import { useDistributor } from "../context";
import { useModalFocus } from "../useModalFocus";
import { dateParts } from "../utils";
import { Board, BoardPageList } from "../components/Board";
import { useBoardPages } from "./useBoardPages";
import { ConceptRibbon } from "../components/ConceptRibbon";
import { AnnouncementBar, SiteFooter, SiteSheets, SkipLink } from "./shared";
import { useNavItems } from "./useNavItems";

/**
 * `board-split`: no top bar. The dated sheet board is the navigation. On desktop it holds
 * still as the left 5/12 while the page scrolls past it (one document scroll, the board
 * column is sticky). On phones the board is the home page's first screen; sub-pages open with
 * a one-row board header, and a slim "Board" tab on the right edge brings the board back
 * (scrolling up to it on home, as a drawer elsewhere). The edge tab is the only fixed element.
 */
export function BoardFrame({ children, isAdminRoute = false }: { children: ReactNode; isAdminRoute?: boolean }) {
  const { site, basePath, toastMessage } = useDistributor();
  const navItems = useNavItems();
  const location = useLocation();
  const isHome = location.pathname.replace(/\/+$/, "") === basePath;
  const [panel, setPanel] = useState<"board" | "pages" | null>(null);
  const boardColRef = useRef<HTMLDivElement>(null);
  const boardFits = useBoardFits(boardColRef);

  useEffect(() => {
    setPanel(null);
  }, [location.pathname, location.search]);

  return (
    <div className="board-split" data-fit={boardFits ? undefined : "scroll"}>
      <SkipLink />

      {/* The harbor column runs the page's full height; the board inside it holds still. */}
      <div className={`on-dark self-stretch bg-brand-deep text-white ${isHome ? "" : "max-lg:hidden"}`}>
        <div ref={boardColRef} className="board-col">
          <div className="lg:hidden">
            <ConceptRibbon businessName={site.businessName} />
            <AnnouncementBar isAdminRoute={isAdminRoute} />
          </div>
          <Board id="board" photo={site.imagery.hero} onPagesSheet={() => setPanel("pages")} />
        </div>
      </div>

      <div className="page-col min-w-0">
        {/* Desktop: the ribbon and any staff notice head the page column, so the board keeps its height. */}
        <div className="hidden lg:block">
          <ConceptRibbon businessName={site.businessName} />
          <AnnouncementBar isAdminRoute={isAdminRoute} />
        </div>
        {isHome ? null : (
          <div className="lg:hidden">
            <ConceptRibbon businessName={site.businessName} />
            <AnnouncementBar isAdminRoute={isAdminRoute} />
            <CompactBoardHeader onOpenBoard={() => setPanel("board")} />
          </div>
        )}

        <main id="main-content">
          {children}
        </main>

        <SiteFooter navItems={navItems} className="board-footer on-dark bg-[var(--d-brand-night)] pb-12 pt-14 text-white" />
      </div>

      <EdgeTab isHome={isHome} onOpenBoard={() => setPanel("board")} />

      {toastMessage ? (
        <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-[calc(1.5rem+env(safe-area-inset-bottom,0px))] z-50 flex justify-center">
          <div className="mono rounded-[3px] bg-ink px-4 py-2.5 text-[13px] text-white shadow-xl ring-1 ring-white/20">{toastMessage}</div>
        </div>
      ) : null}

      <BoardDrawer open={panel === "board"} onClose={() => setPanel(null)} />
      <PagesSheet open={panel === "pages"} onClose={() => setPanel(null)} />
      <SiteSheets />
    </div>
  );
}

/**
 * Whether the pinned board fits the screen. A board taller than the screen (a short window,
 * or more sheets than usual) stops holding still and scrolls with the page, so nothing on it
 * is ever out of reach. Only the board column's own height is measured, so switching modes
 * doesn't flip it back.
 */
function useBoardFits(ref: RefObject<HTMLElement | null>): boolean {
  const [fits, setFits] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const check = () => setFits(el.scrollHeight <= window.innerHeight + 1);
    const ro = new ResizeObserver(check);
    ro.observe(el);
    for (const child of Array.from(el.children)) ro.observe(child);
    window.addEventListener("resize", check);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", check);
    };
  }, [ref]);
  return fits;
}

/** Phone sub-pages: the board folded to one row, with this page's code and the sheets' date. */
function CompactBoardHeader({ onOpenBoard }: { onOpenBoard: () => void }) {
  const { site, basePath } = useDistributor();
  const location = useLocation();
  const rows = useBoardPages();
  const current = rows.find((r) => location.pathname === r.to || location.pathname.startsWith(`${r.to}/`));
  const mark = getPrivateImage(site.slug, site.imagery.mark);
  const asOf = site.signatureMoment ? dateParts(site.signatureMoment.asOf) : null;

  return (
    <header id="board-header" className="on-dark border-b border-white/10 bg-brand-deep text-white">
      <div className="flex min-h-[56px] items-center gap-3 pl-[max(var(--gutter),env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))]">
        <Link to={basePath} aria-label={`${site.businessName} home`} className="pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] bg-white">
          {mark ? (
            <img src={mark.src} srcSet={mark.srcSets[0]?.srcSet} sizes="36px" alt="" width={36} height={12} className="h-auto w-9" />
          ) : (
            <span className="display text-[1.1rem] text-brand">{site.monogram}</span>
          )}
        </Link>
        <p className="flex min-w-0 flex-1 items-center gap-2.5">
          {current ? <span className="board-code shrink-0">{current.code}</span> : null}
          <span className="board-sheet-name truncate">{current?.label ?? site.shortName}</span>
        </p>
        <button type="button" onClick={onOpenBoard} aria-haspopup="dialog" className="pressable flex min-h-[44px] shrink-0 flex-col items-end justify-center px-2 text-right font-mono leading-tight">
          <span className="text-[10px] font-medium tracking-[0.14em] text-white/60">SHEETS</span>
          <span className="text-[12px] font-semibold tracking-[0.08em]">{asOf ? `${asOf.month.toUpperCase()} ${asOf.day}` : "BOARD"}</span>
        </button>
      </div>
    </header>
  );
}

/**
 * The slim tab on the right edge (phones). On home it appears once the board has scrolled
 * away and links back up to it; on sub-pages it appears once the one-row board header has
 * scrolled away, and opens the board as a drawer. It tucks away
 * while the page scrolls down and comes back on the way up, so it never sits on a row for long.
 */
function EdgeTab({ isHome, onOpenBoard }: { isHome: boolean; onOpenBoard: () => void }) {
  const { quoteItems } = useDistributor();
  const [boardInView, setBoardInView] = useState(true);
  const [tucked, setTucked] = useState(false);

  // The tab waits until the board (home) or the board header (sub-pages) has scrolled away.
  useEffect(() => {
    const target = document.getElementById(isHome ? "board" : "board-header");
    if (!target || typeof IntersectionObserver === "undefined") {
      setBoardInView(false);
      return;
    }
    const io = new IntersectionObserver(([entry]) => setBoardInView(Boolean(entry?.isIntersecting)), {
      rootMargin: isHome ? "0px 0px -40% 0px" : "0px",
    });
    io.observe(target);
    return () => io.disconnect();
  }, [isHome]);

  useEffect(() => {
    let last = window.scrollY;
    function onScroll() {
      const y = window.scrollY;
      if (Math.abs(y - last) < 12) return;
      setTucked(y > last && y > 200);
      last = y;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const shown = !boardInView;
  const count = quoteItems.length;
  const body = (
    <>
      <span aria-hidden="true" className="speed-stripes h-6 w-3 rotate-90 text-signal" />
      <span className="edge-tab-label">Board</span>
      {count > 0 ? (
        <span className="mono flex h-5 min-w-5 items-center justify-center rounded-[2px] bg-accent-ink px-1 text-[11px] text-white">
          {count}
          <span className="sr-only"> {count === 1 ? "line" : "lines"} in the request list</span>
        </span>
      ) : null}
    </>
  );

  return (
    <div className="edge-tab-wrap lg:hidden" data-shown={shown} data-tucked={tucked && shown}>
      {isHome ? (
        <a href="#board" className="edge-tab" tabIndex={shown ? undefined : -1} aria-hidden={shown ? undefined : true}>
          {body}
        </a>
      ) : (
        <button
          type="button"
          onClick={onOpenBoard}
          aria-haspopup="dialog"
          className="edge-tab"
          tabIndex={shown ? undefined : -1}
          aria-hidden={shown ? undefined : true}
        >
          {body}
        </button>
      )}
    </div>
  );
}

/** Phone sub-pages: the whole board, slid in from the edge tab's side. */
function BoardDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { site } = useDistributor();
  const headingId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  useModalFocus(open, panelRef, onClose);
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      className="sheet-backdrop fixed inset-0 z-50 flex justify-end bg-[color-mix(in_srgb,var(--d-brand-night)_60%,transparent)] lg:hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="board-drawer on-dark relative flex h-[100dvh] w-[min(100%,26rem)] flex-col overflow-y-auto bg-brand-deep text-white shadow-2xl"
      >
        <h2 id={headingId} className="sr-only">
          {site.shortName} board
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close the board"
          className="pressable absolute right-2 top-[max(0.5rem,env(safe-area-inset-top))] z-10 flex h-11 w-11 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <Board still onNavigate={onClose} />
      </div>
    </div>
  );
}

/** Desktop screens too short for the page rows: the rows as a sheet from the board's "Pages" line. */
function PagesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const headingId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  useModalFocus(open, panelRef, onClose);
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      className="sheet-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[color-mix(in_srgb,var(--d-brand-night)_60%,transparent)] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={panelRef} tabIndex={-1} className="sheet-panel on-dark relative w-full max-w-md rounded-[4px] bg-brand-deep p-6 text-white shadow-2xl">
        <h2 id={headingId} className="display text-[1.8rem]">
          Pages
        </h2>
        <BoardPageList onNavigate={onClose} className="mt-4" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close pages"
          className="pressable absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
