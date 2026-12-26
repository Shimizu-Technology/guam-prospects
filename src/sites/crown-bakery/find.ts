import { searchItems } from "../../kit/search";
import { custom, pages, type Item, type Page } from "./menu";
import { SIZES } from "./sizes";

/** What a search turned up. Only `found` is counted: those are the thing asked for. */
export interface Found {
  /** Called this, or sold in this kind or size. */
  found: Item[];
  /** Made with it: the word is in the recipe, not the name. */
  made: Item[];
  /** Something else worth seeing, under its own heading. */
  close: Item[];
  closeTitle?: string;
}

const NOTHING: Found = { found: [], made: [], close: [] };
const CLOSE = "Not the same, but close";

/** The words around the thing: "do you have any … today". They stay in the message. */
const ASKING =
  /\b(?:(?:do|did|can|could|would|will) (?:you(?: guys)?|u|i|we)(?: (?:still|also))? (?:have|sell|make|carry|do|bake|get|order|buy|pre ?order)|(?:i|we)(?:'|’)?(?:m| am| are|re)? (?:need|want|looking for|would like)|(?:i|we)(?:'|’)?d like|looking for|is there|are there|got any|have any|how much (?:is|are|for)|price (?:of|for)|prices?|cost(?: of)?|to order|(?:a |an )?(?:box|bag|loaf|tray|order)(?:e?s)? of|(?:any|some)thing with|left$|assorted|mixed(?= (?:dozen|box|donuts?))|please|any|some|today|tonight|tomorrow|now|near me|hafa adai|hello|hi)\b/gi;
/** The day they want it. On the donut page a day is part of the answer, so it's searched. */
const WHEN = /\b(?:(?:for|on|by|this|next)\s+)*(?:mon|tues|wednes|thurs|fri|satur|sun)days?\b/gi;
const TRADE = /\b(?:wholesale|whole sale|restaurants?|bulk|hotels?|caf[eé]s?|cater(?:er|ers|ing)|kitchens?|resale|(?:regular|standing) orders?)(?![\p{L}])/giu;
/** "20 dozen", "half a dozen". The Half-Half dozen is a box they sell, so its name is left alone. */
const DOZENS = /\b(?:(\d+)|half a|half|a|one|two|three|four|five)?\s*(?:dozens?|doz|dz)\b/gi;
/** "50 dinner rolls", "6 rolls": a bare count. "9 grain" is a bread, and 4 in is a size. */
const COUNT = /(?<![\d.x×/-])\b(\d{1,4})\b(?!\s*(?:[-"”″']|in\b|inch|inches|x\b|×|by\b|grain|people|persons?|pax|guests|servings?|dozen|doz\b|dz\b|\d))(?<!(?:x|×|by|-)\s*\d{1,4})(?=\s+\p{L})/iu;
const PEOPLE = /\b(?:(?:for|feeds?|serves?|serving)\s+(?:about\s+|around\s+)?)?(\d{1,3})\s*(?:people|persons?|pax|guests|servings?)\b|\b(?:for|feeds?|serves?|serving)\s+(?:about\s+|around\s+)?(\d{1,3})\b(?!\s*(?:in\b|inch|x|×|by\b|"|dozen|doz))/i;
/** "No nuts", "without coconut", "gluten free", "eggless": only the bakery can promise that. "No ganache" is on the menu. */
const WITHOUT = /\b(?:no|without|w\/o|minus|free (?:of|from)|not?)\s+(?!ganache)\p{L}+(?:\s+(?:or|and)\s+\p{L}+)?|(?<!\p{L})\p{L}+[\s-]?free\b|\b(?:egg|sugar|flour|dairy|nut|yeast)less\b/giu;
/** On their own these are a food or drink the menu doesn't list, though a name here has the word in it. */
const ANOTHER_FOOD = /^(?:coffees?|milk|eggs?|chicken|sausages?|hot ?dogs|(?:ham)?burgers|sandwich(?:es)?|cream|ice cream)$/i;
/** Near things, each with the words for what it isn't. */
const NEAR: Record<string, string> = {
  "pig-in-a-blanket": "sausage roll hotdog hot dog corn dog",
  "challah-jewish-braided-bread": "brioche",
  "twist-donuts": "cruller churro",
  "custard-topped-chocolate": "boston cream filled custard",
  "fresh-fruit-tart": "fruit pie",
  "ube-cheesecake": "ube cake",
};
const NOT_BAKED = /\b(?:balloons?|candles?|dress(?:es)?|cards?|flowers?|invitations?|hats?|toppers?|decorations?|gifts?|catering)\b/i;
const OCCASION = /\b(?:birthday|b-?day|wedding|anniversary|graduation|party)\b/i;
const CAKE_WORD = /\b(?:cakes?|for|a|an|my|the|with|on|and|of|son|daughter|kid|kids|boy|girl)\b/gi;

const tidy = (text: string) => text.replace(/\s+/g, " ").trim();

/** The size named, in any of the ways people type it: "9 inch", "8x12", "12 by 8". */
function sizeIn(query: string): { name: string; text: string } | null {
  const pair = /\b(8|12|16|18|24)\s*(?:"|in(?:ch(?:es)?)?)?\s*(?:x|×|by)\s*(8|12|16|18|24)\b\s*(?:in(?:ch(?:es)?)?\b|")?/i.exec(query);
  if (pair) {
    const [h, w] = [Number(pair[1]), Number(pair[2])].sort((a, b) => a - b);
    const size = SIZES.find((s) => !s.round && s.h === h && s.w === w);
    return size ? { name: size.name, text: pair[0] } : null;
  }
  const round = /\b(?:9|nine)[\s-]*(?:in(?:ch(?:es)?)?\b|"|”)(?:\s*rounds?\b)?/i.exec(query);
  return round ? { name: SIZES[0]!.name, text: round[0] } : null;
}

export interface Reading {
  /** A count of 5 dozen or more, or a trade word: a regular order. */
  kitchen: boolean;
  /** What's left once counts, greetings and trade words are read. */
  rest: string;
  /** The cake size that serves as many as they said. */
  serves?: (typeof SIZES)[number];
  /** More people than the largest cake serves. */
  over: boolean;
  size?: string;
  without: boolean;
}

/** What someone means by what they typed. */
export function reading(page: Page, query: string): Reading {
  let rest = query.replace(ASKING, " ").replace(/[?!]/g, " ");
  if (page !== "donuts") rest = rest.replace(WHEN, " ");
  const without = rest.search(WITHOUT) >= 0;
  const people = PEOPLE.exec(rest);
  if (people) rest = rest.replace(people[0], " ");
  const heads = people && page === "cakes" ? Number(people[1] ?? people[2]) : 0;
  const size = page === "cakes" ? sizeIn(rest) : null;
  if (size) rest = rest.replace(size.text, " ");
  let most = 0;
  if (!/half[\s-]*(?:and[\s-]*)?half/i.test(rest)) {
    for (const match of rest.matchAll(DOZENS)) most = Math.max(most, Number(match[1] ?? 1));
    rest = rest.replace(DOZENS, " ");
  }
  const count = size ? null : COUNT.exec(rest);
  if (count) {
    most = Math.max(most, Number(count[1]) / 12);
    rest = rest.replace(COUNT, " ");
  }
  const kitchen = rest.search(TRADE) >= 0 || (page === "breads" && most >= 5);
  rest = tidy(rest.replace(TRADE, " ").replace(/\b(?:a|and|for|my|of|our|the|per|each|week|weekly|daily|every|orders?)\b/gi, " "));
  return { kitchen, rest: size ? tidy(rest) : rest, size: size?.name, serves: heads ? SIZES.find((s) => Number(s.serves.split("–")[1]) >= heads) : undefined, without, over: heads > 80 };
}

/** 50 isn't 500, and the 2 in 12 isn't a 2. */
const wholeNumbers = (query: string, text: string) => [...query.matchAll(/\d+/g)].every(([n]) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(text));

/** Words in a description that aren't what a cake is made with. */
const recipe = (item: Item) =>
  (item.about ?? "")
    .replace(/Other fillings and frostings are available|Two or three layers|Three layers/gi, " ")
    .replace(/\b(?:light|rich|sweet|fresh|topped|covered|filled|coated|soaked|sprinkled|seasonal|optional|plain|pieces|slices|layer|swirl|contains|with|and|in|or|on|top|of|a)\b/gi, " ");

/** The words that name a kind of thing, and how it's tagged. */
const KINDS: [RegExp, string][] = [
  [/^breads?$/, "bread"], [/^(?:loaf|loaves)$/, "loaves"], [/^rolls?$/, "roll"], [/^buns?$/, "bun"], [/^(?:donuts?|doughnuts?)$/, "donut"], [/^cakes?$/, "cake"],
  [/^pies?$/, "pie"], [/^(?:cookies?)$/, "cookie"], [/^pastr(?:y|ies)$/, "pastry"], [/^scones?$/, "scone"], [/^turnovers?$/, "turnover"], [/^sweet breads?$/, "sweet breads"],
];
const kindOf = (query: string) => KINDS.find(([typed]) => typed.test(query.toLowerCase()))?.[1];

/** A theme isn't a name, so the custom cake is found by its themes further down. Cream cheese icing isn't cheese. */
const called = (item: Item, query: string) => {
  const text = `${item.full} ${item.custom ? "" : item.also} ${item.tags}`;
  return /cream/i.test(query) ? text : text.replace(/cream cheese/gi, " ");
};

/** Names that are a whole product on their own, so "everything bagel" can point to the plain ones. */
const ONE_WORD = /^(?:bagels|siopao|hoagies|ciabatta|latiya|tiramisu|crinkles|eclairs|ensaymada|challah|cheesecake)$/i;
const stem = (word: string) => word.toLowerCase().replace(/s$/, "");
/** The thing they named, when the rest of what they asked for isn't on the menu. */
function namedIn(items: Item[], query: string): Item[] {
  const typed = new Set(query.split(/[^\p{L}\p{N}]+/u).map(stem));
  return items.filter((item) => {
    const name = item.name.split(/[^\p{L}\p{N}]+/u).filter((word) => word && !/^\d+$/.test(word));
    return (name.length > 1 || ONE_WORD.test(item.name)) && name.every((word) => typed.has(stem(word)));
  });
}

function plain(page: Page, query: string): Found {
  if (!query) return NOTHING;
  const { items } = pages[page];
  const kind = kindOf(query);
  if (kind) return { ...NOTHING, found: items.filter((item) => new RegExp(`\\b${kind}\\b`).test(item.tags)) };
  const name = (item: Item) => called(item, query);
  const cooked = (item: Item) => (/cream/i.test(query) ? recipe(item) : recipe(item).replace(/cream cheese/gi, " "));
  const all = searchItems(items, query, (item) => `${name(item)} ${cooked(item)}`).filter((item) => wholeNumbers(query, `${name(item)} ${cooked(item)}`));
  const named = new Set(searchItems(all, query, name));
  const byName = new Set(searchItems(all, query, (item) => `${item.name} ${item.tags}`));
  const bare = (text: string) => stem(text.toLowerCase().replace(/ ?\d+"$/, "").replace(/ (?:bread|donut|doughnut|loaf)s?$/, ""));
  const opens = stem(query.split(" ")[0]!);
  const rank = (item: Item) => (bare(item.name) === bare(query) ? 0 : !byName.has(item) ? 3 : item.name.toLowerCase().startsWith(opens) ? 1 : 2);
  // A cheesecake isn't a cake of that flavor.
  const cheese = (item: Item) => /cheesecake/i.test(item.name) && /\bcakes?\b/i.test(query) && !/cheese|sheet/i.test(query);
  const found = all.filter((item) => named.has(item)).sort((a, b) => rank(a) - rank(b));
  const near = searchItems(items.filter((item) => nearWords(item)), query, nearWords).filter((item) => !named.has(item));
  const other = ANOTHER_FOOD.test(query);
  const close = [...(other ? found : found.filter(cheese)), ...near];
  return {
    found: other ? [] : found.filter((item) => !cheese(item)),
    made: all.filter((item) => !named.has(item)),
    close: all.length === 0 && close.length === 0 ? namedIn(items, query) : close,
    closeTitle: CLOSE,
  };
}
const nearWords = (item: Item) => Object.entries(NEAR).find(([key]) => item.id.includes(key))?.[1] ?? "";

/** Everything on a page for the words typed. What it's for ("for 40 sandwiches", "for my son") is left out if it finds nothing. */
export function find(page: Page, query: string): Found {
  const answer = look(page, query);
  const purpose = /\s+for\s+.+$/i.exec(query);
  const { over, without } = reading(page, query);
  if (answer.found.length + answer.made.length > 0 || over || without) return answer;
  const again = purpose ? look(page, query.slice(0, purpose.index)) : answer;
  if (again.found.length + again.made.length + again.close.length > 0) return again;
  // "Sliced sourdough": they sell the sourdough, and don't say it comes sliced.
  const bare = tidy(query.replace(HOW, " "));
  return bare === tidy(query) || kindOf(bare) ? again : { ...NOTHING, close: look(page, bare).found, closeTitle: CLOSE };
}
const HOW = /\b(?:un)?sliced|toasted|warm|hot(?! ?dog)|fresh|frozen|homemade|small|large|big|mini|giant\b/gi;

function look(page: Page, query: string): Found {
  const { rest, without, size, serves, over } = reading(page, query);
  const sized = size ? (list: Item[]) => list.filter((item) => item.tags.includes("12x16")) : (list: Item[]) => list;
  if (without) {
    // Nothing they publish promises "nut free". The nearest named thing is shown as just that.
    const left = tidy(rest.replace(WITHOUT, " "));
    const base = plain(page, left);
    return { ...NOTHING, close: kindOf(left) ? [] : base.found, closeTitle: CLOSE };
  }
  if (page !== "cakes") {
    const base = plain(page, rest);
    // Ube on a Friday isn't made. The donut is still worth naming, under its own days.
    const otherDay = page === "donuts" && base.found.length === 0 && rest.search(WHEN) >= 0;
    return otherDay ? { ...NOTHING, close: plain(page, tidy(rest.replace(WHEN, " "))).found.filter((item) => item.days), closeTitle: CLOSE } : base;
  }
  if (over) return { ...NOTHING };
  if (!rest) return size || serves ? { ...NOTHING, found: serves && !size ? [] : sized(pages.cakes.items) } : NOTHING;

  // A birthday, a wedding or a theme is a cake made to order before it's any one flavor.
  const themes = rest.split(" ").filter(isTheme);
  const base = plain(page, rest);
  if (base.found.includes(custom) && themes.length === 0) return { ...base, found: sized(base.found) };
  // Balloons and a dress share the occasion, not the shop.
  if (NOT_BAKED.test(rest)) return NOTHING;
  if (themes.length > 0) {
    const flavor = tidy(rest.split(" ").filter((word) => !themes.includes(word)).join(" ").replace(CAKE_WORD, " "));
    const asked = flavor ? plain(page, /cake/i.test(rest) && !/cupcake/i.test(rest) ? `${flavor} cake` : flavor) : NOTHING;
    const cakes = sized(asked.found.filter((item) => item !== custom));
    if (cakes.length > 0) return { found: cakes, made: asked.made, close: [custom], closeTitle: "For the theme or occasion" };
    const flavors = OCCASION.test(rest) && !flavor ? pages.cakes.items.filter((item) => item.about && item !== custom) : [];
    return { found: [custom], made: [], close: flavors, closeTitle: "Or start with a flavor" };
  }
  const unknown = /\bcakes?\b/i.test(rest) && !/\d|\b(?:vegan|keto|halal|kosher|organic|diabetic|sheet)\b/i.test(rest) && base.found.length + base.made.length + base.close.length === 0;
  return unknown ? { ...NOTHING, close: [custom], closeTitle: "If it’s a theme or a photo" } : { ...base, found: sized(base.found), made: sized(base.made) };
}

const THEMES = custom.also.split(" ");
/** A theme word as typed. Short ones have to be exact: "flan" isn't "flag". */
function isTheme(word: string): boolean {
  const plainWord = stem(word.normalize("NFD").replace(/[^\p{L}]/gu, ""));
  return THEMES.some((theme) => stem(theme) === plainWord) || (plainWord.length >= 7 && searchItems([custom], plainWord, () => custom.also).length > 0);
}

/**
 * The buyer's own words, when they say more than the name of the thing picked: "20 dozen buns",
 * "unicorn", "vegan". A cake size they typed is picked for them instead, so it's only said once.
 */
export function typedFor(item: Item, typed = ""): { words: string; size?: string } {
  const size = item.page === "cakes" && (item.about || item.custom) ? sizeIn(typed) : null;
  const words = tidy(size ? typed.replace(size.text, " ") : typed);
  const name = `${item.name} ${item.custom ? "" : item.also} ${item.tags.replace(/vegan friendly|9 in round.*/g, " ")}`;
  const more = tidy(words.replace(/[^\p{L}\p{N}\s-]/gu, " "))
    .split(" ")
    .some((word) => word && !/^(?:a|an|and|of|the|for|with|in)$/i.test(word) && searchItems([item], word, () => name).length === 0);
  return { words: more ? words : "", size: size?.name };
}
