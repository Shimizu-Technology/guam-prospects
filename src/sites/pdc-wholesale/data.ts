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
  town: "Dededo, GU\u00a096929",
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
  /** An order size the catalog lists for this item. "only" means it lists no smaller one. */
  volume?: { cases?: number; pallet?: boolean; only?: boolean };
}

export interface Shelf {
  id: string;
  label: string;
}

export interface Room {
  id: string;
  name: string;
  shelves: Shelf[];
}

/** The catalog, sorted by type. The sorting is ours: PDC doesn’t publish which rack an item sits on. */
export const ROOMS: Room[] = [
  { id: "ripening", name: "Bananas", shelves: [{ id: "bananas", label: "Bananas" }] },
  {
    id: "cold",
    name: "Chilled and frozen",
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
    name: "Meat and seafood",
    shelves: [
      { id: "beef", label: "Beef" },
      { id: "pork", label: "Pork" },
      { id: "poultry", label: "Poultry and lamb" },
      { id: "seafood", label: "Seafood" },
      { id: "philippine", label: "Fresh Philippine seafood" },
    ],
  },
  {
    id: "dry",
    name: "Dry goods, snacks and drinks",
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
/** In a sentence: the printed catalog changes, and the bananas aren't in it. */
export const ABOUT_TOTAL = `more than ${Math.floor((TOTAL - 1) / 100) * 100}`;
export const countShelf = (id: string) => COUNTS[id] ?? 0;
export const countRoom = (room: Room) => room.shelves.reduce((sum, shelf) => sum + countShelf(shelf.id), 0);

export const SHELVES = ROOMS.flatMap((room) => room.shelves.map((shelf) => ({ ...shelf, room })));
export const shelfOf = (id: string) => SHELVES.find((shelf) => shelf.id === id);

/** Loaded only by the pages that list items, so the front page stays light. */
export const loadItems = () => import("./catalog.json").then((module) => (loaded = module.default.items as Item[]));
let loaded: Item[] | null = null;
/** Already here on the way back, so the list is at full height when the page looks for its old place. */
export const itemsNow = () => loaded;

/** "Snickers Pods" by Mars stays "Mars Snickers Pods"; "Mars Pods" by Mars doesn't become "Mars Mars Pods". */
export function fullName(item: Item) {
  return item.brand && !item.name.toLowerCase().startsWith(item.brand.toLowerCase()) ? `${item.brand} ${item.name}` : item.name;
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
