import { MONTHS } from "./words";

/**
 * Sizes, packs, amounts and dates, however they're spaced or punctuated: `15" x 23"`, "15x23", "12 / case", "72 pcs".
 * The same reader runs over what's typed and what's printed, so a size copied off the page always finds its row.
 */
export interface Measure {
  /** A size or pack ("3.5oz", "15x23", "12/case"), an amount to order ("2 cases of"), a number alone, or a date. */
  type: "size" | "amount" | "number" | "date";
  /** The piece of text it was read from. */
  raw?: string;
  /** Any one of these on an item is a fit. */
  keys: string[];
}

const UNIT: Record<string, string> = {
  oz: "oz", ounce: "oz", ounces: "oz", lb: "lb", lbs: "lb", pound: "lb", pounds: "lb", ea: "ct", each: "ct", ct: "ct", count: "ct", pc: "ct", pcs: "ct", piece: "ct", pieces: "ct",
  cut: "cut", slice: "cut", slices: "cut", mm: "mm", inch: "in", inches: "in", in: "in", '"': "in",
};
const CONTAINER: Record<string, string> = {
  case: "case", cases: "case", cs: "case", box: "box", boxes: "box", bx: "box", tray: "tray", trays: "tray", pkg: "pkg", pkgs: "pkg", package: "pkg", packages: "pkg", pack: "pack", packs: "pack", pk: "pack",
  bag: "bag", bags: "bag", dozen: "dozen", dozens: "dozen", dz: "dozen", doz: "dozen", bottle: "bottle", bottles: "bottle", can: "can", cans: "can", carton: "carton", cartons: "carton", pallet: "pallet", pallets: "pallet",
};
const N = String.raw`(\d+(?:\.\d+)?|\.\d+)`;
const U = String.raw`(ounces?|oz|lbs?|pounds?|each|ea|count|ct|pcs?|pieces?|cut|slices?|mm|inch(?:es)?|in(?![a-z])|")`;
const C = String.raw`(cases?|cs|box(?:es)?|bx|trays?|pkgs?|packages?|packs?|pk|bags?|dozens?|doz|dz|bottles?|cans?|cartons?|pallets?)`;
const END = String.raw`(?![a-z0-9])`;
const COUNT = String.raw`(?:\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|half(?: an?)?|couple|few)`;
const BY = String.raw`\s*(?:x|by)\s*`;

const num = (n: string) => String(Number(n));
const READERS: [RegExp, (m: string[]) => Measure][] = [
  [new RegExp(String.raw`\b(?:${MONTHS})\.?\s+\d{1,2}(?:st|nd|rd|th)?\b|\b\d{1,2}(?:st|nd|rd|th)\b|\b(?:by|on|before|until|till)\s+\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b|\b\d{1,2}(?::\d\d)?\s*(?:am|pm)\b|\b\d{1,2}/\d{1,2}/\d{2,4}\b`), () => ({ type: "date", keys: [] })],
  // 2 / 10 lb, 2x10lb
  [new RegExp(String.raw`${N}\s*(?:/|x)\s*${N}\s*-?\s*(ounces?|oz|lbs?|pounds?)${END}`), (m) => ({ type: "size", keys: [`${num(m[1] ?? "")}/${num(m[2] ?? "")}${UNIT[m[3] ?? ""]}`] })],
  // 15" x 23" x 4mm
  [new RegExp(String.raw`${N}\s*(?:"|in(?:ch(?:es)?)?)?${BY}${N}\s*(?:"|in(?:ch(?:es)?)?(?![a-z]))?(?:${BY}(\d+)\s*mm)?${END}`), (m) => ({ type: "size", keys: [`${[num(m[1] ?? ""), num(m[2] ?? "")].sort((a, b) => Number(a) - Number(b)).join("x")}${m[3] ? `x${m[3]}` : ""}`] })],
  // 12 pkg / box, 10 trays per case
  [new RegExp(String.raw`${N}\s*${C}\s*(?:/|per|to an?|in an?|a)\s*${C}${END}`), (m) => ({ type: "size", keys: [`${num(m[1] ?? "")}${CONTAINER[m[2] ?? ""]}/${CONTAINER[m[3] ?? ""]}`] })],
  // 12 / case, 12 per case, 12 to a case
  [new RegExp(String.raw`${N}\s*(?:/|per|to an?|in an?)\s*(cases?|cs|box|bx)${END}`), (m) => ({ type: "size", keys: [`${num(m[1] ?? "")}/${CONTAINER[m[2] ?? ""]}`] })],
  [new RegExp(String.raw`\b(case|box|pack) of ${N}${END}`), (m) => ({ type: "size", keys: [`${num(m[2] ?? "")}/${m[1]}`, `${num(m[2] ?? "")}ct`] })],
  // 3.5 oz, 72 ea, 10"
  [new RegExp(String.raw`${N}\s*-?\s*${U}${END}`), (m) => ({ type: "size", keys: [`${num(m[1] ?? "")}${UNIT[m[2] ?? ""]}`] })],
  // 12-pack: how it's packed, not how many to send
  [new RegExp(String.raw`${N}\s*-?\s*(?:pack|pk)${END}`), (m) => ({ type: "size", keys: ["ct", "/case", "pkg", "pack"].map((u) => `${num(m[1] ?? "")}${u}`) })],
  // 2 cases of, half a dozen
  [new RegExp(String.raw`(?<![a-z0-9])(?:(?:half|a|the) )*${COUNT}\s*(?:more |full )?${C}${END}(?:\s+of\b)?`), (m) => ({ type: "amount", keys: [m[0]?.match(/^\s*(\d+)/)?.[1] ?? ""].filter(Boolean).map((n) => `${n}${CONTAINER[m[1] ?? ""]}`) })],
  [/\b(?:dozens?|dz|cases?|boxes|trays?) of\b|\bdozen\b/, () => ({ type: "amount", keys: [] })],
  [new RegExp(String.raw`(?<![a-z0-9.])${N}(?![a-z0-9/])`), (m) => ({ type: "number", keys: [num(m[1] ?? "")] })],
];

/** Straight quotes, a plain x, no accents, lowercase. Same length as what was typed is not promised. */
export const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[“”″]|''|’’/g, '"')
    .replace(/×/g, "x")
    .replace(/½/g, ".5");

/** Where each measure stood is kept with one letter nobody types, so "no 4 oz" still knows which size the "no" is about. */
const MARK = 0xe000;
export const MARKS = "\\ue000-\\uf8ff";
export const marked = (word: string) => (word.length === 1 && word.charCodeAt(0) >= MARK && word.charCodeAt(0) <= 0xf8ff ? word.charCodeAt(0) - MARK : -1);

/** Takes the measures out of the text and hands back the words. */
export function read(text: string): { found: Measure[]; words: string } {
  let rest = plain(text).replace(new RegExp(`[${MARKS}]`, "g"), " ");
  const found: Measure[] = [];
  for (const [pattern, make] of READERS) {
    for (let m = rest.match(pattern); m; m = rest.match(pattern)) {
      found.push({ ...make([...m]), raw: m[0].trim() });
      rest = `${rest.slice(0, m.index)} ${String.fromCharCode(MARK + ((found.length - 1) % 6000))} ${rest.slice((m.index ?? 0) + m[0].length)}`;
    }
  }
  return { found, words: rest };
}

/** Everything true of a printed size and pack, so "10 lb", "20 lb" and "2/10 lb" all fit "2 / 10 lb". */
export function printed(...texts: (string | undefined)[]): Set<string> {
  const keys = new Set<string>();
  for (const m of texts.flatMap((t) => (t ? read(t).found : []))) {
    for (const k of m.keys) {
      keys.add(k);
      const twice = k.match(/^(\d+)\/(\d+)(oz|lb)$/);
      if (twice) [`${twice[2]}${twice[3]}`, `${Number(twice[1]) * Number(twice[2])}${twice[3]}`].forEach((x) => keys.add(x));
      const sides = k.match(/^([\d.]+)x([\d.]+)(?:x(\d+))?$/);
      if (sides) [`${sides[1]}x${sides[2]}`, `${sides[1]}in`, `${sides[2]}in`, ...(sides[3] ? [`${sides[3]}mm`] : [])].forEach((x) => keys.add(x));
      const inner = k.match(/^(\d+)(pkg|tray|box)\/\w+$/);
      if (inner) keys.add(`${inner[1]}${inner[2]}`);
    }
  }
  return keys;
}
/** The bare numbers on a row, for sorting only. */
export const digits = (...texts: (string | undefined)[]) => new Set(texts.flatMap((t) => t?.match(/\d+(?:\.\d+)?/g) ?? []));
