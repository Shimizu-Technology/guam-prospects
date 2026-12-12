import { ArrowUpRight, Mail, Phone } from "lucide-react";
import { HoursTable } from "../components/HoursTable";
import { Photo } from "../components/Photo";
import { useDistributor } from "../context";
import { toGoogleMapsUrl, toMailtoHref, toTelHref } from "../utils";

export function LocationsPage() {
  const { site, hours } = useDistributor();
  const photo = site.imagery.yard ?? site.imagery.delivery;

  return (
    <div className="pb-[var(--space)]">
      <header className="on-dark relative isolate overflow-hidden text-white">
        <Photo photo={photo} priority sizes="100vw" className="absolute inset-0 -z-20 block h-full w-full" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{ background: "linear-gradient(0deg, rgba(12,10,32,0.9) 0%, rgba(12,10,32,0.3) 70%, rgba(12,10,32,0.2) 100%)" }}
        />
        <div className="wrap flex min-h-[380px] flex-col justify-end pb-10 pt-24 sm:min-h-[440px]">
          <p className="eyebrow text-white/85">Locations and hours</p>
          <h1 className="display display-xl mt-4 max-w-[5.68em]">
            {site.locations.length} locations. <span className="text-accent">{site.shortRegion ?? site.regionServed}.</span>
          </h1>
        </div>
      </header>

      <div className="wrap">
        <p className="lede mt-10 max-w-2xl text-ink-2">
          {site.facts.staffSummary}. {site.facts.deliveryNote}.
        </p>

        <ul className="mt-10 grid grid-cols-1 border-t-[1.5px] border-ink lg:grid-cols-3">
          {site.locations.map((loc, idx) => (
            <li key={loc.id} className={`flex flex-col border-b border-line py-8 lg:border-b-0 lg:pr-8 ${idx > 0 ? "lg:border-l lg:pl-8" : ""}`}>
              <p className="eyebrow text-accent-ink">{loc.island}</p>
              <h2 className="display display-sm mt-3 text-ink">{loc.name}</h2>
              <p className="mono mt-2 text-[13px] uppercase tracking-[0.06em] text-ink-2">{loc.role}</p>
              <p className="mt-4 text-[15.5px] font-medium text-ink">{loc.address}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{loc.notes}</p>
              <div className="mt-auto flex flex-col gap-2 pt-6">
                <a href={toGoogleMapsUrl(loc.mapQuery)} target="_blank" rel="noopener noreferrer" className="btn btn-ink">
                  Open in Google Maps <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
                {loc.phone ? (
                  <a href={toTelHref(loc.phone)} className="btn btn-outline justify-start">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    <span className="mono text-[14px]">{loc.phone}</span>
                  </a>
                ) : null}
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

        <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-12">
          <section className="lg:col-span-6" aria-labelledby="loc-hours">
            <h2 id="loc-hours" className="eyebrow text-accent-ink">
              Hours · {site.timezoneLabel}
            </h2>
            <div className="mt-4">
              <HoursTable hours={hours} />
            </div>
          </section>
          <section className="lg:col-span-6" aria-labelledby="loc-supply">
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
