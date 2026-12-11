import { Clock, MapPin, Phone } from "lucide-react";
import { Link } from "react-router";
import { DeskCard } from "../components/DeskCard";
import { useDistributor } from "../context";

export function ContactPage() {
  const { site, basePath, desks, hours } = useDistributor();

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--dist-primary)]">
          Who to contact for what
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--dist-navy)] sm:text-3xl">
          Reach the right desk on the first try.
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--dist-muted)] sm:text-base">
          Choose the desk that handles your order or question so you do not get bounced between
          lines or repeat your account details. Only officially published channels are shown.
        </p>
      </div>

      {/* Desk cards */}
      {desks.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[var(--dist-border)] bg-white p-8 text-center">
          <p className="text-base font-bold text-[var(--dist-navy)]">No contact desks listed</p>
          <p className="mt-1.5 text-sm text-[var(--dist-muted)]">
            Call the Tamuning main office directly at{" "}
            <a href={site.primaryPhoneHref} className="font-semibold text-[var(--dist-primary)] underline">
              {site.primaryPhone}
            </a>
            .
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {desks.map((desk) => (
            <DeskCard key={desk.id} desk={desk} />
          ))}
        </div>
      )}

      {/* Operating hours + main office bar */}
      <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-[var(--dist-border)] bg-white p-5 lg:col-span-7">
          <div className="flex items-center gap-2 text-[var(--dist-navy)]">
            <Clock className="h-5 w-5 text-[var(--dist-primary)]" aria-hidden="true" />
            <h2 className="text-base font-bold">
              Operating hours ({site.timezoneLabel})
            </h2>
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

        <div className="flex flex-col justify-between rounded-2xl border border-[var(--dist-border)] bg-white p-5 lg:col-span-5">
          <div>
            <div className="flex items-center gap-2 text-[var(--dist-navy)]">
              <MapPin className="h-5 w-5 text-[var(--dist-primary)]" aria-hidden="true" />
              <h2 className="text-base font-bold">Main office &amp; walk-in counter</h2>
            </div>
            <p className="mt-3 text-sm font-semibold text-[var(--dist-ink)]">
              {site.primaryAddress}
            </p>
            <p className="mt-1 text-sm text-[var(--dist-muted)]">{site.facts.walkInNote}.</p>
          </div>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <a
              href={site.primaryPhoneHref}
              className="pressable inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--dist-navy)] px-4 py-2.5 text-sm font-semibold tabular-nums text-white hover:bg-[var(--dist-primary)]"
            >
              <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{site.primaryPhone}</span>
            </a>
            <Link
              to={`${basePath}/locations`}
              className="pressable inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-4 py-2.5 text-sm font-semibold text-[var(--dist-navy)] hover:bg-[var(--dist-tint)]"
            >
              All 3 locations
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
