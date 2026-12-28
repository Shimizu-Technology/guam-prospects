import { dietRequest, FOODS as KIT_FOODS, saysNo, signature, spellNo } from "../../kit/diet";
import { splitOrder, withoutHeading } from "../../kit/order";
import { partsToShow, unsureWords } from "../../kit/plain";
import { brandName, BREADS, SHEET_FOODS, SHEETS, type Bread, type SheetId } from "./data";
import { digits, limits, marked, MARKS, plain, printed, read, within, type Measure } from "./measure";
import { turnsAway } from "../../kit/guard";
import { afterNo, shorthand, type AfterNo, type Pick } from "./afterNo";
import { refusedRow as saidNo } from "./lastCheck";
import { BY_PLACE, changes, details, LATER, longWay, MANNERS, NOT_WHO, noneOrdered, NOT_A_LINE, orderly, plainOne, refusedCounts, rephrased, restOf, roundabout, sameWords, sameUnit, SIGN_OFF, SMALL, unpacked, WHO_ASKS, whoAndWhere, yesAndNo } from "./reword";
import { ABOUT_BREAD, ASKING, CUTS, DESCRIBE, FILLER, FLAVORS, FORMS, GOODS, ICED, IMPLIES, KIN, KINDS, BESIDE, LOOKS, MADE_INTO, MAYBE, ON_LECHEF, OTHER_AFTER, OTHER_BEFORE, OTHER_BREADS, OTHER_SALES, PAIRS, REAL, NO_SHEET, ON_FREEZE, ONLY_ON_LECHEF, SAME, SHEET_SAME, SOFT, TALK, TOPPINGS } from "./words";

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
  /** They asked for that sheet by name, rather than for a food. */
  named?: boolean;
  /** The published answer to show. */
  help?: Help;
  /** Eggs, meat or seafood, in their word. IDI's sign-up form lists those, and no sheet or row here covers them. */
  other?: string;
  /** A flavor was ruled out, and the rows left are only the ones whose names don't say it. */
  byName: boolean;
  /** Left out because the name doesn't say whether it has the flavor they ruled out. */
  maybe: Bread[];
  /** Items of an order that no row here is near, in their words. */
  missed: string[];
  /** Everything they named is in these rows, though the sentence says more than that. */
  clear?: boolean;
  /** They're ordering, not only looking or asking. */
  order?: boolean;
  /** With `clear`: the flavors or forms they left out, in their words. */
  without?: string[];
  /** What the rows are, when they named one kind: "muffins". */
  kind?: string;
  /** An order that also mentions pick-up: a line under the rows, not the whole table of hours above them. */
  pickup?: boolean;
  /** "Everything except muffins": the rest of the list, shown group by group. */
  grouped?: boolean;
  /** What a "no" was about when the list doesn't print it: "about icing", "what's sliced". */
  unsaid?: string;
  /** Wheat was left out of the loaves, so the caution stands under them. */
  wheat?: boolean;
  /** A bread they named with such a "no" that isn't on this list. */
  absent?: string;
  /** Breads they said no to that aren't on this list anyway: "rye". */
  notHere?: string[];
  /** They asked what there is, so the whole list is the answer. */
  browse?: boolean;
  /** They asked for two or more price sheets, or for prices of things that are on both bread sheets. */
  sheets?: SheetId[];
  /** A bread that isn't on this list or on either bread sheet. */
  unlisted?: boolean;
  /** What can still be shown when the sentence wasn't plain. It leaves out everything named beside the words that weren't. */
  offer?: Found;
  /** In an offer, the parts of the order it could read, in the buyer's words. */
  read?: string[];
  /** "Bagels, no muffins, buns and croissants": what may be wanted or refused, in their words. It isn't listed until they say which. */
  either?: string;
  /**
   * Nothing is offered. "diet": what's in the food, which IDI's list doesn't print. "order": a "no" or a limit this can't read.
   * "leave": they said only what to leave out.
   */
  need: false | "diet" | "order" | "leave";
  /**
   * It matched, but the sentence has words that aren't plain searching or ordering, so nothing is listed until they ask to see it.
   * "last" means the only such word is the one still being typed.
   */
  unsure?: "yes" | "last";
}

/** "tomatoes" as "tomato", "berries" as "berry", "loaves" as "loaf". */
export function single(w: string): string {
  if (w.length < 4 || w.endsWith("ss")) return w;
  if (/(?:cook|brown|smooth|hoag)ies$/.test(w)) return w.slice(0, -1);
  if (w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (w === "loaves") return "loaf";
  if (/(?:tomato|potato|mango|x|z|ch|sh)es$/.test(w)) return w.slice(0, -2);
  return w.endsWith("s") && !w.endsWith("us") ? w.slice(0, -1) : w;
}

const join = (text: string) => PAIRS.reduce((t, [re, to]) => t.replace(re, to), text);
const ODD = new RegExp(`[^a-z0-9;${MARKS}]+`, "g");
/** A comma, a slash or a new line before the next item. */
const NEXT = new RegExp(`([a-z${MARKS}])[^\\S\\n]*[)\\]"]?[^\\S\\n]*[,/;\\n]\\s*["([]?(?=[a-z${MARKS}])`, "g");
const wordsOf = (text: string) =>
  join(
    plain(text)
      .replace(/['’‘`]/g, "")
      .replace(/\bw\s?\/\s?o(?:ut)?\b/g, "without")
      .replace(/(^|\s)-(?=[a-z]{3}|le )/g, "$1without ")
      .replace(/\bn0(?= )/g, "no")
      // "C&H" is somebody's brand, not two things.
      .replace(/\b[a-z]&[a-z]\b/g, "otherbrand")
      .replace(/&|(?<=[a-z\])"]\s?)\+(?=\s?\S)/g, " and ")
      .replace(/(?<=\S)\s*[|•·→>]\s*(?=\S)/g, ", ")
      .replace(NEXT, "$1 ; ")
      .replace(/; +(?=(?:and|n?or)\b)/g, "")
      .replace(ODD, " ")
      .trim(),
  )
    .split(" ")
    .filter(Boolean);
const NAMES = BREADS.map((b) => b.name);

/** A count, and nothing measured in ounces, pounds or inches. */
const COUNTED = /^(\d+)(?:(?:ct|cut|pkg|pack|tray|box|bag)(?:\/[a-z]+)?|\/(?:[a-z]+|\d+(?:oz|lb)))$/;
const countsOf = (keys: Iterable<string>) => new Set([...keys].flatMap((key) => COUNTED.exec(key)?.[1] ?? []).map(Number));

interface Known {
  bread: Bread;
  kinds: Set<string>;
  /** Its name, brand and group, as printed. */
  says: Set<string>;
  sizes: Set<string>;
  packs: Set<string>;
  /** Every count on it, whatever it's a count of: 12 for "12 / case" and for "12 ea", 6 and 10 for "6 count" by "10 trays / case". */
  counts: Set<number>;
  /** The same without how many boxes or trays are in a case: "6 boxes / case" isn't a 6 count. */
  each: Set<number>;
  digits: Set<string>;
  name: string;
}
/** The heading each row stands under on IDI's own sheets, where the name here doesn't say it: "Filled Croissants", "Danish, Apple Filling" and "Svenhard's Swedish Danishes". */
const HEADINGS: [RegExp, string][] = [
  [/^(?:almond filled|chocolate bar|blueberry cream cheese|rectangle chocolate fudge) croissant$/i, "filled"],
  [/^apple danish$/i, "filled"],
  [/swedish horns|^raisin snails$|^breakfast claw$/i, "swedish danish"],
];
const under = (b: Bread) => HEADINGS.filter(([re]) => re.test(b.name)).flatMap(([, words]) => words.split(" "));
const LIST: Known[] = BREADS.map((bread) => {
  const name = plain(bread.name).replace(/['’]/g, "");
  const group = wordsOf(bread.group).map(single).filter((w) => w !== "and" && w !== "bun");
  const kinds = new Set([...KINDS.filter(([re]) => re.test(name)).flatMap(([, k]) => k.split(" ")), ...(bread.group === "Snack packs" ? ["snack", "pack"] : []), ...under(bread).filter((w) => w === "danish")]);
  return { bread, kinds, says: new Set([...wordsOf(bread.name), ...wordsOf(bread.brand)].map(single).concat(group, under(bread))), sizes: printed(bread.size, bread.pack), packs: printed(bread.pack), counts: countsOf(printed(bread.size, bread.pack)), each: countsOf([...printed(bread.size, bread.pack)].filter((key) => !/^\d+(?:tray|box)/.test(key))), digits: digits(bread.size, bread.pack), name: wordsOf(bread.name).map(single).join(" ") };
});
const KIND_WORDS = new Set(LIST.flatMap((k) => [...k.kinds]));
const BRAND_WORDS = new Set(BREADS.flatMap((b) => wordsOf(b.brand).map(single)));
/** "le chef" as "Le Chef", for the heading that says what was left out. */
const BRAND_SAID = new Map(BREADS.flatMap((b) => wordsOf(b.brand).map((w) => [single(w), brandName(b)] as const)));
const VOCAB = new Set([...KIND_WORDS, ...LIST.flatMap((k) => [...k.says])].filter((w) => w !== "and"));
/** The foods printed on a sheet, and the sheet. "Sour cream" is kept as "sourcream". */
const FOODS = new Map(Object.entries(SHEET_FOODS).flatMap(([sheet, words]) => words.split(" ").map((w) => [w.replace("-", ""), sheet as SheetId] as const)));
for (const [w, as] of Object.entries(SHEET_SAME)) FOODS.set(w, FOODS.get(as) as SheetId);
/** Any food at all, on a sheet or not. */
const aFood = (w: string) => FOODS.has(w) || NO_SHEET.has(w) || KIT_FOODS.has(w);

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
/** "Sinamon" and "kookies" start with another letter for the same sound. */
const letters = (w: string) => [...w].sort().join("");
const alike = (v: string, w: string) => v[0] === w[0] || (v[0] === "c" && (w[0] === "s" || w[0] === "k") && w.length >= 6);
const known = (w: string) => TALK.has(w) || FILLER.has(w) || ASKING.has(w) || REAL.has(w) || REAL.has(single(w)) || aFood(single(w)) || OTHER_BREADS.has(single(w)) || OTHER_AFTER.has(w) || OTHER_BEFORE.has(w) || DESCRIBE.has(w);
function nearest(w: string, words: Iterable<string>): string | undefined {
  if (w.length < 5) return undefined;
  let best: string | undefined;
  let least = w.length >= 7 ? 3 : 2;
  for (const v of words) {
    if (!alike(v, w) || v.length < 4 || Math.abs(v.length - w.length) > 2) continue;
    // "Begal": the right letters with two of them in each other's place is one slip.
    const n = Math.min(slips(w, v), v[0] === w[0] && letters(v) === letters(w) ? 1 : 9);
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
/** The same words come up on every keystroke, so each is worked out once. */
function once<T>(read: (word: string, last: boolean) => T): (word: string, last: boolean) => T {
  const seen = new Map<string, T>();
  return (word, last) => {
    const key = `${last ? "+" : "-"}${word}`;
    if (!seen.has(key)) {
      if (seen.size > 2000) seen.clear();
      seen.set(key, read(word, last));
    }
    return seen.get(key) as T;
  };
}
const mean = once(meaning);
function meaning(word: string, last: boolean): Omit<Token, "word"> {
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

/** Flavors with a food an allergy is about in their name, and the kind they're printed on. Beside that kind, leaving one out is a choice between names. */
const PRINTED: [string[], string][] = [[["banana", "nut"], "(?:muffin|batter)"], [["peanut", "butter"], "cookie"], [["butter", "croissant"], "croissant"]];
const ALLERGY = /\ballerg|\bintoleran|\bsensitiv|\breaction|\banaphyl|\bcoeliac|\bceliac|\bdiet|\bfree\b|\b(?:cant|can['’]t|cannot) (?:have|eat)|\bsafe\b/i;
const IN_IT = /\b(?:without|w\/ ?o|with (?:no|zero)|zero|contain\w*|made (?:with|from)|avoid\w*)\b[^,;.]*\bbutter|\bbutter (?:in|on|inside)\b/i;
const printedFlavor = (typed: string, ban: Ban) => {
  const means = ban.tokens.flatMap((t) => t.means);
  // "No nuts, banana nut muffin" is about nuts.
  // "Croissants other than butter" leaves out the one named Butter. "Without butter" is about what's in them.
  if (means.join() === "butter" && ban.tokens.length === 1 && /\bcroissant/i.test(typed) && !ALLERGY.test(typed) && !IN_IT.test(typed)) return true;
  return !ALLERGY.test(typed) && PRINTED.some(([words, kind]) => means[0] === words[0] && words.every((w) => means.includes(w)) && new RegExp(`\\b${kind}`, "i").test(typed));
};

/** A need the list can't answer. "Croissants without chocolate" isn't one: that's a choice between names, and it's in `bans`. */
function isNeed(typed: string, bans: Ban[], asked: Set<string>): boolean {
  if (INSIDE.test(plain(typed).replace(/[^a-z0-9]+/g, " "))) return true;
  // "Hamburger buns, no wheat bread": a product named in full beside others they want is a choice. "No wheat" stays a question.
  const others = asked.size > 0 && !ALLERGY.test(typed);
  const product = (b: Ban) => others && b.tokens.some((t) => t.means.some(isKindWord)) && b.tokens.every((t) => t.means.length > 0) && b.tokens.length > 1 && LIST.some((k) => b.tokens.every((t) => has(k, t)));
  const products = bans.filter(product);
  const inProduct = (w: string) => products.some((b) => b.tokens.some((t) => t.means.includes(w) || single(t.word) === w)) && !bans.some((b) => !products.includes(b) && b.tokens.some((t) => t.means.includes(w)));
  const ruled = new Set(bans.flatMap((b) => b.tokens).flatMap((t) => [...t.means, single(t.word)]));
  // "Sliced bread, not wheat" is a choice between loaves, and one is printed as wheat. "Without wheat" stays a question.
  const loaf = ["bread", "loaf"].some((w) => asked.has(w)) && !ALLERGY.test(typed) && !/\b(?:without|w\/ ?o|avoid\w*|zero)\b[^,;.]*\bwh?ea?e?t/i.test(typed);
  if (bans.some((b) => !printedFlavor(typed, b) && !products.includes(b) && b.tokens.some((t) => [...t.means, single(t.word)].some((w) => NEVER_BY_NAME.has(w))))) return true;
  // "We don't have any blueberry bagels left" is a shortage, and so is "we have no blueberry bagels at home".
  const said = ruled.size === 0 && /\bdont have any (?:more )?(?:[a-z]+ ){1,4}left\b|\b(?:have|got) no (?:[a-z]+ ){2,4}(?:at (?:home|the (?:shop|store|house|restaurant|office))|in the (?:house|kitchen|freezer|fridge|pantry))\b/.test(plain(typed).replace(/['’]/g, "")) ? wordsOf(typed).join(" ") : typed;
  const diet = dietRequest(said, { names: BREADS.flatMap((b) => [b.name, b.brand]), isFood: (w) => LEAVE_OUT.has(w) });
  // "Chocolate-free" reads as a promise about what's inside, so it's never answered from the names.
  return diet !== null && !(!/\bfree\b/i.test(typed) && diet.kind === "avoid" && diet.foods.every((f) => f.split(" ").every((w) => (ruled.has(w) || (ruled.size > 0 && asked.has(w) && !ALLERGY.test(typed))) && (FLAVORS.has(w) || w in IMPLIES || inProduct(w) || (w === "wheat" && (loaf || (ruled.has("honey") && !ALLERGY.test(typed))))))));
}

/** An order that's late, short, wrong or damaged, or a person to talk to: the two desks and their numbers. */
const BAD = "(?:late|later|delayed|missing|miss|wrong|incorrect|damaged|broken|crushed|smashed|squashed|torn|melted|thawed|expired|spoiled|moldy|mouldy|rotten|short(?:ed)?|incomplete|messed up|mixed up|never (?:came|arrived|showed(?: up)?|got here)|lost|not (?:here|delivered|received|complete|right|correct)|still (?:waiting|not here))";
const DROP = "(?:orders?|deliver(?:y|ies|ed)|shipments?|items?|products?|goods|boxes|box|cases?|pallets?|trucks?|drivers?|package)";
const TROUBLE = new RegExp(
  [
    `\\b${BAD}\\b(?: \\w+){0,4}? ${DROP}\\b(?! (?:by|before)\\b)`,
    `\\b${DROP}\\b(?: \\w+){0,4}? ${BAD}\\b`,
    "\\b(?:didnt|did not|hasnt|has not|havent|have not|never) (?:(?:yet|even|been) )*(?:come|came|arrived?|shown?(?: up)?|showed(?: up)?|received?|gotten|got|delivered)\\b(?!.*\\b(?:need|send|want)\\b)",
    "\\b(?:wheres?|where is|whats? happened to|status of|track(?:ing)?|check on) (?:my|our|the|todays?|yesterdays?) (?:\\w+ )?(?:orders?|deliver(?:y|ies)|shipments?|truck|driver|stuff)\\b",
    "\\b(?:who|whom)\\b(?: \\w+){0,5}? (?:talk|speak|call|contact|email|ask|text|reach|complain|report)\\b",
    "\\b(?:complaints?|complain|refunds?|return policy|store credit|customer service|shorted (?:me|us)|sent (?:me |us )?(?:the )?wrong)\\b",
  ].join("|"),
);
const PERSON = /\b(?:someone|somebody|anyone|person|rep)\b(?: \w+){0,5}? (?:talk|speak|call|contact|email|text|reach)\b|\b(?:talk|speak) (?:to|with) (?:a |an |the )?(?:someone|somebody|anyone|person|human|manager|rep\w*|sales\w*|people|you|u)\b/;
/** "My order was late last week. Need 5 cs plain bagels": the rest is an order. */
const trouble = (typed: string) => {
  const text = plain(typed).replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  if (PERSON.test(text) && names_(typed).length === 0) return true;
  return TROUBLE.test(text) && !(/\b(?:need|send|want|get|order(?= \d)|add|bring)\b/.test(text.replace(/\b(?:need|want|get) to\b/g, "")) && names_(typed).length > 0);
};

const HELP: [Help, RegExp][] = [
  ["join", /\b(?:(?:open|opening|new|start|create|set ?up|setup|apply for|get|make) (?:an? |up |my |our )*(?:new |wholesale |business |customer )*accounts?|(?:become|becoming|be) (?:an? )?(?:new )?(?:customer|client)|new (?:customer|client)s?|sign(?:ing)? ?up|register|registration)\b/],
  ["accounts", /\b(?:accounts?|accounting|invoices?|bills?|billing|statements?|payments?|pay|paying|credit)\b/],
  // "Delivery schedule to Saipan" is about the islands.
  ["islands", /\b(?:guam|saipan|rota|tinian|majuro)\b.*\b(?:deliver\w*|ship\w*|freight|schedules?|boats?)\b|\b(?:deliver\w*|ship\w*|freight|schedules?|boats?)\b.*\b(?:guam|saipan|rota|tinian|majuro)\b/],
  ["hours", /\b(?:hours?|open(?:s|ing)?(?! (?:an?|our|my|up|soon|new)\b)|closed?|closes|closing|holidays?|schedule|pickup|will ?call|what time)\b/],
  ["contact", /\b(?:phone|telephone|email|e mail|fax)\b/],
  ["address", /\b(?:address|locations?|located|directions?|map|where(?: \w+){0,2} are you|wheres? (?:is |are )?(?:your|the) (?:warehouse|office|store|shop|building|place)|parking)\b/],
  ["islands", /\b(?:deliver|delivers|delivery|deliveries|delivering|ship|ships|shipping|shipment|freight|islands?|guam|saipan|rota|tinian|majuro)\b/],
  ["contact", /\b(?:contact|numbers?|call|talk to)\b|^(?:(?:hi|hello|hey|the|your) )*sales(?: (?:team|desk|dept|department|office|rep))?$/],
];

/** The list of prices itself, not a sheet of dough. */
const DOC = /\bpricesheet\b|\bpdf\b|(?<!\b(?:pastry|dough|croissant|puff) )\bsheets?\b|\blists?\b/;
/** The days IDI posts, by name. A row wins over these: "Christmas cookies". */
const WEEKDAY = /^(?:(?:mon|tues|wednes|thurs|fri|satur|sun)days?|weekends?|weekdays?)$/;
const HOLIDAY = /\b(?:new ?years?|nye|christmas|xmas|half day|thanksgiving|liberation day|independence day|labor day|memorial day|veterans day|good friday|easter|super ?bowl|(?:santa marian? )?kamalen)\b/;

const SHEET_NAMES: [SheetId, RegExp][] = [
  ["air", /\bairflown\b/],
  ["produce", /\bproduce\b/],
  ["cheese", /\bcheeses?\b/],
  ["freeze", /\b(?:freeze|frozen|freezer)\b/],
  ["specialty", /\bspecialt(?:y|ies)\b/],
  ["lechef", /\blechef\b/],
  ["snack", /\bsnacks?\b/],
  ["lechef", /\b(?:bakery|pastry|pastries)\b/],
  ["snack", /\bbreads?\b/],
];
/** Each sheet's own name, word by word, with the words that can stand beside it. */
const OWN_NAMES: [SheetId, string[], string[]][] = [
  ["air", ["airflown"], ["produce", "fruit", "veggie", "vegetable"]],
  ["lechef", ["lechef"], ["bakery", "pastry"]],
  ["snack", ["snack"], ["bread", "and"]],
  ["produce", ["produce"], []],
  ["cheese", ["cheese"], []],
  ["freeze", ["freeze", "frozen", "freezer"], ["food"]],
  ["specialty", ["specialty", "speciality"], ["food"]],
  ["lechef", ["bakery"], []],
  ["snack", ["bread"], []],
];
const DOC_WORDS = ["pricesheet", "pricelist", "sheet", "list", "price", "pricing", "special", "pdf"];
/** Words that add nothing to the name of a sheet: "the latest", "this week's", "a copy of". */
const AROUND = /^(?:for|of|in|new|newest|latest|current|updated|recent|this|next|weeks?|months?|todays?|copy|link|and|full|whole|page|file|price|email|download|view|open|idis?|asap)$/;
/** "Cheese sheet", "price list for produce", "specialty specials", with a letter wrong in either: that sheet, whatever else on the list has the word in its name. */
function ownSheet(text: string): SheetId | undefined {
  if (/\bairflown and produce\b|\bproduce and airflown\b/.test(text)) return undefined;
  // "Cheese sheet for Rota", "the produce list by Friday".
  const cut = /^(.+?) (?:for|to|by|on|at|before|from|until|because|so) /.exec(text)?.[1];
  const short_ = cut && cut !== text ? ownSheet(cut) : undefined;
  if (short_ && !names_(text.slice((cut ?? "").length)).length) return short_;
  const words = text.split(" ").filter((w) => w && w !== ";" && !((FILLER.has(w) || TALK.has(w) || ASKING.has(w) || AROUND.test(w)) && !/^pric/.test(w)));
  const is = (w: string, name: string) => w === name || single(w) === name || (w.length >= 4 && w[0] === name[0] && !known(w) && !VOCAB.has(single(w)) && slips(single(w), name) === 1);
  // "Produce sheet and air-flown produce sheet" is two.
  if (words.includes("airflown") && words.filter((w) => w === "produce").length > 1) return undefined;
  const doc = words.filter((w) => DOC_WORDS.some((d) => is(w, d)));
  const rest = words.filter((w) => !doc.includes(w));
  if (doc.length === 0 || rest.length === 0) return undefined;
  return OWN_NAMES.find(([, names, more]) => rest.some((w) => names.some((n) => is(w, n))) && rest.every((w) => [...names, ...more].some((n) => is(w, n))))?.[0];
}
/** The brands printed on the "Bread & Snack Price List". The rest of this page's list is Le Chef's. */
const ON_SNACK = /^(?:Wonder|Nature’s Own|Tastykake|Svenhard’s)$/;

const NEGATION = /^(?:no|not|without|except|minus|allbut)$/;
const isKindWord = (m: string) => KIND_WORDS.has(m) && !FORMS.has(m);
const SPLIT = /^(?:and|or|nor|plus|also|;)$/;
/** "No exceptions" is about the order, not about a food. */
const TERMS = /\bno (?:exceptions?|preference)\b/g;

/** Writing the word reader drops: "croissants 👎", "danish なし". */
const OTHER_SIGNS = /\p{Extended_Pictographic}|(?!\p{Script=Latin})\p{L}/u;
/** Ordinary asking, once the item is taken out. Anything else in another script may mean the opposite. */
const ASKS_JA = /お願いします|おねがいします|ください|下さい|ありますか|いくらですか|いくら|注文|ケース|価格|値段|在庫|[をがはのとも個箱]/gu;

/** Stands for a size or pack in the check on whether a sentence is plain: "8 trays / case is the exception" names something here. */
const PACK_WORD = "sizedpack";

/** One thing they ruled out: words of it, sizes of it, or both ("no 4 oz bagels"). */
interface Ban {
  tokens: Token[];
  sizes: Measure[];
  /** A price sheet they ruled out by name. */
  sheet?: SheetId;
}

/** After a "no", the closest word on the list is the one they mean: "no rasins", "without sesme". */
const meanBanned = once(nearestBanned);
function nearestBanned(word: string): Omit<Token, "word"> {
  if (word.length < 4 || known(word)) return { means: [] };
  const w = single(word);
  let best: string | undefined;
  let least = w.length >= 6 ? 3 : 2;
  for (const v of [...VOCAB, ...Object.keys(IMPLIES)]) {
    if (v[0] !== w[0] || v.length < 4) continue;
    const n = slips(w, v);
    if (n < least) [best, least] = [v, n];
  }
  return { means: best ? [best] : [] };
}

/** "Need scones", "send muffins", "how much are bagels": a new thing starts here. "Please" and "for the party" start nothing. */
const STARTS = /^(?:need|want|send|give|get|order|add|bring|include|make|keep|do|have|got|i|we|how|what|which|when|where|is|are|can|could|will|would|show|yes|but|so|then|ship|deliver)$/;
/** "Scones only", "bagels instead": the same, wherever it stands. */
const AGAIN = /^(?:only|just|instead|yes|fine|enough|ok|okay|rather)$/;

/** "Blueberry bagels x" is a no to blueberry bagels; "bagels blueberry x" is a no to blueberry. */
function crossedOut(said: string): string {
  const words = join(said.toLowerCase()).split(/\s+/);
  const means = (i: number): Token => ({ word: words[i] ?? "", ...mean((words[i] ?? "").toLowerCase(), false) });
  let at = words.length - 1;
  const out = [means(at)];
  if (out[0]?.means.some((m) => KIND_WORDS.has(m)))
    while (at > 0 && means(at - 1).means.length > 0 && LIST.some((k) => [means(at - 1), ...out].every((t) => has(k, t)))) out.unshift(means((at -= 1)));
  return [...words.slice(0, at), "without", ...words.slice(at)].join(" ");
}

const NOT_OK = "(?:not ok(?:ay)?|no|nope|none|nah|zero|0|x|✗|✘|✖|❌)";
/** "Blueberry 0", "blueberry x", "blueberry bagels: no", "blueberry bagels? no": the mark or the "no" is about what stands before it. */
const CROSSED = new RegExp(`((?:[a-z][a-z'’-]*[ \\t]+)*?[a-z'’-]{3,})(?:\\s*[:=?–—-]+\\s*${NOT_OK}|[ \\t]+(?:no|x|0|✗|✘|✖|❌))(?:,?\\s+(?:${MANNERS}))?(?=\\s*(?:[,;.)\\n/|]|$))(\\s*[,;.\\n/|]\\s*(?=\\S))?`, "giu");
const TICKED = new RegExp(`((?:[a-z][a-z'’-]*[ \\t]+)*?[a-z'’-]{3,})(?:\\s*[:=?–—-]+\\s*|[ \\t]+)(?:yes|yep|yeah|ok|okay|✓|✔|✅)(?:,?\\s+(?:${MANNERS}))?(?=\\s*(?:[,;.)\\n/|]|$))`, "giu");
const NO_ = "(?:no|not|without|except|minus|nothing|none|skip|avoid|excluding|w\\/o)";
/** A few words that name a thing, with no "no" and no verb among them. */
const WORDS = "(?:(?!(?:no|not|without|except|but|and|or|need|send|want|give|get|is|are|we|i|you)\\b)[a-z][a-z'’-]*[ \\t]+){0,4}?(?!(?:no|not|but|and|or|is|are|we|i|you|it|they|that|them|this)\\b)[a-z][a-z'’-]*";
/** What follows once they've said what they don't need: it's wanted, whatever joins it. */
const GO_ON = "(?:\\s*[,;.\\n]\\s*(?=[a-z\\d])(?!(?:and|or|but|no|not|nor|without)\\b))?";
const on = (all: string) => (/[,;.\n]\s*$/.test(all) ? "; need " : "");
/** They've run out and want more: "no more bagels in the cooler, send 2 cases", and at the very start "no more bagels, need 2 cases". Without an amount for it, "no more bagels" is a no. */
const SEND_MORE = "\\s*[,.;!]?\\s*(?:(?:so|and|we|i|please|pls|can|could|u|you)\\s+)*(?:need|send|get|want|order|bring) (?:me |us )?((?:another |about |like )?(?:\\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|a few|some more|a couple(?: of)?) (?:more )?(?:cases?|cs|boxes|box|bags?|packs?|pkgs?|pcs|pieces|trays?|dozen)\\b(?: more)?)(?=\\s*(?:$|[,.;!\\n]|(?:more|for|by|before|to|today|tomorrow|tonight|this|on|asap|please|pls|thanks?|thank)\\b))";
const AT_OURS = "(?:in|at|on|behind) (?:the|our|my) (?:(?:walk[- ]?in|back|front) )?(?:cooler|fridge|bar|walk[- ]?in|freezer|stockroom|storeroom|back|pantry|kitchen|store|shop|shelf|shelves|counter|case|chiller|reefer|house|restaurant|rack)";
const RUN_OUT = [new RegExp(`\\bno more (${WORDS}) ${AT_OURS}${SEND_MORE}`, "gi"), new RegExp(`(?<=^\\s*(?:(?:hi|hey|hello|hafa adai|we have|we['’]?ve got|we got|there['’]?s|there is|we|have|got|so|ok)[\\s,.!]*)*)no more (${WORDS})${SEND_MORE}`, "gi")];

/** "We're good on bagels, need X", "got enough buns, send Y", "Z not needed", "all the donuts but not W", "only V, no other flavors". */
const shapes = (text: string) =>
  RUN_OUT.reduce((t, re) => t.replace(re, (all, x: string, n: string) => (/\b(?:on|in|at|from|for|left)\b/i.test(x) ? all : `need ${n} ${x}`)), text)
    // "Do not substitute muffins with scones": the muffins are wanted. "Don't sub margarine for butter": the butter is.
    .replace(/\b(?:please )?(?:do not|don['’]?t|never|no) (?:substitut(?:e|ing)|sub(?:bing)?|swap(?:ping)?|switch(?:ing)?|replac(?:e|ing))(?: out)? (?:the |my |our |any )?([a-z][a-z' -]*?) (with|for|to) (?:the |any )?([a-z][a-z' -]*?)(?=\s*(?:$|[,;.!\n]|\b(?:please|pls|thanks?)\b))/gi, (_, a: string, by: string, b: string) => (/for/i.test(by) ? `${b}, no ${a}` : `${a}, no ${b}`))
    .replace(/\b(?:no|without|not any) (?:substitut(?:ions?|es?|ing)|subs?|alternatives?|replacements?)(?: (?:or|and) (?:substitut(?:ions?|es?)|subs?|alternatives?|replacements?))?,? (?:such as|like|including|e\.?g\.?|for example|with) (?=[a-z])/gi, "no ")
    // "Bagels no. 73" is a number on some list, and not a no.
    .replace(/(?<=[a-z]\s+)no\. ?\d{1,5}(?=\s*(?:$|[,;)\n]))/gi, "")
    .replace(/\bno\. ?(?=\d[\d.]* ?-?(?:oz|lbs?|ct|ea)\b)/gi, "no ")
    .replace(/\babt(?= ?\d)/gi, "about")
    // "Not 4 oz but 3.5 oz."
    .replace(/\bnot (?:the )?\d[\d.]* ?-?(oz|lb|ct|in|inch|ea) but (?:rather |just |only )?(?:the )?(?=\d[\d.]* ?-?\1\b)/gi, "")
    .replace(/\bno (?:prices?|pricing) (?:on|for|listed (?:on|for)|showing (?:on|for)) /gi, "price of ")
    // "Blueberry is a no", "the oreo cheesecake is a pass for us".
    .replace(new RegExp(`(^|[,;.\\n(]\\s*|\\b(?:and|but) )(?:the |any )?(${WORDS})[ \\t]+(?:is|are) (?:a |an )?(?:hard |definite |big )?(?:no[- ]go|no|pass|nope|off the (?:table|list))(?: (?:for|from) (?:us|me))?(?:[ \\t,]+(?:${MANNERS})\\b)*(?=\\s*(?:[,;.)\\n]|$))${GO_ON}`, "gi"), (all, before: string, x: string) => `${/^(?:and|but) $/i.test(before) ? ", " : before}no ${x}${on(all)}`)
    .replace(/\b(?:we |i )?(?:don['’]?t|do not) (?:currently |really )?have (?:an? |any )?(?:suppliers?|vendors?|distributors?)\b(?: (?:yet|right now|at the moment|here|anymore))?/gi, " ")
    .replace(new RegExp(`(?<=^\\s*|[,;.\\n]\\s*|\\b(?:hi|hello|but|and|so)\\s+)(?:(?:we|i|they)(?:['’]?(?:re|m)| are| am)? )?(?:(?:already|still|all|pretty|now|fully|well) )*(?:good|set|fine|covered|stocked(?: up)?) (?:on|with) (?:the |our |all the )?(?!(?:pric|deliver|that|time|ship))(${WORDS})(?=\\s*(?:[,;.\\n–—-]|\\b(?:but|and|so|need|send)\\b))${GO_ON}`, "gi"), (all, x: string) => `no ${x}${on(all)}`)
    .replace(new RegExp(`(?<!\\b(?:you|yall|u|do|does|did|they|is there|if|don['’]?t|not|never|didn['’]?t|haven['’]?t)(?: guys| still| currently| really| quite)? )\\b(?:(?:we|i)(?:['’]?ve)? )?(?:(?:already|still) )*(?:have|got|have got) (?:(?:more than )?enough|plenty(?: of)?|(?:lots|loads|tons) of|too many|too much)(?: of)?(?: the| our)? (?!(?:room|space|time|people|money|staff|help)\\b)(?![^,.;\\n]*\\?)(${WORDS})${GO_ON}`, "gi"), (all, x: string) => `no ${x}${on(all)}`)
    .replace(new RegExp(`(^|[,;.\\n(]\\s*|\\b(?:and|but) )(?:the |any |more )?(${WORDS}|\\d[\\d./ ]*[a-z]*(?: [a-z]+)?)[ \\t]+(?:(?:(?:is|are)(?:n['’]?t| not)|not|no longer) (?:needed|required|wanted|necessary)|excluded|omitted|(?:crossed|struck) (?:off|out)|left off)\\b(?: (?:this time|today|now|anymore|thanks?|please))?${GO_ON}`, "gi"), (all, before: string, x: string) => `${/^(?:and|but) $/i.test(before) ? ", " : before}no ${x}${on(all)}`)
    .replace(/\b(?:please )?(?:don['’]?t bother (?:with|sending|about)|never ?mind(?= (?:the|about|any))(?: about)?|never again|(?:nope|no) to(?= (?:the|any|all)\b)|spare (?:us|me)|(?:we |i )?(?:can|could|will) (?:live|do) without) (?:the |any |all |those )?(?=[a-z]{3})/gi, "no ")
    // "Everything you got in bagels" is all of them, and not the everything bagel.
    .replace(/\b(?:everything|all|anything) (?:that )?(?:you|u|yall|you guys|you all)(?:['’]ve)? (?:got|have|carry|sell|stock)(?: (?:in|for|of))(?: the| your)? (?=[a-z]{3})/gi, "all ")
    // "All the donuts but not powdered."
    .replace(/\b(all|any|every)(?: of)? (?:the |your |our |my )?((?:[a-z]+ ){1,3}?)but (?:not|no|without) (?:the |any )?/gi, "$1 $2without ")
    // It's what naming only one flavor already says. After the food, the flavor still has to be held to.
    .replace(/[,;.]?\s*\b(?:and |but )?(?:no|not any|nothing|none of the) others?(?: (?:flavou?rs?|kinds?|types?|ones?|varieties|variety|bagels?|muffins?|donuts?|croissants?|cookies?|scones?|buns?|brands?))?\b(?! than)/gi, (_, at: number, whole: string) => (/\b(?:only|just|strictly)\b/i.test(whole) || !/[,;]/.test(whole.slice(0, at)) ? " " : " only"))
    // "Hamburger buns yes hot dog buns no."
    .replace(new RegExp(`^\\s*(?!(?:yes|yep|no|nope|ok)\\b)(?:(?:[a-z][a-z'’-]*\\s+)+?(?:yes|yep|yeah|ok|no|nope|nah)\\b[\\s,;.]*){2,}(?:(?:${MANNERS}|hi|hello|hey)\\b[\\s,!.]*)*$`, "i"), (all) => all.replace(/\b(yes|yep|yeah|ok|no|nope|nah)\b[\s,;.]*(?=[a-z])/gi, "$1, "))
    // Raw batter is batter, and what isn't baked yet is dough or batter.
    .replace(new RegExp(`\\b${NO_}(?: (?:the|any|more|with|that['’]?s|that is|is))* (?:raw|unbaked|uncooked|un-baked)(?: (?:stuff|ones?|items?|things?|products?|goods|please|pls|dough|batter)s?)?(?=\\s*(?:[,;.)\\n]|$|(?:please|pls|thanks)\\b))`, "gi"), "no batter or dough")
    .replace(new RegExp(`\\b(${NO_}(?: (?:the|any|more|with))?) ((?:raw|frozen|unbaked|uncooked|un-baked|unproofed)(?:[ -](?:or |and )?(?:raw|frozen|unbaked|uncooked))*) (?=(?:[a-z]+ ){0,3}?(?:batter|dough)s?\\b)`, "gi"), "$1 ")
    .replace(new RegExp(`\\b${NO_}(?: (?:the|any|more))? (?:raw|unbaked|uncooked|un-baked) (croissant|muffin)s?\\b`, "gi"), (_, x: string) => (/^c/i.test(x) ? "no croissant dough" : "no muffin batter"));

/** "No packs of 72", "no 72s", "nothing in 72 ea": the size they don't want, written the way it's printed. */
const counts = (text: string) =>
  text
    .replace(new RegExp(`\\b${NO_}(?: (?:the|any))?(?: (?:packed|sold|come|coming|ones?))?(?: (?:in|by|with)(?: (?:the|a))?)? (?=(?:\\d|packs? of|cases? of|box(?:es)? of|bags? of)[^,;]*)`, "gi"), "no ")
    .replace(/\b(no) (?:packs?|cases?|box(?:es)?|bags?|trays?|packages?) (?:of|with) (\d+)(?! ?(?:oz|ounces?|lbs?|pounds?|ct|count|ea|pcs?)\b)/gi, "$1 $2 ct")
    .replace(/\b(no) (\d+)['’]?s\b/gi, "$1 $2 ct");

const FLAVOR_WORDS = new Set(LIST.flatMap((k) => [...k.says]).filter((w) => !KIND_WORDS.has(w) && !BRAND_WORDS.has(w) && !/^\d/.test(w)));
const isFlavor = (t: Token) => t.means.length > 0 && !t.means.some((m) => KIND_WORDS.has(m) || BRAND_WORDS.has(m));
const token = (word: string): Token => ({ word, ...mean(word.toLowerCase(), false) });

/** "Non-blueberry muffins" is "muffins, not blueberry". "Non-dairy" isn't a flavor, and stays a question about what's inside. */
const NON = /\bnon(?:[- ]|(?=[a-z]{4}))((?:[a-z]+ ){1,5}[a-z]+)\b/gi;
const nonFlavor = (all: string, said: string) => {
  const words = said.split(" ");
  const means = words.map((w) => mean(w.toLowerCase(), false).means);
  const kind = means.findIndex((m) => m.some((w) => KIND_WORDS.has(w)));
  if (kind < 1 || !means.slice(0, kind).every((m) => m.some((w) => FLAVOR_WORDS.has(w) || FLAVORS.has(w)))) return all;
  const after = means.findIndex((m, i) => i > kind && !m.some((w) => KIND_WORDS.has(w)));
  const end = after < 0 ? words.length : after;
  return [...words.slice(kind, end), "without", ...words.slice(0, kind), ...(end < words.length ? [";", ...words.slice(end)] : [])].join(" ");
};

const IS = "(?:is|are|r|was|were)(?: all| both)?";
/** A "no" that comes after the things it's about. */
const SAID_AFTER = new RegExp(`^(.+?),?\\s+(?:(?:${IS}) (?:(?:all |both )?off the (?:list|table|menu|order)|(?:a |an )?(?:hard |definite |big )?(?:no[- ]?gos?|no|nos|pass|nope)|out(?: of the question)?|not (?:needed|wanted|required|for us)|excluded|cancel(?:l?ed)|the (?:ones?|kinds?|flavors?|things?) (?:that )?(?:i|we) (?:don['’]?t|do not) (?:want|need|like))|(?:${IS}(?:n['’]?t| not)) (?:what|the \\w+|something|anything) (?:that )?(?:i|we) (?:want|need|like|ordered|asked for)|,?(?:i|we) (?:don['’]?t|do not|didn['’]?t) (?:want|need|like|order)(?: (?:it|them|those|any(?:more)?))?|(?:didn['’]?t|did not|don['’]?t|do not|never|won['’]?t) sell(?: (?:here|well|for us|at all))?|(?:aren['’]?t|isn['’]?t|not) selling)((?:[ ,]+(?:${MANNERS}|for us|right now|hi))*[\\s.!]*)$`, "i");
/** "Breakfast claws & Swedish horns variety pack" is one name. */
const JOINED = NAMES.filter((n) => /&|\band\b/i.test(n)).map((n) => new RegExp(n.replace(/s? (?:&|and) /i, "s? (?:&|and) "), "gi"));
const oneName = (text: string) => JOINED.reduce((t, re) => t.replace(re, (all) => all.replace(/ (?:&|and) /i, " ")), text);
/** "Muffins (skip), scones, bagels": that one is out, and the rest is wanted. */
const SKIPPED = /(^|[,;.\n]\s*|\s(?:and|&|\+)\s+)((?:[^,;.\n()[\]+&]|&(?= swedish))+?)\s*[([]\s*(?:skip(?: (?:it|this|that|them|these))?|no|nope|cancel(?:led)?|out|none|not needed|not this time|pass|remove|delete|leave out|hold|x)\s*[)\]](\s*(?:[,;.\n]|\band\b|&|\+)\s*(?=\S))?/gi;
const JOINT = /\s*(?:,\s*(?:and\s+|or\s+)?|\s(?:and|or|n|nor)\s|&|\/|\+)\s*/i;
/** "Plain and blueberry are off the list" says no to both. "Muffins and scones are out, send 2 cases" is an order. */
function noAfter(text: string): string {
  if (/\b(?:need|send|get|want|order|bring)\b(?: me| us)? (?:another |about |like )?\d/i.test(text) && /\bout\b/i.test(text)) return text;
  const pieces = oneName(text).split(/([.;\n!?]+(?!\d)|,?\s+(?:but|so)\s+|(?<=\b(?:out|list|go|sell|table|menu|want|pass|needed|no)),\s*)/i);
  let ended = false;
  return pieces.map((said, i) => {
    // The "no" came last, so it can't run on: what follows is wanted.
    if (i % 2 === 1 && ended) return ((ended = false), /[a-z]/i.test(pieces[i + 1] ?? "") && !NO_WORD.test(pieces[i + 1] ?? "") ? " ; need " : said);
    const m = i % 2 === 0 ? SAID_AFTER.exec(said) : null;
    if (!m) return said;
    const names = (m[1] ?? "").split(JOINT).filter(Boolean);
    const tokens = names.map((n) => wordsOf(n).map(token));
    if (names.length < (/\b(?:i|we) (?:don['’]?t|do not|didn['’]?t|want|need|like|ordered|asked)\b|out of the question/i.test(said) ? 1 : 2) || NO_WORD.test(m[1] ?? "") || !tokens.every((t) => t.some((x) => x.means.length > 0))) return said;
    // "Bagels, plain and blueberry are out", "need croissants, muffins and scones are out", "2 cs bagels, scones and danish are out".
    const wantedFirst = /^\W*(?:\d|(?:hi |hello |hey )?(?:i |we )?(?:need|send|want|order|get|give|please)\b)/i.test(names[0] ?? "") || (names.length > 1 && tokens[0]?.every((t) => t.means.length === 0 || t.means.some(food)) && tokens.slice(1).every((n) => n.some((t) => t.means.length > 0) && !n.some((t) => t.means.some(isKindWord))));
    ended = true;
    const [first, out] = wantedFirst ? [`${names[0]}, `, names.slice(1)] : ["", names];
    // "Plain and blueberry bagels": both are bagels.
    const last = (tokens[tokens.length - 1] ?? []).filter((t) => t.means.some(food)).map((t) => t.word).join(" ");
    return `${first}${out.map((n) => `no ${n}${last && !wordsOf(n).map(token).some((t) => t.means.some(food)) ? ` ${last}` : ""}`).join(", ")}`;
  }).join("");
}

const AMOUNT = "(?:x ?\\d+|\\d+ ?x|\\d+ ?(?:cs|cases?|box(?:es)?|bags?|trays?|pks?|packs?|pkgs?|dz|doz(?:en)?|ea)\\b|\\d+)";
const WORD = "[a-z][a-z'’-]*";
/** The words of one piece of an order, with an amount before them, among them or after them. */
const KIND_FIRST = new RegExp(`^(\\s*(?:(?:and|plus|also)\\s+)?)((?:${WORD}\\s*[:–—-]?\\s+)*?)(${AMOUNT}\\s+(?:of\\s+)?)?(${WORD}(?:\\s+${WORD})*?)[\\s:=–—-]*(${AMOUNT})?((?:\\s+(?:please|pls|plz|thanks?|thx|tnx))?[\\s.!]*)$`, "i");
const ASSORTED = /^(?:asst|assorted|assortment|mixed|mix|variety|any|all|all kinds|any kind)$/;
/**
 * An order written kind first: "bagels plain x2, everything x2; muffins asst x3". The flavors after a kind belong to it until the next kind.
 * Each becomes "plain bagels x2", which reads the same as anybody else's order.
 */
function kindFirst(text: string): string {
  const pieces = text.split(/([,;\n]+|\s\/\s)/);
  let kind = "";
  let first = "";
  let seen = 0;
  const out = pieces.map((piece, i) => {
    if (i % 2 === 1) return piece;
    const m = KIND_FIRST.exec(piece);
    if (!m) return ((kind = ""), piece);
    const [, lead = "", before = "", early = "", after = "", late = "", tail = ""] = m;
    if (!(early || late) || (early && late)) return ((kind = ""), piece);
    const words = `${before} ${after}`.replace(/[:–—-]+(?=\s|$)/g, " ").trim().split(/\s+/);
    const read_ = join(words.join(" ").toLowerCase()).split(" ").map(token);
    if (read_.some((t) => NEGATION.test(t.word))) return ((kind = ""), piece);
    // How many words at the front are the kind: "croissants", "hot dog buns", "muffin batter".
    const heading = read_.findIndex((t) => t.means.some(isKindWord) || t.means.some((x) => FORMS.has(x)));
    const flavors = heading < 0 ? read_ : read_.slice(heading + 1);
    const of = heading === 0 ? (read_[0] as Token).word : heading < 0 ? kind : "";
    const said = flavors.map((t) => t.word).join(" ");
    const real = flavors.length > 0 && (ASSORTED.test(said) || (flavors.every(isFlavor) && listed_([...flavors, token(of)]).length > 0));
    if (!of || !real || (heading < 0 && early && !kind)) return ((kind = heading === 0 && read_.length === 1 ? "" : ""), piece);
    if (heading === 0) first = first || of;
    kind = of;
    seen += 1;
    return `${lead}${early.trim() || late} ${ASSORTED.test(said) ? "" : `${said} `}${of}${tail}`;
  });
  return first && (seen > 1 || pieces.length === 1) ? out.join("") : text;
}

/** "Cinnamon rolls 10 butterbread 6": the number after each name is its amount, and ends it. */
const NAME_NUMBER = /^\s*(?:[a-z][a-z'’& -]*?\s+\d+\s+){1,20}[a-z][a-z'’& -]*?\s+\d+\s*$/i;
const nameNumber = (text: string) =>
  text.length < 400 && NAME_NUMBER.test(text) && !NO_WORD.test(text) && text.split(/\s+\d+\s*/).filter(Boolean).every((name) => names_(name).some((t) => t.means.some(food)))
    ? text.replace(/(\s\d+)\s+(?=[a-z])/gi, "$1, ")
    : text;
const skipped = (all: string, before: string, said: string, after?: string) => {
  const names = wordsOf(said).map(token).some((t) => t.means.length > 0);
  // "Muffins (no)" says it of the muffins; "bagels, blueberry (skip)" says it of the blueberry.
  return !names || NO_WORD.test(said) ? all : `${before}no ${said.replace(/^\s*\d+ ?(?:x|cs|cases?|box(?:es)?|bags?|trays?|packs?)?\s+(?:of )?/i, "")}${after ? " ; need " : ""}`;
};
/** "Bagels + scones - muffins": after a plus, a dash takes away. */
const minus = (text: string) => (/\S\s*\+\s*\S/.test(text) ? text.replace(/\s+[-–—−]\s+(?=[a-z])/gi, " ; without ") : text);

/** Signs and short forms of "no" that the word reader would drop, put into words first. */
export const clarify = (text: string) =>
  counts(shapes(kindFirst(noneOrdered(yesAndNo(refusedCounts(noAfter(minus(nameNumber(roundabout(orderly(text))).replace(SKIPPED, skipped).replace(NON, nonFlavor)))))))))
    // "No. 9 croissants" is a number too, and not "no 9 oz".
    .replace(/\bno\. ?\d+ (?=[a-z]{3})(?!(?:oz|ounces?|lbs?|pounds?|inch(?:es)?|ct|count|cs|cases?|box(?:es)?|bags?|packs?|pkgs?|trays?|cans?|tins?|pcs?|pieces?|slices?|dozen|grain)\b)/gi, "")
    // "Plain bagels qty 5" is "plain bagels 5".
    .replace(/\b(?:qty|quantity|qnty)\.?\s*[:=]?\s*(?=\d)/gi, "")
    // "PO no 4512" is a number.
    .replace(/\b(p\.?o\.?|purchase order|order|invoice|ref(?:erence)?|account|acct|quote)\s*(?:no\.?|num(?:ber)?|#)\s*:?\s*#?\s*\d[\d-]{2,}(?! ?(?:x\b|cs|case|box|bag|pack|pkg|tray|oz|lb|ea\b|ct))/gi, "$1 ")
    .replace(/\bc\/s\b/gi, "cs")
    // "No need to slice the croissants" is about how they come.
    .replace(/\bno need to (?:individually |pre[- ]?)?(?:bag|cut|slice|wrap|box|rush|hurry|call|deliver(?=\s*[,.;]))\b(?: (?:it|them|the)\b)?/gi, "please")
    // "No. 10 cans" is a size of can.
    .replace(/\bno\.? ?10(?= ?(?:cans?|tins?|x|-)\b| - )/gi, " ")
    // "Rice if you have it, if not bagels": the bagels are their second choice.
    .replace(/\b(if (?:you|u|yall|they) (?:(?:do|still|got) )?(?:have|carry|sell|stock|got)\b(?: (?:it|them|any|some|that|those|in stock))*)\s*[,;]?\s*(?:and )?if not\b[\s,]*/gi, "$1; ")
    // "Don't deliver the croissants before 9" is about the day or the hour.
    .replace(/\b(?:please )?(?:don['’]?t|do not) (?:deliver|ship)(?= (?:(?:it|them|any|(?:the |my |our )?[a-z]+(?: [a-z]+){0,4}?) )?(?:(?:on |this |next )*(?:(?:mon|tues|wednes|thurs|fri|satur|sun)days?|weekends?)\b|(?:until|till|before|after) (?:\d|noon|(?:mon|tues|wednes|thurs|fri|satur|sun)day)))/gi, "deliver")
    // "Do you have muffins, or if not scones?"
    .replace(/,?\s*\b(?:or|and) if not,?\s+(?!(?:when|what|where|who|how|whether|if|is|are|do|does|can)\b)(?=[a-z])/gi, "; need ")
    .replace(/([([,]\s*)[-–—−]\s*(?=[a-z])|(^|\s)!(?=[a-z]{3})/gi, "$1$2without ")
    .replace(/(^|[\s,;(])0\s+(?:(?:cs|cases?|box(?:es)?|bags?|trays?|pkgs?|packs?|dozen|dz)\s+)?(?:of\s+)?(?=[a-z]{3})(?!(?:sugar|fat|sodium|salt|carb|cal|trans|gluten|added)\w*)/gi, "$1without ")
    // A "no" in parentheses ends with them: "desserts (no brownies) and tiramisu".
    .replace(/[([]([^()[\]]*\b(?:no|not|without|except|minus|w\/o|excluding|skip|hold|dont|don['’]t)\b[^()[\]]*)[)\]](?:\s|[,;&+/]|\band\b)*(?=[a-z\d])(?!(?:no|not|without|except|minus|w\/o|excluding|nor|or)\b)/gi, " $1 ; need ")
    // "X the tiramisu", "x out the tiramisu".
    .replace(/(^|[^\d\s]\s+|[,;(]\s*)x(?:[ -]out)? (?=(?:the|all|any|my|our)\b)/gi, "$1without ")
    // "No 16, 24 or 28 oz": the unit at the end is for all of them.
    .replace(/\b((?:no|not|without|except|minus)\s+(?:any\s+)?)((?:\d+(?:\.\d+)?\s*(?:,\s*(?:or|and)?|\/|&|or|and)\s*)+)(\d+(?:\.\d+)?\s*-?\s*(oz|ounces?|lbs?|pounds?|ct|count|pcs?|packs?|pk|cut|slices?|inch(?:es)?|")(?![a-z]))/gi, (_, no: string, some: string, last: string, unit: string) => no + some.replace(/\d+(?:\.\d+)?/g, (n) => `${n} ${unit}`) + last)
    // "Excluding: IPA and stout" is the same without the colon, and "exclude blueberry: bagels" goes on to what they want.
    .replace(/\b(exclud(?:e|es|ing)|except(?: for)?|without|minus|no|not|skip|omit|leave out|leaving out|avoid|w\/o)\s*[:–—-]+\s*(?=[a-z])/gi, "$1 ")
    .replace(/(^|[\n;,]\s*)((?:please )?(?:exclud(?:e|ing)|except|without|minus|no|not|skip|omit|leave out|avoid)\s+[a-z][a-z' ]*?)\s*:\s*(?=[a-z\d])/gi, "$1$2 ; need ")
    .replace(CROSSED, (all, said: string, more?: string) => (/(?:^|\s)(?:or|and|why|there|is|say|says|said)$/i.test(said) || NEGATION.test(said.trim().toLowerCase()) ? all : crossedOut(said) + (more ? " ; need " : "")))
    .replace(TICKED, (all, said: string) => (/\b(?:no|not|without|or|say|is)\b/i.test(said) ? all : `need ${said}`));

/** Kinds that hold other kinds. "Desserts except brownies and tiramisu" can only mean both; bagels hold no muffins. */
const BROAD = new Set(["pastry", "dessert", "bread", "cake", "snack", "pack", "lechef", "wonder"]);
/** A batter, a dough and a roll count here too. */
const food = (m: string) => KIND_WORDS.has(m);
const narrow = (part: Token[]) => part.some((t) => t.means.some((m) => isKindWord(m) && !BROAD.has(m)));
const listed_ = (part: Token[]) => {
  const said = part.filter((t) => !t.not && t.means.length > 0);
  return said.length === 0 ? [] : LIST.filter((k) => said.every((t) => has(k, t)));
};

/** "2 cs plain bagels and 1 cs blueberry": only flavors, and there is a blueberry bagel. "Blueberries" are fruit. */
const sameKind = (part: Token[], kind: Token) => {
  const own = part.filter((t) => t.means.length > 0 && !t.not);
  return own.length > 0 && own.every((t) => !/s$/.test(t.word) && !t.means.some((m) => KIND_WORDS.has(m) || BRAND_WORDS.has(m))) && listed_([...own, { ...kind, not: false }]).length > 0;
};

interface After {
  /** What stands between it and what was ruled out before: "and", "or" or ";". */
  joint: string;
  words: string[];
  tokens: Token[];
  amount: boolean;
  sized: boolean;
  /** What they asked for before the "no", part by part. */
  asked: Token[][];
  /** What that "no" has ruled out so far. */
  out: Token[];
  /** The "no" can only be an exception: "except", "all but". */
  except: boolean;
  /** It's in the middle of a list that ends in "and" or "or": "no A, B or C". */
  series: boolean;
  /** There's a comma before its "and". */
  comma: boolean;
}
/** ", and croissants": wordsOf drops that comma, and it can end a "no". */
const afterComma = (typed: string, next: string[]) => {
  const first = next.find((w) => /^[a-z]{3,}$/.test(w) && !FILLER.has(w));
  return first !== undefined && new RegExp(`[,;\\n]\\s*(?:and|&)\\s+(?:[a-z\\d]+\\s+){0,2}?${first.slice(0, 3)}`, "i").test(typed);
};
/** Whether a list goes on from this comma to an "and" or an "or", with nothing in it that starts an order. */
function inSeries(pieces: string[][]): boolean {
  for (const [i, piece] of pieces.entries()) {
    const words = i === 0 ? piece : piece.slice(1);
    if (i > 0 && /^(?:and|n?or)$/.test(piece[0] ?? "")) return !STARTS.test(words[0] ?? "") && !words.some((w) => AGAIN.test(w) || NEGATION.test(w) || marked(w) >= 0);
    if (words.length === 0 || STARTS.test(words[0] ?? "") || words.some((w) => AGAIN.test(w) || NEGATION.test(w) || marked(w) >= 0)) return false;
  }
  return false;
}
/** The request cut at its joints. Every piece but the first starts with its joint. */
const atJoints = (list: string[]) => list.reduce<string[][]>((all, w) => (SPLIT.test(w) ? [...all, [w]] : ((all[all.length - 1] as string[]).push(w), all)), [[]]);
/**
 * Whether a "no" runs on into the next thing after a joint. It does, unless that is clearly a new order: it has a verb or an amount,
 * or it's another kind of food than the one the "no" was about ("plain bagels, not blueberry, and chocolate muffins").
 * When it could be either, nobody should have to trust the guess.
 */
function carries({ joint, words, tokens, amount, sized, asked, out, except, series, comma }: After): "no" | "new" | "either" {
  if (words.some((w) => NEGATION.test(w))) return "new";
  // With no words in it, it's another size: "no 16 oz, 24 oz or 28 oz".
  if (/^n?or$/.test(joint) || (words.length === 0 && !amount && sized)) return "no";
  if (/^(?:plus|also)$/.test(joint)) return carries({ joint: "and", words, tokens, amount, sized, asked, out, except, series, comma }) === "new" ? "new" : "either";
  const first = words.find((w) => !/^(?:the|some|any|a|an|please|pls|also|then|just)$/.test(w)) ?? "";
  const thing = tokens.some((t) => t.means.length > 0);
  if (amount || STARTS.test(first) || (thing && words.some((w) => AGAIN.test(w)))) return "new";
  const before = asked.filter((p) => p.some((t) => !t.not && t.means.length > 0));
  const pure = tokens.some((t) => t.means.some(food)) && tokens.every((t) => t.means.length === 0 || t.means.some(food));
  const plainOut = !out.some((t) => t.means.some(food));
  // "No raisin, muffins" and "no Wonder, buns" go on to what they want. "No bagels, muffins" and "no rice, muffins" could be either.
  const another = out.some((t) => t.means.length === 0 && [t.word, single(t.word)].some((w) => aFood(w) || OTHER_BREADS.has(w) || BESIDE.test(w)));
  if (before.length === 0) return joint === "and" ? (pure && plainOut ? "either" : "no") : !thing ? "no" : pure && plainOut && !another ? "new" : series ? "no" : "either";
  // A flavor or a brand alone is never a new item here.
  if (!tokens.some((t) => t.means.some(food))) return thing || joint === "and" || tokens.some((t) => single(t.word) in IMPLIES) ? "no" : "new";
  const theirs = listed_(tokens.map((t) => ({ ...t, not: false })));
  const kinds = (part: Token[]) => part.flatMap((t) => (t.not ? [] : t.means.filter(food)));
  const last = before[before.length - 1] as Token[];
  const about = out.map((t) => ({ ...t, not: false }));
  const inside = (part: Token[]) => listed_(part).some((k) => theirs.includes(k));
  if (before.some(inside) || before.some((p) => kinds(p).some((m) => tokens.some((t) => t.means.includes(m))))) return before.every(narrow) && plainOut && !except ? "either" : "no";
  if (!before.every(narrow)) return "either";
  // "Bagels, no blueberry bagels, and croissants": the "no" said the bagels again to narrow them, and the comma ends it.
  if (comma && joint === "and" && !except && !series && kinds(about).some((m) => before.some((p) => kinds(p).includes(m)))) return "new";
  // "Butter croissant except A and B", "no A, B and C": the list was theirs to finish, so nobody guesses where it did.
  if (plainOut) return except || series || another ? "either" : "new";
  // "Blueberry muffins no batter, butter croissants": that "no" is about the muffins, and the croissants have a flavor of their own.
  // "Muffins, no batter and donuts" could be either. In "bagels, no muffins and scones" it isn't about the bagels, so it's a list of its own.
  // "Cinnamon rolls" and "raisin snails" are only what those are called, not a flavor picked out of several.
  const few = tokens.some((t) => t.means.some((m) => food(m) && LIST.filter((k) => k.kinds.has(m)).length < 3));
  return listed_(about).some((k) => kinds(last).some((m) => k.kinds.has(m) || k.says.has(m))) ? (pure || few || except || series ? "either" : "new") : "no";
}

/** "4 oz packs", "72 ea cases", "13 oz size": the last word is only about the size before it. */
const PACKING = new RegExp(`([${MARKS}])\\s+(?:(?:size|count|ct|ea)\\s+)?(?:packs?|pks?|bags?|cases?|cs|box(?:es)?|bx|trays?|pkgs?|packages?|cartons?|ctns?|sleeves?|sizes?|sized|counts?|portions?|versions?|kinds?|ones?)(?![a-z])`, "g");
const packed = (words: string) => words.replace(PACKING, "$1");

const parsed = new Map<string, ReturnType<typeof parseText>>();
/** One search reads the same piece many times over. Nothing changes a reading once it's made. */
function parse(typed: string) {
  const seen = parsed.get(typed);
  if (seen) return seen;
  if (parsed.size > 200) parsed.clear();
  const fresh = parseText(typed);
  parsed.set(typed, fresh);
  return fresh;
}
/** Splits the request where it names another thing, and sets aside what it rules out. */
function parseText(typed: string) {
  const { found, words } = read(typed);
  const list = wordsOf(packed(limits(found, words)));
  const meant = (word: string, i: number): Token => ({ word, ...mean(word, i === list.length - 1 && !/\s$/.test(typed)) });
  const parts: Token[][] = [[]];
  /** What stood before each part. */
  const joints: string[] = [""];
  /** "Without almond or chocolate" is two, "not the blueberry muffins" is one. */
  const bans: Ban[] = [];
  const banned = new Set<Measure>();
  /** The "no" each ban came from, and every word that was understood as part of one. */
  const from: number[] = [];
  const read_ = new Set<number>();
  let mode = "";
  let start = 0;
  let ruling = false;
  /** What follows a "no" could be part of it or a new item. */
  let unclear = false;
  const open = (at: number) => {
    ruling = true;
    bans.push({ tokens: [], sizes: [] });
    from.push(at);
  };
  /** The parts that say how many. */
  const counted = new Set<Token[]>();
  const plainWords = (words_: string[]) => words_.filter((w) => marked(w) < 0);
  list.forEach((word, i) => {
    const ban = bans[bans.length - 1];
    const took = () => {
      read_.add(i);
      read_.add(from[from.length - 1] as number);
    };
    const size = found[marked(word)];
    if (size) {
      if (size.type === "amount") counted.add(parts[parts.length - 1] as Token[]);
      // "No 11 trays": a count that's printed as somebody's pack.
      if (ruling && ban && (size.type === "size" || (size.type === "amount" && LIST.some((k) => refuses(k, size))))) {
        ban.sizes.push(size);
        banned.add(size);
        took();
      }
      return;
    }
    if (SPLIT.test(word)) {
      const rest = list.slice(i + 1);
      const end = rest.findIndex((w) => SPLIT.test(w));
      const next = rest.slice(0, end < 0 ? undefined : end);
      const ahead = plainWords(next).map((w) => meant(w, -1));
      const out = bans.filter((_, n) => from[n] === start).flatMap((b) => b.tokens);
      // "Breakfast claws & Swedish horns variety pack" is one item with an "and" in it.
      const soFar = [...(bans[bans.length - 1]?.tokens ?? []), ...ahead].filter((t) => t.means.length > 0);
      const oneName = (word === "and" || soFar.length === 0) && !(soFar.length > 0 && soFar.every((t) => ahead.includes(t)) && !bans[bans.length - 1]?.sizes.length) && LIST.some((k) => k.name.includes(" and ") && soFar.every((t) => has(k, t)));
      const go = mode === "" ? "new" : oneName ? "no" : carries({ joint: word, words: plainWords(next), tokens: ahead, amount: next.some((w) => found[marked(w)]?.type === "amount"), sized: next.some((w) => found[marked(w)]?.type === "size"), asked: parts, out, except: /^(?:allbut|except)$/.test(mode), series: inSeries(atJoints(rest)), comma: afterComma(typed, next) });
      if (go === "either") unclear = true;
      ruling = go !== "new";
      if (ruling) {
        open(start);
        read_.add(i);
      } else {
        parts.push([]);
        joints.push(word);
        mode = "";
      }
      return;
    }
    const token: Token = /^(?:allbut|without|except)$/.test(word) ? { word, means: [] } : meant(word, i);
    if (NEGATION.test(word)) {
      mode = word;
      start = i;
      open(i);
    } else if (ruling && ban && !FILLER.has(word)) {
      if (token.means.length === 0) Object.assign(token, meanBanned(word, false));
      token.not = true;
      const one = single(word);
      const sheet = SHEET_NAMES.find(([, re]) => re.test(word))?.[0];
      const next = list[i + 1] ?? "";
      if (token.means.length > 0 || one in IMPLIES || sheet || FOODS.has(one) || NO_SHEET.has(one) || OTHER_BREADS.has(one) || BESIDE.test(one)) {
        ban.tokens.push(token);
        if (sheet && (DOC.test(next) || !token.means.some((m) => KIND_WORDS.has(m)))) ban.sheet = sheet;
        took();
        // The food itself ends the phrase, unless a batter or a dough follows it, or the rest of one row's name: "Oreo cookie cheesecake".
        const then = meant(next, -1);
        const runsOn = FORMS.has(single(next)) || (then.means.length > 0 && LIST.some((k) => [...ban.tokens, then].every((t) => t.means.length === 0 || has(k, t))));
        if (token.means.some((m) => KIND_WORDS.has(m)) && !runsOn) ruling = false;
      } else if (ban.tokens.length + ban.sizes.length > 0 || /^(?:no|not)$/.test(mode)) ruling = false;
    }
    (parts[parts.length - 1] as Token[]).push(token);
  });
  // "Muffins and muffin batter": one food's name is inside the other's, so an amount could belong to either.
  const said = parts.flat().flatMap((t) => (t.not ? [] : t.means.filter((m) => KIND_WORDS.has(m))));
  const again = new Set(said).size < said.length;
  // "Blueberry or plain bagels" is two bagels.
  const flavor = (t: Token) => t.means.length > 0 && !t.not && !t.means.some((m) => KIND_WORDS.has(m) || BRAND_WORDS.has(m));
  for (let i = parts.length - 1, near = false; i > 0; i -= 1) {
    near = /^(?:and|or)$/.test(joints[i] ?? "") || (near && joints[i] === ";");
    const [before, after] = [parts[i - 1] ?? [], (parts[i] ?? []).filter((t) => !FILLER.has(t.word) && !TALK.has(t.word))];
    const head = after.filter((t) => !t.not && t.means.some(isKindWord));
    const own = before.filter((t) => !FILLER.has(t.word) && !TALK.has(t.word));
    if (!(near && head.length > 0 && after.some(flavor) && own.length > 0 && own.every(flavor))) continue;
    // "Honey wheat and hot dog buns", "1 case oreo and 2 cases plain bagels": it already names something here, and there's no honey wheat bun.
    const names = (part: Token[]) => LIST.some((k) => part.every((t) => has(k, t)));
    if ((own.length > 1 || counted.has(parts[i] as Token[]) || (listed_(own).length === 1 && !/^(?:plain|everything)$/.test(own[0]?.word ?? ""))) && names(own) && !names([...own, ...head])) continue;
    before.push(...head);
  }
  // "Got enough plain bagels, send blueberry": the blueberry is a bagel too. "No bagels, need blueberry" isn't about bagels.
  parts.forEach((part, i) => {
    if (i === 0 || !(counted.has(part) || part.some((t) => STARTS.test(t.word))) || part.some((t) => AGAIN.test(t.word))) return;
    const before = parts[i - 1] as Token[];
    const kind = before.filter((t) => t.means.some(isKindWord)).pop();
    if (kind && (!kind.not || before.some((t) => t.not && t !== kind && t.means.length > 0)) && sameKind(part, kind)) part.push({ word: kind.word, means: kind.means });
  });
  const rest = list.map((w, i) => (read_.has(i) ? "|" : (found[marked(w)]?.raw ?? w)));
  return {
    again,
    unclear,
    counted,
    measures: found.filter((m) => !banned.has(m)),
    // What they asked for, without what they ruled out: "no cheese sheet" is never about the Cheese sheet.
    text: list.filter((w, i) => w !== ";" && marked(w) < 0 && !read_.has(i)).join(" "),
    parts: parts.filter((p) => p.length > 0),
    joints: joints.filter((_, i) => (parts[i] ?? []).length > 0),
    bans: bans.filter((b) => b.tokens.length + b.sizes.length > 0),
    /** They said "no" to something this didn't understand. */
    unread:
      // "Croissants, no 11 trays": nobody packs those by the tray, so the "no" is about something else.
      bans.some((b) => b.sizes.some((m) => m.type === "amount" && !LIST.some((k) => refuses(k, m) && parts.flat().some((t) => !t.not && has(k, t))))) ||
      // "No packs", with no number: which packs?
      bans.some((b) => b.sizes.length === 0 && b.tokens.length > 0 && b.tokens.every((t) => /^packs?$/.test(t.word))) ||
      /\bbetween\b[^;]*[\ue000-\uf8ff]/.test(words) || saysNo(rest.join(" ").replace(TERMS, "|").replace(/\bchocolate bar (?=croiss)/g, "chocolate ").replace(/\beverything (?=bagel)/g, "plain "), NAMES) || (OTHER_SIGNS.test(typed) && saysNo(typed, NAMES)),
    /** The request without what they ruled out, for the check on whether it's a plain one. */
    left: rest.map((w, i) => (!read_.has(i) && found[marked(list[i] ?? "")]?.type === "size" ? PACK_WORD : w)).join(" ").replace(TERMS, "|").replace(/\b(?:but|though)(?: (?:please|pls|plz|kindly|just|can you|could you))* (?=\|)/g, "").replace(/(\|.*) instead\b/, "$1"),
    loose: list.filter((w) => w === "and" || w === "or" || w === "plus" || w === "also"),
  };
}

const has = (k: Known, t: Token) => t.means.length > 0 && t.means.every((m) => k.says.has(m) || k.kinds.has(m) || (t.start === true && [...k.says, ...k.kinds].some((s) => s.startsWith(m))));
const isKind = (k: Known, t: Token) => t.means.some((m) => k.kinds.has(m) || (t.start === true && [...k.kinds].some((s) => s.startsWith(m))));
const strong = (t: Token) => !t.not && t.means.some((m) => (KIND_WORDS.has(m) && !FORMS.has(m)) || (t.start === true && [...KIND_WORDS].some((s) => !FORMS.has(s) && s.startsWith(m))));
const branded = (t: Token) => !t.not && t.means.some((m) => BRAND_WORDS.has(m));
const fits = (k: Known, m: Measure) => within(k.sizes, m);
/** Whether a size they ruled out is on this row. "No 72 per case", "no 72 ct" and "no 72 packs" all mean the row printed "72 ea". */
const refuses = (k: Known, m: Measure) => fits(k, m) || (!m.limit && [...countsOf(m.keys.filter((key) => !/\/\d/.test(key)))].some((n) => (/count$/.test(m.raw ?? "") ? k.each : k.counts).has(n)));

/** What they left out, for the heading: a brand as it's printed, a slip as the word it was read as. */
const saidAs = (t: Token) => t.means.map((m) => BRAND_SAID.get(m)).find(Boolean) ?? (t.means.length > 0 && !VOCAB.has(single(t.word)) ? t.means.join(" ") : t.word);
/** Whether a row is one they ruled out. A phrase with the food in it has to fit whole; flavors count one by one. */
const says = (k: Known, t: Token) => has(k, t) || (IMPLIES[single(t.word)] ?? t.means.flatMap((m) => IMPLIES[m] ?? [])).some((w) => k.says.has(w));
const hasKind = (ban: Ban) => ban.tokens.some((t) => t.means.some((m) => KIND_WORDS.has(m)));
const ruledOut = (k: Known, bans: Ban[]) =>
  bans.some((ban) => {
    // "No frozen bagels": no row says frozen, so every bagel goes.
    const peanut = ban.tokens.some((t) => t.means.includes("peanut"));
    const words = ban.tokens.filter((t) => (t.means.length > 0 || single(t.word) in IMPLIES) && !(peanut && t.means.includes("butter") && t.means.length === 1));
    return hasKind(ban) ? words.every((t) => says(k, t)) && ban.sizes.every((m) => refuses(k, m)) : words.some((t) => says(k, t)) || ban.sizes.some((m) => refuses(k, m));
  });

/** Every word of the item's name is there. */
const fullName = (k: Known, tokens: Token[]) => k.name.split(" ").every((w) => w === "and" || tokens.some((t) => single(t.word) === w));
/** "Swedish horns, no danish": only the heading over it says danish, and they call it a horn. */
const OWN_WORD = /^(?:horns?|snails?|claws?)$/;
const byHeading = (k: Known, out: Token[]) => out.some((t) => under(k.bread).includes(single(t.word))) && !out.some((t) => k.name.split(" ").includes(single(t.word)));
/** "Double chocolate chip muffin batter, but not chocolate muffin": each is one item by its whole name, so the first is still wanted. */
const byWholeName = (k: Known, wants: Token[][], out: Token[]) => (wants.some((want) => fullName(k, want)) && !fullName(k, out) && LIST.some((o) => fullName(o, out))) || (byHeading(k, out) && wants.some((want) => want.some((t) => OWN_WORD.test(t.word) && k.name.split(" ").includes(single(t.word)))));

/** "No muffins, just muffin batter": the batter was asked for by name, and it isn't a muffin yet. */
const stillRaw = (k: Known, wants: Token[][], out: Token[]) =>
  RAW.test(k.name) && !out.some((t) => /^(?:batter|dough)/.test(t.word)) && out.some((t) => t.means.some(isKindWord)) && wants.some((want) => want.some((t) => /^(?:batter|dough)/.test(t.word)) && want.some((t) => t.means.some((m) => out.some((o) => o.means.includes(m)))) && want.every((t) => t.means.length === 0 || has(k, t)));

/** Words that can stand right beside a flavor without making it another thing: "chocolate for the party", "chocolate sticks" is not one. */
const LINKS = new Set("for to by on at from if when before after until till this next every per and or but with about more extra also pls plz asap tomorrow tonight weekly daily monthly because since so as maybe".split(" "));

const PLACES = new Set("hotel office school party cafe store restaurant shop kitchen church team staff guest customer client kid boss event breakfast lunch dinner brunch meeting truck resort bakery class morning monday tuesday wednesday thursday friday saturday sunday people person good new small little big".split(" "));

/** The name doesn't say the flavor they ruled out, but it may well be in there: "Frosted mini donuts" and chocolate. */
const mayHave = (k: Known, bans: Ban[]) => bans.some((ban) => !hasKind(ban) && ban.tokens.some((t) => (t.means.length > 0 ? t.means : [single(t.word)]).some((m) => MAYBE[m]?.some((w) => k.says.has(w)))));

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
          (k.name === "butter croissant" && said.some((t) => t.word === "plain") ? 2 : 0) +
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
  // "Chocolate milk" and "cheese grater" are other things. "Anything chocolate for a meeting at the Hyatt" is still chocolate.
  const goods = (t: Token) => KIT_FOODS.has(t.word) || KIT_FOODS.has(single(t.word)) || GOODS.has(single(t.word)) || OTHER_BREADS.has(single(t.word)) || OTHER_AFTER.has(t.word) || OTHER_SALES.test(t.word);
  const flavor = (t: Token | undefined) => t !== undefined && said.includes(t) && t.means.some((m) => FLAVORS.has(m));
  const beside = (t: Token) => {
    const at = part.indexOf(t);
    // "Our hotel needs something with cinnamon" is an order; "ran out of love for raisin" isn't.
    return !LINKS.has(t.word) && !(STARTS.test(t.word) && at < part.findIndex(flavor)) && (flavor(part[at - 1]) || flavor(part[at + 1]) || (part.slice(at).some(flavor) && !ASKING.has(t.word) && !PLACES.has(single(t.word))));
  };
  if (strongs.length === 0 && brands.length === 0 && other.some((t) => !NEGATION.test(t.word) && !WEEKDAY.test(t.word) && !NOT_GOODS.test(t.word) && (!said.some(flavor) || goods(t) || beside(t)))) return { proper: [], rest: [], plain: false };

  const kinds = said.filter((t) => t.means.some((m) => KIND_WORDS.has(m) || (t.start === true && [...KIND_WORDS].some((s) => s.startsWith(m)))));
  const firm = said.filter((t) => !t.means.every((m) => SOFT.has(m)) || (strongs.length === 0 && !said.some((x) => x.means.some((m) => FLAVORS.has(m)))));
  const all = pool.filter((k) => said.every((t) => has(k, t)));
  const kindly = (k: Known) => kinds.every((t) => isKind(k, t)) || (kinds.length > 1 && isKind(k, kinds[kinds.length - 1] as Token) && kinds.every((t) => has(k, t)));
  const sized = (k: Known) => measures.every((m) => fits(k, m));
  const proper = sort(all.filter((k) => kindly(k) && sized(k)));
  const rest: Known[] = sort(all.filter((k) => !kindly(k) && sized(k)));
  if (proper.length + rest.length === 0) rest.push(...sort(all.filter((k) => !sized(k))));
  // "Wonder honey wheat": the item is right and the brand isn't, so the item comes first.
  const others = said.filter((t) => !brands.includes(t));
  if (proper.length + rest.length === 0 && brands.length > 0 && others.some((t) => !t.means.every((m) => FLAVORS.has(m)))) {
    const item = sort(pool.filter((k) => others.every((t) => has(k, t)) && kindly(k)));
    if (item.length > 0) rest.push(...new Set([...item, ...sort(pool.filter((k) => brands.every((t) => has(k, t)) && [...k.kinds].some((kind) => kind !== "pastry" && item[0]?.kinds.has(kind))))]));
  }
  if (firm.length < said.length) rest.push(...sort(pool.filter((k) => !rest.includes(k) && firm.every((t) => has(k, t)) && kindly(k))));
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
  const flavorOnly = strongs.length === 0 && brands.length === 0 && firm.every((t) => t.means.every((m) => FLAVORS.has(m)));
  return { proper: flavorOnly ? [] : proper, rest: flavorOnly ? [...proper, ...rest] : rest, plain: other.length === 0 && !banned };
}

/** What's said beside the ordinary words, up to what it's for: "cheese for a party" is about cheese. */
function wordsBeside(tokens: Token[]): string[] {
  const until = tokens.findIndex((t, i) => /^(?:for|by|at|on|before|until|till)$/.test(t.word) && tokens.slice(0, i).some((x) => aFood(single(x.word)) || GOODS.has(single(x.word))));
  return tokens.slice(0, until < 0 ? undefined : until).filter((t) => !t.not && t.word && !FILLER.has(t.word) && !TALK.has(t.word) && !ASKING.has(t.word) && !NOT_GOODS.test(t.word) && !WEEKDAY.test(t.word) && !DOC.test(t.word) && t.word !== "price").map((t) => t.word);
}
const closeFood = (word: string) => {
  const w = single(word);
  return aFood(w) || VOCAB.has(w) || known(w) ? w : (nearest(w, FOODS.keys()) ?? nearest(w, OTHER_BREADS) ?? w);
};
/** Joined to read them as one word; this is how they're written. */
const WRITTEN: Record<string, string> = { frenchfry: "french fries", hashbrown: "hash browns", tatertot: "tater tots", dragonfruit: "dragon fruit", swedishfish: "Swedish Fish", bittermelon: "bitter melon", otherroll: "" };
/** The one food those words name, in their words, and the sheet it's printed on, if it is. Any word that isn't about a food, and it's nothing. */
function foodIn(tokens: Token[]): { name: string; sheet?: SheetId } | undefined {
  const words = wordsBeside(tokens);
  const read = words.map(closeFood);
  const kept = /^(?:frozen|dried|canned|fresh)$/;
  const goods = (w: string, i: number) => aFood(w) || GOODS.has(w) || CUT_OF_MEAT.test(words[i] ?? "") || OTHER_SALES.test(words[i] ?? "") || (i > 0 && MADE_INTO.test(words[i] ?? "") && aFood(read[i - 1] ?? ""));
  let at = read.length - 1;
  while (at > 0 && (CUTS.has(read[at] ?? "") || CUT_OF_MEAT.test(words[at] ?? "")) && !aFood(read[at] ?? "")) at -= 1;
  const head = read[at] ?? "";
  const name = words.map((w) => (Object.hasOwn(WRITTEN, w) ? WRITTEN[w] : w)).join(" ");
  const two = FOODS.get(`${read[at - 1] ?? ""}${head}`);
  const paired = (i: number) => FOODS.has(`${read[i] ?? ""}${read[i + 1] ?? ""}`) || FOODS.has(`${read[i - 1] ?? ""}${read[i] ?? ""}`);
  if (at < 0 || !name || words.length > 5 || read.every((w) => /^(?:bag|box|case|tray|container)$/.test(w)) || !(two || goods(head, at)) || !read.every((w, i) => goods(w, i) || paired(i) || DESCRIBE.has(w) || CUTS.has(w) || kept.test(w))) return undefined;
  // "Potato salad" isn't potatoes. "Cocoa powder" is on the sheet that way.
  const last = read.length - 1;
  const made = last > 0 && MADE_INTO.test(words[last] ?? "") && aFood(read[last - 1] ?? "") && FOODS.get(read[last - 1] ?? "") !== "specialty";
  const sheet = made ? undefined : two ?? FOODS.get(head);
  // Frozen fruit and dried mango aren't the fresh kind. The puree is frozen, and the only dried fruit printed is on that sheet.
  const other = (read.includes("frozen") && sheet !== "freeze" && sheet !== "specialty") || (read.includes("dried") && sheet !== "specialty") || read.includes("canned");
  return { name, sheet: other ? undefined : sheet };
}
/** Every food they asked for that isn't a bread: the sheets that cover them, and the ones on no sheet. */
function foodsIn(parts: Token[][]): { sheets: SheetId[]; rest: string[] } | undefined {
  const each = parts.filter((p) => wordsBeside(p).length > 0).map(foodIn);
  if (each.length === 0 || each.some((f) => f === undefined)) return undefined;
  const found = each as { name: string; sheet?: SheetId }[];
  return { sheets: [...new Set(found.flatMap((f) => f.sheet ?? []))], rest: [...new Set(found.filter((f) => !f.sheet).map((f) => f.name))] };
}

function sheetFor(text: string, tokens: Token[], strongs: boolean, only: boolean): SheetId | undefined {
  let named = SHEET_NAMES.find(([, re]) => re.test(text))?.[0];
  const doc = DOC.test(text) || /\bpdf\b|\bprices?\b/.test(text);
  if (named === "snack" && !doc && !/\bsnacks?\b/.test(text)) named = undefined;
  // "Cheese danish price" is about a danish.
  if (named && doc && !/\b(?:croissant|dough|puff)/.test(text) && !(named === "cheese" && tokens.some((t) => !t.not && t.means.some(isKindWord)))) return named;
  if (/\bsnacks?\b/.test(text)) return "snack";
  if (tokens.some((t) => ON_LECHEF.has(single(t.word)) && !t.not) && strongs) return "lechef";
  const kinds = tokens.filter((t) => !t.not).flatMap((t) => t.means).join(" ");
  if (strongs && ONLY_ON_LECHEF.some(([flavor, kind]) => flavor.test(text) && kind.test(kinds))) return "lechef";
  if (ON_FREEZE.test(text) && !/\b(?:bun|bread|loaf|roll|wonder)\b/.test(kinds)) return "freeze";
  if (strongs) return undefined;
  // "Cheese for a party" is about cheese.
  const read = wordsBeside(tokens).map(closeFood);
  const food = (w: string) => FOODS.has(w) || DESCRIBE.has(w) || CUTS.has(w) || SHEET_NAMES.some(([, re]) => re.test(w));
  // "Frozen strawberries" are on no sheet, and the Freeze sheet is for meat, seafood and cheese.
  if (named === "freeze" && !doc && read.some((w) => aFood(w) || GOODS.has(w))) return foodIn(tokens)?.sheet;
  if (named === "air" || named === "freeze" || named === "specialty" || (named && named !== "lechef" && read.every(food) && read.length < 3)) return named;
  if (named === "lechef" && read.length < 2) return named;
  const asked = only ? undefined : foodIn(tokens);
  if (asked) return asked.sheet;
  return read.some((w) => OTHER_BREADS.has(w)) && !read.some((w) => OTHER_AFTER.has(w)) && read.some((w) => ON_LECHEF.has(w)) ? "lechef" : undefined;
}

/** "The price sheets for produce and freeze": every sheet they named, and the parts of the request that are an order beside them. */
function sheetsFor(parts: Token[][], counted: Set<Token[]>, bans: Ban[]): { sheets: SheetId[]; others: Token[][] } | undefined {
  const said = parts.map((p) => p.filter((t) => !t.not && !(FILLER.has(t.word) || TALK.has(t.word) || ASKING.has(t.word))));
  const doc = (p: Token[]) => DOC.test(p.map((t) => t.word).join(" "));
  // "Asap" and "for the hotel" don't make it another thing. A food does.
  const thing = (t: Token) => t.means.length > 0 || [t.word, single(t.word)].some((w) => aFood(w) || GOODS.has(w) || OTHER_BREADS.has(w)) || OTHER_SALES.test(t.word);
  const one = said.map((p, i): SheetId | undefined => {
    if (counted.has(parts[i] as Token[])) return undefined;
    const text = p.map((t) => t.word).join(" ");
    const name = SHEET_NAMES.find(([, re]) => re.test(text));
    const rest = p.filter((t) => thing(t) && !DOC.test(t.word) && !name?.[1].test(t.word) && !(name?.[0] === "air" && t.word === "produce") && !(name?.[0] === "lechef" && t.word === "bakery"));
    return name ? (rest.length === 0 ? name[0] : undefined) : rest.length > 0 && rest.every((t) => FOODS.has(single(t.word))) ? FOODS.get(single(rest[0]?.word ?? "")) : undefined;
  });
  const asked = said.some(doc);
  const sheets = [...new Set(one.filter((id) => id !== undefined))].filter((id) => !bans.some((ban) => ban.sheet === id));
  // Without "price sheet", bread and pastries are the list itself, and cheese may be a filling.
  if (!asked && (sheets.some((id) => id === "lechef" || id === "snack") || one.some((id) => id === undefined) || !said.every((p) => SHEET_NAMES.some(([, re]) => re.test(p.map((t) => t.word).join(" ")))))) return undefined;
  if (sheets.length === 0) return undefined;
  // Named after "price sheets for", it's about the sheet too, unless it comes with an amount.
  const at = said.findIndex(doc);
  const others = parts.filter((p, i) => one[i] === undefined && p.some((t) => !t.not && t.means.some(isKindWord)) && (counted.has(p) || (at >= 0 && at < i && !/\bfor\b/.test(parts[at]?.map((t) => t.word).join(" ") ?? ""))));
  return { sheets, others };
}

/** "Bagels croissants muffins": how many foods are named with no row being all of them. */
const heads = (tokens: Token[]) => {
  const said = tokens.filter(strong);
  return LIST.some((k) => said.every((t) => has(k, t))) ? 1 : said.length;
};
const uniq = (list: Known[]) => [...new Set(list)].map((k) => k.bread);

/**
 * Cuts an order where each "no" belongs to its own item: "2 cs croissants no choc 1 cs bagels no blueberry" is two.
 * A "no" by itself, before the first item or after the last, is about all of it.
 */
const wanted = (text: string) => parse(text).parts.flat().filter((t) => !t.not && t.means.length > 0).length;
/** The order's items. "Croissants, no blueberry 1 case bagels": the "no" ends where the next amount starts. */
const items = (typed: string) =>
  splitOrder(typed, { names: NAMES }).flatMap((piece) => {
    const [, no, next] = /^(\W*(?:no|not|without|w\/o|minus)\b\D*?)\s+(\d+ ?(?:x\b|cs|case|box|bag|pack|pkg|tray|dz|doz|lb|ea\b)\w*\b.*)$/is.exec(piece) ?? [];
    return no && next ? [no.replace(/[\s/|+&.,;-]+$/, ""), next] : [piece];
  });
function chunks(typed: string): string[] {
  const pieces = items(typed);
  if (pieces.length < 2) return [typed];
  const out: string[] = [];
  let at = 0;
  let first = "";
  let last = "";
  for (const piece of pieces) {
    const from = typed.indexOf(piece.split(", ")[0] ?? "", at);
    const between = typed.slice(at, Math.max(at, from));
    at = Math.max(at, from) + (piece.split(", ")[0] ?? "").length;
    const { parts, bans } = parse(piece);
    let wants = parts.flat().some((t) => !t.not && t.means.length > 0);
    const joined = /\b(?:and|also|plus)\b|[&+]/i.test(between);
    const before = out[out.length - 1];
    // "No bagels, muffins or scones": the "no" before this piece runs on into it.
    if (wants && wanted(`${before ?? first.replace(/, $/, "")}, ${piece}`) === (before ? wanted(before) : 0)) {
      if (before === undefined) {
        first += `${piece}, `;
        continue;
      }
      wants = false;
    }
    if (before === undefined && !wants && bans.length > 0) first += `${piece}, `;
    else if (before !== undefined && (!wants || (joined && !/^\W*(?:\d|(?:an?|one|two|three|four|five|six|half|dozen)\b)/i.test(piece)))) out[out.length - 1] = `${before}${joined ? " and " : ", "}${piece}`;
    else out.push(piece);
    // "Bagels, muffins, no plain and no everything": both are about all of it.
    if (wants) last = "";
    else if (bans.length > 0 && (!joined || last)) last = last ? `${last} and ${piece}` : piece;
  }
  if (out.length < 2) return [typed];
  // "2 cs blueberry and 1 cs plain bagels": both are bagels, as long as there is a blueberry bagel.
  for (let i = out.length - 2; i >= 0; i -= 1) {
    const [own, ...after] = out.slice(i).map((c) => parse(c).parts.flat().filter((t) => t.means.length > 0 && !t.not)) as [Token[], ...Token[][]];
    const flavors = own.length > 0 && own.every((t) => !t.means.some((m) => KIND_WORDS.has(m) || BRAND_WORDS.has(m)));
    const next = after.find((p) => p.length === 0 || p.some((t) => t.means.some((m) => KIND_WORDS.has(m)))) ?? [];
    const head = next.filter((t) => t.means.some(isKindWord));
    if (flavors && head.length > 0 && head.length < next.length && listed_([...own, ...head]).length > 0) out[i] = `${out[i]} ${head.map((t) => t.word).join(" ")}`;
  }
  for (let i = 1; i < out.length; i += 1) {
    const own = parse(out[i] ?? "").parts.flat();
    const kind = parse(out[i - 1] ?? "").parts.flat().filter((t) => !t.not && t.means.some(isKindWord)).pop();
    if (kind && !own.some((t) => AGAIN.test(t.word)) && (parse(out[i] ?? "").counted.size > 0 || own.some((t) => STARTS.test(t.word))) && sameKind(own, kind)) out[i] = `${out[i]} ${kind.word}`;
  }
  const end = last ? parse(last).bans : [];
  // "No muffins; need scones, bagels": the "need" is said of every item after it.
  const need = first !== "" && /^\W*need\b/i.test(out[0] ?? "");
  return out.map((c, i) => `${first}${need && i > 0 && !/^\W*need\b/i.test(c) ? "need " : ""}${c}${last && i < out.length - 1 && !end.some((ban) => !hasKind(ban) && asksFor(parse(c), ban)) ? `, ${last}` : ""}`);
}

/** Whether an item of the order asks for the very thing another one rules out. */
function asksFor({ parts }: Parsed, ban: Ban): boolean {
  const wanted = new Set(parts.flat().flatMap((t) => (t.not ? [] : t.means)));
  const asked = (t: Token) => (t.means.length > 0 ? t.means : [single(t.word)]).some((m) => wanted.has(m) || (IMPLIES[m] ?? []).some((w) => wanted.has(w)));
  const out = ban.tokens.filter((t) => t.means.length > 0 || single(t.word) in IMPLIES);
  return hasKind(ban) ? out.every(asked) : out.some(asked);
}

/** "What do you sell", "menu", "everything": a question about the whole list, naming nothing on it. */
const WHOLE = new Set("everything menu catalog catalogue brochure list full entire complete whole selection range inventory lineup offer offers offering offerings assortment else goods see view browse".split(" "));
function browsing({ parts, bans, unread, measures, text }: Parsed): boolean {
  if (bans.length > 0 || unread || measures.length > 0 || HELP.some(([, re]) => re.test(text))) return false;
  const tokens = parts.flat();
  if (!tokens.every((t) => WHOLE.has(t.word) || (t.means.length === 0 && (TALK.has(t.word) || FILLER.has(t.word) || ASKING.has(t.word))))) return false;
  return /\b(?:everything|menu|catalog(?:ue)?|brochure|list|selection|inventory|lineup|offerings?|assortment)\b|\bwhats?\b.*\b(?:sell|carry|have|got|stock|offers?|available|order|buy)\b|\b(?:what|which) (?:(?:all|other|are|the|your) )*(?:flavors?|kinds?|types?|items?|products?|goods)\b|\ball (?:(?:of|the|your) )*(?:items?|products?|goods)\b/.test(text);
}

const ANY_ITEM = /^(?:bakery|items?|products?|goods|stuff|things?|everything|anything|all|list|brands?|others?|rest|else|from|by|made|options?|selection)$/;
/** "Bakery without Le Chef", "items not from Wonder": the whole list, but for a brand or two. */
function otherBrands({ parts, bans, measures, unclear }: Parsed): Known[] | undefined {
  if (unclear || measures.length > 0 || bans.length === 0 || !bans.every((b) => b.sizes.length === 0 && b.tokens.length > 0 && b.tokens.every((t) => t.word === "bakery" || t.means.some((m) => BRAND_WORDS.has(m))) && b.tokens.some((t) => t.word !== "bakery"))) return undefined;
  const asked = parts.flat().filter((t) => !t.not && !NEGATION.test(t.word));
  const allBut = parts.flat().some((t) => t.word === "allbut");
  if (!allBut && !asked.some((t) => ANY_ITEM.test(t.word) && !/^(?:from|by|made)$/.test(t.word)) || !asked.every((t) => ANY_ITEM.test(t.word) || (t.means.length === 0 && (FILLER.has(t.word) || TALK.has(t.word) || ASKING.has(t.word))))) return undefined;
  return LIST.filter((k) => !bans.some((b) => b.tokens.filter((t) => t.word !== "bakery").every((t) => has(k, t))));
}
/** "Everything except muffins": the whole list, but for the groups, kinds and brands they name. */
function allExcept({ parts, bans, measures, unclear, unread }: Parsed): Known[] | undefined {
  if (unclear || unread || measures.length > 0 || bans.length === 0 || !bans.every((b) => b.sizes.length === 0 && b.tokens.length > 0 && b.tokens.every((t) => t.means.length > 0) && b.tokens.some((t) => t.means.some((m) => KIND_WORDS.has(m) || BRAND_WORDS.has(m))))) return undefined;
  const words = parts.flat().filter((t) => !t.not);
  const no = words.find((t) => NEGATION.test(t.word))?.word;
  const asked = words.filter((t) => !NEGATION.test(t.word));
  if (!(no === "allbut" || (/^(?:except|without)$/.test(no ?? "") && asked.some((t) => /^(?:all|everything|anything|whole|entire)$/.test(t.word)))) || !asked.every((t) => ANY_ITEM.test(t.word) || WHOLE.has(t.word) || (t.means.length === 0 && (FILLER.has(t.word) || TALK.has(t.word) || ASKING.has(t.word))))) return undefined;
  const rest = LIST.filter((k) => !ruledOut(k, bans));
  return rest.length > 0 && bans.every((b) => LIST.some((k) => ruledOut(k, [b]))) ? rest : undefined;
}
/** "Bagels no blueberry and scones no chocolate": where every item has its own "no", each is read by itself. */
function eachItsOwn(typed: string): string[] | undefined {
  const pieces = typed.split(/\s*[,;\n&+]\s*|\s+(?:and|plus|also)\s+/i).filter((p) => /[a-z]/i.test(p));
  const own = (piece: string) => {
    const { parts, bans, unread, unclear } = parse(piece);
    const words = parts.flat();
    return !unread && !unclear && bans.some((b) => b.tokens.length > 0) && words.findIndex((t) => !t.not && t.means.some(food)) >= 0 && words.findIndex((t) => !t.not && t.means.some(food)) < words.findIndex((t) => NEGATION.test(t.word) && !t.not);
  };
  return pieces.length > 1 && pieces.every(own) ? pieces : undefined;
}

function match(typed: string): Found {
  const nothing: Found = { typed, matches: [], all: false, several: false, closest: [], byName: false, maybe: [], need: "order", missed: [] };
  const whole = parse(typed);
  if (browsing(whole)) return { ...nothing, need: false, browse: true, matches: BREADS };
  const rest = otherBrands(whole);
  if (rest) return { ...nothing, need: false, clear: true, grouped: true, matches: uniq(rest), without: [...new Set(whole.bans.map((b) => saidAs(b.tokens.find((t) => t.word !== "bakery") as Token)))] };
  // An "only" covers the whole request, so it's read in one piece.
  const cut = (whole.bans.length > 0 || whole.unread || whole.measures.filter((m) => m.type === "amount").length > 1) && !onlyThese(whole.parts, whole.joints) ? (eachItsOwn(typed) ?? chunks(typed)) : [typed];
  const each = cut.length > 1 ? cut.map(parse) : [whole];
  const asked = new Set(each.flatMap((p) => p.parts.flat().flatMap((t) => (t.not ? [] : t.means))));
  if (isNeed(typed, each.flatMap((p) => p.bans), asked)) return { ...nothing, need: "diet" };
  const others = allExcept(whole);
  if (others) return { ...nothing, need: false, clear: true, grouped: true, matches: uniq(others), without: [...new Set(whole.bans.map((b) => b.tokens.map(saidAs).join(" ")))] };
  if (whole.unclear || each.some((p) => p.unclear)) return { ...nothing, need: false, unsure: "yes" };
  // "No bagels" by itself: there's nothing here to look for.
  const wants = whole.parts.flat().some((t) => !t.not && !NEGATION.test(t.word) && (t.means.length > 0 || !(FILLER.has(t.word) || TALK.has(t.word) || ASKING.has(t.word))));
  const none: Found = whole.bans.length > 0 && !wants ? { ...nothing, need: "leave" } : nothing;
  // The last check: they said no to something, and this can't tell what. A question about hours or the office isn't about food.
  if (each.some((p) => p.unread)) {
    const named = each.some((p) => p.parts.flat().some((t) => t.means.length > 0));
    const { help } = lookUp(typed, whole);
    return help && !named ? { ...nothing, need: false, help } : none;
  }
  // "2 cases croissants, no blueberry, and 1 case bagels": no blueberry anywhere, unless one of them asks for it.
  const LOOSE = new RegExp(`[,;\\n]\\s*(?:and\\s+|but\\s+)?${NO_WORD.source}.*$`, "is");
  const words_ = (ban: Ban) => ban.tokens.map((t) => t.word).join(" ");
  /** The "no"s that stand right behind an item, with no comma between: "bagels no blueberry". */
  const glued = cut.map((c) => (cut.length > 1 ? new Set(parse(c.replace(LOOSE, "")).bans.filter((ban) => ban.tokens.length > 0).map(words_)) : new Set<string>()));
  // In "bagels no blueberry, scones no chocolate" each item has a "no" of its own, and it stays there.
  const orders = each.map((p, i) => ({ ...p, bans: [...p.bans, ...each.flatMap((q, j) => (i === j ? [] : q.bans.filter((ban) => ban.tokens.length > 0 && !(glued[i]?.size && glued[j]?.has(words_(ban))) && !asksFor(p, ban))))] }));
  const look = (every: boolean) => (each.length === 1 ? lookUp(typed, whole, every) : together(typed, cut.map((c, i) => lookUp(c, orders[i] as Parsed, every))));
  const listed = look(false);
  const shown = [...listed.matches, ...listed.closest];
  const every = each.some((p) => p.bans.length > 0) ? look(true) : listed;
  const found = { ...listed, maybe: [...every.matches, ...every.closest].filter((b) => !shown.includes(b) && orders.some((p) => mayHave(LIST.find((k) => k.bread === b) as Known, p.bans))) };
  if (found.matches.length + found.closest.length === 0) return (whole.bans.length > 0 || whole.measures.some((m) => m.limit)) && !found.sheet && !found.help ? none : found;
  const lost = missed(typed, [...found.matches, ...found.closest], found.sheets ?? (found.sheet ? [found.sheet] : []));
  // With something of theirs not found, these are the nearest rows rather than the whole answer.
  return lost.length > 0 && found.clear ? { ...found, missed: lost, clear: false, matches: [], closest: [...found.matches, ...found.closest] } : { ...found, missed: lost };
}

/** Words this file has run together, and the lists of foods and breads it knows. Nothing here can turn a sentence around. */
const OURS = new Set([PACK_WORD, "otherbrand", ...VOCAB, ...Object.keys(SAME), ...FOODS.keys(), ...NO_SHEET, ...Object.values(SHEET_FOODS).flatMap((words) => words.split(/[ -]/)), ...OTHER_BREADS, ...OTHER_BEFORE, ...OTHER_AFTER, ...DESCRIBE, ...CUTS, ...ABOUT_BREAD, ...SHEET_NAMES.map(([name]) => name), "freeze", "frozen", "specialty", "current", "latest", "updated", "newest", "pkg", "pkgs", "pricesheet", "airflown", "otherroll", "bread", "bakery", "pastry", "pdf", "cn", "sales", "team", "desk", "idi", "sir", "maam", "boss"]);
const CUT_OF_MEAT = /^(?:ahi|bell(?:y|ies)|chops?|butts?|shoulders?|loins?|tails?)$/;
const ours = (word: string) => OURS.has(word) || OURS.has(single(word)) || OTHER_SALES.test(word) || CUT_OF_MEAT.test(word);
/** "Cinammon", "crosant": spelled as the list has it, before the kit asks whether each word is one it knows. */
const spelled = (left: string) => left.replace(/[a-z]{3,}/g, (w) => (ours(w) || known(w) ? w : (SAME[single(w)] ?? ((w.length > 5 && mean(w, false).means.join(" ")) || w))));

/** The words of a request that aren't plain searching or ordering ("the bagels have to go"). */
export function strange(left: string): string[] {
  const near = (part: string) => {
    const f = lookUp(part, parse(part));
    return part.includes(PACK_WORD) || f.matches.length + f.closest.length > 0 || f.sheet !== undefined || f.other !== undefined || f.unlisted === true || f.sheets !== undefined;
  };
  const text = spelled(left);
  return unsureWords(text, ours, splitOrder(text, { names: NAMES }), near);
}

/** `10", 14 cut` is printed as one pack, so its comma doesn't end anything. */
const CUT = /(\d ?(?:["”″]|in\b|inch(?:es)?\b)) ?, ?(\d+ ?cut\b)/gi;

/** Manners at either end never change the answer. "No thanks" is a no. */
const POLITE = new RegExp(`^\\s*(?:(?:hi|hello|hey|${MANNERS})\\b[\\s,!.:]*)+(?=\\S)|(?:(?<!\\b(?:no|not|nah|nope|yes|maybe|open|closed|out|off|is|are|it|you)[,.]?\\s*)\\b(?:${MANNERS}|hi|hello|hey)\\b[\\s,!.;]*)+$`, "gi");

/** Who it's written to: "hi sales,", "attn sales desk:", "to whom it may concern", "morning boss". At the end: "thanks team", ", sir". */
const DESK = "(?:the )?(?:(?:idi|sales|orders?|ordering)(?: (?:team|desk|dept|department|office|rep|staff|folks|people|guys))?|team|desk|(?:everyone|everybody|all|folks|guys) at idi|sir(?: (?:or|and|/) ?ma['’]?am)?|ma['’]?am|madam|boss|po(?!\\s*(?:no\\b|num|#|:|\\d)))";
const GREET = "(?:good (?:morning|afternoon|evening|day)|morning|afternoon|hafa adai|hi|hello|hey|yo|gm|dear|attn|attention)";
const TO_WHOM = new RegExp(`^\\s*(?:to whom (?:it|this) may concern\\b[\\s,:;.!–—-]*|${GREET}[\\s,:.!]+(?:there[\\s,]+)?${DESK}\\b(?!['’]s\\b)[\\s,:;.!–—-]*|(?:to|for) ${DESK}\\s*[,:;.!\\n–—-]+\\s*|(?!po\\b)${DESK}\\s*[,:;!\\n–—]+\\s*)(?=\\S)`, "i");
const TO_THEM = new RegExp(`(\\b(?:${MANNERS})[\\s,]+|[,.!?;]\\s*)${DESK}[\\s,.!;?]*$`, "i");

/** Who it's for: "Order for Harmon Industrial Park:", "Tsubaki Tower needs". Only a name with a kind of place in it: "order for cronuts:" is what they want. */
const A_PLACE = /\b(?:hotel|resort|regency|tower|park|beach|plaza|mall|center|centre|school|church|parish|cafe|café|restaurant|grill|diner|deli|bistro|bakery|kitchen|catering|club|hospital|base|store|mart|market|guam|tumon|tamuning|hagatna|agana|dededo|barrigada|harmon|yigo|mangilao)\b/i;
const FOR_WHOM = /^\s*(?:(?:(?:here(?:['’]?s| is) (?:the |our |an )?|sending (?:the |our |an |in )?|new |placing (?:the |our |an )?|this is (?:the |our |an )?)?(?:order|request|re-?order) (?:for|from)|for|from) ([a-z'’&. -]{3,50}?)\s*[:\n–—]+\s*|((?:the |we at )?[a-z'’&. -]{3,50}?) (?:needs?|wants?|would like|is ordering|orders)\s+)(?=\S)/i;
const aPlace = (all: string, a?: string, b?: string) => {
  const name = a ?? b ?? "";
  const plain_ = name.replace(/\b(?:bakery|le)\b/gi, " ");
  return A_PLACE.test(name) && !NO_WORD.test(name) && wordsOf(plain_).every((w) => !NEGATION.test(w) && mean(w, false).means.length === 0 && !aFood(single(w)) && !OTHER_BREADS.has(single(w))) ? "" : all;
};

/** Whether these words could only be somebody's name: nothing in them is a food, a "no" or a thing on the list. */
const isAName = (name: string) => !NO_WORD.test(name) && !dietRequest(name) && wordsOf(name).every((w) => !NEGATION.test(w) && (/^(?:bakery|le)$/.test(w) || (mean(w, false).means.length === 0 && !aFood(single(w)) && !GOODS.has(single(w)) && !OTHER_BREADS.has(single(w)))));
/** "Order for Monday:" says nothing about what's in it. "Bagel order:" does. */
const heading = (text: string) => {
  const rest = withoutHeading(text);
  return parse(text.slice(0, text.length - rest.length)).parts.flat().some((t) => t.means.length > 0) ? text : rest;
};

/** Only things on this list, with nothing beside them but amounts and filler: "2 cs plain bagels", never "bagels for me". */
const onlyItems = (words: string) => {
  const { parts, bans, unread } = parse(words);
  const tokens = parts.flat();
  return !unread && bans.length === 0 && tokens.some((t) => t.means.some(food) || branded(t)) && tokens.every((t) => t.means.length > 0 || FILLER.has(t.word)) && listed_(tokens).length > 0;
};
/** Only things a kitchen orders, whether they're on this list or not. */
const onlyGoods = (words: string) => {
  const list = parse(words);
  if (list.unread || list.bans.length > 0) return false;
  const tokens = list.parts.flat();
  const good = (t: Token) => t.means.length > 0 || OTHER_BREADS.has(single(t.word)) || aFood(single(t.word)) || GOODS.has(single(t.word));
  return (tokens.some((t) => t.means.some(food) || branded(t) || aFood(single(t.word)) || (t.means.length === 0 && good(t)))) && tokens.every((t) => good(t) || FILLER.has(t.word));
};
const absent = (words: string) => wordsOf(words).map(single).find((w) => OTHER_BREADS.has(w));
const namesBread = (words: string) => absent(words) !== undefined || /\b(?:dough|batter)s?\b/i.test(words) || names_(words).some((t) => t.means.some(food));
const NOT_THESE = /(^|[\s,;.(–—-]+)(?:(?:but|and|please|pls) )*\b(no|not|minus|except|hold|skip|without|w\/o) (?:the |any )?([a-z][a-z' -]*?(?:(?:,? (?:n?or) |, ?(?:n?or) )[a-z][a-z' -]*?)*)\)?(?=\s*(?:$|[;.!?\n]|,(?!\s*(?!(?:no|not|but|please|pls|thanks?|thx|also|need|send|just|only)\b)[a-z])|(?:and|but|please|pls|thanks?|thx)\b))/gi;
/**
 * "White bread, wheat bread, no rye": a kind of bread that isn't on this list, left out beside ones that are. Gives the request without it.
 * Rye by itself, beside pastries or beside one bagel, may well be about what they can eat, and that stays a question.
 * So does "no rye, white bread": the "no" may cover both.
 */
function notHere(text: string): { text: string; names: string[] } | undefined {
  if (ALLERGY.test(text)) return undefined;
  const names: string[] = [];
  const rest = text.replace(NOT_THESE, (all, _: string, no: string, what: string) => {
    const each = what.split(/\s*(?:,|\bn?or\b)\s*/i).filter(Boolean);
    const breads = each.map((w) => (absent(w) && wordsOf(w).every((x) => OTHER_BREADS.has(single(x)) || /^(?:breads?|loa(?:f|ves)|buns?|rolls?)$/.test(x)) ? absent(w) : undefined));
    if (breads.length === 0 || breads.includes(undefined)) return all;
    if (breads.includes("rye") && !/\brye (?:bread|loa(?:f|ves)|buns?|rolls?)\b/i.test(what)) {
      const others = parse(text.replace(NOT_THESE, " , ")).parts.flatMap(things).map(listed_);
      const all_ = (kinds: string[]) => others.length > 0 && others.every((list) => list.length > 0 && list.every((k) => kinds.some((kind) => k.kinds.has(kind))));
      if (/^w/i.test(no) || !(all_(["bread"]) || (others.length > 1 && all_(["bread", "bagel"])))) return all;
    }
    names.push(...(breads as string[]));
    return "";
  });
  const left = rest.replace(/^[\s,;.–—-]+/, "");
  return names.length > 0 && names_(left).length > 0 ? { text: left, names: [...new Set(names)] } : undefined;
}
/** "Sliced bread, not wheat" is about the loaves. */
const loaves = (text: string) => (/\b(?:no|not|except|but)\b[^,;.]*\bwheat\b/i.test(text) ? text.replace(/\bsliced (?:sandwich )?breads?\b/gi, "loaves").replace(/\bwhole[ -]?wheat\b/gi, "wheat") : text);

/** The rows for the item they named, only as the closest: the list doesn't say the rest. Nothing, when a row does print one of those words. */
function asCloseAs(found: Found, about: string[], text: string): Found | undefined {
  const rows = [...found.matches, ...found.closest];
  if (found.need || found.unsure || found.browse || found.sheets || (rows.length === 0 && !found.unlisted)) return undefined;
  const prints = (b: Bread, w: string) => new RegExp(`\\b${single(w)}(?! dog)`, "i").test(`${b.name} ${b.size ?? ""} ${b.pack}`);
  if (about.some((w) => rows.some((b) => prints(b, w)))) return undefined;
  // "Donuts, no icing": the frosted ones may well have it.
  const iced = about.some((w) => /^(?:icing|iced|frosting|glazed?)$/.test(w)) ? rows.filter((b) => ICED.test(b.name)) : [];
  const closest = rows.filter((b) => !iced.includes(b));
  return closest.length === 0 && !found.unlisted ? undefined : { ...found, matches: [], closest, all: false, clear: false, maybe: [...found.maybe, ...iced], unsaid: notSaid(about), absent: absent(text) };
}
/** "About icing", "what's sliced", "the size in inches". */
const notSaid = (words: string[]) => {
  const things = words.filter((w) => TOPPINGS.has(w));
  const looks = words.filter((w) => !TOPPINGS.has(w) && w !== "inches");
  const or = (list: string[]) => new Intl.ListFormat("en-US", { type: "disjunction" }).format(list);
  return or([things.length > 0 ? `about ${or(things)}` : "", looks.length > 0 ? `what’s ${or(looks)}` : "", words.includes("inches") ? "the size in inches" : ""].filter(Boolean));
};
const SIZE_WORDS = "\\d+(?:\\.\\d+)? ?-?(?:inch(?:es)?|in\\b|[\"”″]|oz\\b|ounces?)";
const SIZES = new RegExp(`(?:,? ?(?:but )?\\b(?:no|not|without) (?:the )?)?${SIZE_WORDS}|,? ?(?:but )?\\bnot (?:the )?\\d+\\b`, "gi");
const SIZES_SAID = new RegExp(SIZE_WORDS, "i");
const LENGTH = /\d ?-?(?:["”″]|in(?:ch(?:es)?)?\b)/i;
/** "Burger buns, 4 inch not 5": no bun here has a size in inches, so those rows are only close. */
function noSuchSize(text: string, found: Found): Found {
  const rows = [...found.matches, ...found.closest];
  const said = parse(text).bans.some((b) => b.sizes.some((m) => LENGTH.test(m.raw ?? "")));
  return !said || found.need || found.unsure || rows.length === 0 || rows.some((b) => LENGTH.test(`${b.size ?? ""} ${b.pack}`)) ? found : { ...found, matches: [], closest: rows, all: false, clear: false, unsaid: notSaid(["inches"]) };
}

const mannerless = (typed: string) => typed.replace(TO_WHOM, "").replace(TO_THEM, "$1").replace(POLITE, "");
/** "No buns, just hot dog buns": the second is one kind of the first, so it's all they want. When both name the same things there's nothing to tell them apart by. */
function justOneKind(typed: string): Found | undefined {
  const [, no, yes] = /^\s*(?:no|not) ([^,;.!?\n]+?)\s*[,;.]\s*(?:just|only) (?:the |some )?([^,;.!?\n]+?)[\s.,;!]*$/i.exec(mannerless(typed)) ?? [];
  if (!no || !yes || NO_WORD.test(yes) || /\b(?:and|or)\b|&/i.test(`${no} ${yes}`)) return undefined;
  const [refused, wanted] = [readAll(no), readAll(yes)];
  if (refused.need || wanted.need || wanted.unsure) return undefined;
  const out = [...refused.matches, ...refused.closest];
  const nothing: Found = { ...wanted, typed, matches: [], closest: [], all: false, clear: false, missed: [], maybe: [], sheet: undefined, sheets: undefined, need: "order" };
  // "No hot dog buns, just frankfurter buns"
  if (wanted.matches.length === 0) return wanted.closest.some((b) => refused.matches.includes(b)) ? nothing : undefined;
  if (!wanted.matches.every((b) => out.includes(b))) return undefined;
  // "No loaf, just sliced bread"
  return refused.matches.every((b) => wanted.matches.includes(b)) ? nothing : { ...wanted, typed, closest: wanted.closest.filter((b) => out.includes(b)) };
}
/** "Hot dog buns, not hot dogs": the buns, named in full. */
function bunsOnly(typed: string): Found | undefined {
  const rest = noMeat(typed);
  if (rest === typed || ALLERGY.test(typed)) return undefined;
  const found = readAll(rest);
  return found.need || found.unsure ? undefined : { ...found, typed };
}
/** Foods that are never in a bread's name, and aren't a diet on their own. Pork can be. */
const MEATS = /^(?:chicken|poultry|turkey|beef|duck|lamb|shrimp|prawns?|fish|crab|squid|salmon|tuna)$/;
/** "2 cs bagels, no chicken", "bagels, no milk this week": a no on something else they buy. The bagels stay, as the closest we have. */
function besideNo(typed: string): Found | undefined {
  const [, order, food, time] = /^(.*[a-z\d])\s*[,;.]\s*(?:and |but )?no (?:more )?([a-z]+)( (?:for )?(?:this (?:week|time|order|month)|today))?[\s.,;!]*$/is.exec(mannerless(typed)) ?? [];
  if (!order || !food || ALLERGY.test(typed) || NO_WORD.test(order) || /\b(?:halal|kosher|vegan|vegetarian|free)\b/i.test(typed)) return undefined;
  const w = single(food.toLowerCase());
  if (LEAVE_OUT.has(w) || names_(food).length > 0 || !(MEATS.test(w) || (time && KIT_FOODS.has(w)))) return undefined;
  const rest = readAll(order);
  if (rest.need || rest.unsure || rest.matches.length + rest.closest.length === 0) return undefined;
  return { ...rest, typed, matches: [], closest: [...rest.matches, ...rest.closest], all: false, clear: false };
}

/** The whole search. When a sentence isn't a plain one, it says so instead of guessing, and the page lists nothing until they ask. */
/** Every word printed on a row and on its group, so "past" is on the way to Pastries. */
const lettersOf = (text: string) => text.normalize("NFD").toLowerCase().replace(/[\u0300-\u036f'’‘`]/g, "").split(/[^a-z0-9]+/).filter(Boolean);
const ROW_WORDS = BREADS.map((bread) => ({ bread, words: lettersOf(`${bread.brand} ${bread.name} ${bread.group} ${under(bread).join(" ")}`).filter((w) => w !== "and") }));
const LEADS_IN = /^(?:\d+|cs|cases?|boxes|of|send|want|get|order|me|us|can|could|please|pls|hi|hello)$/;
/** The rows a name is on its way to: each word is on the row, and the last may be only its beginning. "Plain b", "2 cs blueberry muf". */
function begins(typed: string): Bread[] {
  const words = lettersOf(typed.replace(/\bplain cr?o?i?s?s?a?n?$/i, "butter croissant")).filter((w) => w !== "and");
  while (words.length > 1 && (LEADS_IN.test(words[0] as string) || FILLER.has(words[0] as string))) words.shift();
  const last = words.pop();
  if (!last) return [];
  return ROW_WORDS.filter((p) => words.every((w) => p.words.some((x) => x === w || single(x) === single(w))) && p.words.some((x) => x.startsWith(last) || single(x) === single(last))).map((p) => p.bread);
}
const leavesOut = (typed: string) => NO_WORD.test(typed) || saysNo(typed, NAMES);
const listing = (typed: string, matches: Bread[]): Found => ({ typed, matches, all: false, clear: true, several: false, closest: [], byName: false, maybe: [], need: false, missed: [] });
const answered = (f: Found) => !f.need && !f.unsure && !f.other && !f.absent && !f.unlisted && !f.unsaid && !f.notHere && (f.matches.length + f.closest.length > 0 || f.sheet !== undefined || f.sheets !== undefined || f.browse === true || f.help !== undefined);
/** What to show while they're still typing. Null is neither rows nor a "we couldn't": the page waits. A "no" never gets a guess. */
function partwayThrough(typed: string, found: Found): Found | null {
  if (leavesOut(typed) || found.need === "leave") return answered(found) ? found : null;
  const begun = begins(typed);
  if (answered(found)) {
    // "Everything" is also the start of a bagel.
    if (found.browse && begun.length > 0) return listing(typed, begun);
    if (found.browse || found.help || found.sheets) return found;
    const more = begun.filter((b) => !found.matches.includes(b) && !found.closest.includes(b));
    // One line above the rows, whatever the letter, and always a way to ask.
    const matches = found.matches.length > 0 ? found.matches : begun;
    return { ...found, all: found.all && found.matches.length === 0 && begun.length === 0, clear: matches.length > 0, matches, closest: [...found.closest.filter((b) => !matches.includes(b)), ...more.filter((b) => !matches.includes(b))] };
  }
  if (begun.length > 0) return listing(typed, begun);
  // "2 cs plain bagels, 1 cs blueberry m": the first line stays while they type the next.
  const [, first, next] = /^(.*(?:[,;\n]|\band\b))\s*(.*)$/is.exec(typed) ?? [];
  const before = first && find(first.replace(/(?:[,;\s]|\band\b)+$/i, ""));
  if (before && answered(before)) return { ...before, typed, missed: [], several: true, matches: [...new Set([...before.matches, ...(next ? begins(next) : [])])] };
  return found.unsure === "last" ? { ...(found.offer ?? found), typed, unsure: undefined } : null;
}
const NOT_IN = /\b(?:no|not in|without|w\/o) (?:any |the )?(trays?|boxe?s?|pkgs?|packages?)\b(?! (?:of|on|for|with|around)\b)/i;
/** "Swedish horns, no trays": a row whose pack is printed that way goes out. The others print no container, so they stay. */
function unpackedIn(found: Found): Found {
  const said = NOT_IN.exec(found.typed)?.[1]?.toLowerCase();
  if (!said || found.need || found.unsure) return found;
  const way = said.startsWith("tray") ? /\btrays?\b/i : said.startsWith("box") ? /\bbox(?:es)?\b/i : /\b(?:pkgs?|packages?)\b/i;
  const stays = (b: Bread) => !way.test(`${b.size ?? ""} ${b.pack}`);
  const [matches, closest] = [found.matches.filter(stays), found.closest.filter(stays)];
  if (matches.length + closest.length === found.matches.length + found.closest.length) return found;
  if (matches.length + closest.length === 0) return { ...found, matches, closest, all: false, clear: false, missed: [], maybe: [], need: "order" };
  return { ...found, matches, closest, all: false, clear: matches.length > 0, without: [...(found.without ?? []), said] };
}
/** "Hot dog buns, not hot dogs" turns down the meat. "Buns, no hot dog" is still about the buns. */
const MEAT_TOO = /[\s,;.(]*\b(?:and |but )?(?:no|not|without|w\/o|skip|minus|don['’]?t (?:need|want)|do not (?:need|want)) (?:the |any |actual |real )?(?:hot ?dogs?|franks?|frankfurters?|wieners?|sausages?|hamburgers?|burgers?|(?:hamburger |burger )?(?:patty|patties|meat))(?: meat| patty| patties| themselves)?\b\)?(?! ?(?:buns?|rolls?|bread)\b)/i;
const noMeat = (typed: string) => {
  const rest = typed.replace(MEAT_TOO, "");
  return /\b(?:hot ?dog|hamburger|burger) buns?\b/i.test(rest) ? rest : typed;
};
/** "Muffin batter, no muffins": the baked ones, not the batter they named first. */
const noBaked = (typed: string, b: Bread) => {
  const [made, kind] = /batter$/i.test(b.name) ? ["muffin batter", "muffin"] : /dough/i.test(b.name) ? ["croissant dough", "croissant"] : [];
  if (!made || !new RegExp(`\\b${made}`, "i").test(typed)) return typed;
  return typed.replace(new RegExp(`(\\b(?:no|not|without|skip|leave out|minus|nix|hold|cancel|drop|except) (?:[a-z]+ ){1,3}?)(?:and|or) ${kind}s?\\b(?! ?(?:batter|dough))`, "gi"), "$1").replace(new RegExp(`\\b(?:no|not|without|skip|leave out|minus|nix|hold|cancel|drop|except) (?:the |any |baked )*(?:([a-z]+) )?${kind}s?\\b(?! ?(?:batter|dough))`, "gi"), (no, which?: string) => (which && b.name.toLowerCase().includes(which.toLowerCase()) && !new RegExp(`\\b${which} ${made}`, "i").test(typed) ? no : ""));
};
const callsIt = (typed: string, b: Bread) => typed.toLowerCase().split(/[^a-z]+/).some((w) => OWN_WORD.test(w) && lettersOf(b.name).some((own) => single(own) === single(w)));
/** Whether they said no to something this row prints. The group isn't passed: "Bread and buns" is over every loaf. */
const refusedRow = (typed: string, b: Bread, typing = false) => saidNo(sameWords(plainOne(noMeat(noBaked(typed, b)))), [b.brand, b.name, b.size, b.pack, ...(callsIt(typed, b) ? [] : under(b))].filter(Boolean).join(" "), typing);
/** The kit's last check, over every row and sheet about to show. It only takes away. With nothing left, their own words go to Sales. */
function lastly(found: Found, typing = false): Found {
  const stays = (b: Bread) => !refusedRow(found.typed, b, typing);
  const sheetStays = (id: SheetId) => !saidNo(found.typed, SHEETS.find((s) => s.id === id)?.name ?? "", typing);
  const [matches, closest] = [found.matches.filter(stays), found.closest.filter(stays)];
  const sheet = found.sheet && sheetStays(found.sheet) ? found.sheet : undefined;
  const sheets = found.sheets?.filter(sheetStays);
  const offer = found.offer && lastly({ ...found.offer, typed: found.typed }, typing);
  const checked = { ...found, matches, closest, sheet, sheets: sheets?.length ? sheets : undefined, offer: offer && offer.matches.length + offer.closest.length > 0 ? offer : undefined };
  const before = found.matches.length + found.closest.length + (found.sheet ? 1 : 0) + (found.sheets?.length ?? 0);
  const after = matches.length + closest.length + (sheet ? 1 : 0) + (sheets?.length ?? 0);
  if (after === before) return checked;
  if (after === 0 && !found.need && !found.unsure) return { ...checked, all: false, clear: false, several: false, missed: [], maybe: [], need: "order" };
  return { ...checked, all: false, clear: found.clear && matches.length > 0 };
}
const plainly = (typed: string) => rephrased(typed, onlyGoods, onlyItems, (words) => names_(words).length > 0 || onlyGoods(words));
/** How the reader of what follows a "no" tells things apart. */
const READS = {
  goods: onlyGoods,
  listed: onlyItems,
  kind: (words: string) => parse(words).parts.flat().filter((t) => !t.not && t.means.some(isKindWord)).map((t) => AS_WRITTEN[t.word] ?? t.word).join(" "),
  bare: (words: string) => onlyItems(words) && names_(words).every((t) => t.means.some(isKindWord)),
  // Milk, nuts and eggs may be about what they can eat, and that stays a question.
  left: (words: string) => unpacked(`muffins, no ${words}`) === `muffins, no ${words}` && (onlyGoods(words) || names_(words).some((t) => t.means.some((m) => FLAVORS.has(m) || BRAND_WORDS.has(m)))) && !names_(words).some((t) => t.means.some((m) => NEVER_BY_NAME.has(m))) && dietRequest(`no ${words}`, { names: NAMES, isFood: (w) => LEAVE_OUT.has(w) }) === null,
};
const spoken = (typed: string): AfterNo => {
  const text = shorthand(oneName(typed), onlyGoods);
  return ALLERGY.test(text) ? { text } : afterNo(text, READS);
};
/** `pick` is their answer, when what follows a "no" could be read two ways. */
export function find(typed: string, pick?: Pick): Found {
  const { text, either } = spoken(typed);
  if (!either || pick) return reading(typed, either && pick ? either[pick] : text);
  // Until they say, only what's there both ways is listed.
  const [found, without] = [reading(typed, text), reading(typed, either.no)];
  if (found.unsure || found.need === "diet" || found.need === "order") return found;
  const both = (list: Bread[]) => list.filter((b) => without.matches.includes(b) || without.closest.includes(b));
  const [matches, closest] = [both(found.matches), both(found.closest)];
  return { ...found, matches, closest, need: false, all: false, clear: found.clear && matches.length > 0, either: either.words };
}
/** "No hoagie rolls" and nothing else: they didn't ask for one, so there's nothing to look for. */
const ONLY_NO = /^\W*(?:no more|no|not|without|skip|cancel|hold|drop) (?:the |any )?([a-z][a-z' -]*)[\s.!]*$/i;
function reading(typed: string, text: string): Found {
  const out = ONLY_NO.exec(mannerless(text))?.[1] ?? "";
  if (out && absent(out) && names_(out).every((t) => t.means.some((m) => BROAD.has(m) || FORMS.has(m) || m === "bun")) && READS.left(out)) return { typed, matches: [], all: false, several: false, closest: [], byName: false, maybe: [], need: "leave", missed: [] };
  const said = plainly(text);
  const found = said === typed ? found_(typed) : theirWords(typed, lastly({ ...found_(said), typed }));
  return onlyThis(said, casesFirst(typed, unreadLines(said, found)));
}
/** Whether one line of the order asks for just this: "2 butter croissants, 1 rice" is exact about the croissant. */
export function namedThere(typed: string, name: string): boolean {
  const { text, either } = spoken(typed);
  return plainly(either?.yes ?? text).split(/[,;\n]|\b(?:and|plus)\b|&/i).some((line) => {
    if (!line.trim()) return false;
    const found = found_(line.trim());
    return (found.all || found.clear) && found.matches.some((b) => b.name === name);
  });
}
/** Whether they turn down what's in a sheet's picture, so it has no place beside the search. */
export const noPicture = (typed: string, id: SheetId, pick?: Pick): boolean => saidNo(typed, SHEETS.find((s) => s.id === id)?.picture ?? "") || (id === "lechef" && noPastry(typed, pick));
/** The croissant stands for every pastry. */
function noPastry(typed: string, pick?: Pick): boolean {
  const said = shorthand(typed, onlyGoods);
  // "Bagels, no croi" is on its way there.
  const begun = /[a-z]{2,}$/i.exec(said)?.[0].toLowerCase();
  const onItsWay = begun !== undefined && ["croissants", "pastries"].some((w) => w.startsWith(begun));
  if (!leavesOut(said)) return false;
  if (!onItsWay && !parse(said).parts.concat(parse(said).bans.map((b) => b.tokens)).flat().some((t) => t.means.some((m) => /^(?:croissant|pastry|lechef)$/.test(m) || (t.start && /^(?:croissant|pastr)/.test(m))))) return false;
  const found = find(typed, pick);
  return ![...found.matches, ...found.closest].some((b) => / croissant$/i.test(b.name));
}
/** Said back the way they wrote it: "petite", not "mini". */
function theirWords(typed: string, found: Found): Found {
  const small = SMALL.exec(typed)?.[0].toLowerCase();
  const back = (w: string) => (small ? w.replace(/\bmini\b/, small) : w);
  return { ...found, missed: found.missed.map(back), without: found.without?.map(back), offer: found.offer && { ...found.offer, typed, read: undefined } };
}
/** "3 flibbers" in an order: a line with nothing on it we know is named, not dropped. */
const NO_LINE = new RegExp(`^(?:${NOT_A_LINE})\\b`, "i");
const AN_ADDRESS = /\b(?:dr|drive|st|street|rd|road|ave|avenue|blvd|boulevard|hwy|highway|ln|lane|way|court|plaza|building|bldg|floor|suite)$|\bmarine corps\b/i;
function unreadLines(said: string, found: Found): Found {
  if (found.need || found.unsure || found.matches.length + found.closest.length === 0) return found;
  const lost = said
    .split(/[,;\n]|\band\b(?= \d)/)
    .map((line) => /^\s*(\d{1,3} (?:(?:cs|cases?|boxe?s?) (?:of )?)?([a-z][a-z' -]{2,30}))\s*[.!]*\s*$/i.exec(line))
    .filter((line) => line !== null)
    .filter(([, line = "", what = ""]) => !NO_LINE.test(what) && !AN_ADDRESS.test(what) && !NO_WORD.test(what) && names_(what).length === 0 && !found.missed.some((m) => m.includes(what)) && wordsOf(what).every((w) => !known(w) && !FILLER.has(w) && !NOT_GOODS.test(w)) && line.length > 0)
    .map(([, line = ""]) => line);
  if (lost.length === 0) return found;
  return { ...found, missed: [...found.missed, ...lost], all: false, clear: false, several: true, matches: [], closest: [...found.matches, ...found.closest] };
}
/** "Hot dog buns, 6 pack only": no other pack will do, not even as the closest. "Bagels, plan ones only": we can't tell which, so none. */
function onlyThis(said: string, found: Found): Found {
  if (found.need || found.unsure || found.several || found.matches.length + found.closest.length === 0) return found;
  const none: Found = { ...found, matches: [], closest: [], all: false, clear: false, missed: [], maybe: [], sheet: undefined, sheets: undefined, need: "order" };
  const [, before, after] = /(\d[\d./]*[ -]?(?:to an? )?[a-z"]+)(?: (?:ones?|size|packs?|cases?))?(?: [a-z][a-z' ]{2,30}?)? only\b|\b(?:only|just)(?: the| in| in the)? (\d[\d./]*[ -]?[a-z"]+)/i.exec(said) ?? [];
  const sizes = read(before ?? after ?? "").found.filter((m) => m.type === "size");
  if (sizes.length > 0) {
    const fits_ = (b: Bread) => sizes.every((m) => within(printed(b.size, b.pack), m));
    const [matches, closest] = [found.matches.filter(fits_), found.closest.filter(fits_)];
    return matches.length + closest.length > 0 ? { ...found, matches, closest } : none;
  }
  const [, one, other, last] = /\b([a-z]+) ones? only\b|\b(?:only|just) (?:the )?([a-z]+) ones?\b|,\s*(?:the )?([a-z]+) only\s*[.!]*$/i.exec(said) ?? [];
  const word = (one ?? other ?? last)?.toLowerCase();
  // "Plan ones only" has a letter missing.
  const slip = word !== undefined && word.length > 3 && [...FLAVOR_WORDS].some((w) => w.length === word.length + 1 && [...w].some((_, i) => w.slice(0, i) + w.slice(i + 1) === word)) && names_(word).length === 0;
  if (slip) return none;
  if (!word || known(word) || FILLER.has(word) || NOT_GOODS.test(word) || WEEKDAY.test(word) || PLACES.has(word) || PLACES.has(single(word)) || names_(word).length > 0 || /^(?:pick\w*|deliver\w*|cash|these|those|this|that|times?|baked|finished|guam|saipan|rota|tinian|majuro)$/.test(word)) return found;
  return none;
}
/** "Croissants, 72 per case": the rows that print that count come first. */
function casesFirst(typed: string, found: Found): Found {
  const n = /(?<![\d.])(\d{1,3}) ?(?:ct |ea |pcs? |pieces? )?(?:per|\/|to a|in a|a) ?(?:case|cs)\b/i.exec(typed)?.[1];
  if (!n || NO_WORD.test(typed)) return found;
  const has72 = (b: Bread) => new RegExp(`(?<![\\d.])${n} (?:ea|ct|count|pkg|trays|boxes|cut|pcs|/)`).test(b.pack);
  const first = (rows: Bread[]) => [...rows.filter(has72), ...rows.filter((b) => !has72(b))];
  return { ...found, matches: first(found.matches), closest: first(found.closest) };
}
function found_(typed: string): Found {
  // "No donuts, just powdered": the powdered ones are donuts, so the check reads only what they do want.
  const one = justOneKind(typed);
  if (one) return { ...lastly({ ...one, typed: typed.replace(/^.*?[,;.]\s*(?=(?:just|only)\b)/is, "") }), typed };
  return lastly(search_(typed));
}
/** What to show while they're still typing, after the same last check. */
export function midway(typed: string, found: Found = find(typed)): Found | null {
  // Which of two readings they meant is asked once they've stopped.
  const partway = partwayThrough(typed, { ...found, either: undefined });
  return partway && lastly(partway, true);
}
function search_(typed: string): Found {
  const found = unpackedIn(bunsOnly(typed) ?? besideNo(typed) ?? readAll(typed));
  // "Blueberry bag" is halfway to a bagel. "Ham" alone is ham.
  const another = found.other !== undefined && !/\w\s+\w/.test(typed.trim());
  if (found.need === "diet" || found.need === "leave" || answered(found) || another || found.absent || found.unlisted || found.unsaid || found.notHere || leavesOut(typed)) return found;
  const begun = begins(typed);
  return begun.length > 0 ? listing(typed, begun) : found;
}
function readAll(typed: string): Found {
  // Who's writing and where it goes are never part of the order. "Order from Rota" has no amount, and is about the island.
  // "-Joe, thanks" is signed the same as "-Joe".
  const told = typed.replace(POLITE, (manners, at: number) => (at === 0 ? manners : "")).replace(/[\s,;]+$/, "");
  const signed = signature(told);
  const order = whoAndWhere(signed && isAName(signed.replace(/[^\p{L}\d]+/gu, " ").trim()) ? told.slice(0, told.length - signed.length) : told, isAName);
  const body = order === told ? typed : order;
  // The kit takes "ex. hot" for "extra hot".
  const low = body.toLowerCase().replace(/\bex\.? (?=hot ?dog)/g, "except ");
  // "Bagels? Not today. Muffins." reads as "bagels not today".
  const fixed = spellNo(longWay(low, onlyGoods, onlyItems).replace(/(?<=[a-z])\s*\?+\s*(?=not (?:today|tonight|this (?:time|week|month|order)) ?(?:$|[,;.!\n]))/g, " "));
  // "All ex. croissants": the kit's own spelling of "except", before that full stop can end a sentence.
  const own = (fixed === body.toLowerCase() ? body : fixed).replace(WHO_ASKS, (all, name?: string) => (!name || (/^\s*\p{Lu}/u.test(typed) && !NOT_WHO.test(name) && isAName(name)) ? "" : all)).replace(CUT, "$1 $2").replace(/,? right(?= ?\?)/gi, "")
    .replace(/^\s*(?:(?:i|we)(?:['’]?(?:m|re)| am| are)? )?not sure (?:if|whether)\b/i, "do you know if")
    // "Do they come iced or nah?"
    .replace(/,? or (?:nah|naw|not|no|nope)\s*\??\s*$/i, " ?");
  const bare = (words: string) => words.replace(TO_WHOM, "").replace(TO_THEM, "$1").replace(POLITE, "").replace(TO_WHOM, "").replace(FOR_WHOM, aPlace);
  // "Muffins next month, bagels today": there, "today" is more than manners.
  const now = LATER.test(own) ? bare(own.replace(/\b(?:(?:for )?today|this time)\b/gi, "right now")) : "";
  const change = (words: string) => changes(words, onlyItems, onlyGoods);
  const all_ = unpacked(now && change(now) !== now ? now : bare(own));
  const breads = notHere(all_.replace(SIGN_OFF, ""));
  const said = breads?.text ?? all_;
  // "Frozen dough" isn't the Freeze sheet, and the list doesn't print "frozen" on any dough.
  const thaw = said.replace(/\bfrozen (?=(?:[a-z]+ ){0,3}?(?:dough|batter)s?\b)/gi, "");
  // "Croissants, not the frozen dough" is about the dough.
  const colder = !/\b(?:no|not|without|w\/o|minus|except|skip|but)\b[^,;.]*\bfrozen\b/i.test(said);
  if (thaw !== said && !colder) return { ...readAll(typed.replace(/\bfrozen /gi, "")), typed };
  const described = thaw !== said ? { text: thaw, about: ["frozen"] } : details(said, [...TOPPINGS, ...LOOKS], namesBread);
  // "6 inch hoagies, not 8": there's none here of any size.
  const how = described.about.length === 0 && absent(said) && NO_WORD.test(said) && names_(said.replace(SIZES, " ")).length === 0 ? { text: said.replace(SIZES, " ").trim(), about: SIZES_SAID.test(said) ? ["inches"] : [] } : described;
  const tidied = (words: string) => change(loaves(restOf(sameUnit(words))));
  const request = (words: string) => sentences(clarify(heading(tidied(words))));
  if (how.about.length > 0) {
    const text = request(how.text);
    const plainly = asCloseAs(lastCheck(text, search(text, tidied(how.text))), how.about, how.text);
    if (plainly && !trouble(typed)) return { ...plainly, typed };
  }
  const text = request(said);
  const found = noSuchSize(text, lastCheck(text, search(text, tidied(said) === said && said === bare(own) ? own.replace(POLITE, (manners, at: number) => (at === 0 ? manners : "")) : tidied(said))));
  if (trouble(typed)) return { typed, matches: [], all: false, several: false, closest: [], byName: false, maybe: [], need: false, missed: [], help: /\b(?:invoices?|billing|bills?|statements?|payments?|accounting|accounts?)\b/i.test(typed) ? "accounts" : "contact" };
  // Whatever was tidied for reading, the question that opens is what they typed.
  // Joined to read it as one word; said back as they wrote it.
  if (/\b(?:do|dough)[ -]?nuts\b/i.test(typed)) found.without = found.without?.map((w) => w.replace(/\bdonut$/, "donuts"));
  const wheat = found.without?.includes("wheat") === true;
  return { ...found, typed, wheat, notHere: found.matches.length + found.closest.length > 0 ? breads?.names : undefined, byName: found.byName || wheat, without: found.without?.map((w) => (w === "wheat" ? WHEAT : theirUnit(typed, w === "oat" && /\boatmeal\b/i.test(typed) ? "oatmeal" : w))), order: ordering(text), offer: found.offer && { ...found.offer, typed } };
}
/** White bread is wheat too, so only the loaf with the word in its name is said to be left out. */
const WHEAT = "Honey wheat loaf";
/** "No 72 ea" is read as a count, and said back in their unit. Without one, it's the unit on the row. */
const theirUnit = (typed: string, out: string) => {
  const n = /^(\d+) (?:ct|count)$/.exec(out)?.[1];
  if (!n) return out;
  const theirs = new RegExp(`(?<![\\d.])${n}[ -]?(?:ct|counts?|ea|each|pcs?|pieces?|pkgs?|packs?|pks?|trays?|boxes|cut)\\b`, "i").exec(typed)?.[0];
  const pack = new RegExp(`\\b(?:packs?|box(?:es)?|cases?|bags?) of ${n}\\b|(?<![\\d.])${n} ?(?:per|to an?|in an?|/) ?(?:case|cs|box|pack|bag)\\b`, "i").exec(typed)?.[0].toLowerCase();
  if (!theirs && pack) return pack;
  const row = LIST.map((k) => new RegExp(`(?<![\\d.])${n} (?:ea|ct|count|pkg|trays|boxes|cut|pcs)\\b`).exec(`${k.bread.size ?? ""} ${k.bread.pack}`)?.[0]).find(Boolean);
  return theirs?.replace(/(\d)-?(?=[a-z])/i, "$1 ").toLowerCase() ?? row ?? out;
};
/** An amount, or a verb of ordering that isn't in a question: "shelf life of muffins", "how do I order bagels" and "how many brownies in a case" order nothing. */
const ordering = (text: string) => (!/\bhow many\b/i.test(text) && parse(text).measures.some((m) => m.type === "amount" || m.type === "number")) || (/\b(?:need|want|send|order|bring|reorder|restock|deliver)\b/i.test(text) && !/\?|\b(?:what|which|how|when|where|who|do|does|is|are|can i|could i)\b/i.test(text));

const CLAUSE = /[,;.!?\n]+(?!\d)|\b(?:but|though|although|however|instead|just|only|and)\b/i;
const NO_WORD = /\b(?:no|not|none|never|zilch|nada|nil|nix|without|w\/o|minus|except|dont|don['’]t|doesnt|doesn['’]t|cant|can['’]t|wont|won['’]t|skip|omit|avoid|cancel|remove|drop)\b/i;
/** The things a piece of the request names. */
const names_ = (text: string) => parse(text.replace(NO_WORD, " ")).parts.flat().filter((t) => t.means.length > 0);
/** Whether a row is what those words name. With a food in them they have to fit together; flavors count one by one. */
const namedBy = (b: Bread, tokens: Token[]) => {
  const k = LIST.find((x) => x.bread === b) as Known;
  return tokens.length > 0 && (tokens.some((t) => t.means.some((m) => KIND_WORDS.has(m))) ? tokens.every((t) => has(k, t)) : tokens.some((t) => says(k, t)));
};

/** Cuts words into the things they name: a food word ends one, unless the next words are the rest of a row's name. */
function things(tokens: Token[]): Token[][] {
  const out: Token[][] = [[]];
  tokens.forEach((t, i) => {
    if (t.means.length === 0 && !(single(t.word) in IMPLIES)) return;
    const now = out[out.length - 1] as Token[];
    now.push(t);
    const next = tokens[i + 1];
    if (t.means.some((m) => KIND_WORDS.has(m)) && next && next.means.length > 0 && !LIST.some((k) => [...now, next].every((x) => has(k, x)))) out.push([]);
  });
  return out.filter((o) => o.length > 0);
}
/** Everything that comes after a "no", up to a clear new order, and everything that doesn't. Read from the whole text, apart from `parse`. */
export function sides(typed: string): { no: Token[][]; yes: Token[][] } {
  const { found, words } = read(typed);
  const list = wordsOf(packed(limits(found, words)).replace(TERMS, " "));
  const token = (w: string): Token => ({ word: w, ...(NEGATION.test(w) || marked(w) >= 0 ? { means: [] } : mean(w, false)) });
  const no: Token[][] = [];
  const yes: Token[][] = [[]];
  let mode = "";
  let out: Token[] = [];
  let joint = "";
  const pieces = atJoints(list);
  for (const [n, piece] of pieces.entries()) {
    if (n > 0) joint = piece.shift() ?? "";
    const has_ = piece.findIndex((w) => NEGATION.test(w));
    const until = (words_: string[]) => words_.filter((w) => marked(w) < 0);
    const lead = has_ < 0 ? piece : piece.slice(0, has_);
    // "1 case cinnamon rolls 2 cases cookies" is two things with only an amount between them.
    const nextItem = () => lead.findIndex((w, i) => found[marked(w)]?.type === "amount" && lead.slice(0, i).some((x) => token(x).means.length > 0));
    if (mode === "") for (let i = nextItem(); i > 0; i = nextItem()) yes.push(until(lead.splice(0, i)).map(token));
    if (lead.length > 0) {
      const tokens = until(lead).map(token);
      // "Muffins no batter and croissants no dough": with a "no" of its own it's a new thing, the same as in `parse`.
      const go = mode === "" ? "new" : carries({ joint, words: until(piece), tokens, amount: lead.some((w) => found[marked(w)]?.type === "amount"), sized: lead.some((w) => found[marked(w)]?.type === "size"), asked: yes, out, except: /^(?:allbut|except)$/.test(mode), series: inSeries([piece, ...pieces.slice(n + 1)]), comma: afterComma(typed, piece) });
      if (go === "new") {
        yes.push(tokens);
        mode = "";
      } else {
        no.push(tokens);
        out.push(...tokens);
      }
    }
    if (has_ >= 0) {
      const rest = piece.slice(has_ + 1);
      mode = piece[has_] ?? "";
      const stop = rest.findIndex((w, i) => i > 0 && (STARTS.test(w) || found[marked(w)]?.type === "amount"));
      out = until(rest.slice(0, stop < 0 ? undefined : stop)).map(token);
      no.push([...out]);
      if (stop >= 0) yes.push(until(rest.slice(stop)).map(token));
    }
  }
  return { no: no.flatMap(things), yes: yes.map((p) => p.filter((t) => t.means.length > 0)).filter((p) => p.length > 0) };
}

/** The sizes and counts after a "no", read from the digits alone, apart from `refuses`. "No more than 4 oz" is a limit, and not here. */
const SIZE_SAID = /(?<![\d.$#])(\d+(?:\.\d+)?)[ -]?(oz|ounces?|lbs?|pounds?|g|grams?|in|inch(?:es)?|["”″]|cm|mm|gal|cs|cases?|dozen|doz|dz)?(?![a-z\d])/gi;
const LIMIT_SAID = /\b(?:more|less|over|under|above|below|than|bigger|larger|smaller|least|most|up to|between|until|before|after)\b/i;
function sizesOut(pieces: string[], own: boolean): ((b: Bread) => boolean)[] {
  return pieces.flatMap((piece) => {
    const at = piece.search(NO_WORD);
    const after = piece.slice(at);
    if (at < 0 || LIMIT_SAID.test(after)) return [];
    const sizes = [...after.matchAll(SIZE_SAID)].map((m) => ({ n: Number(m[1]), each: /^\s*counts?\b/i.test(after.slice(m.index + m[0].length)), unit: (m[2] ?? "").toLowerCase().slice(0, 2).replace("po", "lb").replace("ou", "oz").replace(/["”″]/, "in") }));
    // "No bagels 2 cases muffins": how many they want, not a size.
    if (sizes.length === 0 || sizes.some(({ unit }) => /^(?:c[as]|do|dz)$/.test(unit))) return [];
    const named = names_(own ? piece : after);
    return [
      (b: Bread) => {
        const k = LIST.find((x) => x.bread === b) as Known;
        const says_ = (n: number, unit: string, each: boolean) => (unit === "" ? (each ? k.each : k.counts).has(n) : [...`${b.size ?? ""} ${b.pack ?? ""}`.matchAll(SIZE_SAID)].some((m) => Number(m[1]) === n && (m[2] ?? "").toLowerCase().slice(0, 2).replace(/["”″]/, "in") === unit));
        return named.every((t) => has(k, t)) && sizes.every(({ n, unit, each }) => says_(n, unit, each));
      },
    ];
  });
}

/** Before anything is drawn: with a row on it that comes after a "no", the reading is wrong, so nothing is listed. */
function lastCheck(typed: string, found: Found): Found {
  if (found.browse || found.need || !(NO_WORD.test(typed) || wordsOf(typed).some((w) => NEGATION.test(w)))) return found;
  const { no, yes } = sides(typed);
  const pieces = items(typed).flatMap((p) => p.split(CLAUSE)).filter((p) => /[a-z]/i.test(p));
  // "Bagels no blueberry and scones no chocolate": every item has its own "no", so the blueberry there is a bagel.
  const refusing = pieces.filter((p) => NO_WORD.test(p)).map((p) => ({ kind: names_(p.slice(0, p.search(NO_WORD))).filter((t) => t.means.some(food)), out: names_(p.slice(p.search(NO_WORD))) }));
  const own = refusing.filter(({ kind, out }) => kind.length > 0 && out.length > 0).length > 1;
  const is = (a: Token, b: Token) => a.means.join() === b.means.join();
  if (own) for (const out of no) out.push(...(refusing.find((p) => p.kind.length > 0 && out.every((t) => p.out.some((o) => is(o, t))))?.kind ?? []).filter((t) => !out.some((o) => is(o, t))));
  no.push(...pieces.filter((p) => NO_WORD.test(p) && NO_WORD.test(wordsOf(p).join(" ")) && saysNo(p, NAMES)).map((p) => names_(own ? p : p.slice(p.search(NO_WORD)))));
  // "Chocolate muffins, cookies with no chocolate chip": the muffin was asked for, and it isn't chocolate chip.
  const sizes = sizesOut(pieces, own);
  const wrong = (b: Bread) =>
    sizes.some((out) => out(b)) ||
    no.some((out) => {
      const wanted_ = (want: Token[]) => {
        const same = out.filter((t) => want.some((w) => w.means.join() === t.means.join())).length;
        return same === out.length || (same > 0 && !out.every((t) => has(LIST.find((k) => k.bread === b) as Known, t)));
      };
      return namedBy(b, out) && !yes.some((want) => namedBy(b, want) && (wanted_(want) || byWholeName(LIST.find((k) => k.bread === b) as Known, [want], out) || stillRaw(LIST.find((k) => k.bread === b) as Known, [want], out)));
    });
  const kept = found.offer && [...found.offer.matches, ...found.offer.closest].some(wrong) ? undefined : found.offer;
  // "Chocolate muffins, and cookies with no chocolate chip": a chocolate chip batter near the muffins isn't what they asked for anyway.
  const near = found.matches.length > 0 ? found.closest.filter((b) => !wrong(b)) : found.closest;
  if (![...found.matches, ...near].some(wrong)) return { ...found, closest: near, offer: kept };
  return { ...found, matches: [], closest: [], unsure: "yes", all: false, clear: false, several: false, missed: [], maybe: [], sheet: undefined, offer: kept };
}

/** Whether a question they wrote is about another item or sheet than the one they tapped: "make that 2 cases of plain bagels only", from the croissant. */
export function namesAnother(typed: string, tapped: string): boolean {
  const asked_ = find(typed);
  // They tapped it, so of two readings it's the one that has it.
  const found = asked_.either ? find(typed, "yes") : asked_;
  const bread = BREADS.find((b) => b.name === tapped);
  if (!bread) {
    const asked = found.sheets ?? (found.sheet && found.named ? [found.sheet] : []);
    const sheet = SHEETS.find((s) => s.name === tapped);
    if (!sheet) return false;
    if (asked.length > 0) return !asked.includes(sheet.id);
    if (found.sheet === sheet.id || found.help === "sheets") return false;
    return offTopic(typed, found) || (!ON_BAKERY.has(sheet.id) && !found.unsure && found.matches.length > 0);
  }
  if (refusedRow(typed, bread) || turnsAway(typed, bread.name, [bread.brand, bread.name, bread.size, bread.pack].filter(Boolean).join(" "))) return true;
  if (!found.unsure && (found.matches.includes(bread) || found.closest.includes(bread))) return false;
  const { no, yes } = sides(sentences(clarify(typed)));
  const goods = (part: Token[]) => part.some((t) => t.means.some((m) => food(m) && !/^(?:pack|sheet)$/.test(m)));
  const wants = yes.filter((want) => goods(want) && listed_(want).length > 0);
  if (wants.some((want) => namedBy(bread, want))) return false;
  return no.some((out) => goods(out) && namedBy(bread, out)) || wants.length > 0 || offTopic(typed, found);
}
/** "How do I open an account?", "never mind, do you have rice instead?". "Can I pick this up Friday?" and "what does it cost?" are still about the item. */
const MOVED_ON = /\b(?:chang(?:ed|ing) (?:my|our) minds?|never ?mind|forget (?:it|that|this|about)|scratch that|instead(?! of)|actually,? (?:no|not)|different question|something else|another (?:question|thing))\b/i;
const THE_ITEM = /\b(?:this|these|them|they|it|its|one|ones|each)\b/i;
/** A question about the business. "For Friday", "the price please", "call me" and "do you deliver to Saipan?" can all be about the item. */
const asksUs = (typed: string, help: Help) =>
  help === "hours" ? /\b(?:hours|open|close[ds]?|closing)\b/i.test(typed) : help === "sheets" ? /\bsheets?\b/i.test(typed) : help === "contact" ? !/\b(?:call|email|text|contact|reach) (?:me|us)\b/i.test(typed) : help !== "islands";
function offTopic(typed: string, found: Found): boolean {
  const rest = typed.replace(/\b(?:forget|scratch|drop|cancel) (?:it|that|this|them|these)\b|\bis (?:this|it) (?=the\b|idi\b)/gi, "");
  const else_ = found.other !== undefined || (found.sheet !== undefined && !ON_BAKERY.has(found.sheet)) || (found.help !== undefined && asksUs(typed, found.help));
  if (else_) return MOVED_ON.test(typed) || !THE_ITEM.test(rest);
  return MOVED_ON.test(typed);
}
const ON_BAKERY = new Set<SheetId>(["lechef", "snack"]);

/** A word we don't know that only says who or where it's for: "croissants for my cousin's shindig". */
const aside = (piece: string, word: string) => {
  const m = new RegExp(`\\b(?:for|at|from|by)\\b((?:\\s+[^\\s]+){0,3}?)\\s+${word}`, "i").exec(piece.replace(/['’]/g, ""));
  return m !== null && names_(m[1] ?? "").length === 0;
};
/** "Croissants, kill the almond": a verb nobody here knows, with something of ours after it, may well be a no. */
function oddVerb(piece: string): string[] {
  const [, verb = "", rest = ""] = /^\W*(?:(?:and|but|please|pls|so)\s+)*([a-z]{3,}) (?:the|any|all|our|my|that|those|these) (.+)$/is.exec(piece) ?? [];
  const w = verb.toLowerCase();
  const asked = w === "" || names_(rest).length === 0 || known(w) || STARTS.test(w) || /^(?:hold|keep)$/.test(w) || NO_WORD.test(w) || parse(piece).bans.length > 0 || mean(w, false).means.length > 0;
  return asked || unsureWords(`${w} the item`, (x) => x === "item", [`${w} the item`], () => true).length === 0 ? [] : [w];
}
/**
 * What can be shown of a sentence that wasn't plain: the pieces that were, without anything named beside a word we don't know.
 * "Cookies all kinds, peanut butter is the exception" offers the other cookies; "ixnay on the muffins" offers nothing.
 */
function offer(typed: string): Found | undefined {
  // "We got scones by accident": they have it, and didn't mean to.
  if (/\bby (?:accident|mistake)\b/i.test(typed)) return undefined;
  const parts = splitOrder(typed, { names: NAMES });
  const holds = (part: string) => names_(part).length > 0 || parse(part).measures.some((m) => LIST.some((k) => fits(k, m)));
  // The kit's reading first: only the items of the order that are plain on their own.
  const plain_ = partsToShow(parts, holds);
  if (plain_.length === 0) return undefined;
  const odd = parts.filter((p) => !plain_.includes(p) && holds(p));
  const fine: string[] = [];
  for (const piece of plain_.flatMap((p) => p.split(CLAUSE)).filter((p) => /[a-z]/i.test(p))) (oddVerb(piece).length === 0 && strange(parse(piece).left).every((w) => aside(piece, w)) ? fine : odd).push(piece);
  // "Leave the bear claw & the raisin snails": what follows a piece we can't read may go with it, unless it starts an order of its own.
  const goesWith = (piece: string) => {
    const at = typed.indexOf(piece);
    const before = typed.slice(0, Math.max(at, 0));
    const last = odd.find((p) => before.trimEnd().replace(/(?:[\s,;/&+]|\b(?:and|or)\b)+$/i, "").endsWith(p.trim()));
    const first = wordsOf(piece).filter((w) => !/^(?:the|some|any|a|an|please|then|also)$/.test(w));
    return last !== undefined && names_(last).length > 0 && !STARTS.test(first[0] ?? "") && !first.some((w) => AGAIN.test(w)) && !/^\W*\d/.test(piece);
  };
  for (let next = fine.findIndex(goesWith); next >= 0; next = fine.findIndex(goesWith)) odd.push(...fine.splice(next, 1));
  if (fine.length === 0 || (odd.length === 0 && strange(parse(typed).left).some((w) => !aside(typed, w)))) return undefined;
  // "Muffins and scones. The last one can walk the plank."
  if (odd.some((p) => names_(p).length === 0 && /\b(?:it|its|that|thats|this|them|they|those|these|ones?|all|both|none|everything|rest|last|first|other|same|latter|former)\b/i.test(p))) return undefined;
  const found = match(fine.join("; "));
  const out = odd.map(names_);
  const sizes = odd.flatMap((p) => parse(p).measures);
  const whole = parse(typed);
  const only = onlyThese(whole.parts, whole.joints);
  const keep = (list: Bread[]) => list.filter((b) => (!only || only.allows(LIST.find((k) => k.bread === b) as Known)) && !sizes.some((m) => fits(LIST.find((k) => k.bread === b) as Known, m)) && !out.some((tokens) => namedBy(b, tokens) || tokens.some((t) => !t.means.some((m) => KIND_WORDS.has(m)) && says(LIST.find((k) => k.bread === b) as Known, t))));
  const [matches, closest] = [keep(found.matches), keep(found.closest)];
  if (found.need || found.browse || matches.length + closest.length === 0) return undefined;
  const words = fine.flatMap((p) => parse(p).parts.map((part) => part.filter((t) => !t.not && t.means.length > 0).map((t) => AS_WRITTEN[t.word] ?? t.word).join(" "))).filter(Boolean);
  const read = [...new Set(words)];
  return { ...found, typed, matches: [], closest: [...matches, ...closest], all: false, clear: false, missed: [], read: read.length < 4 ? read : undefined };
}
/** Joined to read it as one word; said back the way it's written. */
const AS_WRITTEN: Record<string, string> = { hotdog: "hot dog", newyork: "New York", lechef: "Le Chef", naturesown: "Nature’s Own", tastykake: "Tastykake", wonder: "Wonder", svenhard: "Svenhard’s" };

/** A full stop ends an item the way a comma does: "2 cases croissants no blueberry. 1 case bagels." "Oz." and "lb." don't. */
const SENTENCE = /(?<=[a-z]{2}["')]?|\d)(?<!\b(?:oz|lbs?|cs|ct|pkgs?|ea|doz|dz|pcs?|approx|no|st|mr|mrs|ms|dr|jr|inc|min|max|qty))[.!]+\s+(?=[a-z\d])/gi;
/** "Bagels no blueberry. Croissants" is no blueberry, not no blueberry croissants. */
const NO_ENDS = /(\b(?:no|not|without|w\/o)\s+[^.!?;\n]*[a-z]{3})[.!]+\s+(?=[a-z])/gi;

const sentences = (text: string) => text.replace(SENTENCE, "; ").replace(NO_ENDS, "$1; ");

/** "Croissants, changed my mind. Muffins only": what came first may be off again. */
const CHANGED = /[a-z].*\b(?:changed? (?:my|our|his|her|their) minds?|second thoughts?|scratch that|correction)\b|[a-z], actually (?!\d|make\b|can\b|need\b)[a-z]/is;

/** `own` is their text before any "no" sign was put into words. */
function search(typed: string, own: string): Found {
  const found = match(typed);
  const rows = found.matches.length + found.closest.length > 0 || found.sheet !== undefined || found.sheets !== undefined;
  if (found.need || found.browse || (!rows && !found.other)) return found;
  if (BY_PLACE.test(own)) return { ...found, matches: [], closest: [], all: false, clear: false, missed: [], maybe: [], sheet: undefined, need: "order" };
  // Every word of "chese price list" is that sheet's name or a word for a price list.
  if (found.all && found.sheet && found.matches.length === 0) return found;
  const whole = parse(typed);
  const left = (whole.bans.length > 0 ? chunks(typed).map((c) => parse(c).left) : [whole.left]).join(" ; ");
  // A "no" made of signs that the word reader dropped: the kit reads their own text.
  if (whole.bans.length === 0 && !NO_WORD.test(own) && saysNo(own.replace(TERMS, "|"), NAMES)) return { ...found, matches: [], closest: [], all: false, clear: false, missed: [], maybe: [], sheet: undefined, need: "order" };
  let words = strange(/\?\s*$/.test(typed) ? `${left} ?` : left);
  if (words.length > 0 && whole.bans.length === 0 && !left.includes(PACK_WORD)) words = strange(own.toLowerCase());
  if (/(?!\p{Script=Latin})\p{L}/u.test(typed.replace(ASKS_JA, ""))) words.push("");
  words.push(...splitOrder(typed, { names: NAMES }).flatMap(oddVerb));
  if (CHANGED.test(typed) || /[a-z] ?\?+ *(?:not (?:today|now|yet|really|this|anymore)|nah|nope|no (?:thanks?|thank you|way))\b(?!,? (?:but )?(?:tomorrow|next|later|on \w+day|\w+day)\b)/i.test(typed)) words.push("");
  if (words.length === 0) return found;
  if (!rows) return { ...found, other: undefined };
  // The start of the last word is enough for the list, and it isn't a strange word until it's finished.
  const last = /[a-z]+$/i.exec(typed)?.[0].toLowerCase();
  if (last && mean(last, true).means.length > 0 && words.every((w) => w === last)) return found;
  return { ...found, unsure: last && words.every((w) => w === last) ? "last" : "yes", offer: offer(typed) };
}

/** One answer for an order read item by item. */
function together(typed: string, all: Found[]): Found {
  const first = <K extends "sheet" | "help" | "other">(k: K): Found[K] => all.find((f) => f[k] !== undefined)?.[k];
  const closest = [...new Set(all.flatMap((f) => [...f.matches, ...f.closest]))];
  const sheets = [...new Set(all.flatMap((f) => f.sheets ?? (f.sheet ? [f.sheet] : [])))];
  // An item with nothing on the list is named beside the rows, so the rest isn't "everything they asked for".
  const clear = closest.length > 0 && all.every((f) => f.clear || f.all || (f.matches.length + f.closest.length === 0 && !f.sheet && !f.other && !f.unlisted));
  const matches = clear ? [...new Set(all.flatMap((f) => f.matches))] : [];
  return {
    typed,
    matches,
    all: false,
    several: true,
    closest: closest.filter((b) => !matches.includes(b)),
    byName: all.some((f) => f.byName),
    maybe: [],
    need: false,
    missed: [],
    clear,
    without: [...new Set(all.flatMap((f) => f.without ?? []))],
    pickup: closest.length > 0 && all.some((f) => f.pickup || f.help === "hours"),
    sheet: sheets.length > 1 ? undefined : first("sheet"),
    sheets: sheets.length > 1 ? sheets : undefined,
    named: all.some((f) => f.named === true),
    help: closest.length > 0 ? undefined : first("help"),
    other: closest.length > 0 ? undefined : first("other"),
  };
}

const PACKED = /^(?:case|cs|box|bag|tray|pack|package|pkg|carton|ctn|pallet|sleeve|lb|pound|oz|ea|each|dozen|pc|piece)e?s?$/;
/** What can follow an amount without being an item: "3 cases asap", "2 boxes tomorrow". */
const NOT_GOODS = /^(?:asap|urgent\w*|today|tomorrow|tmrw|tonight|mornings?|afternoon|evening|noon|weeks?|weekly|months?|monthly|days?|daily|max|min|minimum|maximum|total|more|extra|again|maybe|possible|same|usual|pax|people|persons?|guests?|kids)$/;

/** What else a number can belong to: "room 5", "po 4471", "December 28". */
const A_NUMBER = /^(?:rooms?|suite|ste|unit|apt|bldg|building|table|gate|dock|bay|route|store|site|zone|lot|po|no|num|number|invoice|account|acct|order|ref|phone|ext|call|dial|jan\w*|feb\w*|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug\w*|sept?\w*|oct\w*|nov\w*|dec\w*|year|version|page|item|line|before|after|until|till|til|around|about|between|than|over|under|every)$/;

/** The items of an order that found no row, in their own words, so none is dropped silently. */
function missed(typed: string, shown: Bread[], sheets: SheetId[]): string[] {
  const known = (w: string) => KIT_FOODS.has(w) || aFood(single(w)) || OTHER_BREADS.has(single(w)) || GOODS.has(single(w)) || OTHER_SALES.test(w);
  const goods = (text: string) => {
    const last = /([a-z]+)[^a-z]*$/i.exec(text)?.[1]?.toLowerCase() ?? "";
    return known(last) && mean(last, false).means.length === 0;
  };
  // "Cookies and white rice" comes as one piece, and the rice is still an item.
  const pieces = splitOrder(typed, { names: NAMES }).flatMap((piece) => {
    const halves = piece.split(/\s+(?:and|or)\s+/i);
    return halves.some(goods) && halves.some((h) => names_(h).length > 0) ? halves : [piece];
  });
  if (pieces.length < 2) return [];
  const out = new Set(parse(typed).bans.flatMap((b) => b.tokens.flatMap((t) => t.means)));
  const tidy = (piece: string) => {
    const bare = piece.replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu, "").replace(/^(?:(?:can|could|may|i|we|you|get|have|send|need|want|would|like|also|and|plus|please|hi|hello)\s+)+(?=\S)/i, "");
    const short = bare.replace(/\s+(?:pls|plz|please|thanks|thank you|thx|po)$/i, "").replace(/(?<=[a-z]{3,}.*)\s+(?:for|by|to|at|before|on)\s.*$/i, "") || bare;
    if (/^\d/.test(short) || short.split(/\s+/).length < 4) return short;
    // Out of a longer sentence, only the food itself.
    const runs = short.split(/\s+/).reduce<string[][]>((all, w) => (known(w.toLowerCase().replace(/[^a-z]/g, "")) || DESCRIBE.has(w.toLowerCase()) ? (all[all.length - 1]?.push(w), all) : [...all, []]), [[]]);
    return runs.sort((a, b) => b.length - a.length)[0]?.join(" ") || short;
  };
  /** "3 cases ube" names a thing by its amount. "Any chance you got 2 cases today" doesn't. */
  const counted = (piece: string) => {
    const m = /^\W*((?:[a-z']+\s+)*?)(?:\d+|an?|one|two|three|four|five|six|ten|half|dozen)\b/i.exec(piece);
    return m !== null && (m[1] ?? "").toLowerCase().split(/\s+/).every((w) => !w || FILLER.has(w) || TALK.has(w) || ASKING.has(w) || LINKS.has(w));
  };
  // "Zeppole x5" at the end of a line of an order is an item too, whatever it is.
  const line = (piece: string) => {
    const [, words = ""] = /^\W*([a-z][a-z' -]*?)[\s:=x–—-]*\d{1,3} ?(?:x|cs|cases?|bx|box(?:es)?|bags?|trays?|packs?|pks?|dz|dozen|ea|pcs?)?\W*$/i.exec(piece) ?? [];
    const each = words.toLowerCase().split(/[\s-]+/).filter((w) => w.length > 1 && !FILLER.has(w) && !TALK.has(w) && !ASKING.has(w));
    // "Put us down for 2 cases" and "any chance you got 2 cases" name nothing.
    if (/\b(?:us|me|we|i|you|u|any|for|was|were|is|are|got|down|last|it|them|that|this)\b/i.test(words)) return false;
    return each.length > 0 && each.length < 5 && !each.every((w) => PACKED.test(w)) && !each.some((w) => WEEKDAY.test(w) || NOT_GOODS.test(w) || PLACES.has(single(w)) || A_NUMBER.test(w));
  };
  // Only foods and goods, or something with an amount. A greeting, a name or a question about pick-up isn't a missing item.
  const thing = (whole: string) => {
    const { measures, parts } = parse(whole.replace(/(?<=\w\s)\b(?:for|to|by|at|before)\b.*$/is, ""));
    const words = parts.flat().map((t) => t.word).filter((w) => !FILLER.has(w) && !TALK.has(w) && !ASKING.has(w));
    // "Box", left over from "12 pkg / box", is how something is packed.
    if (words.every((w) => PACKED.test(w))) return false;
    if (line(whole)) return true;
    return words.some(known) || (measures.some((m) => m.type === "amount") && counted(whole) && !words.some((w) => WEEKDAY.test(w) || NOT_GOODS.test(w)));
  };
  // "Milk (no almond)" still names milk.
  const asks = pieces.map((piece) => (NO_WORD.test(piece) ? piece.replace(/[\s([,;]*\b(?:no|not|without|w\/o|minus|except)\b.*$/is, "") : piece)).filter((piece) => /[a-z]/i.test(piece));
  return asks.filter((piece) => {
    if (!thing(piece)) return false;
    const p = parse(piece);
    // What they ruled out isn't missing.
    if (p.bans.length > 0 || p.parts.flat().some((t) => t.means.some((w) => out.has(w)))) return false;
    const words = p.parts.flat().filter((t) => !t.not && !FILLER.has(t.word) && !TALK.has(t.word) && !ASKING.has(t.word) && !NEGATION.test(t.word));
    if (words.length === 0 || p.unread ) return false;
    const f = lookUp(piece, p);
    return ![...f.matches, ...f.closest].some((b) => shown.includes(b)) && !(f.named && f.sheet && sheets.includes(f.sheet));
  }).map(tidy);
}

type Parsed = ReturnType<typeof parse>;

/** The sheet of prices those items are on, not a sheet of dough. */
const SHEET_OF = /\bpricesheet\b|\bpdf\b|(?<!\b(?:by|per|the|dough|pastry|puff|croissants?|baking|full|half) )\bsheets?(?: (?:please|pls|plz))?$/;
/** "Friday pickup" is part of an order. These ask when. */
const HOURS_QUESTION = /\b(?:hours?|what time|when|open(?:s|ing)?|closed?|closes|closing|holidays?|schedule|how (?:late|early))\b/;
/** The kinds a count can be of ("3 muffins"). */
const PLURAL = new Set("bagel muffin croissant donut cookie scone bun loaf batter brownie cheesecake".split(" "));
/**
 * Whether one named thing was found and nothing beside it changes what it is. "Bagels for Friday" is bagels;
 * "whole wheat bagels" and "bagel chips" aren't on the list, so what shows is only near.
 */
function settled(part: Token[], proper: Known[]): boolean {
  const thing = (t: Token | undefined) => t !== undefined && t.means.length > 0 && !t.not;
  const idle = (t: Token) => t.word === "" || FILLER.has(t.word) || TALK.has(t.word) || ASKING.has(t.word) || LINKS.has(t.word) || PLACES.has(single(t.word)) || WEEKDAY.test(t.word) || NOT_GOODS.test(t.word) || /^(?:pickup|deliver\w*|quotes?|order(?:ing)?|ok|okay|fine|back)$/.test(t.word);
  const goods = (t: Token) => [t.word, single(t.word)].some((w) => KIT_FOODS.has(w) || GOODS.has(w) || OTHER_BREADS.has(w) || OTHER_AFTER.has(w) || OTHER_SALES.test(w));
  if (!part.some(thing)) return !part.some((t) => !t.not && t.means.length === 0 && !idle(t) && goods(t));
  const last = part.reduce((at, t, i) => (thing(t) ? i : at), -1);
  // "Donut holes" and "mini bagels" are other things, so a word we don't know can't touch the item. "Bagels for the shindig" can stay.
  const touches = (i: number) => thing(part[i + 1]) || thing(part[i - 1]);
  const meant = (x: Token | undefined) => x !== undefined && x.not === true && (x.means.length > 0 || single(x.word) in IMPLIES);
  const unsaid = (t: Token, i: number) => {
    if (t.means.length > 0 || meant(t) || idle(t)) return true;
    // With nothing after it, the "no" was about a size.
    if (NEGATION.test(t.word) && !t.not) return part.slice(i + 1).every((x) => idle(x) && !x.not) || part.slice(i + 1).some(meant);
    if (t.not) return false;
    if (i > last && part.slice(last, i).some((x) => /^(?:for|to|at|by|from|before|with)$/.test(x.word))) return true;
    return !goods(t) && !DESCRIBE.has(t.word) && !CUTS.has(t.word) && !touches(i);
  };
  return proper.length > 0 && part.every(unsaid);
}

/** Still to be baked. */
const RAW = /dough|batter|^puff pastry/i;
/** "Ready to eat muffins", "only baked croissants". Asking whether something comes baked isn't this, and neither is "unbaked". */
const MADE = /\bready (?:to eat|made)\b|(?<!\b(?:not|un|half|par|be|or|is|are|it|they|get) )\bbaked\b(?! (?:or|from|by|in|at|off|here)\b)/;

/**
 * "Tastykake, powdered only": the "only" is about everything beside it, before or after, whatever the punctuation.
 * Gives the rows it allows and the parts it's about, or nothing when it names a thing of its own ("bagels only, croissants").
 */
const ONLY = /^(?:only|just)$/;
function onlyThese(parts: Token[][], joints: string[]): { allows: (k: Known) => boolean; rest: Token[][] } | undefined {
  const named = parts.map((p) => p.filter((t) => t.means.length > 0 && !t.not));
  const at = parts.findIndex((p, i) => p.some((t) => ONLY.test(t.word)) && (named[i] ?? []).length > 0);
  if (at < 0 || parts.length < 2) return undefined;
  // "Plain and everything only" is both of them.
  const span = new Set([at]);
  const narrow = (i: number) => (named[i] ?? []).length > 0 && !(named[i] ?? []).some((t) => t.means.some(isKindWord));
  if (narrow(at)) {
    for (let i = at; i > 0 && /^(?:and|or)$/.test(joints[i] ?? "") && narrow(i - 1); i -= 1) span.add(i - 1);
    for (let i = at + 1; i < parts.length && /^(?:and|or)$/.test(joints[i] ?? "") && narrow(i); i += 1) span.add(i);
  }
  const allows = (k: Known) => [...span].some((i) => (named[i] ?? []).every((t) => has(k, t)));
  const others = parts.filter((_, i) => !span.has(i));
  const about = (p: Token[]) => p.filter((t) => t.means.length > 0 && !t.not);
  if (!others.some((p) => about(p).length > 0 && LIST.some((k) => allows(k) && about(p).every((t) => has(k, t))))) return undefined;
  // What's left has nothing for a part that no allowed row fits.
  return { allows, rest: others.filter((p) => about(p).length === 0 || LIST.some((k) => allows(k) && about(p).every((t) => has(k, t)))) };
}

function lookUp(typed: string, { measures, text, parts: every, bans, loose, again, joints, counted }: Parsed, all = false): Found {
  const only = onlyThese(every, joints);
  const parts = only ? only.rest : every;
  const tokens = parts.flat();
  const unmade = /\bunbaked\b|\bready to bake\b/.test(text);
  const made = MADE.test(text) && !tokens.some((t) => /^(?:dough|batter)/.test(t.word));
  const bounds = measures.filter((m) => m.limit);
  const wants = parts.map((p) => p.filter((t) => !t.not));
  const pool = LIST.filter((k) => (!only || only.allows(k)) && !ruledOut(k, bans.filter((b) => b.sizes.length > 0 || (!byWholeName(k, wants, b.tokens) && !stillRaw(k, wants, b.tokens)))) && (all || !mayHave(k, bans)) && !(made && RAW.test(k.bread.name)) && !(unmade && !RAW.test(k.bread.name)) && bounds.every((m) => fits(k, m)));
  const sizes = measures.filter((m) => m.type === "size");
  const amounts = measures.filter((m) => m.type === "amount");
  const numbers = measures.filter((m) => m.type === "number");
  const catalogue = /\b(?:catalog|catalogue|brochure|pricesheet|price|prices)\b/.test(text);
  const named = tokens.some((t) => t.means.length > 0 && !t.not);
  // "10 trays" alone is a size to look up; "10 trays of bagels" is how many to send.
  const packs = amounts.filter((m) => /(?:pkg|ea|tray)$/.test(m.keys[0] ?? ""));
  const alone = sizes.length === 0 && !named ? [...amounts, ...numbers] : [];

  let proper: Known[] = [];
  let rest: Known[] = [];
  let whole = true;
  /** The rows each named thing is, when every one was found and nothing beside it says otherwise. */
  let sure: Known[] = [];
  // "Bagels, milk" isn't bagel milk, so what was between them stays between them.
  const spaced: Token[] = parts.flatMap((p, i) => (i === 0 ? p : [{ word: "", means: [] }, ...p]));
  const joined = rows(pool, spaced, sizes.length > 0 ? sizes : [], numbers);
  // "Breakfast claw and Swedish horns" is two items, and one variety pack of both. All three are worth seeing.
  const asOne = (k: Known) => !k.name.includes(" and ") || /\b(?:variety|pack|packs)\b/.test(text);
  // "10 inch cheesecake and 2.7 oz cookies" is two kinds, and the Oreo cookie cheesecake is only one of them.
  const ownKinds = parts.map((p) => p.filter((t) => strong(t) && t.means.some((m) => PLURAL.has(m)))).filter((p) => p.length > 0);
  // "Need danish; need claws" is two orders, though one row is both.
  const apart = (text.match(/\bneed\b/g)?.length ?? 0) > 1 && parts.filter((p) => p.some((t) => !t.not && t.means.some(isKindWord))).length > 1;
  const everything = parts.length > 1 && !again && !apart && pool.some((k) => asOne(k) && (ownKinds.length < 2 || ownKinds.flat().every((t) => isKind(k, t))) && tokens.filter((t) => t.means.length > 0 && !t.not).every((t) => has(k, t)));
  if (parts.length < 2 || (everything && joined.proper.length + joined.rest.length > 0)) ({ proper, rest, plain: whole } = joined);
  else {
    const split = parts.map((p) => rows(pool, p, parts.length > 1 ? [] : sizes, []));
    rest = split.flatMap((s) => [...s.proper, ...s.rest]);
    whole = false;
    if (parts.every((p, i) => settled(p, split[i]?.proper ?? [])) && sizes.every((m) => rest.some((k) => fits(k, m)))) sure = split.flatMap((s) => s.proper);
  }
  if (whole || joined.proper.length > 0) if (parts.length < 2 || everything) sure = settled(spaced, proper) ? proper : [];
  if (alone.length > 0 && tokens.every((t) => TALK.has(t.word) || FILLER.has(t.word))) proper = pool.filter((k) => alone.every((m) => fits(k, m) || (m.type === "number" && k.digits.has(m.keys[0] ?? ""))));

  // Four packs are printed "10 trays / case" and the like.
  const trays = !named && proper.length === 0 && /^trays?$/.test(tokens.filter((t) => !FILLER.has(t.word) && !TALK.has(t.word)).map((t) => t.word).join(" "));
  if (trays) proper = pool.filter((k) => /\btrays?\b/.test(k.bread.pack));

  const strongs = [...proper, ...rest].length > 0 && tokens.some((t) => strong(t) || branded(t) || t.means.some((m) => FORMS.has(m)));
  const found_ = [...proper, ...rest].length > 0;
  const kin = !found_ ? tokens.map((t) => KIN[single(t.word)]).filter((k) => k !== undefined) : [];
  if (kin.length > 0) rest = pool.filter((k) => kin.some((w) => k.kinds.has(w)));

  // "Tastykake 12 pkg", "72 ea croissant": a count that's printed as somebody's pack says which row they mean.
  if (parts.length < 2 && packs.some((m) => [...proper, ...rest].some((k) => fits(k, m)))) [proper, rest] = [proper, rest].map((l) => l.filter((k) => packs.every((m) => fits(k, m)))) as [Known[], Known[]];

  const extra = again || numbers.length > 0 || measures.some((m) => m.type === "date") || (loose.length > 0 && !everything);
  // Foods that aren't breads: a sheet that covers them, or Sales. In a longer sentence, the first one it can tell.
  const foods = found_ || strongs ? undefined : foodsIn(parts);
  const inText = strongs || foods ? undefined : OTHER_SALES.exec(text)?.[0];
  const covered = inText && !found_ ? FOODS.get(single(inText.split(" ").pop() ?? "")) : undefined;
  const other = foods ? (foods.sheets.length === 0 && foods.rest.length > 0 ? new Intl.ListFormat("en-US").format(foods.rest) : undefined) : covered ? undefined : inText;
  // "Price sheet for loaves": the sheet those brands are printed on.
  const about = SHEET_OF.test(text) && strongs && amounts.length === 0 && parts.some((p) => p.some((t) => t.means.length > 0 && !t.not) && p.some((t) => /^(?:pricesheet|sheets?|pdf)$/.test(t.word))) ? new Set([...proper, ...rest].map((k) => ON_SNACK.test(k.bread.brand))) : new Set<boolean>();
  const byBrand = about.size === 1 && !/\b(?:lechef|snacks?)\b/.test(text) ? (about.has(true) ? "snack" : "lechef") : undefined;
  // "Bread and pastry price list": they're on two sheets.
  const both = about.size === 2 && (parts.length > 1 || !/\bbreads?\b/.test(text));
  // "15x23 sheets" are dough. A price sheet has no size.
  const laid = sizes.length > 0 && /\bsheets?\b/.test(text) && !/\b(?:pricesheet|prices?|pdf|lists?)\b/.test(text);
  // Two of them named, "cheese and produce sheets", is for `sheetsFor`.
  const own = laid || amounts.length > 0 ? undefined : ownSheet(parts.map((p) => p.filter((t) => !t.not).map((t) => t.word).join(" ")).filter(Boolean).join(" and "));
  const several_ = laid || own ? undefined : sheetsFor(parts, counted, bans);
  const sheets: SheetId[] | undefined = several_ && several_.sheets.length > 1 ? several_.sheets : foods && foods.sheets.length > 1 && !own ? foods.sheets : both && !own ? ["lechef", "snack"] : undefined;
  const beside = several_ && several_.others.length > 0 ? several_.sheets[0] : undefined;
  // The group on this page, not the sheet: "snack packs without raisins".
  const group = bans.length > 0 && /\bsnack packs?\b/.test(text) && !DOC.test(text);
  const guess = group ? undefined : own ?? (beside && !sheets ? beside : other || sheets || laid ? undefined : (byBrand ?? covered ?? foods?.sheets[0] ?? sheetFor(text, tokens, strongs, only !== undefined)));
  const sheet = bans.some((ban) => ban.sheet === guess) ? undefined : guess;
  const doc = own !== undefined || (!laid && DOC.test(text));
  // "The produce price sheet, and 2 cases of bagels": the bagels are still an order.
  if ((sheet && doc) || sheets || beside) [proper, rest] = [[], several_ ? several_.others.flatMap((p) => { const r = rows(pool, p, [], []); return [...r.proper, ...r.rest]; }) : []];
  const sheetOnly = (own !== undefined && sheet === own) || (sheet !== undefined && doc && tokens.every((t) => FILLER.has(t.word) || /^(?:pricesheet|sheet|list)$/.test(single(t.word)) || SHEET_NAMES.some(([, re]) => re.test(t.word))));
  const found = proper.length + rest.length > 0;

  // "Turkey for Thanksgiving" and "price of eggs" are about the food.
  const day = !strongs && !sheet && !other && (HOLIDAY.test(text) || (tokens.some((t) => WEEKDAY.test(t.word)) && tokens.every((t) => WEEKDAY.test(t.word) || TALK.has(t.word) || FILLER.has(t.word))) || /^\s*(?:12\/(?:24|25|31)|1\/1)\s*$/.test(typed) || (measures.length > 0 && measures.every((m) => m.type === "date") && tokens.every((t) => TALK.has(t.word) || FILLER.has(t.word))));
  const help = HELP.find(([, re]) => re.test(text))?.[0] ?? (day ? "hours" : undefined) ?? (!found && catalogue && !other ? "sheets" : undefined);
  const exact = whole && !extra;
  const all_ = (exact || own !== undefined) && !only && (proper.length > 0 || sheetOnly) && !/[$@]/.test(typed) && (sheetOnly || trays || tokens.every((t) => t.means.length > 0 || FILLER.has(t.word)));
  const clear = !all_ && found && !sheet && !other && sure.length > 0;
  /** Whether leaving that out took a row away. "We left it out" is only said when it did. */
  const asked = new Set(tokens.flatMap((t) => (t.not ? [] : t.means.filter(food))));
  const near = (ban: Ban) => LIST.some((k) => ruledOut(k, [ban]) && (asked.size === 0 || [...asked].some((m) => k.kinds.has(m) || k.says.has(m))));
  const raw = (ban: Ban) => ban.tokens.length === 1 && /^(?:batter|dough)/.test(ban.tokens[0]?.word ?? "");
  // "Muffins, nothing raw" leaves out the batter; no dough here is a muffin's.
  const dropped = (ban: Ban) => near(ban) || (hasKind(ban) && LIST.some((k) => ruledOut(k, [ban])) && !(raw(ban) && bans.some((b, i) => b !== ban && (near(b) || !raw(b) || i < bans.indexOf(ban)))));
  const named_ = tokens.filter((t) => strong(t) && t.means.some((m) => PLURAL.has(m)));
  const hours = help === "hours" && (!found || HOURS_QUESTION.test(text));
  return {
    typed,
    matches: clear ? uniq(sure) : exact ? uniq(proper) : [],
    all: all_,
    clear,
    without: clear ? [...new Set(bans.filter(dropped).map((ban) => [...ban.sizes.map((m) => (m.raw ?? "").replace(/(\d)(?=(?:oz|lbs?|ct|ea|pkgs?|pks?|in)\b)/i, "$1 ")), ...ban.tokens.filter((t) => (t.means.length > 0 || single(t.word) in IMPLIES)).map(saidAs)].filter((w, i, all) => all.indexOf(w) === i).join(" ")))].filter(Boolean) : undefined,
    kind: named_.length === 1 && heads(tokens) === 1 ? named_[0]?.means.find((m) => PLURAL.has(m) && sure.every((k) => k.kinds.has(m))) : undefined,
    pickup: help === "hours" && !hours,
    unlisted: !found && !sheet && !help && !other && tokens.some((t) => !t.not && OTHER_BREADS.has(single(t.word))),
    several: found && !everything && (again || parts.filter((p) => p.some((t) => t.means.length > 0 && !t.not)).length > 1 || heads(tokens) > 1),
    closest: uniq(exact ? rest : [...proper, ...rest]).filter((b) => !(clear ? sure : exact ? proper : []).some((k) => k.bread === b)),
    sheet,
    named: sheet !== undefined && doc,
    sheets,
    help: sheets ? undefined : help === "hours" ? (hours ? help : undefined) : !strongs && !sheet ? help : undefined,
    other: help ? undefined : other,
    byName: found && bans.some((ban) => !hasKind(ban) && ban.tokens.some((t) => LEAVE_OUT.has(single(t.word)) || t.means.some((m) => LEAVE_OUT.has(m)) || single(t.word) in IMPLIES)),
    maybe: [],
    need: false,
    missed: foods && foods.sheets.length > 0 ? foods.rest : [],
  };
}
