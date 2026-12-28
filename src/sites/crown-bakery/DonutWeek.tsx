import { donutWeek, special } from "./opening";
import { shortDate, weekday, type OrderClock } from "./order-clock";

/** "Wed 30", with the number under the day on a small phone. */
const DayAndDate = ({ day }: { day: number }) =>
  shortDate(day)
    .split(" ")
    .map((part, i) => <span key={part}>{i > 0 ? ` ${part}` : part}</span>);

/**
 * The next seven days as stripes off the side of the donut box: wide on the days a special donut
 * is made, narrow between them. It starts from today, or from tomorrow once the shop has closed.
 * A donut their search says no to leaves its stripe, which stays in place. A big holiday and the day before it are marked, and a line under the strip says why.
 */
export function WeekStrip({ now, hidden = [] }: { now: OrderClock; hidden?: readonly string[] }) {
  const { days, lines } = donutWeek(now);
  // Today needs room for its own name, even with nothing special on.
  const width = (day: number, made: string | null, call: boolean) => (made ? "var(--cb-wide)" : day === now.today || call ? "minmax(var(--cb-named, 54px), 1fr)" : "var(--cb-thin)");
  return (
    <>
      <ol className="cb-days" style={{ gridTemplateColumns: days.map(({ day, made, call }) => width(day, made, call)).join(" ") }}>
        {days.map(({ day, made, call }) => {
          const today = day === now.today;
          return (
            <li key={day} data-made={made ?? undefined} data-call={call || undefined} aria-current={today ? "date" : undefined}>
              {made ? (
                <>
                  <span className={`cb-day-made ${hidden.includes(special(made)) ? "cb-unseen" : ""}`}>{made}</span>
                  <span className="cb-day-name">{today ? "Today" : <DayAndDate day={day} />}</span>
                </>
              ) : (
                <span className={today ? "cb-day-name" : "cb-day-off"}>
                  <span className="cb-sr">{today ? "Today" : weekday(day)}: neither</span>
                  <span aria-hidden="true">{today ? "Today" : call ? <DayAndDate day={day} /> : weekday(day).slice(0, 3)}</span>
                </span>
              )}
              {call && <span className="cb-day-note">Call first</span>}
            </li>
          );
        })}
      </ol>
      {lines.map((line) => (
        <p key={line} className="cb-wrap cb-days-line">
          {line}
        </p>
      ))}
    </>
  );
}
