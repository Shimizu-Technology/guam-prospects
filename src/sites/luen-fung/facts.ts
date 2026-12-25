/** Contact details and hours exactly as Luen Fung publishes them. */
export const BASE = "/luen-fung";
export const COMPANY = "Luen Fung Enterprises";
export const PHONE = "+1 671-646-7072";
export const TEL = "tel:+16716467072";
export const EMAIL = "main@luenfungent.com";
export const ADDRESS = ["177 Tun Juan Rivera Way", "Tamuning, GU 96913"] as const;
export const MAP = "https://www.google.com/maps/search/?api=1&query=177%20Tun%20Juan%20Rivera%20Way%20Tamuning%20GU%2096913";

export const EMAILS = [
  { label: "General", address: EMAIL },
  { label: "Retail sales", address: "sales@luenfungent.com" },
  { label: "Produce", address: "produce@luenfungent.com" },
  { label: "Accounting", address: "accounting@luenfungent.com" },
] as const;

export const PLACES_THEY_ARE = [
  { name: "Tamuning main office", what: "General inquiries and purchases" },
  { name: "Harmon distribution center", what: "Franchise produce and ice cream" },
  { name: "Luen Fung Enterprises (Saipan)", what: "Saipan location" },
] as const;

export const HOURS = [
  { days: "Monday to Friday", time: "8:00 am to 5:00 pm" },
  { days: "Saturday", time: "8:00 am to 1:00 pm" },
  { days: "Sunday", time: "Closed" },
] as const;

/** Whether their published hours have them open now. Guam is UTC+10 all year. */
export function openNow(now = new Date()): { open: boolean; says: string } {
  const guam = new Date(now.getTime() + 10 * 3600_000);
  const day = guam.getUTCDay();
  const minute = guam.getUTCHours() * 60 + guam.getUTCMinutes();
  const shuts = day === 0 ? 0 : day === 6 ? 13 * 60 : 17 * 60;
  if (minute >= 8 * 60 && minute < shuts) return { open: true, says: `Usually open now, until ${day === 6 ? "1" : "5"} pm` };
  const today = day !== 0 && minute < 8 * 60;
  const next = today ? "today" : day === 6 || day === 0 ? "Monday" : day === 5 ? "Saturday" : "tomorrow";
  return { open: false, says: `Usually closed now. Opens ${next} at 8 am` };
}
