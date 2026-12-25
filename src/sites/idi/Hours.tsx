import { comingUp, deskStatus, longDate, OFFICE, PICKUP, useGuamNow } from "./time";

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
