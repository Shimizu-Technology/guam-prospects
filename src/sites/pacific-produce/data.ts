import { makeFinder, type Line } from "./find";
import list from "./items.json";

export const SLUG = "pacific-produce";

export const CONTACT = {
  label: "Pacific Produce",
  email: "info@ppcguam.com",
  phone: "(671) 646-5248",
  phone2: "(671) 646-8082",
  fax: "(671) 646-4388",
  street: "220 E. Harmon Industrial Park Road",
  town: "Tamuning, Guam 96913",
  mail: "P.O. Box 8801",
  mailTown: "Tamuning, Guam 96931",
};

export const tel = (phone: string) => `tel:+1${phone.replace(/\D/g, "")}`;

export type GroupId = "protein" | "vegetable" | "fruit" | "starch" | "canned" | "pantry";

export interface Item extends Line {
  group: GroupId;
}

export const ITEMS = list as Item[];

export const { hear, message } = makeFinder(ITEMS);

export interface Group {
  id: GroupId;
  name: string;
  /** Short enough for one compartment. */
  short: string;
  /** Said in a sentence: "24 vegetables". */
  noun: string;
  art: string;
}

export const GROUPS: Group[] = [
  { id: "protein", name: "Meat, poultry and fish", short: "Meat and fish", noun: "meats, poultry and fish", art: "wings" },
  { id: "vegetable", name: "Vegetables", short: "Vegetables", noun: "vegetables", art: "tomatoes-wide" },
  { id: "fruit", name: "Fresh fruit", short: "Fruit", noun: "fruits", art: "grapes" },
  { id: "starch", name: "Rice, pasta and oatmeal", short: "Rice, pasta", noun: "rice, pasta and oatmeal items", art: "macaroni-wide" },
  { id: "canned", name: "Canned goods", short: "Canned", noun: "canned goods", art: "chili" },
  { id: "pantry", name: "Pantry and snacks", short: "Pantry", noun: "pantry items and snacks", art: "popcorn" },
];

const byId = new Map(ITEMS.map((item) => [item.id, item]));

export function item(id: string): Item {
  const found = byId.get(id);
  if (!found) throw new Error(`No item called ${id}`);
  return found;
}

export type WellId = "protein" | "vegetable" | "fruit" | "starch";

export interface Serving {
  /** Name of the picture. */
  art: string;
  /** The name on the steel under it. */
  short: string;
  item: Item;
}

const serve = (art: string, short: string, id: string): Serving => ({ art, short, item: item(id) });

/** What each compartment of the opening tray can hold. Every one is on the list. */
export const WELLS: { id: WellId; servings: Serving[] }[] = [
  { id: "protein", servings: [serve("bacon", "Bacon", "bacon-pre-cooked"), serve("wings", "Chicken wings", "chicken-wings-frozen")] },
  { id: "vegetable", servings: [serve("broccoli", "Broccoli", "broccoli"), serve("tomatoes", "Tomatoes", "tomatoes")] },
  { id: "fruit", servings: [serve("watermelon", "Watermelon", "watermelon"), serve("grapes", "Grapes", "red-seedless-grapes")] },
  { id: "starch", servings: [serve("oatmeal", "Oatmeal", "oatmeal-regular"), serve("macaroni", "Macaroni", "macaroni")] },
];

/** Lines published as "10 lb. size can, 6 per case". */
export const CANS: Serving[] = [
  serve("chili", "Chili with beans", "chili-with-beans"),
  serve("tomato", "Tomato sauce", "tomato-sauce"),
  serve("peanut-butter", "Peanut butter", "peanut-butter"),
];

/** Lines with a picture of their own. */
export const PICTURES: Record<string, string> = Object.fromEntries([
  ...WELLS.flatMap((w) => w.servings.map((s) => [s.item.id, `desktop-${s.art}`])),
  ...CANS.map((s) => [s.item.id, `can-${s.art}`]),
]);

/** Said once on each page that shows the foods. The Ask sheet has its own form of it, outside the message. */
export const SOURCE = "These foods and pack sizes come from public supply records, not Pacific Produce’s own catalog. Ask what’s available today.";

/** A line with no size here. Some records print one that can't be read with certainty, so this never says there is none. */
const NO_PACK = "Listed. Ask for the pack size";
export const packOf = (it: Item) => it.pack ?? NO_PACK;

/** What the public record prints about a line besides its name. */
export const recordOf = (it: Item) => [it.pack, it.says].filter(Boolean).join(" · ");

/** The same line where it stands alone, in the Ask sheet. */
export const recordLine = (it: Item) => [it.says, packOf(it)].filter(Boolean).join(" · ");
