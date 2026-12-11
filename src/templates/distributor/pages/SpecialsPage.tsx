import { ArrowRight, Calendar, PackageSearch, PhoneCall, Plus, Sparkles } from "lucide-react";
import { Link } from "react-router";
import { useDistributor } from "../context";
import type { CatalogItem } from "../types";
import { formatDisplayDate, formatPackSummary, pluralize } from "../utils";

export function SpecialsPage() {
  const { site, basePath, specials, openPriceRequest, addToQuote } = useDistributor();

  function toCatalogItem(item: (typeof specials)[number]["items"][number]): CatalogItem {
    return {
      id: item.id,
      itemNumber: item.itemNumber,
      description: item.description,
      brand: item.brand,
      packSize: item.packSize,
      uom: item.uom,
      category: item.category,
      subcategory: "",
    };
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="max-w-2xl">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--dist-accent)]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Monthly Specials</span>
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--dist-navy)] sm:text-3xl">
          {site.shortName} Monthly Specials
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--dist-muted)] sm:text-base">
          Current featured items and case promotions posted by the sales team.
        </p>
      </div>

      {specials.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[var(--dist-border)] bg-white px-6 py-12 text-center shadow-xs sm:px-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--dist-tint)] text-[var(--dist-primary)]">
            <Sparkles className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-[var(--dist-navy)]">
            This month’s specials appear here
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--dist-muted)]">
            No monthly specials are currently posted. When staff publish current deals, featured
            catalog items and valid-until dates appear right on this page without needing a PDF
            download.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Link
              to={`${basePath}/catalog`}
              className="pressable inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--dist-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--dist-primary-hover)]"
            >
              <PackageSearch className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Browse full catalog</span>
            </Link>
            <Link
              to={`${basePath}/contact`}
              className="pressable inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-5 py-2.5 text-sm font-semibold text-[var(--dist-navy)] hover:bg-[var(--dist-tint)]"
            >
              <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Ask Sales for current deals</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {specials.map((special) => (
            <article
              key={special.id}
              className="overflow-hidden rounded-2xl border border-[var(--dist-border)] bg-white shadow-xs"
            >
              <div className="border-b border-[var(--dist-border)] bg-[var(--dist-tint)]/60 px-5 py-4 sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-[var(--dist-navy)] sm:text-xl">
                    {special.title}
                  </h2>
                  {special.validUntil && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[var(--dist-navy)] ring-1 ring-[var(--dist-border)]">
                      <Calendar className="h-3.5 w-3.5 text-[var(--dist-accent)]" aria-hidden="true" />
                      <span>Valid until {formatDisplayDate(special.validUntil)}</span>
                    </span>
                  )}
                </div>
                {special.summary.trim() && (
                  <p className="mt-1.5 text-sm text-[var(--dist-muted)]">{special.summary}</p>
                )}
              </div>

              {special.items.length > 0 ? (
                <div className="p-4 sm:p-6">
                  <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--dist-muted)] tabular-nums">
                    {pluralize(special.items.length, "featured item")}
                  </p>
                  <ul className="divide-y divide-[var(--dist-border)] rounded-xl border border-[var(--dist-border)]">
                    {special.items.map((item) => {
                      const catalogItem = toCatalogItem(item);
                      return (
                        <li
                          key={item.id}
                          className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono-tabular rounded-md bg-[var(--dist-page)] px-2 py-0.5 text-xs font-semibold text-[var(--dist-navy)] ring-1 ring-[var(--dist-border)]">
                                #{item.itemNumber}
                              </span>
                              <span className="rounded-md bg-[var(--dist-tint)] px-2 py-0.5 text-xs font-medium text-[var(--dist-navy)]">
                                {item.category}
                              </span>
                              {item.brand ? (
                                <span className="text-xs font-semibold text-[var(--dist-muted)]">
                                  {item.brand}
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 break-words text-sm font-bold text-[var(--dist-ink)]">
                              {item.description}
                            </p>
                            <p className="mt-0.5 font-mono-tabular text-xs text-[var(--dist-muted)]">
                              Pack: {formatPackSummary(item.packSize, item.uom)}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openPriceRequest(catalogItem)}
                              className="pressable inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[var(--dist-primary)] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[var(--dist-primary-hover)] sm:flex-none"
                            >
                              Ask for a price
                            </button>
                            <button
                              type="button"
                              onClick={() => addToQuote(catalogItem, 1)}
                              aria-label={`Add ${item.description} to quote list`}
                              className="pressable inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3 py-2 text-sm font-semibold text-[var(--dist-navy)] hover:bg-[var(--dist-tint)]"
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                              <span>List</span>
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
                  <p className="text-sm text-[var(--dist-muted)]">
                    Contact Purchases &amp; Retail Sales for eligible items and case pricing.
                  </p>
                  <Link
                    to={`${basePath}/contact`}
                    className="inline-flex min-h-[40px] items-center gap-1 text-sm font-semibold text-[var(--dist-primary)] hover:underline"
                  >
                    <span>Contact Sales</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
