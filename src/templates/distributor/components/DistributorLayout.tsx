import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { ArrowRight, Menu, Phone, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router";
import { useDistributor } from "../context";
import { pluralize } from "../utils";
import { BrandWordmark } from "./BrandWordmark";
import { BreakUiToggle } from "./BreakUiToggle";
import { ConceptRibbon } from "./ConceptRibbon";
import { HoursTable } from "./HoursTable";
import { whenIdle } from "../utils";

const loadPriceSheet = () => import("./PriceRequestSheet").then((m) => ({ default: m.PriceRequestSheet }));
const loadQuoteSheet = () => import("./QuoteListSheet").then((m) => ({ default: m.QuoteListSheet }));
const PriceRequestSheet = lazy(loadPriceSheet);
const QuoteListSheet = lazy(loadQuoteSheet);

export function DistributorLayout({
  children,
  isAdminRoute = false,
}: {
  children: ReactNode;
  isAdminRoute?: boolean;
}) {
  const {
    site,
    basePath,
    announcement,
    specials,
    quoteItems,
    quoteSheetOpen,
    setQuoteSheetOpen,
    activePriceItem,
    toastMessage,
    hours,
  } = useDistributor();

  // The sheets mount on first use (or once idle) and stay mounted, so drafts survive closing.
  const [sheetsMounted, setSheetsMounted] = useState(false);
  useEffect(() => {
    if (activePriceItem || quoteSheetOpen) setSheetsMounted(true);
  }, [activePriceItem, quoteSheetOpen]);
  useEffect(
    () =>
      whenIdle(() => {
        void loadPriceSheet();
        void loadQuoteSheet();
      }),
    [],
  );

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileMenuOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const navItems = [
    { to: `${basePath}/catalog`, label: "Catalog", end: false },
    { to: `${basePath}/contact`, label: "Who to contact", end: false },
    {
      to: `${basePath}/specials`,
      label: "Specials",
      end: false,
      badge: specials.length > 0 ? specials.length : undefined,
    },
    { to: `${basePath}/locations`, label: "Locations", end: false },
    { to: `${basePath}/account`, label: "Open an account", end: false },
  ];

  const totalQuoteQty = quoteItems.reduce((sum, entry) => sum + entry.quantity, 0);
  const showQuoteBar = quoteItems.length > 0 && !isAdminRoute;

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-[3px] focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <ConceptRibbon businessName={site.businessName} />

      {announcement.trim() && !isAdminRoute ? (
        <div role="status" className="bg-accent-ink px-4 py-2 text-center text-[13.5px] font-medium text-white">
          {announcement.trim()}
        </div>
      ) : null}

      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-sm">
        <div className="wrap flex h-[var(--hdr)] items-center justify-between gap-4">
          <Link to={basePath} className="flex min-h-[44px] min-w-0 shrink items-center py-1" aria-label={`${site.businessName} home`}>
            <BrandWordmark site={site} />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative inline-flex min-h-[44px] items-center gap-1.5 px-3 text-[15px] font-semibold whitespace-nowrap transition-colors after:absolute after:inset-x-3 after:bottom-1.5 after:h-[2px] after:bg-accent after:transition-transform after:duration-200 ${
                    isActive ? "text-ink after:scale-x-100" : "text-ink-2 after:scale-x-0 hover:text-ink"
                  }`
                }
              >
                {item.label}
                {item.badge !== undefined ? (
                  <span className="mono rounded-[2px] bg-accent-ink px-1.5 text-[11px] leading-[18px] text-white">{item.badge}</span>
                ) : null}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <a href={site.primaryPhoneHref} className="btn btn-sm btn-outline hidden xl:inline-flex">
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span className="mono text-[13.5px]">{site.primaryPhone}</span>
            </a>
            <button
              type="button"
              onClick={() => setQuoteSheetOpen(true)}
              className={`btn btn-sm min-w-[44px] px-3 ${quoteItems.length > 0 ? "btn-ink" : "btn-outline"}`}
            >
              <span>
                Quote<span className="hidden sm:inline"> list</span>
              </span>
              <span
                className={`mono min-w-5 rounded-[2px] px-1 text-center text-[12px] leading-5 ${
                  quoteItems.length > 0 ? "bg-white text-ink" : "bg-ink/10 text-ink"
                }`}
              >
                {quoteItems.length}
                <span className="sr-only"> {quoteItems.length === 1 ? "item" : "items"}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className="btn btn-sm btn-outline h-11 w-11 min-w-11 px-0 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <nav
            id="mobile-menu"
            aria-label="Menu"
            className="max-h-[calc(100dvh-var(--hdr))] overflow-y-auto border-t border-line bg-paper pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:hidden"
          >
            <ul className="wrap">
              {[{ to: basePath, label: "Home", end: true }, ...navItems].map((item) => (
                <li key={item.to} className="border-b border-line">
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `display flex min-h-[56px] items-center justify-between text-[1.7rem] ${isActive ? "text-accent-ink" : "text-ink"}`
                    }
                  >
                    <span>{item.label}</span>
                    {"badge" in item && item.badge !== undefined ? (
                      <span className="mono rounded-[2px] bg-accent-ink px-1.5 text-[12px] leading-5 text-white">{item.badge}</span>
                    ) : (
                      <ArrowRight className="h-5 w-5 text-ink-2" aria-hidden="true" />
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="wrap mt-5">
              <a href={site.primaryPhoneHref} className="btn btn-brand w-full">
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>
                  Call <span className="mono">{site.primaryPhone}</span>
                </span>
              </a>
            </div>
          </nav>
        ) : null}
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      {showQuoteBar ? (
        <div
          className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 pt-2.5 backdrop-blur-sm sm:hidden"
          style={{ paddingBottom: "calc(0.625rem + env(safe-area-inset-bottom, 0px))" }}
        >
          <button type="button" onClick={() => setQuoteSheetOpen(true)} className="btn btn-ink w-full justify-between">
            <span className="tabular-nums">
              Quote list · {pluralize(quoteItems.length, "item")} · {totalQuoteQty} cs
            </span>
            <span className="inline-flex items-center gap-1 text-[13px]">
              Review <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </button>
        </div>
      ) : null}

      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className={`pointer-events-none fixed inset-x-4 z-50 flex justify-center sm:bottom-6 ${showQuoteBar ? "bottom-24" : "bottom-6"}`}
        >
          <div className="mono rounded-[3px] bg-ink px-4 py-2.5 text-[13px] text-white shadow-xl">{toastMessage}</div>
        </div>
      ) : null}

      <footer className={`on-dark bg-ink text-white ${showQuoteBar ? "pb-28 sm:pb-12" : "pb-12"} pt-14`}>
        <div className="wrap">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <BrandWordmark site={site} onDark />
              <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-white/75">
                {site.facts.deliveryNote}. {site.facts.walkInNote}.
              </p>
              <address className="mt-5 not-italic">
                <p className="text-[15px] text-white">{site.primaryAddress}</p>
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                  <a href={site.primaryPhoneHref} className="mono inline-flex min-h-[44px] items-center text-[14.5px] text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">
                    {site.primaryPhone}
                  </a>
                  <a
                    href={`mailto:${site.primaryEmail}`}
                    className="mono inline-flex min-h-[44px] items-center text-[14.5px] text-white underline decoration-white/40 underline-offset-4 [overflow-wrap:anywhere] hover:decoration-white"
                  >
                    {site.primaryEmail}
                  </a>
                </p>
              </address>
            </div>

            <div className="md:col-span-3">
              <h2 className="eyebrow text-white/60">Pages</h2>
              <ul className="mt-3">
                {[{ to: basePath, label: "Home" }, ...navItems].map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="inline-flex min-h-[44px] items-center text-[15px] text-white/85 hover:text-white">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4">
              <h2 className="eyebrow text-white/60">Hours · {site.timezoneLabel}</h2>
              <div className="mt-3">
                <HoursTable hours={hours} onDark />
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-2 border-t border-white/15 pt-6 font-mono text-[12px] tracking-[0.02em] text-white/60 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Concept by{" "}
              <a
                href={`https://shimizu-technology.com/?utm_source=poc-${site.slug}&utm_medium=referral&utm_campaign=site-credit`}
                target="_blank"
                rel="noopener"
                className="-my-[14px] inline-block py-[14px] text-white/85 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white"
              >
                Shimizu Technology
              </a>
              , not the official {site.businessName} site. Built from their public website.
            </p>
            <p>Forms are demo only. Nothing is sent.</p>
          </div>
        </div>
      </footer>

      {sheetsMounted ? (
        <Suspense fallback={null}>
          <PriceRequestSheet />
          <QuoteListSheet />
        </Suspense>
      ) : null}
      <BreakUiToggle />
    </div>
  );
}
