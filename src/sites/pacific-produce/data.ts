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
  words: string;
  art: string;
}

export const GROUPS: Group[] = [
  { id: "protein", name: "Meat, poultry and fish", short: "Meat and fish", noun: "meats, poultry and fish", words: "meat poultry fish protein", art: "patties" },
  { id: "vegetable", name: "Vegetables", short: "Vegetables", noun: "vegetables", words: "vegetables veggies produce", art: "mixed" },
  { id: "fruit", name: "Fresh fruit", short: "Fruit", noun: "fruits", words: "fresh fruit produce", art: "grapes" },
  { id: "starch", name: "Rice, pasta and oatmeal", short: "Rice, pasta", noun: "rice, pasta and oatmeal items", words: "rice pasta starch grains", art: "rigatoni" },
  { id: "canned", name: "Canned goods", short: "Canned", noun: "canned goods", words: "canned cans tins", art: "peaches" },
  { id: "pantry", name: "Pantry and snacks", short: "Pantry", noun: "pantry items and snacks", words: "pantry dry goods snacks", art: "raisins" },
];

const byId = new Map(ITEMS.map((item) => [item.id, item]));

export function item(id: string): Item {
  const found = byId.get(id);
  if (!found) throw new Error(`No item called ${id}`);
  return found;
}

export const FRESH = new Set(["vegetable", "fruit"]);

/** Everything a search looks through for one item. */
export const searchText = (it: Item) =>
  `${it.name} ${it.words ?? ""} ${GROUPS.find((g) => g.id === it.group)?.words ?? ""} ${
    FRESH.has(it.group) && !it.name.includes("frozen") ? "fresh" : ""
  }`;

export type WellId = "protein" | "vegetable" | "fruit" | "starch";

export interface Serving {
  /** Name of the drawing. */
  art: string;
  item: Item;
}

const serve = (art: string, id: string): Serving => ({ art, item: item(id) });

/** What each compartment of the opening tray can hold. Every one is on the list. */
export const WELLS: { id: WellId; name: string; servings: Serving[] }[] = [
  {
    id: "protein",
    name: "Meat and fish",
    servings: [
      serve("wings", "chicken-wings-frozen"),
      serve("patties", "beef-patties"),
      serve("ham", "pullman-ham-cooked"),
      serve("fish", "fish-sticks"),
      serve("franks", "frankfurters-8-inch-frozen"),
    ],
  },
  {
    id: "vegetable",
    name: "Vegetable",
    servings: [
      serve("broccoli", "broccoli-florets-frozen"),
      serve("mixed", "mixed-vegetables-frozen"),
      serve("corn", "whole-kernel-corn-frozen"),
      serve("peas", "peas-frozen"),
      serve("carrots", "carrots-frozen"),
    ],
  },
  {
    id: "fruit",
    name: "Fruit",
    servings: [
      serve("watermelon", "watermelon"),
      serve("grapes", "red-seedless-grapes"),
      serve("kiwi", "kiwi-fruit"),
      serve("oranges", "oranges"),
      serve("pineapple", "sliced-pineapple"),
    ],
  },
  {
    id: "starch",
    name: "Starch",
    servings: [
      serve("rigatoni", "rigatoni"),
      serve("rice", "brown-rice-enriched"),
      serve("potatoes", "potatoes"),
      serve("macaroni", "macaroni"),
    ],
  },
];

/** Lines published as "10 lb. size can, 6 per case". */
export const CANS: Serving[] = [
  serve("peaches", "sliced-peaches"),
  serve("chili", "chili-with-beans"),
  serve("tomato", "tomato-sauce"),
  serve("pineapple-can", "sliced-pineapple"),
  serve("olives", "olives-pitted"),
  serve("cocktail", "fruit-cocktail"),
];
