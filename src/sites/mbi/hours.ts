import productList from "./products.json" with { type: "json" };

export interface Product {
  id: string;
  hour: HourId;
  group: string;
  brand: string;
  name: string;
  /** Brand and name together, when they need their own wording. */
  full?: string;
  kinds?: string[];
  pack?: string;
  /** What it is, in the words a buyer types, one of each. Never shown. */
  is: string[];
  /** The company behind the brand, from its own site. Finds the product, never shown. */
  maker?: string;
}

export type HourId = "before-dawn" | "breakfast" | "lunch" | "afternoon" | "dinner" | "after-closing";

export interface Hour {
  id: HourId;
  name: string;
  time: string;
  /** Wall behind the header is dark at this hour, so type on it goes light. */
  dark: boolean;
  /** What's named for the hour: the product, what to call it, its real pack and how tall that stands beside the hour's others, in percent. `also` is asked about with it. When the pack is one flavor or type of several, `kind` is that one, and the label says so. */
  on: { id: string; label: string; pack: string; tall: number; by?: string; also?: string; kind?: string }[];
  /** On a phone, when one pack is much wider than the others. */
  columns?: string;
  picture: string;
  /** The painted wall's own color, under the picture while it loads. */
  wall: string;
}

export const PRODUCTS = productList as Product[];

export const HOURS: Hour[] = [
  {
    id: "before-dawn",
    name: "Before dawn",
    time: "5 am",
    dark: true,
    on: [
      { id: "anchor-pure-new-zealand-butter-unsalted", label: "Unsalted butter", pack: "butter", tall: 50 },
      { id: "anchor-food-professionals-lamination-butter-sheets-unsalted", label: "Butter sheets for croissants", pack: "sheet", tall: 74, by: "Anchor Food Professionals" },
      { id: "anchor-whipping-cream", label: "Whipping cream", pack: "cream", tall: 100 },
    ],
    picture: "A block of butter half out of its paper with two pats cut and a knife, a flaky croissant on a plate and a small cup of whipped cream under a lamp before dawn",
    wall: "#744c00",
  },
  {
    id: "breakfast",
    name: "Breakfast",
    time: "7 am",
    dark: false,
    on: [
      { id: "quaker-old-fashioned-oats", label: "Old Fashioned oats", pack: "oats", tall: 74 },
      { id: "sunkist-premium-juice", label: "Premium orange juice", pack: "juice", tall: 100, kind: "Orange" },
      { id: "tasters-choice-instant-coffee", label: "Instant coffee", pack: "coffee", tall: 76 },
    ],
    picture: "A red bowl of oatmeal, a tall glass of orange juice among oranges, and cups of black coffee in low morning sun",
    wall: "#f0b412",
  },
  {
    id: "lunch",
    name: "Lunch",
    time: "Noon",
    dark: false,
    on: [
      { id: "digiorno-rising-crust-pizza-pepperoni", label: "Pepperoni pizza", pack: "digiorno", tall: 100 },
      { id: "fiesta-spaghetti", label: "Spaghetti and sweet sauce", pack: "fiesta", tall: 76, also: "fiesta-sweet-spaghetti-sauce-with-parmesan-cheese" },
      { id: "heinz-tomato-ketchup", label: "Tomato ketchup", pack: "heinz", tall: 48 },
    ],
    columns: "1.4fr 1.05fr 0.8fr",
    picture: "A pepperoni pizza, a plate of spaghetti with hot dog slices and cubes of white cheese, and a small dish of ketchup at noon",
    wall: "#f3cf14",
  },
  {
    id: "afternoon",
    name: "Afternoon",
    time: "3 pm",
    dark: false,
    on: [
      { id: "lays-potato-chips", label: "Potato chips", pack: "lays", tall: 90 },
      { id: "t-grand-assam-black-tea", label: "Bottled Assam black tea", pack: "tea", tall: 72, kind: "Bottle" },
      { id: "reeses-everyday-reeses", label: "Peanut butter cups", pack: "reese", tall: 16.5 },
    ],
    picture: "A white bowl of potato chips, a glass of black tea and a plate with one whole peanut butter cup and one cut open, in late, orange sun",
    wall: "#ee9a10",
  },
  {
    id: "dinner",
    name: "Dinner",
    time: "7 pm",
    dark: true,
    on: [
      { id: "stouffers-lasagna-with-meat-sauce-party-size", label: "Party-size lasagna", pack: "lasagna", tall: 92 },
      { id: "magnolia-gold-label-ube-ice-cream", label: "Ube Macapuno ice cream", pack: "ube", tall: 62, kind: "Ube Macapuno", by: "Gold Label" },
      { id: "drumstick-variety-pack", label: "Variety pack of cones", pack: "drumstick", tall: 72 },
    ],
    picture: "A red baking dish of lasagna with one square on a plate, a bowl of purple ube ice cream and a frozen cone with a nutty chocolate top on a plate under a warm lamp",
    wall: "#7c4000",
  },
  {
    id: "after-closing",
    name: "After closing",
    time: "11 pm",
    dark: true,
    on: [
      { id: "fabuloso-multi-purpose-cleaner", label: "Lavender multi-purpose cleaner", pack: "fabuloso", tall: 100, kind: "Lavender" },
      { id: "palmolive-dish-liquid", label: "Ultra Strength dish liquid", pack: "palmolive", tall: 88, kind: "Ultra Strength" },
      { id: "dial-bar-soap", label: "Bar soap", pack: "dial", tall: 50 },
    ],
    picture: "The table wiped down after closing: a bar of soap in its dish and a folded yellow cloth by a lit lamp",
    wall: "#6e3e00",
  },
];

export const hourAt = (index: number): Hour => HOURS[Math.max(0, Math.min(HOURS.length - 1, index))] as Hour;
export const productById = (id: string): Product | undefined => PRODUCTS.find((p) => p.id === id);
export const countFor = (id: HourId): number => PRODUCTS.filter((p) => p.hour === id).length;

export { KINDS } from "./kinds.ts";

export const EMAIL = "info@servingtheislands.com";
export const GUAM = { label: "MBI Guam", phone: "(671) 477-0970", tel: "tel:+16714770970", fax: "(671) 477-8418" };
export const CNMI = { label: "MBI Northern Marianas", phone: "(670) 322-0318", tel: "tel:+16703220318", fax: "(670) 322-0317" };
export const CNMI_MAIL = { box: "PO Box 504479", town: "Saipan, MP 96950" };
export const ADDRESS = { street: "545 Chalan Machaute Street", town: "Maite, Guam 96910" };
