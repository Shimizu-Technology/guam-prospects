import type { HoursRow } from "../types";

/** Hours as a dock schedule: days left, times right, hairlines between. */
export function HoursTable({ hours, onDark = false }: { hours: HoursRow[]; onDark?: boolean }) {
  return (
    <dl className={`border-t ${onDark ? "border-white/25" : "border-line-strong"}`}>
      {hours.map((row) => {
        const closed = /closed/i.test(row.hours);
        return (
          <div
            key={row.days}
            className={`flex items-baseline justify-between gap-4 border-b py-2.5 ${onDark ? "border-white/15" : "border-line"}`}
          >
            <dt className={onDark ? "text-white/80" : "text-ink-2"}>{row.days}</dt>
            <dd className={`mono text-right text-[14.5px] ${closed ? (onDark ? "text-white/55" : "text-ink-2") : onDark ? "text-white" : "text-ink"}`}>
              {row.hours}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
