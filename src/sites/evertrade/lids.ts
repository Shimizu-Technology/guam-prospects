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
  cup?: number;
  family?: Family[];
  /** They said cup, so a food container's lid is never the answer. */
  cups?: boolean;
  /** The buyer's own words for the cup: "coffee cups". */
  noun: string;
  ounces: number[];
  /** "12–14", when a range was typed. */
  span?: string;
  mm?: number;
  style: string[];
  shape?: "tall" | "squat";
  color?: "white" | "black";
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

/** Reads a lid search into its parts, or null if it isn't one ("trash can lid" is about something else). */
export function readLids(query: string): LidQuery | null {
  let text = decimal(query.replace(/(\d),(?=\d{3}\b)/g, "$1")).toLowerCase();
  // "What fits the 8 oz paper cup" is about its lid.
  const fits = /\b(?:what|which|anything)\b.*\b(?:fits?|goes on|go on|goes with|go with)\b/.test(text);
  if (!/\blids?\b/.test(text) && !(/\bcups?\b/.test(text) && (fits || /\b(tops?|covers?)\b/.test(text))) && !(fits && text.split(/\s+/).some((word) => cupByCode(word.replace(/[?.!,]+$/, "")) !== undefined))) return null;
  text = text.replace(/\bsouffl[eé]\b/g, "souffle").replace(/fi[nñ]adene/g, "finadene").replace(/\bno[- ]holes?\b|\bwithout (?:a |the )?(?:straw )?holes?\b|\bsolid\b|\bclosed\b/g, " nohole ").replace(/\bstraw[- ]?less\b/g, " strawless ");
  const out: LidQuery = { noun: "", ounces: [], style: [], odd: [] };
  // A cup's code first, so its digits are never read as ounces.
  const parts = text.split(/[\s,?!]+/).filter(Boolean);
  for (let i = 0; i < parts.length && out.cup === undefined; i += 1) {
    for (const run of [parts.slice(i, i + 2), parts.slice(i, i + 1)]) {
      const cup = cupByCode(run.join("-")) ?? undefined;
      if (cup === undefined || (run.length === 2 && cupByCode(run[0]!) === cup)) continue;
      out.cup = cup;
      parts.splice(i, run.length);
      break;
    }
  }
  text = parts.join(" ");
  text = text.replace(/(\d+(?:\.\d+)?)\s*-?\s*(?:mm|millimet(?:er|re)s?)\b/g, (_, mm: string) => {
    out.mm = Number(mm);
    return " ";
  });
  text = text.replace(/(\d+(?:\.\d+)?)((?:\s*(?:-|–|\/|to|and|or|,)\s*\d+(?:\.\d+)?)*)\s*-?\s*(?:oz|ounces?)\b\.?/g, (_, first: string, more: string) => {
    const last = /^\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)$/.exec(more)?.[1];
    if (last) out.span = `${first}–${last}`;
    out.ounces.push(Number(first), ...(more.match(/\d+(?:\.\d+)?/g) ?? []).map(Number));
    return " ";
  });
  // A bare number is a rim if a rim has it, and ounces otherwise.
  text = text.replace(/(?<![\w.])(\d+(?:\.\d+)?)(?![\w.])/g, (_, n: string) => {
    // "500 16 oz lids" is how many.
    if (Number(n) > 64 && !RIMS.some((rim) => rim.mm === Number(n))) return " ";
    if (RIMS.some((rim) => rim.mm === Number(n))) out.mm = Number(n);
    else if (!out.ounces.length) out.ounces.push(Number(n));
    return " ";
  });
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
  const clearLid = /\bclear (?:(?:plastic|dome|flat|sipper) )*(?:lid|top|cover)/.test(typed);
  if (has.has("clear") && has.has("hot")) has.delete(/\b(cold|iced|ice)\b/.test(typed) && !/\b(paper|hot)\b/.test(typed) ? "hot" : "clear");
  if (clearLid && has.has("hot")) out.odd.push("clear");
  // The bowls on the list are styrofoam, so a paper or plastic one is only close.
  if (has.has("bowl")) out.odd.push(...words.filter((w) => /^(paper|plastic)$/.test(w)));
  out.cups = has.has("cup") && !has.has("container") && !has.has("gourmet") && !has.has("bowl");
  const family = familyOf(has, out);
  if (family) out.family = family;
  // "Clear lid" says nothing about the cup, so the message doesn't either.
  const said = words.filter((w) => w !== "clear" || (cupAt >= 0 && !clearLid)).filter((w) => /^(paper|coffee|hot|cold|clear|plastic|foam|styrofoam|portion|sauce|souffle|squat|tall|deli|gourmet|food|soup|tea|iced|brew|smoothie|boba|white)$/.test(w) && !(w === "white" && out.color));
  const thing = has.has("bowl") ? "bowls" : (has.has("container") || has.has("gourmet")) && !has.has("cup") ? "containers" : words.some((w) => /^ramekins?$/.test(w)) ? "ramekins" : has.has("cup") || said.length ? "cups" : "";
  out.noun = thing && [...new Set(said)].join(" ") + (said.length ? " " : "") + thing;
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
const styled = (query: LidQuery, one: LidFact) => query.style.every((word) => STYLE[word]!(one.kind)) && (!query.color || one.color === query.color);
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

/** "Does C-KC626TS fit C-KC12-S": what the list gives for each. */
export function fitCheck(text: string): LidAnswer | null {
  if (!/\b(?:fits?|goes?|works?|match(?:es)?|compatible|with|on|for)\b/i.test(text)) return null;
  const words = text.split(/[\s,?!]+/).map((word) => word.replace(/\.$/, "")).filter(Boolean);
  const cup = words.map(cupByCode).find((id) => id !== undefined);
  const lid = FACTS.find((one) => words.some((word) => [flat(codeOf(one.id)), flat(codeOf(one.id)).replace(/^c(?=k|h)/, "")].includes(flat(word))));
  if (cup === undefined || !lid) return null;
  const fit = FITS.get(cup)!;
  const [a, b] = [codeOf(lid.id), codeOf(cup)];
  const pair = FACTS.filter((one) => codeOf(one.id) === a).map((one) => one.id);
  if (pair.some((id) => fit.yes.includes(id))) return { found: lids(pair), near: [item(cup)], nearTitle: "The cup", say: fit.mm ? `The list gives both a ${fit.mm} mm rim.` : `The list gives ${a} for ${b}.` };
  const rims = lid.mm && fit.mm ? (lid.mm === fit.mm ? `Both have a ${fit.mm} mm rim, but ${a} is listed for ${lid.from}–${lid.to} oz and ${b} is ${item(cup).size}. Ask to be sure.` : `The rims differ. ${a} is ${lid.mm} mm and ${b} is ${fit.mm} mm.`) : lid.id === 192 && fit.mm === 80 ? NO_RIM : (lid.id === 190 || lid.id === 195) && cup === 189 ? `The list says ${a} does not fit the 1 oz tall cup.` : `The list doesn't give ${a} for ${b}.`;
  return shape(groups([[`Listed for ${b}`, fit.yes], ["The two you asked about", [...pair, cup]]]), { say: rims });
}

/** Answers a lid search. */
export function lidSearch(query: LidQuery): LidAnswer | null {
  if (query.cup !== undefined) return forCup(query, query.cup);
  const { ounces: sizes, mm } = query;
  const allowed = (one: Family) => (query.family ? query.family.includes(one) : !query.cups || CUP_FAMILIES.includes(one));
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
  const real = (one: LidFact) => one.only !== undefined || [...FITS].some(([cup, fit]) => (fit.yes.includes(one.id) || fit.ask.includes(one.id)) && sizes.every((oz) => fits(cup, oz)));
  const found = sizes.length === 1 ? right.filter(real) : right;
  const stretch = right.filter((one) => !found.includes(one)).map((one) => one.id);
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
  const tornTitle = "The lid to ask about";
  const tornSay = "Its title says food container and its text says cup, so ask which it fits.";
  const size = query.span ? `${query.span} oz` : sizes.length ? ounces(sizes) : "";
  const style = styleName(query);
  const noun = query.noun || (query.cups || size ? "cups" : "");

  if (found.length) {
    const kinds = new Set(found.map((one) => one.family).filter((one) => CUP_FAMILIES.includes(one)));
    const rims = [...new Set(found.filter((one) => one.family === "clear").map((one) => one.mm))];
    const says: string[] = [];
    if (sizes.length === 1 && kinds.has("portion") && sizes[0] === 1 && !query.shape) says.push("The 1 oz portion cup comes squat and tall. Each takes its own lid.");
    else if (sizes.length && kinds.size > 1) says.push(`Several kinds of ${size} cup have lids here. Check the kind of cup beside each one.`);
    else if (sizes.length && kinds.size === 1 && rims.length > 1) says.push(`Clear ${size} cups come with ${rims.join(" and ")} mm rims. Check the rim on yours.`);
    if (sizes.length === 1) says.push(without(sizes[0]!, allowed));
    if (torn.length) says.push(`${codeOf(torn[0]!)} is ${size} too. ${tornSay}`);
    if (found.some((one) => one.id === 192) && (sizes.length || found.length === 1)) says.push(NO_RIM);
    const rest = groups([[openTitle, asks], [tornTitle, torn], [stretchTitle, stretch]]);
    return { found: lids(ids(found)), near: rest[0]?.items ?? [], nearTitle: rest[0]?.title, more: rest.slice(1), say: says.filter(Boolean).join(" ") || undefined };
  }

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
