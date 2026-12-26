import { dietRequest } from "../../kit/diet";
import { BREADS, type Bread, type SheetId } from "./data";
import { digits, plain, printed, read, type Measure } from "./measure";
import { ASKING, CUTS, DESCRIBE, FILLER, FLAVORS, FORMS, KIN, KINDS, OTHER_AFTER, OTHER_BEFORE, OTHER_BREADS, PAIRS, REAL, SAME, SHEET_FOODS, SOFT, TALK } from "./words";

/**
 * The bread search. Every word typed is either part of an item, an amount, or on one short list of filler.
 * When nothing is left over the message is short; otherwise the buyer's own text is the message (see `asks.ts`).
 */
export type Help = "hours" | "address" | "contact" | "accounts" | "islands" | "sheets";

export interface Found {
  /** Exactly what was typed. */
  typed: string;
  /** Rows that are what was asked for, and nothing typed says otherwise. */
  matches: Bread[];
  closest: Bread[];
  /** A price sheet they named, or the one that food would belong with. */
  sheet?: SheetId;
  /** The published answer to show. */
  help?: Help;
  /** A diet, allergy or religious need. IDI's list prints none, so no row is offered beside it. */
  need: boolean;
}

/** "tomatoes" as "tomato", "berries" as "berry", "loaves" as "loaf". */
export function single(w: string): string {
  if (w.length < 4 || w.endsWith("ss")) return w;
  if (/(?:cook|brown|smooth)ies$/.test(w)) return w.slice(0, -1);
  if (w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (w === "loaves") return "loaf";
  if (/(?:tomato|potato|x|z|ch|sh)es$/.test(w)) return w.slice(0, -2);
  return w.endsWith("s") && !w.endsWith("us") ? w.slice(0, -1) : w;
}

const join = (text: string) => PAIRS.reduce((t, [re, to]) => t.replace(re, to), text);
const wordsOf = (text: string) => join(plain(text).replace(/['’‘`]/g, "").replace(/&/g, " and ").replace(/([a-z])\s*[,/;]\s*(?=[a-z])/g, "$1 ; ").replace(/[^a-z0-9|;]+/g, " ").trim()).split(" ").filter(Boolean);

interface Known {
  bread: Bread;
  kinds: Set<string>;
  /** Its name, brand and group, as printed. */
  says: Set<string>;
  sizes: Set<string>;
  packs: Set<string>;
  digits: Set<string>;
  name: string;
}
const LIST: Known[] = BREADS.map((bread) => {
  const name = plain(bread.name).replace(/['’]/g, "");
  const group = wordsOf(bread.group).map(single).filter((w) => w !== "and" && w !== "bun");
  const kinds = new Set([...KINDS.filter(([re]) => re.test(name)).flatMap(([, k]) => k.split(" ")), ...(bread.group === "Snack packs" ? ["snack", "pack"] : [])]);
  return { bread, kinds, says: new Set([...wordsOf(bread.name), ...wordsOf(bread.brand)].map(single).concat(group)), sizes: printed(bread.size, bread.pack), packs: printed(bread.pack), digits: digits(bread.size, bread.pack), name: wordsOf(bread.name).map(single).join(" ") };
});
const KIND_WORDS = new Set(LIST.flatMap((k) => [...k.kinds]));
const BRAND_WORDS = new Set(BREADS.flatMap((b) => wordsOf(b.brand).map(single)));
const VOCAB = new Set([...KIND_WORDS, ...LIST.flatMap((k) => [...k.says])].filter((w) => w !== "and"));
const FOODS = new Map(Object.entries(SHEET_FOODS).flatMap(([sheet, words]) => [...words].map((w) => [w, sheet as SheetId] as const)));

/** Letters added, dropped, changed or swapped to turn one word into the other. */
function slips(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  const at = (i: number, j: number) => rows[i]?.[j] ?? 0;
  for (let i = 1; i <= a.length; i += 1)
    for (let j = 1; j <= b.length; j += 1) {
      let best = Math.min(at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, at(i - 2, j - 2) + 1);
      (rows[i] as number[])[j] = best;
    }
  return at(a.length, b.length);
}
const known = (w: string) => TALK.has(w) || FILLER.has(w) || ASKING.has(w) || REAL.has(w) || REAL.has(single(w)) || FOODS.has(single(w)) || OTHER_BREADS.has(single(w)) || OTHER_AFTER.has(w) || OTHER_BEFORE.has(w) || DESCRIBE.has(w);
function nearest(w: string, words: Iterable<string>): string | undefined {
  if (w.length < 5) return undefined;
  let best: string | undefined;
  let least = w.length >= 7 ? 3 : 2;
  for (const v of words) {
    if (v[0] !== w[0] || v.length < 4 || Math.abs(v.length - w.length) > 2) continue;
    const n = slips(w, v);
    if (n < least) [best, least] = [v, n];
  }
  return best;
}

/** What a typed word stands for in the list: itself, another spelling, two words run together, or the start of one. */
interface Token {
  word: string;
  means: string[];
  /** Only the start of a word so far. */
  start?: boolean;
  /** Comes after "without" or "no": never something to look for. */
  not?: boolean;
}
function mean(word: string, last: boolean): Omit<Token, "word"> {
  const w = SAME[single(word)] ?? single(word);
  if (VOCAB.has(w)) return { means: [w] };
  if (known(word)) return { means: [] };
  for (let i = 3; i <= w.length - 3; i += 1) {
    const [a, b] = [SAME[single(w.slice(0, i))] ?? single(w.slice(0, i)), SAME[single(w.slice(i))] ?? single(w.slice(i))];
    if (VOCAB.has(a) && VOCAB.has(b)) return { means: [a, b] };
  }
  if (last && w.length >= 2 && [...VOCAB].some((v) => v.startsWith(word))) return { means: [word], start: true };
  const slip = nearest(w, VOCAB) ?? nearest(word, VOCAB);
  if (slip) return { means: [slip] };
  if (last && word.length >= 6) {
    const begun = [...VOCAB].find((v) => v.length > word.length && slips(word, v.slice(0, word.length)) === 1 && v[0] === word[0]);
    if (begun) return { means: [begun] };
  }
  return { means: [] };
}

/** Foods someone may ask to have left out, besides the common ones the kit knows. */
const LEAVE_OUT = new Set([...FLAVORS].filter((w) => !["mini", "large", "bear", "hotdog", "hamburger"].includes(w)));
/** What's in an item. The list prints none of it, whether or not a food is being avoided. */
const INSIDE = /\b(?:contains?|containing|ingredients?|nutrition\w*|calories?|cholesterol|keto|paleo|low carb|diabetics?|preservatives?|sugarless|unsweetened|(?:sugar|fat|salt|sodium|carb|caffeine) ?free|(?:low|no|reduced) (?:added )?(?:sodium|salt|sugar|fat|carbs?))\b/;
const isNeed = (typed: string) =>
  dietRequest(typed, { names: BREADS.flatMap((b) => [b.name, b.brand]), isFood: (w) => LEAVE_OUT.has(w) }) !== null || INSIDE.test(plain(typed).replace(/[^a-z0-9]+/g, " "));

const HELP: [Help, RegExp][] = [
  ["accounts", /\b(?:accounts?|accounting|invoices?|bills?|billing|statements?|payments?|pay|paying|credit)\b/],
  ["hours", /\b(?:hours?|open|opens|opening|closed?|closes|closing|holidays?|schedule|pickup|will ?call|what time)\b/],
  ["contact", /\b(?:phone|telephone|email|e mail|fax)\b/],
  ["address", /\b(?:address|locations?|located|directions?|map|where are you|parking)\b/],
  ["islands", /\b(?:deliver|delivers|delivery|deliveries|delivering|ship|ships|shipping|shipment|freight|islands?|saipan|rota|tinian|majuro)\b/],
  ["contact", /\b(?:contact|numbers?|call|talk to)\b/],
];

const SHEET_NAMES: [SheetId, RegExp][] = [
  ["air", /\bairflown\b/],
  ["produce", /\bproduce\b/],
  ["cheese", /\bcheeses?\b/],
  ["freeze", /\b(?:freeze|frozen|freezer)\b/],
  ["specialty", /\bspecialt(?:y|ies)\b/],
  ["snack", /\bsnacks?\b/],
  ["lechef", /\b(?:lechef|bakery|bread|pastry|pastries)\b/],
];

function parse(typed: string) {
  const { found, words } = read(typed);
  const list = wordsOf(words);
  const parts: Token[][] = [[]];
  let not = 0;
  list.forEach((word, i) => {
    if (word === "|") return;
    if (/^(?:and|or|plus|also|;)$/.test(word)) {
      parts.push([]);
      not = 0;
      return;
    }
    const token: Token = { word, ...mean(word, i === list.length - 1 && !/\s$/.test(typed)), ...(not > 0 && !FILLER.has(word) ? { not: true } : {}) };
    if (/^(?:without|except|minus)$/.test(word)) not = 9;
    else if (/^(?:no|not)$/.test(word)) not = 1;
    else if (!FILLER.has(word)) not -= 1;
    (parts[parts.length - 1] as Token[]).push(token);
  });
  // "Muffins and muffin batter": one food's name is inside the other's, so an amount could belong to either.
  const said = parts.flat().flatMap((t) => t.means.filter((m) => KIND_WORDS.has(m)));
  return { again: new Set(said).size < said.length, measures: found, text: list.filter((w) => w !== ";").join(" "), parts: parts.filter((p) => p.length > 0), loose: list.filter((w) => w === "and" || w === "or" || w === "plus" || w === "also") };
}

const has = (k: Known, t: Token) => t.means.length > 0 && t.means.every((m) => k.says.has(m) || k.kinds.has(m) || (t.start === true && [...k.says, ...k.kinds].some((s) => s.startsWith(m))));
const isKind = (k: Known, t: Token) => t.means.some((m) => k.kinds.has(m) || (t.start === true && [...k.kinds].some((s) => s.startsWith(m))));
const strong = (t: Token) => !t.not && t.means.some((m) => (KIND_WORDS.has(m) && !FORMS.has(m)) || (t.start === true && [...KIND_WORDS].some((s) => !FORMS.has(s) && s.startsWith(m))));
const branded = (t: Token) => !t.not && t.means.some((m) => BRAND_WORDS.has(m));
const fits = (k: Known, m: Measure) => m.keys.some((key) => k.sizes.has(key));

/** The rows for one part of the request, best first. */
function rows(part: Token[], measures: Measure[], numbers: Measure[]): { proper: Known[]; rest: Known[]; plain: boolean } {
  const said = part.filter((t) => t.means.length > 0 && !t.not);
  const banned = part.filter((t) => t.not && t.means.length > 0);
  const pool = LIST.filter((k) => !banned.some((t) => has(k, t)));
  const sort = (list: Known[]) =>
    list
      .map((k, i) => ({
        k,
        i,
        n:
          (said.map((t) => t.means.join(" ")).join(" ").includes(k.name) ? 50 : 0) +
          said.filter((t) => has(k, t)).length * 4 +
          measures.filter((m) => fits(k, m)).length * 9 +
          measures.filter((m) => m.keys.some((key) => k.packs.has(key))).length +
          part.filter((t) => t.means.length === 0 && [...k.says].some((s) => s.length > 2 && t.word.startsWith(s))).length * 2 +
          numbers.filter((m) => k.digits.has(m.keys[0] ?? "")).length,
      }))
      .sort((a, b) => b.n - a.n || a.i - b.i)
      .map((x) => x.k);

  if (said.length === 0) return { proper: measures.length > 0 && part.every((t) => TALK.has(t.word) || FILLER.has(t.word)) ? sort(pool.filter((k) => measures.every((m) => fits(k, m)))) : [], rest: [], plain: true };

  // "Fish cake" and "cake flour" are other foods, and "pizza dough" isn't croissant dough.
  const guarded = said.filter((t) => {
    const i = part.indexOf(t);
    return !OTHER_BEFORE.has(part[i - 1]?.word ?? "") && !OTHER_AFTER.has(part[i + 1]?.word ?? "");
  });
  // A roll or a batter counts once the word before it says which.
  const strongs = guarded.filter((t) => strong(t) || (t.means.some((m) => FORMS.has(m)) && said.includes(part[part.indexOf(t) - 1] as Token)));
  const brands = guarded.filter(branded);
  const other = part.filter((t) => t.means.length === 0 && !FILLER.has(t.word) && !TALK.has(t.word));
  if (guarded.length < said.length && strongs.length === 0) return { proper: [], rest: [], plain: false };
  if (strongs.length === 0 && brands.length === 0 && other.length > 0) return { proper: [], rest: [], plain: false };

  const kinds = said.filter((t) => t.means.some((m) => KIND_WORDS.has(m) || (t.start === true && [...KIND_WORDS].some((s) => s.startsWith(m)))));
  const firm = said.filter((t) => !t.means.every((m) => SOFT.has(m)) || strongs.length === 0);
  const all = pool.filter((k) => said.every((t) => has(k, t)));
  const kindly = (k: Known) => kinds.every((t) => isKind(k, t)) || (kinds.length > 1 && isKind(k, kinds[kinds.length - 1] as Token) && kinds.every((t) => has(k, t)));
  const sized = (k: Known) => measures.every((m) => fits(k, m));
  const proper = sort(all.filter((k) => kindly(k) && sized(k)));
  const rest: Known[] = sort(all.filter((k) => !kindly(k) && sized(k)));
  if (proper.length === 0) rest.push(...sort(all.filter((k) => !sized(k))));
  if (firm.length < said.length) rest.push(...sort(pool.filter((k) => firm.every((t) => has(k, t)) && kindly(k))));
  if (proper.length + rest.length === 0) {
    // "Bagels croissants muffins" is three foods with nothing but spaces between them.
    const ends = strongs.filter((t) => strong(t));
    if (ends.length > 1) {
      let from = 0;
      const each = ends.flatMap((t) => {
        const upTo = part.slice(from, part.indexOf(t) + 1);
        from = part.indexOf(t) + 1;
        const got = rows(upTo, [], []);
        return [...got.proper, ...got.rest];
      });
      return { proper: [], rest: each, plain: false };
    }
    const heads = strongs.length > 0 ? strongs : brands;
    const head = heads.filter(strong).pop() ?? heads[heads.length - 1];
    if (head) rest.push(...sort(pool.filter((k) => (strongs.length > 0 ? isKind(k, head) : has(k, head)))));
    else {
      const count = (k: Known) => said.filter((t) => has(k, t)).length;
      const most = Math.max(...pool.map(count));
      rest.push(...sort(pool.filter((k) => count(k) === most && most > 0)));
    }
  }
  const flavorOnly = strongs.length === 0 && brands.length === 0 && said.every((t) => t.means.every((m) => FLAVORS.has(m)));
  return { proper: flavorOnly ? [] : proper, rest: flavorOnly ? [...proper, ...rest] : rest, plain: other.length === 0 && banned.length === 0 };
}

function sheetFor(text: string, tokens: Token[], strongs: boolean): SheetId | undefined {
  const named = SHEET_NAMES.find(([, re]) => re.test(text))?.[0];
  const doc = /\bpricesheet\b|\bsheets?\b|\blists?\b|\bpdf\b|\bprices?\b/.test(text);
  if (named && doc && !/\b(?:croissant|dough|puff)/.test(text)) return named;
  if (/\bsnacks?\b/.test(text)) return "snack";
  if (tokens.some((t) => OTHER_BREADS.has(single(t.word)) && !t.not) && strongs) return "lechef";
  if (strongs) return undefined;
  const words = tokens.filter((t) => !FILLER.has(t.word) && !TALK.has(t.word)).map((t) => single(t.word));
  const guess = (w: string) => (FOODS.has(w) || VOCAB.has(w) || known(w) ? w : (nearest(w, FOODS.keys()) ?? nearest(w, OTHER_BREADS) ?? w));
  const read = words.map(guess);
  const food = (w: string) => FOODS.has(w) || DESCRIBE.has(w) || CUTS.has(w) || SHEET_NAMES.some(([, re]) => re.test(w));
  if (named === "air" || named === "freeze" || named === "specialty" || (named && named !== "lechef" && read.every(food) && read.length < 3)) return named;
  if (named === "lechef" && read.length < 2) return named;
  const head = read.filter((w) => !CUTS.has(w)).pop() ?? "";
  if (FOODS.has(head)) return read.every(food) ? FOODS.get(head) : undefined;
  return read.some((w) => OTHER_BREADS.has(w)) && !read.some((w) => OTHER_AFTER.has(w)) ? "lechef" : undefined;
}

const uniq = (list: Known[]) => [...new Set(list)].map((k) => k.bread);

export function find(typed: string): Found {
  const need = isNeed(typed);
  if (need) return { typed, matches: [], closest: [], need };

  const { measures, text, parts, loose, again } = parse(typed);
  const tokens = parts.flat();
  const sizes = measures.filter((m) => m.type === "size");
  const amounts = measures.filter((m) => m.type === "amount");
  const numbers = measures.filter((m) => m.type === "number");
  const catalogue = /\b(?:catalog|catalogue|brochure|pricesheet|price|prices)\b/.test(text);
  const named = tokens.some((t) => t.means.length > 0 && !t.not);
  // "10 trays" alone is a size to look up; "10 trays of bagels" is how many to send.
  const alone = sizes.length === 0 && !named ? [...amounts, ...numbers] : [];

  let proper: Known[] = [];
  let rest: Known[] = [];
  let whole = true;
  const joined = rows(parts.flat(), sizes.length > 0 ? sizes : [], numbers);
  const everything = parts.length > 1 && !again && LIST.some((k) => tokens.filter((t) => t.means.length > 0 && !t.not).every((t) => has(k, t)));
  if (parts.length < 2 || everything) ({ proper, rest, plain: whole } = joined);
  else {
    const split = parts.map((p) => rows(p, parts.length > 1 ? [] : sizes, []));
    rest = split.flatMap((s) => [...s.proper, ...s.rest]);
    whole = false;
  }
  if (alone.length > 0 && tokens.every((t) => TALK.has(t.word) || FILLER.has(t.word))) proper = LIST.filter((k) => alone.every((m) => fits(k, m) || (m.type === "number" && k.digits.has(m.keys[0] ?? ""))));

  const strongs = [...proper, ...rest].length > 0 && tokens.some((t) => strong(t) || branded(t) || t.means.some((m) => FORMS.has(m)));
  const kin = [...proper, ...rest].length === 0 ? tokens.map((t) => KIN[single(t.word)]).filter((k) => k !== undefined) : [];
  if (kin.length > 0) rest = LIST.filter((k) => kin.some((w) => k.kinds.has(w)));

  const extra = again || numbers.length > 0 || measures.some((m) => m.type === "date") || (loose.length > 0 && !everything);
  const sheet = sheetFor(text, tokens, strongs);
  const doc = /\bpricesheet\b|\bsheets?\b|\blists?\b/.test(text);
  if (sheet && doc) [proper, rest] = [[], []];
  const help = HELP.find(([, re]) => re.test(text))?.[0];
  const exact = whole && !extra;
  return {
    typed,
    matches: exact ? uniq(proper) : [],
    closest: uniq(exact ? rest : [...proper, ...rest]).filter((b) => !exact || !proper.some((k) => k.bread === b)),
    sheet,
    help: help === "hours" || (!strongs && !sheet) ? (help ?? (!strongs && !sheet && catalogue && rest.length + proper.length === 0 ? "sheets" : undefined)) : undefined,
    need,
  };
}

/** What a message has to carry: whether an item (or a sheet) says every word typed, and the amount asked for. */
export function covers(typed: string, by: Bread | SheetId): { all: boolean; amount?: string } {
  if (!typed.trim()) return { all: true };
  if (isNeed(typed)) return { all: false };
  const { measures, text, parts, loose, again } = parse(typed);
  const amounts = measures.filter((m) => m.type === "amount");
  const others = measures.filter((m) => m.type !== "amount");
  if (typeof by === "string") {
    const own = { produce: /^produce$/, air: /^(?:airflown|produce)$/, cheese: /^cheese$/, freeze: /^freeze$/, specialty: /^specialty$/, lechef: /^(?:lechef|bakery)$/, snack: /^snacks?$/ }[by];
    const left = text.split(" ").filter((w) => w && !FILLER.has(w) && !own.test(w) && !/^(?:pricesheet|sheets?|lists?|pdf|prices?|current|latest|send|me)$/.test(w));
    return { all: left.length === 0 && measures.length === 0 };
  }
  const k = LIST.find((x) => x.bread === by);
  if (!k) return { all: false };
  const split = loose.filter((w) => !(w === "and" && by.name.includes("&")));
  const all = split.length === 0 && !again && amounts.length < 2 && others.every((m) => m.type === "size" && fits(k, m)) && parts.flat().every((t) => FILLER.has(t.word) || (!t.not && has(k, t)));
  // "8 pkg" or "12-pack" could be the size or the order, so it isn't guessed at.
  const unsure = amounts.some((m) => fits(k, m)) || others.some((m) => /pa?c?k$/.test(m.raw));
  // Only a plain whole number and its unit can stand by itself. "Half a dozen", "5-6 cases" or a price goes as typed.
  const amount = amounts[0]?.raw.replace(/\s+of$/, "");
  return { all: all && !unsure && !/[$@]/.test(typed) && (amount === undefined || /^\d+\s*[a-z]+$/.test(amount)), amount };
}

/** Whole questions and requests stand by themselves. "Oxtail" or "halal chicken" needs a line after it. */
export const asks = (typed: string) => typed.includes("?") || plain(typed).replace(/['’]/g, "").split(/[^a-z]+/).some((w) => ASKING.has(w));
