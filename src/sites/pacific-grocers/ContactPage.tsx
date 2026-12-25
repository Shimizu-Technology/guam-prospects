import { Art } from "./Art";
import { makeOfficeAsk, type AskDraft } from "./ask";
import { BRANCHES, telHref } from "./data";
import { useWarehouseStatus } from "./hours";

/** Both offices keep one week: five long days, a short Saturday, and nothing on the shelf on Sunday. */
const WEEK = [
  { day: "Mon", full: "Monday", hours: "8–5", say: "8:00 am to 5:00 pm" },
  { day: "Tue", full: "Tuesday", hours: "8–5", say: "8:00 am to 5:00 pm" },
  { day: "Wed", full: "Wednesday", hours: "8–5", say: "8:00 am to 5:00 pm" },
  { day: "Thu", full: "Thursday", hours: "8–5", say: "8:00 am to 5:00 pm" },
  { day: "Fri", full: "Friday", hours: "8–5", say: "8:00 am to 5:00 pm" },
  { day: "Sat", full: "Saturday", hours: "8–12", say: "8:00 am to 12:00 pm" },
  { day: "Sun", full: "Sunday", hours: "Closed", say: "Closed" },
] as const;

export function ContactPage({ onAsk }: { onAsk: (draft: AskDraft) => void }) {
  const status = useWarehouseStatus();
  // Guam and Saipan share a clock, ten hours ahead of UTC all year.
  const today = (new Date(Date.now() + 36e6).getUTCDay() + 6) % 7;
  return (
    <>
      <section className="pg-head pg-head-week pg-wrap" aria-labelledby="pg-contact-title">
        <h1 id="pg-contact-title">Open six days, Saturday until noon</h1>
        <p>
          Guam and Saipan keep the same week. It’s {status.timeLabel} there now, and we’re <strong>{status.open ? "usually open" : "usually closed"}</strong>. {status.detail}. {status.holidayNote}
        </p>
      </section>

      <section className="pg-week" aria-label="Opening hours">
        <div className="pg-week-shelf">
          <Art name="week-wide" mobileName="week-phone" priority />
          <ol>
            {WEEK.map((d, i) => (
              <li key={d.day} data-day={i} data-today={i === today}>
                <span aria-hidden="true">
                  <b>{d.day}</b>
                  {d.hours}
                </span>
                <span className="pg-sr">
                  {d.full}: {d.say}
                  {i === today ? ", today" : ""}
                </span>
                {i === today && (
                  <em aria-hidden="true">Today</em>
                )}
              </li>
            ))}
          </ol>
        </div>
        <div className="pg-offices pg-wrap">
          {BRANCHES.map((b) => (
            <div key={b.id} className="pg-office">
              <h2>{b.island}</h2>
              <a className="pg-office-phone" href={telHref(b.primaryPhone)}>
                {b.primaryPhone}
              </a>
              <dl>
                <div>
                  <dt>{b.otherPhones.length > 1 ? "Other phones" : "Other phone"}</dt>
                  <dd>
                    {b.otherPhones.map((p) => (
                      <a key={p} href={telHref(p)}>
                        {p}
                      </a>
                    ))}
                  </dd>
                </div>
                <div>
                  <dt>Fax</dt>
                  <dd>{b.fax}</dd>
                </div>
                {b.street && (
                  <div>
                    <dt>Address</dt>
                    <dd>{b.street}</dd>
                  </div>
                )}
                {b.mailing && (
                  <div>
                    <dt>Mail</dt>
                    <dd>{b.mailing}</dd>
                  </div>
                )}
                {b.email && (
                  <div>
                    <dt>Email</dt>
                    <dd>
                      <a href={`mailto:${b.email}`}>{b.email}</a>
                    </dd>
                  </div>
                )}
              </dl>
              <button type="button" className="pg-btn" onClick={() => onAsk(makeOfficeAsk(b))}>
                {b.email ? "Ask" : "Call"} {b.island}
              </button>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
