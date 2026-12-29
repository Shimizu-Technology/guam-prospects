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
  /** Other names for this very item. */
  also?: string;
  /** One item in several flavors. It has no picture, because one bottle would show only one of them. */
  flavors?: string;
  unsized?: boolean;
  /** What `pack` really says, when it isn't a size. */
  says?: "Container" | "Nutrition";
  /** The last record of it is from spring 2025. */
  older?: boolean;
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
  { id: "coffee", side: "foremost", short: "Iced coffee", title: "Iced coffee", note: "Foremost Blend in cans, and Super Coffee." },
  { id: "ice-cream", side: "foremost", short: "Ice cream", title: "Ice cream", note: "Indulgence, Foremost’s premium ice cream. Ask us about tub sizes." },
  { id: "dairy", side: "foremost", short: "Dairy & shakes", title: "Dairy and shakes", note: "Three f’real smoothies and eight f’real milkshakes." },
  { id: "packaged", side: "coke", short: "Packaged drinks", title: "Packaged drinks", note: "These sizes have been supplied before. Ask which are available now." },
  { id: "fountain", side: "coke", short: "Fountain", title: "Fountain", note: "Syrup, beverage base, tea concentrate, gas and the dispensers themselves. CO2 questions are for Foremost Foods too. These sizes have been supplied before. Ask which are available now." },
  { id: "more", side: "coke", short: "More brands", title: "More brands", note: "Also on our Coca-Cola brand list. Tap a name to ask about sizes." },
];

export const isCoke = (p: Product) => GROUPS.find((g) => g.id === p.group)?.side === "coke";
/** Coca-Cola products, without the dispenser row. */
export const COKE_LINES = PRODUCTS.filter((p) => isCoke(p) && p.id !== "dispensers");

/** What we say about how it comes: only what a record names, and what to ask when none does. */
export function packLine(p: Product): string {
  if (p.id === "dispensers" || p.id === "co2") return p.kind ?? "";
  if (p.older) return `${p.pack} syrup. Ask if it’s available now`;
  if (p.kind === "Fountain syrup") return `${p.pack} syrup`;
  if (p.kind === "Fountain beverage base") return "Beverage base. Ask how it’s packed";
  if (p.kind === "Tea concentrate") return "Tea concentrate. Ask how it’s packed";
  if (p.kind === "Packaged drink") return "Ask about container and size";
  if (p.kind === "Chilled juice") return "Chilled juice. Ask about container and size";
  if (p.flavors) return `${p.flavors}. ${p.pack}. Ask about size`;
  if (p.says && p.unsized) return `${p.pack}. Ask about size`;
  return p.pack || "Ask about sizes";
}

/** Which of the squares on the Coca-Cola company's products page is this item's. The page has none for Minute Maid, Mello Yello, Fuze or Fanta Fruit Punch. Dasani stays in plain type, since the order on record was for its spring water and the brand now sells purified. */
const BRANDS = ["coke-zero", "coke", "diet-coke-caffeine-free", "diet-coke", "cherry-coke-zero", "cherry-coke", "sprite-zero", "sprite", "fanta-orange", "fanta-strawberry", "fanta-pineapple", "fanta-grape", "barqs", "seagrams", "gold-peak-sweet", "gold-peak-unsweetened", "powerade-zero", "powerade", "smartwater", "vitaminwater-zero", "vitaminwater", "bodyarmor-zero", "bodyarmor", "topo-chico"];
export const brandOf = (p: Product) => (isCoke(p) ? BRANDS.find((name) => p.id === name || p.id.startsWith(`${name}-`)) : undefined);
