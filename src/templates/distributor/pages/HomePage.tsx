import { useState, type FormEvent } from "react";
import { ArrowRight, Phone, Search } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { BrandWall } from "../components/BrandWall";
import { zoneStyle } from "../zone";
import { CatalogLookup } from "../components/CatalogLookup";
import { DeliveryRoute } from "../components/DeliveryRoute";
import { DeskRow } from "../components/DeskRow";
import { HoursTable } from "../components/HoursTable";
import { Photo } from "../components/Photo";
import { useSiteImage } from "../useSiteImage";
import { useDistributor } from "../context";
import { formatCount, formatDisplayDate, pluralize } from "../utils";
import { DesksBand, LanesBand, LookupBand, PhotoHero, StoryBand, VisitBand } from "../components/HomeSections";
import { SheetBoard } from "../components/SheetBoard";
import { BrandStrip, CounterBand, DoorsBand, TeamBand } from "../components/DockSections";
import type { HomeSectionId } from "../types";

function HeroSearch() {
  const { basePath, catalogMeta } = useDistributor();
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = q.trim();
    navigate(trimmed ? `${basePath}/catalog?q=${encodeURIComponent(trimmed)}` : `${basePath}/catalog`);
  }

  return (
    <form role="search" onSubmit={onSubmit} className="flex w-full max-w-xl items-stretch gap-2">
      <label htmlFor="hero-search" className="sr-only">
        Search the catalog
      </label>
      <div className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-2" aria-hidden="true" />
        <input
          id="hero-search"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Search ${formatCount(catalogMeta.total)} items`}
          className="field h-14 border-white bg-white pl-11 text-[17px]"
        />
      </div>
      <button type="submit" className="btn btn-accent h-14 px-5">
        Search
      </button>
    </form>
  );
}

/** Sites that list `homeSections` get those sections, in order. */
function SectionedHome({ sections }: { sections: HomeSectionId[] }) {
  const { site } = useDistributor();
  return (
    <div>
      {sections.map((id) => {
        switch (id) {
          case "hero":
            return <PhotoHero key={id} />;
          case "signature":
            return site.signatureMoment?.type === "sheetBoard" ? <SheetBoard key={id} config={site.signatureMoment} /> : null;
          case "story":
            return <StoryBand key={id} />;
          case "lanes":
            return <LanesBand key={id} />;
          case "lookup":
            return <LookupBand key={id} />;
          case "desks":
            return <DesksBand key={id} />;
          case "visit":
            return <VisitBand key={id} />;
          case "counter":
            return <CounterBand key={id} />;
          case "doors":
            return <DoorsBand key={id} />;
          case "route":
            return site.deliveryRoute ? <DeliveryRoute key={id} config={site.deliveryRoute} /> : null;
          case "team":
            return <TeamBand key={id} />;
          case "brands":
            return <BrandStrip key={id} />;
          default:
            return null;
        }
      })}
    </div>
  );
}

export function HomePage() {
  const { site } = useDistributor();
  if (site.homeSections && site.homeSections.length > 0) return <SectionedHome sections={site.homeSections} />;
  return <ClassicHome />;
}

function ClassicHome() {
  const { site, basePath, catalogMeta, desks, specials, hours } = useDistributor();
  const badge = useSiteImage(site.imagery.badge);

  const stats = [{ value: formatCount(catalogMeta.total), label: "Catalog lines, searchable below" }, ...site.stats];

  const unlisted = site.brandWall.filter((b) => !b.query).map((b) => b.name);
  const unlistedNote =
    unlisted.length > 0
      ? ` ${unlisted.join(" and ")} ${unlisted.length === 1 ? "isn’t" : "aren’t"} listed by name; ask the ${desks[0]?.shortLabel ?? "main office"}.`
      : "";
  const brandNote = `Tap a brand to see its catalog lines.${unlistedNote} ${formatCount(catalogMeta.brandCount)} brands are listed in all.`;

  return (
    <div>
      {/* Hero: the warehouse floor, full bleed */}
      <section className="on-dark relative isolate flex min-h-[min(86svh,780px)] items-end overflow-hidden text-white">
        <Photo photo={site.imagery.hero} priority sizes="100vw" className="absolute inset-0 -z-20 block h-full w-full" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{
            background:
              "linear-gradient(180deg, rgba(12,10,32,0.55) 0%, rgba(12,10,32,0.2) 20%, rgba(12,10,32,0.62) 40%, rgba(12,10,32,0.94) 100%), linear-gradient(90deg, rgba(12,10,32,0.55) 0%, rgba(12,10,32,0) 65%)",
          }}
        />
        <div className="wrap pb-10 pt-28 sm:pb-14 lg:pb-16">
          <p className="eyebrow flex items-center gap-3 text-white/85">
            <span className="hidden h-[2px] w-8 bg-accent sm:block" aria-hidden="true" />
            {site.copy.heroEyebrow}
          </p>
          <h1 className="display display-xl mt-5 max-w-[6.15em]">
            {site.heroHeadline} <span className="text-accent">{site.heroHeadlineAccent}</span>
          </h1>
          <p className="lede mt-5 max-w-xl text-white/85">{site.heroSubheadline}</p>
          <div className="mt-7">
            <HeroSearch />
          </div>
          <div className="mt-4 flex flex-wrap gap-x-6">
            <Link to={`${basePath}/account`} className="link-arrow text-white">
              Open a wholesale account <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to={`${basePath}/contact`} className="link-arrow text-white">
              Who handles what <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
        {site.imagery.hero.caption ? (
          <p className="eyebrow absolute bottom-3 right-[var(--gutter)] hidden text-[10.5px] text-white/60 md:block">
            {site.imagery.hero.caption}
          </p>
        ) : null}
      </section>

      {/* Scorecard */}
      <section aria-label="At a glance" className="border-b border-line">
        <dl className="wrap grid grid-cols-2 md:grid-cols-5">
          {stats.map((stat, idx) => (
            <div
              key={stat.label}
              className={`flex flex-col justify-between gap-2 border-line py-5 md:border-l md:px-5 md:py-7 md:first:border-l-0 md:first:pl-0 ${
                idx % 2 === 1 ? "border-l pl-4" : "pr-4"
              } ${idx >= 2 ? "border-t md:border-t-0" : ""} ${idx === stats.length - 1 && stats.length % 2 === 1 ? "col-span-2 border-l-0 pl-0 md:col-span-1 md:border-l md:pl-5" : ""}`}
            >
              <dd className="display order-1 text-[2.6rem] text-brand sm:text-[3.1rem]">{stat.value}</dd>
              <dt className="eyebrow order-2 text-[11px] text-ink-2">{stat.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      {/* Live lookup */}
      <section className="py-[var(--space)]" aria-labelledby="lookup-heading">
        <div className="wrap grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <p className="eyebrow text-accent-ink">Look it up</p>
            <h2 id="lookup-heading" className="display display-lg mt-4 text-ink">
              Find it by name, brand or item number.
            </h2>
            <p className="lede mt-5 max-w-md text-ink-2">
              {site.copy.lookupLede}
            </p>
          </div>
          <div className="lg:col-span-7">
            <CatalogLookup />
          </div>
        </div>
      </section>

      {/* Zones */}
      <section className="border-y border-line bg-paper-2 py-[var(--space)]" aria-labelledby="zones-heading">
        <div className="wrap">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="eyebrow text-accent-ink">Three zones</p>
              <h2 id="zones-heading" className="display display-lg mt-4 max-w-[6.62em] text-ink">
                {site.zones.map((z) => `${z.label}.`).join(" ")}
              </h2>
            </div>
            <p className="max-w-sm text-[15.5px] text-ink-2">{site.facts.sourcingNote}</p>
          </div>

          <ul className="mt-10 grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-3">
            {site.zones.map((zone) => {
              const count = catalogMeta.byCategory[zone.category] ?? 0;
              return (
                <li key={zone.category} style={zoneStyle(zone)} className="border-t-[6px] border-[var(--z)] pt-5">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="stencil text-[3.4rem] leading-none text-[var(--z-ink)]">{zone.code}</span>
                    <span className="mono text-[13px] text-ink-2">{pluralize(count, "line")}</span>
                  </div>
                  <h3 className="display display-sm mt-3 text-ink">{zone.label}</h3>
                  <p className="eyebrow mt-2 text-[11px] text-[var(--z-ink)]">{zone.handling}</p>
                  <Link
                    to={`${basePath}/catalog?category=${encodeURIComponent(zone.category)}`}
                    className="link-arrow mt-3 text-[15px] text-ink"
                  >
                    Browse {zone.label.toLowerCase()} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Delivery band: the truck on the right (on top on phones) so its signage reads; type on ink */}
      {site.imagery.delivery ? (
        <section className="on-dark relative isolate overflow-hidden bg-ink text-white" aria-labelledby="delivery-heading">
          <div className="grain pointer-events-none absolute inset-0 -z-10 opacity-60" aria-hidden="true" />
          <div className="relative aspect-square max-h-[58svh] w-full sm:aspect-[16/10] lg:absolute lg:inset-y-0 lg:left-[38%] lg:right-0 lg:aspect-auto lg:max-h-none lg:w-auto">
            <Photo photo={site.imagery.delivery} sizes="(min-width: 1024px) 62vw, 100vw" className="absolute inset-0 block h-full w-full" />
            <div
              aria-hidden="true"
              className="absolute inset-0 lg:hidden"
              style={{ background: "linear-gradient(180deg, rgba(23,22,28,0) 60%, var(--d-ink) 100%)" }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 hidden lg:block"
              style={{ background: "linear-gradient(90deg, var(--d-ink) 0%, rgba(23,22,28,0) 24%)" }}
            />
          </div>
          <div className="wrap relative pb-14 pt-2 lg:flex lg:min-h-[640px] lg:flex-col lg:justify-end lg:pb-20 lg:pt-24">
            <div className="lg:max-w-[34%]">
              <h2 id="delivery-heading" className="display display-xl max-w-[5.68em] lg:text-[6.4rem]">
                {site.copy.deliveryBand.headline} <span className="text-accent">{site.copy.deliveryBand.accent}</span>
              </h2>
              <p className="lede mt-5 max-w-lg text-white/85">{site.copy.deliveryBand.body}</p>
              {site.imagery.delivery.caption ? (
                <p className="eyebrow mt-6 text-[11px] text-white/65">{site.imagery.delivery.caption}</p>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {site.deliveryRoute ? <DeliveryRoute config={site.deliveryRoute} /> : null}

      {/* Brands */}
      {site.brandWall.length > 0 ? (
        <section className="bg-ice py-[var(--space)]" aria-labelledby="brands-heading">
          <div className="wrap">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="eyebrow text-accent-ink">Top-selling brands</p>
                <h2 id="brands-heading" className="display display-lg mt-4 text-ink">
                  Names your kitchen already knows.
                </h2>
              </div>
              <p className="max-w-sm text-[15.5px] text-ink-2">{brandNote}</p>
            </div>
            <div className="mt-10">
              <BrandWall />
            </div>
          </div>
        </section>
      ) : null}

      {/* Desks */}
      <section className="py-[var(--space)]" aria-labelledby="desks-heading">
        <div className="wrap">
          <div className="flex flex-col justify-between gap-4 border-b-[1.5px] border-ink pb-6 md:flex-row md:items-end">
            <div>
              <p className="eyebrow text-accent-ink">Who handles what</p>
              <h2 id="desks-heading" className="display display-lg mt-4 text-ink">
                Reach the right desk first.
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-x-6">
              <a href={site.primaryPhoneHref} className="link-arrow text-[15px] text-ink">
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span className="mono">{site.primaryPhone}</span>
                <span className="sr-only">(main line)</span>
              </a>
              <Link to={`${basePath}/contact`} className="link-arrow text-[15px] text-brand">
                Full contact directory <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          {desks.map((desk, idx) => (
            <DeskRow key={desk.id} desk={desk} index={idx} compact />
          ))}
        </div>
      </section>

      {/* People band: overlay from sm; on phones the photo sits above the type so red never lands on red */}
      {site.imagery.people ? (
        <section className="on-dark relative isolate overflow-hidden bg-brand-deep text-white" aria-labelledby="people-heading">
          <div className="relative aspect-[4/3] w-full sm:absolute sm:inset-0 sm:-z-10 sm:aspect-auto">
            <Photo photo={site.imagery.people} sizes="100vw" className="absolute inset-0 block h-full w-full" />
            <div
              aria-hidden="true"
              className="absolute inset-0 sm:hidden"
              style={{ background: "linear-gradient(180deg, rgba(21,18,74,0) 58%, var(--d-brand-deep) 100%)" }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 hidden sm:block"
              style={{ background: "linear-gradient(90deg, rgba(12,10,32,0.9) 0%, rgba(12,10,32,0.6) 50%, rgba(12,10,32,0.1) 100%)" }}
            />
          </div>
          <div className="wrap relative flex flex-col justify-center pb-14 pt-2 sm:min-h-[540px] sm:py-16">
            <h2 id="people-heading" className="display display-xl max-w-[4.73em]">
              {site.copy.peopleBand.headline} <span className="text-accent">{site.copy.peopleBand.accent}</span>
            </h2>
            <p className="lede mt-5 max-w-md text-white/85">{site.copy.peopleBand.body}</p>
            <Link to={`${basePath}/locations`} className="link-arrow mt-6 self-start text-white">
              Locations and hours <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : null}

      {/* Since 1972 */}
      <section className="py-[var(--space)]" aria-labelledby="history-heading">
        <div className="wrap">
          <p className="eyebrow text-accent-ink">Since {site.foundedYear}</p>
          <h2 id="history-heading" className="display display-lg mt-4 max-w-[7.57em] text-ink">
            {site.copy.historyHeading}
          </h2>
          <ol className="mt-12 grid grid-cols-1 border-t-[1.5px] border-ink md:grid-cols-3">
            {site.milestones.map((m, idx) => (
              <li
                key={m.year}
                className={`border-b border-line py-7 md:border-b-0 md:py-8 ${idx > 0 ? "md:border-l md:pl-8" : ""} md:pr-8`}
              >
                <div className="flex items-start justify-between gap-4">
                  <p className={`display text-[4.2rem] leading-none sm:text-[5rem] ${idx === site.milestones.length - 1 ? "text-accent-ink" : "text-ink"}`}>
                    {m.year}
                  </p>
                  {m.image && m.image === site.imagery.badge && badge ? (
                    <img
                      src={badge.src}
                      alt={m.imageAlt ?? ""}
                      width={badge.width}
                      height={badge.height}
                      loading="lazy"
                      decoding="async"
                      className="h-20 w-auto mix-blend-multiply"
                    />
                  ) : null}
                </div>
                <h3 className="display display-sm mt-4 text-ink">{m.title}</h3>
                <p className="mt-2 max-w-sm text-[15.5px] leading-relaxed text-ink-2">{m.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Specials + where to find us */}
      <section className="border-t border-line bg-paper-2 py-[var(--space)]" aria-labelledby="visit-heading">
        <div className="wrap grid grid-cols-1 gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="eyebrow text-accent-ink">Monthly specials</p>
            {specials.length > 0 ? (
              <>
                <h2 className="display display-md mt-4 text-ink">{specials[0]?.title}</h2>
                <p className="mono mt-3 text-[13.5px] text-ink-2">
                  {pluralize(specials.length, "special")} posted
                  {specials[0]?.validUntil ? ` · valid through ${formatDisplayDate(specials[0].validUntil)}` : ""}
                </p>
                <Link to={`${basePath}/specials`} className="btn btn-accent mt-6">
                  See this month&rsquo;s specials <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </>
            ) : (
              <>
                <h2 className="display display-md mt-4 text-ink">No specials posted right now.</h2>
                <p className="mt-3 max-w-sm text-[15.5px] text-ink-2">
                  When the sales team posts the month&rsquo;s deals, they show up here as catalog items you can quote in
                  one tap.
                </p>
                <Link to={`${basePath}/specials`} className="link-arrow mt-4 text-[15px] text-brand">
                  Specials page <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>

          <div className="lg:col-span-7">
            <h2 id="visit-heading" className="eyebrow text-accent-ink">
              Where to find us
            </h2>
            <ul className="mt-4 border-t-[1.5px] border-ink">
              {site.locations.map((loc) => (
                <li key={loc.id} className="grid grid-cols-1 gap-1 border-b border-line py-4 sm:grid-cols-[1fr_auto] sm:gap-6">
                  <div>
                    <h3 className="display text-[1.5rem] text-ink">{loc.name}</h3>
                    <p className="text-[15px] text-ink-2">{loc.role}</p>
                  </div>
                  <p className="mono text-[13px] text-ink-2 sm:text-right">{loc.island}</p>
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <p className="eyebrow text-ink-2">Hours · {site.timezoneLabel}</p>
              <div className="mt-3 max-w-md">
                <HoursTable hours={hours} />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
