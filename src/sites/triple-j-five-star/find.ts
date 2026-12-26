import { fold } from "../../kit/search";
import { BRANDS, CUTS, itemById, type Item } from "./data";
import type { Island } from "./island";
import { begins, guess, KINDS, keyOf, KNOWN, LONGEST, senseOf, single, type Sense } from "./words";

/** One stretch of what was typed, and what it means. `text` is always the buyer's own spelling. */
export interface Piece {
  is: Sense | { is: "size"; count: boolean; packed: boolean } | { is: "when" } | { is: "comma" } | { is: "unknown" } | { is: "part"; senses: Sense[] };
  words: string[];
  text: string;
}
/** Everything asked about one thing. "Brisket, 10 lb, for tacos" is one want. "Brisket and fries" is two. */
export interface Want {
  /** What it is, in order: names, foods, and the words that describe them. */
  what: Piece[];
  /** What it's for: "for tacos". */
  use: string;
  sizes: string[];
  /** What they've said about the pack: its size, only the weight, or nothing. */
  packed: "pack" | "weight" | "";
  named: string[];
  related: string[];
  close: string[];
  /** Cuts for something they want to cook. */
  cook: string[];
}
export interface Typed {
  wants: Want[];
  island: Island | null;
  /** They typed a price word, so the price is the question. */
  price: boolean;
  when: string;
  /** How many: "2 cases". It goes in the message and is never matched against anything. */
  counts: string[];
  service: string[];
  /** Their whole text, tidied. */
  raw: string;
}

const NUMBER = "(?:(?:\\d+ (?=\\d+/))?\\d+(?:[.,]\\d+)?(?:\\s?[-/x×]\\s?\\d+(?:\\.\\d+)?)*[\\s-]?|(?:half a|half|quarter|one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|a couple(?: of)?|a)[\\s-])";
const WEIGHT = "lbs?|pounds?|oz|ounces?|kgs?|kilos?|kilograms?|grams?|g|gal|gals|gallons?|liters?|litres?|ml|l|qt|quarts?|pints?|inch(?:es)?(?: thick)?|ct|count|pk|pcs?|pieces?|slices?|packs?";
const HOLDS = "cases?|cs|boxes|box|bags?|trays?|tubs?|bottles?|btls?|cans?|dozen|doz|cartons?|pallets?|containers?|jars?|sticks?";
const DAY = "mon(?:day)?|tues?(?:day)?|wed(?:nesday)?|thurs?(?:day)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?|tomorrow|today|tonight|week|weekend|month|christmas|thanksgiving|new years?(?: eve)?|easter|noon";
/** Sizes, counts and dates come out before the words are read. Each is carried into the message, never matched. */
const MEASURES: [RegExp, (m: string) => Piece["is"]][] = [
  [/(?:one|two|three|four|five|six|single|double|triple|\d)[\s-]?bones?(?![\s-]?in\b)/iy, () => ({ is: "spec", say: "" })],
  [new RegExp(`(?:${HOLDS}|packs?) of (?:\\d+|a dozen|twelve|six)\\b`, "iy"), () => ({ is: "size", count: false, packed: true })],
  [/\d+\s?(?:%|percent\b|people\b|pax\b|guests\b)/iy, () => ({ is: "plain" })],
  [/#\s?\d+(?:\s?cans?)?\b/iy, () => ({ is: "size", count: false, packed: true })],
  [new RegExp(`${NUMBER}(?:${WEIGHT})\\b(?:[\\s-](?:${HOLDS}|avg|average|each|portions?(?! (?:cut|control))))?(?!\\s?and cream)`, "iy"), () => ({ is: "size", count: false, packed: true })],
  [new RegExp(`${NUMBER}(?:${HOLDS})\\b(?: (?:each|per|a) (?:day|week|month))?`, "iy"), () => ({ is: "size", count: true, packed: false })],
  [/quarter[\s-]?pounders?\b/iy, () => ({ is: "size", count: false, packed: false })],
  [/\d+\s?\/\s?\d+\b/iy, () => ({ is: "size", count: false, packed: false })],
  [new RegExp(`(?:(?:by|before|on|this|next|until) )?(?:this |next |the )?(?:${DAY})\\b|asap\\b|as soon as possible`, "iy"), () => ({ is: "when" })],
  [/(?:by the |per )?cases?\b/iy, () => ({ is: "size", count: false, packed: false })],
  [/\d+(?:[.,]\d+)?(?![\p{L}\d])/iuy, () => ({ is: "size", count: true, packed: false })],
];
const BONES: Record<string, string> = { "1": "one", single: "one", "2": "two", double: "two", "3": "three", triple: "three", "4": "four", "5": "five" };

/** Cuts the text into pieces, longest known phrase first, then unfinished words, then likely misspellings. */
function pieces(typed: string): Piece[] {
  const text = typed.normalize("NFKC").replace(/⁄/g, "/").replace(/[’‘`´]/g, "’");
  type Token = { word: string; start: number; end: number; piece?: Piece };
  const tokens: Token[] = [];
  let at = 0;
  while (at < text.length) {
    const before = text[at - 1] ?? " ";
    const measure = !/[\p{L}\d]/u.test(before) && MEASURES.map(([pattern, sense]) => {
      pattern.lastIndex = at;
      const hit = pattern.exec(text)?.[0];
      return hit && !senseOf(keyOf(fold(hit).split(" "))) ? { hit, is: sense(hit) } : undefined;
    }).find(Boolean);
    if (measure) {
      const { hit, is } = measure;
      const words = fold(hit).split(" ");
      const bones = is.is === "spec" ? `${BONES[words[0]?.replace(/bones?$/, "") ?? ""] ?? words[0]}-bone` : "";
      tokens.push({ word: "", start: at, end: at + hit.length, piece: { is: is.is === "spec" ? { is: "spec", say: bones } : is, words, text: hit.trim() } });
      at += hit.length;
      continue;
    }
    const word = /[\p{L}\p{M}\d]+(?:[’'.][\p{L}\p{M}\d]+)*[’']?/uy;
    word.lastIndex = at;
    const hit = word.exec(text)?.[0];
    if (hit) {
      tokens.push({ word: fold(hit).replace(/ /g, ""), start: at, end: at + hit.length });
      at += hit.length;
      continue;
    }
    if (/[,;+&/\n]/.test(text[at] as string)) tokens.push({ word: "", start: at, end: at + 1, piece: { is: { is: "comma" }, words: [], text: text[at] as string } });
    at += 1;
  }

  const out: Piece[] = [];
  const run = (from: number, to: number) => tokens.slice(from, to);
  for (let i = 0; i < tokens.length; ) {
    const token = tokens[i] as Token;
    if (token.piece) {
      out.push(token.piece);
      i += 1;
      continue;
    }
    let room = 1;
    while (room < LONGEST && tokens[i + room] && !tokens[i + room]?.piece) room += 1;
    const make = (n: number, is: Piece["is"]): Piece => ({ is, words: run(i, i + n).map((t) => t.word), text: text.slice(token.start, tokens[i + n - 1]?.end) });
    const joined = (n: number) => keyOf(run(i, i + n).map((t) => t.word));
    let hit: Piece | undefined;
    for (let n = room; n > 0 && !hit; n -= 1) {
      const sense = senseOf(joined(n));
      if (sense) hit = make(n, sense);
    }
    const known = (n: number) => run(i, i + n).every((t) => KNOWN.has(single(t.word)));
    // The last word may only be half typed.
    if (i + room === tokens.length && (!hit || (hit.words.length < room && !known(room)))) {
      const start = run(i, i + room).map((t) => t.word).join("");
      const senses = room > 1 || out.length > 0 ? (start.length > 2 ? begins(start) : []) : begins(start);
      if (senses.length > 0) hit = make(room, { is: "part", senses });
    }
    if (!hit || (hit.is.is === "lead" && hit.words.length < room)) {
      let best: { n: number; sense: Sense; off: number } | undefined;
      for (let n = Math.min(room, 4); n > 0; n -= 1) {
        if (known(n)) continue;
        const near = guess(joined(n));
        if (near && near.off < (best?.off ?? 9)) best = { n, ...near };
      }
      if (best) hit = make(best.n, best.sense);
    }
    hit ??= make(1, { is: "unknown" });
    out.push(hit);
    i += hit.words.length;
  }
  return out;
}

/** Text typed in capitals reads as shouting once it's inside a sentence. */
const calm = (typed: string) => (/[A-Z]{4}/.test(typed) && typed === typed.toUpperCase() ? typed.toLowerCase() : typed);

/** "by friday" is "by Friday". */
const dated = (text: string) => text.replace(/\b(mon|tues?|wed|thurs?|fri|sat|sun|christmas|thanksgiving|new year|easter)(?=(?:day|nesday|urday)?s?\b)/g, (d) => d.charAt(0).toUpperCase() + d.slice(1));

const is = (...kinds: Piece["is"]["is"][]) => (p: Piece) => kinds.includes(p.is.is);
const THING = is("cut", "dish", "brand", "kind", "beef", "meat", "steak", "roast", "cab", "use", "other", "animal", "rival", "unknown", "part");
const JOINS = (p: Piece) => is("comma", "and")(p) || (p.is.is === "lead" && /^(also|or)$/.test(p.words.join(" ")));
const ids = (list: Piece[]) => [...new Set(list.flatMap((p) => ("ids" in p.is && p.is.ids) || []))];
const EVERY_CUT = CUTS.map((c) => c.id);
const STEAKS = ["ribeye", "strip", "t-bone", "tomahawk", "tenderloin"];

/** The kinds of food these words name, when every one of them belongs: "chicken wings", not "chicken broth". */
function kindsIn(list: Piece[]): { full: string[]; partly: string[] } {
  const heads = [...new Set(list.flatMap((p) => (p.is.is === "kind" ? [p.is.kind] : [])))];
  const rest = list.filter((p) => !is("spec", "grade", "diet", "plain", "size", "part")(p));
  const fits = (kind: number) => rest.every((p) => (p.is.is === "kind" && p.is.kind === kind) || p.words.every((w) => KINDS[kind]?.with.has(single(w))));
  const brands = (kinds: number[]) => [...new Set(kinds.flatMap((k) => KINDS[k]?.brands ?? []))];
  return { full: brands(heads.filter(fits)), partly: brands(heads) };
}

/** What on this page answers one want. */
function look(what: Piece[]): Pick<Want, "named" | "related" | "close" | "cook"> {
  const brands = what.flatMap((p) => (p.is.is === "brand" ? [p.is.id] : []));
  const rest = what.filter((p) => p.is.is !== "brand");
  const kinds = kindsIn(rest);
  const changed = what.some(is("other", "animal", "rival"));
  const cab = what.some(is("cab")) ? ["cab"] : [];
  const none = { named: [...brands, ...cab], related: [] as string[], close: [] as string[], cook: [] as string[] };
  const without = (list: string[], ...lists: string[][]) => list.filter((id) => !lists.some((l) => l.includes(id)));

  if (kinds.full.length > 0) return { ...none, related: without(kinds.full, none.named) };

  const cuts = what.filter(is("cut"));
  const dishes = what.filter(is("dish"));
  if (cuts.length > 0 || dishes.length > 0) {
    // "Strip loin kalbi" is about strip loin. "Kalbi" alone could be either cut that's been cooked that way.
    const wanted = ids(cuts.length > 0 ? cuts : dishes);
    const near = [...cuts, ...(cuts.length > 0 ? [] : dishes)].flatMap((p) => ("near" in p.is && p.is.near) || []);
    const bone = what.some((p) => p.is.is === "spec" && /^(bone-in|\w+-bone)$/.test(p.is.say));
    const first = bone && wanted.includes("ribeye") && wanted.includes("rib-roast") ? [...without(wanted, ["rib-roast"]), "tomahawk", "rib-roast"] : wanted;
    // Wagyu ribeye is near ribeye. A fish burger isn't near a beef patty.
    const byName = cuts.some((p) => p.is.is === "cut" && !p.is.as);
    if (changed || kinds.partly.length > 0) return { ...none, close: without(byName ? first.slice(0, 1) : [], none.named) };
    return { ...none, named: [...new Set([...brands, ...first, ...cab])], related: without(near, first, none.named) };
  }

  const parts = what.flatMap((p) => (p.is.is === "part" ? p.is.senses : []));
  if (parts.length > 0) {
    const starts = [...new Set(parts.flatMap((s) => (s.is === "cut" || s.is === "dish" ? s.ids.slice(0, s.is === "cut" ? 1 : 2) : s.is === "brand" ? [s.id] : s.is === "cab" ? ["cab"] : [])))];
    const foods = parts.flatMap((s) => (s.is === "kind" ? (KINDS[s.kind]?.brands ?? []) : []));
    const named = [...new Set([...none.named, ...(changed ? [] : [...CUTS, ...BRANDS].map((i) => i.id).filter((id) => starts.includes(id)))])];
    return { ...none, named, related: without([...new Set(foods)], named) };
  }

  const others = what.flatMap((p) => (p.is.is === "other" && p.is.close) || []);
  const uses = what.filter(is("use"));
  if (uses.length > 0) return { ...none, cook: without([...new Set([...ids(uses), ...(changed ? [] : kinds.partly)])], none.named) };
  if (changed || what.some(is("unknown"))) {
    // Another maker's fries: the nearest thing here is the maker this page does name.
    const maker = !what.some(is("other", "animal", "beef")) ? kinds.partly : [];
    return { ...none, close: without([...new Set([...others, ...maker])], none.named) };
  }
  if (what.some(is("grade", "diet")) && brands.length === 0) return none;
  if (cab.length > 0) return { ...none, named: [...brands, ...cab, ...EVERY_CUT] };
  if (brands.length > 0) return none;
  if (what.some(is("steak"))) return { ...none, related: STEAKS };
  if (what.some(is("roast"))) return { ...none, related: ["rib-roast", "tenderloin", "brisket"] };
  if (what.some(is("beef"))) return { ...none, named: [...EVERY_CUT, "cab"], related: ["hereford"] };
  if (what.some(is("meat"))) return { ...none, related: [...EVERY_CUT, "cab", "hereford"] };
  return { ...none, close: others };
}

function want(list: Piece[], whole = false): Want {
  // "Brisket for tacos": what comes after "for" is what they'll do with it.
  const split = list.findIndex((p, i) => p.is.is === "for" && list.slice(0, i).some(THING) && i + 1 < list.length);
  const front = split < 0 ? list : list.slice(0, split);
  const back = split < 0 ? [] : list.slice(split + 1);
  const what = front.filter((p) => !is("lead", "for", "comma", "when", "service", "island", "size")(p) && (whole || p.is.is !== "and"));
  const side = what.findIndex(is("with"));
  const main = side > 0 && what.slice(0, side).some(THING) ? what.slice(0, side) : what.filter((p) => p.is.is !== "with");
  const sizes = list.filter((p) => p.is.is === "size" && !p.is.count).map((p) => p.text);
  const extra = side > 0 ? ` with ${what.slice(side + 1).map((p) => p.text).join(" ")}` : "";
  const use = `${extra}${back.length > 0 ? ` for ${back.filter((p, i) => !is("island", "service", "size")(p) && !(i > 0 && is("when")(p))).map((p) => dated(p.text)).join(" ")}` : ""}`.trim();
  const given = list.filter((p) => p.is.is === "size" && p.is.packed);
  const packed = given.length === 0 ? "" : given.some((p) => /pack|pk|case|box|bag|tray|ct\b|count|can|bottle/i.test(p.text)) ? "pack" : "weight";
  return { what: main, use, sizes, packed, ...look(main) };
}

export function read(text: string): Typed {
  const typed = calm(text);
  // "For 12" is who it feeds, not how many they need.
  const list = pieces(typed).map((p, i, all): Piece => (p.is.is === "size" && p.is.count && all[i - 1]?.is.is === "for" ? { ...p, is: { is: "plain" } } : p));
  // A comma or an "and" starts another want only when there's a thing on both sides of it. ", for tacos" belongs to the one before.
  const groups: Piece[][] = [[]];
  // "Cookies and cream ice cream" is one thing.
  const whole = kindsIn(list.filter((p) => !is("lead", "size", "when", "service", "island", "comma")(p)).map((p) => (p.is.is === "and" ? { ...p, is: { is: "unknown" } } : p) as Piece)).full.length > 0;
  if (whole) groups[0] = list;
  else
    list.forEach((p, i) => {
      const next = list.slice(i + 1, list.findIndex((q, j) => j > i && JOINS(q)) + 1 || undefined);
      if (JOINS(p) && groups.at(-1)?.some(THING) && next.some(THING) && next[0]?.is.is !== "for" && !(groups.at(-1)?.some(is("for")) && next.filter(THING).every(is("use")))) groups.push([]);
      else if (!is("comma")(p)) groups.at(-1)?.push(p);
    });
  // "For Friday" is already in the question as what it's for.
  // "In stock today" asks what's there now, not when they need it.
  const when = list.filter((p, i) => p.is.is === "when" && list[i - 1]?.is.is !== "for" && !/stock|available/.test(list[i - 1]?.words.join(" ") ?? ""));
  const said = (kind: Piece["is"]["is"]) => list.filter(is(kind)).map((p) => p.text);
  const islands = [...new Set(list.flatMap((p) => (p.is.is === "island" ? [p.is.island] : [])))];
  return {
    wants: groups.map((g) => want(g, whole)),
    island: islands.length === 1 ? (islands[0] ?? null) : null,
    price: list.some((p) => p.is.is === "lead" && p.is.price),
    when: /^asap$/i.test(when.at(-1)?.text ?? "") ? "ASAP" : dated((when.at(-1)?.text ?? "").toLowerCase()),
    counts: list.filter((p) => p.is.is === "size" && p.is.count).map((p) => p.text),
    service: said("service").map((s) => (/deliver/i.test(s) ? "delivery" : /ship/i.test(s) ? "shipping" : s)),
    raw: typed.trim().replace(/\s+/g, " "),
  };
}

/** The words that narrow it down go first, the way they'd be said: "short rib bone in" is "bone-in short rib". */
export const inOrder = (what: Piece[]) => [
  ...what.flatMap((p) => (p.is.is === "spec" || p.is.is === "grade" ? [p.is.say] : p.is.is === "diet" ? [p.text.toLowerCase()] : [])),
  ...what.filter((p) => !is("spec", "grade", "diet")(p)).map((p) => p.text),
];

/** "Brisket, 10 lb, for tacos", but "brisket for tacos". */
export const purposed = (thing: string, w: Pick<Want, "sizes" | "packed">, use = (w as Want).use) => (use ? `${thing}${w.packed && use.startsWith("for") ? "," : ""}${thing ? " " : ""}${use}` : thing);

/** Their own words for one want, without the lead-in: "do you have hot dog buns?" is "hot dog buns". */
export function plainly(w: Want): string {
  const words = inOrder(w.what).join(" ");
  return purposed([words, ...w.sizes].filter(Boolean).join(", "), w).trim();
}

export interface Found {
  typed: Typed;
  /** Things this page names that they asked for. */
  named: Item[];
  /** Nothing here has that name, but these names are known for it. */
  related: Item[];
  /** Not what they asked for. */
  close: Item[];
  /** Cuts for a dish that isn't one of ours. */
  cook: Item[];
  /** What was typed is one name on this page and nothing else, so there's nothing left to ask. */
  exact: boolean;
  /** Why nothing is named: another maker, a question for the office, words we can't place, or simply not here. */
  why: "absent" | "rival" | "service" | "lost";
  /** A need this page can't answer, such as "halal". */
  diet: string;
}

export function find(query: string): Found {
  const typed = read(query);
  const gather = (key: "named" | "related" | "close" | "cook", ...above: string[][]) => [...new Set(typed.wants.flatMap((w) => w[key]))].filter((id) => !above.some((a) => a.includes(id)));
  const named = gather("named");
  const related = gather("related", named);
  const close = gather("close", named, related);
  const cook = gather("cook", named, related, close);
  const what = typed.wants.flatMap((w) => w.what);
  const only = what.length === 1 && typed.wants.length === 1 && named.length === 1 ? what[0] : undefined;
  const plain = typed.counts.length + typed.service.length + (typed.wants[0]?.sizes.length ?? 0) + (typed.wants[0]?.use.length ?? 0) === 0;
  const things = what.filter(THING);
  return {
    typed,
    named: named.map(itemById),
    related: related.map(itemById),
    close: close.map(itemById),
    cook: cook.map(itemById),
    exact: plain && ((only?.is.is === "cut" && !only.is.as) || only?.is.is === "brand"),
    why: typed.service.length > 0 && !things.some((p) => p.is.is !== "unknown") ? "service" : things.some(is("rival")) ? "rival" : things.some(is("unknown", "part")) ? "lost" : "absent",
    diet: what.filter(is("diet")).map((p) => p.text.toLowerCase()).join(" and "),
  };
}

