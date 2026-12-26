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

export const isCoke = (p: Product) => GROUPS.find((g) => g.id === p.group)?.side === "coke";
/** Coca-Cola products, without the dispenser row. */
export const COKE_LINES = PRODUCTS.filter((p) => isCoke(p) && p.id !== "dispensers");
