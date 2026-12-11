import { useEffect, useState, type ReactNode } from "react";
import { Menu, Phone, ShoppingBag, Sparkles, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router";
import { useDistributor } from "../context";
import { pluralize } from "../utils";
import { BrandWordmark } from "./BrandWordmark";
import { BreakUiToggle } from "./BreakUiToggle";
import { ConceptRibbon } from "./ConceptRibbon";
import { PriceRequestSheet } from "./PriceRequestSheet";
import { QuoteListSheet } from "./QuoteListSheet";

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
    setQuoteSheetOpen,
    toastMessage,
    hours,
  } = useDistributor();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  const navItems = [
    { to: basePath, label: "Home", end: true },
    { to: `${basePath}/catalog`, label: "Catalog", end: false },
    { to: `${basePath}/contact`, label: "Who to contact", end: false },
    {
      to: `${basePath}/specials`,
      label: "Specials",
      end: false,
      badge: specials.length > 0 ? specials.length : undefined,
    },
    { to: `${basePath}/locations`, label: "Locations", end: false },
    { to: `${basePath}/account`, label: "Open account", end: false },
  ];

  const totalQuoteQty = quoteItems.reduce((sum, entry) => sum + entry.quantity, 0);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--dist-page)] text-[var(--dist-ink)]">
      {/* Skip link for keyboard accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[var(--dist-navy)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      {/* Required concept ribbon on every page */}
      <ConceptRibbon businessName={site.businessName} />

      {/* Optional live announcement from Admin Preview */}
      {announcement.trim() && !isAdminRoute ? (
        <div
          role="status"
          className="border-b border-[var(--dist-primary)]/20 bg-[var(--dist-tint)] px-4 py-2 text-center text-xs font-medium text-[var(--dist-navy)] sm:text-sm"
        >
          <span className="inline-flex items-center justify-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--dist-primary)]" aria-hidden="true" />
            <span>{announcement.trim()}</span>
          </span>
        </div>
      ) : null}

      {/* Sticky main header */}
      <header className="sticky top-0 z-30 border-b border-[var(--dist-border)] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to={basePath}
            className="min-w-0 shrink-0 rounded-lg py-1 focus-visible:outline-offset-4"
            aria-label={`${site.businessName} Home`}
          >
            <BrandWordmark site={site} />
          </Link>

          {/* Desktop nav */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `pressable inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap ${
                    isActive
                      ? "bg-[var(--dist-tint)] text-[var(--dist-navy)]"
                      : "text-[var(--dist-muted)] hover:bg-[var(--dist-page)] hover:text-[var(--dist-navy)]"
                  }`
                }
              >
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--dist-accent)] px-1.5 text-[11px] font-bold text-white tabular-nums">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-1.5">
            <a
              href={site.primaryPhoneHref}
              className="pressable hidden min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3 py-2 text-xs font-semibold tabular-nums text-[var(--dist-navy)] hover:bg-[var(--dist-tint)] xl:inline-flex"
            >
              <Phone className="h-3.5 w-3.5 text-[var(--dist-primary)]" aria-hidden="true" />
              <span>{site.primaryPhone}</span>
            </a>

            <button
              type="button"
              onClick={() => setQuoteSheetOpen(true)}
              aria-label={`Open quote list (${pluralize(quoteItems.length, "item")})`}
              className={`pressable relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-semibold ${
                quoteItems.length > 0
                  ? "border-[var(--dist-primary)] bg-[var(--dist-primary)] text-white hover:bg-[var(--dist-primary-hover)]"
                  : "border-[var(--dist-border)] bg-white text-[var(--dist-navy)] hover:bg-[var(--dist-tint)]"
              }`}
            >
              <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Quote</span>
              {quoteItems.length > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-bold text-[var(--dist-primary)] tabular-nums">
                  {quoteItems.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className="pressable inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--dist-border)] bg-white text-[var(--dist-navy)] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-[var(--dist-border)] bg-white px-4 py-3 shadow-lg lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `pressable flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      isActive
                        ? "bg-[var(--dist-tint)] text-[var(--dist-navy)]"
                        : "text-[var(--dist-ink)] hover:bg-[var(--dist-page)]"
                    }`
                  }
                >
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--dist-accent)] px-1.5 text-[11px] font-bold text-white tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              ))}
              <a
                href={site.primaryPhoneHref}
                className="pressable mt-2 flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--dist-navy)] px-4 py-2.5 text-sm font-semibold tabular-nums text-white"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>Call {site.primaryPhone}</span>
              </a>
            </div>
          </nav>
        )}
      </header>

      {/* Main page content */}
      <main id="main-content" className="flex-1">
        {children}
      </main>

      {/* Floating mobile quote bar when items are in quote list */}
      {quoteItems.length > 0 && !isAdminRoute && (
        <div
          className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--dist-border)] bg-white/95 px-4 pt-2.5 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur sm:hidden"
          style={{ paddingBottom: "calc(0.625rem + env(safe-area-inset-bottom, 0px))" }}
        >
          <button
            type="button"
            onClick={() => setQuoteSheetOpen(true)}
            className="pressable flex min-h-[46px] w-full items-center justify-between rounded-xl bg-[var(--dist-navy)] px-4 py-2.5 text-sm font-semibold text-white"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="tabular-nums">
                Quote list · {pluralize(quoteItems.length, "item")} ({totalQuoteQty} total)
              </span>
            </span>
            <span className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold">Review</span>
          </button>
        </div>
      )}

      {/* Non-layout-shifting toast notification (UI-07) */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex justify-center sm:bottom-6"
        >
          <div className="rounded-full bg-[var(--dist-navy)] px-4 py-2.5 text-xs font-semibold text-white shadow-xl sm:text-sm">
            {toastMessage}
          </div>
        </div>
      )}

      {/* Footer (note: Admin preview is deliberately unlinked) */}
      <footer
        className={`border-t border-[var(--dist-border)] bg-white ${
          quoteItems.length > 0 && !isAdminRoute ? "pb-24 sm:pb-10" : "pb-10"
        } pt-10`}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="md:col-span-5">
              <BrandWordmark site={site} />
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--dist-muted)]">
                {site.facts.deliveryNote}. {site.facts.walkInNote}.
              </p>
              <p className="mt-3 text-sm font-medium text-[var(--dist-ink)]">
                {site.primaryAddress}
              </p>
              <p className="mt-1 text-sm tabular-nums text-[var(--dist-muted)]">
                <a href={site.primaryPhoneHref} className="hover:text-[var(--dist-primary)] hover:underline">
                  {site.primaryPhone}
                </a>{" "}
                ·{" "}
                <a
                  href={`mailto:${site.primaryEmail}`}
                  className="[overflow-wrap:anywhere] hover:text-[var(--dist-primary)] hover:underline"
                >
                  {site.primaryEmail}
                </a>
              </p>
            </div>

            <div className="md:col-span-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--dist-navy)]">
                Quick links
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-[var(--dist-muted)]">
                {navItems.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="hover:text-[var(--dist-primary)] hover:underline">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--dist-navy)]">
                Operating hours ({site.timezoneLabel})
              </h2>
              <dl className="mt-3 space-y-1.5 text-sm">
                {hours.map((row) => (
                  <div key={row.days} className="flex justify-between gap-4">
                    <dt className="text-[var(--dist-muted)]">{row.days}</dt>
                    <dd className="font-medium tabular-nums text-[var(--dist-ink)]">{row.hours}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-2 border-t border-[var(--dist-border)] pt-6 text-xs text-[var(--dist-muted)] sm:flex-row sm:items-center sm:justify-between">
            <p>
              Concept by Shimizu Technology, not the official {site.businessName} site. Built solely from
              publicly published information.
            </p>
            <p>All forms are demo only. Nothing is sent.</p>
          </div>
        </div>
      </footer>

      {/* Shared interactive sheets */}
      <PriceRequestSheet />
      <QuoteListSheet />
      <BreakUiToggle />
    </div>
  );
}
