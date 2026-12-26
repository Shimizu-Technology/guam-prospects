/**
 * The bakery's published bread rule, in one place:
 *  - most breads are sold in the shop, open 6 am to 8 pm every day
 *  - an order with a deposit by 2 pm guarantees bread for pickup the next day
 *  - artisan breads have to be ordered two days ahead, with no cutoff time given
 *    (see `artisan` in opening.ts)
 *
 * Every answer uses Guam's clock (UTC+10 all year, no daylight saving), whatever the
 * visitor's own device says. A day is a plain count of days since January 1, 1970.
 */
const GUAM_OFFSET_MS = 10 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const OPENS = 6 * 60;
/** An order at 2:00 on the dot still counts: "up to 2pm". */
export const CUTOFF = 14 * 60;
export const CLOSES = 20 * 60;
/** At 8:00 the doors are shut, so the last order on the five-minute slider is 7:55. */
export const LAST = CLOSES - 5;

export type Phase = "before-open" | "before-cutoff" | "after-cutoff" | "after-close";

export interface OrderClock {
  /** Today on Guam. */
  today: number;
  /** Minutes since midnight on Guam. */
  minutes: number;
  phase: Phase;
  /** The day whose 2 pm cut-off counts for an order made now. */
  orderDay: number;
  /** The day an order made now is guaranteed for. Most breads are also in the shop without one. */
  breadDay: number;
}

export function orderClock(instant: Date): OrderClock {
  const local = instant.getTime() + GUAM_OFFSET_MS;
  const today = Math.floor(local / DAY_MS);
  return orderClockAt(today, Math.floor((local - today * DAY_MS) / 60_000));
}

/** The same answer for a chosen time of day, used by the slider. */
export function orderClockAt(today: number, minutes: number): OrderClock {
  const phase: Phase =
    minutes < OPENS ? "before-open" : minutes <= CUTOFF ? "before-cutoff" : minutes < CLOSES ? "after-cutoff" : "after-close";
  const orderDay = minutes <= CUTOFF ? today : today + 1;
  return { today, minutes, phase, orderDay, breadDay: orderDay + 1 };
}

/** A time on the slider, which only reaches times the shop is open. */
export function sliderClock(day: number, minutes: number): OrderClock {
  return orderClockAt(day, Math.min(minutes, CLOSES - 1));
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

/** Whole days from January 1, 1970 to a date. */
const dayOf = (year: number, month: number, date: number) => Date.UTC(year, month - 1, date) / DAY_MS;

/** Easter Sunday, by the usual Gregorian reckoning. */
function easter(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return dayOf(year, Math.floor(n / 31), (n % 31) + 1);
}

/**
 * The shop is open "most holidays" and doesn't publish which. On and around these big ones the
 * page says to call first; it never says the shop is closed.
 */
export function holidayOn(day: number): string | null {
  const date = new Date(day * DAY_MS);
  const year = date.getUTCFullYear();
  const key = `${date.getUTCMonth() + 1}/${date.getUTCDate()}`;
  const fixed: Record<string, string> = { "1/1": "New Year’s Day", "7/4": "Independence Day", "7/21": "Liberation Day", "12/25": "Christmas" };
  if (fixed[key]) return fixed[key];
  if (day === easter(year)) return "Easter Sunday";
  const firstOfNovember = dayOf(year, 11, 1);
  const thanksgiving = firstOfNovember + ((4 - weekdayIndex(firstOfNovember) + 7) % 7) + 21;
  return day === thanksgiving ? "Thanksgiving" : null;
}

/** The next date like the one typed: "the 30th" is this month's or next month's, "12/30" this year's or next year's. */
export function dayNumber(today: number, date: number, month?: number): number | undefined {
  const from = new Date(today * DAY_MS);
  for (let step = 0; step < 14; step++) {
    const at = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + step, date));
    const day = at.getTime() / DAY_MS;
    if (at.getUTCDate() === date && day >= today && (month === undefined || at.getUTCMonth() + 1 === month)) return day;
  }
  return undefined;
}

/** Whether the doors are open, as far as the published hours can say. Before 6 and from 8 they're shut on any day. */
export function doors({ today, minutes }: OrderClock): "open" | "closed" | "holiday" {
  if (minutes < OPENS || minutes >= CLOSES) return "closed";
  return holidayOn(today) ? "holiday" : "open";
}

/** A big holiday that isn't over: at 5 am on Christmas, and at noon. */
export const holidayToday = ({ today, minutes }: OrderClock) => (minutes < CLOSES ? holidayOn(today) : null);

/** Today until the shop closes, then tomorrow. Donut days and the order slider start from here. */
export function nextShopDay({ today, minutes }: OrderClock): number {
  return minutes < CLOSES ? today : today + 1;
}

/** The two donuts with their own days: maple bacon on Sunday and Wednesday, ube on Tuesday and Thursday. */
export function donutOn(day: number): "Maple bacon" | "Ube" | null {
  const d = weekdayIndex(day);
  return d === 0 || d === 3 ? "Maple bacon" : d === 2 || d === 4 ? "Ube" : null;
}

/** The next one, counting today only while the shop can still sell it. */
export function nextDonut(clock: OrderClock): { name: "Maple bacon" | "Ube"; day: number } {
  for (let day = nextShopDay(clock); ; day++) {
    const name = donutOn(day);
    if (name) return { name, day };
  }
}
