import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, Menu, Phone, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router";
import { useDistributor } from "../context";
import { pluralize } from "../utils";
import { BrandWordmark } from "../components/BrandWordmark";
import { ConceptRibbon } from "../components/ConceptRibbon";
import { AnnouncementBar, SiteFooter, SiteSheets, SkipLink } from "./shared";
import { useNavItems } from "./useNavItems";

/** `top-bar-stack`: a sticky top bar over the page, with a menu panel on phones and a quote bar at the bottom. */
export function TopBarFrame({
  children,
  isAdminRoute = false,
}: {
  children: ReactNode;
  isAdminRoute?: boolean;
}) {
  const { site, basePath, quoteItems, setQuoteSheetOpen, toastMessage } = useDistributor();
  const darkHeader = site.chrome?.header === "dark";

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

  const navItems = useNavItems();

  const totalQuoteQty = quoteItems.reduce((sum, entry) => sum + entry.quantity, 0);
  const showQuoteBar = quoteItems.length > 0 && !isAdminRoute;

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <SkipLink />

      <ConceptRibbon businessName={site.businessName} />

      <AnnouncementBar isAdminRoute={isAdminRoute} />

      <header
        className={
          darkHeader
            ? "on-dark sticky top-0 z-30 border-b border-white/10 bg-brand-deep text-white"
            : "sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-sm"
        }
      >
        <div className="wrap flex h-[var(--hdr)] items-center justify-between gap-4">
          <Link to={basePath} className="flex min-h-[44px] min-w-0 shrink items-center py-1" aria-label={`${site.businessName} home`}>
            <BrandWordmark site={site} onDark={darkHeader} />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  darkHeader
                    ? `nav-stripe relative inline-flex min-h-[44px] items-center gap-1.5 px-3 font-display text-[15px] font-bold italic whitespace-nowrap transition-colors ${
                        isActive ? "text-white" : "text-white/75 hover:text-white"
                      }`
                    : `relative inline-flex min-h-[44px] items-center gap-1.5 px-3 text-[15px] font-semibold whitespace-nowrap transition-colors after:absolute after:inset-x-3 after:bottom-1.5 after:h-[2px] after:bg-accent after:transition-transform after:duration-200 ${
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
            <a href={site.primaryPhoneHref} className={`btn btn-sm hidden xl:inline-flex ${darkHeader ? "btn-outline-light" : "btn-outline"}`}>
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span className="mono text-[13.5px]">{site.primaryPhone}</span>
            </a>
            <button
              type="button"
              onClick={() => setQuoteSheetOpen(true)}
              className={`btn btn-sm min-w-[44px] px-3 ${
                darkHeader ? (quoteItems.length > 0 ? "btn-light" : "btn-outline-light") : quoteItems.length > 0 ? "btn-ink" : "btn-outline"
              }`}
            >
              <span>
                Quote<span className="hidden sm:inline"> list</span>
              </span>
              <span
                className={`mono min-w-5 rounded-[2px] px-1 text-center text-[12px] leading-5 ${
                  darkHeader
                    ? quoteItems.length > 0
                      ? "bg-ink text-white"
                      : "bg-white/15 text-white"
                    : quoteItems.length > 0
                      ? "bg-white text-ink"
                      : "bg-ink/10 text-ink"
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
              className={`btn btn-sm h-11 w-11 min-w-11 px-0 lg:hidden ${darkHeader ? "btn-outline-light" : "btn-outline"}`}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <nav
            id="mobile-menu"
            aria-label="Menu"
            className={`max-h-[calc(100dvh-var(--hdr))] overflow-y-auto border-t pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:hidden ${
              darkHeader ? "border-white/10 bg-brand-deep" : "border-line bg-paper"
            }`}
          >
            <ul className="wrap">
              {[{ to: basePath, label: "Home", end: true }, ...navItems].map((item) => (
                <li key={item.to} className={`border-b ${darkHeader ? "border-white/15" : "border-line"}`}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      darkHeader
                        ? `display flex min-h-[56px] items-center justify-between text-[1.7rem] ${isActive ? "text-signal" : "text-white"}`
                        : `display flex min-h-[56px] items-center justify-between text-[1.7rem] ${isActive ? "text-accent-ink" : "text-ink"}`
                    }
                  >
                    <span>{item.label}</span>
                    {"badge" in item && item.badge !== undefined ? (
                      <span className="mono rounded-[2px] bg-accent-ink px-1.5 text-[12px] leading-5 text-white">{item.badge}</span>
                    ) : (
                      <ArrowRight className={`h-5 w-5 ${darkHeader ? "text-white/60" : "text-ink-2"}`} aria-hidden="true" />
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="wrap mt-5">
              <a href={site.primaryPhoneHref} className={`btn w-full ${darkHeader ? "btn-accent" : "btn-brand"}`}>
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

      <SiteFooter
        navItems={navItems}
        className={`on-dark text-white ${darkHeader ? "bg-[color-mix(in_srgb,var(--d-brand-deep)_62%,#000)]" : "bg-ink"} ${showQuoteBar ? "pb-28 sm:pb-12" : "pb-12"} pt-14`}
      />

      <SiteSheets />
    </div>
  );
}
