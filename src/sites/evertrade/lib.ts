import { createContext, useContext } from "react";
import data from "./data/items.json";
import site from "./site.json";

export const BASE = "/evertrade";
export const CONTACT = { ...site.contact, tel: `tel:${site.contact.phone}`, mail: `mailto:${site.contact.email}` };

export interface Item {
  id: number;
  group: string;
  title: string;
  size?: string;
  pack?: string;
  detail?: string;
  codes?: [label: string, code: string][];
  tags?: string[];
}

export const GROUPS = data.groups;

/** Same thing in different sizes sits together, smallest first. Trash bags go by gallons alone. */
export const ITEMS = (() => {
  const all = data.items as unknown as Item[];
  const place = new Map<string, number>();
  all.forEach((one, i) => {
    const family = one.group + one.title;
    if (!place.has(family)) place.set(family, i);
  });
  const amount = (one: Item) => {
    const n = normalize(one.size ?? "").match(/^(\d+)?(?: ?(\d)\/(\d))?/);
    return Number(n?.[1] ?? 0) + (n?.[2] ? Number(n[2]) / Number(n[3]) : 0);
  };
  const rank = (one: Item) => (one.group === "bags" ? 0 : (place.get(one.group + one.title) ?? 0));
  return [...all].sort((a, b) => rank(a) - rank(b) || amount(a) - amount(b));
})();
const BY_ID = new Map(ITEMS.map((item) => [item.id, item]));

export function item(id: number): Item {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`No item ${id}`);
  return found;
}

/** The code of an item that has only one. */
export const codeOf = (id: number) => item(id).codes?.[0]?.[1] ?? "";

/** What one question is about. */
export interface Subject {
  name: string;
  rows: [string, string][];
  question?: string;
}

export const codeText = (codes: Item["codes"] = []) => codes.map(([label, code]) => (label ? `${label}: ${code}` : code)).join(", ");

export function subjectOf(one: Item, size = one.size): Subject {
  const rows: [string, string][] = [["Item", one.title]];
  if (size) rows.push(["Size", size]);
  if (one.pack) rows.push(["Sold as", one.pack]);
  if (one.codes?.length) rows.push([one.codes.length > 1 ? "Codes" : "Code", codeText(one.codes)]);
  if (one.detail) rows.push(["Listed note", one.detail]);
  return { name: size && size.length < 12 ? `${size} ${one.title.charAt(0).toLowerCase()}${one.title.slice(1)}` : one.title, rows };
}

export const AskContext = createContext<(subject: Subject) => void>(() => {});
export const useAsk = () => useContext(AskContext);

/* ---------- Search ---------- */

/** "20 oz", "20oz" and `9 x 9"` all have to find the same rows. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[½⅓⅔¼¾⅙⅜⅞]/g, (f) => ` ${{ "½": "1/2", "⅓": "1/3", "⅔": "2/3", "¼": "1/4", "¾": "3/4", "⅙": "1/6", "⅜": "3/8", "⅞": "7/8" }[f]}`)
    .replace(/[″"'’,()]/g, "")
    .replace(/styrofoam/g, "styrofoam foam")
    .replace(/(\d)\s*[×x]\s*(?=\d)/g, "$1x")
    .replace(/gallons?/g, "gal")
    .replace(/(\d)\s+(oz|mm|gal|mic|mil|ft)\b/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

const ALSO: Record<string, string> = {
  takeout: "to-go togo clamshell box",
  bags: "garbage",
  flatware: "flatware cutlery",
  glass: "glass glasses libbey",
};
const HAY = new Map(
  ITEMS.map((one) => {
    const group = GROUPS.find((g) => g.id === one.group);
    return [one.id, normalize([one.size, one.title, one.detail, one.pack, codeText(one.codes), group?.name, ALSO[one.group], one.tags?.join(" ")].join(" "))];
  }),
);

export function search(query: string, group = ""): Item[] {
  const words = normalize(query)
    .split(" ")
    .filter(Boolean)
    .map((w) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w));
  return ITEMS.filter((one) => (!group || one.group === group) && words.every((w) => HAY.get(one.id)!.includes(w)));
}
