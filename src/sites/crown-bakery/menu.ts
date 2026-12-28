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
  /** Decorated to order: a theme, or a photo printed on top. */
  custom?: boolean;
  /** Sold ready made in the shop. */
  stocked?: string;
  /** The menu it came from, for a name the bakery lists on two of them. */
  twin?: "Cakes" | "Pies";
  /** Marked vegan-friendly on their bread menu. */
  vegan?: boolean;
  /** Other names people type for this very thing. */
  also: string;
  /** What else it can be found by: its kind, its sizes, vegan-friendly. */
  tags: string;
  /** Another item on the page has the same name, so its options tell them apart. */
  double?: boolean;
}

export interface Group {
  title: string;
  note?: string;
  art?: BreadArtName;
  /** A photo kept beside the list. */
  photo?: "ube" | "slices";
  /** On a phone it's a heading and a count until it's opened. */
  folds?: boolean;
  /** The notice most of the list needs, already said in the note, so its rows don't repeat it. */
  usual?: string;
  /** The published fillings and frostings stand beside it, or under it on a phone. */
  choices?: boolean;
  items: Item[];
}

/** A stretch of one page with its own ground, and an anchor to jump to. */
export interface Band {
  id: string;
  /** Its name in the jump row. A band that carries on from the last one has none. */
  label?: string;
  /** The page's own section, how to order, follows this band. */
  then?: boolean;
  ground: "wall" | "cream" | "dark" | "crest";
  photo?: "horns";
  groups: Group[];
}

type Category = keyof typeof menu;
type Cake = { about: string; days?: number; from?: string };

/** Spellings and kitchen words for things on the menu. Nothing here is a claim. */
const ALSO: Record<string, string> = {
  "Glazed": "plain",
  "Pullman White": "white bread sandwich loaf",
  "Whole Wheat": "wheat bread brown bread sandwich loaf",
  "Texas Toast": "thick toast bread",
  "Pumpernickel": "dark rye black bread",
  "Pan Tosta": "pantosta toast",
  "Jelly Rolls": "jellyroll swiss roll",
  "Cupcakes": "cup cake",
  "9-Grain": "nine grain multigrain",
  "Sourdough": "sour dough doe doh bread loaf",
  "Sourdough Boule": "sour dough doe doh boul round loaf",
  "Sourdough Melt": "sour dough doe doh",
  "Challah (Jewish braided bread)": "challa hallah",
  "Hamburger Buns": "burger bun",
  "Hamburger Buns (Whole Wheat)": "burger bun wheat",
  "Hot Dog Buns": "hotdog bun",
  "Hot Dog Buns (Whole Wheat)": "hotdog bun wheat",
  "Slider Buns": "mini burger bun",
  "Ensaymada (Plain/Blueberry)": "ensaimada ensemada",
  "Milkbread with Custard (Plain, Coconut, Strawberry, or Blueberry)": "milk bread",
  "Cinnabun w/Cream Cheese Icing": "cinnamon roll bun cinnabon",
  "Hoagies": "hoagie sub roll submarine",
  'French Bread 12"': "foot long footlong",
  "French Baguette": "baguette baget bagette french stick",
  "Bagels (Plain)": "bagel bagle",
  "Pig in a Blanket": "pigs in blankets",
  "Siopao (Chicken - mild and spicy)": "siopow shopao steamed bun bao",
  "Pan de Sal": "pandesal",
  "Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)": "cereal frooty",
  "Cocoa Pebbles (on Vanilla or Chocolate Glazed)": "cereal",
  "Pan de Leche": "pandeleche milk roll",
  "Velvet Cake": "red velvet",
  "Dinner Rolls (Plain)": "dinner roll",
  "Dinner Rolls (Whole Wheat)": "dinner roll",
  "Eclairs": "eclair eclare eclaire",
  "Twist Donuts (Glazed, Sugar, or Cinnamon Sugar)": "twisted",
  "Tiramisu (Coffee Cake)": "tiramisu",
  "Cupcake cakes": "cup cake",
  "Latiya Kafe": "coffee cafe",
  "Ube Cheesecake": "ubae",
};
/** What each list is, so "cake" finds the cakes and not the cookies. */
const KIND: Partial<Record<Category, string>> = {
  "Loaf bread": "loaf",
  Rolls: "roll",
  Buns: "bun",
  "Chiffon cakes": "cake chiffon cakes",
  "Ultimate cakes": "cake ultimate cakes tier tiers tiered",
  "Additional cakes": "cake",
  "Specialty cakes": "cake party",
  Pies: "pie",
  Pastries: "pastry pastries",
  Turnovers: "pastry pastries turnover",
  Scones: "pastry pastries scone",
  Cookies: "cookie cookies",
};
const PAGE_KIND: Record<Page, string> = { breads: "bread", donuts: "donut doughnut", cakes: "" };

/** The 11 fillings and 7 frostings on their cakes page. */
export const FILLINGS = "custard, chocolate pudding, chocolate mousse, cream cheese whip, blueberry, strawberry, cherry, lemon, raspberry, mango and guava";
export const FROSTINGS = "buttercream, vanilla whip, cream cheese whip, chocolate mousse, chocolate ganache, mocha mousse and strawberry mousse";

/** The 13 breads their menu marks vegan-friendly. */
const VEGAN = new Set([
  "Whole Wheat",
  "9-Grain",
  "Sourdough",
  "Hamburger Buns (Whole Wheat)",
  "Hot Dog Buns (Whole Wheat)",
  "Dinner Rolls (Whole Wheat)",
  'French Rolls 4"',
  'French Rolls 6"',
  'French Bread 12"',
  "French Baguette",
  "Sourdough Boule",
  "Bagels (Plain)",
  "Ciabatta",
]);


/** The home page says these are sold in the shop. */
const STOCKED = new Set(["Cupcakes", "Jelly Rolls"]);

/** Every cake comes in the four sizes, so "9 inch" and "8 x 12" find them. */
const CAKE_SIZES = "9 in round 8x12 in 12x16 in 18x24 in sheet";

/** The menu writes 4"; people also type 4 in, 4 inch and 4-inch, and the search reads all three as one. */
const inches = (full: string) => (/\d(?=")/.test(full) ? full.replace(/(\d)"/g, "$1 in") : "");

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** "Ensaymada (Plain/Blueberry)" is a name and its options. */
function split(full: string): { name: string; options?: string } {
  const bracket = /^(.*?) \((.+)\)$/.exec(full);
  if (bracket) return { name: bracket[1]!, options: capital(bracket[2]!.replace(/^w\/ ?/, "with ").replace("/", " or ").replace(" - ", ", ")) };
  const withIt = /^(.*?) w\/ ?(.+)$/.exec(full);
  return withIt ? { name: withIt[1]!, options: `With ${withIt[2]!.toLowerCase()}` } : { name: full };
}

function group(category: Category, title: string, page: Page, extra: Partial<Pick<Group, "note" | "art" | "photo" | "usual" | "folds" | "choices">> & { lead?: Lead } = {}): Group {
  return {
    title,
    note: extra.note,
    art: extra.art,
    photo: extra.photo,
    usual: extra.usual,
    folds: extra.folds,
    choices: extra.choices,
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
        stocked: STOCKED.has(full) ? "Yes, in many flavors and designs" : undefined,
        twin: full.startsWith("Cheesecake") ? (category === "Pies" ? "Pies" : "Cakes") : undefined,
        vegan: page === "breads" && VEGAN.has(full),
        double: menu[category].filter((other) => split(other).name === split(full).name).length > 1 || (page === "donuts" && split(full).name === "Chocolate") || split(full).name === "Vanilla Glazed",
        also: ALSO[full] ?? "",
        tags: [KIND[category], PAGE_KIND[page], page === "breads" && title.toLowerCase(), page === "breads" && VEGAN.has(full) && "vegan friendly", inches(full), page === "cakes" && cake && category !== "Pies" ? CAKE_SIZES : ""].filter(Boolean).join(" "),
      };
    }),
  };
}

/** The published names carry the days ("Maple Bacon - Sunday/Wednesday"); the page shows them on their own. */
const premium: Item[] = [
  { id: "maple-bacon", full: "Maple Bacon", name: "Maple Bacon", options: "Sunday and Wednesday", group: "On their own days", lead: null, page: "donuts", days: [0, 3], also: "", tags: "donut doughnut sunday wednesday" },
  { id: "ube", full: "Ube (with Ube Cream or Toasted Coconut)", name: "Ube", options: "With ube cream or toasted coconut, Tuesday and Thursday", group: "On their own days", lead: null, page: "donuts", days: [2, 4], also: "ubae purple yam", tags: "donut doughnut tuesday thursday" },
];

/** Their "Specialty Cakes and Customization", first in its list as it is on their page. */
export const custom: Item = {
  id: "custom-and-photo-cakes",
  full: "Custom and photo cakes",
  name: "Custom and photo cakes",
  options: "For your theme or occasion, or with your photo printed on top",
  group: "For a party",
  lead: null,
  page: "cakes",
  custom: true,
  tags: "cake party",
  also:
    "custom customized personalized special design decorated theme themed picture print printed edible image character cartoon superhero princess unicorn dinosaur " +
    "number numbers name names flower flowers floral hibiscus plumeria rose roses orchid balloon balloons characters logo company sports team flag birthday wedding anniversary graduation baby shower christening baptism baptismal communion " +
    "debut quince quinceanera tier tiered spiderman spider batman pokemon pikachu bluey kitty mickey minnie disney elsa moana barbie mario minecraft roblox lego mermaid butterfly shark dolphin whale hearts stars sunflower daisy tulip football soccer basketball baseball volleyball surfboard paw patrol truck tractor rocket airplane robot jungle safari foto christmas valentines mothers fathers easter",
};
const party = group("Specialty cakes", "For a party", "cakes");

export const bands: Record<Page, Band[]> = {
  breads: [
    {
      id: "loaves",
      label: "Loaves",
      ground: "wall",
      groups: [group("Loaf bread", "Loaves", "breads", { lead: "next", photo: "slices" })],
    },
    {
      id: "artisan",
      label: "Artisan",
      ground: "dark",
      groups: [group("Artisan", "Artisan", "breads", { lead: "artisan", note: "These four ferment and proof longer." })],
    },
    {
      id: "buns",
      label: "Buns and rolls",
      ground: "wall",
      groups: [group("Buns", "Buns", "breads", { lead: "next", art: "buns" }), group("Rolls", "Rolls", "breads", { lead: "next", art: "pandesal" })],
    },
    {
      id: "sweet",
      label: "Sweet and savory",
      ground: "cream",
      groups: [
        group("Sweet breads", "Sweet breads", "breads", { lead: "next", art: "ensaymada" }),
        group("Breakfast and savory", "Breakfast and savory", "breads", { note: "Ask the bakery how far ahead to order these.", art: "pig" }),
      ],
    },
  ],
  donuts: [
    {
      id: "donuts",
      label: "Donuts",
      ground: "wall",
      groups: [{ title: "On their own days", photo: "ube", items: premium }, group("Donuts, classic", "Classic", "donuts"), group("Donuts, specialty", "Specialty", "donuts")],
    },
  ],
  cakes: [
    { id: "party", ground: "wall", groups: [{ ...party, items: [custom, ...party.items] }] },
    {
      id: "cakes",
      label: "Cakes",
      ground: "cream",
      groups: [group("Chiffon cakes", "Chiffon cakes", "cakes", { note: "Light and airy. Some come with your choice of filling and frosting.", choices: true, folds: true })],
    },
    {
      id: "more-cakes",
      ground: "wall",
      then: true,
      groups: [
        group("Ultimate cakes", "Ultimate cakes", "cakes", { note: "Richer and creamier, and the menu’s “ideal choice for tiered cakes”. Order 8\u00a0×\u00a012\u00a0in and larger 3 days ahead.", usual: "3 days ahead for 8 × 12 in and larger", folds: true }),
        group("Additional cakes", "More cakes", "cakes"),
      ],
    },
    { id: "pies", label: "Pies", ground: "cream", groups: [group("Pies", "Pies", "cakes", { folds: true, art: "pie" })] },
    {
      id: "pastries",
      label: "Pastries",
      ground: "dark",
      photo: "horns",
      groups: [
        group("Pastries", "Pastries", "cakes"),
        group("Turnovers", "Turnovers", "cakes"),
        group("Scones", "Scones", "cakes"),
      ],
    },
    { id: "cookies", label: "Cookies", ground: "crest", groups: [group("Cookies", "Cookies", "cakes", { folds: true })] },
  ],
};

export const pages: Record<Page, { label: string; noun: string; example: string; items: Item[] }> = {
  breads: { label: "breads", noun: "breads and savory items", example: "Try pan de sal", items: bands.breads.flatMap((b) => b.groups.flatMap((g) => g.items)) },
  donuts: { label: "donuts", noun: "donuts", example: "Try maple bacon", items: bands.donuts.flatMap((b) => b.groups.flatMap((g) => g.items)) },
  cakes: { label: "cakes and pastries", noun: "cakes, pies, pastries and cookies", example: "Try carrot cake", items: bands.cakes.flatMap((b) => b.groups.flatMap((g) => g.items)) },
};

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
  ["Hamburger Buns (Whole Wheat)", "Whole wheat hamburger buns"],
  ["Hot Dog Buns (Whole Wheat)", "Whole wheat hot dog buns"],
  ["Slider Buns", "Slider buns"],
  ["Hoagies", "Hoagies"],
  ['French Rolls 4"', "French rolls, 4\u00a0in"],
  ['French Rolls 6"', "French rolls, 6\u00a0in"],
  ['French Bread 12"', "French bread, 12\u00a0in"],
  ["Dinner Rolls (Plain)", "Dinner rolls"],
  ["Texas Toast", "Texas toast"],
  ["Whole Wheat", "Whole wheat loaf"],
].map(([full, label]) => ({ item: pick("breads", full!), label: label! }));

/** "3 days for 8 × 12 in and larger" */
export function noticeText({ notice }: Item): string | null {
  if (!notice) return null;
  return `${notice.days} days ahead${notice.from ? ` for ${notice.from}\u00a0in and larger` : ", any size"}`;
}
