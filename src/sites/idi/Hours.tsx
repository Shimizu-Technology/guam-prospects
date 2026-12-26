import { useGuamNow } from "../../kit/guam-clock";
import { comingUp, deskStatus, longDate, OFFICE, PICKUP, pickupUnsaid } from "./time";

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
