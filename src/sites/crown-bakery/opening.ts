import { clockTime, doors, CUTOFF, holidayOn, longDate, OPENS, weekday, type OrderClock } from "./order-clock.ts";

export interface Opening {
  /** The headline. `day` is the part of it set heavier. */
  sentence: string;
  day: string;
  terms: string;
  /** Closing time, for screens too narrow to show it on the sign. Left out when the sentence has it. */
  hours?: string;
  /** Lead with the phone only when somebody is likely to answer it. */
  action: "call" | "breads";
}

/** Joins "by 2" and "at 6" so a line never ends between the two. */
const NB = "\u00a0";

const dayName = (day: number, today: number) => (day === today ? "today" : day === today + 1 ? "tomorrow" : weekday(day));
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/**
 * What the page says first. Most breads are in the shop while it's open; an order by 2 pm makes
 * sure of one the next day. Near a big holiday it says to call, because the shop doesn't
 * publish which ones it closes.
 */
export function opening(clock: OrderClock): Opening {
  const { today, phase, breadDay } = clock;
  const time = `It’s ${clockTime(clock.minutes)}`;
  const state = doors(clock);
  const action = state === "closed" ? "breads" : "call";
  const next = dayName(breadDay, today);

  if (state === "holiday") {
    return {
      sentence: `${time} on ${holidayOn(today)}. Call before you come.`,
      day: "Call before you come.",
      terms: `The shop is open most holidays, 6 am to 8 pm, so check today first. An order now would be for pickup on ${longDate(breadDay)}.`,
      action: phase === "before-open" ? "breads" : "call",
    };
  }

  const start = state === "open" ? `Most breads are in the shop${phase === "after-cutoff" ? ` until${NB}8` : ""}.` : `The shop opens at${NB}6.`;
  // The night before a holiday the first question is whether the shop opens at all.
  if (phase === "after-close" && holidayOn(today + 1)) {
    return {
      sentence: `${time}. Tomorrow is ${holidayOn(today + 1)}, so call before you come.`,
      day: "call before you come.",
      terms: "The shop is open most holidays, 6 am to 8 pm. Check that tomorrow is one of them.",
      action,
    };
  }
  const near = holidayOn(today + 1) ? today + 1 : holidayOn(breadDay) ? breadDay : null;
  if (near !== null) {
    return {
      sentence: `${time}. ${start} ${capital(dayName(near, today))} is ${holidayOn(near)}, so call before you order.`,
      day: "call before you order.",
      terms: `The shop is open most holidays. An order ${phase === "after-close" ? "by 2 pm tomorrow" : "now"} would be for pickup on ${longDate(breadDay)}, so ask about ${near === breadDay ? "that day" : dayName(near, today)} first.`,
      action,
    };
  }

  const when = phase === "after-cutoff" ? "Order now" : phase === "after-close" ? `Order by${NB}2 tomorrow` : `Order by${NB}2`;
  return {
    sentence: `${time}. ${start} ${when} to be sure of yours ${next}.`,
    day: `${next}.`,
    terms:
      state === "open"
        ? `An order with a deposit guarantees yours for pickup on ${longDate(breadDay)}.`
        : `Most breads are in the shop daily. An order with a deposit guarantees yours for pickup on ${longDate(breadDay)}.`,
    hours: phase === "before-cutoff" ? "Open until 8 pm." : undefined,
    action,
  };
}

/** The same rule for a time chosen on the slider. `now` is the real time; `chosen` may be tomorrow. */
export function tryAt(now: OrderClock, chosen: OrderClock): Opening {
  const time = clockTime(chosen.minutes);
  const tomorrow = chosen.today > now.today ? " tomorrow" : "";
  const next = dayName(chosen.breadDay, now.today);
  const holiday = holidayOn(chosen.breadDay);
  const action = doors(now) === "closed" ? "breads" : "call";
  const that = holidayOn(chosen.today);
  if (that) {
    return {
      sentence: `Order at ${time} on ${that}? Check the shop is open first.`,
      day: "Check the shop is open first.",
      terms: `It’s open most holidays. If it is, that order would be for pickup on ${longDate(chosen.breadDay)}.`,
      action,
    };
  }
  if (holiday) {
    return {
      sentence: `Order at ${time}${tomorrow} for ${next}? That’s ${holiday}, so call first.`,
      day: "call first.",
      terms: `The shop is open most holidays. Ask about ${longDate(chosen.breadDay)} before you count on it.`,
      action,
    };
  }
  return {
    sentence: `Order at ${time}${tomorrow} to be sure of yours ${next}.`,
    day: `${next}.`,
    terms: `An order with a deposit guarantees yours for pickup on ${longDate(chosen.breadDay)}.`,
    action,
  };
}

/**
 * The day the slider covers. Once 2 pm has gone, nothing left of today changes the answer, so it
 * moves on to tomorrow. Either way every time on it is still to come.
 */
export function sliderDay({ today, minutes }: OrderClock): number {
  return minutes < CUTOFF ? today : today + 1;
}

/** The earliest time the slider offers: this minute if the shop is open, otherwise opening time. */
export function sliderStart(now: OrderClock): number {
  return sliderDay(now) > now.today ? OPENS : Math.max(OPENS, now.minutes);
}
