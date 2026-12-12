import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { UpdateStatus } from "../components/HomeSections";
import { useDistributor } from "../context";
import type { SiteUpdate } from "../types";
import { dateParts, referenceDate } from "../utils";

function DatedRow({ update, past = false }: { update: SiteUpdate; past?: boolean }) {
  const d = dateParts(update.date);
  return (
    <li className={`grid grid-cols-[4.75rem_minmax(0,1fr)] gap-x-4 border-b border-line py-4 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:items-center sm:gap-x-6 ${past ? "opacity-65" : ""}`}>
      <p className="row-span-2 font-mono leading-none text-ink sm:row-span-1">
        <span className="block text-[11.5px] tracking-[0.14em] text-ink-2">{d ? `${d.weekday.toUpperCase()} · ${d.month.toUpperCase()}` : ""}</span>
        <span className="mt-1 block font-display text-[2.4rem] font-black italic leading-none [font-stretch:115%] sm:text-[2.8rem]">{d?.day ?? "—"}</span>
      </p>
      <div className="min-w-0">
        <h3 className="font-display text-[1.25rem] font-extrabold italic leading-tight [font-stretch:110%] text-ink [overflow-wrap:anywhere] sm:text-[1.45rem]">
          {update.title}
        </h3>
        {update.note ? <p className="mt-1 text-[16px] leading-snug text-ink-2 [overflow-wrap:anywhere]">{update.note}</p> : null}
      </div>
      <div className="mt-2 sm:mt-0">
        <UpdateStatus status={update.status} />
      </div>
    </li>
  );
}

/** A dated updates feed: upcoming closures and half days, pre-order notices, then earlier dates. */
export function UpdatesPage() {
  const { site, basePath, updates, hours } = useDistributor();
  const page = site.updatesPage;
  if (!page) return null;

  const today = referenceDate(site);
  const notices = updates.filter((u) => !u.date);
  const upcoming = updates.filter((u) => u.date && u.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const earlier = updates.filter((u) => u.date && u.date < today).sort((a, b) => b.date.localeCompare(a.date));
  const asOf = dateParts(today);

  return (
    <div className="pb-[var(--space)]">
      <header className="on-dark bg-brand-deep text-white">
        <div className="wrap pb-10 pt-10 mid:pb-14 mid:pt-16">
          <p className="eyebrow flex items-center gap-3 text-signal">
            <span aria-hidden="true" className="speed-stripes h-3 w-7" />
            {page.eyebrow}
          </p>
          <h1 className="display display-xl mt-4 max-w-[11em]">{page.heading}</h1>
          <p className="lede mt-5 max-w-2xl text-white/80">{page.lede}</p>
          <p className="mt-6 font-mono text-[12.5px] tracking-[0.04em] text-white/60">
            {asOf ? `As of ${asOf.month} ${asOf.dayNumber}, ${asOf.year}` : null} · Office {hours[0]?.days} {hours[0]?.hours}
          </p>
        </div>
      </header>

      <div className="wrap grid grid-cols-1 gap-14 pt-12 wide:grid-cols-12">
        <section className="wide:col-span-7" aria-labelledby="upcoming-heading">
          <h2 id="upcoming-heading" className="eyebrow text-accent-ink">
            Coming up
          </h2>
          {upcoming.length === 0 ? (
            <p className="mt-3 border-t-[1.5px] border-ink pt-4 text-[16px] text-ink-2">No dated closures are posted.</p>
          ) : (
            <ul className="mt-3 border-t-[1.5px] border-ink">
              {upcoming.map((u) => (
                <DatedRow key={u.id} update={u} />
              ))}
            </ul>
          )}

          {earlier.length > 0 ? (
            <>
              <h2 className="eyebrow mt-12 text-ink-2">Earlier this season</h2>
              <ul className="mt-3 border-t border-line-strong">
                {earlier.map((u) => (
                  <DatedRow key={u.id} update={u} past />
                ))}
              </ul>
            </>
          ) : null}
        </section>

        <aside className="wide:col-span-5" aria-labelledby="notices-heading">
          <div className="bg-paper-2 px-5 py-6 sm:px-7">
            <h2 id="notices-heading" className="eyebrow text-accent-ink">
              Notices and pre-orders
            </h2>
            {notices.length === 0 ? (
              <p className="mt-3 text-[16px] text-ink-2">No notices or pre-orders right now.</p>
            ) : (
              <ul className="mt-3 border-t-[1.5px] border-ink">
                {notices.map((n) => (
                  <li key={n.id} className="border-b border-line py-4">
                    <UpdateStatus status={n.status} />
                    <h3 className="mt-2 font-display text-[1.3rem] font-extrabold italic leading-tight [font-stretch:110%] text-ink [overflow-wrap:anywhere]">
                      {n.title}
                    </h3>
                    {n.note ? <p className="mt-1 text-[16px] leading-snug text-ink-2 [overflow-wrap:anywhere]">{n.note}</p> : null}
                  </li>
                ))}
              </ul>
            )}
            <Link to={`${basePath}/contact`} className="btn btn-accent mt-6 w-full">
              Ask the sales desk <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-2">Staff post these from a phone.</p>
          <Link to={`${basePath}/admin`} className="link-arrow text-[15px] text-brand">
            Open the admin preview <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
