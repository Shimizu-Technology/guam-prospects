import { clockTime, CUTOFF, donutDays, doors, holidayOn, holidayToday, LAST, longDate, nextShopDay, OPENS, orderClockAt, shortDate, weekday, weekdayIndex, type OrderClock } from "./order-clock.ts";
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
  /** The bread, whatever day it is. */
  headline: string;
  /** The deadline, right under it. Near a big holiday, to call. */
  rule: string;
  /** What it rests on, or the holiday. */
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

/** "Monday pickup: order bread by 2 pm Sunday." It leads with the day they'd collect it. */
function promiseLine(at: OrderClock, today: number): string {
  const { by, day } = rule({ item: BREAD, at }).promise!;
  return `${weekday(day)} pickup: order bread by 2${NB}pm ${by === today ? "today" : weekday(by)}.`;
}

/** The whole rule with its days in it, for the pages that explain it. */
export function promiseTerms(now: OrderClock): string {
  const { by, day } = rule({ item: BREAD, at: now }).promise!;
  return `${weekday(day)} pickup: order bread with a deposit by 2${NB}pm ${by === now.today ? "today" : weekday(by)}, and it’s guaranteed.`;
}

/** The bread rule at this hour, in one line. It closes every page that sells bread. */
export const closing = (now: OrderClock) => (breadHoliday(now) === null ? promiseLine(now, now.today) : "Call to check pickup days.");

/** What the promise rests on, after what needs no promise: anyone can walk in. */
export const TERMS = "Most varieties are in the shop. A deposit guarantees yours. Artisan takes two days.";
const HOLIDAYS = "The shop is open most holidays.";
/** Their own words: baked fresh daily, in Barrigada. */
export const HEADLINE = "Fresh bread, baked daily in Barrigada.";

/** What the page says first: the clock, the bread they can have, and what to do about it. */
export function opening(now: OrderClock): Opening {
  const { today, minutes, phase } = now;
  const time = clockTime(minutes).replace(" ", NB);
  const state = doors(now);
  const action = state === "closed" ? "breads" : "call";

  const headline = HEADLINE;
  if (holidayToday(now)) {
    return { kicker: `${time} on ${holidayOn(today)}`, headline, rule: "Call before you come.", line: `The shop is open most holidays, 6${NB}am to 8${NB}pm.`, action: phase === "before-open" ? "breads" : "call" };
  }
  const holiday = holidayOn(today + 1) ? today + 1 : breadHoliday(now);
  const kicker = state === "open" ? `${time}. Open until${NB}8.` : phase === "before-open" ? `${time}. Opens at${NB}6.` : holiday === today + 1 ? `${time}. Closed now.` : `${time}. Closed until 6${NB}am.`;
  if (holiday !== null) {
    // Two days before, the eve comes first, and a pickup that day is one to call about too.
    const eve = theDayBefore(holiday);
    const tomorrow = holiday === today + 2 && / Eve$/.test(eve) ? `Tomorrow is ${eve}, and ` : "";
    // The night before, the first question is whether the shop opens at all.
    const come = phase === "after-close" && holiday === today + 1;
    return { kicker, headline, rule: `Call ${come ? "before you come" : "to check pickup days"}.`, line: `${tomorrow}${holidayNote(holiday, today)}. ${HOLIDAYS}`, action };
  }
  const left = CUTOFF - minutes;
  if (state === "open" && left >= 0 && left <= 30) {
    return { kicker, headline, rule: `${left === 0 ? "Last minute" : `${left} ${left === 1 ? "minute" : "minutes"} left`} to order for ${weekday(today + 1)} pickup.`, line: TERMS, action };
  }
  return { kicker, headline, rule: promiseLine(now, today), line: TERMS, action };
}

/** Whether a time tried on the slider has already gone by. */
export const isPast = (now: OrderClock, chosen: OrderClock) => chosen.today === now.today && chosen.minutes < now.minutes;

/** What an order at the time on the slider would be for, in a line. */
export function tryAt(now: OrderClock, shown: OrderClock): string {
  const holiday = breadHoliday(shown);
  if (holiday !== null) return `${holidayNote(holiday, now.today)}. Call to check pickup days.`;
  const { promise, past2 } = rule({ item: BREAD, at: shown });
  if (isPast(now, shown) && now.minutes > CUTOFF && !past2) {
    const then = rule({ item: BREAD, at: now });
    return `Orders in by${NB}2 are for ${dayName(promise!.day, now.today)}. It’s ${clockTime(now.minutes).replace(" ", NB)} now, so ${then.holiday === null ? `yours is for ${weekday(then.promise!.day)}` : "call to check pickup days"}.`;
  }
  return `${past2 ? `That’s past${NB}2. ` : ""}${promiseLine(shown, now.today)}`;
}

/** The next order the bakery guarantees: when it's in by, and the days it's for. Any big holiday near it is passed over, because then it's a day to call about. */
export function nextPickup(now: OrderClock): { by: number; day: number; artisan: number | null } {
  let at = now;
  for (let on = now.today + 1; breadHoliday(at) !== null; on++) at = orderClockAt(on, OPENS);
  const { by, day } = rule({ item: BREAD, at }).promise!;
  const slow = rule({ item: ARTISAN, at: by === at.today ? at : orderClockAt(by, OPENS) });
  return { by, day, artisan: slow.holiday === null ? slow.earliest : null };
}

const everyTime = (day: number) => [OPENS, CUTOFF, LAST].map((minutes) => breadHoliday(orderClockAt(day, minutes)));
/** What the slider is for. Near a big holiday it starts on the first day that's clear of it, and says so. */
export function tryLine(now: OrderClock): string {
  const day = sliderDay(now);
  if (day === nextShopDay(now)) return "Slide it to see which day you’d pick up.";
  const near = everyTime(nextShopDay(now))[0]!;
  return `Order by 2${NB}pm ${weekday(day)}, pick up ${weekday(day + 1)}. Before that, call first: ${holidayNote(near, now.today).replace(/^To/, "to")}.`;
}

/** The ticket on a shelf: the day in large type, and what it depends on under it. */
export type Ticket = [day: string, condition: string];
/** The heading over the shelf says which holiday, once. */
const CALL_FIRST: Ticket = ["Call first", "to check your day"];

/** The bakery's promise. Which breads are out on a given day isn't published, so a ticket never says that. */
export function breadTicket(now: OrderClock, shown: OrderClock): Ticket {
  const { holiday, promise } = rule({ item: BREAD, at: shown });
  if (holiday !== null) return CALL_FIRST;
  const gone = isPast(now, shown) && now.minutes > CUTOFF && promise!.by === now.today;
  const by = promise!.by === shown.today && shown.today === now.today ? "" : ` ${dayName(promise!.by, now.today)}`;
  return [`Guaranteed ${shortDate(promise!.day).replace(" ", NB)}`, gone ? `if ordered by${NB}2` : `order by${NB}2${by}`];
}

/** "New Year’s Eve" */
const theDayBefore = (holiday: number) => {
  const name = holidayOn(holiday)!;
  return /^New Year/.test(name) ? "New Year’s Eve" : name === "Christmas" ? "Christmas Eve" : `the day before ${name}`;
};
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
    const why = holiday === day ? `it’s ${holidayOn(day)}` : holiday === day + 1 ? `it’s ${theDayBefore(holiday)}` : holidayNote(holiday, now.today).replace(/^To/, "to");
    return { day, holiday, line: `Earliest ${longDate(day)}. Call first, ${why}.`, ticket: ["Call first", `for ${shortDate(day).replace(" ", NB)}`] };
  }
  const first = `Earliest ${shortDate(day)}`;
  if (check) return { day, holiday, line: `${soonest} ${shown === now ? "It’s" : "That’s"} past${NB}2, so call to check.`, ticket: [first, "call to check"] };
  if (isPast(now, shown)) return { day, holiday, line: `Two days ahead: ordered then, ${weekday(day)} at the earliest.`, ticket: [first, "if ordered then"] };
  const when = dayName(placed, now.today);
  return { day, holiday, line: `Two days ahead: order ${when} for ${weekday(day)}.`, ticket: [first, `if ordered ${when}`] };
}

/** The artisan line for a page. Near a big holiday it gives the first day that's clear of it, the same one Home does. */
export function artisanLine(now: OrderClock): string {
  const { holiday, line } = artisan(now);
  if (holiday === null) return line;
  const clear = nextPickup(now).artisan;
  return `${holidayNote(holiday, now.today)}, so call first.${clear === null ? "" : ` After the holiday, the earliest is ${longDate(clear)}.`}`;
}

/** The day on the slider: today, or tomorrow once the shop has closed. When a big holiday gives every time that day the same answer, the first day clear of it. */
export function sliderDay(now: OrderClock): number {
  let day = nextShopDay(now);
  if (everyTime(day).some((holiday) => holiday === null)) return day;
  while (everyTime(day).some((holiday) => holiday !== null)) day++;
  return day;
}

/** Where the thumb rests before anybody moves it: the real time today, opening time tomorrow. */
export const sliderRest = (now: OrderClock): number => (sliderDay(now) === now.today ? Math.max(OPENS, now.minutes) : OPENS);

/** What an order at this time is for, in two words. */
export function pickupAt(at: OrderClock): string {
  const { holiday, promise } = rule({ item: BREAD, at });
  return holiday === null ? `${weekday(promise!.day)} pickup` : "Call first";
}

/**
 * Each of the next seven shop days, with the donut made on it. A big holiday and the day before it
 * are ones to call about, and a line under the strip says why.
 */
export function donutWeek(now: OrderClock): { days: { day: number; made: string | null; call: boolean }[]; lines: string[] } {
  const first = nextShopDay(now);
  const near = (day: number) => holidayOn(day) !== null || holidayOn(day + 1) !== null;
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = first + i;
    return { day, made: DAY_DONUTS.find((donut) => donut.days!.includes(weekdayIndex(day)))?.name ?? null, call: near(day) };
  });
  const holidays = Array.from({ length: 8 }, (_, i) => first + i).filter((day) => holidayOn(day));
  const lines = holidays.map((holiday) => {
    const call = [holiday - 1, holiday].filter((day) => days.some((cell) => cell.day === day));
    // One line on a phone. The strip above it has each date, and its own mark on every one of these days.
    const short = (day: number) => shortDate(day).split(" ")[0]!;
    return `${short(holiday)} is ${holidayOn(holiday)}: call first ${call.map(short).join(" and ")}.`;
  });
  return { days, lines };
}

/** The two donuts with their own days, by the name `picturesOf` gives them. */
export const special = (name: string): "ube" | "maple" => (/ube/i.test(name) ? "ube" : "maple");

/**
 * The donut heading. One their search says no to isn't in it. The two days are the usual ones, but which holidays the shop opens isn't
 * published, so on a big holiday or the day before one nothing is said to be made.
 */
export function donutHeadline(now: OrderClock, refused: readonly string[] = []): string {
  const left = DAY_DONUTS.filter(({ name }) => !refused.includes(special(name!)));
  if (left.length === 0) return "Donuts.";
  const { item, donut } = left.map((item) => ({ item, donut: rule({ item, at: now }).donut! })).sort((a, b) => a.donut.day - b.donut.day)[0]!;
  const { day, holiday } = donut;
  const ahead = day - now.today;
  if (holiday !== null) return `Usually ${item.name!.toLowerCase()} on ${weekday(day)}s. Call first ${ahead <= 1 ? dayName(day, now.today) : `for ${weekday(day)}`}.`;
  return ahead <= 1 ? `${item.name} is made ${dayName(day, now.today)}.` : `${item.name} is next, on ${weekday(day)}.`;
}

/** "Maple bacon donuts are made on Sunday and Wednesday, ube on Tuesday and Thursday." */
export const DONUT_DAYS = `Maple bacon donuts are made on ${donutDays(DAY_DONUTS[0]!.days!)}, ube on ${donutDays(DAY_DONUTS[1]!.days!)}.`;
