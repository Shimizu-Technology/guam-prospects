import { Clock, ExternalLink, Mail, MapPin, Phone, Ship, Truck } from "lucide-react";
import { useDistributor } from "../context";
import { toGoogleMapsUrl, toMailtoHref, toTelHref } from "../utils";

export function LocationsPage() {
  const { site, hours } = useDistributor();

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--dist-primary)]">
          Locations &amp; Hours
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--dist-navy)] sm:text-3xl">
          Three facilities serving Guam and Saipan.
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--dist-muted)] sm:text-base">
          {site.facts.staffSummary}. {site.facts.deliveryNote}, and walk-in customers are welcome at
          the Tamuning main office.
        </p>
      </div>

      {/* 3 Locations */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {site.locations.map((loc) => (
          <article
            key={loc.id}
            className="flex flex-col justify-between rounded-2xl border border-[var(--dist-border)] bg-white p-5 shadow-xs"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--dist-tint)] px-3 py-1 text-xs font-semibold text-[var(--dist-navy)]">
                <MapPin className="h-3.5 w-3.5 text-[var(--dist-primary)]" aria-hidden="true" />
                {loc.island}
              </span>
              <h2 className="mt-3 text-lg font-bold text-[var(--dist-navy)]">{loc.name}</h2>
              <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-[var(--dist-primary)]">
                {loc.role}
              </p>
              <p className="mt-3 text-sm font-medium text-[var(--dist-ink)]">{loc.address}</p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--dist-muted)]">{loc.notes}</p>
            </div>

            <div className="mt-5 flex flex-col gap-2 border-t border-[var(--dist-border)] pt-4">
              <a
                href={toGoogleMapsUrl(loc.mapQuery)}
                target="_blank"
                rel="noopener noreferrer"
                className="pressable inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--dist-navy)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--dist-primary)]"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>

              {loc.phone && (
                <a
                  href={toTelHref(loc.phone)}
                  className="pressable inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-4 py-2.5 text-sm font-semibold tabular-nums text-[var(--dist-ink)] hover:bg-[var(--dist-tint)]"
                >
                  <Phone className="h-4 w-4 shrink-0 text-[var(--dist-primary)]" aria-hidden="true" />
                  <span>{loc.phone}</span>
                </a>
              )}

              {loc.email && (
                <a
                  href={toMailtoHref(loc.email)}
                  className="pressable inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-4 py-2.5 text-sm font-medium text-[var(--dist-ink)] hover:bg-[var(--dist-tint)]"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[var(--dist-primary)]" aria-hidden="true" />
                  <span className="[overflow-wrap:anywhere]">{loc.email}</span>
                </a>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* Hours & Supply Chain Details */}
      <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-[var(--dist-border)] bg-white p-5 lg:col-span-6">
          <div className="flex items-center gap-2 text-[var(--dist-navy)]">
            <Clock className="h-5 w-5 text-[var(--dist-primary)]" aria-hidden="true" />
            <h2 className="text-base font-bold">Operating hours ({site.timezoneLabel})</h2>
          </div>
          <dl className="mt-4 divide-y divide-[var(--dist-border)] text-sm">
            {hours.map((row) => (
              <div key={row.days} className="flex items-center justify-between gap-4 py-2.5">
                <dt className="font-medium text-[var(--dist-muted)]">{row.days}</dt>
                <dd className="font-semibold tabular-nums text-[var(--dist-ink)]">{row.hours}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="rounded-2xl border border-[var(--dist-border)] bg-white p-5 lg:col-span-6">
          <div className="flex items-center gap-2 text-[var(--dist-navy)]">
            <Ship className="h-5 w-5 text-[var(--dist-primary)]" aria-hidden="true" />
            <h2 className="text-base font-bold">Delivery &amp; sourcing</h2>
          </div>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--dist-muted)]">
            <li className="flex items-start gap-2.5">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--dist-primary)]" aria-hidden="true" />
              <span>{site.facts.deliveryNote}.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--dist-primary)]" aria-hidden="true" />
              <span>{site.facts.walkInNote}.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Ship className="mt-0.5 h-4 w-4 shrink-0 text-[var(--dist-primary)]" aria-hidden="true" />
              <span>{site.facts.sourcingNote}</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
