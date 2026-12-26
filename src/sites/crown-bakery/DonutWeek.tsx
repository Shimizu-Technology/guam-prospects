import { donutOn, holidayOn, nextShopDay, shortDate, weekday, type OrderClock } from "./order-clock";

/**
 * The next seven days as stripes off the side of the donut box: wide on the days a special donut
 * is made, narrow between them. It starts from today, or from tomorrow once the shop has closed.
 */
export function WeekStrip({ now }: { now: OrderClock }) {
  const first = nextShopDay(now);
  const days = Array.from({ length: 7 }, (_, i) => ({ day: first + i, made: donutOn(first + i) }));
  // Today needs room for its own name, even with nothing special on.
  const width = (day: number, made: string | null) => (made ? "var(--cb-wide)" : day === now.today ? "minmax(54px, 1fr)" : "var(--cb-thin)");
  return (
    <ol className="cb-days" style={{ gridTemplateColumns: days.map(({ day, made }) => width(day, made)).join(" ") }}>
      {days.map(({ day, made }) => {
        const today = day === now.today;
        return (
          <li key={day} data-made={made ?? undefined} aria-current={today ? "date" : undefined}>
            {made ? (
              <>
                <span className="cb-day-made">{made}</span>
                <span className="cb-day-name">{today ? "Today" : shortDate(day)}</span>
                {holidayOn(day) && <span className="cb-day-note">{holidayOn(day)}, call first</span>}
              </>
            ) : (
              <span className={today ? "cb-day-name" : "cb-day-off"}>
                <span className="cb-sr">{today ? "Today" : weekday(day)}: neither</span>
                <span aria-hidden="true">{today ? "Today" : weekday(day).slice(0, 3)}</span>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
