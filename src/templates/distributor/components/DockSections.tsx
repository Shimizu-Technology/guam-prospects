import { useRef } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import { getPrivateImage } from "../../../lib/privateAssets";
import { useDistributor } from "../context";
import { formatCount, formatDisplayDate, pluralize } from "../utils";
import { zoneStyle } from "../zone";
import { CounterSearch } from "./CounterSearch";
import { useSiteImage } from "../useSiteImage";
import { Photo } from "./Photo";
import { ScrollRow } from "./ScrollRow";
import { useInlineSearch } from "../frames/dockSearch";

/**
 * Home sections for the `search-dock` frame. The counter opens the page over the warehouse
 * photo: a working search over every line, with zone filters and quick picks. The zone index
 * and the doors follow, splitting buyers into the part of the catalog that serves them.
 */

export function CounterBand() {
  const { site, catalogMeta } = useDistributor();
  const searchRef = useRef<HTMLDivElement>(null);
  useInlineSearch(searchRef);
  const counter = site.counter;
  if (!counter) return null;
  const photo = site.imagery.hero;

  return (
    <section aria-labelledby="counter-heading" className="on-dark relative isolate overflow-hidden bg-brand-deep text-white">
      <Photo photo={photo} priority sizes="100vw" className="absolute inset-0 -z-20 block h-full w-full" />
      <div aria-hidden="true" className="counter-scrim absolute inset-0 -z-10" />
      <div className="counter-hero wrap flex flex-col justify-end">
        <div className="max-w-[46rem]">
          <p className="eyebrow flex items-center gap-3 text-white/85">
            <span aria-hidden="true" className="h-[2px] w-7 bg-accent" />
            {counter.eyebrow} · {formatCount(catalogMeta.total)} lines
          </p>
          <h1 id="counter-heading" className="display mt-4 text-[clamp(3.3rem,1.2rem+6.2vw,6.5rem)] leading-[0.84]">
            <span className="block">{counter.heading}</span> <span className="block text-accent">{counter.accent}</span>
          </h1>
          <p className="lede mt-4 max-w-[34rem] text-white/85">{counter.lede}</p>
          <div ref={searchRef} className="mt-6">
            <CounterSearch id="counter-search" limit={5} tone="photo" />
          </div>
        </div>
        {photo.caption ? (
          <p className="mt-6 hidden self-end font-mono text-[11px] uppercase tracking-[0.14em] text-white/60 lg:block">{photo.caption}</p>
        ) : null}
      </div>
    </section>
  );
}

/** The three zones as ruled index rows, each with a tight photo of its own cases, and the posted specials. */
export function ZoneIndexBand() {
  const { site, basePath, catalogMeta, specials } = useDistributor();
  const special = specials[0];

  return (
    <section aria-labelledby="zones-heading" className="relative">
      <div className="wrap grid grid-cols-1 gap-x-10 gap-y-6 py-10 sm:py-14 lg:grid-cols-12 lg:py-16">
        <div className="lg:col-span-4">
          <p className="eyebrow flex items-center gap-3 text-accent-ink">
            <span aria-hidden="true" className="h-[2px] w-7 bg-accent" />
            Or browse a zone
          </p>
          <h2 id="zones-heading" className="display display-md mt-3 text-ink">
            {site.zones.map((z) => z.label).join(", ")}.
          </h2>
          {special ? (
            <Link
              to={`${basePath}/specials`}
              className="pressable mt-6 flex min-h-[56px] items-center justify-between gap-4 border-l-[6px] border-accent bg-ink px-4 py-3 text-white"
            >
              <span className="min-w-0">
                <span className="eyebrow block text-[11px] text-white/70">Specials posted</span>
                <span className="display mt-1 block truncate text-[1.5rem]">{special.title}</span>
              </span>
              <span className="mono shrink-0 text-[12.5px] text-white/80">
                {special.validUntil ? `to ${formatDisplayDate(special.validUntil)}` : pluralize(specials.length, "list")}
              </span>
            </Link>
          ) : null}
        </div>

        <nav aria-label="Browse by zone" className="lg:col-span-8">
          <ul className="border-t-[1.5px] border-ink">
            {site.zones.map((zone) => {
              const count = catalogMeta.byCategory[zone.category] ?? 0;
              return (
                <li key={zone.category} style={zoneStyle(zone)} className="border-b border-line">
                  <Link
                    to={`${basePath}/catalog?category=${encodeURIComponent(zone.category)}`}
                    className="group grid min-h-[84px] grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-x-4 py-2.5 sm:grid-cols-[76px_5.2rem_minmax(0,1fr)_auto]"
                  >
                    <span className="relative block h-16 w-16 overflow-hidden rounded-[2px] bg-paper-2 sm:h-[76px] sm:w-[76px]">
                      {zone.photo ? <Photo photo={zone.photo} defer sizes="76px" className="absolute inset-0 block h-full w-full" /> : null}
                      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 bg-[var(--z)]" />
                    </span>
                    <span className="stencil hidden text-[2.6rem] leading-none text-[var(--z-ink)] sm:block">{zone.code}</span>
                    <span className="min-w-0">
                      <span className="flex items-baseline gap-2.5">
                        <span className="stencil text-[1.35rem] text-[var(--z-ink)] sm:hidden">{zone.code}</span>
                        <span className="display text-[1.65rem] text-ink sm:text-[1.9rem]">{zone.label}</span>
                      </span>
                      <span className="eyebrow mt-1 block text-[10.5px] text-[var(--z-ink)]">{zone.handling}</span>
                    </span>
                    <span className="flex items-center gap-2 text-ink">
                      <span className="mono text-[14px]">{formatCount(count)}</span>
                      <ArrowRight
                        className="h-5 w-5 transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </section>
  );
}

export function DoorsBand() {
  const { site, basePath, catalogMeta } = useDistributor();
  const doors = site.doors;
  if (!doors || doors.doors.length === 0) return null;

  return (
    <section aria-labelledby="doors-heading" className="on-dark relative isolate bg-ink py-[var(--space)] text-white">
      <div className="grain pointer-events-none absolute inset-0 -z-10 opacity-50" aria-hidden="true" />
      <div className="wrap">
        <p className="eyebrow text-white/70">{doors.eyebrow}</p>
        <h2 id="doors-heading" className="display display-lg mt-3">
          {doors.heading}
        </h2>

        <ul className="mt-10 grid grid-cols-1 gap-3 lg:grid-cols-12 lg:grid-rows-2 lg:gap-4">
          {doors.doors.map((door, idx) => {
            const count = door.category ? catalogMeta.byCategory[door.category] : undefined;
            const big = idx === 0;
            return (
              <li key={door.id} className={big ? "lg:col-span-7 lg:row-span-2" : "lg:col-span-5"}>
                <Link
                  to={`${basePath}/${door.to}`}
                  className="door group flex h-full flex-col overflow-hidden rounded-[2px] bg-[color-mix(in_srgb,var(--d-ink)_88%,#fff)]"
                >
                  <span
                    className={`relative block overflow-hidden bg-brand-deep ${
                      big ? "aspect-[4/3] lg:aspect-auto lg:min-h-[420px] lg:flex-1" : "aspect-[16/10] lg:aspect-auto lg:min-h-[190px] lg:flex-1"
                    }`}
                  >
                    <Photo
                      photo={door.photo}
                      defer
                      sizes={big ? "(min-width: 1024px) 680px, 100vw" : "(min-width: 1024px) 480px, 100vw"}
                      className="door-photo absolute inset-0 block h-full w-full"
                    />
                    <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 bg-accent" />
                  </span>
                  <span className="block p-5 sm:p-6">
                    <span className="eyebrow flex items-center justify-between gap-3 text-[11.5px] text-white/75">
                      <span>{door.audience}</span>
                      {count !== undefined ? <span className="mono">{pluralize(count, "line")}</span> : null}
                    </span>
                    <span className={`display mt-2.5 block ${big ? "text-[clamp(2.4rem,1.6rem+2.8vw,4rem)]" : "text-[clamp(2rem,1.5rem+1.6vw,2.6rem)]"}`}>
                      {door.headline}
                    </span>
                    <span className="mt-2.5 block max-w-md text-[15.5px] leading-relaxed text-white/80">{door.body}</span>
                    <span className="mt-3 inline-flex min-h-[44px] items-center gap-2 border-b-2 border-accent text-[15.5px] font-semibold">
                      {door.linkLabel}
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** The whole staff, a panoramic band, with the three locations under it. */
export function TeamBand() {
  const { site, basePath } = useDistributor();
  const photo = site.imagery.people;
  const badge = useSiteImage(site.imagery.badge);
  return (
    <section aria-labelledby="team-heading" className="on-dark bg-brand-deep text-white">
      {photo ? (
        <figure className="relative">
          <div className="relative aspect-[2.9/1] w-full overflow-hidden">
            <Photo photo={photo} defer sizes="100vw" className="absolute inset-0 block h-full w-full" />
          </div>
          {photo.caption ? (
            <figcaption className="wrap eyebrow pt-3 text-[11px] text-white/60">{photo.caption}</figcaption>
          ) : null}
        </figure>
      ) : null}
      <div className="wrap grid grid-cols-1 gap-10 pb-[var(--space)] pt-10 lg:grid-cols-12 lg:pt-14">
        <div className="lg:col-span-6">
          <h2 id="team-heading" className="display display-xl max-w-[6em]">
            {site.copy.peopleBand.headline} <span className="text-accent">{site.copy.peopleBand.accent}</span>
          </h2>
          <p className="lede mt-5 max-w-md text-white/85">{site.copy.peopleBand.body}</p>
        </div>
        <div className="lg:col-span-6 lg:pt-3">
          <ol className="border-t border-white/30">
            {site.milestones.map((m) => (
              <li key={m.year} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 border-b border-white/15 py-4 sm:grid-cols-[7rem_minmax(0,1fr)_auto]">
                <span className="display text-[2.4rem] leading-none text-signal sm:text-[2.9rem]">{m.year}</span>
                <span className="min-w-0">
                  <span className="display block text-[1.45rem]">{m.title}</span>
                  <span className="mt-1 block text-[14.5px] leading-relaxed text-white/75">{m.body}</span>
                </span>
                {m.image && m.image === site.imagery.badge && badge ? (
                  <img
                    src={badge.src}
                    alt={m.imageAlt ?? ""}
                    width={badge.width}
                    height={badge.height}
                    loading="lazy"
                    decoding="async"
                    className="col-start-2 mt-2 h-14 w-auto justify-self-start sm:col-start-3 sm:mt-0 sm:h-16 sm:self-center"
                  />
                ) : null}
              </li>
            ))}
          </ol>
          <Link to={`${basePath}/locations`} className="link-arrow mt-4 text-white">
            Locations and hours <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Their top-selling brands as one quiet strip of logos, each opening a catalog search. */
export function BrandStrip() {
  const { site, basePath, catalogMeta } = useDistributor();
  const linked = site.brandWall.filter((b) => b.query);
  if (linked.length === 0) return null;
  return (
    <section aria-labelledby="brands-heading" className="border-b border-line bg-ice py-10 sm:py-12">
      <div className="wrap">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="brands-heading" className="eyebrow text-ink">
            Top-selling brands
          </h2>
          <p className="mono text-[12.5px] text-ink-2">{formatCount(catalogMeta.brandCount)} brands in the list</p>
        </div>
        <div className="mt-4">
          <ScrollRow label="Brands" fadeBg="var(--d-ice)">
            {linked.map((brand) => {
              const logo = getPrivateImage(site.slug, brand.image);
              return (
                <Link
                  key={brand.name}
                  to={`${basePath}/catalog?q=${encodeURIComponent(brand.query ?? "")}`}
                  aria-label={`${brand.name}: see catalog lines`}
                  className="pressable relative flex h-[76px] w-[132px] shrink-0 items-center justify-center border-r border-line px-3 last:border-r-0 sm:w-[150px]"
                >
                  {logo ? (
                    <img
                      src={logo.src}
                      alt=""
                      width={logo.width}
                      height={logo.height}
                      loading="lazy"
                      decoding="async"
                      className="max-h-[44px] w-auto max-w-full object-contain mix-blend-multiply"
                    />
                  ) : (
                    <span className="display text-center text-[1.1rem] text-ink">{brand.name}</span>
                  )}
                  <ArrowUpRight className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-ink-2" aria-hidden="true" />
                </Link>
              );
            })}
          </ScrollRow>
        </div>
      </div>
    </section>
  );
}
