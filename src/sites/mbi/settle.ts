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

type Search = (text: string) => Found;
const plain = (found: Found) => !found.unsure && !found.untold && !found.browse && !found.service;
const rowsOf = ({ items, like }: Found) => [...items, ...like];

/** An order that can be read two ways: "pizza, no spaghetti, ketchup, soap". */
export interface Unsettled {
  things: string[];
  /** Their order again, saying they want these, or saying they don't. */
  yes: string;
  no: string;
}
const NO = /^(.*?)(?:^|\s)(?:(?:but|and)\s+)?(?:no|not|without|w\/o|except|skip|minus|hold)(?:\s+(?:the|any|more))*\s+(\S.*)$/i;
/** These start something they want, and so does an amount. */
const WANTS = /^(?:(?:and|but)\s+)?(?:also|plus|then|need|want|send|get|give|add|just|only|we|i|please|pls|can|could|make|instead|\d|(?:an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|some|more|half)\s)/i;
const THANKS = /[\s,]*\b(?:please|pls|plz|thanks|thank you|thx|tnx|salamat)\b[\s.!]*$/i;

/**
 * "Pizza, no spaghetti, ketchup": one thing after the no is wanted. A list after it, or a lone flavor, can be read two ways, so
 * they're asked. An amount, "also" or "plus" already says they want it. A word we don't know as a thing changes nothing.
 */
export function afterNo(text: string, search: Search): { text: string; asks?: Unsettled } {
  if (text.length > 400 || !/,/.test(text) || !/\b(?:no|not|without|except|skip|minus|hold)\b|w\/o/i.test(text) || /\n/.test(text)) return { text };
  const parts = text.split(/(\s*[,;]\s*)/);
  const at = (i: number) => parts[i] ?? "";
  const runs: { from: number; to: number; things: string[]; ask: boolean }[] = [];
  let before = "";
  for (let i = 0; i < parts.length; i += 2) {
    const [, own = "", refused = ""] = NO.exec(at(i)) ?? [];
    before = [before, refused ? own : at(i)].filter((part) => /\p{L}{2}/u.test(part)).join(", ");
    // What's inside a food is never settled here.
    if (!refused || !before || !ruledOut(at(i), refused) || mayBeInside(text, refused) || /\b(?:just|only|but|send|need|want)\b/i.test(refused)) continue;
    const things: string[] = [];
    let to = i;
    for (let next = i + 2; next < parts.length && !at(next - 1).includes(";"); next += 2) {
      const said = at(next).replace(THANKS, "").replace(/[\s.!]+$/, "").trim();
      if (!said) continue;
      if (WANTS.test(said) || NO.test(` ${said}`) || /\b(?:or|nor|no|not|only|just|for|by|is|are|was|were)\b/i.test(said) || sizesIn(said).length > 0) break;
      const names = said.replace(/^and\s+/i, "").split(/\s+(?:and|&)\s+/i);
      const found = names.map(search);
      // The kit already takes it for refused, or it isn't a thing at all.
      if (ruledOut(text, said) || names.some((name) => name.split(/\s+/).length > 5) || !found.every((one) => plain(one) && (rowsOf(one).length > 0 || one.known))) break;
      things.push(...names);
      to = next;
    }
    // "Ty, no gum, chips": they asked for nothing before the no, so it isn't "this, not that".
    const asked = things.length > 0 ? rowsOf(search(before)) : [];
    if (asked.length === 0) continue;
    const said = list(things[0] ?? "");
    // "Ice cream, no vanilla, chocolate": a flavor of what they asked for, not another thing.
    const sort = things.length === 1 && asked.some((p) => !has(list(p.brand), said) && has(list([p.name, ...(p.kinds ?? [])].join(" , ")), said));
    runs.push({ from: i + 2, to, things, ask: things.length > 1 || sort });
    before = [before, ...things].join(", ");
    i = to;
  }
  if (runs.length === 0) return { text };
  const say = (how: (run: (typeof runs)[number]) => "also" | "no" | "") => {
    const next = [...parts];
    for (const run of runs) {
      const word = how(run);
      if (word === "also") next[run.from] = `also ${at(run.from).replace(/^and\s+/i, "")}`;
      else if (word === "no") next.splice(run.from, run.to - run.from + 1, `${run.things.map((thing) => `no ${thing}`).join(", ")}${/[\s,]*(?:please|pls|plz|thanks|thank you|thx)[\s.!]*$/i.exec(at(run.to))?.[0] ?? ""}`, ...Array.from({ length: run.to - run.from }, () => ""));
    }
    return next.join("");
  };
  const first = runs.find(({ ask }) => ask);
  if (!first) return { text: say(() => "also") };
  // The answer changes only what they were asked about.
  return { text: say(({ ask }) => (ask ? "no" : "also")), asks: { things: first.things, yes: say((run) => (run === first ? "also" : "")), no: say((run) => (run === first ? "no" : "")) } };
}

const LAST_NO = /^(.+?)[\s,;]+(?:but\s+|and\s+)?(?:no|not|without|w\/o|except|skip|minus)(?:\s+(?:the|any|in))*\s+((?:(?!\b(?:no|not|without|except|skip|minus|or|and|just|only|but)\b)[^,;\n])+?)(?:[\s,]*\b(?:please|pls|plz|thanks|thank you|thx)\b)*[\s.!]*$/i;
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
