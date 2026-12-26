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
      lid.ids.map((id): LidFact => ({ id, family: KIND_OF[rim.kind], from: lid.from, to: lid.to, mm: lid.noRim ? undefined : rim.mm, kind: lid.kind, color: id === 194 ? "white" : id === 196 ? "black" : undefined })),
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
/** What the lids of a family go on, in a sentence. */
const ON: Record<Family, string> = { clear: "clear cups", hot: "hot cups", tub: "food containers", foam: "styrofoam cups", squat: "squat plastic cups", portion: "portion cups", bowl: "styrofoam bowls", container: "styrofoam containers" };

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

const PRICE = "What does it cost, and do you have it now?";
/** Two lids share C-KDL516, so its color goes with it. */
const lidCode = (id: number) => `${codeOf(id)}${FACT.get(id)?.color ? ` in ${FACT.get(id)!.color}` : ""}`;

/** The question for a lid once the cup is known. Only a cup the buyer named or picked goes in it. */
export function fitQuestion(lid: number, cup: string, sure: boolean, code = lidCode(lid)): string {
  return sure ? `Do you have ${code} for ${cup}, and what does it cost?` : `Does ${code} fit ${cup}? ${PRICE}`;
}

export interface LidAnswer {
  found: Item[];
  near: Item[];
  nearTitle?: string;
  /** Said first when no lid is listed. */
  head?: string;
  say?: string;
  /** The question for one lid, when the search says enough to write it. */
  questions: Map<number, string>;
  /** The question when none of the lids is right. */
  about?: string;
}

const WORDS: [RegExp, string][] = [
  [/^(paper|coffee|espresso|latte|cappuccino|tea|hot)$/, "hot"],
  [/^(clear|cold|iced|ice|brew|soda|smoothie|boba|milkshake|shake|juice|frappe|party|pet)$/, "clear"],
  [/^plastic$/, "plastic"],
  [/^(foam|styrofoam|styro)$/, "foam"],
  [/^(portion|sauce|souffle|ramekins?|condiment|dipping|dip|dressing|finadene|jello)$/, "portion"],
  [/^(containers?|tubs?|deli|gourmet|food|soup|saimin|noodle|ramen)$/, "container"],
  [/^bowls?$/, "bowl"],
  [/^(cups?|shots?)$/, "cup"],
  [/^squat$/, "squat"],
  [/^tall$/, "tall"],
  [/^(white|black)$/, "color"],
  [/^(domed?|flat|sipper|sippy|sip|straw|strawless|hole|nohole|slot)$/, "style"],
];
/** Words that add nothing to a lid search. */
const QUIET = /^(lids?|tops?|covers?|for|the|a|an|of|my|our|your|to|go|takeaway|takeout|with|and|or|that|which|what|fits?|goes|go|on|oz|mm|in|size|sized|rim|disposable|drink|drinks|beverage|no|less|up|please|kind|type|need|i|it|this|does|do|will|is|are|there|any|one|ones|these|match|matching|matches|also|only|both|listed|you|have)$/;

export interface LidQuery {
  cup?: number;
  family?: Family[];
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
  let text = decimal(query).toLowerCase();
  if (!/\blids?\b/.test(text) && !(/\bcups?\b/.test(text) && /\b(tops?|covers?)\b/.test(text))) return null;
  text = text.replace(/\bsouffl[eé]\b/g, "souffle").replace(/fi[nñ]adene/g, "finadene").replace(/\bno[- ]holes?\b|\bwithout (?:a |the )?(?:straw )?holes?\b|\bsolid\b|\bclosed\b/g, " nohole ").replace(/\bstraw[- ]?less\b/g, " strawless ");
  const out: LidQuery = { noun: "", ounces: [], style: [], odd: [] };
  // A cup's code first, so its digits are never read as ounces.
  const parts = text.split(/[\s,]+/).filter(Boolean);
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
    if (RIMS.some((rim) => rim.mm === Number(n))) out.mm = Number(n);
    else out.ounces.push(Number(n));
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
  const family = familyOf(has, out);
  if (family) out.family = family;
  // "Clear lid" says nothing about the cup, so the message doesn't either.
  const said = words.filter((w) => w !== "clear" || (cupAt >= 0 && !clearLid)).filter((w) => /^(paper|coffee|hot|cold|clear|plastic|foam|styrofoam|portion|sauce|souffle|squat|tall|deli|gourmet|food|soup|tea|iced|brew|smoothie|boba|white)$/.test(w) && !(w === "white" && out.color));
  const thing = has.has("bowl") ? "bowls" : has.has("container") && !has.has("cup") ? "containers" : words.some((w) => /^ramekins?$/.test(w)) ? "ramekins" : has.has("cup") || said.length ? "cups" : "";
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

/** Lids for one cup, by its code. */
function forCup(query: LidQuery, cup: number): LidAnswer {
  const code = codeOf(cup);
  const fit = FITS.get(cup)!;
  const right = (id: number) => styled(query, FACT.get(id)!);
  const yes = fit.yes.filter(right);
  const ask = fit.ask.filter(right);
  const style = styleName(query);
  const named = `${code}, the ${item(cup).size} ${item(cup).title.replace(/^./, (c) => c.toLowerCase()).split(",")[0]}`;
  const questions = new Map([...yes.map((id) => [id, fitQuestion(id, code, true)] as const), ...ask.map((id) => [id, fitQuestion(id, named, false)] as const)]);
  const other = !yes.length && !ask.length && (style ? [...fit.yes, ...fit.ask] : []);
  for (const id of other || []) questions.set(id, fitQuestion(id, code, fit.yes.includes(id)));
  const near = other || ask;
  return {
    found: yes.map(item),
    near: near.map(item),
    nearTitle: other ? `Other lids for ${code}` : fit.mm ? (near.some((id) => !FACT.get(id)!.mm) ? "Listed by ounces, with no rim. Ask if it fits" : `Same ${fit.mm} mm rim. Ask if ${near.length > 1 ? "they fit" : "it fits"}`) : "Same ounces. Ask if it fits",
    head: yes.length ? undefined : `No ${style ? `${style} ` : ""}lid is ${near.some((id) => !FACT.get(id)!.mm && fit.mm) ? "confirmed" : "listed"} for ${code}`,
    say: !yes.length && ask.length ? `The list doesn't say ${ask.length > 1 ? "these fit" : "this fits"} ${code}.` : undefined,
    questions,
    about: `Which ${style ? `${style} ` : ""}lid fits ${named}? ${PRICE}`,
  };
}

/** Answers a lid search. `words` is the search as typed. */
export function lidSearch(query: LidQuery): LidAnswer | null {
  if (query.cup !== undefined) return forCup(query, query.cup);
  const { ounces: sizes, mm } = query;
  const family = (one: LidFact) => !query.family || query.family.includes(one.family);
  const shaped = (one: LidFact) => !query.shape || (one.shape ?? (one.family === "portion" && sizes.length && !sizes.includes(1) ? query.shape : undefined)) === query.shape;
  const sized = (one: LidFact) => sizes.every((oz) => holds(one, oz));
  const rimmed = (one: LidFact) => mm === undefined || one.mm === mm;
  let found = FACTS.filter((one) => family(one) && shaped(one) && sized(one) && rimmed(one) && styled(query, one));
  // Two rows share FP-PL200-PET. The one titled with the size asked for speaks for both.
  if (sizes.length && found.some((one) => one.id === 195)) found = found.filter((one) => one.id !== 190);

  // Cups at the right size whose rim has a lid that isn't listed for them: ask about those.
  const open = new Map<number, string>();
  for (const rim of RIMS) {
    if (query.family && !query.family.includes(KIND_OF[rim.kind])) continue;
    if (mm !== undefined && mm !== rim.mm) continue;
    if (!sizes.length && mm === undefined) continue;
    for (const cup of rim.cups) {
      if (!sizes.every((oz) => oz >= (cup.low ?? cup.oz) && oz <= cup.oz)) continue;
      for (const id of rim.lids.filter((lid) => !covers(lid, cup) || (lid.noRim && mm !== undefined)).flatMap((lid) => lid.ids)) {
        if (!found.some((one) => one.id === id) && styled(query, FACT.get(id)!)) open.set(id, `${rim.mm} mm`);
      }
    }
  }
  const size = query.span ? `${query.span} oz` : sizes.length ? ounces(sizes) : "";
  const style = styleName(query);
  const wanted = (one: LidFact) => `${size && `${size} `}${query.noun || ON[one.family].replace(/^(clear|hot|styrofoam|squat plastic|portion|food) /, "")}${mm === undefined ? "" : ` with ${an(`${mm} mm rim`)}`}`;
  const questions = new Map<number, string>();
  const told = sizes.length > 0 || mm !== undefined || (query.noun !== "" && query.noun !== "cups");
  if (told) for (const one of found) questions.set(one.id, one.family === "container" ? `Does ${codeOf(one.id)} fit your ${size || ""}${size && " "}styrofoam containers? ${PRICE}` : fitQuestion(one.id, wanted(one), true));
  for (const id of open.keys()) questions.set(id, fitQuestion(id, wanted(FACT.get(id)!), false));

  const kinds = new Set(found.map((one) => one.family));
  const rims = [...new Set(found.filter((one) => one.family === "clear").map((one) => one.mm))];
  const answer: LidAnswer = { found: found.map((one) => item(one.id)), near: [...open.keys()].map(item), questions };
  if (open.size) {
    const rim = [...new Set(open.values())].join(" and ");
    answer.nearTitle = [...open.keys()].every((id) => !FACT.get(id)!.mm) ? "Listed for an 8 oz hot cup, with no lid rim given. Ask if it fits" : `Same ${rim} rim, but not listed for ${size || "every size"}. Ask if ${open.size > 1 ? "they fit" : "it fits"}`;
  }
  if (found.length) {
    if (sizes.length === 1 && kinds.has("portion") && sizes[0] === 1 && !query.shape) answer.say = "The 1 oz portion cup comes squat and tall. Each takes its own lid.";
    else if (sizes.length && !query.family && kinds.size > 1) answer.say = `Several kinds of ${size} cup have lids here. Check the kind of cup beside each one.`;
    else if (sizes.length && kinds.size === 1 && rims.length > 1) answer.say = `Clear ${size} cups come with ${rims.join(" and ")} mm rims. Check the rim on yours.`;
    return answer;
  }
  const what = [size, style, query.noun && query.noun.replace(/s$/, "")].filter(Boolean).join(" ");
  // C-KDL508 is listed for an 8 oz hot cup, only without a rim, so that one is unconfirmed, not unlisted.
  answer.head = `No lid is ${open.size && [...open.keys()].every((id) => !FACT.get(id)!.mm) ? "confirmed" : "listed"} for ${what || mm ? an(`${[size, query.noun.replace(/s$/, "") || (size ? "cup" : "")].filter(Boolean).join(" ")}${mm === undefined ? "" : `${size || query.noun ? " with " : ""}${size || query.noun ? an(`${mm} mm rim`) : `${mm} mm rim`}`}`.trim()) : "that"}`;
  if (style && !open.size) answer.head = `No ${style} lid is listed for ${an([size, query.noun.replace(/s$/, "") || "cup"].filter(Boolean).join(" "))}`;
  if (open.size) return answer;
  // Nothing at that size. The same kind of lid for other sizes can still help, under its own heading.
  const loose = [
    { title: "Right size, but no lid color is listed", of: FACTS.filter((one) => query.color && family(one) && shaped(one) && sized(one) && rimmed(one) && styled({ ...query, color: undefined }, one)) },
    { title: "Same cup, another kind of lid", of: FACTS.filter((one) => style && family(one) && shaped(one) && sized(one) && rimmed(one)) },
    { title: "For other sizes, not this one", of: FACTS.filter((one) => query.family && family(one) && styled(query, one)) },
    { title: "Other rims on the list", of: FACTS.filter((one) => mm !== undefined && one.mm !== undefined && Math.abs(one.mm - mm) <= 6 && family(one)) },
  ].find((group) => group.of.length);
  if (loose) {
    const far = (one: LidFact) => (sizes.length ? Math.min(...sizes.map((oz) => Math.min(...(one.only ?? [one.from, one.to]).map((n) => Math.abs(n - oz))))) : 0);
    answer.near = [...loose.of].sort((a, b) => far(a) - far(b)).slice(0, 6).map((one) => item(one.id));
    answer.nearTitle = loose.title;
  }
  return answer;
}
