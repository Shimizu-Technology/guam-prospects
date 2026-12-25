/**
 * When can bread be picked up? One place for the bakery's published rule:
 *  - bread orders with a deposit are taken up to 2 pm for pickup the next day
 *  - artisan breads are ordered two days ahead
 *  - the shop is open 6 am to 8 pm every day
 *
 * Every answer uses Guam's clock (UTC+10 all year, no daylight saving), whatever the
 * visitor's own device says. A day is a plain count of days since January 1, 1970.
 */
const GUAM_OFFSET_MS = 10 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const OPENS = 6 * 60;
export const CUTOFF = 14 * 60;
export const CLOSES = 20 * 60;

export type Phase = "before-open" | "before-cutoff" | "after-cutoff" | "after-close";

export interface OrderClock {
  /** Today on Guam. */
  today: number;
  /** Minutes since midnight on Guam. */
  minutes: number;
  phase: Phase;
  /** The day whose 2 pm cut-off counts for an order made now. */
  orderDay: number;
  /** Earliest pickup for everyday bread. */
  breadDay: number;
  /** Earliest pickup for artisan bread. */
  artisanDay: number;
}

export function orderClock(instant: Date): OrderClock {
  const local = instant.getTime() + GUAM_OFFSET_MS;
  const today = Math.floor(local / DAY_MS);
  return orderClockAt(today, Math.floor((local - today * DAY_MS) / 60_000));
}

/** The same answer for a chosen time of day, used by the slider. */
export function orderClockAt(today: number, minutes: number): OrderClock {
  const phase: Phase =
    minutes < OPENS ? "before-open" : minutes < CUTOFF ? "before-cutoff" : minutes < CLOSES ? "after-cutoff" : "after-close";
  const orderDay = minutes < CUTOFF ? today : today + 1;
  return { today, minutes, phase, orderDay, breadDay: orderDay + 1, artisanDay: orderDay + 2 };
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;

/** 0 is Sunday. January 1, 1970 was a Thursday. */
export function weekdayIndex(day: number): number {
  return (((day + 4) % 7) + 7) % 7;
}

export function weekday(day: number): string {
  return WEEKDAYS[weekdayIndex(day)]!;
}

/** "December 26", held together so a line never ends between the two. */
export function monthDay(day: number): string {
  const date = new Date(day * DAY_MS);
  return `${MONTHS[date.getUTCMonth()]}\u00a0${date.getUTCDate()}`;
}

/** "Saturday, December 26" */
export function longDate(day: number): string {
  return `${weekday(day)}, ${monthDay(day)}`;
}

/** "Sat 26" */
export function shortDate(day: number): string {
  return `${weekday(day).slice(0, 3)} ${new Date(day * DAY_MS).getUTCDate()}`;
}

/** "11:20 am" */
export function clockTime(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`;
}

/** "tomorrow" when it is, otherwise the weekday. */
export function relativeDay(day: number, today: number): string {
  return day === today + 1 ? "tomorrow" : weekday(day);
}
