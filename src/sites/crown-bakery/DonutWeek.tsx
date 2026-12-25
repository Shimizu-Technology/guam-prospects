import { donutOn, holidayOn, nextShopDay, shortDate, weekday, type OrderClock } from "./order-clock";

/**
 * The next seven days as stripes off the side of the donut box: wide on the days a special donut
 * is made, narrow between them. It starts from today, or from tomorrow once the shop has closed.
 */
export function WeekStrip({ now }: { now: OrderClock }) {
  const first = nextShopDay(now);
  const days = Array.from({ length: 7 }, (_, i) => ({ day: first + i, made: donutOn(first + i) }));
  return (
    <ol className="cb-days" style={{ gridTemplateColumns: days.map(({ made }) => (made ? "var(--cb-wide)" : "var(--cb-thin)")).join(" ") }}>
      {days.map(({ day, made }) => {
        const when = day === now.today ? "Today" : shortDate(day);
        return (
          <li key={day} data-made={made ?? undefined} aria-current={day === now.today ? "date" : undefined}>
            {made ? (
              <>
                <span className="cb-day-made">{made}</span>
                <span className="cb-day-name">{when}</span>
                {holidayOn(day) && <span className="cb-day-note">{holidayOn(day)}, call first</span>}
              </>
            ) : (
              <span className="cb-day-off">
                <span className="cb-sr">{weekday(day)}: neither</span>
                <span aria-hidden="true">{weekday(day).slice(0, 3)}</span>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
