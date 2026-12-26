import { dietRequest, saysNo } from "../../kit/diet.ts";
import { PRODUCTS } from "./data.ts";
import { corrected, plain, tokens } from "./spelling.ts";
import { WORDS } from "./words.ts";

/*
 * "Degreaser, not Orange Force": what the buyer said they don't want is never the answer. This finds
 * it, and gives back the request without it, for matching only. A "no" it can't read is `unread`, and
 * then nothing is listed at all.
 */

const DONT = String.raw`(?:do|does|can)(?:n?['’]?t|\s?not)`;
const NOT = String.raw`\b(?:but not|(?:any|every)thing but|all but|other th[ae]n|in place of|non-?|apart from|aside from|besides|except(?:ing| for)?|exclud(?:e|ing)|instead of|rather than|without|w\/o|minus|sans|nothing with|omit(?:ting)?|avoid(?:ing)?|skip(?:ping)?|leave (?:out|off)|hates?|allergic to|never (?:use|send|want)|${DONT} (?:want|need|like|use|send|include|give|add|bring|take)(?: us| me)?|not)\s*(?<=[\s-])`;
const NO = String.raw`(?<!\b(?:we|i|have|has|got|is|are|theres|there's|there)\s)\bno\s+(?!rinse\b(?! aid| additive| agent))`;
const THE = String.raw`(?:(?:the|any|a|an|our|your|in|from)\s+){0,2}`;
const JOINED = new RegExp(String.raw`^\s*(?:,?\s*n?or\b|and\b|&|\/)\s*(?:no\s+)?${THE}`, "i");
const SIZE = /^\d+(?:\.\d+)?\s*-?\s*(?:g|gal|gals|gallons?|oz|ounces?|l|liters?)\b(?:\s+(?:ones?|sizes?|packs?|pails?|bottles?|jugs?))?/i;

const same = (text: string) => tokens(text).join(" ");
/** Ruled out by name, but no row says whether it's in there. */
const NOT_SAID = new Set(["ammonia", "acid", "vinegar", "alcohol", "latex", "phosphate", "fragrance", "perfume", "scent", "dye", "caustic", "lye", "peroxide"]);
/** What each name or word for a product rules out. */
const RULES = new Map<string, Set<string>>();
const rule = (words: string, id?: string) => {
  const key = same(words);
  if (!RULES.has(key)) RULES.set(key, new Set());
  if (id) RULES.get(key)!.add(id);
};
for (const p of PRODUCTS) {
  // A row that prints the name isn't listed, even when it covers other things too.
  for (const words of [p.name, ...(p.names ?? []), ...(p.models ?? []), ...WORDS[p.id]!.is]) rule(words, p.id);
  for (const { code } of p.packs ?? []) if (code) rule(code, p.packs!.length === 1 ? p.id : undefined);
}

/** "Hold the bleach", "we're done with Smartpower": no only when one of these comes right after. */
const BRANDS = String.raw`(?:bleach|chlorin\w*|quat|ammonia|ultra ?san|oasis|smart ?power|solid (?:power|brilliance)|orange force|lime ?a ?way|pantastic|dip ?it|scout|sink (?:and )?surface|dry wipes?|blue towels?|aquanomic|bio ?care|stain ?blaster)`;
const SOFT_NO = new RegExp(
  String.raw`\b(?:hold|zero|done with|finished with|stop\w*|quit|enough|drop|dump|lose|scratch|against|forget|pass on|away from|less|x the|didnt|wasnt|werent|wouldnt|havent|leave|cancel\w*|remove|return\w*|swap\w*|switch\w*|replac(?:e|ing)|chang(?:e|ing)|moving|tired|sick)(?: \w+){0,4}? ${BRANDS}\b|\b${BRANDS}\b.*\b(?:rash|headaches?|itch\w*|sick|at home|is done|is over|didnt|doesnt|off (?:my|our|the|limits))\b|\b${BRANDS}less\b`,
);
/** These say no to a problem, or are part of what a thing is called. */
const FINE = [
  /\bno[\s-]rinse\b|\b(?:touch|hands|streak|spot|lint|residue|scratch)[\s-]free\b|\b(?:no|without|not) (?:leav\w+ )?(?:streaks?|streaking|spots?|spotting|residue|scratch\w*|smears?|film|suds|foam)\b/gi,
  /\b(?:we|i|they|you|there)(?:['’]?s| is| are| have| has| got)? no\b|\b(?:we|i|they|you) (?:do ?n['’]?t|do not) have\b/gi,
  /\bno sub(?:s|stitut\w*)?\b|\bnothing (?:works|cuts|gets|removes|takes)\b|\bnot (?:enough|clean|clear|shiny|dry|drying|hot|cold|fresh|strong|getting|coming|too|very|working|so|good|bad)\b(?: out\b)?|\bwhy not\b|\bn['’]?t forget\b/gi,
  /\b(?:get|gets|getting|take|takes|taking|wash|washes|come|comes|coming|bring|pull)\b[^,;.\n]{0,40}\bout\b/gi,
  // "Grease that won't come off." With a chemical named after it, it's about the chemical.
  /\b(?:wo|does|ca|is|are|do)(?:n?['’]?t|nnot) (?:come|get|go|clean|wash|dry|rinse|cut|shine|lather|hurt|harm|damage|ruin|scratch|slip|stick|budge|fit|reach)\b(?!.*\b(?:bleach|chlorin\w*|quat|ammonia|oasis|ultra ?san)\b)/gi,
  // Removing stains, lime or roaches is the job. Removing the bleach isn't.
  new RegExp(String.raw`\bremov(?:e|es|ing)\b(?!(?:[\s-]\w+){0,4}[\s-]${BRANDS}\b)`, "gi"),
];
const PRINTED = PRODUCTS.flatMap((p) => [p.name, ...(p.names ?? []), ...(p.models ?? [])]);

export function ruledOut(query: string, { no = true } = {}): { ids: Set<string>; rest: string; unread: boolean } {
  const ids = new Set<string>();
  let unread = false;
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
      const key = same(corrected(said));
      const found = /(?:ing|ed)$/i.test(said) ? undefined : RULES.get(key);
      if (!found && !NOT_SAID.has(key)) continue;
      if (!found) unread = true;
      for (const id of found ?? []) ids.add(id);
      cut = said.length;
    }
    if (cut === 0) continue;
    // "No bleach or quat", "without bleach and ammonia": the next one is out too.
    let left = after.slice(cut);
    for (let more = JOINED.exec(left); more; more = JOINED.exec(left)) {
      const next = left.slice(more[0].length).split(/[\s,;.?!()]+/).slice(0, 4);
      let n = next.length;
      while (n > 0 && !RULES.has(same(corrected(next.slice(0, n).join(" ")))) && !NOT_SAID.has(same(corrected(next.slice(0, n).join(" "))))) n -= 1;
      if (n === 0) {
        if (/^\s*(?:n?or|\/)/i.test(more[0])) unread = true;
        break;
      }
      const said = next.slice(0, n).join(" ");
      for (const id of RULES.get(same(corrected(said))) ?? []) ids.add(id);
      if (NOT_SAID.has(same(corrected(said)))) unread = true;
      left = left.slice(more[0].length + said.length);
    }
    rest = `${rest.slice(0, m.index)} ${left}`;
    start.lastIndex = m.index;
  }
  const diet = dietRequest(query, { names: PRINTED });
  if (diet && diet.kind !== "contents") unread = true;
  if (SOFT_NO.test(plain(corrected(rest)).replace(/\bdont forget\b/g, " "))) unread = true;
  if (saysNo(FINE.reduce((t, fine) => t.replace(fine, " | "), rest), PRINTED)) unread = true;
  return { ids, unread, rest: rest.replace(/[^\S\n]+/g, " ").replace(/[\s,;]+$/, "").trim() };
}
