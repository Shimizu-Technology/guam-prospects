import { fold, searchItems } from "../../kit/search";
import type { LabelName } from "./art/labels";
import type { LiquidName } from "./art/liquids";

export const BUSINESS = {
  legalName: "Pepsi-Cola Bottling Company of Guam, Inc.",
  tradeName: "Pepsi Guam Bottling",
  street: "210 Rojas Street, Harmon Industrial Park",
  city: "Tamuning, Guam 96913",
  phone: "(671) 646-6941",
  phoneHref: "tel:+16716466941",
} as const;

/** The space is a hard one, so the number never splits across two lines. */
export const ASK_CONTACT = { label: BUSINESS.tradeName, phone: BUSINESS.phone.replace(" ", "\u00a0") };

export type Group = "cans" | "more" | "local" | "fountain";

export interface Product {
  id: string;
  /** The name as a buyer would say it. */
  name: string;
  /** Size and case count when the pack is known, otherwise what kind of drink it is. */
  detail: string;
  /** True when `detail` is a real pack size. */
  packed: boolean;
  group: Group;
  art: "box" | "base" | "tank" | "bottle" | "can" | "glass" | "ice";
  liquid?: LiquidName;
  /** The color band on its bottle, can or carton. */
  label?: LabelName;
  /** Empty when we don't know whose it is. */
  brand: string;
  sugarFree?: boolean;
  /** Listed under "Water and ice", apart from what is bottled here. */
  apart?: boolean;
  question: string;
  /** What else people type when they want this. */
  words: string;
}

/** Everything ordered from the company in 2025 or 2026, plus what its Guam Product Seal names. */
export const PRODUCTS: Product[] = [
  {
    id: "pepsi-20oz",
    name: "Pepsi",
    detail: "20 oz bottles, 24 per box",
    packed: true,
    group: "cans",
    art: "bottle",
    label: "pepsi",
    brand: "Pepsi",
    question: "What would a box of 24 Pepsi 20 oz bottles cost us, and when could you deliver?",
    words: "pepsi cola soda pop soft drink plastic bottle bottles cooler",
  },
  {
    id: "pepsi-cans",
    name: "Pepsi",
    detail: "12 oz cans, 24 per box",
    packed: true,
    group: "cans",
    art: "can",
    label: "pepsi",
    brand: "Pepsi",
    question: "What would a box of 24 Pepsi 12 oz cans cost us, and when could you deliver?",
    words: "pepsi cola soda pop soft drink can cans cooler",
  },
  {
    id: "dew-cans",
    name: "Mountain Dew",
    detail: "12 oz cans, 24 per box",
    packed: true,
    group: "cans",
    art: "can",
    label: "dew",
    brand: "Mountain Dew",
    question: "What would a box of 24 Mountain Dew 12 oz cans cost us, and when could you deliver?",
    words: "mtn dew mountain dew soda pop soft drink can cans cooler",
  },
  {
    id: "dr-pepper-20oz",
    name: "Dr Pepper",
    detail: "20 oz bottles, 24 per box",
    packed: true,
    group: "cans",
    art: "bottle",
    label: "drPepper",
    brand: "Dr Pepper",
    question: "What would a box of 24 Dr Pepper 20 oz bottles cost us, and when could you deliver?",
    words: "dr. pepper drpepper doctor pepper soda pop soft drink plastic bottle bottles cooler",
  },
  {
    id: "dr-pepper-cans",
    name: "Dr Pepper",
    detail: "12 oz cans, 24 per box",
    packed: true,
    group: "cans",
    art: "can",
    label: "drPepper",
    brand: "Dr Pepper",
    question: "What would a box of 24 Dr Pepper 12 oz cans cost us, and when could you deliver?",
    words: "dr. pepper drpepper doctor pepper soda pop soft drink can cans cooler",
  },
  {
    id: "diet-dr-pepper-cans",
    name: "Diet Dr Pepper",
    detail: "12 oz cans, two 12-packs per box",
    packed: true,
    group: "cans",
    art: "can",
    label: "dietDrPepper",
    brand: "Dr Pepper",
    sugarFree: true,
    question: "What would a box of Diet Dr Pepper 12 oz cans cost us, and when could you deliver?",
    words: "dr. pepper drpepper doctor pepper sugar free zero 24 soda pop soft drink can cans cooler",
  },
  {
    id: "aw-root-beer-20oz",
    name: "A&W Root Beer",
    detail: "20 oz bottles, 24 per box",
    packed: true,
    group: "cans",
    art: "bottle",
    label: "aw",
    brand: "A&W",
    question: "What would a box of 24 A&W Root Beer 20 oz bottles cost us, and when could you deliver?",
    words: "a&w aw rootbeer soda pop soft drink plastic bottle bottles cooler",
  },
  {
    id: "aw-root-beer-cans",
    name: "A&W Root Beer",
    detail: "12 oz cans, 24 per box",
    packed: true,
    group: "cans",
    art: "can",
    label: "aw",
    brand: "A&W",
    question: "What would a box of 24 A&W Root Beer 12 oz cans cost us, and when could you deliver?",
    words: "a&w aw rootbeer soda pop soft drink can cans cooler",
  },
  {
    id: "7up-cans",
    name: "7UP",
    detail: "12 oz cans, 24 per box",
    packed: true,
    group: "cans",
    art: "can",
    label: "sevenUp",
    brand: "7UP",
    question: "What would a box of 24 7UP 12 oz cans cost us, and when could you deliver?",
    words: "7up lemon lime soda pop soft drink can cans cooler",
  },
  {
    id: "orange-crush-cans",
    name: "Orange Crush",
    detail: "12 oz cans, 24 per box",
    packed: true,
    group: "cans",
    art: "can",
    label: "orangeCrush",
    brand: "Crush",
    question: "What would a box of 24 Orange Crush 12 oz cans cost us, and when could you deliver?",
    words: "crush orange soda pop soft drink can cans cooler",
  },
  {
    id: "strawberry-crush-cans",
    name: "Strawberry Crush",
    detail: "12 oz cans, 24 per box",
    packed: true,
    group: "cans",
    art: "can",
    label: "strawberryCrush",
    brand: "Crush",
    question: "What would a box of 24 Strawberry Crush 12 oz cans cost us, and when could you deliver?",
    words: "crush strawberry soda pop soft drink can cans cooler",
  },
  {
    id: "hawaiian-punch-cans",
    name: "Hawaiian Punch Original Red",
    detail: "12 oz cans, 24 per box",
    packed: true,
    group: "cans",
    art: "can",
    label: "hawaiianPunch",
    brand: "Hawaiian Punch",
    question: "What would a box of 24 Hawaiian Punch Original Red 12 oz cans cost us, and when could you deliver?",
    words: "fruit punch juice drink  can cans cooler",
  },
  {
    id: "brisk-lemon-cans",
    name: "Lipton Brisk Lemon",
    detail: "12 oz cans, 24 per box",
    packed: true,
    group: "cans",
    art: "can",
    label: "briskLemon",
    brand: "Lipton Brisk",
    question: "What would a box of 24 Lipton Brisk Lemon 12 oz cans cost us, and when could you deliver?",
    words: "iced tea  can cans cooler",
  },
  {
    id: "gatorade",
    name: "Gatorade",
    detail: "Cool Blue, Fruit Punch, Lemon-Lime, Orange, Frost Glacier Freeze and Frost Glacier Cherry, plus Zero",
    packed: false,
    group: "more",
    art: "glass",
    liquid: "coolBlue",
    sugarFree: true,
    brand: "Gatorade",
    question: "Which sizes and case counts does Gatorade come in, and which flavors do you have now?",
    words: "sports drink electrolyte gatoraid zero sugar free",
  },
  {
    id: "baja-blast",
    name: "Mountain Dew Baja Blast",
    detail: "Soft drink. Ask how it’s packed",
    packed: false,
    group: "more",
    art: "glass",
    liquid: "baja",
    brand: "Mountain Dew",
    question: "How does Mountain Dew Baja Blast come, and in what sizes?",
    words: "mtn dew mountain dew soda pop soft drink",
  },
  {
    id: "brisk-raspberry",
    name: "Lipton Brisk Raspberry Tea",
    detail: "Iced tea. Ask how it’s packed",
    packed: false,
    group: "more",
    art: "glass",
    liquid: "raspberryTea",
    brand: "Lipton Brisk",
    question: "How does the Lipton Brisk Raspberry Tea come, and in what sizes?",
    words: "iced tea",
  },
  {
    id: "tropicana-punch",
    name: "Tropicana Fruit Punch",
    detail: "Fruit drink. Ask how it’s packed",
    packed: false,
    group: "more",
    art: "glass",
    liquid: "punch",
    brand: "Tropicana",
    question: "How does the Tropicana Fruit Punch come, and in what sizes?",
    words: "juice",
  },
  {
    id: "lemon-lime-soda",
    name: "Lemon-lime soda",
    detail: "Ask which brand, and how it’s packed",
    packed: false,
    group: "more",
    art: "glass",
    liquid: "lemonLime",
    brand: "",
    question: "Which lemon-lime soda do you have, and how is it packed?",
    words: "lemon lime carbonated soda pop soft drink",
  },
  {
    id: "root-beer-soda",
    name: "Root beer soda",
    detail: "Ask which brand, and how it’s packed",
    packed: false,
    group: "more",
    art: "glass",
    liquid: "rootBeer",
    brand: "",
    question: "Which root beer do you have, and how is it packed?",
    words: "rootbeer carbonated soda pop soft drink",
  },
  {
    id: "chamorro-punch",
    name: "Chamorro Punch",
    detail: "Our own punch",
    packed: false,
    group: "local",
    art: "glass",
    liquid: "punch",
    brand: "Chamorro Punch",
    question: "Which sizes does Chamorro Punch come in, and how many to a case?",
    words: "chamoru chamorro fruit punch local guam made juice drink",
  },
  {
    id: "chamorro-cha",
    name: "Chamorro Cha Lemon Tea",
    detail: "Launched in March 2015. Ask if it’s available",
    packed: false,
    group: "local",
    art: "glass",
    liquid: "tea",
    brand: "Chamorro Cha",
    question: "Is Chamorro Cha Lemon Tea available now, and in which sizes?",
    words: "chamoru chamorro cha chå iced tea local guam",
  },
  {
    id: "hanom-water",
    name: "Hanom water",
    detail: "Our drinking water",
    packed: false,
    group: "local",
    art: "glass",
    liquid: "water",
    apart: true,
    brand: "Hanom",
    question: "Which sizes does Hanom water come in, and how many to a case?",
    words: "hånom bottled water drinking water",
  },
  {
    id: "ice",
    name: "Packaged ice",
    detail: "Ask for sizes",
    packed: false,
    group: "local",
    art: "ice",
    apart: true,
    brand: "",
    question: "Which sizes does your packaged ice come in, and could you deliver it to us?",
    words: "ice bag bags bagged cubes",
  },
  {
    id: "pepsi-bib",
    name: "Pepsi-Cola syrup",
    detail: "5-gallon bag-in-box",
    packed: true,
    group: "fountain",
    art: "box",
    liquid: "cola",
    brand: "Pepsi",
    question: "What would a 5-gallon box of Pepsi-Cola syrup cost us, and when could you deliver?",
    words: "pepsi bib bag in box fountain soda pop soft drink post mix 5 gal syrup",
  },
  {
    id: "dr-pepper-bib",
    name: "Dr Pepper syrup",
    detail: "5-gallon bag-in-box",
    packed: true,
    group: "fountain",
    art: "box",
    liquid: "drPepper",
    brand: "Dr Pepper",
    question: "What would a 5-gallon box of Dr Pepper syrup cost us, and when could you deliver?",
    words: "dr. pepper drpepper doctor pepper bib bag in box fountain soda pop soft drink post mix 5 gal syrup",
  },
  {
    id: "mug-bib",
    name: "Mug Root Beer syrup",
    detail: "5-gallon bag-in-box",
    packed: true,
    group: "fountain",
    art: "box",
    liquid: "rootBeer",
    brand: "Mug",
    question: "What would a 5-gallon box of Mug Root Beer syrup cost us, and when could you deliver?",
    words: "rootbeer bib bag in box fountain soda pop soft drink post mix 5 gal syrup",
  },
  {
    id: "dew-bib",
    name: "Mountain Dew syrup",
    detail: "5-gallon bag-in-box",
    packed: true,
    group: "fountain",
    art: "box",
    liquid: "dew",
    brand: "Mountain Dew",
    question: "What would a 5-gallon box of Mountain Dew syrup cost us, and when could you deliver?",
    words: "mtn dew mountain dew bib bag in box fountain soda pop soft drink post mix 5 gal syrup",
  },
  {
    id: "sugar-free-cola-base",
    name: "Sugar-free cola base",
    detail: "Beverage base. Ask how it’s packed",
    packed: false,
    group: "fountain",
    art: "base",
    liquid: "dietCola",
    sugarFree: true,
    brand: "",
    question: "How is the sugar-free cola base packed and hooked up, and what would it cost us?",
    words: "diet cola zero sugarfree soda pop soft drink fountain",
  },
  {
    id: "lemon-lime-base",
    name: "Lemon-lime base",
    detail: "Beverage base. Ask how it’s packed",
    packed: false,
    group: "fountain",
    art: "base",
    liquid: "lemonLime",
    brand: "",
    question: "How is the lemon-lime base packed and hooked up, and what would it cost us?",
    words: "lemon lime sweetened soda pop soft drink fountain",
  },
  {
    id: "lemonade-base",
    name: "Yellow lemonade base",
    detail: "Beverage base. Ask how it’s packed",
    packed: false,
    group: "fountain",
    art: "base",
    liquid: "lemonade",
    brand: "",
    question: "How is the yellow lemonade base packed and hooked up, and what would it cost us?",
    words: "lemonade fountain",
  },
  {
    id: "orange-lemon-lime-base",
    name: "Sugar-free orange lemon-lime base",
    detail: "Beverage base. Ask how it’s packed",
    packed: false,
    group: "fountain",
    art: "base",
    liquid: "orange",
    label: "orangeBase",
    sugarFree: true,
    brand: "",
    question: "How is the sugar-free orange lemon-lime base packed and hooked up, and what would it cost us?",
    words: "diet zero sugarfree orange lemon lime fountain",
  },
  {
    id: "7up-fountain",
    name: "7UP for the fountain",
    detail: "Ask how it’s packed",
    packed: false,
    group: "fountain",
    art: "base",
    liquid: "lemonLime",
    label: "sevenUp",
    brand: "7UP",
    question: "How does 7UP come for the fountain, and what would it cost us?",
    words: "7up lemon lime fountain soda pop soft drink",
  },
  {
    id: "co2",
    name: "CO2 for fountain systems",
    detail: "Carbon dioxide. Ask how it’s supplied",
    packed: false,
    group: "fountain",
    art: "tank",
    brand: "",
    question: "We need CO2 for our soda fountain. How do you supply it?",
    words: "co2 co₂ carbon dioxide gas tank carbonation",
  },
];

export function product(id: string): Product {
  const found = PRODUCTS.find((p) => p.id === id);
  if (!found) throw new Error(`Unknown product ${id}`);
  return found;
}

/** The seven drinks on the fountain, in the order the nozzles stand. */
export interface Drink {
  id: string;
  productId: string;
  name: string;
  /** What the nameplate and the box say, one or two lines. */
  plate: string[];
  liquid: LiquidName;
  color: string;
  dark: string;
  hose: string;
  bagInBox: boolean;
}

export const DRINKS: Drink[] = [
  { id: "pepsi", productId: "pepsi-bib", name: "Pepsi-Cola", plate: ["Pepsi"], liquid: "cola", color: "#1a47b0", dark: "#0e2a72", hose: "#3d78f0", bagInBox: true },
  { id: "dr-pepper", productId: "dr-pepper-bib", name: "Dr Pepper", plate: ["Dr Pepper"], liquid: "drPepper", color: "#8c1c22", dark: "#560f14", hose: "#d2453f", bagInBox: true },
  { id: "mug", productId: "mug-bib", name: "Mug Root Beer", plate: ["Mug"], liquid: "rootBeer", color: "#8d4513", dark: "#572908", hose: "#dd8a38", bagInBox: true },
  { id: "sugar-free-cola", productId: "sugar-free-cola-base", name: "Sugar-free cola", plate: ["Sugar-free", "cola"], liquid: "dietCola", color: "#46566e", dark: "#2a3648", hose: "#94abc9", bagInBox: false },
  { id: "lemon-lime", productId: "lemon-lime-base", name: "Lemon-lime", plate: ["Lemon-lime"], liquid: "lemonLime", color: "#147a55", dark: "#0a4c35", hose: "#3fc992", bagInBox: false },
  { id: "lemonade", productId: "lemonade-base", name: "Yellow lemonade", plate: ["Yellow", "lemonade"], liquid: "lemonade", color: "#8a6a00", dark: "#5b4500", hose: "#f2cf3a", bagInBox: false },
  { id: "dew", productId: "dew-bib", name: "Mountain Dew", plate: ["Mtn Dew"], liquid: "dew", color: "#2f7d17", dark: "#1c5410", hose: "#7ac93a", bagInBox: true },
];

/** In the order they stand on the page, from the cooler out front to the wall in back. */
export const GROUPS: { id: Group; label: string; title: string; note?: string }[] = [
  { id: "cans", label: "Cans & bottles", title: "Cans and bottles" },
  { id: "more", label: "Gatorade & more", title: "Gatorade and more", note: "Ask us which sizes these come in." },
  { id: "local", label: "Local & ice", title: "Bottled on Guam", note: "Ask us which sizes these come in." },
  { id: "fountain", label: "Fountain & CO2", title: "For the fountain", note: "The four syrups come in 5-gallon bag-in-box. Ask us how the rest is packed and hooked up." },
];

const FLAVORS = ["Cool Blue", "Fruit Punch", "Lemon-Lime", "Orange", "Frost Glacier Freeze", "Frost Glacier Cherry", "Zero"];

const GATORADE_ZERO: Product = {
  ...product("gatorade"),
  name: "Gatorade Zero",
  detail: "Sports drink. Ask how it’s packed",
  question: "Which sizes and case counts does Gatorade Zero come in?",
};

/** Supplied before 2025, so not on the list. `how` is the pack it came in, where that's known. */
const PAST: { names: string[]; how?: string; ids: string[] }[] = [
  { names: ["diet pepsi", "pepsi diet"], how: "It was for the fountain, in a 3-gallon bag-in-box.", ids: ["sugar-free-cola-base"] },
  { names: ["cherry pepsi", "wild cherry pepsi", "pepsi wild cherry", "pepsi cherry"], how: "It was for the fountain, in a 3-gallon bag-in-box.", ids: ["pepsi-bib"] },
  { names: ["code red", "mtn dew code red", "mountain dew code red"], how: "It was for the fountain, in a 3-gallon bag-in-box.", ids: ["dew-bib"] },
  { names: ["pepsi free", "caffeine free pepsi", "pepsi caffeine free", "decaf pepsi"], how: "It was in 12 oz cans.", ids: ["pepsi-cans"] },
  { names: ["7up bottle", "7up 20 oz", "7up 20 oz bottle", "7up plastic bottle"], how: "It was in 20 oz bottles.", ids: ["7up-cans", "7up-fountain"] },
  { names: ["blue cherry", "gatorade blue cherry", "fierce blue cherry", "gatorade fierce blue cherry", "gatorade fierce"], ids: ["gatorade"] },
  { names: ["strawberry watermelon", "gatorade strawberry watermelon", "gatorade strawberry", "gatorade watermelon"], ids: ["gatorade"] },
  { names: ["rain berry", "gatorade rain berry", "frost rain berry"], ids: ["gatorade"] },
  { names: ["g2", "gatorade g2"], ids: ["gatorade"] },
];

/** Drinks people ask for by name that we haven't listed, and something on the list to offer beside the answer. */
const OTHERS: { names: string[]; ids: string[] }[] = [
  { names: ["sprite", "starry", "sierra mist", "mist twst"], ids: ["7up-cans", "7up-fountain", "lemon-lime-base"] },
  { names: ["coke", "coca cola", "cocacola", "coca", "rc cola", "rc"], ids: ["pepsi-20oz", "pepsi-cans", "pepsi-bib"] },
  { names: ["mello yello", "mellow yellow"], ids: ["dew-cans", "dew-bib"] },
  { names: ["barqs", "barq"], ids: ["aw-root-beer-20oz", "aw-root-beer-cans", "mug-bib"] },
  { names: ["powerade", "bodyarmor", "body armor"], ids: ["gatorade"] },
  { names: ["fanta", "sunkist"], ids: ["orange-crush-cans", "strawberry-crush-cans"] },
  { names: ["aquafina", "dasani", "evian", "fiji", "fiji water"], ids: ["hanom-water"] },
  { names: ["nestea", "snapple", "arizona", "pure leaf", "fuze", "fuze tea"], ids: ["brisk-lemon-cans", "brisk-raspberry"] },
  { names: ["minute maid", "country time"], ids: ["lemonade-base"] },
  { names: ["hi c", "hic", "kool aid", "koolaid"], ids: ["chamorro-punch", "hawaiian-punch-cans", "tropicana-punch"] },
  { names: ["dr pepper zero", "zero dr pepper"], ids: ["diet-dr-pepper-cans"] },
];

const BRANDS: { name: string; names: string }[] = [
  { name: "Pepsi", names: "pepsi" },
  { name: "Mountain Dew", names: "mountain dew mtn dew" },
  { name: "Dr Pepper", names: "dr pepper drpepper doctor pepper" },
  { name: "A&W", names: "aw" },
  { name: "Mug", names: "mug" },
  { name: "7UP", names: "7up" },
  { name: "Crush", names: "crush" },
  { name: "Hawaiian Punch", names: "hawaiian punch" },
  { name: "Lipton Brisk", names: "lipton brisk" },
  { name: "Gatorade", names: "gatorade" },
  { name: "Tropicana", names: "tropicana" },
  { name: "Chamorro Punch", names: "chamorro punch" },
  { name: "Hanom", names: "hanom" },
];

const DIET = /\b(?:diet|zero|sugar ?free|sugarless|no sugar|light|lite|max)\b/;
/** Words that say how a drink is packed or what kind it is, never which one. */
const PLAIN = new Set("can cans bottle bottles box boxes case cases pack packs oz ounce liter litre gallon gal bib bag in syrup fountain soda pop drink drinks diet zero sugar free light lite max no the a of and with".split(" "));

export interface Found {
  hits: Product[];
  /** Set when what they typed isn't on the list, with what to say and what to show under it. */
  missing?: { before: boolean; note?: string; label: string; items: Product[] };
}

const textOf = (p: Product) => `${p.name} ${p.detail.replace("Ask", "")} ${p.words}`;
const one = (word: string) => (word.length > 3 ? word.replace(/s$/, "") : word);

/** What buyers type, with the short forms and slips particular to soft drinks put right. */
function clean(query: string): string {
  return fold(query)
    .replace(/\ba (?:and |n )?w\b/g, "aw")
    .replace(/\b(?:mt|mnt|mntn|mtn) ?dew\b/g, "mtn dew")
    .replace(/\b(?:7|seven) up\b/g, "7up")
    .replace(/\b(?:sirop|sirup|syrop|syrp|syrups)\b/g, "syrup")
    .replace(/\bc02\b/g, "co2")
    .replace(/\bcocacola\b/g, "coca cola");
}

/** "ice" is ice before it is iced tea, and "chamorro cha" isn't Chamorro Punch: whole words win when there are any. */
function whole(hits: Product[], asked: string): Product[] {
  const typed = asked.split(" ").map(one);
  if (typed.length === 1 && asked.length > 3) return hits;
  const exact = hits.filter((p) => {
    const has = new Set(fold(textOf(p)).split(" ").map(one));
    return typed.every((w) => has.has(w));
  });
  return exact.length > 0 ? exact : hits;
}

const isNamed = (row: { names: string[] }, asked: string) => row.names.some((n) => n.split(" ").map(one).join(" ") === asked.split(" ").map(one).join(" "));

/** Spelling, sizes and order belong to the kit's search; this adds only what is particular to soft drinks. */
export function findDrinks(query: string): Found {
  const asked = clean(query);
  const beside = (ids: string[]) => ({ label: "On this list instead", items: ids.map(product) });
  const past = (row: (typeof PAST)[number]): Found => ({ hits: [], missing: { before: true, note: row.how, ...beside(row.ids) } });
  const other = (row: (typeof OTHERS)[number]): Found => ({ hits: [], missing: { before: false, ...beside(row.ids) } });
  const sugarFree = { label: "Sugar-free on this list", items: PRODUCTS.filter((p) => p.sugarFree).map((p) => (p.id === "gatorade" ? GATORADE_ZERO : p)) };

  const before = PAST.find((row) => isNamed(row, asked));
  if (before) return past(before);
  const unlisted = OTHERS.find((row) => isNamed(row, asked));
  if (unlisted) return other(unlisted);

  const hits = whole(searchItems(PRODUCTS, asked, textOf), asked);
  if (hits.length > 0 || asked.length < 3) return { hits };

  // Halfway through typing a name we know.
  if (asked.length > 3) {
    const nearPast = searchItems(PAST, asked, (row) => row.names.join(" "))[0];
    if (nearPast) return past(nearPast);
    const nearOther = searchItems(OTHERS, asked, (row) => row.names.join(" "))[0];
    if (nearOther) return other(nearOther);
  }

  // The drink is one we know but the pack or flavor isn't: "mug cans", "gatorade grape".
  const words = asked.split(" ");
  for (let size = words.length - 1; size > 0; size -= 1) {
    for (let from = 0; from + size <= words.length; from += 1) {
      const part = words.slice(from, from + size);
      if (part.every((w) => PLAIN.has(w)) || part.join("").length < 3) continue;
      const phrase = part.join(" ");
      const row = PAST.find((r) => isNamed(r, phrase));
      if (row) return { hits: [], missing: { before: false, note: `We’ve supplied ${phrase} before. ${row.how ?? ""}`.trim(), ...beside(row.ids) } };
      const rival = OTHERS.find((r) => isNamed(r, phrase));
      if (rival) return DIET.test(asked) ? { hits: [], missing: { before: false, ...sugarFree } } : other(rival);
      const brand = searchItems(BRANDS, phrase, (b) => b.names)[0];
      if (!brand) continue;
      const items = PRODUCTS.filter((p) => p.brand === brand.name && (!DIET.test(asked) || p.sugarFree));
      if (items.length > 0) return { hits: [], missing: { before: false, label: `${brand.name} on this list`, items } };
    }
  }
  return { hits: [], missing: { before: false, ...(DIET.test(asked) ? sugarFree : { label: "", items: [] }) } };
}

/** Someone who searched for a flavor shouldn't have to type it again in the question. */
export function withFlavor(item: Product, query: string): Product {
  if (item.id !== "gatorade") return item;
  const words = clean(query).split(" ").filter(Boolean);
  const isBrand = (w: string) => w.length > 3 && searchItems(["gatorade"], w, (t) => t).length > 0;
  const rest = words.filter((w) => !isBrand(w) && (!PLAIN.has(w) || w === "zero")).join(" ");
  if (!rest) return item;
  const known = searchItems(FLAVORS, rest, (f) => f);
  if (known.length > 0 && known.length < FLAVORS.length) {
    const named = known.join(" or ");
    return { ...item, detail: named, question: `Which sizes and case counts does Gatorade ${named} come in?` };
  }
  if (!words.some(isBrand) && !PAST.some((row) => row.ids[0] === "gatorade" && isNamed(row, rest))) return item;
  return { ...item, detail: `Asking about ${rest}`, question: `Do you have Gatorade in ${rest}? If so, which sizes and case counts does it come in?` };
}
