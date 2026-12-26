import { ASK_WHICH, BY_NAME, covers, NO_LID, RIMS, type LidKind } from "./fit";
import { codeOf, decimal, flat, item, type Item } from "./lib";

/**
 * Lid search. The words are read into parts first (kind of cup, ounces, rim, style, code), and each part is
 * checked against what Evertrade lists for that lid. A lid listed for another size never counts as a match.
 */

type Family = "clear" | "hot" | "tub" | "foam" | "squat" | "portion" | "bowl" | "container";

interface LidFact {
  id: number;
  family: Family;
  /** The ounces it's listed for: a range, or the sizes one by one. */
  from: number;
  to: number;
  only?: number[];
  mm?: number;
  kind: LidKind | "straw" | "plain";
  shape?: "tall" | "squat";
  color?: "white" | "black";
}

const KIND_OF = { clear: "clear", paper: "hot", tub: "tub" } as const;
const FACTS: LidFact[] = [
  ...RIMS.flatMap((rim) =>
    rim.lids.flatMap((lid) =>
      lid.ids.map((id): LidFact => ({ id, family: KIND_OF[rim.kind], from: lid.from, to: lid.to, only: rim.kind === "tub" ? rim.cups.map((cup) => cup.oz) : undefined, mm: lid.noRim ? undefined : rim.mm, kind: lid.kind, color: id === 194 ? "white" : id === 196 ? "black" : undefined })),
    ),
  ),
  { id: 195, family: "portion", from: 2, to: 2, kind: "plain" },
  { id: 190, family: "portion", from: 1, to: 2, only: [1, 1.5, 2], kind: "plain", shape: "squat" },
  { id: 188, family: "portion", from: 1, to: 1, kind: "plain", shape: "tall" },
  { id: 193, family: "portion", from: 4, to: 4, kind: "plain" },
  { id: 345, family: "foam", from: 12, to: 12, kind: "straw" },
  { id: 344, family: "foam", from: 16, to: 16, kind: "straw" },
  { id: 178, family: "squat", from: 9, to: 9, kind: "plain", shape: "squat" },
  { id: 412, family: "bowl", from: 22, to: 22, kind: "plain" },
  { id: 413, family: "bowl", from: 32, to: 32, kind: "plain" },
  { id: 360, family: "container", from: 4, to: 6, only: [4, 6], kind: "plain" },
  { id: 361, family: "container", from: 12, to: 12, kind: "plain" },
  { id: 362, family: "container", from: 8, to: 16, only: [8, 12, 16], kind: "plain" },
  { id: 363, family: "container", from: 32, to: 32, kind: "plain" },
];
const ORDER: Family[] = ["clear", "hot", "foam", "tub", "container", "bowl", "squat", "portion"];
FACTS.sort((a, b) => ORDER.indexOf(a.family) - ORDER.indexOf(b.family) || Math.abs((a.mm ?? 0) - 98) - Math.abs((b.mm ?? 0) - 98));
const FACT = new Map(FACTS.map((one) => [one.id, one]));
/** Lids whose title says food container and whose text says cup. */
const TORN = new Map([[360, [4, 6]], [361, [12]], [363, [32]]]);
const CUP_FAMILIES: Family[] = ["clear", "hot", "foam", "squat", "portion"];

/** Each cup on the list: the lids listed for it, and the ones to ask about. */
interface Fit {
  yes: number[];
  ask: number[];
  mm?: number;
}
const FITS = new Map<number, Fit>([
  ...RIMS.flatMap((rim) =>
    rim.cups.flatMap((cup) =>
      cup.ids.map((id): [number, Fit] => {
        const sure = (lid: (typeof rim.lids)[number]) => covers(lid, cup) && !lid.noRim;
        return [id, { yes: rim.lids.filter(sure).flatMap((lid) => lid.ids), ask: rim.lids.filter((lid) => !sure(lid)).flatMap((lid) => lid.ids), mm: rim.mm }];
      }),
    ),
  ),
  ...BY_NAME.flatMap((set) => set.pairs.flatMap((pair) => pair.cups.map((id): [number, Fit] => [id, { yes: pair.lids, ask: [] }]))),
  ...ASK_WHICH.flatMap((set) => set.cups.map((id): [number, Fit] => [id, { yes: [], ask: set.lids }])),
  ...NO_LID.map((id): [number, Fit] => [id, { yes: [], ask: [] }]),
]);
export const fitOf = (cup: number) => FITS.get(cup);
export const isStyled = (lid: number, style: string[]) => style.every((word) => STYLE[word]!(FACT.get(lid)!.kind));

/** What each cup is called when a size of it has no lid. */
const FAMILY_NAME: [RegExp, Family, string][] = [
  [/^Paper cup/, "hot", "paper"],
  [/^Styrofoam cup/, "foam", "styrofoam"],
  [/^Clear plastic cup/, "clear", "clear plastic"],
  [/^Squat plastic cup/, "squat", "squat plastic"],
  [/^Portion cup/, "portion", "portion"],
];
/** "the 24 oz paper and styrofoam cups": cups on the list at this size that no lid is listed for. */
function without(oz: number, allowed: (family: Family) => boolean): string {
  const names = new Set<string>();
  for (const [id, fit] of FITS) {
    const one = item(id);
    const kind = FAMILY_NAME.find(([test]) => test.test(one.title));
    if (kind && allowed(kind[1]) && one.size === `${oz} oz` && !fit.yes.length && !fit.ask.some((lid) => !FACT.get(lid)!.mm)) names.add(kind[2]);
  }
  return names.size ? `No lid is listed for the ${oz} oz ${[...names].join(" and ")} cup${names.size > 1 ? "s" : ""}.` : "";
}

const PRICE = "What does it cost, and do you have it now?";
/** A cup sold as "12–14 oz" is 13 oz too. */
const fits = (cup: number, oz: number) => {
  const said = [...(item(cup).size ?? "").matchAll(/\d+(?:\.\d+)?|½/g)].map(([n]) => (n === "½" ? 0.5 : Number(n)));
  const [low, high] = said[1] === 0.5 ? [said[0]! + 0.5, said[0]! + 0.5] : [Math.min(...said), Math.max(...said)];
  return low <= oz && oz <= high;
};
const NO_RIM = "The list gives no rim for C-KDL508, so ask to be sure.";
/** Two lids share C-KDL516, so its color goes with it. */
const lidCode = (id: number) => `${codeOf(id)}${FACT.get(id)?.color ? ` in ${FACT.get(id)!.color}` : ""}`;

/** The question for a lid once the cup is known. Only a cup the buyer named or picked goes in it. */
export function fitQuestion(lid: number, cup: string, sure: boolean, code = lidCode(lid)): string {
  return sure ? `Do you have ${code} for ${cup}, and what does it cost?` : `Does ${code} fit ${cup}? ${PRICE}`;
}

export interface LidGroup {
  title: string;
  items: Item[];
}
export interface LidAnswer {
  found: Item[];
  near: Item[];
  nearTitle?: string;
  /** Other lids that could help, each under what the list says about them. */
  more?: LidGroup[];
  /** Said first when no lid is listed. */
  head?: string;
  say?: string;
  /** Several cups or rims asked about at once, each with its own lids. */
  parts?: LidGroup[];
  partial?: boolean;
}

const WORDS: [RegExp, string][] = [
  [/^(paper|coffee|espresso|latte|cappuccino|tea|hot)$/, "hot"],
  [/^(clear|cold|iced|ice|brew|soda|smoothie|boba|milkshake|shake|juice|frappe|party|pet)$/, "clear"],
  [/^plastic$/, "plastic"],
  [/^(foam|styrofoam|styro)$/, "foam"],
  [/^(portion|sauce|souffle|ramekins?|condiment|dipping|dip|dressing|finadene|jello)$/, "portion"],
  [/^gourmet$/, "gourmet"],
  [/^(containers?|tubs?|deli|food|soup|saimin|noodle|ramen)$/, "container"],
  [/^bowls?$/, "bowl"],
  [/^(cups?|shots?)$/, "cup"],
  [/^squat$/, "squat"],
  [/^tall$/, "tall"],
  [/^(white|black)$/, "color"],
  [/^(domed?|flat|sipper|sippy|sip|straw|strawless|hole|nohole|slot)$/, "style"],
];
/** Words that add nothing to a lid search. */
const QUIET = /^(lids?|tops?|covers?|for|the|a|an|of|my|our|your|to|go|takeaway|takeout|with|and|or|that|which|what|fits?|goes|go|on|oz|mm|in|size|sized|rim|disposable|drink|drinks|beverage|no|less|up|please|kind|type|need|i|it|this|does|do|will|is|are|there|any|one|ones|these|match|matching|matches|also|only|both|listed|you|have|would|work|works|use|used|take|takes|get|want|looking|some|we)$/;

export interface LidQuery {
  /** Every cup code typed, and every lid code. One lid code can be two items. */
  cupCodes: number[];
  lidCodes: number[][];
  /** Every rim typed. */
  rims: number[];
  /** "Does it fit", not a list of things to buy. */
  fit: boolean;
  /** The sizes or rims are a list: "90 and 92 mm lids". */
  list: boolean;
  /** Two kinds of cup in one question: "does a paper cup lid fit a clear cup". */
  kinds?: Family[];
  cup?: number;
  family?: Family[];
  /** They said cup, so a food container's lid is never the answer. */
  cups?: boolean;
  /** The search in lowercase, to tell a question from a list. */
  said?: string;
  /** The buyer's own words for the cup: "coffee cups". */
  noun: string;
  ounces: number[];
  /** "12–14", when a range was typed. */
  span?: string;
  mm?: number;
  style: string[];
  shape?: "tall" | "squat";
  color?: "white" | "black";
  /** "Not dome", "no black": styles, colors and codes ruled out. */
  anti: string[];
  banned: number[];
  /** Words nothing on the list answers to. */
  odd: string[];
}

/** Where each cup's code is, with or without its "C-". */
const CUP_CODES = [...FITS.keys()].map((id): [number, string] => [id, flat(codeOf(id))]);
export function cupByCode(word: string): number | undefined {
  const typed = flat(word);
  if (typed.length < 3 || !/\d/.test(typed) || !/[a-z]/.test(typed)) return undefined;
  const exact = CUP_CODES.find(([, code]) => code === typed || code === `c${typed}`);
  if (exact) return exact[0];
  const start = CUP_CODES.filter(([, code]) => typed.length > 3 && code.startsWith(typed) && !code.startsWith("ck"));
  return start.length === 1 ? start[0]![0] : undefined;
}

/** Where each lid's code is: whole, without its "C-", or the short code before or inside a bracket. */
const LID_CODES = new Map<string, number[]>();
for (const { id } of FACTS) {
  const code = codeOf(id);
  for (const name of new Set([flat(code), ...code.split(/[()]/).map(flat), flat(code.replace(/^C-/, ""))])) if (name) LID_CODES.set(name, [...new Set([...(LID_CODES.get(name) ?? []), id])]);
}
export function lidByCode(word: string): number[] | undefined {
  const typed = flat(word);
  if (typed.length < 3 || !/\d/.test(typed) || !/[a-z]/.test(typed)) return undefined;
  const exact = LID_CODES.get(typed);
  if (exact || typed.length < 6) return exact;
  // "C-KDL96" is the start of one lid's code only.
  const starts = new Set([...LID_CODES].filter(([code]) => code.startsWith(typed)).map(([, ids]) => codeOf(ids[0]!)));
  return starts.size === 1 ? LID_CODES.get(flat([...starts][0]!)) : undefined;
}
export const FIT = /\b(?:fits?|fitting|works?|goes|go (?:on|with)|compatible|match(?:es)?|same (?:lid|rim|size) as)\b/;

/** Reads a lid search into its parts, or null if it isn't one ("trash can lid" is about something else). */
export function readLids(query: string): LidQuery | null {
  let text = decimal(query.replace(/(\d),(?=\d{3}\b)/g, "$1")).toLowerCase();
  // "What fits the 8 oz paper cup" is about its lid.
  const fits = /\b(?:what|which|anything)\b.*\b(?:fits?|goes on|go on|goes with|go with)\b/.test(text);
  const typedCodes = text.split(/[\s,?!]+/).map((word) => word.replace(/[.;:]+$/, ""));
  const lidTyped = typedCodes.some((word, i) => lidByCode(word) || lidByCode(`${word}-${typedCodes[i + 1] ?? ""}`));
  const cupTyped = typedCodes.some((word) => cupByCode(word) !== undefined);
  if (!lidTyped && !/\blids?\b/.test(text) && !(/\bcups?\b/.test(text) && (fits || /\b(tops?|covers?)\b/.test(text))) && !(fits && cupTyped)) return null;
  const lidWord = /\b(?:lids?|tops?|covers?)\b/.test(text);
  text = text.replace(/\bsouffl[eé]\b/g, "souffle").replace(/fi[nñ]adene/g, "finadene").replace(/\bno[- ](?:straw[- ])?(?:holes?|slots?)\b|\bwithout (?:a |the )?(?:straw )?holes?\b|\bsolid\b|\bclosed\b/g, " nohole ").replace(/\bstraw[- ]?less\b/g, " strawless ");
  const out: LidQuery = { said: text, noun: "", ounces: [], style: [], odd: [], cupCodes: [], lidCodes: [], rims: [], anti: [], banned: [], fit: FIT.test(text) || /\blid for\b/.test(text), list: false };
  text = text.replace(/\b(?:not|no|without|except)\s+(?:the\s+|a\s+)?([\w-]+)((?:\s+or\s+[\w-]+)*)/g, (all, first: string, more: string) => {
    const names = [first, ...more.split(/\s+or\s+/).filter(Boolean)];
    const kept = names.filter((name) => {
      const ids = lidByCode(name) ?? (cupByCode(name) !== undefined ? [cupByCode(name)!] : undefined);
      if (ids) out.banned.push(...ids);
      else if (STYLE[name] || name === "white" || name === "black") out.anti.push(name);
      else return true;
      return false;
    });
    return kept.length === names.length ? all : ` ${kept.join(" ")} `;
  });
  // Codes first, so their digits are never read as ounces.
  const parts = text.split(/[\s,?!]+/).filter(Boolean).map((word) => word.replace(/[.;:]+$/, ""));
  for (let i = 0; i < parts.length; ) {
    const run = [parts.slice(i, i + 2), parts.slice(i, i + 1)].find((some, n) => {
      const whole = some.join("-");
      const known = lidByCode(whole) ?? cupByCode(whole);
      return known !== undefined && !(n === 0 && some.length === 2 && (lidByCode(some[0]!) !== undefined || cupByCode(some[0]!) !== undefined));
    });
    if (!run) {
      i += 1;
      continue;
    }
    const whole = run.join("-");
    const lid = lidByCode(whole);
    if (lid) {
      if (!out.lidCodes.some((ids) => ids[0] === lid[0])) out.lidCodes.push(lid);
    } else if (!out.cupCodes.includes(cupByCode(whole)!)) out.cupCodes.push(cupByCode(whole)!);
    parts.splice(i, run.length);
  }
  out.cup = out.cupCodes[0];
  text = parts.join(" ");
  const said = text;
  const SOME = "\\s*(?:mm|oz|ounces?)?\\s*(?:,|/|&|\\band\\b|\\bor\\b)\\s*";
  text = text.replace(/(\d+(?:\.\d+)?)((?:\s*(?:\/|and|or|&)\s*\d+(?:\.\d+)?)*)\s*-?\s*(?:mm|millimet(?:er|re)s?)\b/g, (_, mm: string, more: string) => {
    out.rims.push(Number(mm), ...(more.match(/\d+(?:\.\d+)?/g) ?? []).map(Number));
    return " ";
  });
  text = text.replace(/(\d+(?:\.\d+)?)((?:\s*(?:-|–|\/|to|and|or|,)\s*\d+(?:\.\d+)?)*)\s*-?\s*(?:oz|ounces?)\b\.?/g, (_, first: string, more: string) => {
    const last = /^\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)$/.exec(more)?.[1];
    if (last) out.span = `${first}–${last}`;
    out.ounces.push(Number(first), ...(more.match(/\d+(?:\.\d+)?/g) ?? []).map(Number));
    return " ";
  });
  // A bare number is a rim if a rim has it, and ounces otherwise.
  text = text.replace(/(?<![\w.])(\d+(?:\.\d+)?)(?![\w.])(?=(\s+[a-z]+)?)/g, (_, n: string, next: string | undefined) => {
    // Beside a lid's code, "10" is how many unless it's a cup.
    if (out.lidCodes.length && !RIMS.some((rim) => rim.mm === Number(n)) && !out.fit && !/^\s+(?:cups?|containers?|bowls?|paper|hot|cold|clear|plastic|foam|styrofoam)$/.test(next ?? "")) return " ";
    // "500 16 oz lids" is how many.
    if (Number(n) > 64 && !RIMS.some((rim) => rim.mm === Number(n))) return " ";
    if (RIMS.some((rim) => rim.mm === Number(n))) out.rims.push(Number(n));
    else if (!out.ounces.length) out.ounces.push(Number(n));
    return " ";
  });
  out.rims = [...new Set(out.rims)];
  out.ounces = [...new Set(out.ounces)];
  out.mm = out.rims[0];
  out.list = !FIT.test(text) && new RegExp(`\\d${SOME}\\d`).test(said);
  const words = text.replace(/[^a-z0-9.]+/g, " ").trim().split(" ").filter(Boolean);
  const has = new Set<string>();
  const cupAt = words.findIndex((w) => /^cups?$/.test(w));
  for (const [i, word] of words.entries()) {
    const tag = WORDS.find(([test]) => test.test(word))?.[1];
    if (!tag) {
      if (!QUIET.test(word)) out.odd.push(word);
      continue;
    }
    if (tag === "style") out.style.push(word);
    else if (tag === "color") {
      // "White paper cup lid" is a white cup. Hot cups don't come in black, so black is always the lid.
      if (!(cupAt > i && word === "white") || /\bwhite (?:(?:plastic|dome|flat|sipper) )*(?:lid|top|cover)/.test(words.join(" "))) out.color = word as "white" | "black";
    } else if (tag === "tall" || tag === "squat") out.shape = tag;
    else has.add(tag);
  }
  if (has.has("clear") && has.has("plastic")) has.delete("plastic");
  // Every lid is plastic, so the word only counts when it describes a cup.
  if (has.has("plastic") && cupAt < 0) has.delete("plastic");
  // An iced coffee goes in a cold cup. A cup said to be paper or hot never gets a cold cup's lid.
  const typed = words.join(" ");
  if (FIT.test(typed) && has.has("cup") && !/\b(iced|ice)\b/.test(typed)) {
    const kinds = (["portion", "foam", "hot", "clear"] as const).filter((tag) => has.has(tag) && (tag !== "hot" || /\b(paper|hot|coffee)\b/.test(typed)));
    if (kinds.length > 1) out.kinds = kinds.slice(0, 2);
  }
  const clearLid = /\bclear (?:(?:plastic|dome|flat|sipper) )*(?:lid|top|cover)/.test(typed);
  if (has.has("clear") && has.has("hot")) has.delete(/\b(cold|iced|ice)\b/.test(typed) && !/\b(paper|hot)\b/.test(typed) ? "hot" : "clear");
  if (clearLid && has.has("hot")) out.odd.push("clear");
  // The bowls on the list are styrofoam, so a paper or plastic one is only close.
  if (has.has("bowl")) out.odd.push(...words.filter((w) => /^(paper|plastic)$/.test(w)));
  out.cups = has.has("cup") && !has.has("container") && !has.has("gourmet") && !has.has("bowl");
  const family = familyOf(has, out);
  if (family) out.family = family;
  // "Clear lid" says nothing about the cup, so the message doesn't either.
  const named = words.filter((w) => w !== "clear" || (cupAt >= 0 && !clearLid)).filter((w) => /^(paper|coffee|hot|cold|clear|plastic|foam|styrofoam|portion|sauce|souffle|squat|tall|deli|gourmet|food|soup|tea|iced|brew|smoothie|boba|white)$/.test(w) && !(w === "white" && out.color));
  const thing = has.has("bowl") ? "bowls" : (has.has("container") || has.has("gourmet")) && !has.has("cup") ? "containers" : words.some((w) => /^ramekins?$/.test(w)) ? "ramekins" : has.has("cup") || named.length ? "cups" : "";
  out.noun = thing && [...new Set(named)].join(" ") + (named.length ? " " : "") + thing;
  // A lid's code by itself, or with only how many, is an ordinary search.
  if (out.lidCodes.length && !out.cupCodes.length && !out.rims.length && !out.ounces.length && !has.size && !out.shape && !out.style.length && !out.color) return null;
  // Two cups to buy aren't a question about lids.
  if (!lidWord && !out.fit && !fits && !out.lidCodes.length) return null;
  return out;
}

function familyOf(has: Set<string>, query: LidQuery): Family[] | undefined {
  if (has.has("portion")) return ["portion"];
  if (has.has("foam")) {
    if (has.has("bowl")) return ["bowl"];
    if (has.has("container")) return ["container"];
    return has.has("cup") ? ["foam"] : ["foam", "container", "bowl"];
  }
  if (has.has("bowl")) return ["bowl"];
  if (has.has("gourmet")) return ["tub"];
  if (has.has("container")) return ["tub", "container"];
  if (query.shape === "squat") return ["squat", "portion"];
  if (has.has("hot")) return ["hot"];
  if (has.has("clear")) return ["clear"];
  if (has.has("plastic")) return ["clear", "squat"];
  if (query.shape === "tall") return ["portion"];
  return undefined;
}

const STYLE: Record<string, (kind: LidFact["kind"]) => boolean> = {
  dome: (k) => k === "dome" || k === "domeclosed" || k === "hot",
  domed: (k) => k === "dome" || k === "domeclosed" || k === "hot",
  flat: (k) => k === "flat" || k === "nohole",
  nohole: (k) => k === "nohole" || k === "domeclosed",
  sipper: (k) => k === "sipper" || k === "hot",
  sippy: (k) => k === "sipper" || k === "hot",
  sip: (k) => k === "sipper" || k === "hot",
  strawless: (k) => k === "sipper",
  straw: (k) => k === "straw" || k === "flat" || k === "dome",
  slot: (k) => k === "straw" || k === "flat",
  hole: (k) => k === "straw" || k === "flat" || k === "dome",
};
const styled = (query: LidQuery, one: LidFact) => query.style.every((word) => STYLE[word]!(one.kind)) && (!query.color || one.color === query.color) && !query.banned.includes(one.id) && !query.anti.some((word) => (STYLE[word] ? STYLE[word]!(one.kind) : one.color === word));
const holds = (one: LidFact, oz: number) => (one.only ? one.only.includes(oz) : one.from <= oz && oz <= one.to);
const ounces = (list: number[]) => `${list.map(String).join(" and ").replace("1.5", "1½")} oz`;
/** "no hole" and "strawless" as they read in a sentence. */
const styleName = (query: LidQuery) => [query.color, ...query.style.map((s) => ({ nohole: "no-hole", strawless: "straw-less", domed: "dome", sip: "sipper", sippy: "sipper", straw: "straw-hole", hole: "straw-hole", slot: "straw-hole" })[s] ?? s)].filter(Boolean).join(" ");
const an = (words: string) => (/^(8|11|18|80|[aeiou])/.test(words) ? `an ${words}` : `a ${words}`);
const lids = (ids: number[]) => [...new Set(ids)].map(item);
/** Groups with something in them, and no lid twice. */
function groups(list: [string, number[]][], but: number[] = []): LidGroup[] {
  const seen = new Set(but);
  return list.flatMap(([title, ids]) => {
    const left = ids.filter((id) => !seen.has(id));
    for (const id of left) seen.add(id);
    return left.length ? [{ title, items: lids(left) }] : [];
  });
}
const shape = (list: LidGroup[], more: Partial<LidAnswer>): LidAnswer => ({ found: [], near: list[0]?.items ?? [], nearTitle: list[0]?.title, more: list.slice(1), ...more });
const sameRim = (mm: number | undefined, many: boolean) => `Same ${mm} mm rim, but not listed for this size. Ask if ${many ? "they fit" : "it fits"}`;

/** Lids for one cup, by its code. */
function forCup(query: LidQuery, cup: number): LidAnswer {
  const code = codeOf(cup);
  const fit = FITS.get(cup)!;
  const right = (id: number) => styled(query, FACT.get(id)!);
  const yes = fit.yes.filter(right);
  const ask = fit.ask.filter(right);
  const style = styleName(query);
  const noRim = ask.some((id) => !FACT.get(id)!.mm && fit.mm);
  const askTitle = !fit.mm ? "Same ounces. Ask if it fits" : noRim ? "Listed by ounces, with no rim. Ask if it fits" : sameRim(fit.mm, ask.length > 1);

  // The code says one size and the rest of the search another. Both are shown.
  const own = item(cup).size ?? "";
  const said = [...own.matchAll(/[\d.½]+/g)].map(([n]) => Number(n.replace("½", ".5")));
  const [low, high] = [Math.min(...said), Math.max(...said)];
  const otherRim = query.mm !== undefined && fit.mm !== query.mm;
  const otherSize = query.ounces.find((oz) => oz < low || oz > high);
  if (otherRim || otherSize !== undefined) {
    const sameSize = otherRim && query.mm !== undefined ? RIMS.find((rim) => rim.mm === query.mm && rim.kind !== "tub")?.cups.filter((one) => one.oz <= high && (one.low ?? one.oz) >= low) : undefined;
    const there = FACTS.filter((one) => (otherRim ? one.mm === query.mm && one.family !== "tub" : holds(one, otherSize!) && one.family !== "tub" && one.family !== "container") && styled(query, one)).map((one) => one.id);
    const listedAs = [own, fit.mm ? `${fit.mm} mm rim` : ""].filter(Boolean).join(", ");
    return shape(groups([[`Listed for ${code}`, yes], ...(sameSize?.length ? ([[`The ${query.mm} mm cup${sameSize.length > 1 ? "s" : ""}`, sameSize.flatMap((one) => one.ids)]] as [string, number[]][]) : []), [otherRim ? `Listed for a ${query.mm} mm rim` : `Listed for ${otherSize} oz`, there]]), {
      say: `The list gives ${code} as ${listedAs}.${sameSize?.length ? ` The ${sameSize[0]!.size} cup with a ${query.mm} mm rim is ${codeOf(sameSize[0]!.id)}.` : ""}`,
    });
  }
  if (yes.length) return { found: lids(yes), near: lids(ask), nearTitle: askTitle };
  const list = groups([...(style ? ([[`Listed for ${code}`, fit.yes]] as [string, number[]][]) : []), [askTitle, ask], ...(style ? ([[askTitle, fit.ask]] as [string, number[]][]) : [])]);
  return shape(list, { head: `No ${style ? `${style} ` : ""}lid is ${noRim ? "confirmed" : "listed"} for ${code}`, say: noRim ? NO_RIM : undefined });
}

/* ---------- The one check every lid answer passes ---------- */

/** Lids whose own title and text don't agree on what they fit. They're never a match for a size. */
const UNSURE = new Map<number, string>(ASK_WHICH.flatMap((set) => set.lids.map((id) => [id, ""] as const)));
for (const id of UNSURE.keys()) {
  const mine = ASK_WHICH.find((set) => set.lids.length === 1 && set.lids[0] === id);
  UNSURE.set(id, mine ? mine.say : `Ask which lid. The ${codeOf(id)} is listed for a 12 oz styrofoam cup.`);
}
const allows = (query: LidQuery, one: Family) => (query.family ? query.family.includes(one) : !query.cups || CUP_FAMILIES.includes(one));
/** A cup on the list at this size that the lid is listed for, or shares a rim with. */
const real = (one: LidFact, oz: number) => one.only !== undefined || [...FITS].some(([cup, fit]) => (fit.yes.includes(one.id) || fit.ask.includes(one.id)) && fits(cup, oz));
/** "12–14 oz" is one cup, or the range printed on the lid, or a cup at each end. */
const spans = (one: LidFact, [low, high]: number[]) =>
  (one.from === low && one.to === high) || [low!, high!].every((oz) => [...FITS].some(([cup, fit]) => fit.yes.includes(one.id) && fits(cup, oz) && (fits(cup, low!) === fits(cup, high!) || (item(cup).size ?? "") === `${oz} oz`)));

/** May this lid be called a match for what was typed? Every rim, size, kind of cup and shape has to be one its own listing gives. */
export function stands(one: LidFact, query: LidQuery): boolean {
  const { ounces: sizes } = query;
  if (UNSURE.has(one.id) && (sizes.length || query.family || query.cups || query.cupCodes.length || query.rims.length)) return false;
  if (query.rims.some((mm) => mm !== one.mm)) return false;
  if (!sizes.every((oz) => holds(one, oz))) return false;
  if (sizes.length === 1 && !real(one, sizes[0]!)) return false;
  if (query.span && !spans(one, sizes)) return false;
  if (!allows(query, one.family)) return false;
  if (query.shape && one.shape !== query.shape) return false;
  return query.cupCodes.every((cup) => FITS.get(cup)!.yes.includes(one.id));
}

const span = (one: LidFact) => (one.only ? `${one.only.slice(0, -1).join(", ")} and ${one.only.at(-1)}`.replace("1.5", "1½") : one.from === one.to ? `${one.from}` : `${one.from}–${one.to}`);
/** What a lid is listed for, in the list's own terms. */
function listedAs(ids: number[]): string {
  const one = FACT.get(ids[0]!)!;
  if (ids.includes(190)) return "the squat 1 oz portion cup and the 2 oz portion cup";
  if (one.family === "clear") return `${span(one)} oz plastic cups`;
  if (one.family === "hot") return `${span(one)} oz hot cups`;
  if (one.family === "tub") return `the ${span(one)} oz gourmet food containers`;
  if (one.family === "container") return `${span(one)} oz styrofoam food containers`;
  return `the ${span(one)} oz ${{ portion: `${one.shape ? `${one.shape} ` : ""}portion cup`, foam: "styrofoam cup", squat: "squat plastic cup", bowl: "styrofoam food bowl" }[one.family]}`;
}
/** Rims that cups of this size come with, by kind: "98 and 92 mm on clear cups, 90 mm on paper cups". */
function rimsAt(oz: number, query: LidQuery): [string, number[]][] {
  return ([["clear", "clear"], ["hot", "paper"]] as const).flatMap(([family, name]): [string, number[]][] => {
    if (!allows(query, family)) return [];
    const list = RIMS.filter((rim) => KIND_OF[rim.kind] === family && rim.cups.some((cup) => (cup.low ?? cup.oz) <= oz && oz <= cup.oz)).map((rim) => rim.mm);
    return list.length ? [[name, list.sort((a, b) => b - a)]] : [];
  });
}
function manyRims(query: LidQuery): string {
  const size = query.span ? `${query.span} oz` : `${query.ounces[0]} oz`;
  if (query.span || query.ounces.length !== 1 || query.cupCodes.length) return "";
  const list = rimsAt(query.ounces[0]!, query);
  if (list.flatMap(([, rims]) => rims).length < 2) return "";
  return `${size.charAt(0).toUpperCase()}${size.slice(1)} cups come with more than one rim: ${list.map(([name, rims]) => `${rims.join(" and ")} mm on ${name} cups`).join(", ")}. Check yours.`;
}
/** The 14 oz cup is sold as "12–14 oz", and the dome lids start at 14. */
function edge(query: LidQuery, found: LidFact[]): string {
  const [oz] = query.ounces;
  if (query.ounces.length !== 1 || query.cupCodes.length) return "";
  for (const [cup, fit] of FITS) {
    const some = found.filter((one) => fit.ask.includes(one.id));
    if (fits(cup, oz!) && some.length && !found.some((one) => some.includes(one) && [...FITS].some(([other, its]) => its.yes.includes(one.id) && fits(other, oz!)))) return `The ${oz} oz cup listed is ${codeOf(cup)}, ${item(cup).size}. The dome lids are listed for ${some[0]!.from}–${some[0]!.to} oz. Ask if they fit it.`;
  }
  return "";
}
const everyRim = (mm: number): number[] => RIMS.find((rim) => rim.mm === mm)?.lids.flatMap((lid) => lid.ids) ?? [];
const rimTitle = (mm: number) => (RIMS.find((rim) => rim.mm === mm)?.lids.every((lid) => lid.noRim) ? `For the ${mm} mm cup, with no lid rim listed. Ask if it fits` : `Listed for a ${mm} mm rim`);

/** Why a lid typed by its code isn't a match for the rest of the search. */
function conflict(ids: number[], query: LidQuery): string {
  const facts = ids.map((id) => FACT.get(id)!);
  const one = facts[0]!;
  const code = codeOf(one.id);
  if (UNSURE.has(one.id)) return UNSURE.get(one.id)!;
  if (ids.includes(190) && query.shape === "tall") return `The list says ${code} does not fit the 1 oz tall cup.`;
  const says: string[] = [];
  const rim = query.rims.find((mm) => mm !== one.mm);
  if (rim !== undefined) says.push(one.mm ? `The rims differ. ${code} is ${one.mm} mm, not ${rim} mm.` : one.id === 192 ? NO_RIM : `The list gives no rim for ${code}.`);
  const size = query.span ? `${query.span} oz` : query.ounces.length ? ounces(query.ounces) : "";
  const other = facts.every((fact) => !stands(fact, { ...query, rims: [], ounces: [], span: undefined }));
  const sized = facts.some((fact) => query.ounces.every((oz) => holds(fact, oz)));
  if (!says.length || other || !sized) {
    const cup = [size, other || query.shape ? query.noun : ""].filter(Boolean).join(" ");
    says.push(`${code} is listed for ${listedAs(ids)}.${cup && !(sized && !other && query.ounces.length) ? ` Ask before using it on ${cup}.` : sized && !other && query.ounces.length && !says.length ? ` No ${size} cup is listed.` : ""}`);
  }
  if (!facts.some((fact) => styled(query, fact)) && !says.length) says.push(`The list gives ${code} as ${item(one.id).title.toLowerCase()}.`);
  return says.join(" ");
}

/** A lid's code with a size, a rim or a kind of cup: "C-KDL516 for 24 oz". */
function forLid(query: LidQuery): LidAnswer {
  const good = query.lidCodes.map((ids) => ids.filter((id) => stands(FACT.get(id)!, query) && styled(query, FACT.get(id)!)));
  const bad = query.lidCodes.filter((_, i) => !good[i]!.length);
  // Without the code, what is listed for the rest of it.
  const rest = { ...query, lidCodes: [] };
  const other = query.ounces.length || query.rims.length || query.family ? lidSearch({ ...rest, rims: query.rims.slice(0, 1) }) : null;
  if (!bad.length) {
    const says = [manyRims(query), edge(query, good.flat().map((id) => FACT.get(id)!)), good.flat().includes(192) ? NO_RIM : ""];
    return { found: lids(good.flat()), near: [], say: says.filter(Boolean).join(" ") || undefined };
  }
  const plain = bad.map((ids) => {
    const one = FACT.get(ids[0]!)!;
    return ids.some((id) => stands(FACT.get(id)!, query)) ? `The list gives ${codeOf(one.id)} as: ${item(one.id).title}.` : conflict(ids, query);
  });
  const none = query.ounces.length === 1 ? without(query.ounces[0]!, (family) => family === FACT.get(bad[0]![0]!)!.family && (family === "hot" || family === "foam") && allows(query, family)) : "";
  const title = query.ounces.length ? "Listed for the size you typed" : query.rims.length ? rimTitle(query.rims[0]!) : "Listed for the cup you typed";
  return shape(groups([[query.lidCodes.length > 1 ? "The codes you typed" : "The code you typed", query.lidCodes.flat()], [title, (other?.found ?? []).filter((one) => FACT.has(one.id)).map((one) => one.id)]]), { say: [...new Set([...plain, none])].filter(Boolean).join(" ") });
}

/** What the list gives for one lid and one cup, both typed by code. */
function pairSays(ids: number[], cup: number): { yes: boolean; say: string } {
  const fit = FITS.get(cup)!;
  const lid = FACT.get(ids[0]!)!;
  const [a, b] = [codeOf(lid.id), codeOf(cup)];
  if (ids.some((id) => fit.yes.includes(id))) return { yes: true, say: fit.mm ? `The list gives both a ${fit.mm} mm rim.` : `The list gives ${a} for ${b}.` };
  if (lid.mm && fit.mm) return { yes: false, say: lid.mm === fit.mm ? `Both have a ${fit.mm} mm rim, but ${a} is listed for ${lid.from}–${lid.to} oz and ${b} is ${item(cup).size}. Ask to be sure.` : `The rims differ. ${a} is ${lid.mm} mm and ${b} is ${fit.mm} mm.` };
  if (lid.id === 192 && fit.mm === 80) return { yes: false, say: NO_RIM };
  if (ids.includes(190) && cup === 189) return { yes: false, say: `The list says ${a} does not fit the 1 oz tall cup.` };
  const which = ASK_WHICH.find((set) => set.cups.includes(cup) && ids.some((id) => set.lids.includes(id)));
  if (which) return { yes: false, say: which.say };
  return { yes: false, say: `The list doesn't give ${a} for ${b}.` };
}
/** One lid and one cup in an order that aren't listed together. */
export function pairNote(items: Item[]): string | undefined {
  const lidIds = items.filter((one) => FACT.has(one.id)).map((one) => one.id);
  const cups = items.filter((one) => FITS.has(one.id));
  if (!lidIds.length || cups.length !== 1 || new Set(lidIds.map(codeOf)).size > 1) return undefined;
  const { yes, say } = pairSays(lidIds, cups[0]!.id);
  return yes ? undefined : say;
}
/** Something typed beside a cup's code that its listing doesn't say: "C-KC16 24 oz". */
function cupOff(cup: number, query: LidQuery): string {
  const fit = FITS.get(cup)!;
  const off = query.ounces.some((oz) => !fits(cup, oz)) || query.rims.some((mm) => mm !== fit.mm);
  return off ? `The list gives ${codeOf(cup)} as ${[item(cup).size, fit.mm ? `${fit.mm} mm rim` : ""].filter(Boolean).join(", ")}.` : "";
}

/** "Does C-KC626TS fit C-KC12-S": what the list gives for each. */
function pairs(query: LidQuery): LidAnswer {
  const { cupCodes, lidCodes } = query;
  const all = cupCodes.flatMap((cup) => lidCodes.map((ids) => pairSays(ids, cup)));
  const off = cupCodes.length === 1 ? cupOff(cupCodes[0]!, query) : "";
  const typed = [...lidCodes.flat(), ...cupCodes];
  const says = [...new Set([off, ...all.map((one) => one.say)])].filter(Boolean).slice(0, 4).join(" ");
  if (!off && all.every((one) => one.yes)) return { found: lids(typed), near: [], say: says };
  return shape(groups([...(cupCodes.length === 1 ? ([[`Listed for ${codeOf(cupCodes[0]!)}`, FITS.get(cupCodes[0]!)!.yes]] as [string, number[]][]) : []), [typed.length === 2 ? "The two you asked about" : "The codes you typed", typed]]), { say: says });
}

/** "Lids for C-KC16 and C-KC32": each cup with its own lids. */
function perCup(query: LidQuery): LidAnswer {
  const { cupCodes } = query;
  const yes = cupCodes.map((cup) => FITS.get(cup)!.yes.filter((id) => styled(query, FACT.get(id)!)));
  const names = cupCodes.map(codeOf);
  const both = yes[0]!.filter((id) => yes.every((list) => list.includes(id)));
  const mms = cupCodes.map((cup) => FITS.get(cup)!.mm);
  const differ = mms.every(Boolean) && new Set(mms).size > 1;
  const apart = differ ? `${names.map((name, i) => `${name} is ${mms[i]} mm`).join(" and ")}.` : "";
  // "Will the C-KC16 lid fit C-KC32" asks about one lid on two cups.
  if (query.fit && FIT.test(query.said ?? "")) {
    if (both.length) return { found: lids(both), near: [], say: `Listed for both ${names.join(" and ")}.` };
    return shape(groups(cupCodes.map((_, i): [string, number[]] => [`Listed for ${names[i]}`, yes[i]!])), { head: cupCodes.length === 2 ? "No lid is listed for both" : undefined, say: apart ? `The rims differ. ${apart}` : undefined });
  }
  const missing = cupCodes.filter((_, i) => !yes[i]!.length);
  const parts = cupCodes.flatMap((_, i) => (yes[i]!.length ? [{ title: `Listed for ${names[i]}`, items: lids(yes[i]!) }] : []));
  const ask = groups(missing.map((cup): [string, number[]] => [`Ask if it fits ${codeOf(cup)}`, FITS.get(cup)!.ask]));
  const none = missing.length ? `No ${query.style.length ? `${styleName(query)} ` : ""}lid is ${missing.every((cup) => FITS.get(cup)!.mm === 80) ? "confirmed" : "listed"} for ${missing.map(codeOf).join(" or ")}.` : "";
  const say = [none, apart ? `The rims differ. ${apart}` : ""].filter(Boolean).join(" ") || undefined;
  if (!parts.length) return shape(ask, { head: none.replace(/\.$/, "") });
  return { found: [...new Set(parts.flatMap((part) => part.items))], near: ask[0]?.items ?? [], nearTitle: ask[0]?.title, more: ask.slice(1), parts, partial: missing.length > 0, say };
}

/** Two rims in one search: each has its own lids, and one never does for the other. */
function twoRims(query: LidQuery): LidAnswer {
  const { rims } = query;
  const set = rims.map((mm) => ({ title: rimTitle(mm), items: lids(everyRim(mm).filter((id) => styled(query, FACT.get(id)!))) })).filter((part) => part.items.length);
  const names = `${rims.slice(0, -1).map((mm) => `${mm} mm`).join(", ")} and ${rims.at(-1)} mm`;
  const sure = rims.every((mm) => RIMS.some((rim) => rim.mm === mm && !rim.lids.every((lid) => lid.noRim)));
  if (query.list && sure && set.length === rims.length) return { found: set.flatMap((part) => part.items), near: [], parts: set, say: `${names} lids aren't the same. Check the rim on your cup.` };
  return { found: [], near: set[0]?.items ?? [], nearTitle: set[0]?.title, more: set.slice(1), say: `${query.list ? "" : "No. "}The rims differ: ${names}.` };
}

/** Two sizes no one lid is listed for: "will the 24 oz lid fit the 32 oz cup". */
function twoSizes(query: LidQuery): LidAnswer | null {
  if (query.span || query.ounces.length < 2) return null;
  const each = query.ounces.map((oz) => FACTS.filter((one) => stands(one, { ...query, ounces: [oz] }) && styled(query, one)).map((one) => one.id));
  if (each.some((list) => !list.length) || each[0]!.some((id) => each.every((list) => list.includes(id)))) return null;
  const parts = each.map((list, i) => ({ title: `Listed for ${query.ounces[i]} oz`, items: lids(list) }));
  const say = `No one lid is listed for both ${ounces(query.ounces)}.`;
  if (query.list) return { found: [...new Set(parts.flatMap((part) => part.items))], near: [], parts, say };
  return { found: [], near: parts[0]!.items, nearTitle: parts[0]!.title, more: parts.slice(1), say };
}

const KIND_NAME: Partial<Record<Family, string>> = { hot: "paper hot cups", clear: "clear cups", foam: "styrofoam cups", portion: "portion cups" };
function twoKinds(query: LidQuery): LidAnswer {
  const kinds = query.kinds!;
  const list = groups(kinds.map((kind): [string, number[]] => [`Listed for ${KIND_NAME[kind]}`, FACTS.filter((one) => one.family === kind && query.ounces.every((oz) => holds(one, oz)) && styled(query, one)).map((one) => one.id)]));
  return shape(list, { say: `No lid is listed for both ${kinds.map((kind) => KIND_NAME[kind]).join(" and ")}.` });
}

/**
 * Every search about a lid comes through here. All of what was typed is read first (codes, rims, ounces, the kind of cup),
 * and a lid counts as a match only if `stands` says its own listing gives every part of it.
 */
export function lidAnswer(query: LidQuery): LidAnswer | null {
  const { cupCodes, lidCodes, rims } = query;
  let out: LidAnswer | null;
  if (lidCodes.length && cupCodes.length) out = pairs(query);
  else if (lidCodes.length) out = forLid(query);
  else if (cupCodes.length > 1) out = perCup(query);
  else if (rims.length > 1 && !cupCodes.length) out = twoRims(query);
  else if (query.kinds && !cupCodes.length) out = twoKinds(query);
  else out = (cupCodes.length ? null : twoSizes(query)) ?? lidSearch(query);
  if (!out || out.parts || cupCodes.length) return out;
  const wrong = out.found.filter((one) => FACT.has(one.id) && !stands(FACT.get(one.id)!, query));
  if (!wrong.length) return out;
  const found = out.found.filter((one) => !wrong.includes(one));
  const all = groups([["Ask if these fit", wrong.map((one) => one.id)], ...[{ title: out.nearTitle ?? "", items: out.near }, ...(out.more ?? [])].map((part): [string, number[]] => [part.title, part.items.map((one) => one.id)])]);
  return { ...out, found, near: all[0]?.items ?? [], nearTitle: all[0]?.title, more: all.slice(1) };
}

/** Answers a lid search. */
function lidSearch(query: LidQuery): LidAnswer | null {
  if (query.cup !== undefined) return forCup(query, query.cup);
  const { ounces: sizes, mm } = query;
  const allowed = (one: Family) => allows(query, one);
  const family = (one: LidFact) => allowed(one.family);
  const shaped = (one: LidFact) => !query.shape || (one.shape ?? (one.family === "portion" && sizes.length && !sizes.includes(1) ? query.shape : undefined)) === query.shape;
  const sized = (one: LidFact) => sizes.every((oz) => holds(one, oz));
  const rimmed = (one: LidFact) => mm === undefined || one.mm === mm;
  const ids = (list: LidFact[]) => {
    // Two rows share FP-PL200-PET. The one titled with the size asked for speaks for both.
    const both = sizes.length > 0 && list.some((one) => one.id === 195);
    return list.filter((one) => !both || one.id !== 190).map((one) => one.id);
  };
  const right = FACTS.filter((one) => family(one) && shaped(one) && sized(one) && rimmed(one) && styled(query, one));
  // "For 12–24 oz" takes in 17 oz, but no 17 oz cup is listed, so the lid isn't a match for one.
  const found = right.filter((one) => stands(one, query));
  const stretch = right.filter((one) => sizes.length === 1 && !UNSURE.has(one.id) && !real(one, sizes[0]!)).map((one) => one.id);
  // A foam container's lid names other codes, so it waits with the chart's own warning.
  const unsure = right.filter((one) => UNSURE.has(one.id) && !found.includes(one)).map((one) => one.id);
  const unsureSay = [...new Set(unsure.map((id) => UNSURE.get(id)!))].join(" ").replace(/\. Ask which lid\. /g, ". ");
  const stretchTitle = `Listed for a range that takes in ${sizes[0]} oz. Check the rim on your cup`;

  // Cups at the right size whose rim has a lid that isn't listed for them: ask about those.
  const open = new Map<number, number>();
  for (const rim of RIMS) {
    if (!allowed(KIND_OF[rim.kind])) continue;
    if (mm !== undefined && mm !== rim.mm) continue;
    if (!sizes.length && mm === undefined) continue;
    for (const cup of rim.cups) {
      if (!sizes.every((oz) => oz >= (cup.low ?? cup.oz) && oz <= cup.oz)) continue;
      for (const id of rim.lids.filter((lid) => !covers(lid, cup) || (lid.noRim && mm !== undefined)).flatMap((lid) => lid.ids)) {
        if (!found.some((one) => one.id === id) && styled(query, FACT.get(id)!)) open.set(id, rim.mm);
      }
    }
  }
  const asks = [...open.keys()];
  const openTitle = asks.every((id) => !FACT.get(id)!.mm) ? "Listed for an 8 oz hot cup, with no lid rim given. Ask if it fits" : sizes.length ? sameRim([...open.values()][0], asks.length > 1) : `Same ${[...open.values()][0]} mm rim, but not listed for every size. Ask if ${asks.length > 1 ? "they fit" : "it fits"}`;
  const torn = [...TORN].filter(([, at]) => query.family?.includes("foam") && sizes.length === 1 && at.includes(sizes[0]!) && !found.some((one) => one.family === "container")).map(([id]) => id);
  const unsureTitle = unsure.length > 1 ? "Ask which lid" : "The lid to ask about";
  const tornTitle = "The lid to ask about";
  const tornSay = "Its title says food container and its text says cup, so ask which it fits.";
  const size = query.span ? `${query.span} oz` : sizes.length ? ounces(sizes) : "";
  const style = styleName(query);
  const noun = query.noun || (query.cups || size ? "cups" : "");

  if (found.length) {
    const kinds = new Set(found.map((one) => one.family).filter((one) => CUP_FAMILIES.includes(one)));
    const says: string[] = [];
    if (sizes.length === 1 && kinds.has("portion") && sizes[0] === 1 && !query.shape) says.push("The 1 oz portion cup comes squat and tall. Each takes its own lid.");
    else if (manyRims(query)) says.push(manyRims(query));
    if (sizes.length === 1) says.push(without(sizes[0]!, allowed));
    if (torn.length) says.push(`${codeOf(torn[0]!)} is ${size} too. ${tornSay}`);
    if (found.some((one) => one.id === 192) && (sizes.length || found.length === 1)) says.push(NO_RIM);
    const at = edge(query, found);
    if (at) says.push(at);
    if (unsure.length) says.push(unsureSay);
    else if (found.some((one) => UNSURE.has(one.id))) says.push("The list isn't clear which containers these fit. Ask which lid.");
    // "98 mm lids" takes in the domes, which aren't listed for every 98 mm cup.
    if (mm !== undefined && !sizes.length) {
      const rim = RIMS.find((one) => one.mm === mm);
      const part = rim?.lids.filter((lid) => found.some((one) => lid.ids.includes(one.id)) && rim.cups.some((cup) => !covers(lid, cup))) ?? [];
      if (part.length) says.push(`${[...new Set(part.map((lid) => codeOf(lid.id)))].join(" and ")} ${part.length > 1 ? "are" : "is"} listed for ${part[0]!.from}–${part[0]!.to} oz. Ask about the ${rim!.cups.filter((cup) => !covers(part[0]!, cup)).map((cup) => cup.size).join(" and ")}.`);
    }
    const rest = groups([[openTitle, asks], [tornTitle, torn.filter((id) => !unsure.includes(id))], [unsureTitle, unsure], [stretchTitle, stretch]]);
    return { found: lids(ids(found)), near: rest[0]?.items ?? [], nearTitle: rest[0]?.title, more: rest.slice(1), say: says.filter(Boolean).join(" ") || undefined };
  }

  if (unsure.length && !asks.length) return shape(groups([[unsureTitle, unsure]]), { say: unsureSay });
  if (stretch.length) return shape(groups([[stretchTitle, stretch]]), { head: `No ${size} cup is listed` });
  const cup = [size, noun].filter(Boolean).join(" ");
  const what = cup ? `${cup}${mm === undefined ? "" : ` with ${an(`${mm} mm rim`)}`}` : mm !== undefined ? an(`${mm} mm rim`) : "that";
  const head = `No ${style ? `${style} ` : ""}lid is ${asks.length && !style && asks.every((id) => !FACT.get(id)!.mm) ? "confirmed" : "listed"} for ${what}`;
  const at = (...tests: ((one: LidFact) => boolean)[]) => ids(FACTS.filter((one) => tests.every((test) => test(one))));
  if (torn.length && !asks.length) return shape(groups([[tornTitle, torn]]), { head: `${codeOf(torn[0]!)} is listed two ways`, say: tornSay });
  const tub = query.family?.length === 1 && query.family[0] === "tub";
  if ((tub && (sizes.length || mm !== undefined)) || (mm === 96 && (query.cups || sizes.length))) {
    const say = "On this list the 96 mm lid goes with the 8, 10 and 16 oz gourmet food containers.";
    return tub ? shape(groups([["The gourmet food containers", RIMS.find((rim) => rim.kind === "tub")!.cups.map((one) => one.id)]]), { head, say }) : shape(groups(sizes.length ? [[`Listed for ${size}`, at((one) => family(one) && CUP_FAMILIES.includes(one.family), shaped, sized, (one) => styled(query, one))]] : [["Cup lids at the nearest rims", at((one) => family(one) && one.mm !== undefined && one.family !== "tub" && Math.abs(one.mm - 96) <= 4)]]), { head, say });
  }
  // The size and the rim disagree: what the list gives for each.
  if (sizes.length && mm !== undefined && !asks.length) {
    const list = groups([[`Listed for ${size}`, at(family, shaped, sized, (one) => styled(query, one), (one) => one.family !== "tub" || !query.cups)], [`Listed for a ${mm} mm rim`, at((one) => one.mm === mm && one.family !== "tub", (one) => styled(query, one))]]);
    if (list.length) return shape(list, { head });
  }
  const color = query.color && !query.style.length;
  const list = groups([
    ...(style ? ([[color ? "Right size, but not listed in that color" : size ? `Listed for ${size}` : "The same cups, another kind of lid", at(family, shaped, sized, rimmed)]] as [string, number[]][]) : []),
    [openTitle, asks],
  ]);
  if (list.length) return shape(list, { head, say: !style && sizes.length === 1 && asks.includes(192) ? NO_RIM : undefined });

  // Nothing at that size. The same kind of lid for other sizes can still help, under its own heading.
  const far = (one: number) => (sizes.length ? Math.min(...sizes.map((oz) => Math.min(...(FACT.get(one)!.only ?? [FACT.get(one)!.from, FACT.get(one)!.to]).map((n) => Math.abs(n - oz))))) : 0);
  const loose = groups([
    ["For other sizes, not this one", query.family && sizes.length ? at(family, (one) => styled(query, one)).sort((a, b) => far(a) - far(b)).slice(0, 6) : []],
    ["Other rims on the list", mm !== undefined ? at(family, (one) => one.mm !== undefined && one.family !== "tub" && Math.abs(one.mm - mm) <= 6) : []],
  ]);
  return shape(loose.slice(0, 1), { head });
}
