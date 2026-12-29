import { guamNow, type GuamNow } from "../../kit/guam-clock";
import { MONTHS } from "./months";

type Span = readonly [open: number, close: number];
const at = (h: number, m = 0) => h * 60 + m;

export interface Desk {
  id: "office" | "pickup";
  name: string;
  rows: readonly [days: string, hours: string][];
  weekday: Span;
  saturday: Span;
}

export const OFFICE: Desk = {
  id: "office",
  name: "Office",
  rows: [
    ["Monday to Friday", "7:00 am to 3:00 pm"],
    ["Saturday", "7:00 am to 12:00 pm"],
  ],
  weekday: [at(7), at(15)],
  saturday: [at(7), at(12)],
};

export const PICKUP: Desk = {
  id: "pickup",
  name: "Pick-up",
  rows: [
    ["Monday to Friday", "9:00 am to 2:30 pm"],
    ["Saturday", "9:00 am to 11:30 am"],
  ],
  weekday: [at(9), at(14, 30)],
  saturday: [at(9), at(11, 30)],
};

export interface Posted {
  date: string;
  name: string;
  /** 7 am to 12 pm. The others are closed all day. */
  half: boolean;
}
/** IDI's holiday calendar, whole: https://www.idiguam.com/holiday-hours, read December 27, 2026. It covers 2026 only. */
export const POSTED: Posted[] = [
  { date: "2026-01-01", name: "New Year’s Day", half: false },
  { date: "2026-02-09", name: "Super Bowl", half: false },
  { date: "2026-04-03", name: "Good Friday", half: true },
  { date: "2026-07-21", name: "Liberation Day", half: false },
  { date: "2026-09-07", name: "Labor Day", half: false },
  { date: "2026-11-26", name: "Thanksgiving", half: false },
  { date: "2026-12-08", name: "Santa Marian Kamalen", half: false },
  { date: "2026-12-24", name: "Christmas Eve", half: true },
  { date: "2026-12-25", name: "Christmas Day", half: false },
  { date: "2026-12-31", name: "New Year’s Eve", half: true },
];
const POSTED_YEAR = 2026;

/** Only what's still ahead. Past days drop off by themselves. */
export const comingUp = (today: string) => POSTED.filter((d) => d.date >= today);

export function longDate(date: string, year = false): string {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: year ? "numeric" : undefined, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}
const dayAndMonth = (monthDay: string) => new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`2028-${monthDay}T00:00:00Z`));

/** Days people ask about by name, with the date for the ones that never move. */
const DAYS: [RegExp, string, string?][] = [
  [/\bnew ?year(?:s|\s?s)? eve\b|\bnye\b/, "New Year’s Eve", "12-31"],
  [/\b(?:christmas|xmas) eve\b/, "Christmas Eve", "12-24"],
  [/\bnew ?years?\b/, "New Year’s Day", "01-01"],
  [/\bchristmas\b|\bxmas\b/, "Christmas Day", "12-25"],
  [/\bthanksgiving\b/, "Thanksgiving"],
  [/\bliberation day\b/, "Liberation Day", "07-21"],
  [/\bindependence day\b|\b(?:4th|fourth) of july\b/, "Independence Day", "07-04"],
  [/\blabor day\b/, "Labor Day"],
  [/\bmemorial day\b/, "Memorial Day"],
  [/\bveterans day\b/, "Veterans Day", "11-11"],
  [/\bgood friday\b/, "Good Friday"],
  [/\beaster\b/, "Easter"],
  [/\bsuper ?bowl\b/, "Super Bowl"],
  [/\b(?:santa marian? )?kamalen\b|\bimmaculate conception\b/, "Santa Marian Kamalen", "12-08"],
];
export const DAY_NAMES = new Set([...DAYS.map((d) => d[1]), ...POSTED.map((d) => d.name)]);
const MONTH = new RegExp(`\\b(${MONTHS})\\b\\.?`);
/** "December 25", "25 Dec", "12/25", with or without a year. */
function dateIn(text: string): string | undefined {
  const at = (m: string | undefined, d: string | undefined) => (Number(m) >= 1 && Number(m) <= 12 && Number(d) >= 1 && Number(d) <= 31 ? `${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` : undefined);
  const iso = /\b20\d\d-(\d\d?)-(\d\d?)\b/.exec(text) ?? /(?<![\d/])(\d\d?)[/](\d\d?)(?![\d/]*[a-z\d]*(?:oz|lb))(?=\D|$)/.exec(text);
  if (iso) return at(iso[1], iso[2]);
  const month = MONTH.exec(text);
  if (!month) return undefined;
  const n = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ").indexOf((month[1] ?? "").slice(0, 3)) + 1;
  const day = /^\s*(\d\d?)(?:st|nd|rd|th)?(?!\d)/.exec(text.slice(month.index + month[0].length)) ?? /(?<!\d)(\d\d?)(?:st|nd|rd|th)?\s+(?:of\s+)?$/.exec(text.slice(0, month.index));
  return at(String(n), day?.[1]);
}

export interface AskedDay {
  /** "Christmas Day", "January 5", or only a year. */
  name: string;
  /** What IDI's calendar gives for it. */
  posted?: Posted;
  /** They named the year. */
  dated: boolean;
  /** The year they'd need to call about: it isn't on the calendar, or this year's has gone by. */
  call?: number;
}
/** The day they asked about, matched on its whole date. A date outside the calendar's year is never answered from it. */
export function askedDay(typed: string, today: string): AskedDay | null {
  const text = typed.toLowerCase().replace(/['’‘`]/g, "");
  const said = /\b(20\d\d)\b/.exec(text)?.[1] ?? /(?<![\d/])\d\d?\/\d\d?\/(\d\d)(?!\d)/.exec(text)?.[1];
  const year = said === undefined ? undefined : Number(said) + (said.length === 2 ? 2000 : 0);
  const day = DAYS.find(([re]) => re.test(text));
  const date = day ? day[2] : dateIn(text);
  const thisYear = Number(today.slice(0, 4));
  if (!day && !date) return year !== undefined && year !== POSTED_YEAR ? { name: "", dated: true, call: year } : null;
  const posted = POSTED.find((d) => (day ? d.name === day[1] : d.date.endsWith(`-${date}`)));
  const name = posted?.name ?? day?.[1] ?? dayAndMonth(date as string);
  if (year !== undefined) return year !== POSTED_YEAR ? { name, dated: true, call: year } : posted ? { name, posted, dated: true } : day ? { name, dated: true, call: year } : null;
  // No year: they mean the next one.
  if (posted && posted.date >= today) return { name, posted, dated: false };
  if (posted) return { name, posted: thisYear === POSTED_YEAR ? posted : undefined, dated: false, call: `${thisYear}${posted.date.slice(4)}` >= today ? thisYear : thisYear + 1 };
  const next = date && `${thisYear}-${date}` < today ? thisYear + 1 : thisYear;
  return day || next !== POSTED_YEAR ? { name, dated: false, call: next } : null;
}

export function clock(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const past = minutes % 60 ? `:${String(minutes % 60).padStart(2, "0")}` : "";
  return `${((h + 11) % 12) + 1}${past} ${h < 12 ? "am" : "pm"}`;
}

/** The half days give office hours only, and New Year's Day of the next year isn't posted yet. */
const unsaid = (date: string) => (date.endsWith("-01-01") && !POSTED.some((d) => d.date === date)) || POSTED.some((d) => d.date === date && d.half);
const NEXT_WEEK = [0, 1, 2, 3, 4, 5, 6, 7];
const day = (now: GuamNow, step: number) => guamNow(Date.parse(`${now.date}T02:00:00Z`) + step * 86_400_000);

/** The next day someone could pick up, if IDI hasn't said when pick-up runs that day. Null when the usual hours hold. */
export function pickupUnsaid(now: GuamNow): { date: string; name: string } | null {
  for (const step of NEXT_WEEK) {
    const next = day(now, step);
    if (next.weekday === 0 || POSTED.some((d) => d.date === next.date && !d.half)) continue;
    const span = next.weekday === 6 ? PICKUP.saturday : PICKUP.weekday;
    if (unsaid(next.date)) return { date: next.date, name: POSTED.find((d) => d.date === next.date)?.name ?? "New Year’s Day" };
    if (step > 0 || now.minutes < span[1]) return null;
  }
  return null;
}

/** The pick-up window to plan for: today's until it has closed, then the next day's. Only asked when `pickupUnsaid` is null. */
export function nextPickup(now: GuamNow): { day: string; hours: string } {
  for (const step of NEXT_WEEK) {
    const next = day(now, step);
    if (next.weekday === 0 || POSTED.some((d) => d.date === next.date)) continue;
    const saturday = next.weekday === 6;
    if (step === 0 && now.minutes >= (saturday ? PICKUP.saturday : PICKUP.weekday)[1]) continue;
    const name = step === 0 ? "Today" : step === 1 ? "Tomorrow" : new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" }).format(new Date(`${next.date}T00:00:00Z`));
    return { day: name, hours: PICKUP.rows[saturday ? 1 : 0]?.[1] ?? "" };
  }
  return { day: PICKUP.rows[0]?.[0] ?? "", hours: PICKUP.rows[0]?.[1] ?? "" };
}

/** What a caller can expect right now. "Usually", because a closure may be posted later than this page. */
export function deskStatus(desk: Desk, now: GuamNow): { open: boolean | null; text: string } {
  const posted = POSTED.find((d) => d.date === now.date);
  if (posted && !posted.half) return { open: false, text: `Closed today, ${posted.name}` };
  if (posted) {
    // The posted half day gives one set of hours, 7 am to 12 pm. Outside them nobody is there; inside them it doesn't say when pick-up runs.
    const open = now.minutes >= at(7) && now.minutes < at(12);
    if (desk.id === "pickup" && now.minutes < at(12)) return { open: null, text: "Half day today. Call for pick-up times" };
    return { open, text: open ? "Open now, half day until 12 pm" : desk.id === "pickup" ? "Closed now. Today was a half day" : "Closed now. Half day today, 7 am to 12 pm" };
  }
  // Nothing is posted for January 1, so the page doesn't guess.
  if (now.date.endsWith("-01-01")) return { open: null, text: "It’s New Year’s Day. Call before you come" };
  const span = now.weekday === 0 ? null : now.weekday === 6 ? desk.saturday : desk.weekday;
  if (span && now.minutes >= span[0] && now.minutes < span[1]) return { open: true, text: `Usually open now, until ${clock(span[1])}` };
  if (span && now.minutes < span[0]) return { open: false, text: `Usually closed now, opens at ${clock(span[0])}` };
  // The next working day, skipping Sunday and any posted closure.
  for (const step of NEXT_WEEK.slice(1)) {
    const next = day(now, step);
    if (next.weekday === 0 || POSTED.some((d) => d.date === next.date && !d.half)) continue;
    if (unsaid(next.date)) {
      const name = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${next.date}T00:00:00Z`));
      if (desk.id === "pickup" || next.date.endsWith("-01-01")) return { open: false, text: `Usually closed now. Call for ${name} ${desk.id === "pickup" ? "pick-up times" : "hours"}` };
    }
    const opens = (next.weekday === 6 ? desk.saturday : desk.weekday)[0];
    const when = step === 1 ? "tomorrow" : new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" }).format(new Date(`${next.date}T00:00:00Z`));
    return { open: false, text: `Usually closed now, opens ${when} at ${clock(opens)}` };
  }
  return { open: false, text: "Usually closed now" };
}
