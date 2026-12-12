import { ArrowUpRight, Mail, Phone } from "lucide-react";
import { HoursTable } from "../components/HoursTable";
import { Photo } from "../components/Photo";
import { useDistributor } from "../context";
import { usePhotoAspect, useSiteImage } from "../useSiteImage";
import { hoursGroupsFor, toGoogleMapsUrl, toMailtoHref, toTelHref } from "../utils";

/** A framed crop is never shown wider than this, or than its own pixels. */
const FRAME_MAX = 480;

const LOCATION_COLS: Record<number, string> = { 1: "wide:grid-cols-1", 2: "wide:grid-cols-2", 3: "wide:grid-cols-3" };

export function LocationsPage() {
  const { site, hours } = useDistributor();
  const photo = site.imagery.office ?? site.imagery.delivery;
  const custom = site.locationsHeadline;
  const groups = hoursGroupsFor(site, hours);
  const single = site.locations.length === 1;
  const framed = Boolean(photo?.frame);
  const image = useSiteImage(photo?.image);
  const aspectRatio = usePhotoAspect(photo, "1 / 1");
  const frameWidth = Math.min(FRAME_MAX, image?.width ?? FRAME_MAX);

  const title = (
    <>
      <p className="eyebrow text-white/85">Locations and hours</p>
      {custom ? (
        <>
          <h1 className="display display-xl mt-4 wide:text-[4.2rem]">
            {custom.headline} <span className="text-paper-2">{custom.accent}</span>
          </h1>
          <p className="lede mt-5 max-w-md text-white/85">{custom.lede}</p>
        </>
      ) : (
        <>
          <h1 className="display display-xl mt-4 wide:text-[4.6rem]">
            {site.locations.length} locations. <span className="text-accent">{site.shortRegion ?? site.regionServed}.</span>
          </h1>
          <p className="lede mt-5 max-w-md text-white/85">
            {site.facts.staffSummary}. {site.facts.deliveryNote}.
          </p>
        </>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <a href={site.primaryPhoneHref} className="btn btn-light">
          <Phone className="h-4 w-4" aria-hidden="true" />
          <span className="mono">{site.primaryPhone}</span>
        </a>
        <span className="font-mono text-[12px] tracking-[0.04em] text-white/70">Main office line</span>
      </div>
      {custom?.photoHeading ? (
        <div className="mt-8 max-w-md border-t border-white/25 pt-4">
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-signal">{custom.photoHeading}</p>
          {custom.photoNote ? <p className="mt-1.5 text-[16px] leading-relaxed text-white/80">{custom.photoNote}</p> : null}
        </div>
      ) : null}
    </>
  );

  return (
    <div className="pb-[var(--space)]">
      {framed ? (
        /* A small crop framed on a split ground at no more than its own pixels; the title beside it */
        <header className="on-dark relative isolate overflow-hidden bg-brand-deep text-white">
          <div className="grain pointer-events-none absolute inset-0 -z-10 opacity-60" aria-hidden="true" />
          <div className="absolute inset-y-0 left-[58%] right-0 -z-10 hidden bg-brand wide:block" aria-hidden="true">
            <span className="speed-stripes absolute bottom-10 right-[var(--gutter)] h-4 w-24 text-white/25" />
          </div>
          <div className="wrap grid grid-cols-1 gap-8 pb-10 pt-6 wide:grid-cols-12 wide:items-center wide:gap-10 wide:py-16">
            <div className="wide:col-span-6">{title}</div>
            <figure className="order-first m-0 w-full justify-self-center wide:order-none wide:col-span-6 wide:justify-self-end" style={{ maxWidth: frameWidth }}>
              <div
                className="relative overflow-hidden rounded-[2px] shadow-[0_28px_60px_-28px_rgba(0,0,0,0.7)] ring-1 ring-white/15"
                style={{ aspectRatio }}
              >
                <Photo photo={photo} priority sizes={`(min-width: 520px) ${frameWidth}px, calc(100vw - 40px)`} className="absolute inset-0 block h-full w-full" />
              </div>
              {photo?.caption ? (
                <figcaption className="mt-3 font-mono text-[11.5px] uppercase tracking-[0.14em] text-white/70">{photo.caption}</figcaption>
              ) : null}
            </figure>
          </div>
        </header>
      ) : (
        /* Their building on the right (on top on phones), the title on a navy ground, never over the photo */
        <header className="on-dark relative isolate overflow-hidden bg-brand-deep text-white">
          <div className="grain pointer-events-none absolute inset-0 -z-10 opacity-60" aria-hidden="true" />
          <div className="relative aspect-[16/9] max-h-[52svh] w-full wide:absolute wide:inset-y-0 wide:left-[43%] wide:right-0 wide:aspect-auto wide:max-h-none wide:w-auto">
            <Photo photo={photo} priority sizes="(min-width: 1024px) 56vw, 100vw" className="absolute inset-0 block h-full w-full" />
            <div
              aria-hidden="true"
              className="absolute inset-0 wide:hidden"
              style={{ background: "linear-gradient(180deg, rgba(21,18,74,0) 55%, var(--d-brand-deep) 100%)" }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 hidden wide:block"
              style={{ background: "linear-gradient(90deg, var(--d-brand-deep) 0%, rgba(21,18,74,0) 12%)" }}
            />
          </div>
          <div className="wrap relative pb-10 pt-4 wide:flex wide:min-h-[460px] wide:flex-col wide:justify-center wide:py-14">
            <div className="wide:max-w-[40%]">{title}</div>
          </div>
        </header>
      )}

      <div className="wrap">
        <ul className={`mt-12 grid grid-cols-1 border-t-[1.5px] border-ink ${LOCATION_COLS[Math.min(3, site.locations.length)] ?? "wide:grid-cols-3"}`}>
          {site.locations.map((loc, idx) => (
            <li
              key={loc.id}
              className={`flex flex-col border-b border-line py-8 wide:border-b-0 wide:pr-8 ${idx > 0 ? "wide:border-l wide:pl-8" : ""} ${single ? "wide:max-w-xl" : ""}`}
            >
              <p className="eyebrow text-accent-ink">{loc.island}</p>
              <h2 className="display display-sm mt-3 text-ink">{loc.name}</h2>
              <p className="mono mt-2 text-[13px] uppercase tracking-[0.06em] text-ink-2">{loc.role}</p>
              <p className="mt-4 text-[15.5px] font-medium text-ink">{loc.address}</p>
              {loc.phone ? (
                <a
                  href={toTelHref(loc.phone)}
                  className="mono inline-flex min-h-[44px] items-center gap-2 self-start text-[14px] text-brand underline decoration-brand/40 underline-offset-4"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  {loc.phone}
                </a>
              ) : null}
              <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{loc.notes}</p>
              <div className="mt-auto flex flex-col gap-2 pt-6">
                <a href={toGoogleMapsUrl(loc.mapQuery)} target="_blank" rel="noopener noreferrer" className="btn btn-ink">
                  Open in Google Maps <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
                {loc.email ? (
                  <a href={toMailtoHref(loc.email)} className="btn btn-outline min-w-0 justify-start whitespace-normal">
                    <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="mono min-w-0 text-[14px] [overflow-wrap:anywhere]">{loc.email}</span>
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-14 grid grid-cols-1 gap-12 wide:grid-cols-12">
          <section className={site.hoursGroups ? "wide:col-span-7" : "wide:col-span-6"} aria-labelledby="loc-hours">
            <h2 id="loc-hours" className="eyebrow text-accent-ink">
              Hours · {site.timezoneLabel}
            </h2>
            {site.hoursGroups ? (
              <div className="mt-4 grid grid-cols-1 gap-8 sm:grid-cols-2">
                {groups.map((group) => (
                  <div key={group.id}>
                    <h3 className="display display-sm text-ink">{group.label}</h3>
                    <div className="mt-3">
                      <HoursTable hours={group.rows} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4">
                <HoursTable hours={hours} />
              </div>
            )}
          </section>
          <section className={site.hoursGroups ? "wide:col-span-5" : "wide:col-span-6"} aria-labelledby="loc-supply">
            <h2 id="loc-supply" className="eyebrow text-accent-ink">
              Delivery and sourcing
            </h2>
            <ul className="mt-4 border-t border-line-strong">
              {[site.facts.deliveryNote, site.facts.walkInNote, site.facts.sourcingNote].map((line) => (
                <li key={line} className="border-b border-line py-3 text-[15.5px] leading-relaxed text-ink">
                  {line.endsWith(".") ? line : `${line}.`}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
