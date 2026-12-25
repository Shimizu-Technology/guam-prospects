import meta from "./catalog-meta.json";

export const SLUG = "pdc-wholesale";
export const NAME = "PDC Wholesale";
export const BASE = `/${SLUG}`;

export const OFFICE = {
  label: "the PDC office",
  phone: "(671) 472-1465",
  tel: "tel:+16714721465",
  email: "orders@pdcwholesale.com",
  street: "370 Mendioka St.",
  town: "Dededo, GU 96929",
  map: "https://www.google.com/maps/search/?api=1&query=370+Mendioka+St+Dededo+GU+96929",
  portal: "https://pdcwholesale.customer-portal.biz/login",
};

export interface Item {
  id: number;
  name: string;
  brand: string;
  pack: string;
  category: string;
  note?: string;
}

export interface Shelf {
  id: string;
  label: string;
}

export interface Room {
  id: string;
  /** The word painted on the floor. */
  short: string;
  name: string;
  shelves: Shelf[];
}

export const ROOMS: Room[] = [
  { id: "ripening", short: "Ripening", name: "Ripening rooms", shelves: [{ id: "bananas", label: "Bananas" }] },
  {
    id: "cold",
    short: "Cold",
    name: "Cold storage",
    shelves: [
      { id: "vegetables", label: "Vegetables" },
      { id: "fruit", label: "Fruit" },
      { id: "air-flown", label: "Air-flown produce" },
      { id: "flowers", label: "Edible flowers" },
      { id: "dairy", label: "Dairy and eggs" },
      { id: "juice", label: "Homegrown juice" },
      { id: "ice-cream", label: "Ice cream" },
      { id: "frozen-veg", label: "Frozen fruit and veg" },
      { id: "frozen-meals", label: "Waffles and nuggets" },
    ],
  },
  {
    id: "meat",
    short: "Meat",
    name: "Meat and seafood",
    shelves: [
      { id: "beef", label: "Beef" },
      { id: "pork", label: "Pork" },
      { id: "poultry", label: "Poultry and lamb" },
      { id: "seafood", label: "Seafood" },
      { id: "philippine", label: "Fresh Philippine fish" },
    ],
  },
  {
    id: "dry",
    short: "Dry",
    name: "Dry aisles",
    shelves: [
      { id: "rice", label: "Rice" },
      { id: "sauces", label: "Sauces and spreads" },
      { id: "bread", label: "Bread and bagels" },
      { id: "cookies", label: "Cookies" },
      { id: "chips", label: "Chips" },
      { id: "chocolate", label: "Chocolate" },
      { id: "candy", label: "Candy" },
      { id: "gum", label: "Gum and mints" },
      { id: "drinks", label: "Drinks" },
    ],
  },
];

const COUNTS: Record<string, number> = meta.byCategory;
export const TOTAL = meta.total;
export const countShelf = (id: string) => COUNTS[id] ?? 0;
export const countRoom = (room: Room) => room.shelves.reduce((sum, shelf) => sum + countShelf(shelf.id), 0);

export const SHELVES = ROOMS.flatMap((room) => room.shelves.map((shelf) => ({ ...shelf, room })));
export const shelfOf = (id: string) => SHELVES.find((shelf) => shelf.id === id);

/** Loaded only by the pages that list items, so the front page stays light. */
export const loadItems = () => import("./catalog.json").then((module) => module.default.items as Item[]);

/** "Snickers Pods" by Mars stays "Mars Snickers Pods"; "Mars Pods" by Mars doesn't become "Mars Mars Pods". */
export function fullName(item: Item) {
  return item.brand && !item.name.toLowerCase().startsWith(item.brand.toLowerCase()) ? `${item.brand} ${item.name}` : item.name;
}

const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/[^a-z0-9.]+/g, " ")
    .trim();

/** What a buyer might type for something the catalog spells another way. */
const ALSO: [pattern: RegExp, words: string][] = [
  [/bokchoy/, "bok choy pechay"],
  [/galunggong/, "galonggong gallonggong round scad"],
  [/talakitok/, "talikitok travali jack"],
  [/tanigue/, "wahu mackerel"],
  [/portabell/, "portobello"],
  [/daikon|lobok/, "radish"],
  [/sherbert/, "sherbet"],
  [/^br | baskin/, "br"],
  [/homegrown/, "home grown"],
  [/franks/, "hot dog hotdog"],
  [/striploin/, "strip loin steak"],
  [/lapu lapu/, "grouper"],
];

export interface IndexedItem extends Item {
  hay: string;
}

export function indexItems(items: Item[]): IndexedItem[] {
  return items.map((item) => {
    const shelf = shelfOf(item.category);
    const base = normalize(`${item.name} ${item.brand} ${item.pack} ${shelf?.label ?? ""} ${item.note ?? ""}`);
    const extra = ALSO.filter(([pattern]) => pattern.test(base)).map(([, words]) => words).join(" ");
    return { ...item, hay: ` ${base} ${extra}` };
  });
}

/** Every word has to start a word in the line. Plurals match their singular. */
export function searchItems(items: IndexedItem[], query: string) {
  const words = normalize(query)
    .split(" ")
    .filter((word) => word && word !== "and" && word !== "x");
  if (words.length === 0) return items;
  const forms = words.map((word) => {
    const list = [word];
    if (word.length > 3 && word.endsWith("ies")) list.push(`${word.slice(0, -3)}y`);
    if (word.length > 4 && word.endsWith("es")) list.push(word.slice(0, -2));
    if (word.length > 3 && word.endsWith("s")) list.push(word.slice(0, -1));
    return list.map((form) => ` ${form}`);
  });
  return items.filter((item) => forms.every((list) => list.some((form) => item.hay.includes(form))));
}

/** Guam keeps UTC+10 all year. Posted hours: Monday to Friday, 8 to 5. */
export function hoursNow(now = new Date()) {
  const guam = new Date(now.getTime() + 10 * 3_600_000);
  const day = guam.getUTCDay();
  const hour = guam.getUTCHours();
  const weekday = day >= 1 && day <= 5;
  if (weekday && hour >= 8 && hour < 17) return { open: true, text: "Normally open right now, until 5:00 pm" };
  if (weekday && hour < 8) return { open: false, text: "Normally opens at 8:00 am today" };
  return { open: false, text: day === 5 || day === 6 ? "Normally opens Monday at 8:00 am" : "Normally opens tomorrow at 8:00 am" };
}
