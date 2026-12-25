import { searchItems } from "../../kit/search";

export interface PublishedItem {
  id: string;
  brand: "Armour" | "AriZona" | "Clorox";
  name: string;
  /** The part of the name a buyer reads first, and the rest of it, for tags. */
  short: string;
  rest: string;
  category: "Canned Meats" | "Beverages" | "Household & Cleaning";
  unitShown: string;
  /** Plain buyer terms describing what the item truly is (never another brand's name). */
  kinds: string[];
}

export interface BrandGroup {
  brand: "Armour" | "AriZona" | "Clorox";
  category: string;
  items: PublishedItem[];
}

export interface BranchInfo {
  id: "guam" | "saipan";
  island: string;
  street?: string;
  mailing?: string;
  primaryPhone: string;
  otherPhones: string[];
  fax: string;
  email?: string;
}

export const CONTACT = {
  businessName: "Pacific Grocers",
  tagline: "Brands you Trust by People you Trust",
  email: "service@pacificgrocers.com",
  primaryPhone: "(671) 649-6978",
  saipanPhone: "(670) 288-1231",
} as const;

export const PUBLISHED_ITEMS: PublishedItem[] = [
  {
    id: "armour-treet",
    brand: "Armour",
    name: "Treet Luncheon Meat",
    short: "Treet Luncheon Meat",
    rest: "Can",
    category: "Canned Meats",
    unitShown: "Can",
    kinds: ["canned meat", "luncheon meat"],
  },
  {
    id: "armour-potted-meat",
    brand: "Armour",
    name: "Potted Meat",
    short: "Potted Meat",
    rest: "3 oz can",
    category: "Canned Meats",
    unitShown: "3 oz can",
    kinds: ["canned meat"],
  },
  {
    id: "armour-vienna-original",
    brand: "Armour",
    name: "Vienna Sausage Original",
    short: "Vienna Sausage Original",
    rest: "6-pack",
    category: "Canned Meats",
    unitShown: "6-pack",
    kinds: ["canned meat", "sausage"],
  },
  {
    id: "armour-vienna-chicken",
    brand: "Armour",
    name: "Chicken Vienna Sausage",
    short: "Chicken Vienna Sausage",
    rest: "6-pack",
    category: "Canned Meats",
    unitShown: "6-pack",
    kinds: ["canned meat", "sausage"],
  },
  {
    id: "armour-premium-luncheon",
    brand: "Armour",
    name: "Premium Luncheon Meat",
    short: "Premium Luncheon Meat",
    rest: "Can",
    category: "Canned Meats",
    unitShown: "Can",
    kinds: ["canned meat", "luncheon meat"],
  },
  {
    id: "armour-beef-stew",
    brand: "Armour",
    name: "Beef Stew",
    short: "Beef Stew",
    rest: "Can",
    category: "Canned Meats",
    unitShown: "Can",
    kinds: ["canned meat", "stew"],
  },
  {
    id: "arizona-fruit-punch",
    brand: "AriZona",
    name: "Fruit Punch Fruit Juice Cocktail (Tall Boy)",
    short: "Fruit Punch",
    rest: "Fruit juice cocktail, Tall\u00a0Boy\u00a0· 20\u00a0fl\u00a0oz",
    category: "Beverages",
    unitShown: "20 fl oz bottle",
    kinds: ["juice drink", "beverage", "cold drink"],
  },
  {
    id: "arizona-watermelon",
    brand: "AriZona",
    name: "Watermelon Fruit Juice Cocktail (Tall Boy)",
    short: "Watermelon",
    rest: "Fruit juice cocktail, Tall\u00a0Boy\u00a0· 20\u00a0fl\u00a0oz",
    category: "Beverages",
    unitShown: "20 fl oz bottle",
    kinds: ["juice drink", "beverage", "cold drink"],
  },
  {
    id: "arizona-mucho-mango",
    brand: "AriZona",
    name: "Mucho Mango Fruit Juice Cocktail (Tall Boy)",
    short: "Mucho Mango",
    rest: "Fruit juice cocktail, Tall\u00a0Boy\u00a0· 20\u00a0fl\u00a0oz",
    category: "Beverages",
    unitShown: "20 fl oz bottle",
    kinds: ["juice drink", "beverage", "cold drink"],
  },
  {
    id: "arizona-golden-bear",
    brand: "AriZona",
    name: "Jack Nicklaus Golden Bear Lite Lemonade Strawberry",
    short: "Lite Lemonade Strawberry",
    rest: "Jack Nicklaus Golden Bear\u00a0· 22\u00a0fl\u00a0oz",
    category: "Beverages",
    unitShown: "22 fl oz can",
    kinds: ["juice drink", "lemonade", "beverage", "cold drink"],
  },
  {
    id: "clorox-toilet-bowl-bleach",
    brand: "Clorox",
    name: "Toilet Bowl Cleaner with Bleach (Rain Clean)",
    short: "Toilet Bowl Cleaner",
    rest: "With bleach, Rain\u00a0Clean\u00a0· 24\u00a0fl\u00a0oz",
    category: "Household & Cleaning",
    unitShown: "24 fl oz bottle",
    kinds: ["cleaner", "cleaning", "bleach", "household cleaner"],
  },
];

/** What a buyer calls the package isn't what they're after: "cans", "a pack" and "bottles" name nothing here. A counted one ("6-pack") does. */
const PACKAGE = /(?<![\d-]\s?)\b(?:cans?|packs?|bottles?|cases?)\b/gi;

/** "Bowls" are dishes. The bowl in "Toilet Bowl Cleaner" only counts when it's written with the toilet, the cleaner or the bleach. */
export function searchText(item: PublishedItem): string {
  const name = item.name.replace(/toilet bowl/i, "Toilet Toiletbowl");
  return `${item.brand} ${name} ${item.category} ${item.unitShown.replace(PACKAGE, "")} ${item.kinds.join(" ")}`;
}

export function searchFeaturedItems(query: string): PublishedItem[] {
  const asked = query.replace(PACKAGE, " ").replace(/\bbowl(?=\s+(?:cl|bl))/i, "toilet");
  return /[\p{L}\d]{2}/u.test(asked) ? searchItems(PUBLISHED_ITEMS, asked, searchText) : [];
}

export const BRAND_GROUPS: BrandGroup[] = [
  {
    brand: "Armour",
    category: "Canned Meats",
    items: PUBLISHED_ITEMS.filter((i) => i.brand === "Armour"),
  },
  {
    brand: "AriZona",
    category: "Beverages",
    items: PUBLISHED_ITEMS.filter((i) => i.brand === "AriZona"),
  },
  {
    brand: "Clorox",
    category: "Household & Cleaning",
    items: PUBLISHED_ITEMS.filter((i) => i.brand === "Clorox"),
  },
];

export const BRANCHES: BranchInfo[] = [
  {
    id: "guam",
    island: "Guam",
    street: "196 Juan C. Fejeran St., Barrigada, GU 96913",
    primaryPhone: "(671) 649-6978",
    otherPhones: ["(671) 649-6976", "(671) 649-6977", "(671) 649-6979"],
    fax: "(671) 649-6980",
    email: "service@pacificgrocers.com",
  },
  {
    id: "saipan",
    island: "Saipan",
    mailing: "PMB 717 Box 10000, Saipan, MP 96950",
    primaryPhone: "(670) 288-1231",
    otherPhones: ["(670) 288-1238"],
    fax: "(670) 288-1239",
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
