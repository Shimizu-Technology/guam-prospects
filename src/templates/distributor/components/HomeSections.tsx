import { ArrowRight, ArrowUpRight, Phone } from "lucide-react";
import { Link } from "react-router";
import { useDistributor } from "../context";
import type { SiteUpdate, SystemLane } from "../types";
import { dateParts, hoursGroupsFor, referenceDate, toGoogleMapsUrl } from "../utils";
import { CatalogLookup } from "./CatalogLookup";
import { DeskTable } from "./DeskTable";
import { HoursTable } from "./HoursTable";
import { Photo } from "./Photo";
import { SheetTag } from "./SheetTag";

/*
 * Home sections for sites that set `homeSections`. Each reads its own config, so a site
 * picks and orders them; the original distributor home is untouched.
 */

/** The island codes in mono, led by the speed stripes. */
export function IslandCodes({ className = "" }: { className?: string }) {
  const { site } = useDistributor();
  const islands = site.system?.islands ?? [];
  if (islands.length === 0) return null;
  return (
    <p className={`flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[13px] font-medium tracking-[0.16em] ${className}`}>
      <span aria-hidden="true" className="speed-stripes h-3 w-7 opacity-80" />
      <span className="sr-only">Serving </span>
      {islands.map((island, idx) => (
        <span key={island.code} className="inline-flex items-center gap-3">
          {idx > 0 ? (
            <span aria-hidden="true" className="opacity-50">
              ·
            </span>
          ) : null}
          <abbr title={island.name} className="no-underline">
            {island.code}
          </abbr>
        </span>
      ))}
    </p>
  );
}

/** Full-bleed photo hero; phones get the tight crop on top with the type on the dark ground below. */
export function PhotoHero() {
  const { site, basePath } = useDistributor();
  const actions = site.heroActions;

  return (
    <section className="on-dark relative isolate overflow-hidden bg-brand-deep text-white" aria-labelledby="hero-heading">
      <div className="relative aspect-[20/19] w-full md:absolute md:inset-0 md:-z-20 md:aspect-auto">
        <Photo photo={site.imagery.hero} priority sizes="100vw" className="absolute inset-0 block h-full w-full" />
        <div
          aria-hidden="true"
          className="absolute inset-0 md:hidden"
          style={{ background: "linear-gradient(180deg, rgba(26,35,46,0) 52%, rgba(26,35,46,0.7) 78%, var(--d-brand-deep) 100%)" }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 hidden md:block"
          style={{
            background:
              "linear-gradient(90deg, rgba(20,27,36,0.9) 0%, rgba(20,27,36,0.62) 34%, rgba(20,27,36,0) 62%), linear-gradient(0deg, rgba(20,27,36,0.82) 0%, rgba(20,27,36,0) 24%)",
          }}
        />
      </div>

      <div className="wrap relative -mt-16 pb-9 md:mt-0 md:flex md:min-h-[min(88svh,820px)] md:flex-col md:justify-between md:pb-8 md:pt-16 lg:pt-20">
        <div className="max-w-[40rem]">
          <p className="eyebrow text-white/80">{site.copy.heroEyebrow}</p>
          <h1 id="hero-heading" className="display display-xl mt-4 lg:text-[clamp(4rem,6.2vw,5.6rem)]">
            {site.heroHeadline} <span className="text-paper-2">{site.heroHeadlineAccent}</span>
          </h1>
          <p className="lede mt-5 max-w-[34rem] text-white/85">{site.heroSubheadline}</p>
          {actions ? (
            <div className="mt-7 grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap">
              <Link to={`${basePath}/${actions.primaryTo}`} className="btn btn-accent h-14 px-6 text-[16px]">
                {actions.primaryLabel} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a href={actions.secondaryHref} className="btn btn-outline-light h-14 px-5 text-[16px]">
                <Phone className="h-4 w-4" aria-hidden="true" />
                {actions.secondaryLabel}
              </a>
            </div>
          ) : null}
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-white/20 pt-4 md:flex-row md:items-center md:justify-between">
          <IslandCodes className="text-white" />
          {site.imagery.hero.caption ? (
            <p className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-white/65">{site.imagery.hero.caption}</p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/** Paper band: their founding story, a detail crop, and a ruled fact list. */
export function StoryBand() {
  const { site } = useDistributor();
  const story = site.story;
  if (!story) return null;

  return (
    <section className="py-[var(--space)]" aria-labelledby="story-heading">
      <div className="wrap">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <p className="eyebrow flex items-center gap-3 text-accent-ink">
              <span aria-hidden="true" className="speed-stripes h-3 w-7 text-ink" />
              {story.eyebrow}
            </p>
            <h2 id="story-heading" className="display display-lg mt-4 max-w-[10em] text-ink">
              {story.heading}
            </h2>
            <div className="mt-6 max-w-[36rem] space-y-4 text-[1.1rem] leading-relaxed text-ink md:text-[1.2rem]">
              {story.body.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start gap-5 sm:gap-8 lg:col-span-6 lg:pt-3">
            <figure className="m-0">
              <div className="relative aspect-[285/510] overflow-hidden rounded-[2px] bg-paper-2 shadow-[0_1px_0_rgba(0,0,0,0.04),0_18px_40px_-24px_rgba(26,35,46,0.55)]">
                <Photo photo={site.imagery.story} defer sizes="(min-width: 1024px) 220px, 40vw" className="absolute inset-0 block h-full w-full" />
              </div>
              {site.imagery.story?.caption ? (
                <figcaption className="mt-2.5 font-mono text-[11px] uppercase leading-snug tracking-[0.12em] text-ink-2">{site.imagery.story.caption}</figcaption>
              ) : null}
            </figure>
            <dl className="border-t-[1.5px] border-ink">
              {story.facts.map((fact) => (
                <div key={fact.label} className="border-b border-line py-3">
                  <dt className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ink-2">{fact.label}</dt>
                  <dd className="mt-1 font-display text-[1.05rem] font-extrabold italic leading-snug [font-stretch:110%] text-ink sm:text-[1.2rem]">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

function LaneSheets({ lane }: { lane: SystemLane }) {
  const { site, openSheetRequest } = useDistributor();
  const sheets = (site.system?.sheets ?? []).filter((s) => s.lane === lane.id);
  if (sheets.length === 0) return null;
  return (
    <ul className="mt-6 border-t border-white/25">
      {sheets.map((sheet) => (
        <li key={sheet.code} className="border-b border-white/15">
          <button
            type="button"
            onClick={() => openSheetRequest(sheet.code)}
            className="group flex min-h-[56px] w-full items-center gap-3 py-2 text-left"
          >
            <SheetTag sheet={sheet} onDark />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[16px] text-white">{sheet.name}</span>
              <span className="block font-mono text-[12px] tracking-[0.04em] text-white/70">Updated {dateParts(sheet.updated)?.short}</span>
            </span>
            <span className="inline-flex items-center gap-1 font-display text-[14px] font-bold italic text-white/85 group-hover:text-white">
              Request <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Split band: the lanes goods arrive by. A lane with a photo leads with it; one without is typographic. */
export function LanesBand() {
  const { site } = useDistributor();
  const lanes = site.system?.lanes ?? [];
  if (lanes.length === 0) return null;

  return (
    <section className="on-dark bg-brand-deep text-white" aria-labelledby="lanes-heading">
      <div className="wrap flex flex-col gap-4 pb-10 pt-[var(--space)] md:flex-row md:items-end md:justify-between">
        <div>
          {site.system?.lanesEyebrow ? <p className="eyebrow text-white/70">{site.system.lanesEyebrow}</p> : null}
          <h2 id="lanes-heading" className="display display-lg mt-4">
            {site.system?.lanesHeading}
          </h2>
        </div>
        {site.system?.islandsSentence ? (
          <p className="max-w-sm text-[16px] leading-relaxed text-white/75 md:text-right">&ldquo;{site.system.islandsSentence}&rdquo;</p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2">
        {lanes.map((lane) =>
          lane.photo ? (
            <article key={lane.id} className="flex flex-col bg-brand" aria-labelledby={`lane-${lane.id}`}>
              <div className="relative aspect-[16/9] w-full overflow-hidden">
                <Photo photo={lane.photo} defer sizes="(min-width: 700px) 50vw, 100vw" className="absolute inset-0 block h-full w-full" />
              </div>
              <div className="flex flex-1 flex-col px-[var(--gutter)] pb-12 pt-7 md:px-10 lg:px-14">
                <p className="font-mono text-[12px] font-medium tracking-[0.16em] text-white/75">{lane.code}</p>
                <h3 id={`lane-${lane.id}`} className="display display-md mt-2">
                  {lane.heading}
                </h3>
                <p className="mt-3 max-w-md text-[17px] leading-relaxed text-white/85">{lane.body}</p>
                <LaneSheets lane={lane} />
              </div>
            </article>
          ) : (
            <article key={lane.id} className="relative flex flex-col overflow-hidden bg-[#141b24]" aria-labelledby={`lane-${lane.id}`}>
              <div className="relative flex aspect-[16/9] w-full items-end overflow-hidden px-[var(--gutter)] md:px-10 lg:px-14" style={{ color: lane.color }}>
                <span aria-hidden="true" className="speed-stripes absolute inset-y-[14%] left-[var(--gutter)] w-[38%] opacity-90 md:left-10 lg:left-14" />
                <span
                  aria-hidden="true"
                  className="relative -mb-[0.12em] ml-[30%] font-display text-[clamp(7rem,22vw,15rem)] font-black italic leading-none tracking-[-0.04em] [font-stretch:125%]"
                >
                  {lane.label}
                </span>
              </div>
              <div className="flex flex-1 flex-col px-[var(--gutter)] pb-12 pt-7 md:px-10 lg:px-14">
                <p className="font-mono text-[12px] font-medium tracking-[0.16em]" style={{ color: lane.color }}>
                  {lane.code}
                </p>
                <h3 id={`lane-${lane.id}`} className="display display-md mt-2">
                  {lane.heading}
                </h3>
                <p className="mt-3 max-w-md text-[17px] leading-relaxed text-white/85">{lane.body}</p>
                <LaneSheets lane={lane} />
              </div>
            </article>
          ),
        )}
      </div>
    </section>
  );
}

/** Paper band: the catalog lookup beside its heading. */
export function LookupBand() {
  const { site, basePath, catalogMeta } = useDistributor();
  return (
    <section className="py-[var(--space)]" aria-labelledby="lookup-heading">
      <div className="wrap grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <p className="eyebrow flex items-center gap-3 text-accent-ink">
            <span aria-hidden="true" className="speed-stripes h-3 w-7 text-ink" />
            {site.catalogCopy?.eyebrow ?? "Catalog"} · {catalogMeta.total} {(site.catalogCopy?.countLabel ?? "Lines").toLowerCase()}
          </p>
          <h2 id="lookup-heading" className="display display-lg mt-4 max-w-[11em] text-ink">
            {site.copy.lookupHeading ?? "Find it by name, brand or item number."}
          </h2>
          <p className="mt-5 max-w-md text-[17px] leading-relaxed text-ink-2 md:text-[18px]">{site.copy.lookupLede}</p>
          <Link to={`${basePath}/catalog`} className="link-arrow mt-4 text-[16px] text-brand">
            Open the full catalog <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="lg:col-span-7">
          <CatalogLookup />
        </div>
      </div>
    </section>
  );
}

/** Fog band: who to call, as a ruled table. */
export function DesksBand() {
  const { site, basePath } = useDistributor();
  return (
    <section className="bg-paper-2 py-[var(--space)]" aria-labelledby="desks-heading">
      <div className="wrap">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="eyebrow text-accent-ink">Who to call</p>
            <h2 id="desks-heading" className="display display-lg mt-4 max-w-[17em] text-ink">
              {site.copy.desksHeading ?? "Reach the right desk first."}
            </h2>
          </div>
          <Link to={`${basePath}/contact`} className="link-arrow text-[16px] text-brand">
            All contact details <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-10">
          <DeskTable />
        </div>
      </div>
    </section>
  );
}

function statusLabel(status: SiteUpdate["status"]): string {
  switch (status) {
    case "closed":
      return "Closed";
    case "half":
      return "Half day";
    case "open":
      return "Open";
    case "preorder":
      return "Pre-order";
    default:
      return "Notice";
  }
}

export function UpdateStatus({ status, onDark = false }: { status: SiteUpdate["status"]; onDark?: boolean }) {
  const strong = status === "closed" || status === "half";
  return (
    <span
      className={`inline-block rounded-[2px] px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase leading-none tracking-[0.12em] ${
        strong
          ? "bg-accent-ink text-white"
          : onDark
            ? "border border-white/40 text-white/85"
            : status === "preorder"
              ? "bg-kraft text-white"
              : "border border-line-strong text-ink"
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}

/** Dark band: separate hour sets, the next dated closures, the address. */
export function VisitBand() {
  const { site, basePath, hours, updates } = useDistributor();
  const groups = hoursGroupsFor(site, hours);
  const today = referenceDate(site);
  const upcoming = updates.filter((u) => u.date && u.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  const loc = site.locations[0];

  return (
    <section className="on-dark bg-brand-deep text-white" aria-labelledby="visit-heading">
      <div className="wrap py-[var(--space)]">
        <div className="stripe-rule mb-12 max-w-md text-white/40" aria-hidden="true" />
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <p className="eyebrow text-white/70">Hours and holidays · {site.timezoneLabel}</p>
            <h2 id="visit-heading" className="display display-lg mt-4 max-w-[8em]">
              {site.copy.visitHeading ?? "Hours and holidays."}
            </h2>
            <address className="mt-6 not-italic">
              <p className="text-[18px] text-white">{site.primaryAddress}</p>
              <div className="mt-3 flex flex-wrap gap-x-6">
                {loc ? (
                  <a href={toGoogleMapsUrl(loc.mapQuery)} target="_blank" rel="noopener noreferrer" className="link-arrow text-[15px] text-white">
                    Open in Google Maps <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                ) : null}
                <a href={site.primaryPhoneHref} className="link-arrow text-[15px] text-white">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  <span className="font-mono not-italic">{site.primaryPhone}</span>
                </a>
              </div>
            </address>
          </div>

          <div className="lg:col-span-7">
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
              {groups.map((group) => (
                <div key={group.id}>
                  <h3 className="font-display text-[1.35rem] font-extrabold italic [font-stretch:112%]">{group.label}</h3>
                  <div className="mt-3">
                    <HoursTable hours={group.rows} onDark />
                  </div>
                </div>
              ))}
            </div>

            {upcoming.length > 0 ? (
              <div className="mt-10">
                <h3 className="font-display text-[1.35rem] font-extrabold italic [font-stretch:112%]">Coming up</h3>
                <ul className="mt-3 border-t border-white/25">
                  {upcoming.map((u) => {
                    const d = dateParts(u.date);
                    return (
                      <li key={u.id} className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-3 border-b border-white/15 py-2.5">
                        <span className="font-mono text-[13.5px] text-white">
                          {d ? `${d.weekday.toUpperCase()} ${d.month.toUpperCase()} ${d.day}` : u.date}
                        </span>
                        <span className="min-w-0 truncate text-[16px] text-white/85">{u.title}</span>
                        <UpdateStatus status={u.status} onDark />
                      </li>
                    );
                  })}
                </ul>
                {site.updatesPage ? (
                  <Link to={`${basePath}/${site.updatesPage.path}`} className="link-arrow mt-3 text-[15px] text-white">
                    Every update <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
