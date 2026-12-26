export interface PublishedItem {
  id: string;
  brand: "Armour" | "AriZona" | "Clorox";
  name: string;
  /** The part of the name a buyer reads first, and the rest of it, for tags. */
  short: string;
  rest: string;
  category: "Canned Meats" | "Beverages" | "Household & Cleaning";
  unitShown: string;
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
    rest: "",
    category: "Canned Meats",
    unitShown: "",
  },
  {
    id: "armour-potted-meat",
    brand: "Armour",
    name: "Potted Meat",
    short: "Potted Meat",
    rest: "",
    category: "Canned Meats",
    unitShown: "",
  },
  {
    id: "armour-vienna-original",
    brand: "Armour",
    name: "Vienna Sausage Original",
    short: "Vienna Sausage Original",
    rest: "6-pack",
    category: "Canned Meats",
    unitShown: "6-pack",
  },
  {
    id: "armour-vienna-chicken",
    brand: "Armour",
    name: "Chicken Vienna Sausage",
    short: "Chicken Vienna Sausage",
    rest: "6-pack",
    category: "Canned Meats",
    unitShown: "6-pack",
  },
  {
    id: "armour-premium-luncheon",
    brand: "Armour",
    name: "Premium Luncheon Meat",
    short: "Premium Luncheon Meat",
    rest: "Pork",
    category: "Canned Meats",
    unitShown: "",
  },
  {
    id: "armour-beef-stew",
    brand: "Armour",
    name: "Beef Stew",
    short: "Beef Stew",
    rest: "",
    category: "Canned Meats",
    unitShown: "",
  },
  {
    id: "arizona-fruit-punch",
    brand: "AriZona",
    name: "Fruit Punch Fruit Juice Cocktail (Tall Boy)",
    short: "Fruit Punch",
    rest: "Fruit juice cocktail, Tall\u00a0Boy\u00a0· 20\u00a0fl\u00a0oz",
    category: "Beverages",
    unitShown: "20 fl oz bottle",
  },
  {
    id: "arizona-watermelon",
    brand: "AriZona",
    name: "Watermelon Fruit Juice Cocktail (Tall Boy)",
    short: "Watermelon",
    rest: "Fruit juice cocktail, Tall\u00a0Boy\u00a0· 20\u00a0fl\u00a0oz",
    category: "Beverages",
    unitShown: "20 fl oz bottle",
  },
  {
    id: "arizona-mucho-mango",
    brand: "AriZona",
    name: "Mucho Mango Fruit Juice Cocktail (Tall Boy)",
    short: "Mucho Mango",
    rest: "Fruit juice cocktail, Tall\u00a0Boy\u00a0· 20\u00a0fl\u00a0oz",
    category: "Beverages",
    unitShown: "20 fl oz bottle",
  },
  {
    id: "arizona-golden-bear",
    brand: "AriZona",
    name: "Jack Nicklaus Golden Bear Lite Lemonade Strawberry",
    short: "Lite Lemonade Strawberry",
    rest: "Jack Nicklaus Golden Bear\u00a0· 22\u00a0fl\u00a0oz",
    category: "Beverages",
    unitShown: "22 fl oz can",
  },
  {
    id: "clorox-toilet-bowl-bleach",
    brand: "Clorox",
    name: "Toilet Bowl Cleaner with Bleach (Rain Clean)",
    short: "Toilet Bowl Cleaner",
    rest: "With bleach, Rain\u00a0Clean\u00a0· 24\u00a0fl\u00a0oz",
    category: "Household & Cleaning",
    unitShown: "24 fl oz bottle",
  },
];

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

export const nameOf = (item: PublishedItem) => `${item.brand} ${item.short}`;
export const AS_TYPED = "Your question goes as you typed it.";
export const SHOW_GUESS = "Show what we matched";
