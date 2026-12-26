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

/** Today's published hours, and whether they have them open now. Guam is UTC+10 all year. */
export function openNow(now = new Date()): { day: string; hours: string; says: string[] } {
  const guam = new Date(now.getTime() + 10 * 3600_000);
  const day = guam.getUTCDay();
  const minute = guam.getUTCHours() * 60 + guam.getUTCMinutes();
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
