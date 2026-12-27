import productList from "./products.json";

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
  /** What stands on the table: the product, what to call it, and where it is across the desktop picture. `also` is asked about with it, `kind` is the one shown. */
  on: { id: string; label: string; x: number; by?: string; also?: string; kind?: string }[];
  picture: string;
  /** Three or four words for what this hour holds. */
  gist: string;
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
      { id: "anchor-pure-new-zealand-butter-unsalted", label: "Unsalted butter", x: 0.19 },
      { id: "anchor-food-professionals-lamination-butter-sheets-unsalted", label: "Butter sheets for croissants", x: 0.49, by: "Anchor Food Professionals" },
      { id: "anchor-whipping-cream", label: "Whipping cream", x: 0.79 },
    ],
    picture: "A block of butter half out of its paper with two pats cut and a knife, a flaky croissant on a plate and a small cup of whipped cream under a lamp before dawn",
    gist: "Butter, cream, baking",
    wall: "#744c00",
  },
  {
    id: "breakfast",
    name: "Breakfast",
    time: "7 am",
    dark: false,
    on: [
      { id: "quaker-old-fashioned-oats", label: "Old Fashioned oats", x: 0.308 },
      { id: "sunkist-premium-juice", label: "Premium orange juice", x: 0.523, kind: "Orange" },
      { id: "tasters-choice-instant-coffee", label: "Instant coffee", x: 0.8 },
    ],
    picture: "A red bowl of oatmeal, a tall glass of orange juice among oranges, and cups of black coffee in low morning sun",
    gist: "Milk, oats, juice, coffee",
    wall: "#f0b412",
  },
  {
    id: "lunch",
    name: "Lunch",
    time: "Noon",
    dark: false,
    on: [
      { id: "digiorno-rising-crust-pizza-pepperoni", label: "Pepperoni pizza", x: 0.32 },
      { id: "fiesta-spaghetti", label: "Spaghetti and sweet sauce", x: 0.668, also: "fiesta-sweet-spaghetti-sauce-with-parmesan-cheese" },
      { id: "heinz-tomato-ketchup", label: "Tomato ketchup", x: 0.897 },
    ],
    picture: "A pepperoni pizza, a plate of spaghetti with hot dog slices and cubes of white cheese, and a small dish of ketchup at noon",
    gist: "Pizza, pasta, corned beef",
    wall: "#f3cf14",
  },
  {
    id: "afternoon",
    name: "Afternoon",
    time: "3 pm",
    dark: false,
    on: [
      { id: "lays-potato-chips", label: "Potato chips", x: 0.465 },
      { id: "t-grand-assam-black-tea", label: "Assam black tea", x: 0.69 },
      { id: "reeses-everyday-reeses", label: "Peanut butter cups", x: 0.872 },
    ],
    picture: "A white bowl of potato chips, a bottle and glass of black tea and a plate with one whole peanut butter cup and one cut open, in late, orange sun",
    gist: "Chips, tea, nuts, chocolate",
    wall: "#ee9a10",
  },
  {
    id: "dinner",
    name: "Dinner",
    time: "7 pm",
    dark: true,
    on: [
      { id: "stouffers-lasagna-with-meat-sauce-party-size", label: "Party-size lasagna", x: 0.51 },
      { id: "magnolia-gold-label-ube-ice-cream", label: "Ube ice cream", x: 0.739 },
      { id: "drumstick-variety-pack", label: "Variety pack of cones", x: 0.882 },
    ],
    picture: "A red baking dish of lasagna with one square on a plate, a bowl of purple ube ice cream and a frozen cone with a nutty chocolate top on a plate under a warm lamp",
    gist: "Lasagna, fish, beef, ice cream",
    wall: "#7c4000",
  },
  {
    id: "after-closing",
    name: "After closing",
    time: "11 pm",
    dark: true,
    on: [
      { id: "fabuloso-multi-purpose-cleaner", label: "Multi-purpose cleaner", x: 0.405 },
      { id: "palmolive-dish-liquid", label: "Dish liquid", x: 0.566 },
      { id: "dial-bar-soap", label: "Bar soap", x: 0.869 },
    ],
    picture: "The table wiped down after closing: a spray bottle of violet cleaner, a pump bottle of green dish liquid, a bar of soap in its dish and a folded yellow cloth by a lit lamp",
    gist: "Dish liquid, laundry, soap",
    wall: "#6e3e00",
  },
];

export const hourAt = (index: number): Hour => HOURS[Math.max(0, Math.min(HOURS.length - 1, index))] as Hour;
export const productById = (id: string): Product | undefined => PRODUCTS.find((p) => p.id === id);
export const countFor = (id: HourId): number => PRODUCTS.filter((p) => p.hour === id).length;

/** What things are, in the order /range lists them. Every product group belongs to exactly one. */
export const KINDS: { id: string; name: string; groups: string[] }[] = [
  { id: "meat", name: "Fish, poultry and beef", groups: ["Chilled and frozen", "Canned"] },
  { id: "dairy", name: "Butter, milk and cheese", groups: ["Butter and cream", "Milk", "Cheese"] },
  { id: "sauces", name: "Sauces, pasta, oats and mixes", groups: ["Sauces", "Pasta", "Oats", "Baking mix"] },
  { id: "frozen", name: "Frozen", groups: ["Pizza and meals", "Ice cream and frozen treats"] },
  { id: "drinks", name: "Drinks", groups: ["Juice", "Cold tea and water", "Coffee and creamer", "Shakes"] },
  { id: "snacks", name: "Snacks and baby food", groups: ["Chips", "Macadamias", "Chocolate and candy", "Gum", "Baby food"] },
  { id: "care", name: "Cleaning and care", groups: ["Dishes and surfaces", "Laundry", "Hands and body"] },
];

export const GUAM = { label: "MBI Guam", phone: "(671) 477-0970", tel: "tel:+16714770970", fax: "(671) 477-8418" };
export const CNMI = { label: "MBI Northern Marianas", phone: "(670) 322-0318", tel: "tel:+16703220318", fax: "(670) 322-0317" };
export const CNMI_MAIL = { box: "PO Box 504479", town: "Saipan, MP 96950" };
export const ADDRESS = { street: "545 Chalan Machaute Street", town: "Maite, Guam 96910" };
