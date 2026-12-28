/* A pack size, typed or printed, as plain pieces: "4 × 1 gal" and "4x1 gallon" are both 4, 1, gal. */

const UNITS: [RegExp, string][] = [
  [/^(?:g|gals?|gallons?)$/, "gal"],
  [/^(?:oz|ounces?)$/, "oz"],
  [/^(?:l|lit(?:er|re)s?)$/, "l"],
  [/^(?:in|inch|inches)$/, "in"],
];
const pieces = (text: string) =>
  text
    .toLowerCase()
    .replace(/"/g, " in ")
    .replace(/(\d)\s*(?:x|×|\*|by)\s*(?=[\d.])/g, "$1 ")
    .replace(/(\d)-?(?=[a-z])/g, "$1 ")
    .split(/[^a-z0-9.]+/)
    .map((w) => UNITS.find(([unit]) => unit.test(w))?.[1] ?? w.replace(/^\.$|\.$/g, "").replace(/s$/, ""))
    .filter((w) => w && w !== "of");

/** Is a size this pack comes in somewhere in what was typed? "2.5 gal", "12 x 17 oz", "56 wipes". */
export function hasSize(typed: string, printed: string): boolean {
  const said = pieces(typed);
  const pack = pieces(printed);
  return said.some((w, i) => /^[\d.]+$/.test(w) && pack.some((p, j) => p === w && pack[j + 1] !== undefined && pack[j + 1] === said[i + 1]));
}

/** The same, and when they said how many are in the pack, that has to be right too: "6 x 64 oz" isn't "2 × 64 oz". */
export const sameSize = (typed: string, printed: string) => (pieces(typed).filter((w) => /^[\d.]+$/.test(w)).length > 1 ? pieces(printed).join(" ").startsWith(pieces(typed).filter((w) => !/^(?:one|size|pack|pail|bottle|jug|drum|bucket)$/.test(w)).join(" ")) : hasSize(typed, printed));

/** What was typed, without this pack's whole size: "oasis 146 4x1 gal" loses it, "oasis 146 1 gal" doesn't. */
export function withoutSize(typed: string, printed: string): string {
  const pack = pieces(printed).map((w) => ({ gal: "(?:g|gals?|gallons?)", oz: "(?:oz|ounces?)", l: "(?:l|lit(?:er|re)s?)", in: '(?:"|in|inch|inches)' })[w] ?? `${w.replace(/\./g, "\\.")}s?`);
  return typed.replace(new RegExp(`(?<![\\w.])${pack.join("(?:\\s|x|×|\\*|-|of|by|per)*")}(?![\\w])`, "gi"), " ");
}
