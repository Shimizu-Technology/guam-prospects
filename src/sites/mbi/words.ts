import { fold } from "../../kit/search.ts";

/** Words and sizes, read the same way by the search and by the message. */
const one = (word: string): string => {
  if (word.length > 4 && word.endsWith("ies") && word !== "cookies" && word !== "toiletries") return `${word.slice(0, -3)}y`;
  if (word === "cookies") return "cookie";
  if (/(?:tomat|potat|mang)oes$/.test(word)) return word.slice(0, -2);
  if (word.length > 4 && /(?:[sxz]|ch|sh)es$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
};
/** "Ox and Palm" and "Ox & Palm", "Mother's" and "mothers", "berries" and "berry" read the same. */
const lists = new Map<string, string[]>();
export function list(text: string): string[] {
  const known = lists.get(text);
  if (known) return known;
  if (lists.size > 4000) lists.clear();
  const words = split(text);
  lists.set(text, words);
  return words;
}
const split = (text: string): string[] => fold(text.replace(/\b(?:and|n)\b/gi, " ")).split(" ").filter(Boolean).map(one);
export const has = (text: string[], phrase: string[]) => phrase.length > 0 && ` ${text.join(" ")} `.includes(` ${phrase.join(" ")} `);

/* ---------- sizes: a number belongs to its unit, and matches whole ---------- */
/** A Map, not a plain object: anything typed is looked up here, and "constructor" is on every object. */
export const UNIT = new Map(
  Object.entries({
    oz: "oz", ounce: "oz", ounces: "oz", lb: "lb", lbs: "lb", pound: "lb", pounds: "lb", g: "g", gram: "g", grams: "g", kg: "kg", kilo: "kg", kilos: "kg",
    ml: "ml", l: "l", liter: "l", liters: "l", litre: "l", gal: "gal", gallon: "gal", gallons: "gal", ct: "ct", count: "ct", pk: "pk", pack: "pk", packs: "pk",
    piece: "piece", pieces: "piece", stick: "stick", sticks: "stick", serving: "serving", servings: "serving", inch: "inch", inches: "inch",
  }),
);
export const SIZE = new RegExp(String.raw`(?<!\d)(\d+(?:\.\d+)?)[\s-]*(?:fl\.?\s*)?(${[...UNIT.keys()].sort((a, b) => b.length - a.length).join("|")})\b\.?`, "gi");
/** "#10 can" is one can size, not ten cans. */
export const digits = (text: string) => text.replace(/#\s*(\d+)/g, " number$1 ").replace(/(\d\s*|\s)[x×]\s*(?=\d)/gi, "$1 ").replace(/\b100\s*%/g, " ").replace(/(\d)\s*%/g, "$1percent ").replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/(^|\s)\.(\d)/g, "$10.$2");
export const sizesIn = (text: string) => [...digits(text).matchAll(SIZE)].map((m) => `${Number(m[1])}${UNIT.get((m[2] ?? "").toLowerCase())}`);

