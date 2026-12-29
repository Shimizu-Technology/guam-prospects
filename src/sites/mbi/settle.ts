import { refusals, ruledOut } from "../../kit/guard.ts";
import { mayBeInside } from "./either.ts";
import type { Found } from "./find.ts";
import type { Product } from "./hours";
import { has, list, sizesIn, UNIT } from "./words.ts";

/** Orders put plainly before the search: number words, how a thing is packed, and what follows a "no". */

const NUMBERS = new Map("one two three four five six seven eight nine ten eleven twelve".split(" ").map((word, at) => [word, at + 1]));
for (const [word, n] of [["fifteen", 15], ["sixteen", 16], ["eighteen", 18], ["twenty", 20], ["twenty four", 24], ["thirty", 30], ["ninety", 90]] as const) NUMBERS.set(word, n);
const NUMBER = [...NUMBERS.keys()].sort((a, b) => b.length - a.length).map((word) => word.replace(" ", "[ -]")).join("|");
const UNITS = [...UNIT.keys()].filter((unit) => unit.length > 2).sort((a, b) => b.length - a.length).join("|");
const DOZEN = new RegExp(String.raw`\b(?:(\d+|${NUMBER}|an?|half(?: an?)?)[ -]+)?dozen(?=[ -]+(?:${UNITS}|ct|pk|pc|pcs)\b|\s+only\b|\s*$)`, "gi");
const COUNT = new RegExp(String.raw`\b(${NUMBER})[ -]+(?=(?:fl\.? ?)?(?:${UNITS}|oz|lb|kg|ml|ct|pk)\b)`, "gi");
const HALF = new RegExp(String.raw`\bhalf[ -](?:an? )?(?=(?:liter|litre|gallon|pound|kilo)s?\b)`, "gi");
const valueOf = (word: string) => NUMBERS.get(word.toLowerCase().replace("-", " ")) ?? Number(word);
/** "Eight pack", "a dozen", "one liter": the number is read like digits. */
export const inDigits = (text: string) =>
  text
    .replace(DOZEN, (all, many: string | undefined, at: number) => {
      const n = 12 * (/^half/i.test(many ?? "") ? 0.5 : !many || /^an?$/i.test(many) ? 1 : valueOf(many));
      const next = text.slice(at + all.length);
      return /^[ -]+\p{L}/u.test(next) && !/^\s+only/i.test(next) ? `${n}` : `${n} ct`;
    })
    .replace(HALF, "0.5 ")
    .replace(COUNT, (_, word: string) => `${valueOf(word)} `);

const PACKED = [["cans", "canned|cans?"], ["bottles", "bottled|bottles?"], ["cartons", "cartons?"], ["jars", "jars?"], ["tubs", "tubs?"], ["pouches", "pouch(?:es)?"], ["bags", "bagged|bags?"]] as const;
const HOW = PACKED.map(([, words]) => words).join("|");
const holder = (word: string) => PACKED.find(([, words]) => new RegExp(`^(?:${words})$`, "i").test(word))?.[0] ?? word;
const TAIL = String.raw`(?:\s+(?:ones?|please|pls|thanks))*[\s.!]*$`;
const NOT = String.raw`(?:no|not|never|nothing)(?:\s+(?:in|the|a|an|any))*`;
/** "No bottled tea just canned", "black tea in a can not a bottle": still tea, and only the one way of packing it. */
function packed(line: string): string {
  const first = new RegExp(String.raw`^\s*${NOT}\s+(${HOW})\s+([^,;.]+?)[\s,;.–-]+(?:(?:but|we|i|want|need|send|the|in)\s+)*(?:just|only)\s+(?:(?:the|in|a|send|want)\s+)*(${HOW})${TAIL}`, "i").exec(line);
  if (first?.[1] && first[2] && first[3] && holder(first[1]) !== holder(first[3])) return `${first[2]} in ${holder(first[3])} only`;
  const last = new RegExp(String.raw`^(.*?)\b(?:(?:in|the|a|an|just|only)\s+)*(${HOW})\b([^,;.]*?)[\s,]+(?:but\s+|and\s+)?${NOT}\s+(${HOW})${TAIL}`, "i").exec(line);
  if (!last?.[2] || !last[4] || holder(last[2]) === holder(last[4])) return line;
  const thing = `${last[1]} ${last[3]}`.replace(/\s+/g, " ").trim();
  // "3 cans, no bottles" is an amount, and "no" or "or" before it makes it something else.
  if (!/\p{L}{3}/u.test(thing) || /\d\s*$/.test(last[1] ?? "") || /\b(?:no|not|or|without)\b/i.test(thing)) return line;
  return `${thing.replace(/[\s,]+$/, "")} in ${holder(last[2])} only`;
}
const REASON = /(?:[\s,;.]+(?:because|cause|cuz|coz|since)\s+|\s*[,;.]\s*(?=(?:(?:our|my|the|most|some) )*(?:customers?|kids?|guests?|people|boss|chef|staff|family|nobody|no one|they|it|those|these)\b(?: \p{L}+)? (?:hates?|dislikes?|never|always|do(?:es)?(?: not|n['’]?t)|did(?: not|n['’]?t)|ca(?:nnot|n['’]?t)|is|are|was|were|goes|go|went|breaks?|broke|melts?|melted|leaks?|leaked|taste|tastes|buys?|eats?|likes?|complain|complained)\b))([^,;.\n]+)([\s.!]*)$/iu;
/** "No Doritos, our kids hate them": why they don't want it isn't part of the order. A reason that names a product or a diet stays. */
export function withoutReason(text: string, known: (word: string) => boolean): string {
  const [, why = "", end = ""] = REASON.exec(text) ?? [];
  if (!why || /allerg|sick|diet|halal|kosher|vegan|celiac|diabet|pregnan|contain|made|has\b|have\b/i.test(why) || list(why.replace(/^\W*(?:(?:our|my|the|most|some) )*(?:kids?|customers?|guests?|people|family)\b/i, "")).some(known)) return text;
  const before = text.replace(REASON, "");
  return refusals(before).refused.length > 0 ? before + end : text;
}
const NOT_IN = new RegExp(String.raw`not\s+in\s+(?:(?:a|the|any)\s+)?(${HOW})`, "gi");
export const packedOnly = (typed: string) => {
  const text = typed.replace(NOT_IN, (_, word: string) => `no ${holder(word)}`);
  const whole = packed(text);
  return whole !== text ? whole : text.split(/([,;\n]\s*)/).map((part, at) => (at % 2 ? part : packed(part))).join("");
};

/** The same order in fewer turns of phrase. */
const SHORTHAND: [RegExp, string][] = [
  [/\banti[ -]?(?:bacterial|microbial|bac)\b/gi, "antibacterial"],
  [/\bcr[eè]me cheese\b/gi, "cream cheese"],
  [/\b(?:infants?|bab(?:y|ies)|newborns?)(?:['’]?s)? (?:cow )?milk\b|\bmilk (?:powder )?for (?:(?:an?|the|my|our|his|her|their|\d+)[ -])*(?:(?:new|little|small|months?|mos?|old|week|weeks)[ -])*(?:infants?|bab(?:y|ies)|newborns?)\b(?! (?:formula|food|cereal|snacks?|puffs?)\b)/gi, "baby milk"],
  [/^\s*(?:(?:we|i)(?:['’]ve| have)? )?(?:stopped|quit) (?:using|buying|selling|ordering|carrying) /i, "no "],
  [/^\s*(?:is|are) there no more ([^,;.!?]+)\?*\s*$/i, "any $1"],
  [/(?<=\b(?:cartons?|packs?|bars?|bottles?|cans?|cups?) )hold (?=the |\p{L})/giu, "no "],
  [/\bno need(?: (?:for|of|the))? (?=\p{L})/giu, "no "],
  [/(^|[\s,])!\s?(?=\p{L})/gu, "$1no "],
  [/(^|[,;]\s*)((?:\p{L}[\p{L}’'-]*\s+){1,4})x(?=\s*[,;])/giu, "$1no $2"],
  [/^((?=\s*\S+\s+(?!not\b)\S).*?\b(\p{L}{3,})\b.*?),?\s+not (?:the )?(?:regular|normal|plain|ordinary|usual) \2[\s.!]*$/iu, "$1"],
];
export const inFull = (text: string) => SHORTHAND.reduce((said, [short, full]) => said.replace(short, full), text);

/** "No milk, but creamer": the one they named, as long as the other isn't something they may not eat. */
export function butThis(text: string, search: Search): Found | undefined {
  const { no, want } = /^\W*(?:no|not)(?: the| any| more)*\s+(?<no>[^,;.!?]+?),?\s+but\s+(?:(?:yes|we|i|need|want|send|get|the|some|just|only)\s+)*(?:to\s+)?(?<want>[^,;.!?]+?)[\s.!]*$/i.exec(text)?.groups ?? {};
  if (!no || !want || mayBeInside(text, no) || /\b(?:no|not|or)\b/i.test(want) || !ruledOut(text, no)) return undefined;
  const [theirs, all] = [search(no), search(want)];
  if (!plain(theirs) || !plain(all) || !theirs.whole || !all.whole) return undefined;
  // Milk is in chocolate and ice cream, and no row says so.
  const items = all.items.filter((p) => !theirs.items.some(({ id }) => id === p.id) && !/chocolate|candy|ice cream|baby/i.test(p.group));
  return items.length > 0 ? { ...all, text, items, like: [], whole: false, refused: true, left: [no.trim()] } : undefined;
}

type Search = (text: string) => Found;
const plain = (found: Found) => !found.unsure && !found.untold && !found.browse && !found.service;
const rowsOf = ({ items, like }: Found) => [...items, ...like];

/** An order that can be read two ways: "pizza, no spaghetti, ketchup and soap". */
export interface Unsettled {
  things: string[];
  /** Their order again, saying they want these, or saying they don't. */
  yes: string;
  no: string;
}
const NO = /^(.*?)(?:^|\s)(?:(?:but|and)\s+)?(?:no|not|without|w\/o|except|skip|minus|hold)(?:\s+(?:the|any|more))*\s+(\S.*)$/i;
/** These start something they want, and so does an amount. */
const WANTS = /^(?:(?:and|but)\s+)?(?:also|plus|then|need|want|send|get|give|add|just|only|we|i|please|pls|can|could|make|instead|any|other|another|plain|regular|do|does|have|got|how|what|which|is|are|maybe|whatever|prices?|quote|looking|cost)\b|^(?:(?:and|but)\s+)?(?:\d|(?:an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|some|more|half)\s)/i;
const AMOUNT_LAST = /\s(?:x\s?)?\d+\s*(?:x|cs|cases?|bx|box(?:es)?|bags?|ctns?|cartons?|pcs|trays?|dozen|each|ea)?\s*$/i;
const THANKS = /[\s,]*\b(?:please|pls|plz|thanks|thank you|thx|tnx|salamat|lang)\b[\s.!]*$/i;

/**
 * "Pizza, no spaghetti, ketchup, soap": what comes after the no is wanted. It could go either way when the list ends in "and", or
 * when it's more of the same thing ("ice cream, no ube, drumstick"), so then they're asked. An amount, "also" or "plus" already
 * says they want it. A word we don't know as a thing changes nothing.
 */
export function afterNo(text: string, search: Search): { text: string; asks?: Unsettled } {
  if (text.length > 400 || !/,/.test(text) || !/\b(?:no|not|without|except|skip|minus|hold)\b|w\/o/i.test(text) || /\n/.test(text)) return { text };
  const parts = text.split(/(\s*[,;]\s*)/);
  const at = (i: number) => parts[i] ?? "";
  const also: number[] = [];
  const ask: { part: number; things: string[] }[] = [];
  let [before, turned] = ["", false];
  for (let i = 0; i < parts.length; i += 2) {
    const [, own = "", refused = ""] = NO.exec(at(i)) ?? [];
    const first = before === "" && !/\p{L}{2}/u.test(own);
    before = [before, refused ? own : at(i)].filter((part) => /\p{L}{2}/u.test(part)).join(", ");
    // What's inside a food is never settled here.
    // "Everything except butter, milk and cheese": all of it is left out.
    if (/^\W*(?:everything|anything|all|any)\b/i.test(before)) return { text };
    if (!refused || (!before && !first) || refused.includes(":") || !ruledOut(at(i), refused) || mayBeInside(text, refused) || /\b(?:just|only|but|send|need|want)\b/i.test(refused)) continue;
    const run: { part: number; things: string[]; found: Found[] }[] = [];
    let [sure, tied] = [false, false];
    for (let next = i + 2; next < parts.length && !at(next - 1).includes(";"); next += 2) {
      const typed = at(next).replace(THANKS, "").replace(/[\s.!]+$/, "").trim();
      if (!typed) continue;
      // "Chips not spicy, juice not mango": the juice is wanted, and has a no of its own.
      const its = NO.exec(typed)?.[1]?.trim();
      const said = (its || typed).replace(AMOUNT_LAST, "");
      if (WANTS.test(said) || (!its && NO.test(` ${typed}`)) || /\b(?:or|nor|no|not|only|just|for|by|is|are|was|were)\b/i.test(said) || sizesIn(said).length > 0) break;
      // "Maui Onion & Garlic" is one flavor's name.
      const bare = said.replace(/^and\s+/i, "");
      const named = /\s(?:and|&)\s/i.test(bare) && rowsOf(search(bare)).some((p) => [p.name, ...(p.kinds ?? [])].some((name) => list(name).join(" ") === list(bare).join(" ")));
      const things = named ? [bare] : bare.split(/\s+(?:and|&)\s+/i);
      const found = things.map(search);
      // The kit already takes it for refused, or it isn't a thing at all.
      if (ruledOut(text, said) || things.some((name) => name.split(/\s+/).length > 5) || !found.every((one) => plain(one) && (rowsOf(one).length > 0 || one.known))) break;
      run.push({ part: next, things, found });
      // "Not on the pizza, lasagna please": the please goes with what they want. "No lasagna, party size and shake please" is one long no.
      sure ||= said !== typed || (first && things.length === 1 && !/^and\s/i.test(said) && /\b(?:please|pls|plz)\b/i.test(at(next)));
      tied ||= things.length > 1 || (run.length > 1 && /^and\s/i.test(said));
      if (its) break;
    }
    const last = run.at(-1);
    // "Ty, no gum, chips": they asked for nothing before the no, so it isn't "this, not that".
    const asked = !last ? [] : first ? rowsOf(search(refused)) : search(before).items;
    if (!last || asked.length === 0) continue;
    // "Hold the Doritos, chips": the wider thing after the no is wanted, and reads right as it is.
    if (first && run.some(({ found }) => asked.every((p) => found.some(({ items }) => items.some(({ id }) => id === p.id))))) continue;
    turned ||= first;
    const same = ({ things, found }: (typeof run)[number]) => {
      // "D" may be on its way to Doritos.
      const rows = found.flatMap((one) => (one.started ? rowsOf(one) : one.items));
      // Only a bare name reads as one more thing they don't want.
      if (first) return rows.some((p) => [p.brand, p.name, ...(p.kinds ?? []), ...p.is].some((name) => things.some((thing) => list(name).join(" ") === list(thing).join(" ")))) && rows.some((p) => asked.some(({ group }) => group === p.group));
      return asked.some((p) => rows.some(({ id }) => id === p.id) || things.some((thing) => !has(list(p.brand), list(thing)) && has(list([p.name, ...(p.kinds ?? [])].join(" , ")), list(thing))));
    };
    for (const one of run) {
      if (!sure && (tied || same(one))) ask.push(one);
      else also.push(one.part);
    }
    before = [before, ...run.flatMap(({ things }) => things)].filter(Boolean).join(", ");
    i = last.part - 2;
  }
  if (also.length + ask.length === 0) return { text };
  const say = (yes: number[], no: typeof ask) => {
    const next = [...parts];
    for (const part of yes) next[part] = `also ${at(part).replace(/^and\s+/i, "")}`;
    for (const { part, things } of no) next[part] = `${things.map((thing) => `no ${thing}`).join(", ")}${THANKS.exec(at(part))?.[0] ?? ""}`;
    // "No ube, drumstick" reads best the other way round: "drumstick, no ube".
    const turn = turned && no.length === 0 && next.length > 2;
    return turn ? `${next.slice(2).join("").replace(/^also /, "").replace(THANKS, "").replace(/[\s.,;]+$/, "")}, ${at(0).trim()}` : next.join("");
  };
  if (ask.length === 0) {
    // A no that comes first usually reads right as it is.
    const now = turned ? search(text) : undefined;
    return { text: now && plain(now) && rowsOf(now).length > 0 ? text : say(also, []) };
  }
  // The answer changes only what they were asked about.
  return { text: say(also, ask), asks: { things: ask.flatMap(({ things }) => things), yes: say(ask.map(({ part }) => part), []), no: say([], ask) } };
}

const LAST_NO = /^(.+?)[\s,;]+(?:but\s+|and\s+)?(?:no|not|without|w\/o|except|skip|minus)(?:\s+(?:the|any|in))*\s+((?:(?!\b(?:no|not|without|except|skip|minus|or|and|just|only|but)\b)[^,;/&\n])+?)(?:[\s,]*\b(?:please|pls|plz|thanks|thank you|thx)\b)*[\s.!]*$/i;
/** "Soap no hand", "chips no 6.5 oz": the search can't place the word, but some rows print it, so the others are what they want. */
export function theOthers(text: string, search: Search, kept: (p: Product) => Product | undefined): Found | undefined {
  const [, want, no] = LAST_NO.exec(text) ?? [];
  if (!want || !no || !ruledOut(text, no) || mayBeInside(text, no) || refusals(no).refused.length > 0) return undefined;
  const all = search(want);
  if (!plain(all) || rowsOf(all).length === 0) return undefined;
  const [items, like] = [all.items, all.like].map((rows) => rows.flatMap((p) => kept(p) ?? [])) as [Product[], Product[]];
  const left = [...items, ...like];
  if (left.length === 0 || (left.length === rowsOf(all).length && left.every((p, at) => p === rowsOf(all)[at]))) return undefined;
  return { ...all, text, items, like, whole: false, known: false, refused: true, left: [...all.left, no.trim()] };
}
