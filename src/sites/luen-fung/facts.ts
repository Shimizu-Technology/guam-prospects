import type { GuamNow } from "../../kit/guam-clock";

/** Contact details and hours exactly as Luen Fung publishes them. */
export const BASE = "/luen-fung";
export const COMPANY = "Luen Fung Enterprises";
export const PHONE = "+1 671-646-7072";
export const TEL = "tel:+16716467072";
export const EMAIL = "main@luenfungent.com";
export const PRODUCE = "produce@luenfungent.com";
export const ADDRESS = ["177 Tun Juan Rivera Way", "Tamuning, GU 96913"] as const;
export const MAP =
  "https://www.google.com/maps/search/?api=1&query=177%20Tun%20Juan%20Rivera%20Way%20Tamuning%20GU%2096913";

export const EMAILS = [
  { label: "General", address: EMAIL },
  { label: "Retail sales", address: "sales@luenfungent.com" },
  { label: "Produce", address: PRODUCE },
  { label: "Accounting", address: "accounting@luenfungent.com" },
] as const;

/** The nine words painted on the side of their truck. They paint "House hold". Here it has its usual spelling. */
export const PAINTED = {
  seafood: "Seafood",
  beef: "Beef",
  poultry: "Poultry",
  pork: "Pork",
  produce: "Produce",
  dry: "Dry food & ice cream",
  household: "Household",
  personal: "Personal care",
  nonfood: "Non-food",
} as const;

/** Their three locations. Only its name is published for the one on Saipan. */
export const PLACES = [
  { name: "Tamuning main office", what: "General inquiries and purchases" },
  { name: "Harmon distribution center", what: "Franchise produce and ice cream" },
  { name: "Saipan location", what: "Luen Fung Enterprises (Saipan)" },
] as const;

export const HOURS = [
  { days: "Monday to Friday", time: "8:00 am to 5:00 pm" },
  { days: "Saturday", time: "8:00 am to 1:00 pm" },
  { days: "Sunday", time: "Closed" },
] as const;

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** When someone asked about coming by: today, tomorrow or a day of the week, and the time if they gave one, in minutes. */
export interface Day {
  on: "today" | "tomorrow" | number;
  at?: number;
}
const clock = (minutes: number) => `${((Math.floor(minutes / 60) + 11) % 12) + 1}${minutes % 60 ? `:${String(minutes % 60).padStart(2, "0")}` : ""}\u00a0${minutes < 720 ? "am" : "pm"}`;

/** Whether they're usually open then, and when they next are if not. */
export function daySays({ on, at }: Day, { weekday, minutes }: Pick<GuamNow, "weekday" | "minutes">): string {
  const day = on === "today" ? weekday : on === "tomorrow" ? (weekday + 1) % 7 : on;
  const name = DAYS[day] ?? "";
  const today = day === weekday && on !== "tomorrow";
  const next = day === 6 || day === 0 ? "Monday" : today ? "tomorrow" : (DAYS[day + 1] ?? "");
  if (day === 0) return `We’re closed on Sundays. We open ${on === "today" || on === "tomorrow" ? "Monday" : "Mondays"} at 8\u00a0am.`;
  const shuts = day === 6 ? 13 * 60 : 17 * 60;
  const when = on === "today" || today ? "today" : on === "tomorrow" ? "tomorrow" : name;
  if (at !== undefined && (at < 8 * 60 || at >= shuts)) return `We’re usually closed at ${clock(at)}. Usual hours ${when} are 8\u00a0am to ${clock(shuts)}.`;
  if (!today) return `We’re usually open ${when}, 8\u00a0am to ${clock(shuts)}.`;
  if (minutes >= shuts) return `We’re usually closed by now. We open ${next} at 8\u00a0am.`;
  if (minutes < 8 * 60) return `We’re usually closed now. We open today at 8\u00a0am.`;
  return `We’re usually open until ${clock(shuts)} today.`;
}

/** Today's published hours, and whether they have them open now, by the clock on Guam. */
export function openNow({ weekday: day, minutes: minute }: Pick<GuamNow, "weekday" | "minutes">): { day: string; hours: string; says: string[] } {
  const shuts = day === 0 ? 0 : day === 6 ? 13 * 60 : 17 * 60;
  const today = {
    day: `Today, ${DAYS[day] ?? ""}`,
    hours: (day === 0 ? HOURS[2] : day === 6 ? HOURS[1] : HOURS[0]).time,
  };
  if (minute >= 8 * 60 && minute < shuts) return { ...today, says: ["Usually open now"] };
  const later = day !== 0 && minute < 8 * 60;
  const next = later ? "today" : day === 6 || day === 0 ? "Monday" : day === 5 ? "Saturday" : "tomorrow";
  return { ...today, says: ["Usually closed now", `Opens ${next} at 8\u00a0am`] };
}
