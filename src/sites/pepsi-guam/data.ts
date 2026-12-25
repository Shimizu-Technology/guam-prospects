import { fold, searchItems } from "../../kit/search";
import type { LiquidName } from "./art/liquids";

export const BUSINESS = {
  legalName: "Pepsi-Cola Bottling Company of Guam, Inc.",
  tradeName: "Pepsi Guam Bottling",
  street: "210 Rojas Street, Harmon Industrial Park",
  city: "Tamuning, Guam 96913",
  phone: "(671) 646-6941",
  phoneHref: "tel:+16716466941",
} as const;

export const ASK_CONTACT = { label: BUSINESS.tradeName, phone: BUSINESS.phone };

export type Group = "cans" | "more" | "harmon" | "fountain";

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
  question: string;
  /** What else people type when they want this. */
  words: string;
}

export const PRODUCTS: Product[] = [
  {
    id: "pepsi-20oz",
    name: "Pepsi",
    detail: "20 oz bottles, 24 per box",
    packed: true,
    group: "cans",
    art: "bottle",
    liquid: "cola",
    question: "What would a box of 24 Pepsi 20 oz bottles cost us, and when could you deliver?",
    words: "pepsi cola soda pop soft drink plastic bottle cooler",
  },
  {
    id: "aw-root-beer-20oz",
    name: "A&W Root Beer",
    detail: "20 oz bottles, 24 per box",
    packed: true,
    group: "cans",
    art: "bottle",
    liquid: "rootBeer",
    question: "What would a box of 24 A&W Root Beer 20 oz bottles cost us, and when could you deliver?",
    words: "a&w aw rootbeer soda pop soft drink plastic bottle cooler",
  },
  {
    id: "diet-dr-pepper-cans",
    name: "Diet Dr Pepper",
    detail: "12 oz cans, two 12-packs per box",
    packed: true,
    group: "cans",
    art: "can",
    liquid: "drPepper",
    question: "What would a box of Diet Dr Pepper 12 oz cans cost us, and when could you deliver?",
    words: "dr. pepper drpepper doctor pepper sugar free soda pop soft drink can cooler 24",
  },
  {
    id: "hawaiian-punch-cans",
    name: "Hawaiian Punch Original Red",
    detail: "12 oz cans, 24 per box",
    packed: true,
    group: "cans",
    art: "can",
    liquid: "punch",
    question: "What would a box of 24 Hawaiian Punch Original Red 12 oz cans cost us, and when could you deliver?",
    words: "fruit punch juice drink can cooler",
  },
  {
    id: "gatorade",
    name: "Gatorade",
    detail: "Cool Blue, Fruit Punch, Lemon-Lime, Orange, Frost Glacier Freeze, Frost Glacier Cherry and Zero",
    packed: false,
    group: "more",
    art: "glass",
    liquid: "coolBlue",
    question: "Which sizes and case counts do the Gatorade flavors come in? We're interested in:",
    words: "sports drink electrolyte gatoraid zero sugar",
  },
  {
    id: "baja-blast",
    name: "Mountain Dew Baja Blast",
    detail: "Soft drink",
    packed: false,
    group: "more",
    art: "glass",
    liquid: "baja",
    question: "Which sizes does Mountain Dew Baja Blast come in, and how many to a case?",
    words: "mtn dew mt dew soda pop",
  },
  {
    id: "brisk-raspberry",
    name: "Lipton Brisk Raspberry Tea",
    detail: "Iced tea",
    packed: false,
    group: "more",
    art: "glass",
    liquid: "raspberryTea",
    question: "How does the Lipton Brisk Raspberry Tea come, and in what sizes?",
    words: "iced tea",
  },
  {
    id: "tropicana-punch",
    name: "Tropicana Fruit Punch",
    detail: "Fruit drink",
    packed: false,
    group: "more",
    art: "glass",
    liquid: "punch",
    question: "How does the Tropicana Fruit Punch come, and in what sizes?",
    words: "juice",
  },
  {
    id: "chamorro-punch",
    name: "Chamorro Punch",
    detail: "Our own punch",
    packed: false,
    group: "harmon",
    art: "glass",
    liquid: "punch",
    question: "Which sizes does Chamorro Punch come in, and how many to a case?",
    words: "chamoru chamorro fruit punch local guam made juice drink",
  },
  {
    id: "chamorro-cha",
    name: "Chamorro Cha Lemon Tea",
    detail: "Our own lemon tea",
    packed: false,
    group: "harmon",
    art: "glass",
    liquid: "tea",
    question: "Which sizes does Chamorro Cha Lemon Tea come in, and how many to a case?",
    words: "chamoru chamorro cha chå iced tea local guam made",
  },
  {
    id: "hanom-water",
    name: "Hanom water",
    detail: "Drinking water",
    packed: false,
    group: "harmon",
    art: "glass",
    liquid: "water",
    question: "Which sizes does Hanom water come in, and how many to a case?",
    words: "hånom bottled water drinking water local guam made",
  },
  {
    id: "ice",
    name: "Packaged ice",
    detail: "Bagged on Guam",
    packed: false,
    group: "harmon",
    art: "ice",
    question: "What bag sizes does your ice come in, and could you deliver it to us?",
    words: "ice bag bagged ice cubes local guam made",
  },
  {
    id: "pepsi-bib",
    name: "Pepsi-Cola syrup",
    detail: "5-gallon bag-in-box",
    packed: true,
    group: "fountain",
    art: "box",
    liquid: "cola",
    question: "What would a 5-gallon box of Pepsi-Cola syrup cost us, and when could you deliver?",
    words: "bib bag in box fountain soda pop soft drink post mix 5 gal pepsi",
  },
  {
    id: "dew-bib",
    name: "Mountain Dew syrup",
    detail: "5-gallon bag-in-box",
    packed: true,
    group: "fountain",
    art: "box",
    liquid: "dew",
    question: "What would a 5-gallon box of Mountain Dew syrup cost us, and when could you deliver?",
    words: "mtn dew mt dew bib bag in box fountain soda pop soft drink post mix 5 gal",
  },
  {
    id: "dr-pepper-bib",
    name: "Dr Pepper syrup",
    detail: "5-gallon bag-in-box",
    packed: true,
    group: "fountain",
    art: "box",
    liquid: "drPepper",
    question: "What would a 5-gallon box of Dr Pepper syrup cost us, and when could you deliver?",
    words: "dr. pepper drpepper doctor pepper bib bag in box fountain soda pop soft drink post mix 5 gal",
  },
  {
    id: "mug-bib",
    name: "Mug Root Beer syrup",
    detail: "5-gallon bag-in-box",
    packed: true,
    group: "fountain",
    art: "box",
    liquid: "rootBeer",
    question: "What would a 5-gallon box of Mug Root Beer syrup cost us, and when could you deliver?",
    words: "rootbeer bib bag in box fountain soda pop soft drink post mix 5 gal",
  },
  {
    id: "sugar-free-cola-base",
    name: "Sugar-free cola base",
    detail: "Fountain beverage base",
    packed: false,
    group: "fountain",
    art: "base",
    liquid: "dietCola",
    question: "How is the sugar-free cola base packed, and what would it cost us?",
    words: "diet cola sugarfree fountain soda pop soft drink syrup post mix",
  },
  {
    id: "lemon-lime-base",
    name: "Lemon-lime base",
    detail: "Fountain beverage base",
    packed: false,
    group: "fountain",
    art: "base",
    liquid: "lemonLime",
    question: "How is the lemon-lime base packed, and what would it cost us?",
    words: "lemon lime sweetened fountain soda pop soft drink syrup post mix",
  },
  {
    id: "lemonade-base",
    name: "Yellow lemonade base",
    detail: "Fountain beverage base",
    packed: false,
    group: "fountain",
    art: "base",
    liquid: "lemonade",
    question: "How is the yellow lemonade base packed, and what would it cost us?",
    words: "lemonade fountain syrup post mix",
  },
  {
    id: "co2",
    name: "CO2 for fountain systems",
    detail: "Carbon dioxide",
    packed: false,
    group: "fountain",
    art: "tank",
    question: "We need CO2 for our soda fountain. How do you supply it?",
    words: "co2 co₂ c02 carbon dioxide gas tank carbonation",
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
  { id: "dew", productId: "dew-bib", name: "Mountain Dew", plate: ["Mtn Dew"], liquid: "dew", color: "#2f7d17", dark: "#1c5410", hose: "#7ac93a", bagInBox: true },
  { id: "pepsi", productId: "pepsi-bib", name: "Pepsi-Cola", plate: ["Pepsi"], liquid: "cola", color: "#1a47b0", dark: "#0e2a72", hose: "#3d78f0", bagInBox: true },
  { id: "dr-pepper", productId: "dr-pepper-bib", name: "Dr Pepper", plate: ["Dr Pepper"], liquid: "drPepper", color: "#8c1c22", dark: "#560f14", hose: "#d2453f", bagInBox: true },
  { id: "mug", productId: "mug-bib", name: "Mug Root Beer", plate: ["Mug"], liquid: "rootBeer", color: "#8d4513", dark: "#572908", hose: "#dd8a38", bagInBox: true },
  { id: "sugar-free-cola", productId: "sugar-free-cola-base", name: "Sugar-free cola", plate: ["Sugar-free", "cola"], liquid: "dietCola", color: "#46566e", dark: "#2a3648", hose: "#94abc9", bagInBox: false },
  { id: "lemon-lime", productId: "lemon-lime-base", name: "Lemon-lime", plate: ["Lemon-lime"], liquid: "lemonLime", color: "#147a55", dark: "#0a4c35", hose: "#3fc992", bagInBox: false },
  { id: "lemonade", productId: "lemonade-base", name: "Yellow lemonade", plate: ["Yellow", "lemonade"], liquid: "lemonade", color: "#8a6a00", dark: "#5b4500", hose: "#f2cf3a", bagInBox: false },
];

export const GROUPS: { id: Group; label: string; title: string; note?: string }[] = [
  { id: "cans", label: "Cans & bottles", title: "Cans and bottles" },
  { id: "more", label: "Gatorade & more", title: "Gatorade and more", note: "Ask us which sizes these come in." },
  { id: "harmon", label: "Guam made & ice", title: "Guam made, and ice", note: "Ask us which sizes these come in." },
  { id: "fountain", label: "Fountain & CO2", title: "Fountain syrup and CO2", note: "The four syrups come in 5-gallon boxes. Ask us how the bases and CO2 are packed." },
];

/** Drinks people ask for by name that aren't on our list, and the nearest thing that is. */
const NEAREST: { asked: string; names: string[]; ids: string[] }[] = [
  { asked: "Sprite, 7UP or Starry", names: ["sprite", "7up", "7 up", "seven up", "starry", "sierra mist", "sprite zero"], ids: ["lemon-lime-base"] },
  { asked: "Diet Pepsi or Pepsi Zero", names: ["diet pepsi", "pepsi diet", "pepsi zero", "pepsi zero sugar", "pepsi max", "sugar free pepsi"], ids: ["sugar-free-cola-base"] },
  { asked: "Diet Coke or Coke Zero", names: ["diet coke", "coke diet", "coke zero", "zero coke", "coke light"], ids: ["sugar-free-cola-base"] },
  { asked: "Coca-Cola", names: ["coke", "coca cola", "cocacola", "rc cola", "coca"], ids: ["pepsi-bib", "pepsi-20oz"] },
  { asked: "Dr Pepper Zero", names: ["dr pepper zero", "zero dr pepper"], ids: ["diet-dr-pepper-cans"] },
  { asked: "Diet Mountain Dew", names: ["diet mountain dew", "diet mtn dew", "diet dew", "mountain dew zero", "mtn dew zero"], ids: ["dew-bib", "baja-blast"] },
  { asked: "Mello Yello", names: ["mello yello", "mellow yellow"], ids: ["dew-bib"] },
  { asked: "Barq's", names: ["barqs", "barq"], ids: ["mug-bib", "aw-root-beer-20oz"] },
  { asked: "Powerade", names: ["powerade", "bodyarmor", "body armor"], ids: ["gatorade"] },
  { asked: "Aquafina or Dasani", names: ["aquafina", "dasani", "evian"], ids: ["hanom-water"] },
  { asked: "Nestea, Snapple or AriZona", names: ["nestea", "snapple", "arizona", "pure leaf", "fuze"], ids: ["chamorro-cha", "brisk-raspberry"] },
  { asked: "Minute Maid", names: ["minute maid", "country time"], ids: ["lemonade-base"] },
  { asked: "Hi-C or Kool-Aid", names: ["hi c", "hic", "kool aid", "koolaid"], ids: ["chamorro-punch", "hawaiian-punch-cans", "tropicana-punch"] },
];

export interface Found {
  hits: Product[];
  /** Set when what they typed is a drink we know but don't list. */
  nearest?: { asked: string; items: Product[] };
}

const textOf = (p: Product) => `${p.name} ${p.detail} ${p.words}`;

/** Spelling, sizes and order belong to the kit's search; this adds only what is particular to soft drinks. */
export function findDrinks(query: string): Found {
  const asked = fold(query).replace(/\ba (?:and |n )?w\b/, "aw").replace(/\bmt\b/, "mtn");
  const near = (row: (typeof NEAREST)[number]) => ({ asked: row.asked, items: row.ids.map(product) });
  const known = NEAREST.find((row) => row.names.includes(asked));
  if (known) return { hits: [], nearest: near(known) };
  const hits = searchItems(PRODUCTS, asked, textOf);
  if (hits.length > 0 || asked.length < 4) return { hits };
  const close = searchItems(NEAREST, asked, (row) => row.names.join(" "))[0];
  return close ? { hits, nearest: near(close) } : { hits };
}
