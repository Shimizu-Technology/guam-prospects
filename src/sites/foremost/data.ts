import { searchItems } from "../../kit/search";
import type { CutName } from "./art/Cutout";
import rangeJson from "./range.json";

export type GroupId = "milk" | "water" | "coffee" | "ice-cream" | "dairy" | "fountain" | "packaged" | "more";

export interface Product {
  id: string;
  group: GroupId;
  name: string;
  /** Name on an inquiry, where the list name is short. */
  full?: string;
  /** Size as published. Empty when no size is published. */
  pack: string;
  kind?: string;
  /** Key of the traced outline in art/cutouts.json, and of the photo. */
  cut?: CutName;
  /** Height on the shelf, as a percentage of the tallest pack. */
  tall?: number;
  tint?: string;
  /** Takes a double-width place on the shelf. */
  lead?: boolean;
  also?: string;
  unsized?: boolean;
}

export const PRODUCTS = rangeJson as Product[];

export interface Group {
  id: GroupId;
  side: "foremost" | "coke";
  /** On the filter. */
  short: string;
  title: string;
  note?: string;
}

export const GROUPS: Group[] = [
  { id: "milk", side: "foremost", short: "Milk", title: "Milk", note: "Foremost ultra-pasteurized milk, whole and 1% low-fat." },
  { id: "water", side: "foremost", short: "Water", title: "Water", note: "Quench, Foremost’s purified water." },
  { id: "coffee", side: "foremost", short: "Coffee", title: "Iced coffee", note: "Foremost Blend in cans, and Super Coffee." },
  { id: "ice-cream", side: "foremost", short: "Ice cream", title: "Ice cream", note: "Indulgence, Foremost’s premium ice cream. Ask us about tub sizes." },
  { id: "dairy", side: "foremost", short: "Dairy & shakes", title: "Dairy and shakes", note: "Three f’real smoothies and eight f’real milkshakes." },
  { id: "fountain", side: "coke", short: "Fountain", title: "Fountain", note: "Syrup, beverage base, tea concentrate, gas and the dispensers themselves." },
  { id: "packaged", side: "coke", short: "Cans & bottles", title: "Cans and bottles" },
  { id: "more", side: "coke", short: "More brands", title: "More brands", note: "Also on our Coca-Cola brand list. Tap a name to ask about sizes." },
];

const searchText = (p: Product) => [p.name, p.full, p.kind, p.pack, p.also].filter(Boolean).join(" ");
const find = (items: Product[], query: string) => searchItems(items, query, searchText);

/** What buyers type for things the list spells another way. */
const SAID: [RegExp, string][] = [
  [/\b(coke|coca[- ]?cola|sprite|powerade|vitaminwater|bodyarmor) 0\b/gi, "$1 zero"],
  [/\b(?:coke|coca[- ]?cola) light\b|\blight coke\b/gi, "diet coke"],
  [/\b(\d+(?:\.\d+)?) ?per ?cent\b/gi, "$1%"],
];
const SIZE = /\d+(?:\.\d+)? ?-?(?:%|(?:fl\.? ?)?(?:oz|ounces?|gal|gallons?|ml|l|liters?|litres?|pk|packs?|ct|count)\b)|\b\d+(?:\.\d+)?\b/gi;

/** Other companies' brands. Searching one gets what we do supply, never a "maybe". */
const RIVALS: [RegExp, string][] = [
  [/\b(gatorade|propel)\b/i, "Our sports drinks are Powerade and Bodyarmor."],
  [/\b(lipton|brisk|arizona|pure ?leaf|snapple|nestea)\b/i, "Our teas are Gold Peak and Fuze."],
  [/\b(aquafina|life ?w(?:tr|ater)|evian|fiji water|bubly|la ?croix|perrier)\b/i, "Our waters are Quench, Dasani, Smartwater and Topo Chico Sabores."],
  [/\b(starbucks|frappuccino)\b/i, "Our iced coffees are Foremost Blend and Super Coffee."],
  [/\b(red ?bull|rockstar)\b/i, "We don’t list energy drinks. Our canned coffees are Foremost Blend, and Super Coffee comes in bottles."],
  [/\b(tropicana)\b/i, "Our juice is Minute Maid."],
  [/\b(pepsi(?:-?cola)?|mountain ?dew|mtn ?dew|mug root ?beer|sierra ?mist|starry|mirinda|7 ?-?up|crush)\b/i, "Our soft drinks are Coca-Cola, Diet Coke, Sprite, Fanta, Barq’s and Mello Yello."],
];
export const insteadOf = (query: string) => RIVALS.find(([brand]) => brand.test(query))?.[1] ?? null;

export interface Found {
  items: Product[];
  /** Nothing has that exact size, so these are the same thing in the sizes we list. */
  near: boolean;
}
export function searchProducts(typed: string, group: GroupId | null): Found {
  const pool = group ? PRODUCTS.filter((p) => p.group === group) : PRODUCTS;
  if (insteadOf(typed) || /^straws$/i.test(typed)) return { items: [], near: false };
  const query = SAID.reduce((text, [said, listed]) => text.replace(said, listed), typed);
  // "1%" is a kind of milk, not the start of "12 oz".
  const fat = /(\d+(?:\.\d+)?) ?%/.exec(query);
  const items = fat
    ? find(pool.filter((p) => p.name.startsWith(`${fat[1]}%`)), query.replace(fat[0], " ").trim())
    : find(pool, query);
  if (items.length > 0) return { items, near: false };
  if (fat) return { items: pool.filter((p) => p.group === "milk"), near: true };
  const plain = query.replace(SIZE, " ").trim();
  if (!plain || plain === query) return { items: [], near: false };
  const close = find(pool, plain);
  // Someone after a 12-pack wants cans before syrup.
  const last = (p: Product) => Number(p.group === "fountain" && !/gal/i.test(query));
  return { items: [...close].sort((a, b) => last(a) - last(b)), near: true };
}

export const isCoke = (p: Product) => GROUPS.find((g) => g.id === p.group)?.side === "coke";
/** Coca-Cola products, without the dispenser row. */
export const COKE_LINES = PRODUCTS.filter((p) => isCoke(p) && p.id !== "dispensers");
