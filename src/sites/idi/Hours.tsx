import type { ReactNode } from "react";
import { Link } from "react-router";
import { useGuamNow } from "../../kit/guam-clock";
import { HOME } from "./data";
import { askedDay, comingUp, DAY_NAMES, deskStatus, longDate, nextPickup, OFFICE, PICKUP, pickupUnsaid, type Posted } from "./time";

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

const hoursOn = (d: Posted) => (d.half ? "half day, 7 am to 12 pm" : "closed");

/** The usual hours, unless they asked about a certain day. What IDI's calendar gives for that date leads; for any other year they need to call. */
export function DesksFor({ typed, children }: { typed: string; children?: ReactNode }) {
  const day = askedDay(typed, useGuamNow().date);
  if (!day)
    return (
      <>
        {children}
        <Desks />
        <Holidays />
      </>
    );
  const { name, posted, call, dated } = day;
  const holiday = DAY_NAMES.has(name);
  const when = call === undefined ? "" : !name ? String(call) : `${name}${holiday ? " " : ", "}${call}`;
  return (
    <>
      {call !== undefined && <p className="unposted">Call Sales to confirm hours for {when}.</p>}
      {posted && (
        <p className={call === undefined ? "unposted" : undefined}>
          {call === undefined ? `${name}, ${longDate(posted.date, dated)}: ${hoursOn(posted)}.` : `In 2026, ${name} was ${longDate(posted.date)}: ${hoursOn(posted)}.`}
        </p>
      )}
      {posted?.half && call === undefined && <p>We haven&rsquo;t posted pick-up hours for {name}. Call Sales.</p>}
      {children}
      {!holiday && <Desks />}
      <Holidays />
    </>
  );
}

/** The next pick-up window, or a call first when it falls on a day IDI hasn't given pick-up hours for. */
export function PickupLead() {
  const now = useGuamNow();
  const unsaid = pickupUnsaid(now);
  const next = nextPickup(now);
  return unsaid ? (
    <>
      <h2>Picking up? Call first.</h2>
      <p>We don&rsquo;t have pick-up hours for {unsaid.name} on this page. Call Sales to confirm those, and where to collect your order.</p>
    </>
  ) : (
    <>
      <h2>Picking up?</h2>
      <p className="slip-window">
        {next.day}, usually <b>{next.hours}</b>
      </p>
      <p>The office opens earlier than pick-up. Call Sales to confirm where to collect your order.</p>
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
            {d.name}: {hoursOn(d)}
          </li>
        ))}
      </ul>
    </div>
  );
}
