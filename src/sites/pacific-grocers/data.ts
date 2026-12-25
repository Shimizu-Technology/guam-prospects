export interface PublishedItem {
  id: string;
  brand: "Armour" | "AriZona" | "Clorox";
  name: string;
  category: "Canned Meats" | "Beverages" | "Household & Cleaning";
  unitShown: string;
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
  role: string;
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
  email: "service@pacificgrocers.com",
  primaryPhone: "(671) 649-6976",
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
  },
  {
    id: "armour-potted-meat",
    brand: "Armour",
    name: "Potted Meat",
    category: "Canned Meats",
    unitShown: "3 oz can",
  },
  {
    id: "armour-vienna-original",
    brand: "Armour",
    name: "Vienna Sausage Original",
    category: "Canned Meats",
    unitShown: "6-pack (4.6 oz cans)",
  },
  {
    id: "armour-vienna-chicken",
    brand: "Armour",
    name: "Chicken Vienna Sausage",
    category: "Canned Meats",
    unitShown: "6-pack",
  },
  {
    id: "armour-premium-luncheon",
    brand: "Armour",
    name: "Premium Luncheon Meat",
    category: "Canned Meats",
    unitShown: "Can",
  },
  {
    id: "armour-beef-stew",
    brand: "Armour",
    name: "Beef Stew",
    category: "Canned Meats",
    unitShown: "Can",
  },
  {
    id: "arizona-fruit-punch",
    brand: "AriZona",
    name: "Fruit Punch Fruit Juice Cocktail (Tall Boy)",
    category: "Beverages",
    unitShown: "20 fl oz bottle",
  },
  {
    id: "arizona-watermelon",
    brand: "AriZona",
    name: "Watermelon Fruit Juice Cocktail (Tall Boy)",
    category: "Beverages",
    unitShown: "20 fl oz bottle",
  },
  {
    id: "arizona-mucho-mango",
    brand: "AriZona",
    name: "Mucho Mango Fruit Juice Cocktail (Tall Boy)",
    category: "Beverages",
    unitShown: "20 fl oz bottle",
  },
  {
    id: "arizona-golden-bear",
    brand: "AriZona",
    name: "Jack Nicklaus Golden Bear Lite Lemonade Strawberry",
    category: "Beverages",
    unitShown: "22 fl oz can",
  },
  {
    id: "clorox-toilet-bowl-bleach",
    brand: "Clorox",
    name: "Toilet Bowl Cleaner with Bleach (Rain Clean)",
    category: "Household & Cleaning",
    unitShown: "24 fl oz bottle",
  },
];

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

export const CUSTOMERS_SUPPLIED = [
  "Grocery stores",
  "Supermarkets",
  "Gas stations",
  "Bakeries",
  "Cafes",
  "Restaurants",
  "Hotels",
  "Catering businesses",
  "Military base food retailers",
] as const;

export const SOURCING_ORIGINS = [
  "United States",
  "Japan",
  "Korea",
  "The Philippines",
] as const;

export const SUPPORT_SERVICES = [
  {
    title: "Walk-in warehouse pickup",
    body: "Walk-in and pickup customers are assisted directly at 196 Juan C. Fejeran St. in Barrigada during open hours.",
  },
  {
    title: "Order by visit, call, or text",
    body: "Sales representatives take customer orders during store visits, by phone call, or by text message.",
  },
  {
    title: "Supermarket shelf merchandising",
    body: "Merchandisers restock and organize shelves filled with Pacific Grocers lines for local supermarkets.",
  },
  {
    title: "In-store food sampling",
    body: "The promotions team organizes food sampling events inside local retail stores.",
  },
] as const;

export const BRANCHES: BranchInfo[] = [
  {
    id: "guam",
    island: "Guam",
    area: "Barrigada",
    role: "Headquarters, main warehouse, local delivery, and walk-in pickup",
    street: "196 Juan C. Fejeran St., Barrigada, GU 96913",
    primaryPhone: "(671) 649-6976",
    otherPhones: ["(671) 649-6977", "(671) 649-6978", "(671) 649-6979"],
    fax: "(671) 649-6980",
    email: "service@pacificgrocers.com",
    note: "Headquarters, main warehouse, local Guam dispatch, and walk-in pickup.",
  },
  {
    id: "saipan",
    island: "Saipan",
    area: "As Lito",
    role: "CNMI branch serving Saipan, Rota, and Tinian",
    street: "Chalan Msgr. Martinez Road, As Lito, Saipan, MP 96950",
    mailing: "PMB 717 Box 10000, Saipan, MP 96950",
    primaryPhone: "(670) 288-1231",
    otherPhones: ["(670) 288-1238"],
    fax: "(670) 288-1239",
    note: "CNMI branch serving Saipan, Rota, and Tinian, alongside export shipping to Chuuk, Kosrae, and Pohnpei.",
  },
];

export const EXPORT_ISLANDS = {
  cnmi: ["Saipan", "Rota", "Tinian"],
  fsm: ["Chuuk", "Kosrae", "Pohnpei"],
} as const;

export function telHref(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return `tel:+1${digits}`;
}
