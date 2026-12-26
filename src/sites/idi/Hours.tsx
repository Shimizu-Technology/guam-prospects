import { Link } from "react-router";
import { useGuamNow } from "../../kit/guam-clock";
import { HOME } from "./data";
import { askedDay, comingUp, deskStatus, longDate, OFFICE, PICKUP, pickupUnsaid } from "./time";

/** Office and pick-up, each with what to expect right now on Guam's clock. */
export function Desks() {
  const now = useGuamNow();
  return (
    <div className="desks">
      {[OFFICE, PICKUP].map((desk) => {
        const status = deskStatus(desk, now);
        return (
          <div key={desk.id}>
            <h3>{desk.name}</h3>
            <p className="desk-now" data-open={status.open ?? "unknown"}>
              {status.text}.
            </p>
            <dl>
              {desk.rows.map(([days, hours]) => (
                <div key={days}>
                  <dt>{days}</dt>
                  <dd>{hours}</dd>
                </div>
              ))}
            </dl>
          </div>
        );
      })}
      <p className="desk-note">Guam time. Call ahead on holidays.</p>
    </div>
  );
}

/** Just what to expect right now, for the top of a phone. The full tables are further down. */
export function RightNow() {
  const now = useGuamNow();
  return (
    <dl className="right-now">
      {[OFFICE, PICKUP].map((desk) => {
        const status = deskStatus(desk, now);
        return (
          <div key={desk.id}>
            <dt>{desk.name}</dt>
            <dd data-open={status.open ?? "unknown"}>{status.text}.</dd>
          </div>
        );
      })}
    </dl>
  );
}

/** The usual hours, unless they asked about a holiday. A posted one leads; for any other they need to call. */
export function DesksFor({ typed }: { typed: string }) {
  const day = askedDay(typed, useGuamNow().date);
  if (!day)
    return (
      <>
        <Desks />
        <Holidays />
      </>
    );
  return (
    <>
      {day.posted ? <Holidays /> : null}
      <p className={day.posted ? undefined : "unposted"}>
        We haven&rsquo;t posted {day.posted && "pick-up "}hours for {day.name}. Call Sales.
      </p>
      {day.posted ? null : <Holidays />}
    </>
  );
}

/** "Come after 9", unless the next pick-up day is one IDI hasn't given pick-up hours for. */
export function PickupLead() {
  const unsaid = pickupUnsaid(useGuamNow());
  return unsaid ? (
    <>
      <h2>Picking up? Call first.</h2>
      <p>We don&rsquo;t have pick-up hours for {unsaid.name} on this page. Call Sales to confirm those, and where to collect your order.</p>
    </>
  ) : (
    <>
      <h2>Picking up? Come after 9.</h2>
      <p>The office opens at 7, but pick-up keeps its own hours. Call Sales to confirm where to collect your order.</p>
    </>
  );
}

/** One line under the rows, for an order that says it will be collected. */
export function PickupLine() {
  return (
    <p className="pickup-line">
      Pick-up: {PICKUP.rows.map(([days, hours]) => `${days}, ${hours}`).join(". ")}.{" "}
      <Link to={`${HOME}/contact`} className="go">
        All hours
      </Link>
    </p>
  );
}

/** Only days still to come. When none are left the list goes away. */
export function Holidays() {
  const now = useGuamNow();
  const days = comingUp(now.date);
  if (days.length === 0) return null;
  return (
    <div className="holidays">
      <h3>Coming up</h3>
      <ul>
        {days.map((d) => (
          <li key={d.date}>
            <b>{d.date === now.date ? "Today" : longDate(d.date)}</b>
            {d.name}: {d.half ? "half day, 7 am to 12 pm" : "closed"}
          </li>
        ))}
      </ul>
    </div>
  );
}
