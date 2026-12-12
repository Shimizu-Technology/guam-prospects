import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router";
import { useDistributor } from "../context";
import { hoursGroupsFor, whenIdle } from "../utils";
import { BrandWordmark } from "../components/BrandWordmark";
import type { NavItem } from "./useNavItems";
import { BreakUiToggle } from "../components/BreakUiToggle";
import { HoursTable } from "../components/HoursTable";

/**
 * Chrome every frame shares: the skip link, the staff announcement, the footer (with the
 * Shimizu credit) and the request sheets. A frame owns only its navigation
 * and how the page sits around `children`.
 */

const loadPriceSheet = () => import("../components/PriceRequestSheet").then((m) => ({ default: m.PriceRequestSheet }));
const loadQuoteSheet = () => import("../components/QuoteListSheet").then((m) => ({ default: m.QuoteListSheet }));
const loadSheetRequest = () => import("../components/SheetRequestSheet").then((m) => ({ default: m.SheetRequestSheet }));
const PriceRequestSheet = lazy(loadPriceSheet);
const QuoteListSheet = lazy(loadQuoteSheet);
const SheetRequestSheet = lazy(loadSheetRequest);

export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-[3px] focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
    >
      Skip to content
    </a>
  );
}

/** The staff announcement posted from the admin preview (hidden on the admin route itself). */
export function AnnouncementBar({ isAdminRoute }: { isAdminRoute: boolean }) {
  const { announcement } = useDistributor();
  return announcement.trim() && !isAdminRoute ? (
    <div role="status" className="bg-accent-ink px-4 py-2 text-center text-[13.5px] font-medium text-white">
      {announcement.trim()}
    </div>
  ) : null;
}

/** Footer with the address, page list, hours and the Shimizu credit. `className` sets ground and padding. */
export function SiteFooter({ navItems, className }: { navItems: NavItem[]; className: string }) {
  const { site, basePath, hours } = useDistributor();
  const islands = site.system?.islands ?? [];
  return (
    <footer className={className}>
      <div className="wrap">
        <div className="grid grid-cols-1 gap-10 mid:grid-cols-12">
          <div className="mid:col-span-5">
            <BrandWordmark site={site} onDark />
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-white/75">
              {site.system?.islandsSentence ?? `${site.facts.deliveryNote}. ${site.facts.walkInNote}.`}
            </p>
            {islands.length > 0 ? (
              <p className="mt-4 flex flex-wrap items-center gap-x-3 font-mono text-[14px] font-medium tracking-[0.16em] text-white">
                <span aria-hidden="true" className="speed-stripes h-3 w-7 text-signal" />
                {islands.map((i) => i.code).join(" · ")}
              </p>
            ) : null}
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

          <div className="mid:col-span-3">
            <h2 className="eyebrow text-white/60">Pages</h2>
            <ul className="mt-3">
              {[{ to: basePath, label: "Home" }, ...navItems].map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="inline-flex min-h-[44px] min-w-[44px] items-center text-[15px] text-white/85 hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="mid:col-span-4">
            <h2 className="eyebrow text-white/60">Hours · {site.timezoneLabel}</h2>
            {site.hoursGroups ? (
              hoursGroupsFor(site, hours).map((group) => (
                <div key={group.id} className="mt-4">
                  <h3 className="font-mono text-[12px] uppercase tracking-[0.12em] text-white/85">{group.label}</h3>
                  <div className="mt-1.5">
                    <HoursTable hours={group.rows} onDark />
                  </div>
                </div>
              ))
            ) : (
              <div className="mt-3">
                <HoursTable hours={hours} onDark />
              </div>
            )}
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
  );
}

/**
 * The price, quote-list and sheet-request dialogs, plus the break-ui toggle. The dialogs
 * mount on first use (or once idle) and stay mounted, so drafts survive closing.
 */
export function SiteSheets() {
  const { site, activePriceItem, quoteSheetOpen, activeSheet } = useDistributor();
  const hasSheets = (site.system?.sheets?.length ?? 0) > 0;
  const [sheetsMounted, setSheetsMounted] = useState(false);
  useEffect(() => {
    if (activePriceItem || quoteSheetOpen || activeSheet) setSheetsMounted(true);
  }, [activePriceItem, quoteSheetOpen, activeSheet]);
  useEffect(
    () =>
      whenIdle(() => {
        void loadPriceSheet();
        void loadQuoteSheet();
        if (hasSheets) void loadSheetRequest();
      }),
    [hasSheets],
  );

  return (
    <>
      {sheetsMounted ? (
        <Suspense fallback={null}>
          <PriceRequestSheet />
          <QuoteListSheet />
          {hasSheets ? <SheetRequestSheet /> : null}
        </Suspense>
      ) : null}
      <BreakUiToggle />
    </>
  );
}
