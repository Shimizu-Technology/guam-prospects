import { clockTime, CLOSES, CUTOFF, doors, holidayOn, holidayToday, nextDonut, nextShopDay, OPENS, shortDate, weekday, type OrderClock } from "./order-clock.ts";

/** Joins "by 2" and "at 6" so a line never ends between the two. */
const NB = "\u00a0";

/** "today", "tomorrow" or the weekday, counted from the real today. */
export const dayName = (day: number, today: number) => (day === today ? "today" : day === today + 1 ? "tomorrow" : weekday(day));
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** "Tomorrow is Christmas" */
export const holidayNote = (day: number, today: number) => `${capital(dayName(day, today))} is ${holidayOn(day)}`;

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

/** The first big holiday between two days, both counted. */
function holidayFrom(first: number, last: number): number | null {
  for (let day = first; day <= last; day++) if (holidayOn(day)) return day;
  return null;
}

/** The day an order is placed: today while the shop is open or about to be, tomorrow once it has closed. */
const placedOn = ({ today, phase }: OrderClock) => (phase === "after-close" ? today + 1 : today);

/** The first big holiday from the day the order is placed through the day it's picked up. */
export function breadHoliday(clock: OrderClock): number | null {
  return holidayFrom(placedOn(clock), clock.breadDay);
}

/** The first big holiday a cake could run into: from the day it's ordered through the days of notice it needs. */
export function cakeHoliday(clock: OrderClock, notice = 1): number | null {
  const placed = placedOn(clock);
  return holidayFrom(placed, placed + notice);
}

/** The day whose doors come next, when it's a big holiday: call before you count on the shelves. */
export function callDay(clock: OrderClock): number | null {
  const next = nextShopDay(clock);
  return holidayOn(next) ? next : null;
}

/** The bread rule at this hour, in one line. It closes every page that sells bread. */
export function closing(clock: OrderClock): string {
  if (breadHoliday(clock) !== null) return "Call to check pickup days.";
  const by = clock.orderDay === clock.today ? `${NB}2` : `${NB}2 tomorrow`;
  return `Order by${by} to be sure of bread${NB}${dayName(clock.breadDay, clock.today)}.`;
}

/** What the guarantee rests on. It stands beside every "be sure of bread". */
export const TERMS = "With a deposit. Artisan breads need two days.";
const COME_IN = "Or come in and see what’s on the shelves.";

/** What the page says first: the clock, the one thing to do about bread, and what's on the shelves. */
export function opening(clock: OrderClock): Opening {
  const { today, minutes, phase, breadDay } = clock;
  const time = clockTime(minutes);
  const state = doors(clock);
  const next = dayName(breadDay, today);
  const action = state === "closed" ? "breads" : "call";

  if (holidayToday(clock)) {
    return {
      kicker: `${time} on ${holidayOn(today)}`,
      headline: "Call before you come.",
      line: `The shop is open most holidays, 6${NB}am to 8${NB}pm.`,
      action: phase === "before-open" ? "breads" : "call",
    };
  }

  const holiday = holidayOn(today + 1) ? today + 1 : breadHoliday(clock);
  const kicker = state === "open" ? `${time}. Open until${NB}8.` : phase === "before-open" ? `${time}. Opens at${NB}6.` : holiday === today + 1 ? `${time}. Closed now.` : `${time}. Closed until 6${NB}am.`;
  if (holiday !== null) {
    // The night before, the first question is whether the shop opens at all.
    const come = phase === "after-close" && holiday === today + 1;
    return { kicker, headline: `${holidayNote(holiday, today)}. Call ${come ? "before you come" : "to check pickup days"}.`, line: come ? "The shop is open most holidays." : COME_IN, action };
  }

  const left = CUTOFF - minutes;
  const headline =
    phase === "after-close"
      ? `Order by${NB}2 tomorrow to be sure of bread ${next}.`
      : phase === "after-cutoff"
        ? `Too late to be sure of ${weekday(today + 1)}. Order for ${weekday(breadDay)}.`
        : left > 30
          ? `Order by${NB}2 to be sure of bread ${next}.`
          : left === 0
            ? `Last minute to be sure of bread ${next}.`
            : `${left} ${left === 1 ? "minute" : "minutes"} left to be sure of bread ${next}.`;
  return { kicker, headline, line: TERMS, action };
}

/** Whether a time tried on the slider has already gone by. */
export const isPast = (now: OrderClock, chosen: OrderClock) => chosen.today === now.today && chosen.minutes < now.minutes;

/** The same rule for a time chosen on the slider. `now` is the real time; `chosen` may be a later day. */
export function tryAt(now: OrderClock, chosen: OrderClock): Opening {
  const past = isPast(now, chosen);
  const day = chosen.today > now.today ? ` ${dayName(chosen.today, now.today)}` : "";
  const kicker = `${past ? "If you’d ordered" : "If you order"} at ${clockTime(chosen.minutes)}${day}`;
  const action = doors(now) === "closed" ? "breads" : "call";
  const holiday = breadHoliday(chosen);
  if (holiday !== null) {
    // The line above has just named the day, so it isn't "tomorrow" twice.
    return { kicker, headline: `${holiday === chosen.today ? `That’s ${holidayOn(holiday)}` : holidayNote(holiday, now.today)}. Call to check pickup days.`, line: "The shop is open most holidays.", action };
  }
  if (past) {
    const ahead = breadHoliday(now);
    return {
      kicker,
      headline: `You’d be sure of bread ${dayName(chosen.breadDay, now.today)}.`,
      line:
        ahead !== null
          ? `It’s ${clockTime(now.minutes)} now. ${holidayNote(ahead, now.today)}, so call to check pickup days.`
          : now.orderDay === now.today
          ? `Still time: order by${NB}2, with a deposit.`
          : `It’s ${clockTime(now.minutes)} now, so order by${NB}2 ${dayName(now.orderDay, now.today)} for ${weekday(now.breadDay)}.`,
      action,
    };
  }
  return {
    kicker,
    headline: `You’re sure of bread ${dayName(chosen.breadDay, now.today)}.`,
    line: chosen.orderDay > chosen.today ? `Past 2${NB}pm it’s a day later, with a deposit.` : `By${NB}2 with a deposit, it’s guaranteed.`,
    action,
  };
}

/** The ticket on a shelf: the day in large type, and what it depends on under it. */
export type Ticket = [day: string, condition: string];

const about = (holiday: number) => `${shortDate(holiday)} is ${holidayOn(holiday)}`;
const callFirst = (holiday: number): Ticket => ["Call first", about(holiday)];

/** While a time is being tried, every ticket depends on that time: "if ordered at 6:25 pm". */
function ifOrdered(now: OrderClock, shown: OrderClock): string {
  const time = clockTime(shown.minutes).replace(" ", NB);
  if (isPast(now, shown)) return `if you’d ordered at${NB}${time}`;
  return shown.today === now.today ? `if ordered at${NB}${time}` : `if ordered ${weekday(shown.today).slice(0, 3)}${NB}${time}`;
}

/** The guarantee. Which breads are out on a given day isn't published, so a ticket never promises that. */
export function breadTicket(now: OrderClock, shown: OrderClock): Ticket {
  const holiday = breadHoliday(shown);
  if (holiday !== null) return callFirst(holiday);
  const sure = `Guaranteed ${shortDate(shown.breadDay).replace(" ", NB)}`;
  if (shown !== now) return [sure, ifOrdered(now, shown)];
  const by = shown.orderDay === now.today ? "" : ` ${dayName(shown.orderDay, now.today)}`;
  return [sure, `order by${NB}2${by}`];
}

export interface Artisan {
  /** Two days after the day it's ordered. The bakery publishes no cutoff time for these. */
  day: number;
  holiday: number | null;
  /** After 2 pm the shop has to say whether two days is still enough. */
  check: boolean;
  line: string;
  ticket: Ticket;
}

/** Artisan bread is always counted two days from the day of the order, never three. */
export function artisan(now: OrderClock, shown: OrderClock = now): Artisan {
  const trying = shown !== now;
  const from = placedOn(shown);
  const day = from + 2;
  const holiday = holidayFrom(from, day);
  const check = shown.phase === "after-cutoff";
  const soonest = `Two days ahead, so ${weekday(day)} at the earliest.`;
  if (holiday !== null) {
    return { day, holiday, check, line: `${soonest} ${holiday === day ? `That’s ${holidayOn(day)}` : holidayNote(holiday, now.today)}, so call first.`, ticket: callFirst(holiday) };
  }
  if (check) {
    return {
      day,
      holiday,
      check,
      line: `${soonest} ${trying ? "That’s" : "It’s"} past${NB}2, so call to check.`,
      ticket: [`Earliest ${shortDate(day)}`, trying ? ifOrdered(now, shown) : "call to check"],
    };
  }
  const when = trying ? "then" : from > now.today ? "tomorrow" : shown.phase === "before-open" ? "today" : "now";
  return {
    day,
    holiday,
    check,
    line: isPast(now, shown) ? `Two days ahead: ordered then, ${weekday(day)} at the earliest.` : `Two days ahead: order ${when} for ${weekday(day)}.`,
    ticket: [`Earliest ${shortDate(day)}`, trying ? ifOrdered(now, shown) : `if ordered ${from === now.today ? "today" : "tomorrow"}`],
  };
}

/** The two days the slider offers: today and tomorrow, or the next two once the shop has closed. */
export function sliderDays(now: OrderClock): [number, number] {
  const first = placedOn(now);
  return [first, first + 1];
}

/** Where the thumb rests before anybody moves it: the real time today, opening time on any other day. */
export const sliderRest = (now: OrderClock, day: number): number => (day === now.today ? Math.min(CLOSES - 1, Math.max(OPENS, now.minutes)) : OPENS);

/**
 * The time each tab of the switch stands for. The first is the real time, which is no trial at all.
 * The second carries the time showing over to the next day, or starts at opening if that's past 2.
 */
export function switchTo(now: OrderClock, day: number, showing: number): { day: number; minutes: number } | null {
  return day === sliderDays(now)[0] ? null : { day, minutes: showing > CUTOFF ? OPENS : showing };
}

/** What the two sides of the 2 pm mark say. An order on or next to a big holiday is one to call about. */
export function sliderSides(day: number): [before: [string, string], after: [string, string]] {
  const side = (label: string, pickup: number): [string, string] =>
    holidayFrom(day, pickup) !== null ? [`${label}, for ${weekday(pickup)}`, "Call first"] : [`${label}, pick up`, weekday(pickup)];
  return [side("By 2 pm", day + 1), side("After 2", day + 2)];
}

/**
 * The donut heading. The two days are the usual ones, but which holidays the shop opens isn't
 * published, so on a big holiday or the day before one nothing is said to be made.
 */
export function donutHeadline(now: OrderClock): { headline: string; note: string } {
  const { name, day } = nextDonut(now);
  const holiday = holidayOn(day) ? day : day === now.today && holidayOn(day + 1) ? day + 1 : null;
  if (holiday !== null) {
    const when = day - now.today === 0 ? "today" : day - now.today === 1 ? "tomorrow" : `for ${holidayOn(holiday)}`;
    return { headline: `Usually ${name.toLowerCase()} on ${weekday(day)}s. Call first ${when}.`, note: `${holidayNote(holiday, now.today)}.` };
  }
  const ahead = day - now.today;
  return { headline: ahead === 0 ? `${name} is made today.` : ahead === 1 ? `${name} is made tomorrow.` : `${name} is next, on ${weekday(day)}.`, note: "" };
}
