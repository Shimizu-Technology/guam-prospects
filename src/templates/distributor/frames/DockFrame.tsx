import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Mail, MessageCircle, Phone, Printer, Search, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router";
import { getPrivateImage } from "../../../lib/privateAssets";
import { useDistributor } from "../context";
import { useModalFocus } from "../useModalFocus";
import { formatCount, hoursGroupsFor, toTelHref, toWhatsAppHref } from "../utils";
import { BrandWordmark } from "../components/BrandWordmark";
import { ConceptRibbon } from "../components/ConceptRibbon";
import { CounterSearch } from "../components/CounterSearch";
import { HoursTable } from "../components/HoursTable";
import { DockSearchContext } from "./dockSearch";
import { AnnouncementBar, SiteFooter, SiteSheets, SkipLink } from "./shared";
import { useNavItems } from "./useNavItems";

/**
 * `search-dock`: no top bar at any width. A masthead line scrolls away with the page, and a
 * dock holds search, the desks and the quote list at the bottom of every screen, in thumb
 * reach on phones and as a bar along the fold on desktop. Search opens the counter as a sheet
 * from any page; Desks opens the switchboard. While a page's own search field is on screen the
 * dock's search button steps aside, so there is only ever one search bar in view.
 */
export function DockFrame({ children, isAdminRoute = false }: { children: ReactNode; isAdminRoute?: boolean }) {
  const { site, basePath, catalogMeta, quoteItems, setQuoteSheetOpen, toastMessage } = useDistributor();
  const navItems = useNavItems();
  const location = useLocation();
  const [panel, setPanel] = useState<"search" | "desks" | null>(null);
  const [inlineSearchVisible, setInlineSearchVisible] = useState(false);
  const mark = getPrivateImage(site.slug, site.imagery.mark);

  useEffect(() => {
    setPanel(null);
  }, [location.pathname, location.search]);

  // "/" opens search from anywhere, unless the visitor is typing.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      setPanel("search");
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const updatesPath = site.updatesPage?.path;
  const dockLinks = navItems.filter(
    (item) => /\/(catalog|specials|locations)$/.test(item.to) || Boolean(updatesPath && item.to.endsWith(`/${updatesPath}`)),
  );
  const quoteCount = quoteItems.length;

  return (
    <DockSearchContext.Provider value={setInlineSearchVisible}>
    <div className="flex min-h-[100dvh] flex-col">
      <SkipLink />
      <ConceptRibbon businessName={site.businessName} />
      <AnnouncementBar isAdminRoute={isAdminRoute} />

      <header className="border-b border-line">
        <div className="wrap flex min-h-[64px] items-center justify-between gap-4 py-2 lg:min-h-[76px]">
          <Link to={basePath} className="flex min-h-[44px] min-w-0 shrink items-center" aria-label={`${site.businessName} home`}>
            <BrandWordmark site={site} />
          </Link>
          {site.copy.masthead ? (
            <p className="eyebrow hidden text-[11.5px] text-ink-2 md:block">{site.copy.masthead}</p>
          ) : null}
          <a href={site.primaryPhoneHref} className="link-arrow shrink-0 text-[14px] text-ink">
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span className="mono hidden sm:inline">{site.primaryPhone}</span>
            <span className="sm:hidden">Call</span>
          </a>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))] z-50 flex justify-center lg:bottom-24"
        >
          <div className="mono rounded-[3px] bg-ink px-4 py-2.5 text-[13px] text-white shadow-xl ring-1 ring-white/20">{toastMessage}</div>
        </div>
      ) : null}

      <SiteFooter
        navItems={navItems}
        className="on-dark bg-ink pb-[calc(7rem+env(safe-area-inset-bottom,0px))] pt-14 text-white lg:pb-28"
      />

      <nav aria-label="Dock" className="on-dark fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink text-white lg:shadow-[0_-12px_32px_-18px_rgba(12,10,32,0.55)]">
        <div className="mx-auto flex max-w-[1040px] items-center gap-2 px-3 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] pt-2.5 lg:gap-1.5 lg:px-6 lg:py-2">
          <Link
            to={basePath}
            aria-label={`${site.businessName} home`}
            className="pressable hidden h-12 w-12 shrink-0 items-center justify-center rounded-[4px] bg-white lg:flex"
          >
            {mark ? (
              <img src={mark.src} alt="" width={28} height={28} loading="lazy" decoding="async" className="h-7 w-7 object-contain" />
            ) : (
              <span className="display text-[1.2rem] text-ink">{site.monogram}</span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setPanel("search")}
            aria-haspopup="dialog"
            aria-label={`Search ${formatCount(catalogMeta.total)} catalog lines`}
            className={`pressable h-12 min-w-0 flex-1 items-center gap-2 rounded-[4px] border border-white/20 bg-white/[0.07] px-3 text-left text-[14.5px] text-white/85 hover:border-white/45 sm:gap-2.5 sm:px-3.5 sm:text-[15px] lg:max-w-[22rem] ${
              inlineSearchVisible ? "hidden" : "flex"
            }`}
          >
            <Search className="h-5 w-5 shrink-0 text-white" aria-hidden="true" />
            <span aria-hidden="true" className="min-w-0 flex-1 truncate">
              Search
              <span className="hidden min-[375px]:inline">
                {" "}
                <span className="mono text-[13px]">{formatCount(catalogMeta.total)}</span> lines
              </span>
            </span>
            <kbd className="mono hidden rounded-[3px] border border-white/25 px-1.5 text-[12px] text-white/70 lg:inline">/</kbd>
          </button>

          <ul className="mx-1 hidden flex-1 items-center justify-center gap-0.5 lg:flex">
            {dockLinks.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `relative inline-flex h-12 items-center gap-1.5 px-3 text-[15px] font-semibold whitespace-nowrap transition-colors after:absolute after:inset-x-3 after:bottom-1.5 after:h-[3px] after:bg-signal after:transition-transform after:duration-200 ${
                      isActive ? "text-white after:scale-x-100" : "text-white/70 after:scale-x-0 hover:text-white"
                    }`
                  }
                >
                  {item.label}
                  {item.badge !== undefined ? (
                    <span className="mono rounded-[2px] bg-accent-ink px-1.5 text-[11px] leading-[18px] text-white">{item.badge}</span>
                  ) : null}
                </NavLink>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => setPanel("desks")}
            aria-haspopup="dialog"
            className={`pressable flex h-12 items-center justify-center gap-2 rounded-[4px] border border-white/25 px-3 text-[15px] font-semibold hover:border-white/60 ${
              inlineSearchVisible ? "flex-1 lg:flex-none" : "shrink-0"
            }`}
          >
            <Phone className={`h-[18px] w-[18px] ${inlineSearchVisible ? "block" : "hidden sm:block"}`} aria-hidden="true" />
            Desks
          </button>

          <button
            type="button"
            onClick={() => setQuoteSheetOpen(true)}
            className={`pressable flex h-12 items-center justify-center gap-1.5 rounded-[4px] px-2.5 text-[15px] font-semibold sm:gap-2 sm:px-3 ${
              inlineSearchVisible ? "flex-1 lg:flex-none" : "shrink-0"
            } ${quoteCount > 0 ? "bg-accent-ink text-white" : "border border-white/25 hover:border-white/60"}`}
          >
            Quote
            <span className={`mono min-w-6 rounded-[2px] px-1 text-center text-[12.5px] leading-6 ${quoteCount > 0 ? "bg-white text-ink" : "bg-white/15"}`}>
              {quoteCount}
              <span className="sr-only"> {quoteCount === 1 ? "item" : "items"} in the quote list</span>
            </span>
          </button>
        </div>
      </nav>

      <SearchSheet open={panel === "search"} onClose={() => setPanel(null)} />
      <Switchboard open={panel === "desks"} onClose={() => setPanel(null)} navItems={navItems} />
      <SiteSheets />
    </div>
    </DockSearchContext.Provider>
  );
}

/** The counter from any page: full screen on phones, a panel over the dock on desktop. */
function SearchSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { site, catalogMeta } = useDistributor();
  const headingId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  useModalFocus(open, panelRef, onClose);
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      className="sheet-backdrop fixed inset-0 z-50 flex items-stretch justify-center bg-[rgba(12,10,32,0.6)] lg:items-end lg:pb-24"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="sheet-panel grain relative flex h-[100dvh] w-full flex-col bg-paper lg:h-auto lg:max-h-[min(78dvh,760px)] lg:max-w-[820px] lg:rounded-[6px] lg:shadow-2xl"
      >
        <div className="overflow-y-auto px-[var(--gutter)] pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 lg:px-7 lg:pt-6">
          <p className="eyebrow pr-14 text-accent-ink">The counter</p>
          <h2 id={headingId} className="display mt-2 pr-14 text-[2.4rem] text-ink">
            Search {formatCount(catalogMeta.total)} lines
          </h2>
          <div className="mt-4">
            <CounterSearch id="dock-search" limit={30} autoFocus tone="sheet" onNavigate={onClose} />
          </div>
          <p className="mt-5 text-[13.5px] text-ink-2">
            Lists show what {site.shortName} may carry. For prices and stock, ask the desk.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close search"
          className="pressable absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-ink-2 hover:bg-paper-2 hover:text-ink"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** Every desk, the main line, hours and the page list, one tap from the dock. */
function Switchboard({
  open,
  onClose,
  navItems,
}: {
  open: boolean;
  onClose: () => void;
  navItems: ReturnType<typeof useNavItems>;
}) {
  const { site, basePath, desks, hours } = useDistributor();
  const hoursGroups = hoursGroupsFor(site, hours);
  const headingId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  useModalFocus(open, panelRef, onClose);
  if (!open) return null;
  const mainDigits = site.primaryPhone.replace(/\D/g, "");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      className="sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-[rgba(12,10,32,0.6)] lg:pb-24"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="sheet-panel grain relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[10px] bg-paper lg:max-h-[calc(100dvh-8rem)] lg:max-w-[820px] lg:rounded-[6px] lg:shadow-2xl"
      >
        <div className="overflow-y-auto px-[var(--gutter)] pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 lg:px-7 lg:pt-6">
          <p className="eyebrow pr-14 text-accent-ink">Who handles what</p>
          <h2 id={headingId} className="display mt-2 pr-14 text-[2.4rem] text-ink">
            The desks
          </h2>

          <a href={site.primaryPhoneHref} className="btn btn-accent mt-4 w-full justify-between sm:w-auto">
            <span className="flex items-center gap-2">
              <Phone className="h-4 w-4" aria-hidden="true" /> Main line
            </span>
            <span className="mono">{site.primaryPhone}</span>
          </a>

          <ul className="mt-5 border-t-[1.5px] border-ink">
            {desks.map((desk) => {
              const ownPhone = desk.phone && desk.phone.replace(/\D/g, "") !== mainDigits;
              const waHref = toWhatsAppHref(desk.whatsapp);
              const fax = desk.fax?.trim();
              return (
                <li key={desk.id} className="grid grid-cols-1 gap-x-6 gap-y-2 border-b border-line py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                  <div className="min-w-0">
                    <h3 className="display text-[1.55rem] text-ink">{desk.name}</h3>
                    <p className="mt-0.5 text-[14.5px] text-ink-2">{desk.handles}</p>
                    {desk.location ? <p className="eyebrow mt-1 text-[10.5px] text-ink-2">{desk.location}</p> : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ownPhone ? (
                      <a href={toTelHref(desk.phone)} className="btn btn-sm btn-ink">
                        <Phone className="h-4 w-4" aria-hidden="true" />
                        <span className="mono">{desk.phone}</span>
                      </a>
                    ) : null}
                    {desk.email ? (
                      <a href={`mailto:${desk.email}`} className="btn btn-sm btn-outline h-auto max-w-full whitespace-normal text-left">
                        <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="mono text-[13px] [overflow-wrap:anywhere]">{desk.email}</span>
                      </a>
                    ) : null}
                    {waHref ? (
                      <a href={waHref} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline">
                        <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="mono text-[13px]">WhatsApp {desk.whatsapp}</span>
                      </a>
                    ) : null}
                    {fax ? (
                      <p className="mono inline-flex min-h-[44px] items-center gap-2 px-1 text-[13px] text-ink-2">
                        <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
                        Fax {fax}
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-6 grid grid-cols-1 gap-8 sm:grid-cols-2">
            <div>
              <h3 className="eyebrow text-ink-2">Hours · {site.timezoneLabel}</h3>
              {hoursGroups.length > 1 ? (
                hoursGroups.map((group) => (
                  <div key={group.id} className="mt-3">
                    <h4 className="font-mono text-[12px] uppercase tracking-[0.12em] text-ink">{group.label}</h4>
                    <div className="mt-1.5">
                      <HoursTable hours={group.rows} />
                    </div>
                  </div>
                ))
              ) : (
                <div className="mt-2">
                  <HoursTable hours={hours} />
                </div>
              )}
            </div>
            <nav aria-label="Pages">
              <h3 className="eyebrow text-ink-2">Pages</h3>
              <ul className="mt-2 border-t border-line-strong">
                {[{ to: basePath, label: "Home" }, ...navItems].map((item) => (
                  <li key={item.to} className="border-b border-line">
                    <Link to={item.to} onClick={onClose} className="flex min-h-[48px] items-center justify-between text-[16px] font-semibold text-ink">
                      {item.label}
                      <ArrowRight className="h-4 w-4 text-ink-2" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close desks"
          className="pressable absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-ink-2 hover:bg-paper-2 hover:text-ink"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
