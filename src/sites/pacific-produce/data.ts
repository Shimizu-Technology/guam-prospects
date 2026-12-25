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
  { id: "protein", name: "Meat, poultry and fish", short: "Meat and fish", noun: "meats, poultry and fish", art: "wings" },
  { id: "vegetable", name: "Vegetables", short: "Vegetables", noun: "vegetables", art: "tomatoes-wide" },
  { id: "fruit", name: "Fresh fruit", short: "Fruit", noun: "fruits", art: "grapes" },
  { id: "starch", name: "Rice, pasta and oatmeal", short: "Rice, pasta", noun: "rice, pasta and oatmeal items", art: "rigatoni" },
  { id: "canned", name: "Canned goods", short: "Canned", noun: "canned goods", art: "chili" },
  { id: "pantry", name: "Pantry and snacks", short: "Pantry", noun: "pantry items and snacks", art: "popcorn" },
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
  [/^frozen (vegetables?|veggies?|veg)$/, (it) => it.group === "vegetable" && isFrozen(it)],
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

const isFlavored = (it: Item) => it.id.startsWith("cup-noodles") || it.id.endsWith("-base");
/** What a flavored line really is: "Cup noodles, shrimp" is noodles, "Beef base" is soup base. */
const plainText = (it: Item) => (it.id.endsWith("-base") ? "base" : "cup noodles") + ` ${it.words ?? ""}`;

/** True when a word is only the flavor of everything it found, the way "shrimp" finds cup noodles. */
export const onlyFlavor = (found: Item[], query: string) => found.length > 0 && found.every((it) => isFlavored(it) && searchItems([it], query, plainText).length === 0);

/** Words that say how a food comes, or that name too many things to help. */
const TOO_BROAD = new Set(
  ("white black red green yellow hot cold sweet fresh frozen raw cooked whole half ground sliced diced chopped minced boneless skinless organic large small " +
    "medium case cases box bag bulk lb oz water sauce juice powder mix paste size good style").split(" "),
);
/** Foods that aren't on the list, and the food on it a kitchen would look at next. */
const NEXT_TO: Record<string, string> = {
  shrimp: "seafood", prawn: "seafood", salmon: "seafood", mahi: "seafood", squid: "seafood", crab: "seafood", lobster: "seafood", tilapia: "seafood", cod: "seafood",
  steak: "beef", mince: "beef", brisket: "beef", drumstick: "chicken", spaghetti: "pasta", penne: "pasta", fettuccine: "pasta", lasagna: "pasta",
  fries: "potatoes", spinach: "lettuce", kale: "lettuce",
};
const oneOf = (word: string) => word.replace(/ies$/, "y").replace(/([^s])s$/, "$1");

/** When the whole phrase finds nothing: what's here for its main food, so "ground beef" still shows beef. */
export function closest(query: string): Item[] {
  const words = query.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !TOO_BROAD.has(w));
  for (const word of words.reverse()) {
    const next = NEXT_TO[word] ?? NEXT_TO[oneOf(word)];
    const near = findItems(ITEMS, next ?? word).filter((it) => !onlyFlavor([it], next ?? word));
    // Meat stays with meat: corned beef hash is no help to someone after ground beef.
    const alike = next === "seafood" ? near : near.filter((it) => it.group === near[0]!.group);
    // Cuts before patties and links, unless they asked for something ground.
    const made = (it: Item) => Number(/patties|links|roll|sticks/i.test(it.name));
    if (alike.length > 0) return (/ground|minced?\b|burger/i.test(query) ? alike : [...alike].sort((a, b) => made(a) - made(b))).slice(0, 4);
  }
  return [];
}

export type WellId = "protein" | "vegetable" | "fruit" | "starch";

export interface Serving {
  /** Name of the picture. */
  art: string;
  /** What it's called on a button. */
  short: string;
  item: Item;
}

const serve = (art: string, short: string, id: string): Serving => ({ art, short, item: item(id) });

/** What each compartment of the opening tray can hold. Every one is on the list. */
export const WELLS: { id: WellId; name: string; servings: Serving[] }[] = [
  { id: "protein", name: "Meat", servings: [serve("bacon", "Bacon", "bacon-pre-cooked"), serve("wings", "Wings", "chicken-wings-frozen")] },
  { id: "vegetable", name: "Vegetable", servings: [serve("broccoli", "Broccoli", "broccoli"), serve("tomatoes", "Tomatoes", "tomatoes")] },
  { id: "fruit", name: "Fruit", servings: [serve("watermelon", "Watermelon", "watermelon"), serve("grapes", "Grapes", "red-seedless-grapes")] },
  { id: "starch", name: "Oatmeal and pasta", servings: [serve("oats", "Oatmeal", "oatmeal-regular"), serve("rigatoni", "Rigatoni", "rigatoni")] },
];

/** Lines published as "10 lb. size can, 6 per case". */
export const CANS: Serving[] = [
  serve("chili", "Chili with beans", "chili-with-beans"),
  serve("tomato", "Tomato sauce", "tomato-sauce"),
  serve("peanut-butter", "Peanut butter", "peanut-butter"),
];

/** Shown for every line that has no published size. */
export const packOf = (it: Item) => it.pack ?? "Ask for case sizes";
