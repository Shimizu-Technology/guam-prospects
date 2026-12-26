import { searchItems } from "../../kit/search";
import { LISTED, packQuestion, PRODUCTS, product, type Product } from "./data";
import type { AskRequest } from "./index";
import { NOT_A_SLIP, STOP, SYRUPS, THINGS, type Thing } from "./names";

/*
 * What a buyer typed, read the way someone at the counter would hear it: which drinks, in what pack,
 * how many, and what they want to know. A drink is only "listed" when everything asked for is on the list.
 * Anything else is offered beside it, with their words kept in the message.
 */

/** One drink they asked about. */
export interface Part {
  /** What they asked for, as we'd say it: "Pepsi in a 3-gallon bag-in-box". */
  looking: string;
  /** True when `items` are what they asked for, false when they are something else we have. */
  listed: boolean;
  head?: string;
  note?: string;
  ask?: { label: string; request: AskRequest };
  /** The heading over `items` when they aren't a plain match. */
  label?: string;
  items: Product[];
  also?: Product[];
}
/** Not a drink: a machine, a repair, a price list, the hours. */
export interface Desk {
  head: string;
  note?: string;
  ask?: { label: string; request: AskRequest };
  call?: boolean;
}
export interface Found {
  parts: Part[];
  desk?: Desk;
}

type Form = "can" | "bottle" | "syrup" | "fountain" | "base";
type Kind = "sep" | "word" | "form" | "odd" | "size" | "count" | "num" | "qty" | "diet" | "nocaf" | "need";
interface Token {
  t: Kind;
  /** As typed. */
  src: string;
  /** The number in a size or a count. */
  n: number;
  form?: Form;
  /** A pack we don't have a plain word for: "mini cans", "tallboys". */
  odd?: string;
  unit?: string;
  /** "10 cases" */
  say?: string;
  /** "case of 12", not "12-pack". */
  loose?: boolean;
}

/* ---------- Reading ---------- */

const NUMBERS: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", twelve: "12", sixteen: "16", twenty: "20", thirty: "30" };

function normal(typed: string): string {
  return typed
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’‘`™®©]/g, "")
    .replace(/\bw\/o\b/g, "without")
    .replace(/\bw\//g, "with ")
    .replace(/\ba ?(?:&|\+|and|n) ?w\b/g, "aw")
    .replace(/\bno\.? (?=\d)/g, "#")
    .replace(/\bseven[ -]?up\b|\b7[ -]?up\b/g, "sevenup")
    .replace(/\bhi[ -]?c\b/g, "hic")
    .replace(/\b(bud|coors|miller|corona|busch) (?:light|lite)\b/g, "$1light")
    .replace(/\b(?:light|lite) beers?\b/g, "beer")
    .replace(/\bco[ -]?2\b|\bc02\b|\bcarbon dioxide\b/g, "co2")
    .replace(/\bcan (?=(?:i|we|you|u|ya|yall|someone)\b)/g, "")
    .replace(/(\d ?)?\bgallon (?=jugs?|bottles?|bags?|size)/g, (all, n?: string) => (n ? all : "1 gallon "))
    .replace(/\bsix ?pack/g, "6 pack")
    .replace(/\btwenty[ -]four\b/g, "24")
    .replace(new RegExp(`\\b(?:${Object.keys(NUMBERS).join("|")})\\b(?! ?up)`, "g"), (w) => NUMBERS[w]!)
    .replace(/\bhalf (?:a )?gallon\b/g, "0.5 gallon")
    .replace(/(?:\b(\d+) ?)?\b(?:a )?dozen\b/g, (_, n: string | undefined) => String(12 * Number(n ?? 1)))
    .replace(/(\d)-(?=\d)/g, "$1/")
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/[-–—_"“”()[\]!?:*]/g, " ")
    .replace(/\.(?!\d)/g, " ")
    .replace(/\b(\d+)gb\b/g, "$1 gallon")
    .replace(/\s+/g, " ")
    .trim();
}

const OZ = "(?:fl\\.? ?)?(?:oz|ozs|ounces?|onz)";
const UNIT: [RegExp, string][] = [
  [new RegExp(`^${OZ}$`), "oz"],
  [/^(?:gallons?|gals?|gl|g)$/, "gal"],
  [/^(?:liters?|litres?|ltrs?|lt|l)$/, "liter"],
  [/^(?:ml|milliliters?)$/, "ml"],
  [/^(?:lbs?|pounds?|#)$/, "lb"],
  [/^(?:kg|kilos?)$/, "kg"],
];
const unitOf = (u: string) => UNIT.find(([re]) => re.test(u))?.[1] ?? u;
const SIZE = `(\\d*\\.?\\d+) ?(${OZ}|gallons?|gals?|gl|g|liters?|litres?|ltrs?|lt|l|ml|milliliters?|lbs?|pounds?|#|kg|kilos?)(?![a-z0-9])`;
const HOLDER = "(?:cases?|cs|boxe?s?|flats?|pallets?|trays?|crates?|packs?|bags?|tanks?|cylinders?|bibs?)";
const NEED = /^(?:gluten ?free|gf|vegan|vegetarian|halal|kosher|organic|dairy ?free|lactose ?free|nut ?free|allergy|allergens?|keto|sugar alcohol|low (?:sodium|sugar|calories?|cal)|non ?gmo|(?:no |without )?(?:aspartame|red dye|dyes?|high fructose|corn syrup)(?: free)?|all natural|natural)\b/;
const WHEN = "(?:(?:by|before|for|on|until|this|next|the) )*(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?s?|(?:(?:by|before|for|this|next|the|end|of|on) )*(?:tomorrow|today|tonight|weekend|week|month|christmas|new years?|fiesta|liberation day|morning)|asap|right away";
const GUAM = "yigo|dededo|tamuning|tumon|harmon|hagatna|agana|agat|santa rita|piti|asan|maina|mangilao|barrigada|chalan pago|ordot|sinajana|yona|talofofo|inarajan|merizo|umatac|mongmong|toto|maite|andersen|anderson|naval base|nimitz hill";
const ISLANDS = "saipan|tinian|rota|cnmi|palau|yap|chuuk|pohnpei|kosrae|majuro|marshall islands|micronesia|fsm|hawaii|off island|overseas";

/** Each rule reads from the front of what is left. The first that fits wins. */
const RULES: [RegExp, (m: RegExpMatchArray) => (Partial<Token> & { t: Kind })[]][] = [
  [/^(?:,|;|&|\+|\/|\band\b|\bor\b|\bplus\b)/, () => [{ t: "sep" }]],
  [NEED, () => [{ t: "need" }]],
  [/^(?:caffeine ?(?:free|less)|decaf(?:feinated)?|(?:no|without) caffeine)\b/, () => [{ t: "nocaf" }]],
  [/^(?:zero sugars?|zero calories?|zero|diet|sugar ?free|sugarless|no sugar|lite|light|max)\b/, () => [{ t: "diet" }]],
  [new RegExp(`^(\\d+)(?: ?(?:\\/|x|of) ?| )(?=\\d*\\.?\\d+ ?(?:${OZ}|ml|liters?|l)\\b)`), (m) => [{ t: "count", n: Number(m[1]) }]],
  [/^(\d+) ?(?:packs?|pks?|ct|count|cnt|pcs|pieces)\b/, (m) => [{ t: "count", n: Number(m[1]) }]],
  [new RegExp(`^(?:a )?(?:cases?|boxe?s?|packs?|flats?|cartons?|trays?|pks?) of (\\d+)\\b(?! ?${OZ}| ?(?:gal|ml|l\\b|x|\\/))`), (m) => [{ t: "count", n: Number(m[1]), loose: true }]],
  [new RegExp(`^(\\d+) ?(?:\\/|per|to a|in a|a) ?(?:cases?|box|cs|pack)\\b`), (m) => [{ t: "count", n: Number(m[1]), loose: true }]],
  [/^x ?(\d+)\b/, (m) => [{ t: "count", n: Number(m[1]), loose: true }]],
  [new RegExp(`^${SIZE}`), (m) => [{ t: "size", n: Number(m[1]), unit: unitOf(m[2]!.trim()) }]],
  [new RegExp(`^(\\d+) (?:more )?(${HOLDER})\\b(?: of\\b)?`), (m) => {
    const what = m[2]!.replace(/^cs$/, "cases");
    const say = m[1] === "1" ? `1 ${what.replace(/xes$/, "x").replace(/s$/, "")}` : `${m[1]} ${/s$/.test(what) ? what : what === "box" ? "boxes" : `${what}s`}`;
    return [{ t: "qty", say }, ...(/^bib/.test(what) ? [{ t: "form" as const, form: "syrup" as const }] : [])];
  }],
  [/^(?:bags? in (?:a |the )?box(?:es)?|bag n box|bibs?|post ?mix|syrups?|sir[aou]ps?|syr[ao]ps?|syrps?|surups?|concentrates?|bagged syrups?)\b/, () => [{ t: "form", form: "syrup" }]],
  [/^fountains? syrups?\b/, () => [{ t: "form", form: "syrup" }]],
  [/^fountains?(?: (?:drinks?|beverages?))?\b/, () => [{ t: "form", form: "fountain" }]],
  [/^(?:beverage )?bases?\b/, () => [{ t: "form", form: "base" }]],
  [/^((?:glass|mini|slim|sleek|skinny|tall|large|big|small|jumbo|half liter) (?:cans?|bottles?)|tall ?boys?)\b/, (m) => [{ t: "form", form: /bottle/.test(m[1]!) ? "bottle" : "can", odd: m[1] }]],
  [/^(\d+) (?:plastic |single )?(cans?|bottles?|btls?)\b/, (m) => [{ t: "num", n: Number(m[1]) }, { t: "form", form: m[2]!.startsWith("c") ? "can" : "bottle" }]],
  [/^(?:cans?|canned|canz|tins?)\b/, () => [{ t: "form", form: "can" }]],
  [/^(?!bottled water|bottled on)(?:plastic )?(?:bott?l{0,2}es?|bottled|bottels?|botles?|btls?)\b/, () => [{ t: "form", form: "bottle" }]],
  [/^(?:kegs?|powders?|pouch(?:es)?|jugs?|sachets?|cylinders?|tanks?|refills?|bulk|canisters?|cartridges?|crushed|crush(?= ice)|block)\b/, () => [{ t: "odd" }]],
  [/^#(\d+)/, () => [{ t: "odd" }]],
  [/^(\d*\.?\d+)(?![a-z0-9])/, (m) => [{ t: "num", n: Number(m[1]) }]],
  [/^[a-z0-9.#]+/, () => [{ t: "word" }]],
];

function read(text: string): Token[] {
  const out: Token[] = [];
  let rest = text;
  while (rest) {
    const rule = RULES.map(([re, make]) => ({ m: rest.match(re), make })).find((r) => r.m && r.m[0]);
    const src = rule ? rule.m![0].trim() : rest[0]!;
    if (rule) out.push(...rule.make(rule.m!).map((tok) => ({ n: 0, ...tok, src })));
    rest = rest.slice(rule ? rule.m![0].length : 1).trimStart();
  }
  return out;
}

/* ---------- Which drink ---------- */

const single = (w: string) => (w.length > 4 && w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
/** "guys", "drinks" and "a" say nothing about which drink. */
const idle = (w: string) => STOP.has(w) || STOP.has(single(w));
const keyOf = (words: string[]) => {
  const kept = words.filter((w) => !idle(w)).map(single);
  return { joined: kept.join(""), words: kept };
};
const KEYS = THINGS.flatMap((thing) => thing.names.map((n) => ({ thing: thing.many ? { ...thing, name: n } : thing, ...keyOf(normal(n).split(" ")) }))).filter((k) => k.joined);
const EXACT = new Map(KEYS.map((k) => [k.joined, k.thing]));
const thingOf = (id: string) => THINGS.find((x) => x.id === id)!;

/** Letters added, dropped, changed or swapped to turn one into the other. */
function slips(a: string, b: string): number {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      let best = Math.min(last[j]! + 1, row[j - 1]! + 1, last[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, before[j - 2]! + 1);
      row.push(best);
    }
    before = last;
    last = row;
  }
  return last[b.length]!;
}

function nearest(words: string[]): Thing | undefined {
  const typed = words.join("");
  if (typed.length < 5 || words.some((w) => NOT_A_SLIP.has(w)) || /\d/.test(typed)) return undefined;
  let best: { thing: Thing; n: number } | undefined;
  for (const { thing, joined } of KEYS) {
    const short = Math.min(typed.length, joined.length);
    const allowed = short >= 8 ? 2 : short >= 5 ? 1 : 0;
    if (thing.rival || !allowed || joined[0] !== typed[0] || Math.abs(joined.length - typed.length) > allowed || /\d/.test(joined)) continue;
    const n = slips(typed, joined);
    if (n <= allowed && n < (best?.n ?? 9)) best = { thing, n };
  }
  return best?.thing;
}

/** Halfway through typing a name: everything on the list it could still become. */
function started(words: string[], least: number): Thing | undefined {
  const typed = words.join("");
  if (typed.length < least || typed === "free") return undefined;
  const fits = KEYS.filter((k) => k.joined.startsWith(typed) || (typed.length > 3 && k.words.some((w) => w.startsWith(typed)))).map((k) => k.thing);
  const each = fits.filter((x, i) => fits.findIndex((y) => y.id === x.id) === i);
  const ours = each.filter((x) => x.kind === "line" || x.kind === "kind");
  const all = ours.length > 0 ? ours : each;
  if (all.length < 2) return all[0];
  if (ours.length === 0) return undefined;
  return { id: "started", kind: "kind", name: typed, names: [], ids: PRODUCTS.map((p) => p.id).filter((id) => ours.some((x) => x.ids.includes(id))), covers: ["drinks"] };
}

type Piece = Token | { t: "thing"; src: string; thing: Thing; n: 0 };

/** Finds the names in a run of words: the longest exact one first, then a near spelling, then the start of one. */
function nameWords(tokens: Token[]): Piece[] {
  const kept = tokens.filter((x) => x.t !== "word" || !idle(x.src));
  const out: Piece[] = [];
  let i = 0;
  const run = (from: number, n: number) => {
    const part = kept.slice(from, from + n);
    return part.length === n && part.every((x) => x.t === "word") ? part.map((x) => single(x.src)) : null;
  };
  while (i < kept.length) {
    const here = kept[i]!;
    let hit: { thing: Thing; n: number } | undefined;
    if (here.t === "word") {
      for (let n = 5; n > 0 && !hit; n -= 1) {
        const words = run(i, n);
        const thing = words && EXACT.get(words.join(""));
        if (thing) hit = { thing, n };
      }
      for (let n = 4; n > 0 && !hit; n -= 1) {
        const words = run(i, n);
        const thing = words && (nearest(words) ?? nearest(kept.slice(i, i + n).map((x) => x.src)));
        if (thing) hit = { thing, n };
      }
      for (let n = Math.min(4, kept.length - i); n > 0 && !hit; n -= 1) {
        const words = i + n === kept.length && !out.some((p) => p.t === "thing") ? run(i, n) : null;
        const thing = words && started(words, kept.length === 1 ? 2 : 3);
        if (thing) hit = { thing, n };
      }
    }
    if (hit) out.push({ t: "thing", n: 0, thing: hit.thing, src: kept.slice(i, i + hit.n).map((x) => x.src).join(" ") });
    else out.push(here);
    i += hit?.n ?? 1;
  }
  return out;
}

/* ---------- Which words go with which drink ---------- */

interface Want {
  thing?: Thing;
  /** Words we don't know, or a flavor that isn't part of the name. */
  extra: string[];
  /** Everything typed about this one, in order. */
  pieces: Piece[];
}
const get = (want: Want, t: Kind) => want.pieces.find((p) => p.t === t) as Token | undefined;
const packWords = (p: Piece) => p.t === "form" || p.t === "size" || p.t === "count" || p.t === "num" || p.t === "odd";
const isPacked = (w: Want) => w.pieces.some(packWords);

function group(pieces: Piece[]): Want[] {
  const wants: Want[] = [];
  let run: Piece[] = [];
  const flush = () => {
    if (run.length > 0) wants.push(...within(run));
    run = [];
  };
  for (const p of pieces) if (p.t === "sep") flush();
    else run.push(p);
  flush();

  // "pepsi cans and bottles", "cans and bottles of pepsi", "pepsi 20 oz, 24 count".
  const out: Want[] = [];
  for (const [i, want] of wants.entries()) {
    if (want.thing || want.extra.length > 0 || !want.pieces.length) {
      out.push(want);
      continue;
    }
    const before = [...out].reverse().find((w) => w.thing);
    const after = wants.slice(i + 1).find((w) => w.thing);
    const host = before ?? after;
    if (!host) {
      out.push(want);
      continue;
    }
    const clash = want.pieces.some((p) => p.t !== "need" && p.t !== "diet" && host.pieces.some((h) => h.t === p.t && h.src !== p.src));
    if (clash || (!before && after && isPacked(after) && want.pieces.some((p) => p.t === "form"))) {
      out.push({ thing: host.thing, extra: host.extra, pieces: [...host.pieces.filter((p) => !packWords(p) && p.t !== "qty"), ...want.pieces] });
    } else if (before) before.pieces.push(...want.pieces);
    else host.pieces.unshift(...want.pieces);
  }
  // "pepsi and dr pepper cans" means cans of both, when both come that way.
  for (const [i, want] of out.entries()) {
    const form = get(want, "form");
    if (form || !want.thing || want.pieces.some(packWords)) continue;
    const from = out.slice(i + 1).find((w) => get(w, "form")) ?? out.slice(0, i).find((w) => get(w, "form"));
    const shared = from && get(from, "form");
    if (shared && want.thing.ids.some((id) => product(id).pack?.form === shared.form)) want.pieces.push(shared);
  }
  return out;
}

/** The drinks named in one stretch without a comma: "pepsi dr pepper 7up", "grape gatorade", "2 cases pepsi cans". */
function within(run: Piece[]): Want[] {
  const names = run.flatMap((p, at) => (p.t === "thing" ? [{ at, thing: p.thing, src: p.src }] : []));
  if (names.length === 0) return [{ pieces: run, extra: run.flatMap((p) => (p.t === "word" ? [p.src] : [])) }];

  const strong = names.filter((n) => !n.thing.weak);
  let heads = strong.filter((n, i) => strong.findIndex((m) => m.thing.id === n.thing.id) === i);
  const folded = new Map<number, string>();
  if (heads.length === 0) {
    // "orange soda", "lemon tea", "strawberry soda": what they have in common, when there is something.
    const real = names.filter((n) => !names.some((m) => m !== n && m.thing.covers?.includes(n.thing.id)));
    const [first, second] = real;
    if (first && second) {
      const both = first.thing.ids.filter((id) => second.thing.ids.includes(id));
      if (both.length > 0) heads = [{ ...second, thing: { ...second.thing, id: `${first.thing.id}+${second.thing.id}`, name: `${first.src} ${second.src}`, ids: both } }];
      else if (first.thing.kind === "other" || second.thing.kind === "kind") {
        heads = [second];
        folded.set(first.at, first.src);
      } else heads = real;
    } else heads = [first ?? names[0]!];
  } else {
    const main = heads.filter((n) => !heads.some((m) => m !== n && m.thing.covers?.includes(n.thing.id)));
    heads = main;
    for (const n of names) {
      if (heads.includes(n)) continue;
      const near = heads.reduce((a, b) => (Math.abs(b.at - n.at) < Math.abs(a.at - n.at) ? b : a));
      const same = near.thing.id === n.thing.id || near.thing.covers?.includes(n.thing.id);
      if (!same || near.thing.id === "gatorade") folded.set(n.at, n.src);
    }
  }
  heads.sort((a, b) => a.at - b.at);
  const wants = heads.map((h) => ({ thing: h.thing, extra: [] as string[], pieces: [] as Piece[], at: h.at }));
  for (const [at, p] of run.entries()) {
    const next = wants.find((w) => w.at >= at);
    const last = [...wants].reverse().find((w) => w.at <= at);
    const leads = p.t === "qty" || p.t === "word" || p.t === "need" || (p.t === "diet" && run[at + 1]?.t === "thing") || !last;
    const owner = (folded.has(at) ? wants.reduce((a, b) => (Math.abs(b.at - at) < Math.abs(a.at - at) ? b : a)) : leads ? (next ?? last) : last)!;
    owner.pieces.push(p);
    if (p.t === "word") owner.extra.push(p.src);
    if (folded.has(at)) owner.extra.push(p.src);
  }
  return wants.map(({ thing, extra, pieces }) => ({ thing, extra, pieces }));
}

/* ---------- Saying it back ---------- */

/** What else they want to know, whatever the drink. */
interface Also {
  price: boolean;
  deliver: boolean;
  when?: string;
  where?: string;
}

const DAYS: [RegExp, string][] = [
  [/\bmon(?:day)?s?\b/, "Monday"], [/\btues?(?:day)?s?\b/, "Tuesday"], [/\bwed(?:nesday)?s?\b/, "Wednesday"], [/\bthu(?:rs)?(?:day)?s?\b/, "Thursday"],
  [/\bfri(?:day)?s?\b/, "Friday"], [/\bsat(?:urday)?s?\b/, "Saturday"], [/\bsun(?:day)?s?\b/, "Sunday"], [/\bchristmas\b/, "Christmas"],
];
const upper = (s: string) => s.replace(/\b[a-z]/g, (c) => c.toUpperCase());
const first = (s: string) => `${s[0]?.toUpperCase() ?? ""}${s.slice(1)}`;
const unfirst = (s: string) => (/^(?:What|Which|How|Is|Do|Can)\b/.test(s) ? `${s[0]!.toLowerCase()}${s.slice(1)}` : s);

/** "could you deliver to Yigo by Friday", or the plain question when they said neither. */
const deliver = (also: Also) => (also.when || also.where ? `could you deliver${also.where ? ` to ${also.where}` : ""}${also.when ? ` ${also.when}` : ""}` : "when could you deliver");

const FLAVORS = ["Cool Blue", "Fruit Punch", "Lemon-Lime", "Orange", "Frost Glacier Freeze", "Frost Glacier Cherry", "Fierce Blue Cherry", "Strawberry Watermelon"];
/** These two were last supplied in 2025. */
const OLDER_FLAVORS = new Set(["Fierce Blue Cherry", "Strawberry Watermelon"]);

const dietWord = (want: Want) => {
  const d = get(want, "diet")?.src;
  return d === undefined ? "" : d === "diet" ? "Diet" : /zero/.test(d) ? "Zero" : d === "max" ? "Max" : /light|lite/.test(d) ? "Light" : "sugar-free";
};

/** The drink as they asked for it, with our spelling of its name. */
function nameOf(want: Want): string {
  const { thing } = want;
  const diet = dietWord(want);
  const base = thing ? thing.name : "";
  if (thing?.id === "gatorade") {
    const { known, say } = flavorsIn(want);
    const name = diet ? "Gatorade Zero" : "Gatorade";
    return known.length > 0 ? `${name} ${say}` : say ? `${say} ${name}` : name;
  }
  const words: string[] = [];
  let said = false;
  for (const p of want.pieces) {
    if (p.t === "word" || (p.t === "thing" && want.extra.includes(p.src) && p.thing.id !== thing?.id)) words.push(p.src);
    else if (p.t === "thing" && !said) {
      words.push(base);
      said = true;
    }
  }
  const name = words.join(" ") || base || "drinks";
  if (!diet) return name;
  if (!thing || thing.weak) return `${diet === "Diet" ? "diet" : "sugar-free"} ${name}`;
  return diet === "Diet" || diet === "sugar-free" ? `${diet} ${name}` : `${name} ${diet}`;
}

const an = (n: number) => (n === 8 || n === 11 || n === 18 ? "an" : "a");
/** The pack they asked for, ready to follow "in": "a 3-gallon bag-in-box", "12-packs of 12 oz cans". */
function packAsked(want: Want): string {
  const form = get(want, "form");
  const size = get(want, "size");
  const count = get(want, "count");
  const num = get(want, "num");
  const odd = get(want, "odd");
  const unit = size && (size.unit === "gal" ? "gallon" : size.unit);
  let body = "";
  if (form?.odd) body = `${size ? `${size.n} ${unit} ` : ""}${form.odd.replace(/(can|bottle|boy)$/, "$1s")}`;
  else if (form?.form === "can" || form?.form === "bottle") body = `${size ? (unit === "oz" || unit === "ml" ? `${size.n} ${unit} ` : `${size.n}-${unit} `) : ""}${form.form}s`;
  else if (size && (form?.form === "syrup" || (unit === "gallon" && form))) body = `${an(size.n)} ${size.n === 0.5 ? "half" : size.n}-${unit} bag-in-box`;
  else if (size) body = unit === "oz" || unit === "ml" || unit === "lb" || unit === "kg" ? `${an(size.n)} ${size.n} ${unit} size` : `${an(size.n)} ${size.n === 0.5 ? "half" : size.n}-${unit} size`;
  if (odd) {
    const one = /^(?:keg|pouch|jug|sachet|cylinder|tank|refill|canister|cartridge)$/.test(odd.src);
    body = `${one ? `${an(size?.n ?? 1)} ` : ""}${size ? `${size.n} ${unit} ` : ""}${odd.src}`;
  }
  if (odd?.src.startsWith("#")) body = `${odd.src} ${form?.form ?? "can"}s`;
  if (num && (form?.form === "can" || form?.form === "bottle")) body = `${num.n} ${body}`;
  if (count && !count.loose && size && !form) return `${size.n}${unit === "gallon" || unit === "liter" ? "-" : " "}${unit} ${count.n}-packs`;
  if (count) body = count.loose ? `${body ? `${body}, ` : ""}${body ? "" : "a case of "}${count.n}${body ? " to a case" : ""}` : `${count.n}-packs${body ? ` of ${body}` : ""}`;
  return body;
}
/** "Mug Root Beer syrup", "Pepsi in 2-liter bottles", "Gatorade for the fountain". */
function phraseOf(want: Want, name = nameOf(want)): string {
  const pack = packAsked(want);
  const form = get(want, "form")?.form;
  const num = get(want, "num");
  if (/^powder/.test(pack)) return `${name} ${pack}`;
  if (num && (form === "can" || form === "bottle")) return `${pack}${want.thing || want.extra.length > 0 ? ` of ${name}` : ""}`;
  const has = /\b(?:syrup|base)$/.test(name);
  if (pack) return `${name}${form === "syrup" && !/bag-in-box/.test(pack) && !has ? " syrup" : ""} in ${pack}`;
  if (form === "syrup" && !has) return `${name} syrup`;
  if (form === "base" && !has) return `${name} base`;
  if (form === "fountain") return `${name} for the fountain`;
  return name;
}

const typedOf = (want: Want) => want.pieces.map((p) => p.src).filter((s, i, all) => s && s !== all[i - 1]).join(" ").replace(/\bsevenup\b/g, "7up").replace(/\baw\b/g, "a&w");

function flavorsIn(want: Want): { known: string[]; say: string } {
  // "cool blue" on its own is a flavor too, though it finds Gatorade by itself.
  const own = want.pieces.flatMap((p) => (p.t === "thing" && p.thing.id === "gatorade" && !want.extra.includes(p.src) ? [p.src.replace(/\bgat\w*/, "").trim()] : []));
  const typed = [...want.extra, ...own.filter((w) => w && searchItems(FLAVORS, w, (f) => f).length > 0)].join(" ");
  const known = typed ? searchItems(FLAVORS, typed, (f) => f) : [];
  const some = known.length > 0 && known.length < FLAVORS.length ? known : [];
  return { known: some, say: some.length > 0 ? some.join(" or ") : typed };
}

/** The row's own question, plus how many, by when, where to and how much. */
function withContext(item: Product, want: Want | null, also: Also, start = ""): Product {
  const num = want && get(want, "num");
  const full = num && item.pack?.counts.some((c) => num.n > 24 && num.n % c === 0) ? `${num.n} ${item.pack.form}s` : undefined;
  const qty = (want && get(want, "qty")?.say) ?? full;
  let q = item.question;
  if (item.pack) q = packQuestion(item.name, item.pack, item.older, deliver(also));
  else {
    if (also.price && !/cost/.test(q)) q += " What would it cost us?";
    if ((also.deliver || also.when || also.where) && !/deliver/.test(q)) q += ` ${first(deliver(also))}?`;
  }
  return { ...item, question: `${qty && !start ? `We'd like ${qty}. ` : ""}${start ? `${start} If you don't have that, ${unfirst(q)}` : q}` };
}

/** What we have in place of what they asked for. Their words go along, so nobody thinks they asked for this. */
function instead(items: Product[], want: Want, also: Also, phrase: string, typed: string): Product[] {
  const qty = get(want, "qty");
  return items.map((item) => ({ ...withContext(item, want, also, `We're looking for ${phrase}${qty ? `, ${qty.say}` : ""}.`), looking: typed }));
}

/* ---------- Is it on the list ---------- */

const near = (a: number, b: number) => Math.abs(a - b) < 6;
function sizeFits(size: Token, item: Product): boolean {
  const pack = item.pack!;
  if (size.unit === pack.unit) return size.n === pack.size;
  return size.unit === "ml" && pack.unit === "oz" && near(size.n, pack.size * 29.57);
}
const isPoured = (item: Product) => item.group === "fountain" && item.id !== "co2";
const wantsPoured = (want: Want) => {
  const form = get(want, "form")?.form;
  return form ? form !== "can" && form !== "bottle" : get(want, "size")?.unit === "gal";
};

/** True when everything they said about the pack is true of this one. */
function fits(item: Product, want: Want): boolean {
  const form = get(want, "form");
  const size = get(want, "size");
  const count = get(want, "count");
  const num = get(want, "num");
  if (form?.odd || get(want, "odd")) return false;
  if (!item.pack) return isPoured(item) && item.art === "base" && !size && !count && !num && wantsPoured(want) ? true : item.id === "7up-fountain" && form?.form === "fountain" && !size && !count && !num;
  if (form && !(form.form === item.pack.form || (form.form === "fountain" && item.pack.form === "syrup"))) return false;
  if (size && !sizeFits(size, item)) return false;
  if (count && !item.pack.counts.includes(count.n)) return false;
  // "pepsi 24" and "20 pepsi": a number by itself is a size or a count when it could be one.
  if (num && !(num.n === item.pack.size || item.pack.counts.some((c) => num.n % c === 0))) return false;
  return true;
}

/** Packs an order names for a drink on the list that were last supplied before 2025. */
const PAST_PACKS: { thing: string[]; form: Form; sizes: number[]; flavor?: RegExp; how: string }[] = [
  { thing: ["7up"], form: "bottle", sizes: [20], how: "It was in 20 oz bottles, 24 per box." },
  { thing: ["brisk-raspberry"], form: "syrup", sizes: [3, 5], how: "It was Lipton raspberry tea, in 3-gallon and 5-gallon bag-in-box." },
  { thing: ["brisk", "tea"], form: "syrup", sizes: [3], how: "It was Lipton Brisk tea, in a 3-gallon bag-in-box." },
  { thing: ["gatorade"], form: "syrup", sizes: [3], flavor: /punch/, how: "It was Gatorade Fruit Punch, in a 3-gallon bag-in-box." },
  { thing: ["chamorro-punch"], form: "base", sizes: [], how: "It was a beverage base for the fountain." },
  { thing: ["co2"], form: "bottle", sizes: [20], how: "It was in 20 lb." },
];
function pastPack(want: Want): string | undefined {
  const form = get(want, "form")?.form ?? (get(want, "size")?.unit === "gal" ? "syrup" : get(want, "size")?.unit === "oz" ? "bottle" : undefined);
  const size = get(want, "size");
  const count = get(want, "count");
  return PAST_PACKS.find((row) => {
    if (!row.thing.includes(want.thing!.id)) return false;
    if (row.thing[0] === "co2") return size?.unit === "lb" && size.n === 20;
    if (row.flavor && !row.flavor.test(want.extra.join(" "))) return false;
    const poured = row.form === "base" && (form === "base" || form === "syrup" || form === "fountain");
    return (form === row.form || poured || (row.form === "syrup" && form === "fountain")) && (!size || row.sizes.includes(size.n)) && (!count || count.n === 24);
  })?.how;
}
const PAST_THINGS: Record<string, { form: Form; sizes: number[] }> = {
  "diet-pepsi": { form: "syrup", sizes: [3, 5] }, "wild-cherry": { form: "syrup", sizes: [3] }, "code-red": { form: "syrup", sizes: [3] },
  "diet-lemon-lime": { form: "base", sizes: [] }, "lemon-base": { form: "base", sizes: [] },
  "pepsi-free": { form: "can", sizes: [12, 24] }, "diet-pepsi-free": { form: "can", sizes: [12, 24] },
};
/** Whether an older drink came in the pack they asked for. With no pack asked for, it did. */
function pastFits(want: Want): boolean {
  if (!isPacked(want)) return true;
  const row = PAST_THINGS[want.thing!.id];
  if (!row || get(want, "odd") || get(want, "form")?.odd) return false;
  const form = get(want, "form")?.form;
  const poured = row.form !== "can" && (form === "fountain" || (row.form === "base" && form === "syrup"));
  return (!form || form === row.form || poured) && [get(want, "size")?.n, get(want, "count")?.n, get(want, "num")?.n].every((n) => n === undefined || row.sizes.includes(n));
}

/** What to offer comes the way they buy, when it can. */
function samePack(items: Product[], want: Want): Product[] {
  if (!isPacked(want)) return items;
  const exact = items.filter((p) => fits(p, want));
  if (exact.length > 0) return exact;
  const form = get(want, "form")?.form;
  const same = items.filter((p) => p.pack && p.pack.form === form);
  if (same.length > 0) return same;
  const side = items.filter((p) => (p.group === "fountain") === wantsPoured(want));
  return side.length > 0 ? side : items;
}

const about = (typed: string): [string, string][] => [["Looking for", typed]];
const SUGAR_FREE = PRODUCTS.filter((p) => p.sugarFree && p.id !== "gatorade");
const LISTED_HERE = "What we’ve listed";
const INSTEAD = "On this list instead";

/** Someone who asked for diet or zero is never shown a drink with sugar in it, whatever else they typed. */
function answer(want: Want, also: Also, typed: string): Part {
  const part = answerAny(want, also, typed);
  if (!get(want, "diet")) return part;
  const items = part.items.filter((p) => p.sugarFree).map((p) => (p.id === "gatorade" && p.name === "Gatorade" ? zero(p) : p));
  return items.length > 0 || part.listed || get(want, "need") ? { ...part, items } : { ...part, label: "Sugar-free on this list", items: instead(samePack(SUGAR_FREE, want), want, also, part.looking, typed) };
}

function answerAny(asked: Want, also: Also, typed: string): Part {
  let want = asked;
  let { thing } = want;
  const diet = get(want, "diet");
  const qty = get(want, "qty");
  const lead = qty ? `We'd like ${qty.say}. ` : "";
  const cost = `what would it cost us${also.deliver || also.when || also.where ? `, and ${deliver(also)}` : ""}?`;
  const num = get(want, "num");
  const plural = /(?:drinks|cups|lids|straws|napkins|chips|snacks|cookies|shakes|slushies|popsicles)$/.test(typed);
  const asking = (phrase: string, now = "") =>
    num && /can|bottle/.test(get(want, "form")?.form ?? "")
      ? `Can we buy ${num.n < 24 ? "just " : ""}${phrase}? If so, ${cost}`
      : `Do you have ${phrase}${now}? If so, ${packAsked(want) ? "" : `how ${plural ? "do they" : "does it"} come, ${cost.includes(", and") ? "" : "and "}`}${plural ? cost.replace("it cost", "they cost") : cost}`;
  const missing = (phrase: string, part: Partial<Part>, question = asking(phrase)): Part => ({
    looking: phrase,
    listed: false,
    items: [],
    ask: { label: `Ask about ${phrase.length > 26 ? "it" : phrase}`, request: { title: `Ask about ${phrase}`, about: about(typed), question: `${lead}${question}` } },
    ...part,
  });

  // A need we have no source for is never a match, whatever drink it comes with.
  const need = get(want, "need");
  if (need) {
    const word = need.src.replace(/^gf$/, "gluten free").replace(/^(allergy|allergens?)$/, "safe for an allergy");
    const what = thing && thing.ids.length > 0 && thing.id !== "soda" ? nameOf(want) : "";
    const without = /aspartame|dye|fructose|corn syrup/.test(word) ? word.replace(/^(?:no|without) /, "").replace(/ free$/, "") : "";
    const question = without ? (what ? `Does ${what} have ${without} in it?` : `Which of your drinks have no ${without}?`) : what ? `Is ${what} ${word}?` : `Which of your drinks are ${word}?`;
    const items = what && thing!.kind !== "other" ? pool(want).map((p) => ({ ...withContext(p, want, also), looking: typed })) : [];
    return {
      ...missing(what ? `${word} ${what}` : `${word} drinks`, { head: "We can’t tell you that from this list. Ask us.", label: items.length > 0 ? "The drink, not checked for that" : undefined }, question),
      items: items.map((p) => ({ ...p, question: `${question} ${p.question}` })),
    };
  }

  if (get(want, "nocaf") || thing?.id === "pepsi-free") {
    if (!thing || ["pepsi", "cola", "soda", "drinks", "pepsi-free"].includes(thing.id)) {
      thing = thingOf(diet ? "diet-pepsi-free" : "pepsi-free");
      want = { ...want, thing, pieces: want.pieces.filter((p) => p.t !== "diet") };
    } else {
      const what = nameOf(want);
      return missing(`caffeine-free ${what}`, { head: "We can’t tell you that from this list. Ask us." }, `Do you have caffeine-free ${what}? If so, ${cost}`);
    }
  }
  if (diet && thing) {
    // "diet" and "zero" are different drinks for some brands, so only the one we've had is "supplied before".
    if (thing.id === "pepsi" && !/zero|max|light|lite/.test(diet.src)) thing = thingOf("diet-pepsi");
    else if (thing.id === "lemon-lime" && !/can|bottle/.test(get(want, "form")?.form ?? "")) thing = thingOf("diet-lemon-lime");
    if (thing !== want.thing) want = { ...want, thing, pieces: want.pieces.filter((p) => p !== diet) };
  }

  if (!thing) {
    if (want.extra.length > 0) {
      // The day and the village are asked about on their own, so they don't belong in the name.
      const what = typed.replace(new RegExp(PRICE.source, "gi"), " ").replace(new RegExp(DELIVER.source, "gi"), " ").replace(new RegExp(`\\s*\\b(?:${WHEN})(?![a-z])`, "gi"), "").replace(new RegExp(`\\s*\\b(?:to|in) (?:${GUAM})\\b`, "gi"), "").replace(/\s+/g, " ").trim() || typed;
      return missing(what, { head: `We couldn’t match “${what}”.`, note: "If it’s a drink, ask us about it." });
    }
    // Only a pack, or only "diet": everything on the list that is that.
    const every = PRODUCTS.filter((p) => !p.searchOnly && (!diet || p.sugarFree));
    const hits = isPacked(want) ? every.filter((p) => fits(p, want)) : every;
    const form = get(want, "form")?.form;
    if (hits.length > 0) {
      const boxes = hits.filter((p) => SYRUPS.includes(p.id));
      // A kitchen asking for syrup wants to see everything else that runs through the fountain too.
      if (!diet && (form === "syrup" || form === "fountain") && boxes.length > 0) return { looking: typed, listed: true, items: boxes.map((p) => withContext(p, want, also)), also: PRODUCTS.filter((p) => p.group === "fountain" && !boxes.includes(p)) };
      return { looking: typed, listed: true, items: hits.map((p) => (diet && p.id === "gatorade" ? zero(withContext(p, want, also)) : withContext(p, want, also))) };
    }
    const phrase = num ? phraseOf(want) : phraseOf(want, "drinks");
    const others = samePack(every, want).filter((p) => p.pack);
    return missing(phrase, { head: `We haven’t listed ${packAsked(want) || "that"}. Ask us.`, label: LISTED_HERE, items: instead(others, want, also, phrase, typed) });
  }

  if (thing.id === "gatorade") return gatorade(want, also, typed, missing);
  if (thing.id === "co2") return co2(want, also, typed);
  if (thing.id === "ice") return ice(want, also, typed);

  const phrase = phraseOf(want);
  if (thing.kind === "past") {
    // Diet Pepsi is its own drink here, so "diet" only counts when it says something more.
    const diet = get(want, "diet");
    const items = instead(samePack(thing.ids.map(product), want), want, also, phrase, typed);
    if (!diet && want.extra.length === 0 && pastFits(want))
      return missing(phrase, { head: "We’ve supplied that before. Ask if it’s in.", note: thing.how, label: INSTEAD, items }, asking(phrase, " now"));
    return missing(phrase, { head: `We haven’t listed ${phrase} here. Ask us.`, note: diet ? undefined : `We’ve supplied ${thing.name} before. ${thing.how ?? ""}`.trim(), label: INSTEAD, items });
  }
  if (/(?:machine|maker)$/.test(phrase)) return missing(`${phrase}s`, { head: `We haven’t listed ${phrase}s here. Ask us.`, label: "What we do list", items: thing.ids.map(product) }, `Do you supply or help with ${phrase}s?`);
  if (thing.kind === "other") {
    const items = instead(samePack(diet ? (thing.diet ? thing.diet.map(product) : SUGAR_FREE) : thing.ids.map(product), want), want, also, phrase, typed);
    const part = missing(phrase, { head: `We haven’t listed ${phrase} here.${thing.rival ? "" : " Ask us."}`, note: thing.rival && items.length > 0 ? "Here’s what we have instead." : undefined, label: thing.rival ? undefined : INSTEAD, items });
    return thing.rival && items.length > 0 ? { ...part, ask: undefined } : part;
  }

  // A name on the list. Is it that flavor, and in that pack?
  const items = pool(want);
  if (want.extra.length > 0) {
    const generic = thing.id === "soda" || thing.id === "drinks";
    return missing(phrase, { head: `We haven’t listed ${phrase} here. Ask us.`, label: thing.weak ? "Closest on this list" : `${thing.name} on this list`, items: generic ? [] : instead(samePack(items, want), want, also, phrase, typed) });
  }
  if (items.length === 0) {
    const others = diet ? (thing.diet?.map(product) ?? SUGAR_FREE) : [];
    return missing(phrase, { head: `We haven’t listed ${phrase} here. Ask us.`, label: "Sugar-free on this list", items: instead(samePack(others, want), want, also, phrase, typed) });
  }
  if (!isPacked(want)) {
    const more = diet ? [] : (thing.also ?? []).map(product);
    return { looking: phrase, listed: true, items: [...items, ...more].map((p) => context(p, want, also)) };
  }
  const hits = items.filter((p) => fits(p, want));
  if (hits.length > 0) return { looking: phrase, listed: true, items: hits.map((p) => context(p, want, also)) };
  const before = pastPack(want);
  if (before) return missing(phrase, { head: "We’ve supplied that before. Ask if it’s in.", note: before, label: LISTED_HERE, items: instead(samePack(items, want), want, also, phrase, typed) }, asking(phrase, " now"));
  // Listed, but nobody has said how it comes: the same row, asking about the pack they want.
  const side = items.filter((p) => (thing!.id === "7up" ? (p.group === "fountain") === wantsPoured(want) : true));
  if (side.every((p) => !p.pack))
    return { looking: phrase, listed: true, items: side.map((p) => ({ ...withContext(p, want, also), detail: `We haven’t listed how it’s packed. Ask about ${packAsked(want) || phrase}`, looking: typed, question: `${lead}Do you have ${phrase}? If so, ${cost}` })) };
  return missing(phrase, { head: `${first(phrase)}? Ask us.`, note: "We haven’t listed it that way.", label: LISTED_HERE, items: instead(samePack(items, want), want, also, phrase, typed) });
}

/** What a name covers, sugar-free only when they asked for that. */
function pool(want: Want): Product[] {
  const { thing } = want;
  const diet = get(want, "diet");
  if (!thing) return [];
  if (thing.id === "drinks") return diet ? LISTED.filter((p) => p.sugarFree) : LISTED;
  if (!diet) return thing.ids.map(product);
  if (thing.id === "dr-pepper") return diet.src === "diet" || /sugar ?free|no sugar|sugarless/.test(diet.src) ? [product("diet-dr-pepper-cans")] : [];
  if (thing.kind === "kind") return thing.diet?.map(product) ?? [];
  return thing.ids.map(product).filter((p) => p.sugarFree);
}

const context = (p: Product, want: Want, also: Also) => {
  const flavor = p.id === "gatorade" && FLAVORS.find((f) => want.thing?.id.includes(f.toLowerCase().replace(" ", "-")));
  if (!flavor) return withContext(p, want, also);
  return { ...withContext({ ...p, question: `Which sizes and case counts does Gatorade ${flavor} come in?` }, want, also), detail: flavor };
};
const zero = (p: Product): Product => ({ ...p, name: "Gatorade Zero", detail: "Sports drink. Ask how it’s packed", question: p.question.replace(/Gatorade come in, and which flavors do you have now\?/, "Gatorade Zero come in, and which flavors do you have now?") });

function gatorade(want: Want, also: Also, typed: string, missing: (phrase: string, part: Partial<Part>, question?: string) => Part): Part {
  const isZero = Boolean(get(want, "diet"));
  const item = isZero ? zero(product("gatorade")) : product("gatorade");
  const { known, say } = flavorsIn(want);
  const pack = packAsked(want);
  const form = get(want, "form")?.form;
  const phrase = phraseOf(want);
  const before = pastPack(want);
  if (before) return missing(phrase, { head: "We’ve supplied that before. Ask if it’s in.", note: before, label: LISTED_HERE, items: instead([item], want, also, phrase, typed) }, `Do you have ${phrase} now? If so, what would it cost us?`);
  if (say && known.length === 0) return missing(phrase, { head: `We haven’t listed ${phrase} here. Ask us.`, label: `${item.name} on this list`, items: instead([item], want, also, phrase, typed) }, `Do you have ${phrase}? If so, ${pack ? "" : "which sizes and case counts does it come in, and "}what would it cost us?`);
  const row = withContext(item, want, also);
  const num = get(want, "num");
  const some = get(want, "qty")?.say ?? (num && !form ? String(num.n) : undefined);
  const lead = some ? `We'd like ${some}. ` : "";
  if (pack || form) {
    return { looking: phrase, listed: true, items: [{ ...row, looking: typed, detail: `${known.length > 0 ? `${say}. ` : ""}We haven’t listed how it’s packed. Ask about ${pack || (form === "syrup" ? "syrup" : "the fountain")}`, question: `${lead}Do you have ${phrase}? If so, ${get(want, "count") || get(want, "odd") ? "" : "how many come together, and "}what would it cost us${also.deliver || also.when || also.where ? `, and ${deliver(also)}` : ""}?` }] };
  }
  if (known.length === 0) return { looking: phrase, listed: true, items: [num ? { ...row, question: `${lead}${row.question}` } : row] };
  // The orders name Zero without a flavor, so a flavor of Zero is a question.
  const ask = isZero || known.some((f) => OLDER_FLAVORS.has(f)) ? `Do you have Gatorade${isZero ? " Zero" : ""} in ${say}${isZero ? "" : " now"}? If so, which sizes and case counts does it come in?` : `Which sizes and case counts does Gatorade ${say} come in?`;
  return { looking: phrase, listed: true, items: [{ ...withContext({ ...item, question: `${num ? lead : ""}${ask}` }, want, also), detail: isZero ? `Ask if Zero comes in ${say}` : say, looking: typed }] };
}

function co2(want: Want, also: Also, typed: string): Part {
  const item = product("co2");
  const size = get(want, "size");
  const pack = [size && `${size.n} ${size.unit}`, get(want, "odd")?.src, get(want, "form")?.form === "bottle" ? "bottles" : ""].filter(Boolean).join(" ");
  const qty = get(want, "qty");
  const row = withContext(item, null, also);
  const wants = [qty?.say, pack].filter(Boolean).join(", ");
  if (!wants && want.extra.length === 0) return { looking: "CO2", listed: true, items: [row] };
  const before = pastPack(want);
  const how = wants || want.extra.join(" ");
  const question = `We need CO2 for our soda fountain (${how}). Do you supply it that way? If so, what would it cost us${also.deliver || also.when || also.where ? `, and ${deliver(also)}` : ""}?`;
  return { looking: `CO2, ${how}`, listed: true, note: before ? "We’ve supplied CO2 in 20 lb before. Ask if it’s in." : undefined, items: [{ ...row, looking: typed, detail: `Carbon dioxide. Ask about ${how}`, question }] };
}

function ice(want: Want, also: Also, typed: string): Part {
  const item = product("ice");
  const odd = [get(want, "odd")?.src, ...want.extra].filter(Boolean).join(" ");
  const size = get(want, "size");
  const form = get(want, "form");
  const qty = get(want, "qty");
  const lead = qty ? `We'd like ${qty.say}. ` : "";
  if (!odd && !size && !form) return { looking: "packaged ice", listed: true, items: [withContext(item, want, also)] };
  const phrase = `${odd ? `${odd} ` : "packaged "}ice${size ? ` in ${an(size.n)} ${size.unit === "gal" ? `${size.n}-gallon` : `${size.n} ${size.unit}`} size` : ""}`;
  return { looking: phrase, listed: true, items: [{ ...item, looking: typed, detail: `We haven’t listed the kinds or sizes. Ask about ${phrase}`, question: `${lead}Do you have ${phrase}? If so, what would it cost us, and ${also.when || also.where ? deliver(also) : "could you deliver it to us"}?` }] };
}

/* ---------- Not a drink ---------- */

const REPAIR = /\b(?:broken?|repairs?|repaired|fix(?:ed|es|ing)?|service(?:d|s)?|servicing|leak(?:s|ing|y)?|not working|doesnt work|isnt working|wont work|stopped|maintenance|technician|out of order|no fizz|going flat|(?:is|are|goes|tastes) flat|problems?)\b/;
const MACHINE = /\b(?:(?:co2 |soda |fountain |pepsi |drink |beverage |bib )?(?:machines?|dispensers?|equipment)|(?:soda |bar )?guns?|nozzles?|carbonators?|(?:co2 )?regulators?|soda fountains?|(?:drop in |pepsi |glass door )?(?:coolers?|fridges?|refrigerators?|chillers?|merchandisers?)|hoses?|pumps?|fittings?|valves?|compressors?|install(?:ation|ed)?)\b/;
const NOT_OUR_MACHINE = /\b(?:ice|coffee|slush(?:ie|y)?|vending|espresso) ?(?:machines?|makers?|dispensers?)?\b/;
const MACHINES_FOR = /\b(?:machines?|makers?|dispensers?)\b/;

function desk(text: string, typed: string, also: Also, hasDrink: boolean, off: string | undefined): Desk | undefined {
  const request = (title: string, question: string, word = "About"): AskRequest => ({ title, about: [[word, typed]], question });
  if (REPAIR.test(text)) {
    const noun = NOT_OUR_MACHINE.test(text) && MACHINES_FOR.test(text) ? text.match(/\b(?:ice|coffee|slush(?:ie|y)?|vending|espresso) (?:machine|maker|dispenser)/)?.[0] : (text.match(MACHINE)?.[0] ?? text.match(/\bfountain\b/)?.[0]);
    const wrong = noun ?? (/\bco2\b/.test(text) ? "CO2" : undefined);
    return {
      head: "Something need fixing?",
      note: "We haven’t listed repairs here, so call us or ask.",
      ask: { label: "Ask about a repair", request: request("Ask about a repair", wrong === "CO2" ? `We have a problem with our CO2${also.when ? ` and need help ${also.when}` : ""}. Can you help, or who should we call?` : wrong ? `Our ${wrong.replace(/^(?:nozzle|hose|pump|valve)$/, "fountain $&")} ${/[^s]s$/.test(wrong) ? "need" : "needs"} fixing${also.when ? ` ${also.when}` : ""}. Can you help, or who should we call?` : "We need a repair. Can you help, or who should we call?") },
      call: true,
    };
  }
  if (/\b(?:jobs?|hiring|careers?|employment|applications?|apply|work for you)\b/.test(text)) return { head: "Call us about work.", note: "We haven’t listed any jobs here.", ask: { label: "Ask about work", request: request("Ask about work", "Are you hiring now, and how do we apply?") }, call: true };
  if (/\be ?mails?\b/.test(text)) return { head: "Call us for that.", note: "We haven’t listed an email here.", call: true };
  if (!hasDrink && !off && /\b(?:accounts?|sign up|wholesale|invoice|credit|terms|sales rep|salesman|distributors?|become a|new customer|order|ordering|minimum)\b/.test(text) && !/\bprice|cost\b/.test(text)) {
    const question = /minimum/.test(text) ? "Do you have a minimum order?" : /invoice|credit|terms/.test(text) ? "We have a question about billing. Who should we talk to?" : "We'd like to start buying from you. What do you need from us, and which days do you deliver?";
    return { head: "Call us for that.", note: "We haven’t listed account or order terms here.", ask: { label: "Ask us", request: request("Ask about an account", question) }, call: true };
  }
  if (/\b(?:address|location|located|directions?|where are you|warehouse|pick ?up)\b/.test(text) && !hasDrink) return { head: "210 Rojas Street, Harmon Industrial Park.", note: "Please call before you drive over.", call: true };
  if (/\b(?:hours?|open|close[ds]?|closing)\b/.test(text) && !hasDrink) return { head: "Call us for that.", note: "Our hours aren’t on this list.", ask: { label: "Ask about hours", request: request("Ask about hours", "What are your hours?") }, call: true };
  if (MACHINE.test(text) && !(NOT_OUR_MACHINE.test(text) && MACHINES_FOR.test(text))) {
    const noun = text.match(MACHINE)![0].replace(/^pepsi/, "Pepsi").replace(/^install.*$/, "fountain installation");
    const many = /(?:[^s]s|equipment|installation)$/.test(noun);
    return { head: "Need a machine?", note: "Tell us what you have in mind and what you’d like to pour.", ask: { label: "Ask about a fountain", request: request("Ask about a fountain", `Can you help us with ${many ? "" : "a "}${noun}, and what would you need from us?`) } };
  }
  if (hasDrink) return undefined;
  if (off) return { head: "Ask us about shipping.", note: "We haven’t listed where we ship now.", ask: { label: "Ask about shipping", request: request("Off-island shipping", off === "off Guam" ? "Do you ship off Guam, and how would we order?" : `Do you ship to ${off}, and how would we order?`) }, call: true };
  if (also.deliver || also.where) return { head: "Call us for that.", note: "Delivery days aren’t on this list.", ask: { label: "Ask about delivery", request: request("Ask about delivery", also.where ? `Do you deliver to ${also.where}${also.when ? ` ${also.when}` : ""}? Which days, and is there a minimum?` : also.when ? `Could you deliver ${also.when}? Is there a minimum?` : "Which days do you deliver, and is there a minimum?") }, call: true };
  if (also.price) return { head: "Call us for that.", note: "Prices aren’t on this list.", ask: { label: "Ask about prices", request: request("Ask about prices", "Could you send us your prices?") }, call: true };
  if (/\b(?:phone|telephone|call|contact|number|talk to)\b/.test(text)) return { head: "Call us.", call: true };
  return undefined;
}

/* ---------- The whole search ---------- */

const PRICE = /\b(?:how much(?: (?:is|are|for|does|do))?|prices?|pricing|priced|costs?|quotes?|rates?|cheap(?:est)?|\$+)\b/g;
const DELIVER = /\b(?:deliver(?:y|ies|s|ed|ing)?|drop off|bring)\b/g;
const TOPIC = /\b(?:hours?|open|close[ds]?|accounts?|orders?|ordering|minimum|contact|phone|telephone|number|address|location|invoice|e ?mails?|wholesale|distributors?)\b/g;
const ABOUT_US = /^(?:lists?|sheets?|schedules?|days?|times?|fees?|charges?|menus?|free|info(?:rmation)?|area|routes?|minimums?|service|same|next|discounts?|deals?|specials?|promos?|sales?|updated?|per|gallon|total|business|commercial|customer|customers|policy|villages?|island|islandwide|areas|driver|truck|trucks|usually|often|fast|soon|long|take|takes|today|week|weekly|daily|monthly|every|everyday|homes?|houses?|residential|customers?)$/;
const LEAD = /^(?:(?:hi|hello|hey|hafa adai|good morning|please|pls|can|could|would|do|does|did|are|is|there|will|you|u|ya|guys|we|i|im|we're|were|id|i'd|we'd|wed|to|also|need|needs|want|like|looking|look|for|any|some|got|have|has|sell|carry|stock|supply|offer|get|buy|order|find|me|us|give|show|send|ordering|buying)\b[ ,!.'’]*)+/i;
const TRAIL = /(?:[ ,]*(?:please|pls|thanks|thank you|in stock|available|right now|now|here|on guam|for (?:my|our|the|a) (?:store|shop|restaurant|bar|cafe|kitchen|party|school|office|business|event|food truck))[ .!?]*|[ .!?]+)+$/i;

const EMPTY: Found = { parts: [] };

/** Everything the page and the message need to answer a search. Nothing here ever says a drink isn't ours. */
export function lookUp(typed: string): Found {
  const shown = typed.trim();
  if (!shown) return EMPTY;
  let text = normal(typed);
  const plain = shown.replace(TRAIL, "").replace(LEAD, "").trim() || shown;

  const when = text.match(new RegExp(`\\b(?:${WHEN})(?![a-z])`))?.[0];
  const place = text.match(new RegExp(`\\b(?:${GUAM})\\b`))?.[0];
  const island = text.match(new RegExp(`\\b(?:${ISLANDS})\\b`))?.[0];
  const ships = /\b(?:ship|ships|shipping|export)\b/.test(text);
  const off = island ? (/off|overseas/.test(island) ? "off Guam" : island.length <= 4 && /cnmi|fsm/.test(island) ? `the ${island.toUpperCase()}` : upper(island)) : ships ? "off Guam" : undefined;
  let day = when;
  for (const [re, name] of DAYS) day = day?.replace(re, name);
  if (day === "asap" || day === "right away") day = "right away";
  else if (day && !/^(?:by|before|for|on|this|next|until)\b/.test(day) && !/^(?:tomorrow|today|tonight)/.test(day)) day = `on ${day}`;
  const also: Also = {
    price: PRICE.test(text) || /\bhow much\b/.test(text),
    deliver: DELIVER.test(text),
    when: day,
    where: place ? upper(place) : off && off !== "off Guam" ? off : undefined,
  };
  PRICE.lastIndex = 0;
  DELIVER.lastIndex = 0;

  let left = text.replace(PRICE, " ").replace(DELIVER, " ").replace(/\b(?:ship|ships|shipping|export)\b/g, " ").replace(TOPIC, " ");
  if (when) left = left.replace(when, " ");
  if (place) left = left.replace(place, " ");
  if (island) left = left.replace(island, " ");
  // The cooler as in what's in it, not one to put in.
  if (/\b(?:whats?|drinks?|sodas?|anything|stuff)\b.*\b(?:in|for) (?:the|your|my|our|a) (?:cooler|fridge)$/.test(text)) return { parts: [{ looking: plain, listed: true, items: PRODUCTS.filter((p) => p.group === "cans") }] };
  const without = left.replace(/\b(?:in|for) (?:the|your|my|our|a) (?:cooler|fridge)\s*$/, "");
  if (without !== left && nameWords(read(without.trim())).some((p) => p.t === "thing")) left = text = without;
  const repair = REPAIR.test(left);
  const machine = MACHINE.test(left) && !(NOT_OUR_MACHINE.test(left) && MACHINES_FOR.test(left));
  if (repair || machine || /\b(?:jobs?|hiring|careers?|employment|apply)\b/.test(left)) {
    // A machine is the whole question, except plain "soda fountain" and "fountain machine", where the syrups help too.
    const help = !repair && machine && /^(?:a |the )?(?:soda )?fountains?(?: (?:machines?|equipment|dispensers?|drink machines?))?$/.test(left.trim());
    return { parts: help ? [answer({ extra: [], pieces: [{ t: "form", n: 0, form: "syrup", src: "fountain" }] }, also, plain)] : [], desk: desk(text, shown, also, false, off) };
  }

  const pieces = nameWords(read(left.replace(/\s+/g, " ").trim()));
  const packed = /\b(?:cases?|boxe?s?|packs?|flats?)\b/.test(left) && pieces.every((p) => p.t !== "thing" && p.t !== "word") && !pieces.some(packWords);
  if (packed && pieces.every((p) => p.t === "qty")) return { parts: [{ looking: plain, listed: true, items: PRODUCTS.filter((p) => p.group === "cans") }] };
  if (/^\W*guam\W*$/.test(text)) return lookUp("local");
  const wants = group(pieces).filter((w) => w.pieces.length > 0);
  // Two letters in, a name could still be anything.
  if (wants.length === 1 && !wants[0]!.thing && wants[0]!.extra.join("").length > 0 && wants[0]!.extra.join("").length < 3 && !isPacked(wants[0]!)) return EMPTY;
  // "how much is kombucha" is about kombucha, "price list" is about prices.
  const named = (also.price || also.deliver) && !off && wants.some((w) => !w.thing && w.extra.some((x) => x.length > 2 && !ABOUT_US.test(x)));
  const talk = desk(text, shown, also, named || wants.some((w) => w.thing || isPacked(w)), off);
  if (wants.length === 0 || (talk && wants.every((w) => !w.thing && !isPacked(w)))) return talk ? { parts: [], desk: talk } : { parts: [{ looking: plain, listed: true, items: LISTED }] };

  const only = wants.length === 1;
  const parts: Part[] = [];
  for (const want of wants) {
    const part = answer(want, also, only ? plain : typedOf(want));
    const twin = parts.find((p) => p.listed && part.listed && p.items.some((i) => part.items.some((j) => j.id === i.id || (want.thing && want.thing.ids.includes(i.id)))) && !p.also);
    if (twin) {
      // "pepsi cans and bottles" is one drink in two packs.
      twin.items = [...twin.items, ...part.items.filter((i) => !twin.items.some((j) => j.id === i.id))];
      twin.looking = `${twin.looking} and ${part.looking}`;
    } else parts.push(part);
  }
  const fountain = wants.some((w) => !w.thing && get(w, "form")?.form === "fountain");
  return { parts, desk: talk ?? (fountain ? { head: "Putting in a machine?", note: "Tell us what you have in mind and what you’d like to pour.", ask: { label: "Ask about a fountain", request: { title: "Ask about a fountain", about: [["About", shown]], question: "Can you help us with a soda fountain, and what would you need from us?" } } } : undefined) };
}

/** What the page tells a screen reader. */
export function summary(found: Found, rows: number, where?: string): string {
  const { parts, desk: other } = found;
  if (parts.length === 0) return other ? `${other.head} ${other.note ?? ""}`.trim() : "";
  const listed = parts.filter((p) => p.listed);
  const heads = parts.filter((p) => !p.listed).map((p) => `${p.head} ${p.note ?? ""}`.trim());
  const count = listed.length > 0 ? `${rows} ${rows === 1 ? "item" : "items"} for ${listed.map((p) => p.looking).join(", ")}${where ? ` in ${where}` : ""}.` : "";
  return [count, ...heads].filter(Boolean).join(" ");
}
