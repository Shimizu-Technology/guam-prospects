import { searchItems } from "../../kit/search";
import type { BreadArtName } from "./BreadArt";
import cakes from "./cakes.json";
import menu from "./menu.json";

/** How bread is ordered: guaranteed for the next day, or firm at two days for artisan. */
export type Lead = "next" | "artisan" | null;
export type Page = "breads" | "donuts" | "cakes";

export interface Item {
  id: string;
  /** The name as the bakery publishes it. */
  full: string;
  /** The same name with its options taken off, which are set under it. */
  name: string;
  options?: string;
  group: string;
  page: Page;
  lead: Lead;
  /** Weekdays a donut is made, 0 is Sunday. */
  days?: number[];
  /** What a cake is made of, and the notice it needs. */
  about?: string;
  notice?: { days: number; from?: string };
  /** Other names people type. */
  also: string;
}

export interface Group {
  title: string;
  note?: string;
  art?: BreadArtName;
  /** "rows" run down with a line each. "names" sit two or more across. */
  layout: "rows" | "names";
  items: Item[];
}

/** A stretch of one page with its own ground, and an anchor to jump to. */
export interface Band {
  id: string;
  label: string;
  ground: "wall" | "cream" | "dark" | "crest";
  photo?: "horns";
  groups: Group[];
}

type Category = keyof typeof menu;
type Cake = { about: string; days?: number; from?: string };

/** Spellings and kitchen words for things on the menu. Nothing here is a claim. */
const ALSO: Record<string, string> = {
  "Pullman White": "white bread sandwich loaf sliced",
  "Whole Wheat": "wheat bread brown bread sandwich loaf",
  "Texas Toast": "thick sliced bread",
  "Pumpernickel": "dark rye black bread",
  "9-Grain": "nine grain multigrain seeded bread",
  "Sourdough": "sour dough bread loaf",
  "Challah (Jewish braided bread)": "challa hallah egg bread",
  "Hamburger Buns": "burger bun",
  "Hamburger Buns (Whole Wheat)": "burger bun wheat",
  "Hot Dog Buns": "hotdog bun",
  "Hot Dog Buns (Whole Wheat)": "hotdog bun wheat",
  "Slider Buns": "mini burger bun",
  "Ensaymada (Plain/Blueberry)": "ensaimada ensemada",
  "Milkbread with Custard (Plain, Coconut, Strawberry, or Blueberry)": "milk bread",
  "Cinnabun w/Cream Cheese Icing": "cinnamon roll bun cinnabon",
  "Hoagies": "hoagie sub roll submarine sandwich",
  "French Baguette": "baguette french stick",
  "Bagels (Plain)": "bagel",
  "Pig in a Blanket": "pigs in blankets sausage roll hotdog",
  "Siopao (Chicken - mild and spicy)": "steamed bun bao",
  "Pan de Sal": "pandesal",
  "Pan de Leche": "pandeleche milk roll",
  "Velvet Cake": "red velvet",
  "Fresh Fruit Tart": "fruit pie",
  "Eclairs": "eclair",
  "Tiramisu (Coffee Cake)": "tiramisu",
  "Cupcake cakes": "cup cake pull apart",
};
const GROUP_ALSO: Partial<Record<Category, string>> = {
  "Chiffon cakes": "birthday wedding graduation party",
  "Ultimate cakes": "birthday wedding graduation party",
  "Additional cakes": "birthday party",
  "Specialty cakes": "birthday party",
};

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** "Ensaymada (Plain/Blueberry)" is a name and its options. */
function split(full: string): { name: string; options?: string } {
  const bracket = /^(.*?) \((.+)\)$/.exec(full);
  if (bracket) return { name: bracket[1]!, options: capital(bracket[2]!.replace(/^w\/ ?/, "with ").replace("/", " or ").replace(" - ", ", ")) };
  const withIt = /^(.*?) w\/ ?(.+)$/.exec(full);
  return withIt ? { name: withIt[1]!, options: `With ${withIt[2]!.toLowerCase()}` } : { name: full };
}

function group(category: Category, title: string, page: Page, extra: Partial<Pick<Group, "note" | "art" | "layout">> & { lead?: Lead } = {}): Group {
  return {
    title,
    note: extra.note,
    art: extra.art,
    layout: extra.layout ?? "rows",
    items: menu[category].map((full) => {
      const cake = (cakes as Record<string, Cake>)[full];
      return {
        id: slugify(`${category}-${full}`),
        full,
        ...split(full),
        group: title,
        page,
        lead: extra.lead ?? null,
        about: category === "Pies" ? undefined : cake?.about,
        notice: category !== "Pies" && cake?.days ? { days: cake.days, from: cake.from } : undefined,
        also: [ALSO[full], GROUP_ALSO[category]].filter(Boolean).join(" "),
      };
    }),
  };
}

/** The published names carry the days ("Maple Bacon - Sunday/Wednesday"); the page shows them on their own. */
const premium: Item[] = [
  { id: "maple-bacon", full: "Maple Bacon", name: "Maple Bacon", options: "Sunday and Wednesday", group: "On their own days", lead: null, page: "donuts", days: [0, 3], also: "" },
  { id: "ube", full: "Ube (with Ube Cream or Toasted Coconut)", name: "Ube", options: "With ube cream or toasted coconut, Tuesday and Thursday", group: "On their own days", lead: null, page: "donuts", days: [2, 4], also: "purple yam" },
];

export const bands: Record<Page, Band[]> = {
  breads: [
    {
      id: "loaves",
      label: "Loaves",
      ground: "wall",
      groups: [group("Loaf bread", "Loaves", "breads", { lead: "next", art: "pullman" })],
    },
    {
      id: "artisan",
      label: "Artisan",
      ground: "dark",
      groups: [group("Artisan", "Artisan", "breads", { lead: "artisan", art: "boule", note: "These four ferment and proof longer, so they have to be ordered two days ahead." })],
    },
    {
      id: "buns",
      label: "Buns and rolls",
      ground: "wall",
      groups: [group("Buns", "Buns", "breads", { lead: "next", art: "buns" }), group("Rolls", "Rolls", "breads", { lead: "next", art: "pandesal", layout: "names" })],
    },
    {
      id: "sweet",
      label: "Sweet and savory",
      ground: "cream",
      groups: [
        group("Sweet breads", "Sweet breads", "breads", { lead: "next", art: "ensaymada" }),
        group("Breakfast and savory", "Breakfast and savory", "breads", { art: "pig" }),
      ],
    },
  ],
  donuts: [
    {
      id: "donuts",
      label: "Donuts",
      ground: "wall",
      groups: [{ title: "On their own days", layout: "rows", items: premium }, group("Donuts, classic", "Classic", "donuts"), group("Donuts, specialty", "Specialty", "donuts")],
    },
  ],
  cakes: [
    {
      id: "cakes",
      label: "Cakes",
      ground: "wall",
      groups: [
        group("Chiffon cakes", "Chiffon cakes", "cakes", { note: "Light and airy. Other fillings and frostings are available." }),
        group("Ultimate cakes", "Ultimate cakes", "cakes", { note: "Richer and creamier. Order the larger sizes ahead." }),
        group("Additional cakes", "More cakes", "cakes"),
        group("Specialty cakes", "For a party", "cakes", { layout: "names" }),
      ],
    },
    { id: "pies", label: "Pies", ground: "cream", groups: [group("Pies", "Pies", "cakes", { layout: "names" })] },
    {
      id: "pastries",
      label: "Pastries",
      ground: "dark",
      photo: "horns",
      groups: [
        group("Pastries", "Pastries", "cakes", { layout: "names" }),
        group("Turnovers", "Turnovers", "cakes", { layout: "names" }),
        group("Scones", "Scones", "cakes", { layout: "names" }),
      ],
    },
    { id: "cookies", label: "Cookies", ground: "crest", groups: [group("Cookies", "Cookies", "cakes", { layout: "names" })] },
  ],
};

export const pages: Record<Page, { label: string; noun: string; items: Item[] }> = {
  breads: { label: "breads", noun: "breads", items: bands.breads.flatMap((b) => b.groups.flatMap((g) => g.items)) },
  donuts: { label: "donuts", noun: "donuts", items: bands.donuts.flatMap((b) => b.groups.flatMap((g) => g.items)) },
  cakes: { label: "cakes and pastries", noun: "cakes, pies, pastries and cookies", items: bands.cakes.flatMap((b) => b.groups.flatMap((g) => g.items)) },
};

/** Closest first, by name; then anything that has the words in its description ("cherry", "walnuts"). */
export function find(page: Page, query: string): Item[] {
  const { items, label } = pages[page];
  const named = (item: Item) => `${item.full} ${item.also} ${item.group} ${label}`;
  const all = searchItems(items, query, (item) => `${named(item)} ${item.about ?? ""}`);
  const byName = new Set(searchItems(items, query, named));
  return [...all.filter((item) => byName.has(item)), ...all.filter((item) => !byName.has(item))];
}

const pick = (page: Page, full: string) => pages[page].items.find((item) => item.full === full)!;

const shelf = (entries: [full: string, short: string, art: BreadArtName][]) => entries.map(([full, short, art]) => ({ item: pick("breads", full), short, art }));

export const everydayShelf = shelf([
  ["Pullman White", "Pullman White", "pullman"],
  ["Pan de Sal", "Pan de Sal", "pandesal"],
  ["Hamburger Buns", "Hamburger Buns", "buns"],
  ["Rye", "Rye", "rye"],
]);

export const artisanShelf = shelf([
  ["French Baguette", "Baguette", "baguette"],
  ["Sourdough Boule", "Boule", "boule"],
  ["Ciabatta", "Ciabatta", "ciabatta"],
  ["Bagels (Plain)", "Plain Bagels", "bagels"],
]);

/** What a kitchen usually buys by the bag, from the bread list. */
export const kitchenBreads: { item: Item; label: string }[] = [
  ["Hamburger Buns", "Hamburger buns"],
  ["Hot Dog Buns", "Hot dog buns"],
  ["Slider Buns", "Slider buns"],
  ["Hoagies", "Hoagies"],
  ['French Rolls 4"', "French rolls, 4 in"],
  ['French Rolls 6"', "French rolls, 6 in"],
  ['French Bread 12"', "French bread, 12 in"],
  ["Dinner Rolls (Plain)", "Dinner rolls"],
  ["Texas Toast", "Texas toast"],
  ["Whole Wheat", "Whole wheat"],
].map(([full, label]) => ({ item: pick("breads", full!), label: label! }));

/** "3 days for 8 × 12 in and larger" */
export function noticeText({ notice }: Item): string | null {
  if (!notice) return null;
  return `${notice.days} days ahead${notice.from ? ` for ${notice.from} in and larger` : ", any size"}`;
}
