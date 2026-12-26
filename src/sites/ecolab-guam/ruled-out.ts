import { PRODUCTS } from "./data.ts";
import { corrected, tokens } from "./spelling.ts";
import { WORDS } from "./words.ts";

/*
 * "Degreaser, not Orange Force": what the buyer said they don't want is never the answer. This finds
 * it, and gives back the request without it, for matching only.
 */

const NOT = String.raw`\b(?:but not|anything but|everything but|other than|except(?: for)?|instead of|rather than|without|nothing with|omit|avoid|skip|leave out|not)\s+`;
const NO = String.raw`(?<!\b(?:we|i|have|has|got|is|are|theres|there's|there)\s)\bno\s+(?!rinse\b(?! aid| additive| agent))`;
const THE = String.raw`(?:(?:the|any|a|an|our|your|in|from)\s+){0,2}`;
const SIZE = /^\d+(?:\.\d+)?\s*-?\s*(?:g|gal|gals|gallons?|oz|ounces?|l|liters?)\b(?:\s+(?:ones?|sizes?|packs?|pails?|bottles?|jugs?))?/i;

const same = (text: string) => tokens(text).join(" ");
/** What each name or word for a product rules out. */
const RULES = new Map<string, Set<string>>();
const rule = (words: string, id?: string) => {
  const key = same(words);
  if (!RULES.has(key)) RULES.set(key, new Set());
  if (id) RULES.get(key)!.add(id);
};
for (const p of PRODUCTS) {
  // A row that covers several things loses only the one that was ruled out.
  for (const name of [...(p.names ?? []), ...(p.models ?? [])]) rule(name);
  for (const words of [p.name, ...WORDS[p.id]!.is]) rule(words, p.names || p.models ? undefined : p.id);
  for (const { code } of p.packs ?? []) if (code) rule(code, p.packs!.length === 1 ? p.id : undefined);
}

export function ruledOut(query: string, { no = true } = {}): { ids: Set<string>; rest: string } {
  const ids = new Set<string>();
  let rest = query;
  // "Keep the bleach out", "chlorine-free".
  for (const around of [/\b(?:keep|leave)\s+(?:the\s+|any\s+)?([\w -]{3,40}?)\s+out\b/gi, /(?<!\bis )\b(?!hands?\b|touch\b)([a-z]{3,}(?: \d{2,3})?)[ -]free\b/gi]) {
    rest = rest.replace(around, (all, said: string) => {
      const found = RULES.get(same(corrected(said)));
      if (!found) return all;
      for (const id of found) ids.add(id);
      return " ";
    });
  }
  const start = new RegExp(`(?<!\\bwhy\\s)(?:${no ? `${NOT}|${NO}` : NOT})${THE}`, "gi");
  for (let m = start.exec(rest); m; m = start.exec(rest)) {
    const after = rest.slice(m.index + m[0].length);
    const words = after.match(/^[^,;.?!\n]*/)![0].split(" ").slice(0, 6);
    let cut = SIZE.exec(after)?.[0].length ?? 0;
    for (let n = words.length; n > 0 && cut === 0; n -= 1) {
      const said = words.slice(0, n).join(" ");
      // "Not sanitizing" is a fault, not a choice.
      const found = /(?:ing|ed)$/i.test(said) ? undefined : RULES.get(same(corrected(said)));
      if (!found) continue;
      for (const id of found) ids.add(id);
      cut = said.length;
    }
    if (cut === 0) continue;
    rest = `${rest.slice(0, m.index)} ${after.slice(cut)}`;
    start.lastIndex = m.index;
  }
  return { ids, rest: rest.replace(/[^\S\n]+/g, " ").replace(/[\s,;]+$/, "").trim() };
}
