import { useEffect, useState } from "react";

/** Guam keeps UTC+10 all year, so its clock is a fixed step from any visitor's. */
export interface GuamNow {
  /** 2026-12-31 */
  date: string;
  weekday: number;
  minutes: number;
}

export function guamNow(at = Date.now()): GuamNow {
  const d = new Date(at + 10 * 3600_000);
  return { date: d.toISOString().slice(0, 10), weekday: d.getUTCDay(), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

export function useGuamNow(): GuamNow {
  const [now, setNow] = useState(guamNow);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(guamNow()), 20_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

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

/** The days IDI has posted. Past ones drop off by themselves (see `comingUp`). */
const POSTED = [
  { date: "2026-12-24", name: "Christmas Eve", half: true },
  { date: "2026-12-25", name: "Christmas Day", half: false },
  { date: "2026-12-31", name: "New Year’s Eve", half: true },
];

export const comingUp = (today: string) => POSTED.filter((d) => d.date >= today);

export function longDate(date: string): string {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

export function clock(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const past = minutes % 60 ? `:${String(minutes % 60).padStart(2, "0")}` : "";
  return `${((h + 11) % 12) + 1}${past} ${h < 12 ? "am" : "pm"}`;
}

/** The one half day still to come gives office hours only. New Year's Day isn't posted at all. */
const unsaid = (date: string) => date.endsWith("-01-01") || POSTED.some((d) => d.date === date && d.half);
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
