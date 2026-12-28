import raw from "./products.json";

export type LayerId = "frappe" | "coffee" | "tea" | "smoothie" | "syrup";
export type BandId = "cups" | LayerId | "machines";

export interface Product {
  id: string;
  name: string;
  brand: string;
  layer: LayerId;
  group: string;
  /** Empty when the business doesn't publish a size for the item. */
  pack: string;
  warns: Warns;
}

/** What an item's own page prints for someone with an allergy, and nothing more. All 84 pages read 2026-12-26. */
export interface Warns {
  /** In the page's own words: "milk and coconut". */
  lists?: string;
  /** The same foods, one word each, for the search. */
  foods: string[];
  facility?: string;
  /** Whey, with no ingredients on its page. */
  askMilk?: boolean;
}

const FACILITY = "wheat, soy, eggs, peanuts and other tree nuts";
const WARNS = new Map<string, Warns>([
  ["thai-tea", { lists: "milk and coconut", foods: ["milk", "coconut"], facility: FACILITY }],
  ["green-tea-matcha", { lists: "milk and coconut", foods: ["milk", "coconut"], facility: FACILITY }],
  ["java-chip", { lists: "milk, coconut oil and soya lecithin", foods: ["milk", "coconut", "soy"], facility: FACILITY }],
  ["puremade-white-chocolate-sauce", { lists: "milk", foods: ["milk"] }],
  ["puremade-caramel-sauce", { lists: "milk", foods: ["milk"] }],
  ["vanilla-whey-protein", { foods: [], askMilk: true }],
  ["chocolate-whey-protein", { foods: [], askMilk: true }],
]);
const NOTHING: Warns = { foods: [] };

/** Said on the item, wherever it's listed. What's in it and where it's made are two lines. */
export const warnings = ({ warns: { lists, facility, askMilk } }: Product): string[] =>
  [lists && `Supplier lists ${lists}`, facility && `Made in a facility that processes ${facility}`, askMilk && "Ask about milk"].filter((line) => typeof line === "string");

/** Keep "3-gallon" and "8 oz" in one piece when a line wraps. */
const hold = (size: string) => size.replace(/(\d)-(?=gallon)/g, "$1-\u2060").replace(/(\d)–(?=\d)/g, "$1–\u2060").replace(/(\d+) per case/, "$1\u00a0per\u00a0case").replace(/(\d) (?=(?:lb|oz|kg|g|gallon)\b)/g, "$1\u00a0");

export const PRODUCTS = (raw as Product[]).map((p) => ({ ...p, pack: hold(p.pack), warns: WARNS.get(p.id) ?? NOTHING }));

export interface Layer {
  id: LayerId;
  name: string;
  /** Lettered on the glass. */
  short: string;
  /** Groups in reading order. */
  groups?: string[];
  /** Plural noun for "See all 31 …". */
  noun: string;
  color: string;
  /** Text color that reads on `color`. */
  on: string;
  line: string;
  /** The same, where a phone has room for two lines. */
  brief: string;
  /** Four or five items to show first, chosen to cover the brands. */
  first: string[];
}

export const ESPRESSO = "#2A150B";
export const CREAM = "#F7F2E2";

/** Top of the drink to the bottom. */
export const LAYERS: Layer[] = [
  {
    id: "frappe",
    name: "Frappe powder",
    short: "Frappe powder",
    groups: ["Blended Coffee", "Blended Tea", "Blended Crème", "Add-ins"],
    noun: "powders",
    color: "#A9B55C",
    on: ESPRESSO,
    line: "Blended coffee, tea and crème powders, plus whey protein and powdered peanut butter.",
    brief: "Coffee, tea and crème powders, whey and peanut butter.",
    first: ["taro", "aiya-matcha-zen-cafe-blend", "java-chip", "tiger-spice-chai"],
  },
  {
    id: "coffee",
    name: "Coffee",
    short: "Coffee",
    groups: ["Lavazza", "Mountanos", "Devil Mountain"],
    noun: "coffees",
    color: "#3A1D10",
    on: CREAM,
    line: "Lavazza espresso and filter coffee, Kona and Jamaican Blue Mountain from Mountanos, and Devil Mountain’s Black Label.",
    brief: "Lavazza, Mountanos and Devil Mountain’s Black Label.",
    first: ["lavazza-super-crema", "lavazza-gran-espresso", "colombian-supremo", "kona-fancy"],
  },
  {
    id: "tea",
    name: "Tea",
    short: "Tea",
    noun: "teas",
    color: "#D07A24",
    on: ESPRESSO,
    line: "Iced tea in sizes up to 3 gallons, and boxes of tea bags.",
    brief: "Iced tea in sizes up to 3 gallons, and boxes of tea bags.",
    first: [
      "shangri-la-tropical-passion-iced-tea-3-gallon-box-of-20",
      "tropical-green-iced-tea-1-gallon-box-of-50",
      "japanese-sencha-tea-box-of-50",
      "organic-earl-grey",
    ],
  },
  {
    id: "smoothie",
    name: "Smoothie base",
    short: "Smoothie",
    groups: ["Dr. Smoothie", "Lotus Energy"],
    noun: "smoothie bases",
    color: "#F6BC45",
    on: ESPRESSO,
    line: "Dr. Smoothie 100% Crushed in 46 oz bottles, 6 per case. Lotus Energy fruit concentrate in half-gallon jugs.",
    brief: "Dr. Smoothie 100% Crushed and Lotus Energy fruit concentrate.",
    first: [
      "100-crushed-mango",
      "100-crushed-strawberry",
      "100-crushed-strawberry-banana",
      "mango-passion-lotus-fruit-fusion-concentrate",
      "strawberry-lotus-fruit-fusion-concentrate",
    ],
  },
  {
    id: "syrup",
    name: "Syrups & sauces",
    short: "Syrup",
    groups: ["Original Syrups", "Puremade Syrups", "Puremade Zero Sugar", "Sugar Free Syrups", "Puremade Sauces"],
    noun: "syrups and sauces",
    color: "#A3173A",
    on: CREAM,
    line: "Torani: 15 original, 6 Puremade, 3 Puremade Zero Sugar and 4 Sugar Free syrups, plus 3 sauces.",
    brief: "31 from Torani, sugar free ones too.",
    first: ["puremade-vanilla-syrup", "brown-sugar-cinnamon-syrup", "passion-fruit-syrup", "puremade-dark-chocolate-sauce"],
  },
];

export const layerById = Object.fromEntries(LAYERS.map((l) => [l.id, l])) as Record<LayerId, Layer>;
const byId = new Map(PRODUCTS.map((p) => [p.id, p]));
export function product(id: string): Product {
  const found = byId.get(id);
  if (!found) throw new Error(`No product ${id}`);
  return found;
}
export const countIn = (id: LayerId) => PRODUCTS.filter((p) => p.layer === id).length;

export const BUSINESS = {
  name: "The Beverage Source",
  phone: "(671) 647-5683",
  tel: "tel:+16716475683",
  hours: "Monday to Friday, 8am to 4pm",
  lunch: "Closed for lunch, 12pm to 1pm",
  email: "info@archwayinc.biz",
  street: "147 Serenu Avenue",
  town: "Tamuning, Guam 96913",
  map: "https://www.google.com/maps/search/?api=1&query=147%20Serenu%20Avenue%2C%20Tamuning%2C%20Guam%2096913",
} as const;

/** Said whenever a sentence may mean something else, wherever it was caught. */
export const NOT_SURE = "We’re not sure we read that right. Send it to us as you wrote it.";

export const MACHINE_BRANDS = ["Rancilio", "Egro", "Wilbur Curtis", "Robot Coupe", "Turbo Chef", "Turbo Air"];

/** On their home page as brands, with no items listed. */
export const PARTNERS = ["Karat", "Tea Zone", "KAV", "Ramar"];

export type BottleShape = "original" | "puremade" | "sauce";

export interface SyrupSet {
  label: string;
  /** On the jump links. */
  short: string;
  shape: BottleShape;
  cap: string;
  /** Liquid colors illustrate the flavor; they aren't a product claim. */
  items: [id: string, short: string, liquid: string][];
}

const ORIGINALS: SyrupSet[] = [
  {
    label: "Original syrups",
    short: "Original",
    shape: "original",
    cap: "#DDB15F",
    items: [
      ["watermelon", "Watermelon", "#E2435A"],
      ["strawberry-syrup", "Strawberry", "#C9203B"],
      ["raspberry-syrup", "Raspberry", "#9E1239"],
      ["blueberry-syrup", "Blueberry", "#4B3A78"],
      ["mojito-mint-syrup", "Mojito Mint", "#6FA868"],
      ["pineapple-syrup", "Pineapple", "#F0C93F"],
      ["creme-de-banana-syrup", "Crème de Banana", "#F3D877"],
      ["mango-syrup", "Mango", "#F2A02C"],
      ["passion-fruit-syrup", "Passion Fruit", "#EB8424"],
      ["peach-syrup", "Peach", "#EF9A6B"],
      ["coconut-syrup", "Coconut", "#DCE0D2"],
      ["macadamia-nut-syrup", "Macadamia Nut", "#D9A45A"],
      ["hazelnut-syrup", "Hazelnut", "#B06A2A"],
      ["caramel-syrup", "Caramel", "#A7530F"],
      ["brown-sugar-cinnamon-syrup", "Brown Sugar Cinnamon", "#7A3714"],
    ],
  },
];

const THE_REST: SyrupSet[] = [
  {
    label: "Puremade syrups",
    short: "Puremade",
    shape: "puremade",
    cap: "#A3173A",
    items: [
      ["puremade-vanilla-syrup", "Vanilla", "#E6DFB4"],
      ["puremade-hazelnut-syrup", "Hazelnut", "#B9732F"],
      ["puremade-mango-syrup", "Mango", "#F0A52F"],
      ["puremade-white-peach-syrup", "White Peach", "#F2C6A0"],
      ["puremade-strawberry-syrup", "Strawberry", "#D33A48"],
      ["puremade-raspberry-syrup", "Raspberry", "#A81A43"],
    ],
  },
  {
    label: "Puremade zero sugar",
    short: "Zero sugar",
    shape: "puremade",
    cap: "#F7F2E2",
    items: [
      ["puremade-zero-sugar-vanilla-syrup", "Vanilla", "#E9E3BF"],
      ["puremade-zero-sugar-caramel-syrup", "Caramel", "#B8651C"],
      ["puremade-zero-sugar-hazelnut-syrup", "Hazelnut", "#A8642A"],
    ],
  },
  {
    label: "Sugar free",
    short: "Sugar free",
    shape: "original",
    cap: "#A9B55C",
    items: [
      ["sugar-free-vanilla-syrup", "Vanilla", "#E4DDB2"],
      ["sugar-free-caramel-syrup", "Caramel", "#AF5C17"],
      ["sugar-free-hazelnut-syrup", "Hazelnut", "#A05D25"],
      ["sugar-free-raspberry-syrup", "Raspberry", "#B02048"],
    ],
  },
  {
    label: "Puremade sauces",
    short: "Sauces",
    shape: "sauce",
    cap: "#D07A24",
    items: [
      ["puremade-caramel-sauce", "Caramel", "#A2520F"],
      ["puremade-dark-chocolate-sauce", "Dark Chocolate", "#36180B"],
      ["puremade-white-chocolate-sauce", "White Chocolate", "#EFE4C4"],
    ],
  },
];

/** One shelf of originals, one of everything else. */
export const SHELVES = [ORIGINALS, THE_REST];
