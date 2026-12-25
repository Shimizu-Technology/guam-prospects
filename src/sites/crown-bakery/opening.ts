import { clockTime, CLOSES, CUTOFF, doors, holidayOn, OPENS, shortDate, weekday, type OrderClock } from "./order-clock.ts";

/** Joins "by 2" and "at 6" so a line never ends between the two. */
const NB = "\u00a0";

/** "today", "tomorrow" or the weekday, counted from the real today. */
export const dayName = (day: number, today: number) => (day === today ? "today" : day === today + 1 ? "tomorrow" : weekday(day));
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** "Tomorrow is Christmas" */
export const holidayNote = (day: number, today: number) => `${capital(dayName(day, today))} is ${holidayOn(day)}`;

export interface Opening {
  /** The time and the doors. */
  kicker: string;
  /** One thought. */
  headline: string;
  line: string;
  /** Lead with the phone only when somebody is likely to answer it. */
  action: "call" | "breads";
}

/** The first big holiday from the day an order counts through the day it's picked up. */
export function breadHoliday({ orderDay, breadDay }: OrderClock): number | null {
  return [orderDay, breadDay].find((day) => holidayOn(day)) ?? null;
}

const IN_SHOP = "Most breads are in the shop now.";

/** What the page says first: the clock, the one thing to do about bread, and what's on the shelves. */
export function opening(clock: OrderClock): Opening {
  const { today, minutes, phase, breadDay } = clock;
  const time = clockTime(minutes);
  const state = doors(clock);
  const next = dayName(breadDay, today);
  const action = state === "closed" ? "breads" : "call";

  if (state === "holiday") {
    return {
      kicker: `${time} on ${holidayOn(today)}`,
      headline: "Call before you come.",
      line: "The shop is open most holidays, 6 am to 8 pm.",
      action: phase === "before-open" ? "breads" : "call",
    };
  }

  const holiday = holidayOn(today + 1) ? today + 1 : breadHoliday(clock);
  const kicker = state === "open" ? `${time}. Open until${NB}8.` : phase === "before-open" ? `${time}. Opens at${NB}6.` : holiday === today + 1 ? `${time}. Closed now.` : `${time}. Closed until 6${NB}am.`;
  const line = state === "open" ? IN_SHOP : "Most breads are in the shop every day.";
  if (holiday !== null) {
    // The night before, the first question is whether the shop opens at all.
    const come = phase === "after-close" && holiday === today + 1;
    return { kicker, headline: `${holidayNote(holiday, today)}. Call before you ${come ? "come" : "order"}.`, line, action };
  }

  const left = CUTOFF - minutes;
  const headline =
    phase === "after-close"
      ? `Order by${NB}2 tomorrow for bread ${next}.`
      : phase === "after-cutoff"
        ? `Order now for bread ${next}.`
        : left > 30
          ? `Order by${NB}2 for bread ${next}.`
          : left === 0
            ? "Last minute to order for tomorrow."
            : `${left} ${left === 1 ? "minute" : "minutes"} left to order for tomorrow.`;
  return { kicker, headline, line, action };
}

/** The same rule for a time chosen on the slider. `now` is the real time; `chosen` may be tomorrow. */
export function tryAt(now: OrderClock, chosen: OrderClock): Opening {
  const kicker = `If you order at ${clockTime(chosen.minutes)}${chosen.today > now.today ? " tomorrow" : ""}`;
  const action = doors(now) === "closed" ? "breads" : "call";
  const holiday = breadHoliday(chosen);
  if (holiday !== null) {
    return { kicker, headline: `${holidayNote(holiday, now.today)}. Call before you order.`, line: "The shop is open most holidays.", action };
  }
  return {
    kicker,
    headline: `Pick up your bread ${dayName(chosen.breadDay, now.today)}.`,
    line: chosen.orderDay > chosen.today ? `Past the 2${NB}pm cutoff, it’s a day later.` : `By${NB}2 with a deposit, it’s guaranteed.`,
    action,
  };
}

/** The ticket on a shelf: the day in large type, and what it depends on under it. */
export type Ticket = [day: string, condition: string];

export function breadTicket(now: OrderClock, shown: OrderClock): Ticket {
  const holiday = breadHoliday(shown);
  if (holiday !== null) return ["Call first", `${shortDate(holiday)} is ${holidayOn(holiday)}`];
  const by = shown.orderDay === now.today ? "" : ` ${dayName(shown.orderDay, now.today)}`;
  return [`Ready ${shortDate(shown.breadDay)}`, `if ordered by${NB}2${by}`];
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
  const from = shown.phase === "after-close" ? shown.today + 1 : shown.today;
  const day = from + 2;
  const holiday = [from, from + 1, day].find((d) => holidayOn(d)) ?? null;
  const check = shown.phase === "after-cutoff";
  const soonest = `Two days ahead, so ${weekday(day)} at the earliest.`;
  if (holiday !== null) {
    return {
      day,
      holiday,
      check,
      line: `${soonest} ${holiday === day ? `That’s ${holidayOn(day)}` : holidayNote(holiday, now.today)}, so call first.`,
      ticket: ["Call first", `${shortDate(holiday)} is ${holidayOn(holiday)}`],
    };
  }
  if (check) {
    return { day, holiday, check, line: `${soonest} ${trying ? "That’s" : "It’s"} past${NB}2, so call to check.`, ticket: [`From ${shortDate(day)}`, "call to check"] };
  }
  const when = from === now.today ? (shown.phase === "before-open" ? "today" : trying ? "then" : "now") : "tomorrow";
  return { day, holiday, check, line: `Two days ahead: order ${when} for ${weekday(day)}.`, ticket: [`Ready ${shortDate(day)}`, `if ordered ${from === now.today ? "today" : "tomorrow"}`] };
}

/** The day the slider opens on: today for as long as the shop is open, then tomorrow. */
export function sliderDay({ today, minutes }: OrderClock): number {
  return minutes < CLOSES ? today : today + 1;
}

/** The earliest time the slider offers on a day: this minute if the shop is open, otherwise opening time. */
export function sliderStart(now: OrderClock, day: number): number {
  return day > now.today ? OPENS : Math.max(OPENS, now.minutes);
}

/** What the two sides of the 2 pm mark say. */
export function sliderSides(day: number): [before: [string, string], after: [string, string]] {
  const side = (label: string, orderDay: number): [string, string] =>
    holidayOn(orderDay) || holidayOn(orderDay + 1) ? [`${label}, for ${weekday(orderDay + 1)}`, "Call first"] : [`${label}, pick up`, weekday(orderDay + 1)];
  return [side("By 2 pm", day), side("After 2", day + 1)];
}
