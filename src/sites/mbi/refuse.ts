import { FOODS } from "../../kit/diet.ts";
import type { Product } from "./hours";
import { KINDS } from "./kinds.ts";
import { everyday, has, list, OTHER, slips } from "./words.ts";

/**
 * What a buyer turned down. One reader, word by word: find the "no", then everything it covers, then take that out
 * of the text before anything is looked up. The same answer is the last gate on every row (`allow`), so a thing
 * they turned down can't come back through a flavor, a family of brands or another word for it.
 */
export interface Refusal {
  /** What they typed without the things they turned down. Only for looking. */
  rest: string;
  /** Everything they turned down: "Doritos", "ube", "mustard". */
  left: Left[];
  /** The "no" words we can't place. With any of them, nothing is listed. */
  unread: string[];
  /** Every "no" word that was read, placed or not. */
  said: string[];
  /** The last word after a "no" may still be on its way, so everything it could become is left out. */
  maybe: boolean;
  /** One of them is a food people are allergic to. Then nothing is listed either. */
  health: boolean;
  /** The product, without the flavors they turned down. "gone": it's what they turned down. "inside": that could be in it, and the row can't say. */
  allow: (p: Product) => Product | "gone" | "inside";
  /** "Everything but chips": the rest of the list is what they want. */
  all: boolean;
}
export interface Left {
  name: string;
  words: string[];
  /** Something to eat, so what's in the rest is worth asking. */
  food: boolean;
  /** Something on our list is it, so something was really left out. */
  listed: boolean;
  /** Of the kinds this row comes in, the ones it is, as printed. */
  kindsOf: (p: Product) => string[];
}

/** "other": a real thing we don't list. "Kind": how it comes, "iced", "canned", said without its food. */
type Type = "brand" | "flavor" | "thing" | "kind" | "other";
interface Term {
  type: Type;
  words: string[];
  /** How the page writes it. Undefined: as they typed it. */
  label?: string;
  /** Brands it stands for, for a brand. */
  brands?: Set<string>;
  /** Printed with an "and" or a comma of its own: "Kisses and Hugs". */
  joined?: boolean;
  /** A kind exactly as some row prints it: "Ham & Cheddar". */
  whole?: boolean;
  /** Whole groups it covers, for a word such as "drinks" or "frozen food". */
  groups?: Set<string>;
}

/** Brands under one roof, from their makers' own sites. "No Nestlé" leaves out all of its brands on our list. */
const FAMILIES: [name: string, brands: string[]][] = [
  ["Nestlé", ["Nestlé", "Nestlé Toll House", "Drumstick", "Coffee-mate", "Taster's Choice", "Carnation", "Stouffer's", "DiGiorno", "Hot Pockets", "Gerber", "Outshine"]],
  ["Hershey's", ["Hershey's", "Reese's", "Cadbury"]],
  ["Hershey", ["Hershey's", "Reese's", "Cadbury"]],
  ["Anchor", ["Anchor", "Anchor Food Professionals"]],
  ["Wrigley's", ["Wrigley's", "Eclipse"]],
  ["Abbott", ["Ensure", "Glucerna", "PediaSure", "Similac"]],
  ["Hawaiian Host", ["Hawaiian Host", "Mauna Loa"]],
  ["Fonterra", ["Anchor", "Anchor Food Professionals", "Kāpiti"]],
  ["Toll House", ["Nestlé Toll House"]],
  ["Magnolia", ["Magnolia Gold Label"]],
  ["Colgate Palmolive", ["Colgate", "Palmolive", "Ajax", "Fabuloso", "Softsoap", "Irish Spring"]],
  ["Frito-Lay", ["Lay's", "Doritos", "Cheetos"]],
  ["Frito", ["Lay's", "Doritos", "Cheetos"]],
  ["Coffeemate", ["Coffee-mate"]],
  ["Digiornos", ["DiGiorno"]],
  ["Softsoap", ["Softsoap"]],
  ["Soft Soap", ["Softsoap"]],
];
/** One brand's name inside another product: Kit Kat bars are printed on the Hershey's row. */
export const familyOf = (brand: string) => FAMILIES.filter(([, brands]) => brands.includes(brand)).map(([name]) => name);

/** A flavor's other names, and the brands that are made of it. */
const ALSO = new Map<string, { words: string[]; brands?: string[] }>(
  Object.entries({
    spicy: { words: ["hot spicy", "spicy", "flamin hot", "hot cheeto"] },
    chocolate: { words: ["chocolate", "cocoa", "mocha", "fudge", "brownie", "rocky road", "kit kat", "cookie creme", "cookie cream", "special dark", "royal dark", "crunch bar"], brands: ["Hershey's", "Reese's", "Cadbury", "Ferrero", "Oreo", "Drumstick", "Hawaiian Host", "Nestlé Toll House"] },
    cookie: { words: ["cookie"], brands: ["Oreo", "Nestlé Toll House"] },
    "cookie cream": { words: ["cookie cream", "cookie creme"], brands: ["Oreo"] },
    beef: { words: ["beef", "meat sauce", "meatball", "pepperoni", "steak"] },
    chicken: { words: ["chicken", "poultry"] },
    poultry: { words: ["chicken", "poultry"] },
    pasta: { words: ["pasta", "spaghetti", "macaroni", "lasagna"] },
    coffee: { words: ["coffee", "mocha", "espresso", "latte", "cappuccino"] },
    // The same thing under another name.
    caramel: { words: ["caramel", "dulce de leche", "baby ruth"] },
    langka: { words: ["langka", "jackfruit"] },
    macapuno: { words: ["macapuno", "coconut"] },
    coconut: { words: ["coconut", "macapuno", "almond joy"] },
    ube: { words: ["ube"] },
    nori: { words: ["nori", "seaweed"] },
    matcha: { words: ["matcha", "green tea"] },
    "green tea": { words: ["green tea", "matcha", "honey green"] },
    "black tea": { words: ["black tea", "assam"] },
    mint: { words: ["mint", "doublemint", "spearmint", "winterfresh"], brands: ["Eclipse"] },
    cinnamon: { words: ["cinnamon", "big red"] },
    marshmallow: { words: ["marshmallow", "rocky road", "lucky charm"] },
    raisin: { words: ["raisin", "raisinet"] },
    funfetti: { words: ["funfetti"] },
    citrus: { words: ["orange", "lemon", "lime", "tangerine"] },
    berry: { words: ["strawberry", "raspberry", "blackcurrant"] },
    "white chocolate": { words: ["white chocolate", "white miniature", "hug", "cookie creme"] },
    "dark chocolate": { words: ["dark chocolate", "special dark", "royal dark"] },
    bbq: { words: ["bbq", "barbecue"] },
    soda: { words: ["soda"] },
    creamer: { words: ["creamer", "cold foam", "coffee mate"], brands: ["Coffee-mate"] },
    "peanut butter": { words: ["peanut butter"], brands: ["Reese's"] },
    ice: { words: ["ice coffee", "iced coffee", "ice tea", "iced tea", "ice"] },
    iced: { words: ["ice coffee", "iced coffee", "ice tea", "iced tea", "iced"] },
    cold: { words: ["cold", "iced coffee", "iced tea", "frozen"] },
    salted: { words: ["salted", "sea salt"] },
    mini: { words: ["mini", "minis", "miniature"] },
    can: { words: ["can", "canned"] },
    bottled: { words: ["bottled", "bottle"] },
  }),
);
for (const [name, same] of Object.entries({
  spicy: ["hot", "hot spicy", "flamin hot"], caramel: ["dulce de leche", "dulce", "cajeta", "toffee", "butterscotch"], langka: ["jackfruit", "nangka"], macapuno: [], coconut: ["buko", "niyog"], ube: ["purple yam", "halaya"], nori: ["seaweed"],
  mint: ["peppermint", "minty"], cinnamon: ["cinnamony"], coffee: ["espresso", "latte", "cappuccino"], funfetti: ["confetti", "birthday cake", "sprinkle"], blackcurrant: [], "cookie cream": ["cookie creme"],
}))
  for (const other of same) ALSO.set(other, ALSO.get(name)!);
/** "Full cream milk" isn't cream, and peanut butter isn't butter. */
const NOT_IT = new Map<string, string[]>([
  ["cream", ["full cream", "ice cream", "cookie cream"]],
  ["butter", ["peanut butter", "brown butter"]],
  ["chip", ["chocolate chip"]],
  ["ice", ["ice cream"]],
]);
/** How a thing comes, for a "no" that leaves the food out: "coffee, no iced". */
const KIND_WORDS = "iced ice cold frozen canned can bottle bottled carton jar tub cone cup bar liquid mini miniature small large dark white light instant powder powdered flavored salted sweet stick".split(" ");
/** A mix that doesn't say which flavors are inside, or holds them all, can't be cleared of one. */
const MIXED = /variety|party pack|flavors? of|miniatures|minis|flavored/i;

const HEALTH = new Set(
  ("nut peanut almond macadamia cashew walnut pecan pistachio hazelnut milk cheese cream dairy yogurt lactose whey casein mozzarella parmesan egg fish seafood shellfish shrimp prawn crab lobster clam squid pork ham bacon lard meat " +
    "wheat gluten flour soy soya sesame coconut macapuno onion garlic tomato mushroom pepper potato corn rice bread alcohol wine honey msg formula bleach ammonia").split(" "),
);
/** People are allergic to these, nobody orders them here, and a row can't say what's inside. Turning one down lists nothing. */
const ALWAYS = new Set("nut peanut almond cashew walnut pecan pistachio hazelnut shellfish gluten wheat soy soya soybean sesame lactose whey casein msg sulfite mustardseed bleach ammonia".split(" "));
const forHealth = ({ type, words }: Term) => type !== "brand" && words.join(" ") !== "peanut butter" && (type === "flavor" ? ALWAYS.has(words.at(-1) ?? "") : words.some((word) => ALWAYS.has(word)));
/**
 * "Butter, no cheese" is two things: the cheese stays out and the butter is listed. "Pizza, no cheese" asks what's in
 * the pizza, and the row can't say. These are the foods that could be inside each kind of thing we list.
 */
const ANY = "*";
const DAIRY = "milk cream dairy yogurt";
const INSIDE: Record<string, string> = {
  "Butter and cream": "dairy", Milk: "dairy", Cheese: "dairy", "Baking mix": ANY, Shakes: ANY, "Baby food": ANY,
  Sauces: "onion garlic pepper mushroom tomato fish seafood shrimp anchovy pork ham bacon meat honey",
  Canned: "pork ham bacon lard meat onion garlic potato pepper",
  Pasta: "egg flour",
  "Pizza and meals": `${DAIRY} cheese mozzarella parmesan cheddar egg pork ham bacon lard meat beef sausage pepperoni meatball onion garlic tomato mushroom pepper flour`,
  Chips: `${DAIRY} cheese cheddar onion garlic pepper tomato corn`,
  "Chocolate and candy": `${DAIRY} egg coconut honey rice alcohol raisin fruit macadamia cookie`,
  "Ice cream and frozen treats": `${DAIRY} egg coconut honey rice corn alcohol fruit macadamia cookie`,
  "Hands and body": "coconut honey", "Dishes and surfaces": "coconut",
};
/** "Without" is about what's in it, where a plain "no" may only be about the order: "butter without milk". */
const MADE_OF = new Set(["Butter and cream", "Milk", "Cheese", "Chips", "Sauces", "Canned", "Oats", "Pasta"]);
const WITHOUT = new Set(["without", "w/o", "sin", "sans", "minus", "walang", "free"]);
function couldHold(p: Product, words: string[], without: boolean): boolean {
  // Often a diet or a faith, not a choice of product, so no snack or meal is listed beside it.
  if (/^(?:Chips|Chocolate and candy|Macadamias|Gum|Ice cream and frozen treats|Baking mix|Pasta|Pizza and meals)$/.test(p.group) && words.some((word) => word === "pork" || word === "dairy")) return true;
  const name = p.is.join(" ");
  const holds = p.group === "Coffee and creamer" ? (/creamer|iced coffee/.test(name) ? `${DAIRY} creamer` : "") : p.group === "Cold tea and water" ? (/milk tea/.test(name) ? DAIRY : "") : p.group === "Pasta" && /sauce/.test(name) ? `${INSIDE.Sauces} ${DAIRY} beef` : p.id === "lays-potato-chips" ? "" : (INSIDE[p.group] ?? "");
  return words.some((word) => (holds === ANY ? HEALTH.has(word) || FOODS.has(word) : holds.split(" ").includes(word)) || (without && MADE_OF.has(p.group) && /^(?:milk|cream|cheese|butter)$/.test(word)));
}
/** A "no" about the order, or a fact a pack prints. Neither names a thing on the list. */
const ORDER_NO = /^(?:sub(?:s|stitut\w*)?|replacements?|backorders?|back|lids?|straws?|exceptions?|preference|packets?|sachets?|shells?|skin|bones?|added|sugar|salt|salted|sodium|fat|caffeine|carbs?|cholesterol|fragrance|scents?|dyes?|preservatives?)$/;
/** Everyday words that are only a "no" when something we list follows: "hold until Friday", "enough for 300". */
const WEAK = new Set("non hold stop pause cancel remove 86 sin forget zero enough already plenty too swap replace refuse refuses ban drop scratch cut lose pass skip save quit stopped kill scrap done never spare discontinue discontinued".split(" "));

/** Words on our rows that don't name a thing or a flavor by themselves. */
const PLAIN = new Set(
  ("premium style mix mini miniature small large big party size pure new old more us food supply care personal professional american original gold label royal ultra complete advance grow gain fashioned fix total multi purpose thick crust rising " +
    "hand body dish wash triple action single serve cup jar tub flavor flavored drink double house host lil everyday ice light long life shelf stable dry canned bottled frozen liquid surface floor wash washing cleaning baking dental oral shower bath hair " +
    "chilled full traditional fresh spring water strength hawaiian sea roasted choice variety pack brand with and or of the in on ct oz ml l g kg sweet milky dessert snack beverage").split(" "),
);
/** Words for a whole aisle. Turned down, everything in it goes, whatever each row prints. */
const AISLES: [words: string, groups: string[]][] = [
  ["drink, beverage, soft drink, cold drink, bottled drink, canned drink, iced drink, drink item", ["Juice", "Cold tea and water", "Coffee and creamer", "Shakes", "Milk"]],
  ["snack, snack food, junk food", ["Chips", "Macadamias", "Chocolate and candy", "Gum"]],
  ["candy, confectionery", ["Chocolate and candy", "Gum"]],
  ["sweet, sweet stuff", ["Chocolate and candy", "Gum", "Ice cream and frozen treats"]],
  ["dessert, treat, frozen treat, frozen dessert", ["Ice cream and frozen treats"]],
  ["frozen, frozen food, frozen item, frozen good, frozen product, frozen stuff, freezer item, frozen section", ["Pizza and meals", "Ice cream and frozen treats", "Chilled and frozen"]],
  ["frozen meal, frozen dinner, frozen entree", ["Pizza and meals"]],
  ["canned, canned food, canned good, canned item, canned meat, tinned food", ["Canned"]],
  ["baby food, baby item, baby stuff, baby product, baby", ["Baby food"]],
  // The aisle is called Cleaning and care, so without cleaning none of it is left standing.
  ["cleaning, cleaning supply, cleaning item, cleaning product, cleaning stuff, household, household item, janitorial, janitorial supply, chemical", ["Dishes and surfaces", "Laundry", "Hands and body"]],
  ["laundry, laundry item, laundry stuff", ["Laundry"]],
  ["wash", ["Hands and body", "Laundry", "Dishes and surfaces"]],
  ["toiletries, toiletry, personal care, personal care item, hygiene product, bath product", ["Hands and body"]],
  ["sauce, condiment", ["Sauces"]],
  ["baking, baking supply, baking item, baking stuff", ["Butter and cream", "Baking mix"]],
];
const HOURS = new Set("dawn breakfast lunch afternoon dinner closing".split(" "));
/** Kinds that are printed as two or three words but are said as one. */
const FLAVOR_WORDS = "ube taro matcha chocolate strawberry vanilla mango apple orange peach lychee lemon lime raspberry watermelon cherry grape tangerine pomegranate caramel mocha oolong cinnamon truffle nori seaweed langka jackfruit pepperoni meatball cheddar smoked aged blackcurrant lavender charcoal unsalted evaporated powder powdered instant skim spicy hot cookie funfetti mint nacho bbq".split(" ");

/** A row's kinds, less a first word they all share: "Ube Langka" and "Ube Rocky Road" are Langka and Rocky Road. */
export function shortKinds(p: Product): string[] {
  const kinds = p.kinds ?? [];
  const [first = ""] = kinds[0]?.split(" ") ?? [];
  return kinds.length > 1 && kinds.every((kind) => kind.startsWith(`${first} `)) ? kinds.map((kind) => kind.slice(first.length + 1)) : kinds;
}

const indexes = new WeakMap<readonly Product[], Map<string, Term>>();
function indexOf(products: readonly Product[]): Map<string, Term> {
  const known = indexes.get(products);
  if (known) return known;
  const index = new Map<string, Term>();
  const put = (text: string, term: Omit<Term, "words">, printed = false) => {
    const words = list(text.replace("T.Grand", "tgrand"));
    const key = words.join(" ");
    if (words.length === 0 || (words.length === 1 && ((PLAIN.has(key) && !printed) || key.length < 3 || /^\d/.test(key))) || index.has(key)) return;
    index.set(key, { ...term, words, ...(/[,&]|\band\b|\bn\b/i.test(text) && { joined: true }) });
    // "Coffeemate", "hotpockets".
    if (words.length > 1 && term.type === "brand" && !index.has(words.join(""))) index.set(words.join(""), { ...term, words });
  };
  for (const [name, brands] of FAMILIES) put(name, { type: "brand", label: name === "Hershey" ? "Hershey's" : ({ Coffeemate: "Coffee-mate", Digiornos: "DiGiorno" })[name] ?? name, brands: new Set(brands) });
  for (const p of products) if (p.brand) put(p.brand, { type: "brand", label: p.brand, brands: new Set([p.brand]) });
  for (const p of products) if (p.maker) put(p.maker, { type: "brand", label: p.maker, brands: new Set(products.filter((q) => q.maker === p.maker).map((q) => q.brand)) });
  // These come before the rest: some are everyday words that say nothing on a pack.
  for (const [said, groups] of AISLES) for (const one of said.split(", ")) {
    const words = list(one);
    index.set(words.join(" "), { type: "thing", words, groups: new Set(groups) });
  }
  // The headings on the list, as printed: "everything except cleaning and care".
  for (const { name, groups } of KINDS) for (const [heading, under] of [[name, groups], ...groups.map((group) => [group, [group]])] as [string, string[]][]) if (/ and /.test(heading)) put(heading, { type: "thing", label: heading, groups: new Set(under) });
  index.set("water", { type: "thing", words: ["water"] });
  for (const word of FLAVOR_WORDS) put(word, { type: "flavor" });
  for (const same of ALSO.keys()) put(same === "cookie cream" ? "cookies and cream" : same, { type: ["beef", "chicken", "poultry", "pasta", "coffee", "soda"].includes(same) ? "thing" : "flavor" });
  for (const p of products) for (const kind of [...(p.kinds ?? []), ...shortKinds(p)]) put(kind, { type: "flavor", whole: true }, true);
  for (const p of products) for (const name of [p.name, ...p.is]) put(name, { type: "thing" });
  // The last word of a thing we list, and the health words, so "no nuts" is read and not passed over.
  for (const word of HEALTH) put(word, { type: "thing" });
  for (const p of products) for (const kind of p.kinds ?? []) for (const word of list(kind)) if (word.length > 4) put(word, { type: "flavor" });
  for (const p of products) for (const word of list(p.name)) if (word.length > 4) put(word, { type: "thing" });
  for (const word of KIND_WORDS) for (const one of list(word)) if (!index.has(one)) index.set(one, { type: "kind", words: [one] });
  // "No mustard" is plain enough, though we list none.
  for (const word of [...FOODS, ...OTHER]) if (!ORDER_NO.test(word)) put(word, { type: "other" });
  indexes.set(products, index);
  return index;
}

/** What each row prints, and what it is. */
const rows = new WeakMap<Product, { name: string[]; is: string[][]; kinds: string[][] }>();
function row(p: Product) {
  const known = rows.get(p);
  if (known) return known;
  const made = { name: list(`${p.brand.replace("T.Grand", "tgrand")} ${p.name}`), is: p.is.map((name) => list(name)), kinds: (p.kinds ?? []).map((kind) => list(kind)) };
  rows.set(p, made);
  return made;
}
/** The row's words, less the phrases that only look like it. */
function without(printed: { name: string[]; is: string[][]; kinds: string[][] }, not?: string[]) {
  if (!not) return printed;
  const less = (words: string[]) => not.reduce((left, phrase) => left.replace(` ${list(phrase).join(" ")} `, " "), ` ${words.join(" ")} `).split(" ").filter(Boolean);
  return { name: less(printed.name), is: printed.is.map(less), kinds: printed.kinds.map(less) };
}
/** Things that come salted unless the pack says otherwise. */
const SALTS = new Set(["Butter and cream", "Macadamias", "Chips"]);
/** "all": the row is this. A list: only these of its flavors are. */
function hit(p: Product, term: Term): "all" | string[] {
  if (term.groups?.has(p.group)) return "all";
  // "No salted": a row that doesn't print "unsalted" can't be cleared of it.
  if (term.words.join(" ") === "salted" && (SALTS.has(p.group) || /macadamia/i.test(p.name)) && !/cream/i.test(p.name)) {
    if (/unsalted/i.test(p.name)) return [];
    return p.kinds?.some((kind) => /unsalted/i.test(kind)) ? p.kinds.filter((kind) => !/unsalted/i.test(kind)) : "all";
  }
  const { name, is, kinds } = without(row(p), NOT_IT.get(term.words.join(" ")));
  const also = ALSO.get(term.words.join(" "));
  const phrases = also ? also.words.map((words) => list(words)) : [term.words];
  const kindsHit = (p.kinds ?? []).filter((_, i) => phrases.some((words) => has(kinds[i] ?? [], words)));
  if (term.brands) return term.brands.has(p.brand) || has(name, term.words) ? "all" : kindsHit;
  if (also?.brands?.includes(p.brand) || phrases.some((words) => has(name, words))) return "all";
  if (kindsHit.length > 0) return MIXED.test(p.name) && !/flavored/i.test(p.name) ? "all" : kindsHit;
  if (phrases.some((words) => is.some((one) => has(one, words)))) return "all";
  // "Party pack": chocolate, but not which. Turning down a flavor leaves it out.
  return term.type === "flavor" && !p.kinds && MIXED.test(p.name) && p.hour !== "after-closing" ? "all" : [];
}

/* ---------- reading ---------- */
interface Token {
  /** The word, folded: "Tåya'" is "taya". A mark stands for itself. */
  w: string;
  from: number;
  to: number;
  /** Typed right up against the token before it with a hyphen: "Coffee-mate". */
  glued?: boolean;
}
const flat = (word: string) => word.normalize("NFKD").replace(/\p{M}|['’‘`´ʼʻ]/gu, "").toLowerCase();

function tokensOf(text: string): Token[] {
  const tokens: Token[] = [];
  // Two lines or more that each open with a dash are a list, not a row of "no".
  const bullets = (text.match(/^\s*[-–—−]\s*\S/gmu) ?? []).length > 1;
  for (const m of text.matchAll(/t\s?\.\s?grand|\bw\s?\/\s?o(?:ut)?\b|[\p{L}\p{M}\p{N}'’‘`´ʼʻ]+|\n|[^\s]/giu)) {
    const [raw] = m;
    const from = m.index;
    const to = from + raw.length;
    const before = tokens.at(-1);
    const close = before !== undefined && before.to === from;
    if (/^[-–—−‐‑]$/u.test(raw)) {
      const next = text.slice(to).match(/^(?:\p{L}{2}|t\s?\.\s?grand)/iu);
      const opens = from === 0 || /[\s,;(&+/]/.test(text[from - 1] ?? "");
      const lineStart = /(?:^|\n)\s*$/.test(text.slice(0, from));
      if (next && opens && !(bullets && lineStart)) tokens.push({ w: "no", from, to });
      else if (close && next) tokens.push({ w: "-", from, to, glued: true });
      else tokens.push({ w: "-", from, to });
      continue;
    }
    if (/^w\s?\//i.test(raw)) tokens.push({ w: "without", from, to });
    else if (/^t\s?\./i.test(raw)) tokens.push({ w: "tgrand", from, to });
    else tokens.push({ w: raw === "\n" ? "\n" : flat(raw) || raw, from, to });
  }
  // The hyphen inside a name isn't a word: "Coffee-mate" reads as "coffee mate".
  return tokens.filter((t) => !(t.w === "-" && t.glued));
}

/** Manners and "for now" never change what a "no" covers. "No thanks", "not today" and "not this time" are a no of their own. */
const MANNERS = String.raw`(?<!\p{L})(?<!\b(?:no|not|nah|nope),?\s)(?:please|pleas|pls|plz|thanks|thank (?:you|u)|thx|tnx|tks|ty|tysm|salamat(?: po)?|for now|this time|today|on this order|(?:hi|hello|hey)(?! (?:bud|man|guys|there|sis|bro|boss|u|you)(?!\p{L}))|h[aå]fa adai)(?!['’]?\p{L})`;
const FIRST = new RegExp(String.raw`^(?:[\s,.!;:-]*${MANNERS})+(?:\s*[,.!;:]+)?\s*`, "iu");
const LAST = new RegExp(String.raw`(?:[\s,.!;:]*${MANNERS})+[\s.!,;]*$`, "iu");
const BESIDE_LIST = new RegExp(String.raw`(?:\s*${MANNERS})+(?=\s*,?\s*(?:(?:or|nor|and|just|only|but)(?!\p{L})|[&/]))|(?<=(?<!\p{L})(?:or|nor|and|no)\s)(?:${MANNERS}\s+)+`, "giu");
const INSIDE_LIST = new RegExp(MANNERS, "giu");
/** "Mango nope, for now": the word before is the "no" itself, and it's about the mango. */
const AFTER_NO = new RegExp(String.raw`(?<=\p{L}[^.!?\n]*\s(?:no|nope|nah))(?:[\s,.!;:]*${MANNERS.replace(/\(\?<!\\b\(\?:no[^)]*\),\?\\s\)/, "")})+[\s.!,;]*$`, "iu");
export function withoutManners(text: string): string {
  const bare = text.replace(AFTER_NO, "").replace(FIRST, "").replace(LAST, "").replace(BESIDE_LIST, "").replace(INSIDE_LIST, (word) => (/^(?:hi|hello|hey|h)/i.test(word) ? word : "please"));
  return /[\p{L}\p{N}]/u.test(bare) ? bare : text;
}

/** The "no" words. The longest that fits is read first. */
const FORWARD = [
  ...["thanks", "thank you", "thx"].flatMap((thanks) => ["on", "to", "for"].map((to) => `no ${thanks} ${to}`)),
  "no", "not on", "not", "non", "nope", "without", "minus", "except", "except for", "excepting", "excluding", "exclude", "excludes", "excl", "but not", "but no", "other than", "apart from", "aside from", "besides", "instead of", "rather than",
  "not ordering", "not buying", "not getting", "not taking", "never", "nix", "bin", "bin the", "nix the", "toss the", "hold back on", "dont care for", "dont care about", "do not care for", "do not care about", "scratch", "ditch", "skip", "omit", "omitting", "avoid", "avoiding", "leave out", "leaving out", "leave off", "left out", "hold the", "hold off on", "hold", "stop", "stop sending", "pause", "cancel", "cancel the", "drop the", "scratch the", "cut the", "lose the", "remove", "remove the", "86", "86 the",
  "taya", "taya ni", "walang", "wala", "wala ng", "bawal", "bawal ang", "ayaw", "ayaw ng", "ayaw ko ng", "huwag", "hindi", "munga", "sin", "sans", "hate", "hates", "hated", "dislike", "dislikes", "tired of", "sick of", "bored of", "stay away from", "keep away from", "steer clear of", "pass on", "forget",
  "zero", "n0", "nothing with", "nothing from", "nothing by", "nothing containing", "nothing made by", "neither", "nor", "none of", "none from", "refuse", "refuses", "ban", "nobody likes", "nobody wants", "nobody buys", "no one likes", "no one wants", "no one buys", "enough", "enough of", "already have", "already got", "already carry", "plenty of", "too much", "swap", "swap the", "swap out", "replace", "replace the",
  "dont want", "dont need", "dont like", "dont send", "dont have", "dont do", "dont carry", "dont include", "dont give", "dont show", "dont list", "dont add", "dont use", "dont buy", "dont bring", "dont deliver", "dont ship", "dont", "doesnt want", "doesnt like", "doesnt need", "doesnt eat", "doesnt", "didnt like", "didnt want", "do not want", "do not need", "do not send", "do not", "does not", "wont eat", "wont take", "wont", "cant do", "cant have", "cant stand", "cant eat", "cant use", "cant sell", "cant take", "cannot", "can not", "cant",
  "isnt", "arent", "aint", "is not", "are not", "not a fan of", "not into", "not interested in", "no more", "no need for", "anything but", "everything but", "anything except", "everything except", "all but", "any brand but", "every brand but", "any kind but", "anyone but",
  "with the exception of", "the exception of", "exception of", "no love for", "wont touch", "dont touch", "quit buying", "quit", "stopped buying", "stopped carrying", "stopped selling", "stopped", "gone off", "went off", "kill", "kill the", "scrap", "scrap the", "hold off with", "hold off", "not if its", "not if theyre", "not when its",
  "wala nang", "save", "save for", "done with", "refrain from", "spare us", "spare us the", "never mind", "never mind the", "nevermind", "hard pass on", "discontinue", "discontinued", "nobody here drinks", "nobody here eats", "nobody here likes", "nobody here wants", "nobody here buys", "no one here likes", "no one here wants", "nobody drinks", "nobody eats", "no one drinks", "no one eats", "no call for", "no demand for", "no use for", "no interest in",
].map((phrase) => phrase.split(" ")).sort((a, b) => b.length - a.length);
/** Comes after the thing: "Doritos are out", "Lay's yes, Doritos no". */
const BACKWARD = [
  "free", "out", "off", "is out", "are out", "is a no go", "are a no go", "is no go", "are no go", "a no go", "no go", "is a no", "are a no", "off the table", "is off the table", "are off the table", "off the menu", "off the list", "not wanted", "unwanted", "not allowed", "not welcome", "not needed", "excluded", "banned", "is banned", "are banned", "left out", "aside", "need not apply",
  "didnt sell", "doesnt sell", "dont sell", "wont sell", "isnt selling", "arent selling", "no thanks", "no thank you", "no way", "no", "nope", "not", "too expensive", "is too expensive", "are too expensive", "already", "bawal", "wala",
  "need not come", "neednt come", "need not", "excepted", "exempted", "is a pass", "a pass", "behind", "discontinued", "been discontinued", "has been discontinued", "is discontinued", "was discontinued", "are discontinued", "doesnt work", "dont work", "wont work", "isnt for us", "arent for us", "is not for us", "not for us", "can stay home", "stay home", "0 cs", "0 case", "0 cases", "0 ctn", "0 box", "0 boxes", "0 bags",
  "we dont need", "i dont need", "we do not need", "isnt needed", "arent needed", "aint needed", "is not needed", "are not needed", "cancelled", "canceled", "is cancelled", "are cancelled", "is canceled", "are canceled", "not this time", "never again",
  "is excluded", "skip both", "skip all", "skip these", "skip those", "skip them", "skip it", "cancel both", "cancel all", "no to both", "no to all", "neither", "none of them", "none of those", "none of these", "can wait", "we can skip", "well skip", "we will skip", "ill skip", "i will skip", "well pass on", "we will pass on", "are off", "is off", "packing", "home", "later on",
  ...["has not", "have not", "hasnt", "havent"].flatMap((not) => ["selling", "moving", "sold", "moved"].map((sold) => `${not} ${/ing$/.test(sold) ? "been " : ""}${sold}`)),
  // "Doritos is the one I don't want", "ketchup isn't what we need"
  ...["is", "are", "was", "were"].flatMap((be) => ["the one", "the ones", "one", "what"].flatMap((one) => ["i", "we"].flatMap((who) => ["dont want", "do not want", "dont need", "do not need", "didnt want"].map((want) => `${be} ${one} ${who} ${want}`)))),
  ...["isnt", "is not", "arent", "are not", "wasnt", "was not"].flatMap((be) => ["what", "the one", "the ones"].flatMap((one) => ["i", "we"].flatMap((who) => ["want", "need", "wanted", "ordered", "asked for"].map((want) => `${be} ${one} ${who} ${want}`)))),
].map((phrase) => phrase.split(" ")).sort((a, b) => b.length - a.length);
/** These may start the next "no" as well ("ketchup, never again Doritos"), so nothing may follow them. */
const ENDS = /^(?:no|nope|not|already|wala|bawal|neither|(?:we|i) (?:dont|do not) need|not this time|never again|we can skip|(?:skip|cancel) \w+|no to (?:both|all))$/;
/** Said of several things at once: "IPA and stout are off the list". */
const SEVERAL = /\b(?:are|arent|were|both|all|these|those|them|dont|didnt|wont|neither|not this time|never again|can wait)\b/;
/** Skipped between the "no" and the thing. */
const FILLER = new Set("on any the a an more of to for from by me us your our that those these this brand brands kind kinds type types anything with want need send include please made stuff like either have ng ang na ni ko sa it other pls even some lang po nga anymore".split(" "));
/** What follows is wanted again. */
const WANTED = new Set("just only but need want send give get then also plus instead yes ok okay fine show bring add i we what which how can do does is are please thanks thank and_then if when because so though however per at each by on in for with to from who whos whats".split(" "));
/** A "no" about something else: "no rush", "do you not have", "can't find". */
const HARMLESS = /^(?:(?:no|not) (?:rush|hurry|problem|worries|later|longer|idea|charge|clue|sure|yet|today|tomorrow|tonight|until|till|before|after|on|this week|next week|urgent|only|too)\b|(?:no|not) (?:mon|tues?|wednes|thurs?|fri|satur|sun)(?:day)?s?\b|(?:dont|do not|didnt) (?:know|remember|see|mind|forget|find|you|have to|need to|hesitate)\b|(?:cant|cannot|can not|couldnt) (?:find|see|remember|wait|tell|you)\b|stop by\b|save (?:me|us|some|a|an|one|two|the date|money|on|time|space|room|up|\d)\b|hold off (?:until|till)\b|done with (?:my|the|our) (?:order|list)\b|quit (?:smoking|my)\b|not salted\b|no \d)/;
const AMOUNT_WORD = /^(?:\d+|cs|case|cases|ctn|ctns|carton|box|boxes|bag|bags|dozen|pallet|pallets|lb|lbs|half)$/;

/** Said after a flavor without changing which one: "no mint flavor", "not the red ones". */
const TRAIL = /^(?:flavou?r(?:ed|s)?|scent(?:ed|s)?|kinds?|types?|ones?|versions?|variet(?:y|ies)|variants?|sorts?)$/;

/** After a "no", a near miss is enough: better to leave out one thing too many than to show what they turned down. */
function meant(index: Map<string, Term>, words: string): Term | undefined {
  // "I don't care for Doritos": an everyday word isn't a slip for "cake".
  // Nor is "deal" one for Dial: a word people spell that way on purpose is never a slip.
  if (words.length < 4 || /\d/.test(words) || words.split(" ").every(everyday)) return undefined;
  let best: Term | undefined;
  let least = words.length >= 7 ? 2.5 : 1.5;
  for (const [key, term] of index) {
    if (key.length < 4 || Math.abs(key.length - words.length) > 2 || (key[0] !== words[0] && words.length < 7)) continue;
    const many = slips(words, key) + (term.type === "brand" ? 0 : 0.25);
    if (many < least) [best, least] = [term, many];
  }
  return best;
}

interface Element {
  terms: Term[];
  /** First token, and the one after the last. */
  from: number;
  to: number;
  /** "Without milk": about what's in it. */
  without?: boolean;
  /** A whole item off the order: "whipping cream didn't sell". Never about what's in another one. */
  item?: boolean;
  /** Only what a half-typed word could still become. It leaves things out and is never named. */
  maybe?: boolean;
}

export function refusals(products: readonly Product[], text: string): Refusal {
  const none: Refusal = { rest: text, left: [], unread: [], said: [], maybe: false, health: false, allow: (p) => p, all: false };
  const index = indexOf(products);
  const tokens = tokensOf(text);
  if (tokens.length === 0 || tokens.length > 1500) return none;
  const at = (i: number) => tokens[i]?.w ?? "";
  const reads = (i: number, phrase: string[]) => phrase.every((word, k) => at(i + k) === word);
  const isWord = (i: number) => /[\p{L}\p{N}]/u.test(at(i));

  /** The longest thing we know that starts here. Spans of "&" and "and" count only inside a printed name. */
  const oneTerm = (i: number, slipping: boolean): { term: Term; to: number } | undefined => {
    if (!isWord(i)) return undefined;
    for (let n = Math.min(9, tokens.length - i); n > 0; n -= 1) {
      const span = tokens.slice(i, i + n);
      if (!isWord(i + n - 1) || span.some((t) => !/^[\p{L}\p{N}]+$/u.test(t.w) && t.w !== "&" && t.w !== ",") || /^(?:and|n|or)$/.test(span.at(-1)?.w ?? "") || /^(?:and|n)$/.test(span[0]?.w ?? "")) continue;
      const term = index.get(list(span.map((t) => t.w).join(" ")).join(" "));
      // "No chocolate and mango" is two things, not our mango chocolate.
      if (term && (term.joined || !span.some((t) => /^(?:,|&|and|n|or)$/.test(t.w)))) return { term, to: i + n };
    }
    if (!slipping || FILLER.has(at(i)) || WANTED.has(at(i))) return undefined;
    for (const n of [2, 1]) {
      const span = tokens.slice(i, i + n);
      if (span.length < n || span.some((t) => !/^\p{L}+$/u.test(t.w) || WANTED.has(t.w))) continue;
      const term = meant(index, list(span.map((t) => t.w).join(" ")).join(n > 1 ? " " : ""));
      if (term) return { term, to: i + n };
    }
    return undefined;
  };
  /** "Dial bar soap" is one element: the brand, and which of its things. */
  const element = (i: number): Element | undefined => {
    const first = oneTerm(i, true);
    if (!first) return undefined;
    const terms = [first.term];
    let to = first.to;
    for (;;) {
      const next = oneTerm(to, false);
      if (!next || AMOUNT_WORD.test(at(to))) break;
      terms.push(next.term);
      to = next.to;
    }
    while (TRAIL.test(at(to))) to += 1;
    // "Except rocky bar and langka": a word we can't place doesn't end the list.
    if (/^\p{L}+$/u.test(at(to)) && !WANTED.has(at(to)) && !FILLER.has(at(to)) && !AMOUNT_WORD.test(at(to)) && /^(?:and|or|nor|&|\/)$/.test(at(to + 1)) && !FORWARD.some((phrase) => reads(to, phrase)) && !BACKWARD.some((phrase) => reads(to, phrase))) to += 1;
    return { terms, from: i, to };
  };

  const taken: Element[] = [];
  const cut: [from: number, to: number][] = [];
  const missed: string[] = [];
  const said: string[] = [];
  /** Where each "no" starts and ends. */
  const marks: [from: number, to: number][] = [];
  let all = false;

  const joinsAt = (i: number): { to: number; or: boolean } | undefined => {
    let to = i;
    let or = false;
    while (/^(?:,|\/|&|\+|and|n|or|nor|;)$/.test(at(to))) {
      if (/^(?:or|nor)$/.test(at(to))) or = true;
      to += 1;
    }
    return to > i ? { to, or } : undefined;
  };
  const groups = (e: Element) => new Set(products.filter((p) => e.terms.some((t) => hit(p, t) === "all")).map((p) => p.group));

  for (let i = 0; i < tokens.length; i += 1) {
    if (cut.some(([from, to]) => i >= from && i < to)) continue;
    const back = isWord(i) ? BACKWARD.find((phrase) => reads(i, phrase)) : undefined;
    if (back && i > 0 && !(back[0] === "free" && /^(?:delivery|shipping|samples?|pickup|range|refills?|trial|gift|of)$/.test(at(i + 1)))) {
      // "Doritos free", "Doritos? no", "Doritos - 0": the thing stands right before it, and nothing it could cover stands right after.
      let end = i;
      while (/^[?:=(-]$/.test(at(end - 1))) end -= 1;
      while (/^(?:is|are|was|were|chip|chips|brand)$/.test(at(end - 1)) && end > 1) end -= 1;
      const after = i + back.length;
      // "Keep the Doritos out", "leave X off". "Out" by itself is what they've run out of.
      const verb = /^(?:out|off|behind)$/.test(back.join(" ")) ? [1, 2, 3, 4, 5, 6, 7].map((n) => i - n).find((n) => /^(?:keep|leave|take|keeping|leaving|taking)$/.test(at(n))) : /^(?:packing|home)$/.test(back.join(" ")) ? [2, 3, 4, 5, 6, 7].map((n) => i - n).find((n) => /^(?:send|sending|need)$/.test(at(n))) : undefined;
      if (/^(?:out|off|behind|packing|home)$/.test(back.join(" ")) && verb === undefined) continue;
      const alone = ENDS.test(back.join(" ")) ? !isWord(after) || /^(?:thanks|please|pls|for|this|anymore|now|today|until|till)$/.test(at(after)) : true;
      const before = (stop: number, slipping: boolean): Element | undefined => {
        for (let n = Math.min(5, stop); n > 0; n -= 1) {
          // "Orange juice is out" is the orange one, not every juice.
          const both = !slipping && n > 1 && back[0] !== "free" ? element(stop - n) : undefined;
          if (both && both.to === stop && both.terms.length > 1 && both.terms.some(({ type }) => type === "thing" || type === "brand") && products.some((p) => both.terms.every((t) => hit(p, t).length > 0))) return both;
          const got = oneTerm(stop - n, slipping && n <= 2);
          if (got?.to !== stop) continue;
          // "Hershey's chocolate is out": the brand in front says which.
          return { terms: [got.term], from: stop - n, to: stop };
        }
        return undefined;
      };
      let e = alone ? before(end, false) ?? (back[0] === "free" ? undefined : before(end, true)) : undefined;
      if (e) {
        const type = e.terms[0]?.type;
        // "Ketchup, Doritos? never again" is about the Doritos.
        const several = !tokens.slice(end, i).some(({ w }) => w === "?") && (SEVERAL.test(back.join(" ")) || tokens.slice(end, i).some(({ w }) => /^(?:are|were)$/.test(w)));
        const every = /\b(?:both|all|these|those|them|neither)\b/.test(back.join(" "));
        /** "2 cs chicken, shrimp and rice are out": the chicken has an amount of its own. */
        const ordered = (one: Element) => /^(?:need|want|get|send|give|order|bring|like|take|just|only|yes|please|pls|some|of)$/.test(at(one.from - 1)) || AMOUNT_WORD.test(at(one.from - 1)) || /^(?:x|pcs|packs?|tubs?|bottles?|jars?|cans?|trays?)$/.test(at(one.from - 1));
        let from = e.from;
        // "Butter? no" and "keep dairy out" could be about what's in it. "Are off the list" can't.
        const item = (verb === undefined || /^(?:packing|home)$/.test(back.join(" "))) && !/^(?:free|no|nope|not|bawal|wala|not allowed)$/.test(back.join(" "));
        taken.push({ ...e, item });
        // "X, Y and Z (skip both)" is two of them.
        let most = /\b(?:both|neither)\b/.test(back.join(" ")) ? 1 : Infinity;
        while (e && most > 0) {
          most -= 1;
          let j = from;
          while (/^(?:,|&|\+|\/|and|or|nor)$/.test(at(j - 1)) || (every && AMOUNT_WORD.test(at(j - 1)))) j -= 1;
          const wider: Element | undefined = j < from || type === "thing" || e.terms[0]?.type === "thing" ? before(j, false) : undefined;
          // One "no" after names joined by "and" is about all of them, and after a list when it's said of several.
          const joined = j < from && (several || tokens.slice(j, from).some(({ w }) => /^(?:&|\+|\/|and|or|nor)$/.test(w)));
          // Read from "(skip)", which is about the one it stands behind.
          if (!joined && back.join(" ") === "is excluded") break;
          if (!wider || (joined ? !every && ordered(wider) : j < from && wider.terms[0]?.type !== type)) break;
          taken.push({ ...wider, item });
          from = wider.from;
          e = wider;
        }
        cut.push([verb ?? from, after]);
        said.push(back.join(" "));
        i = after - 1;
        continue;
      }
    }

    const marker = isWord(i) ? FORWARD.find((phrase) => reads(i, phrase)) : undefined;
    if (!marker) continue;
    const ahead = tokens.slice(i, i + 5).map((t) => t.w).join(" ");
    if ((HARMLESS.test(ahead) && !(/^no \d/.test(ahead) && oneTerm(i + 1, false)) && !(at(i + 1) === "on" && oneTerm(/^(?:the|your|our)$/.test(at(i + 2)) ? i + 3 : i + 2, false))) || at(i - 1) === "why" || (marker[0] === "forget" && /^(?:don['’]?t|not|never)$/.test(at(i - 1))) || (at(i - 1) === "you" && at(i - 2) === "do")) continue;
    let j = i + marker.length;
    while (j < tokens.length && (FILLER.has(at(j)) || /^["“”(:]$/.test(at(j))) && !oneTerm(j, false)) j += 1;
    const first = element(j);
    said.push(marker.join(" "));
    if (first || !WEAK.has(marker[0] ?? "")) marks.push([i, i + marker.length]);
    if (!first) {
      if (!WEAK.has(marker[0] ?? "") && !ORDER_NO.test(at(j))) missed.push(marker.join(" "));
      continue;
    }
    first.without = WITHOUT.has(marker[0] ?? "");
    // "Lasagna or cream, but not corned beef", "Hot Pockets w/o cream cheese": a thing with a name of its own is picked between, and they're told to ask what's in the rest.
    if (first.terms.some(({ type, words }) => type === "thing" && words.length > 1)) first.item = true;
    const allBut = /^(?:any(?:thing)?|every(?:thing)?|all) (?:but|except)$/.test(marker.join(" "));
    if (allBut) all = true;
    // "All of it except ketchup and drinks", "snacks other than Lay's and Doritos": the whole list after it is what they don't want. So does a heading, "NO: celery, ketchup".
    const except = allBut || at(i + marker.length) === ":" || /^(?:except|excepting|exclud|excl$|other than|apart from|aside from|besides|(?:with )?(?:the )?exception of|all but|(?:any|every)(?: \w+)? but)/.test(marker.join(" "));
    // "Butter, no cheese, milk or cream": something was asked for before the no, so the whole list after it is what they don't want.
    const asked = tokens.slice(0, i).some((_, n) => !cut.some(([from, to]) => n >= from && n < to) && oneTerm(n, false) !== undefined);
    const swap = /^(?:instead of|rather than|swap|replace)/.test(marker.join(" "));
    // Everything the "no" covers: across commas, "and", "or", "&" and "/", until an amount or another sort of thing starts.
    const found: { e: Element; or: boolean; and: boolean; start: number }[] = [{ e: first, or: false, and: false, start: i }];
    let pos = first.to;
    for (;;) {
      const join = joinsAt(pos);
      if (!join) break;
      let k = join.to;
      while (FILLER.has(at(k)) && !oneTerm(k, false)) k += 1;
      // "No ketchup, any other sauce" wants the sauce. "No Doritos, need Lay's" wants the Lay's.
      if (!join.or && tokens.slice(join.to, k).some((t) => /^(?:other|need|want|send|include|more)$/.test(t.w))) break;
      // "Instead of Doritos, Lay's" wants the Lay's.
      if (swap && tokens.slice(pos, join.to).some((t) => t.w === ",")) break;
      // "No mocha, carton or lavender" names a pack. "No mocha, 2 cartons of milk" starts the next line.
      const named = oneTerm(k, false);
      const pack = named !== undefined && (!isWord(named.to) || joinsAt(named.to) !== undefined);
      if ((!pack && (AMOUNT_WORD.test(at(k)) || WANTED.has(at(k)))) || FORWARD.some((phrase) => phrase[0] !== "but" && reads(k, phrase))) break;
      let e = element(k);
      if (!e) {
        // A name we don't list, inside the same list: "no Lay's, Pringles or Doritos".
        let past = k;
        while (past < tokens.length && isWord(past) && !WANTED.has(at(past)) && !/^(?:and|or|nor)$/.test(at(past)) && past - k < 3) past += 1;
        // "No creamer or whatever that is": the "or" still says no, to something we can't read.
        if (join.or && past > k && !joinsAt(past)) missed.push("or");
        // "Everything except ketchup and breakfast": a word of ours that names no one thing. Nothing shown is safer than the wrong half.
        else if ((except || joinsAt(past)) && tokens.slice(k, past).some(({ w }) => list(w).some((one) => PLAIN.has(one) || HOURS.has(one)))) missed.push("and");
        if (past === k || !joinsAt(past)) break;
        e = { terms: [], from: k, to: past };
      }
      found.push({ e, or: join.or, and: tokens.slice(pos, join.to).every(({ w }) => /^(?:and|n|&|\+)$/.test(w)), start: pos });
      pos = e.to;
    }
    const lastOr = found.reduce((most, { or }, n) => (or ? n : most), -1);
    const type = first.terms[0]?.type;
    const near = groups(first);
    let last = 0;
    for (const [n, { e, and }] of found.entries()) {
      if (n === 0) continue;
      const kind = e.terms[0]?.type;
      const wanted = /^(?:instead|yes|ok|okay|fine|only)$/.test(at(e.to));
      // "Everything except cream and tea" leaves out both.
      // So does "no Doritos and ketchup please". "No Doritos, ketchup please" and "no Doritos and 2 cs ketchup" still want the ketchup.
      const carries = !wanted && (except || and || n <= lastOr || (e.terms.length === 0 ? false : kind !== "thing" || asked ? true : type === "thing" ? [...groups(e)].some((g) => near.has(g)) : false));
      // One that isn't on our list says nothing by itself. What follows it decides.
      if (e.terms.length === 0 && !wanted) continue;
      if (!carries) break;
      last = n;
    }
    for (const { e } of found.slice(0, last + 1)) if (e.terms.length > 0) taken.push({ ...e, without: first.without });
    let to = found[last]?.e.to ?? first.to;
    // "Not the big red ones."
    if (/^ones?$/.test(at(to))) to += 1;
    cut.push([i, to]);
    i = to - 1;
  }

  // Read once more, whatever the reading above made of it: everything up to the last "or" after a "no" stays out.
  // The very last word may still be half typed ("do" for Doritos), so it never ends the list.
  let maybe = false;
  for (const [from_, i] of marks) {
    const run: { term: Term; from: number; to: number }[] = [];
    let or = -1;
    let k = i;
    for (; k < tokens.length; k += 1) {
      if (/^(?:[.;!?\n]|but)$/.test(at(k)) || (k < tokens.length - 1 && WANTED.has(at(k)) && !FILLER.has(at(k)) && !/^(?:please|on|for|by|with|what|which|if)$/.test(at(k)))) break;
      if (/^(?:or|nor)$/.test(at(k))) or = run.length;
      const got = oneTerm(k, false);
      if (!got) continue;
      run.push({ term: got.term, from: k, to: got.to });
      k = got.to - 1;
    }
    const covered = (from: number) => cut.some(([start, end]) => from >= start && from < end);
    for (const { term, from, to } of or < 0 ? [] : run.slice(0, or + 1)) if (!covered(from)) {
      taken.push({ terms: [term], from, to });
      cut.push([from, to]);
    }
    // "Milk, no straw" may be on its way to strawberry, so what it could become stays out too.
    const last = at(tokens.length - 1);
    if (k < tokens.length || !/^\p{L}+$/u.test(last)) continue;
    // Only right after the "no", or as the next thing on its list.
    let before = tokens.length - 2;
    while (before >= i && FILLER.has(at(before))) before -= 1;
    const listing = before >= i && /^(?:,|\/|&|\+|and|or|nor)$/.test(at(before));
    if (before >= i && !(listing && covered(before - 1) && (/^(?:or|nor)$/.test(at(before)) || !oneTerm(tokens.length - 1, false)))) continue;
    for (const [key, term] of index) if (key.length > last.length && key.startsWith(last) && key[last.length] !== " ") {
      taken.push({ terms: [term], from: tokens.length - 1, to: tokens.length, maybe: true });
      if (!covered(tokens.length - 1)) cut.push([k - 1 === i ? from_ : tokens.length - 1, tokens.length]);
      maybe = true;
    }
  }
  if (taken.length === 0 && missed.length === 0) return none;

  let rest = "";
  let done = 0;
  for (const [from, to] of [...cut].sort((a, b) => a[0] - b[0])) {
    const start = tokens[from]?.from ?? 0;
    const end = tokens[to - 1]?.to ?? start;
    rest += `${text.slice(done, Math.max(done, start))}, `;
    done = Math.max(done, end);
  }
  rest += text.slice(done);

  // Each element is a brand and a thing together ("Dial bar soap"), or, when no row is both, each by itself.
  // A heading is each of its halves too: no "chocolate and candy" is no chocolate milk either.
  const halves = taken.flatMap(({ terms }) => terms.flatMap(({ joined, groups, words }) => (joined && groups ? words.flatMap((word) => index.get(word) ?? []).map((term) => [term]) : [])));
  const tests = taken.flatMap(({ terms }) => (terms.length > 1 && !products.some((p) => terms.every((t) => hit(p, t).length > 0)) ? terms.map((t) => [t]) : [terms])).concat(halves);
  const isFood = ({ terms }: Element) => terms.some(({ type, words }) => type !== "brand" && words.some((word) => HEALTH.has(word) || FOODS.has(word)));
  // A flavor is on the row or it isn't, and nobody bakes a bag of Lay's into a pizza. Only the rest could be hidden inside.
  // Nor is "Milk Chocolate" or "Ham & Cheddar" when that's the name of a kind they can see.
  const holds = taken.filter((e) => !e.maybe && !e.item && !e.terms.every(({ whole, words }) => whole && words.length > 1) && isFood(e) && !e.terms.every(({ words }) => words.join(" ") === "cookie cream") && !e.terms.some(({ type }) => type === "brand") && e.terms.some(({ type, words }) => type !== "flavor" || words.some((word) => HEALTH.has(word) || word === "cheddar")));
  /** An assortment that doesn't print what's in it can't be cleared of anything of its sort. */
  const mixed = (p: Product) => /party pack|miniatures|flavors of/i.test(p.name) && !p.kinds;
  const about = new Set(tests.flatMap((terms) => (terms.every(({ type }) => type === "other") ? [] : products.filter((p) => terms.every((t) => hit(p, t).length > 0)).map((p) => p.group))));
  const allow: Refusal["allow"] = (p) => {
    let kinds = p.kinds;
    for (const terms of tests) {
      const hits = terms.map((t) => hit(p, t));
      if (hits.every((one) => one === "all")) return "gone";
      if (hits.some((one) => one !== "all" && one.length === 0)) continue;
      const gone = new Set(hits.flatMap((one) => (one === "all" ? [] : one)));
      kinds = kinds?.filter((kind) => !gone.has(kind));
      if (kinds?.length === 0) return "gone";
    }
    if (mixed(p) && about.has(p.group)) return "gone";
    if (holds.some((e) => couldHold(p, e.terms.flatMap(({ words }) => (words.join(" ") === "peanut butter" ? ["macadamia"] : words)), Boolean(e.without)))) return "inside";
    return kinds === p.kinds ? p : { ...p, kinds };
  };
  const label = ({ terms, from, to }: Element) => {
    const [first] = terms;
    let end = to;
    while (end - from > 1 && TRAIL.test(at(end - 1))) end -= 1;
    const typed = text.slice(tokens[from]?.from, tokens[end - 1]?.to);
    return terms.length === 1 && first?.label ? first.label : typed;
  };
  const left = new Map(taken.filter(({ maybe }) => !maybe).map((e): [string, Left] => [label(e), { name: label(e), words: e.terms.flatMap(({ words }) => words), food: isFood(e), listed: products.some((p) => e.terms.every((t) => hit(p, t).length > 0)), kindsOf: (p) => shortKinds(p).filter((_, i) => e.terms.every((t) => { const got = hit(p, t); return got !== "all" && got.includes(p.kinds?.[i] ?? ""); })) }]));
  return { rest, left: [...left.values()], unread: missed, said, maybe, health: taken.some(({ terms, maybe }) => !maybe && terms.some(forHealth)), allow, all };
}
