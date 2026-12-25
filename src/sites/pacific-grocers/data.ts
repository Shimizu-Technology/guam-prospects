import { searchItems } from "../../kit/search";

export interface PublishedItem {
  id: string;
  brand: "Armour" | "AriZona" | "Clorox";
  name: string;
  category: "Canned Meats" | "Beverages" | "Household & Cleaning";
  unitShown: string;
  /** Plain buyer terms describing what the item truly is (never another brand's name). */
  kinds: string[];
}

export interface BrandGroup {
  brand: "Armour" | "AriZona" | "Clorox";
  category: string;
  summary: string;
  items: PublishedItem[];
}

export interface BranchInfo {
  id: "guam" | "saipan";
  island: string;
  area: string;
  street: string;
  mailing?: string;
  primaryPhone: string;
  otherPhones: string[];
  fax: string;
  email?: string;
  note: string;
}

export const CONTACT = {
  businessName: "Pacific Grocers",
  tagline: "Brands you Trust by People you Trust",
  email: "service@pacificgrocers.com",
  primaryPhone: "(671) 649-6978",
  saipanPhone: "(670) 288-1231",
} as const;

export const HOURS_LIST = [
  { days: "Mon – Fri", fullDays: "Monday – Friday", hours: "8:00\u00a0am – 5:00\u00a0pm" },
  { days: "Saturday", fullDays: "Saturday", hours: "8:00\u00a0am – 12:00\u00a0pm" },
  { days: "Sunday", fullDays: "Sunday", hours: "Closed" },
] as const;

export const PUBLISHED_ITEMS: PublishedItem[] = [
  {
    id: "armour-treet",
    brand: "Armour",
    name: "Treet Luncheon Meat",
    category: "Canned Meats",
    unitShown: "Can",
    kinds: ["canned meat", "luncheon meat"],
  },
  {
    id: "armour-potted-meat",
    brand: "Armour",
    name: "Potted Meat",
    category: "Canned Meats",
    unitShown: "3 oz can",
    kinds: ["canned meat"],
  },
  {
    id: "armour-vienna-original",
    brand: "Armour",
    name: "Vienna Sausage Original",
    category: "Canned Meats",
    unitShown: "6-pack (4.6 oz cans)",
    kinds: ["canned meat", "sausage"],
  },
  {
    id: "armour-vienna-chicken",
    brand: "Armour",
    name: "Chicken Vienna Sausage",
    category: "Canned Meats",
    unitShown: "6-pack",
    kinds: ["canned meat", "sausage"],
  },
  {
    id: "armour-premium-luncheon",
    brand: "Armour",
    name: "Premium Luncheon Meat",
    category: "Canned Meats",
    unitShown: "Can",
    kinds: ["canned meat", "luncheon meat"],
  },
  {
    id: "armour-beef-stew",
    brand: "Armour",
    name: "Beef Stew",
    category: "Canned Meats",
    unitShown: "Can",
    kinds: ["canned meat", "stew"],
  },
  {
    id: "arizona-fruit-punch",
    brand: "AriZona",
    name: "Fruit Punch Fruit Juice Cocktail (Tall Boy)",
    category: "Beverages",
    unitShown: "20 fl oz bottle",
    kinds: ["juice drink", "beverage", "cold drink"],
  },
  {
    id: "arizona-watermelon",
    brand: "AriZona",
    name: "Watermelon Fruit Juice Cocktail (Tall Boy)",
    category: "Beverages",
    unitShown: "20 fl oz bottle",
    kinds: ["juice drink", "beverage", "cold drink"],
  },
  {
    id: "arizona-mucho-mango",
    brand: "AriZona",
    name: "Mucho Mango Fruit Juice Cocktail (Tall Boy)",
    category: "Beverages",
    unitShown: "20 fl oz bottle",
    kinds: ["juice drink", "beverage", "cold drink"],
  },
  {
    id: "arizona-golden-bear",
    brand: "AriZona",
    name: "Jack Nicklaus Golden Bear Lite Lemonade Strawberry",
    category: "Beverages",
    unitShown: "22 fl oz can",
    kinds: ["juice drink", "lemonade", "beverage", "cold drink"],
  },
  {
    id: "clorox-toilet-bowl-bleach",
    brand: "Clorox",
    name: "Toilet Bowl Cleaner with Bleach (Rain Clean)",
    category: "Household & Cleaning",
    unitShown: "24 fl oz bottle",
    kinds: ["cleaner", "cleaning", "bleach", "household cleaner"],
  },
];

export function searchFeaturedItems(query: string): PublishedItem[] {
  return searchItems(
    PUBLISHED_ITEMS,
    query,
    (item) => `${item.brand} ${item.name} ${item.category} ${item.unitShown} ${item.kinds.join(" ")}`,
  );
}

export const BRAND_GROUPS: BrandGroup[] = [
  {
    brand: "Armour",
    category: "Canned Meats",
    summary:
      "Treet Luncheon Meat, Potted Meat, Vienna Sausage Original, Chicken Vienna Sausage, Premium Luncheon Meat, and Beef Stew.",
    items: PUBLISHED_ITEMS.filter((i) => i.brand === "Armour"),
  },
  {
    brand: "AriZona",
    category: "Beverages",
    summary:
      "Fruit Punch, Watermelon, and Mucho Mango 20 fl oz Tall Boy bottles, plus Jack Nicklaus Golden Bear Lite Lemonade Strawberry 22 fl oz cans.",
    items: PUBLISHED_ITEMS.filter((i) => i.brand === "AriZona"),
  },
  {
    brand: "Clorox",
    category: "Household & Cleaning",
    summary: "Toilet Bowl Cleaner with Bleach (Rain Clean, 24 fl oz bottle).",
    items: PUBLISHED_ITEMS.filter((i) => i.brand === "Clorox"),
  },
];

export const SUPPORT_SERVICES = [
  {
    title: "Walk-in warehouse pickup",
    body: "Walk-in and pickup customers are assisted at the Barrigada warehouse at 196 Juan C. Fejeran St. during open hours.",
  },
  {
    title: "Order by visit, call, or text",
    body: "Sales representatives take customer orders during in-person visits, by phone call, or by text message.",
  },
  {
    title: "Supermarket shelf merchandising",
    body: "Merchandisers restock and organize shelves filled with Pacific Grocers lines for local supermarkets.",
  },
  {
    title: "In-store food sampling",
    body: "The marketing team organizes and sets up food sampling events inside local retail stores.",
  },
] as const;

export const BRANCHES: BranchInfo[] = [
  {
    id: "guam",
    island: "Guam",
    area: "Barrigada",
    street: "196 Juan C. Fejeran St., Barrigada, GU 96913",
    primaryPhone: "(671) 649-6978",
    otherPhones: ["(671) 649-6976", "(671) 649-6977", "(671) 649-6979"],
    fax: "(671) 649-6980",
    email: "service@pacificgrocers.com",
    note: "Headquarters, main warehouse, free Guam delivery, walk-in pickup, and air and ocean exports to Saipan, Chuuk, Kosrae, and Pohnpei.",
  },
  {
    id: "saipan",
    island: "Saipan",
    area: "As Lito",
    street: "Chalan Msgr. Martinez Road, As Lito, Saipan, MP 96950",
    mailing: "PMB 717 Box 10000, Saipan, MP 96950",
    primaryPhone: "(670) 288-1231",
    otherPhones: ["(670) 288-1238"],
    fax: "(670) 288-1239",
    note: "Pacific Grocers branch in As Lito, Saipan.",
  },
];

export const EXPORT_ISLANDS = ["Saipan", "Chuuk", "Kosrae", "Pohnpei"] as const;

export function formatList(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

export function telHref(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return `tel:+1${digits}`;
}
