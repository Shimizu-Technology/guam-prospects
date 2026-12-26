import { dietRequest } from "../../kit/diet";
import { BREADS, type Bread, type SheetId } from "./data";
import { digits, plain, printed, read, type Measure } from "./measure";
import { ASKING, CUTS, DESCRIBE, FILLER, FLAVORS, FORMS, IMPLIES, KIN, KINDS, OTHER_AFTER, OTHER_BEFORE, OTHER_BREADS, OTHER_SALES, PAIRS, REAL, SAME, SHEET_FOODS, SOFT, TALK } from "./words";

/**
 * The bread search. Every word typed is either part of an item, an amount, or on one short list of filler.
 * That only decides which rows show and what the heading says. The question is always the buyer's own text (see `asks.ts`).
 */
export type Help = "hours" | "address" | "contact" | "accounts" | "join" | "islands" | "sheets";

export interface Found {
  /** Exactly what was typed. */
  typed: string;
  /** Rows that are what was asked for, and nothing typed says otherwise. */
  matches: Bread[];
  /** Every word typed is part of those rows (or of the one sheet), an amount or filler. */
  all: boolean;
  /** They named two or more things, so asking about the whole request comes before any one row. */
  several: boolean;
  closest: Bread[];
  /** A price sheet they named, or the one that food would belong with. */
  sheet?: SheetId;
  /** The published answer to show. */
  help?: Help;
  /** Eggs, meat or seafood, in their word. IDI's sign-up form lists those, and no sheet or row here covers them. */
  other?: string;
  /** A flavor was ruled out, and the rows left are only the ones whose names don't say it. */
  byName: boolean;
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
  // "Class" and "hamburg" are words, and also most of the way to one here.
  const begun = last && [...VOCAB].some((v) => v.startsWith(word));
  if (known(word) && !(begun && word.length >= 5)) return { means: [] };
  for (let i = 3; i <= w.length - 3; i += 1) {
    const [a, b] = [SAME[single(w.slice(0, i))] ?? single(w.slice(0, i)), SAME[single(w.slice(i))] ?? single(w.slice(i))];
    if (VOCAB.has(a) && VOCAB.has(b)) return { means: [a, b] };
  }
  if (begun && w.length >= 2) return { means: [word], start: true };
  const slip = nearest(w, VOCAB) ?? nearest(word, VOCAB);
  if (slip) return { means: [slip] };
  if (last && word.length >= 6) {
    const near = [...VOCAB].find((v) => v.length > word.length && slips(word, v.slice(0, word.length)) === 1 && v[0] === word[0]);
    if (near) return { means: [near] };
  }
  return { means: [] };
}

/** Foods someone may ask to have left out, besides the common ones the kit knows. */
const LEAVE_OUT = new Set([...FLAVORS].filter((w) => !["mini", "large", "bear", "hotdog", "hamburger"].includes(w)));
/** What's in an item. The list prints none of it, whether or not a food is being avoided. */
const INSIDE = /\b(?:contains?|containing|ingredients?|nutrition\w*|calories?|cholesterol|keto|paleo|low carb|diabetics?|preservatives?|sugarless|unsweetened|(?:sugar|fat|salt|sodium|carb|caffeine) ?free|(?:low|no|reduced) (?:added )?(?:sodium|salt|sugar|fat|carbs?))\b/;
/** Left out, these are about what someone can eat, even when a name prints them. */
const NEVER_BY_NAME = new Set(["nut", "peanut", "butter"]);

/** A need the list can't answer. "Croissants without chocolate" isn't one: that's a choice between names, and it's in `bans`. */
function isNeed(typed: string, bans: Token[][]): boolean {
  if (INSIDE.test(plain(typed).replace(/[^a-z0-9]+/g, " "))) return true;
  const ruled = new Set(bans.flat().flatMap((t) => [...t.means, single(t.word)]));
  if ([...ruled].some((w) => NEVER_BY_NAME.has(w))) return true;
  const diet = dietRequest(typed, { names: BREADS.flatMap((b) => [b.name, b.brand]), isFood: (w) => LEAVE_OUT.has(w) });
  // "Chocolate-free" reads as a promise about what's inside, so it's never answered from the names.
  return diet !== null && !(!/\bfree\b/i.test(typed) && diet.kind === "avoid" && diet.foods.every((f) => ruled.has(f) && (FLAVORS.has(f) || f in IMPLIES)));
}

const HELP: [Help, RegExp][] = [
  ["join", /\b(?:(?:open|opening|new|start|create|set ?up|setup|apply for|get|make) (?:an? |up |my |our )*(?:new |wholesale |business |customer )*accounts?|(?:become|becoming|be) (?:an? )?(?:new )?(?:customer|client)|new (?:customer|client)s?|sign(?:ing)? ?up|register|registration)\b/],
  ["accounts", /\b(?:accounts?|accounting|invoices?|bills?|billing|statements?|payments?|pay|paying|credit)\b/],
  ["hours", /\b(?:hours?|open|opens|opening|closed?|closes|closing|holidays?|schedule|pickup|will ?call|what time)\b/],
  ["contact", /\b(?:phone|telephone|email|e mail|fax)\b/],
  ["address", /\b(?:address|locations?|located|directions?|map|where(?: \w+){0,2} are you|parking)\b/],
  ["islands", /\b(?:deliver|delivers|delivery|deliveries|delivering|ship|ships|shipping|shipment|freight|islands?|guam|saipan|rota|tinian|majuro)\b/],
  ["contact", /\b(?:contact|numbers?|call|talk to)\b/],
];

/** The list of prices itself, not a sheet of dough. */
const DOC = /\bpricesheet\b|(?<!\b(?:pastry|dough|croissant|puff) )\bsheets?\b|\blists?\b/;
/** The days IDI posts, by name. A row wins over these: "Christmas cookies". */
const HOLIDAY = /\b(?:new ?years?|nye|christmas|xmas|half day)\b/;

const SHEET_NAMES: [SheetId, RegExp][] = [
  ["air", /\bairflown\b/],
  ["produce", /\bproduce\b/],
  ["cheese", /\bcheeses?\b/],
  ["freeze", /\b(?:freeze|frozen|freezer)\b/],
  ["specialty", /\bspecialt(?:y|ies)\b/],
  ["snack", /\bsnacks?\b/],
  ["lechef", /\b(?:lechef|bakery|bread|pastry|pastries)\b/],
];

const NEGATION = /^(?:no|not|without|except|minus|allbut)$/;
const isKindWord = (m: string) => KIND_WORDS.has(m) && !FORMS.has(m);

/** Splits the request where it names another thing, and sets aside what it rules out. */
function parse(typed: string) {
  const { found, words } = read(typed);
  const list = wordsOf(words);
  const meant = (word: string, i: number): Token => ({ word, ...mean(word, i === list.length - 1 && !/\s$/.test(typed)) });
  const parts: Token[][] = [[]];
  /** Each ruled-out phrase: "without almond or chocolate" is two, "not the blueberry muffins" is one. */
  const bans: Token[][] = [];
  let mode = "";
  let ruling = false;
  list.forEach((word, i) => {
    if (word === "|") return;
    if (/^(?:and|or|nor|plus|also|;)$/.test(word)) {
      const rest = list.slice(i + 1).filter((w) => w !== "|");
      const end = rest.findIndex((w) => /^(?:and|or|nor|plus|also|;)$/.test(w));
      const ahead = rest.slice(0, end < 0 ? undefined : end).map((w) => meant(w, -1));
      // "Omit chocolate and almond croissants": with nothing asked for yet, both are left out.
      const asked = parts.flat().some((t) => !t.not && t.means.length > 0);
      const thing = ahead.some((t) => t.means.some(isKindWord));
      ruling = mode === "allbut" || (mode !== "" && (word === ";" ? ahead.length === 1 && ahead[0]?.means.some((m) => FLAVORS.has(m)) === true : word === "and" ? !thing || !asked : /^n?or$/.test(word)));
      if (ruling) bans.push([]);
      else {
        parts.push([]);
        mode = "";
      }
      return;
    }
    const token: Token = /^(?:allbut|without|except)$/.test(word) ? { word, means: [] } : meant(word, i);
    if (NEGATION.test(word)) {
      mode = word;
      ruling = true;
      bans.push([]);
    } else if (ruling && !FILLER.has(word)) {
      const phrase = bans[bans.length - 1] as Token[];
      token.not = true;
      if (token.means.length > 0 || single(word) in IMPLIES) {
        phrase.push(token);
        // The food itself ends the phrase, unless a batter or a dough follows it.
        const next = list[i + 1] ?? "";
        if (token.means.some((m) => KIND_WORDS.has(m)) && !FORMS.has(single(next))) ruling = false;
      } else if (phrase.length > 0 || /^(?:no|not)$/.test(mode)) ruling = false;
    }
    (parts[parts.length - 1] as Token[]).push(token);
  });
  // "Muffins and muffin batter": one food's name is inside the other's, so an amount could belong to either.
  const said = parts.flat().flatMap((t) => (t.not ? [] : t.means.filter((m) => KIND_WORDS.has(m))));
  return { again: new Set(said).size < said.length, measures: found, text: list.filter((w) => w !== ";").join(" "), parts: parts.filter((p) => p.length > 0), bans: bans.filter((p) => p.length > 0), loose: list.filter((w) => w === "and" || w === "or" || w === "plus" || w === "also") };
}

const has = (k: Known, t: Token) => t.means.length > 0 && t.means.every((m) => k.says.has(m) || k.kinds.has(m) || (t.start === true && [...k.says, ...k.kinds].some((s) => s.startsWith(m))));
const isKind = (k: Known, t: Token) => t.means.some((m) => k.kinds.has(m) || (t.start === true && [...k.kinds].some((s) => s.startsWith(m))));
const strong = (t: Token) => !t.not && t.means.some((m) => (KIND_WORDS.has(m) && !FORMS.has(m)) || (t.start === true && [...KIND_WORDS].some((s) => !FORMS.has(s) && s.startsWith(m))));
const branded = (t: Token) => !t.not && t.means.some((m) => BRAND_WORDS.has(m));
const fits = (k: Known, m: Measure) => m.keys.some((key) => k.sizes.has(key));

/** Whether a row is one they ruled out. A phrase with the food in it has to fit whole; flavors count one by one. */
const says = (k: Known, t: Token) => has(k, t) || (IMPLIES[single(t.word)] ?? t.means.flatMap((m) => IMPLIES[m] ?? [])).some((w) => k.says.has(w));
const hasKind = (phrase: Token[]) => phrase.some((t) => t.means.some((m) => KIND_WORDS.has(m)));
const ruledOut = (k: Known, bans: Token[][]) => bans.some((phrase) => (hasKind(phrase) ? phrase.every((t) => says(k, t)) : phrase.some((t) => says(k, t))));

/** The rows for one part of the request, best first. */
function rows(pool: Known[], part: Token[], measures: Measure[], numbers: Measure[]): { proper: Known[]; rest: Known[]; plain: boolean } {
  const said = part.filter((t) => t.means.length > 0 && !t.not);
  const banned = part.some((t) => t.not && t.means.length > 0);
  const sort = (list: Known[]) =>
    list
      .map((k, i) => ({
        k,
        i,
        n:
          (said.map((t) => t.means.join(" ")).join(" ").includes(k.name) ? 50 : 0) +
          said.filter((t) => has(k, t)).length * 4 +
          said.filter((t) => says(k, t)).length +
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
  if (strongs.length === 0 && brands.length === 0 && other.some((t) => !NEGATION.test(t.word))) return { proper: [], rest: [], plain: false };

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
        const got = rows(pool, upTo, [], []);
        return [...got.proper, ...got.rest];
      });
      return { proper: [], rest: each, plain: false };
    }
    const heads = strongs.length > 0 ? strongs : brands;
    const head = heads.filter(strong).pop() ?? heads[heads.length - 1];
    const flavored = said.filter((t) => t.means.every((m) => FLAVORS.has(m)));
    // Banana bread is nearer to a banana muffin than to a hot dog bun.
    const bread = head?.means.some((m) => m === "bread" || m === "loaf") ? sort(pool.filter((k) => flavored.some((t) => has(k, t)))) : [];
    if (bread.length > 0) rest.push(...bread);
    else if (head) rest.push(...sort(pool.filter((k) => (strongs.length > 0 ? isKind(k, head) : has(k, head)))));
    else {
      const count = (k: Known) => said.filter((t) => has(k, t)).length;
      const most = Math.max(...pool.map(count));
      rest.push(...sort(pool.filter((k) => count(k) === most && most > 0)));
    }
  }
  const flavorOnly = strongs.length === 0 && brands.length === 0 && said.every((t) => t.means.every((m) => FLAVORS.has(m)));
  return { proper: flavorOnly ? [] : proper, rest: flavorOnly ? [...proper, ...rest] : rest, plain: other.length === 0 && !banned };
}

function sheetFor(text: string, tokens: Token[], strongs: boolean): SheetId | undefined {
  const named = SHEET_NAMES.find(([, re]) => re.test(text))?.[0];
  const doc = DOC.test(text) || /\bpdf\b|\bprices?\b/.test(text);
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

/** "Bagels croissants muffins": how many foods are named with no row being all of them. */
const heads = (tokens: Token[]) => {
  const said = tokens.filter(strong);
  return LIST.some((k) => said.every((t) => has(k, t))) ? 1 : said.length;
};
const uniq = (list: Known[]) => [...new Set(list)].map((k) => k.bread);

export function find(typed: string): Found {
  const { measures, text, parts, bans, loose, again } = parse(typed);
  const nothing: Found = { typed, matches: [], all: false, several: false, closest: [], byName: false, need: true };
  if (isNeed(typed, bans)) return nothing;
  const pool = LIST.filter((k) => !ruledOut(k, bans));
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
  const joined = rows(pool, parts.flat(), sizes.length > 0 ? sizes : [], numbers);
  const everything = parts.length > 1 && !again && LIST.some((k) => tokens.filter((t) => t.means.length > 0 && !t.not).every((t) => has(k, t)));
  if (parts.length < 2 || everything) ({ proper, rest, plain: whole } = joined);
  else {
    const split = parts.map((p) => rows(pool, p, parts.length > 1 ? [] : sizes, []));
    rest = split.flatMap((s) => [...s.proper, ...s.rest]);
    whole = false;
  }
  if (alone.length > 0 && tokens.every((t) => TALK.has(t.word) || FILLER.has(t.word))) proper = pool.filter((k) => alone.every((m) => fits(k, m) || (m.type === "number" && k.digits.has(m.keys[0] ?? ""))));

  const strongs = [...proper, ...rest].length > 0 && tokens.some((t) => strong(t) || branded(t) || t.means.some((m) => FORMS.has(m)));
  const kin = [...proper, ...rest].length === 0 ? tokens.map((t) => KIN[single(t.word)]).filter((k) => k !== undefined) : [];
  if (kin.length > 0) rest = pool.filter((k) => kin.some((w) => k.kinds.has(w)));

  const extra = again || numbers.length > 0 || measures.some((m) => m.type === "date") || (loose.length > 0 && !everything);
  const other = strongs ? undefined : OTHER_SALES.exec(text)?.[0];
  const sheet = other ? undefined : sheetFor(text, tokens, strongs);
  const doc = DOC.test(text);
  if (sheet && doc) [proper, rest] = [[], []];
  const only = sheet !== undefined && doc && tokens.every((t) => FILLER.has(t.word) || /^(?:pricesheet|sheet|list)$/.test(single(t.word)) || SHEET_NAMES.some(([, re]) => re.test(t.word)));
  const found = proper.length + rest.length > 0;
  const flavorOut = bans.some((phrase) => !hasKind(phrase) && !phrase.every((t) => t.means.some((m) => BRAND_WORDS.has(m))));
  // With nothing left to list, a ruled-out flavor is a question for Sales. "No chocolate cookies" may mean either.
  if (!found && !sheet && bans.flat().some((t) => single(t.word) in IMPLIES || t.means.some((m) => FLAVORS.has(m)))) return nothing;

  const day = !strongs && !sheet && (HOLIDAY.test(text) || /^\s*(?:12\/(?:24|25|31)|1\/1)\s*$/.test(typed) || (measures.length > 0 && measures.every((m) => m.type === "date") && tokens.every((t) => TALK.has(t.word) || FILLER.has(t.word))));
  const help = HELP.find(([, re]) => re.test(text))?.[0] ?? (day ? "hours" : undefined) ?? (!found && catalogue ? "sheets" : undefined);
  const exact = whole && !extra;
  return {
    typed,
    matches: exact ? uniq(proper) : [],
    all: exact && (proper.length > 0 || only) && !/[$@]/.test(typed) && (only || tokens.every((t) => t.means.length > 0 || FILLER.has(t.word))),
    several: found && !everything && (again || parts.filter((p) => p.some((t) => t.means.length > 0 && !t.not)).length > 1 || heads(tokens) > 1),
    closest: uniq(exact ? rest : [...proper, ...rest]).filter((b) => !exact || !proper.some((k) => k.bread === b)),
    sheet,
    help: help === "hours" || (!strongs && !sheet) ? help : undefined,
    other: help ? undefined : other,
    byName: flavorOut && found,
    need: false,
  };
}
