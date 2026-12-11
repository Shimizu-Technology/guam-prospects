import { ArrowRight, Building2, Check, Clock, MapPin, PackageSearch, PhoneCall, Sparkles, Truck, Users } from "lucide-react";
import { Link } from "react-router";
import { DeskCard } from "../components/DeskCard";
import { HeroQuickFinder } from "../components/HeroQuickFinder";
import { useDistributor } from "../context";
import { formatCount, formatDisplayDate, pluralize } from "../utils";

export function HomePage() {
  const { site, basePath, catalogItems, catalogStatus, desks, specials, hours } = useDistributor();

  const itemCountLabel =
    catalogStatus === "ready" && catalogItems.length > 0
      ? `${formatCount(catalogItems.length)} listed items`
      : site.facts.catalogSummary;

  return (
    <div>
      {/* Hero section */}
      <section className="hero-ledger-bg border-b border-white/10 text-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left: Identity + 3 doors */}
            <div className="min-w-0 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white/95">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--dist-accent)]" aria-hidden="true" />
                <span>
                  Founded {site.foundedYear} · {site.regionServed}
                </span>
              </div>

              <h1 className="mt-4 text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-[2.75rem]">
                {site.heroHeadline}
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
                {site.heroSubheadline}
              </p>

              {/* The 3 doors restaurants and hotels need */}
              <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <Link
                  to={`${basePath}/catalog`}
                  className="pressable flex min-h-[52px] items-center justify-between gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[var(--dist-navy)] shadow-sm hover:bg-[var(--dist-tint)]"
                >
                  <span className="inline-flex items-center gap-2">
                    <PackageSearch className="h-4 w-4 shrink-0 text-[var(--dist-primary)]" aria-hidden="true" />
                    <span>Browse catalog</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--dist-primary)]" aria-hidden="true" />
                </Link>

                <Link
                  to={`${basePath}/contact`}
                  className="pressable flex min-h-[52px] items-center justify-between gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-semibold text-white hover:bg-white/20"
                >
                  <span className="inline-flex items-center gap-2">
                    <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Who to contact</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                </Link>

                <Link
                  to={`${basePath}/account`}
                  className="pressable flex min-h-[52px] items-center justify-between gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-semibold text-white hover:bg-white/20"
                >
                  <span className="inline-flex items-center gap-2">
                    <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Open an account</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                </Link>
              </div>

              {/* Published facts strip */}
              <dl className="mt-7 grid grid-cols-2 gap-3 border-t border-white/15 pt-6 sm:grid-cols-4">
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-white/65">
                    Catalog
                  </dt>
                  <dd className="mt-0.5 text-sm font-bold tabular-nums text-white">{itemCountLabel}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-white/65">
                    Team
                  </dt>
                  <dd className="mt-0.5 text-sm font-bold text-white">140+ staff</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-white/65">
                    Locations
                  </dt>
                  <dd className="mt-0.5 text-sm font-bold text-white">Guam &amp; Saipan</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-white/65">
                    Delivery
                  </dt>
                  <dd className="mt-0.5 text-sm font-bold text-white">Free on Guam</dd>
                </div>
              </dl>
            </div>

            {/* Right: Signature moment — live interactive catalog lookup */}
            <div className="min-w-0 lg:col-span-5">
              <HeroQuickFinder />
            </div>
          </div>
        </div>
      </section>

      {/* Monthly Specials highlight (reflects live Admin preview posts immediately) */}
      <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
        <div
          className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:p-6 ${
            specials.length > 0
              ? "border-[var(--dist-accent)]/30 bg-white shadow-sm"
              : "border-[var(--dist-border)] bg-white"
          }`}
        >
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--dist-accent)]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Monthly Specials</span>
            </div>
            {specials.length > 0 ? (
              <>
                <h2 className="mt-1 text-lg font-bold text-[var(--dist-navy)] sm:text-xl">
                  {specials[0]?.title}
                </h2>
                <p className="mt-1 text-sm text-[var(--dist-muted)]">
                  {pluralize(specials.length, "active special")} posted
                  {specials[0]?.validUntil
                    ? ` · Valid through ${formatDisplayDate(specials[0].validUntil)}`
                    : ""}
                  {specials[0]?.items.length
                    ? ` · ${pluralize(specials[0].items.length, "featured item")}`
                    : ""}
                </p>
              </>
            ) : (
              <>
                <h2 className="mt-1 text-lg font-bold text-[var(--dist-navy)] sm:text-xl">
                  This month’s specials appear here
                </h2>
                <p className="mt-1 text-sm text-[var(--dist-muted)]">
                  No specials are posted for this cycle yet. Check the full catalog or ask Sales for
                  current case pricing.
                </p>
              </>
            )}
          </div>
          <Link
            to={`${basePath}/specials`}
            className="pressable inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--dist-navy)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--dist-primary)]"
          >
            <span>{specials.length > 0 ? "View specials" : "Open specials page"}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* What they deliver */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--dist-primary)]">
            What we deliver
          </p>
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[var(--dist-navy)] sm:text-3xl">
            Built for Guam and Saipan kitchens, hotels, and markets.
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--dist-muted)] sm:text-base">
            {site.facts.sourcingNote}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {site.services.map((service, index) => {
            const Icon = index === 0 ? Truck : index === 1 ? PackageSearch : Users;
            return (
              <div
                key={service.id}
                className="rounded-2xl border border-[var(--dist-border)] bg-white p-5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--dist-tint)] text-[var(--dist-primary)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[var(--dist-navy)]">
                  {service.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--dist-muted)]">
                  {service.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Featured brands jump-links */}
        {site.featuredBrands.length > 0 && (
          <div className="mt-8 rounded-2xl border border-[var(--dist-border)] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--dist-navy)]">
                  Brands carried in the catalog
                </h3>
                <p className="mt-0.5 text-xs text-[var(--dist-muted)]">
                  Tap any brand to filter its items and pack sizes.
                </p>
              </div>
              <Link
                to={`${basePath}/catalog`}
                className="inline-flex min-h-[40px] items-center gap-1 text-xs font-bold text-[var(--dist-primary)] hover:underline sm:text-sm"
              >
                <span>All 500+ brands</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {site.featuredBrands.map((brand) => (
                <Link
                  key={brand}
                  to={`${basePath}/catalog?brand=${encodeURIComponent(brand)}`}
                  className="pressable inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3 py-2 text-center text-xs font-bold tracking-wide text-[var(--dist-navy)] hover:border-[var(--dist-primary)] hover:bg-[var(--dist-tint)]"
                >
                  <span className="truncate">{brand}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Who to contact preview */}
      <section className="border-y border-[var(--dist-border)] bg-white py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--dist-primary)]">
                Who to contact for what
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[var(--dist-navy)] sm:text-3xl">
                Skip the phone tree. Reach the right desk directly.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--dist-muted)] sm:text-base">
                Produce, sales quotes, accounting, and general inquiries each have a direct inbox so
                you do not have to repeat your account details.
              </p>
            </div>
            <Link
              to={`${basePath}/contact`}
              className="pressable inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-4 py-2.5 text-sm font-semibold text-[var(--dist-navy)] hover:bg-[var(--dist-tint)]"
            >
              <span>Full contact directory</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {desks.map((desk) => (
              <DeskCard key={desk.id} desk={desk} compact />
            ))}
          </div>
        </div>
      </section>

      {/* Locations & Hours summary */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--dist-primary)]">
              Locations &amp; hours
            </p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[var(--dist-navy)] sm:text-3xl">
              Serving the Marianas from three sites.
            </h2>
          </div>
          <Link
            to={`${basePath}/locations`}
            className="pressable inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--dist-border)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--dist-navy)] hover:bg-[var(--dist-tint)]"
          >
            <span>Maps &amp; details</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {site.locations.map((loc) => (
            <div
              key={loc.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--dist-border)] bg-white p-5"
            >
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--dist-tint)] px-2.5 py-0.5 text-xs font-semibold text-[var(--dist-navy)]">
                  <MapPin className="h-3 w-3 text-[var(--dist-primary)]" aria-hidden="true" />
                  {loc.island}
                </span>
                <h3 className="mt-3 text-base font-bold text-[var(--dist-navy)]">{loc.name}</h3>
                <p className="mt-0.5 text-xs font-semibold text-[var(--dist-primary)]">{loc.role}</p>
                <p className="mt-2 text-sm text-[var(--dist-muted)]">{loc.address}</p>
              </div>
              <p className="mt-3 border-t border-[var(--dist-border)] pt-3 text-xs leading-relaxed text-[var(--dist-muted)]">
                {loc.notes}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-[var(--dist-border)] bg-white p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--dist-primary)]" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold text-[var(--dist-navy)]">
                Hours ({site.timezoneLabel})
              </h3>
              <p className="mt-0.5 text-sm text-[var(--dist-muted)] tabular-nums">
                {hours.map((h) => `${h.days}: ${h.hours}`).join(" · ")}
              </p>
            </div>
          </div>
          <Link
            to={`${basePath}/account`}
            className="pressable inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--dist-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--dist-primary-hover)]"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>Open a wholesale account</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
