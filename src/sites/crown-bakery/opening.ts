import { clockTime, CLOSES, CUTOFF, donutDays, doors, holidayOn, holidayToday, longDate, nextShopDay, OPENS, orderClockAt, shortDate, weekday, type OrderClock } from "./order-clock.ts";
import { rule, type Subject } from "./rules.ts";

/** Joins "by 2" and "at 6" so a line never ends between the two. */
const NB = "\u00a0";

export const BREAD: Subject = { lead: "next" };
const ARTISAN: Subject = { lead: "artisan" };
/** The two donuts with their own days. */
export const DAY_DONUTS: Subject[] = [
  { name: "Maple bacon", days: [0, 3] },
  { name: "Ube", days: [2, 4] },
];

/** "today", "tomorrow" or the weekday, counted from the real today. */
export const dayName = (day: number, today: number) => (day === today ? "today" : day === today + 1 ? "tomorrow" : weekday(day));
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** "Tomorrow is Christmas" */
export const holidayNote = (day: number, today: number) => `${day > today + 6 ? longDate(day) : capital(dayName(day, today))} is ${holidayOn(day)}`;

/** The doors in a few words. The night before a big holiday, opening at 6 isn't something to promise. */
export function doorsNote(now: OrderClock): string {
  const state = doors(now);
  if (state === "open") return "Open now, until 8 pm";
  if (state === "holiday") return `${holidayOn(now.today)} today: call first`;
  const next = nextShopDay(now);
  return holidayOn(next) ? `Closed now. ${holidayNote(next, now.today)}` : "Closed now, opens at 6 am";
}

export interface Opening {
  /** The time and the doors. */
  kicker: string;
  /** One thought. */
  headline: string;
  line: string;
  /** Lead with the phone only when somebody is likely to answer it. */
  action: "call" | "breads";
}

/** The first big holiday between a cake order and its pickup, as a 9-inch round. */
export const cakeHoliday = (at: OrderClock) => rule({ item: { page: "cakes" }, at }).holiday;

/** The first big holiday a bread order made at this time would run into. */
export const breadHoliday = (at: OrderClock) => rule({ item: BREAD, at }).holiday;

/** The day whose doors come next, when it's a big holiday: call before you count on the shelves. */
export function callDay(now: OrderClock): number | null {
  const next = nextShopDay(now);
  return holidayOn(next) ? next : null;
}

/** "Order by 2 tomorrow for Monday’s bread." The days are named from the real today, whatever time is being tried. */
function promiseLine(at: OrderClock, today: number): string {
  const { by, day } = rule({ item: BREAD, at }).promise!;
  return `Order by${NB}2${by === at.today && at.today === today ? "" : ` ${dayName(by, today)}`} for ${dayName(day, today)}’s bread.`;
}

/** The bread rule at this hour, in one line. It closes every page that sells bread. */
export const closing = (now: OrderClock) => (breadHoliday(now) === null ? promiseLine(now, now.today) : "Call to check pickup days.");

/** What the promise rests on. It stands beside every one. */
export const TERMS = "With a deposit, it’s guaranteed. Artisan breads take two days.";
const HOLIDAYS = "The shop is open most holidays.";

/** What the page says first: the clock, the bread they can have, and what to do about it. */
export function opening(now: OrderClock): Opening {
  const { today, minutes, phase } = now;
  const time = clockTime(minutes);
  const state = doors(now);
  const action = state === "closed" ? "breads" : "call";

  if (holidayToday(now)) {
    return { kicker: `${time} on ${holidayOn(today)}`, headline: "Call before you come.", line: `The shop is open most holidays, 6${NB}am to 8${NB}pm.`, action: phase === "before-open" ? "breads" : "call" };
  }
  const holiday = holidayOn(today + 1) ? today + 1 : breadHoliday(now);
  const kicker = state === "open" ? `${time}. Open until${NB}8.` : phase === "before-open" ? `${time}. Opens at${NB}6.` : holiday === today + 1 ? `${time}. Closed now.` : `${time}. Closed until 6${NB}am.`;
  if (holiday !== null) {
    // The night before, the first question is whether the shop opens at all.
    const come = phase === "after-close" && holiday === today + 1;
    return { kicker, headline: `${holidayNote(holiday, today)}. Call ${come ? "before you come" : "to check pickup days"}.`, line: come ? HOLIDAYS : "Or come in and see what’s on the shelves.", action };
  }
  const left = CUTOFF - minutes;
  if (state === "open" && left >= 0 && left <= 30) {
    return { kicker, headline: `${left === 0 ? "Last minute" : `${left} ${left === 1 ? "minute" : "minutes"} left`} to order tomorrow’s bread.`, line: TERMS, action };
  }
  return { kicker, headline: promiseLine(now, today), line: phase === "after-cutoff" ? `Today, most breads are in the shop until${NB}8.` : TERMS, action };
}

/** Whether a time tried on the slider has already gone by. */
export const isPast = (now: OrderClock, chosen: OrderClock) => chosen.today === now.today && chosen.minutes < now.minutes;

/** What the page would say at a time chosen on the slider. */
export function tryAt(now: OrderClock, chosen: OrderClock): Opening {
  const past = isPast(now, chosen);
  const kicker = `${past ? "If you’d ordered" : "If you order"} at ${clockTime(chosen.minutes)}${chosen.today > now.today ? ` ${dayName(chosen.today, now.today)}` : ""}`;
  const action = doors(now) === "closed" ? "breads" : "call";
  const holiday = breadHoliday(chosen);
  if (holiday !== null) {
    // The line above has just named the day, so it isn't "tomorrow" twice.
    return { kicker, headline: `${holiday === chosen.today ? `That’s ${holidayOn(holiday)}` : holidayNote(holiday, now.today)}. Call to check pickup days.`, line: HOLIDAYS, action };
  }
  const { promise, past2 } = rule({ item: BREAD, at: chosen });
  const gone = past && now.minutes > CUTOFF && !past2;
  if (gone) {
    const ahead = breadHoliday(now);
    return {
      kicker,
      headline: `By${NB}2, it was ${dayName(promise!.day, now.today)}’s bread.`,
      line: ahead === null ? `It’s ${clockTime(now.minutes)} now. ${promiseLine(now, now.today)}` : `It’s ${clockTime(now.minutes)} now. ${holidayNote(ahead, now.today)}, so call to check pickup days.`,
      action,
    };
  }
  return { kicker, headline: past2 ? `That’s past${NB}2. ${promiseLine(chosen, now.today)}` : promiseLine(chosen, now.today), line: TERMS, action };
}

/** The ticket on a shelf: the day in large type, and what it depends on under it. */
export type Ticket = [day: string, condition: string];
const callFirst = (holiday: number): Ticket => ["Call first", `${shortDate(holiday)} is ${holidayOn(holiday)}`];

/** The bakery's promise. Which breads are out on a given day isn't published, so a ticket never says that. */
export function breadTicket(now: OrderClock, shown: OrderClock): Ticket {
  const { holiday, promise } = rule({ item: BREAD, at: shown });
  if (holiday !== null) return callFirst(holiday);
  const gone = isPast(now, shown) && now.minutes > CUTOFF && promise!.by === now.today;
  const by = promise!.by === shown.today && shown.today === now.today ? "" : ` ${dayName(promise!.by, now.today)}`;
  return [`Guaranteed ${shortDate(promise!.day).replace(" ", NB)}`, gone ? `if ordered by${NB}2` : `order by${NB}2${by}`];
}

export interface Artisan {
  day: number;
  holiday: number | null;
  line: string;
  ticket: Ticket;
}

/** Artisan bread, always counted two days from the day of the order. */
export function artisan(now: OrderClock, shown: OrderClock = now): Artisan {
  const { placed, earliest, check, holiday } = rule({ item: ARTISAN, at: shown });
  const day = earliest!;
  const soonest = `Two days ahead, so ${weekday(day)} at the earliest.`;
  if (holiday !== null) {
    return { day, holiday, line: `${soonest} ${holiday === day ? `That’s ${holidayOn(day)}` : holidayNote(holiday, now.today)}, so call first.`, ticket: callFirst(holiday) };
  }
  const first = `Earliest ${shortDate(day)}`;
  if (check) return { day, holiday, line: `${soonest} ${shown === now ? "It’s" : "That’s"} past${NB}2, so call to check.`, ticket: [first, "call to check"] };
  if (isPast(now, shown)) return { day, holiday, line: `Two days ahead: ordered then, ${weekday(day)} at the earliest.`, ticket: [first, "if ordered then"] };
  const when = dayName(placed, now.today);
  return { day, holiday, line: `Two days ahead: order ${when} for ${weekday(day)}.`, ticket: [first, `if ordered ${when}`] };
}

/** The day on the slider: today, or tomorrow once the shop has closed. */
export const sliderDay = (now: OrderClock): number => nextShopDay(now);

/** Where the thumb rests before anybody moves it: the real time today, opening time tomorrow. */
export const sliderRest = (now: OrderClock): number => (sliderDay(now) === now.today ? Math.max(OPENS, now.minutes) : OPENS);

/** What the two sides of the 2 pm mark say. An order on or next to a big holiday is one to call about. */
export function sliderSides(day: number): [before: [string, string], after: [string, string]] {
  const side = (label: string, minutes: number): [string, string] => {
    const { holiday, promise } = rule({ item: BREAD, at: orderClockAt(day, minutes) });
    return holiday === null ? [`${label}, for`, weekday(promise!.day)] : [`${label}, for ${weekday(promise!.day)}`, "Call first"];
  };
  return [side("Order by 2 pm", CUTOFF), side("After 2", CLOSES - 1)];
}

/** Each of the next seven shop days, with the donut made on it. */
export function donutWeek(now: OrderClock): { day: number; made: string | null; note: string }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const day = nextShopDay(now) + i;
    const item = DAY_DONUTS.find((donut) => rule({ item: donut, day, at: now }).donut!.made);
    const near = item ? rule({ item, day, at: now }).donut!.holiday : null;
    return { day, made: item?.name ?? null, note: near !== null ? (holidayOn(day) ? `${holidayOn(day)}, call first` : "Call first") : "" };
  });
}

/**
 * The donut heading. The two days are the usual ones, but which holidays the shop opens isn't
 * published, so on a big holiday or the day before one nothing is said to be made.
 */
export function donutHeadline(now: OrderClock): { headline: string; note: string } {
  const { item, donut } = DAY_DONUTS.map((item) => ({ item, donut: rule({ item, at: now }).donut! })).sort((a, b) => a.donut.day - b.donut.day)[0]!;
  const { day, holiday } = donut;
  if (holiday !== null) {
    const when = day - now.today <= 1 ? dayName(day, now.today) : `for ${weekday(day)}`;
    return { headline: `Usually ${item.name!.toLowerCase()} on ${weekday(day)}s. Call first ${when}.`, note: `${holidayNote(holiday, now.today)}.` };
  }
  const ahead = day - now.today;
  return { headline: ahead <= 1 ? `${item.name} is made ${dayName(day, now.today)}.` : `${item.name} is next, on ${weekday(day)}.`, note: "" };
}

/** "Maple bacon donuts are made on Sunday and Wednesday, ube on Tuesday and Thursday." */
export const DONUT_DAYS = `Maple bacon donuts are made on ${donutDays(DAY_DONUTS[0]!.days!)}, ube on ${donutDays(DAY_DONUTS[1]!.days!)}.`;
