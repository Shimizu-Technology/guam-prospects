import { ArrowRight, Phone } from "lucide-react";
import { Link } from "react-router";
import { DeskRow } from "../components/DeskRow";
import { DeskTable } from "../components/DeskTable";
import { HoursTable } from "../components/HoursTable";
import { useDistributor } from "../context";
import { hoursGroupsFor, toTelHref } from "../utils";

export function ContactPage() {
  const { site, basePath, desks, hours } = useDistributor();
  const everyDeskOnMainLine = desks.every((d) => !d.phone.trim() || toTelHref(d.phone) === site.primaryPhoneHref);

  return (
    <div className="pb-[var(--space)]">
      <header className="border-b-[1.5px] border-ink">
        <div className="wrap pb-8 pt-10 mid:pt-14">
          <p className="eyebrow text-accent-ink">Who handles what</p>
          <h1 className="display display-xl mt-4 max-w-[6.62em] text-ink">Reach the right desk first.</h1>
          <p className="lede mt-5 max-w-2xl text-ink-2">
            Each desk has its own inbox, so a produce question doesn&rsquo;t sit in the accounting queue. Only channels{" "}
            {site.shortName} publishes are listed.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
            <a href={site.primaryPhoneHref} className="btn btn-brand">
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span className="mono">{site.primaryPhone}</span>
            </a>
            <span className="font-mono text-[12.5px] tracking-[0.04em] text-ink-2">
              {everyDeskOnMainLine ? "Main line for every desk below" : "Main office line"}
            </span>
          </div>
        </div>
      </header>

      <div className="wrap">
        {site.deskLayout === "table" ? (
          <div className="mt-10">
            <DeskTable headingLevel="h2" />
          </div>
        ) : desks.length === 0 ? (
          <div className="border-b border-line py-12">
            <p className="display display-sm text-ink">No desks are listed right now.</p>
            <p className="mt-2 text-[15.5px] text-ink-2">
              Call the main office at{" "}
              <a href={site.primaryPhoneHref} className="mono inline-flex min-h-[44px] items-center text-brand underline underline-offset-4">
                {site.primaryPhone}
              </a>
              .
            </p>
          </div>
        ) : (
          desks.map((desk, idx) => <DeskRow key={desk.id} desk={desk} index={idx} headingLevel="h2" />)
        )}

        <div className="mt-14 grid grid-cols-1 gap-12 wide:grid-cols-12">
          <section className="wide:col-span-6" aria-labelledby="hours-heading">
            <h2 id="hours-heading" className="eyebrow text-accent-ink">
              Hours · {site.timezoneLabel}
            </h2>
            {site.hoursGroups ? (
              hoursGroupsFor(site, hours).map((group) => (
                <div key={group.id} className="mt-5">
                  <h3 className="display display-sm text-ink">{group.label}</h3>
                  <div className="mt-3">
                    <HoursTable hours={group.rows} />
                  </div>
                </div>
              ))
            ) : (
              <div className="mt-4">
                <HoursTable hours={hours} />
              </div>
            )}
          </section>

          <section className="wide:col-span-6" aria-labelledby="office-heading">
            <h2 id="office-heading" className="eyebrow text-accent-ink">
              {site.copy.officeHeading ?? "Main office and walk-in counter"}
            </h2>
            <p className="display display-sm mt-4 text-ink">{site.primaryAddress}</p>
            <p className="mt-2 text-[15.5px] text-ink-2">{site.facts.walkInNote}.</p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <Link to={`${basePath}/locations`} className="btn btn-outline">
                {site.locations.length === 1 ? "Hours and directions" : `All ${site.locations.length} locations`}{" "}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
