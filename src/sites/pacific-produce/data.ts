import { searchItems } from "../../kit/search";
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

export interface Item {
  id: string;
  name: string;
  group: GroupId;
  pack?: string;
  /** Other words a buyer might type for it. */
  words?: string;
}

export const ITEMS = list as Item[];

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
  { id: "protein", name: "Meat, poultry and fish", short: "Meat and fish", noun: "meats, poultry and fish", art: "bacon" },
  { id: "vegetable", name: "Vegetables", short: "Vegetables", noun: "vegetables", art: "tomatoes" },
  { id: "fruit", name: "Fresh fruit", short: "Fruit", noun: "fruits", art: "apples" },
  { id: "starch", name: "Rice, pasta and oatmeal", short: "Rice, pasta", noun: "rice, pasta and oatmeal items", art: "rigatoni" },
  { id: "canned", name: "Canned goods", short: "Canned", noun: "canned goods", art: "peaches" },
  { id: "pantry", name: "Pantry and snacks", short: "Pantry", noun: "pantry items and snacks", art: "raisins" },
];

const byId = new Map(ITEMS.map((item) => [item.id, item]));

export function item(id: string): Item {
  const found = byId.get(id);
  if (!found) throw new Error(`No item called ${id}`);
  return found;
}

const isFrozen = (it: Item) => it.name.includes("frozen");
const isFresh = (it: Item) => (it.group === "vegetable" || it.group === "fruit") && !isFrozen(it);

/** Typing the name of a whole group brings up that group. Kept out of each item's own words, so "fish" isn't every meat. */
const WHOLE: [RegExp, (it: Item) => boolean][] = [
  [/^(meats?|protein)$/, (it) => it.group === "protein" && it.id !== "fish-sticks"],
  [/^(vegetables?|veggies?|veg)$/, (it) => it.group === "vegetable"],
  [/^(fresh )?fruits?$/, (it) => it.group === "fruit"],
  [/^(fresh )?produce$|^fresh$/, isFresh],
  [/^(canned( goods?| foods?)?|cans?|tins?)$/, (it) => it.group === "canned"],
  [/^(pantry|dry goods?)$/, (it) => it.group === "pantry"],
  [/^(starch(es)?|grains?)$/, (it) => it.group === "starch"],
];

/** What one item answers to: its name, what else a kitchen calls it, and the pack the page shows. */
const searchText = (it: Item) => `${it.name} ${it.words ?? ""} ${it.pack ?? ""}`;

/** Kitchens call a 10 lb. size can a "number ten". */
const asPack = (query: string) => query.replace(/(?:#|\b(?:no|num|number)\b\.?)\s*(?:10|ten)\b(?:\s*cans?\b)?/gi, "10 lb can ");

export function findItems(pool: Item[], query: string): Item[] {
  const whole = WHOLE.find(([name]) => name.test(query.trim().toLowerCase()))?.[1];
  const found = searchItems(pool, asPack(query), searchText);
  return whole ? [...new Set([...pool.filter(whole), ...found])] : found;
}

export type WellId = "protein" | "vegetable" | "fruit" | "starch";

export interface Serving {
  /** Name of the drawing. */
  art: string;
  /** What it's called on a button. */
  short: string;
  item: Item;
}

const serve = (art: string, short: string, id: string): Serving => ({ art, short, item: item(id) });

/** What each compartment of the opening tray can hold. Every one is on the list. */
export const WELLS: { id: WellId; name: string; servings: Serving[] }[] = [
  {
    id: "protein",
    name: "Meat",
    servings: [
      serve("franks", "Frankfurters", "frankfurters-8-inch-frozen"),
      serve("bacon", "Bacon", "bacon-pre-cooked"),
    ],
  },
  {
    id: "vegetable",
    name: "Vegetable",
    servings: [
      serve("peppers", "Peppers", "green-bell-peppers"),
      serve("tomatoes", "Tomatoes", "tomatoes"),
      serve("carrots", "Carrots", "carrots"),
    ],
  },
  {
    id: "fruit",
    name: "Fruit",
    servings: [
      serve("oranges", "Oranges", "oranges"),
      serve("apples", "Apples", "red-apples"),
      serve("bananas", "Bananas", "bananas"),
    ],
  },
  {
    id: "starch",
    name: "Pasta",
    servings: [serve("rigatoni", "Rigatoni", "rigatoni"), serve("macaroni", "Macaroni", "macaroni")],
  },
];

/** Lines published as "10 lb. size can, 6 per case". */
export const CANS: Serving[] = [
  serve("peaches", "Sliced peaches", "sliced-peaches"),
  serve("chili", "Chili with beans", "chili-with-beans"),
  serve("tomato", "Tomato sauce", "tomato-sauce"),
  serve("pears", "Pear halves", "pear-halves"),
  serve("olives", "Olives, pitted", "olives-pitted"),
  serve("pineapple-can", "Sliced pineapple", "sliced-pineapple"),
];
