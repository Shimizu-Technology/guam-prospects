import type { BreadArtName } from "./BreadArt";
import menu from "./menu.json";

/** Lead time from the bread page: the next day, two days for artisan, or not published. */
export type Lead = "next" | "artisan" | null;

export interface Item {
  id: string;
  name: string;
  group: string;
  lead: Lead;
  page: "breads" | "donuts" | "cakes";
  /** Names for the days a donut is made, 0 is Sunday. */
  days?: number[];
}

export interface Group {
  title: string;
  note?: string;
  art?: BreadArtName;
  items: Item[];
}

type Category = keyof typeof menu;

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function group(category: Category, title: string, page: Item["page"], extra: { lead?: Lead; note?: string; art?: BreadArtName } = {}): Group {
  return {
    title,
    note: extra.note,
    art: extra.art,
    items: menu[category].map((name) => ({ id: slugify(`${category}-${name}`), name, group: title, lead: extra.lead ?? null, page })),
  };
}

export const breadGroups: Group[] = [
  group("Loaf bread", "Loaves", "breads", { lead: "next", art: "challah" }),
  group("Artisan", "Artisan", "breads", { lead: "artisan", art: "ciabatta", note: "These ferment and proof longer, so they’re ordered two days ahead." }),
  group("Buns", "Buns", "breads", { lead: "next", art: "buns" }),
  group("Rolls", "Rolls", "breads", { lead: "next", art: "pandesal" }),
  group("Sweet breads", "Sweet breads", "breads", { lead: "next", art: "ensaymada" }),
  group("Breakfast and savory", "Breakfast and savory", "breads", { art: "pig", note: "Ask the shop how far ahead to order these." }),
];

/** The published names carry the days ("Maple Bacon - Sunday/Wednesday"); the page shows them separately. */
const premium: Item[] = [
  { id: "maple-bacon", name: "Maple Bacon", group: "On their own days", lead: null, page: "donuts", days: [0, 3] },
  { id: "ube", name: "Ube (with Ube Cream or Toasted Coconut)", group: "On their own days", lead: null, page: "donuts", days: [2, 4] },
];

export const donutGroups: Group[] = [
  { title: "On their own days", items: premium },
  group("Donuts, classic", "Classic", "donuts"),
  group("Donuts, specialty", "Specialty", "donuts"),
];

export const cakeGroups: Group[] = [
  group("Chiffon cakes", "Chiffon cakes", "cakes"),
  group("Ultimate cakes", "Ultimate cakes", "cakes"),
  group("Additional cakes", "More cakes", "cakes"),
  group("Pies", "Pies", "cakes"),
  group("Turnovers", "Turnovers", "cakes"),
  group("Pastries", "Pastries", "cakes"),
  group("Scones", "Scones", "cakes"),
  group("Cookies", "Cookies", "cakes"),
];

export const pages = {
  breads: { label: "Breads", noun: "breads", groups: breadGroups },
  donuts: { label: "Donuts", noun: "donuts", groups: donutGroups },
  cakes: { label: "Cakes", noun: "cakes, pies and cookies", groups: cakeGroups },
} as const;

export const breadCount = breadGroups.reduce((n, g) => n + g.items.length, 0);

export function matches(item: Item, query: string): boolean {
  const hay = `${item.name} ${item.group}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => hay.includes(word));
}

const byName = (name: string) => breadGroups.flatMap((g) => g.items).find((item) => item.name === name)!;

const shelf = (entries: [name: string, short: string, art: BreadArtName][]) =>
  entries.map(([name, short, art]) => ({ item: byName(name), short, art }));

export const loafShelf = shelf([
  ["Rye", "Rye", "rye"],
  ["Pumpernickel", "Pumpernickel", "pumpernickel"],
  ["Challah (Jewish braided bread)", "Challah", "challah"],
  ["9-Grain", "9-Grain", "grain"],
  ["Sourdough", "Sourdough", "sourdough"],
  ["Pullman White", "Pullman White", "pullman"],
  ["Whole Wheat", "Whole Wheat", "wheat"],
  ["Texas Toast", "Texas Toast", "texas"],
]);

export const artisanShelf = shelf([
  ["French Baguette", "French Baguette", "baguette"],
  ["Sourdough Boule", "Sourdough Boule", "boule"],
  ["Ciabatta", "Ciabatta", "ciabatta"],
  ["Bagels (Plain)", "Plain Bagels", "bagels"],
]);
