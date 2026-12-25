import productList from "./products.json";

export interface Product {
  id: string;
  hour: HourId;
  group: string;
  brand: string;
  name: string;
  kinds?: string[];
  pack?: string;
  /** Other words a buyer might type. Never shown. */
  find?: string;
}

export type HourId = "before-dawn" | "breakfast" | "lunch" | "afternoon" | "dinner" | "after-closing";

export interface Hour {
  id: HourId;
  name: string;
  time: string;
  /** Wall behind the header is dark at this hour, so type on it goes light. */
  dark: boolean;
  /** What stands on the table: the product, what to call it, and where it is across the desktop picture. */
  on: { id: string; label: string; x: number }[];
  picture: string;
}

export const PRODUCTS = productList as Product[];

export const HOURS: Hour[] = [
  {
    id: "before-dawn",
    name: "Before dawn",
    time: "5 am",
    dark: true,
    on: [
      { id: "anchor-pure-new-zealand-butter-unsalted", label: "Unsalted butter", x: 0.223 },
      { id: "anchor-food-professionals-lamination-butter-sheets-unsalted", label: "Butter sheets for croissants", x: 0.47 },
      { id: "anchor-whipping-cream", label: "Whipping cream", x: 0.8 },
    ],
    picture: "Butter sheets stacked between paper, a block of butter, a rolling pin and a bowl of whipped cream under a lamp before dawn",
  },
  {
    id: "breakfast",
    name: "Breakfast",
    time: "7 am",
    dark: false,
    on: [
      { id: "kapiti-pakari-cheddar", label: "Pakari aged cheddar", x: 0.208 },
      { id: "sunkist-premium-juice", label: "Premium orange juice", x: 0.493 },
      { id: "tasters-choice-instant-coffee", label: "Instant coffee", x: 0.779 },
    ],
    picture: "Sliced cheddar on a board, orange juice in a glass, a jar of instant coffee and a full cup in low morning sun",
  },
  {
    id: "lunch",
    name: "Lunch",
    time: "Noon",
    dark: false,
    on: [
      { id: "ox-palm-corned-beef", label: "Corned beef", x: 0.295 },
      { id: "fiesta-spaghetti", label: "Spaghetti and sweet sauce", x: 0.602 },
      { id: "heinz-tomato-ketchup", label: "Tomato ketchup", x: 0.81 },
    ],
    picture: "Corned beef sliced on a board beside its open tin, a plate of spaghetti with red sauce and a bottle of ketchup at noon",
  },
  {
    id: "afternoon",
    name: "Afternoon",
    time: "3 pm",
    dark: false,
    on: [
      { id: "lays-potato-chips", label: "Potato chips", x: 0.505 },
      { id: "t-grand-assam-black-tea", label: "Assam black tea", x: 0.735 },
      { id: "mauna-loa-dry-roasted-macadamias-tub", label: "Dry roasted macadamias", x: 0.895 },
    ],
    picture: "A bowl of potato chips, a bottle and glass of black tea and a bowl of macadamias in late, orange sun",
  },
  {
    id: "dinner",
    name: "Dinner",
    time: "7 pm",
    dark: true,
    on: [
      { id: "stouffers-lasagna-with-meat-sauce-party-size", label: "Party-size lasagna", x: 0.433 },
      { id: "magnolia-gold-label-ube-ice-cream", label: "Ube ice cream", x: 0.704 },
      { id: "outshine-fruit-bars", label: "Fruit bars", x: 0.876 },
    ],
    picture: "A tray of lasagna with one square on a plate, three scoops of purple ube ice cream and two fruit bars under a warm lamp",
  },
  {
    id: "after-closing",
    name: "After closing",
    time: "11 pm",
    dark: true,
    on: [
      { id: "fabuloso-multi-purpose-cleaner", label: "Multi-purpose cleaner", x: 0.428 },
      { id: "palmolive-dish-liquid", label: "Dish liquid", x: 0.648 },
      { id: "dial-liquid-hand-soap", label: "Liquid hand soap", x: 0.888 },
    ],
    picture: "The table cleared: a purple jug of cleaner, green dish liquid, a pump of hand soap, stacked plates and a yellow cloth by moonlight",
  },
];

export const hourAt = (index: number): Hour => HOURS[Math.max(0, Math.min(HOURS.length - 1, index))] as Hour;
export const productById = (id: string): Product | undefined => PRODUCTS.find((p) => p.id === id);
export const countFor = (id: HourId): number => PRODUCTS.filter((p) => p.hour === id).length;

export const GUAM = { label: "MBI Guam", phone: "(671) 477-0970", tel: "tel:+16714770970", fax: "(671) 477-8418" };
export const CNMI = { label: "MBI Northern Marianas", phone: "(670) 322-0318", tel: "tel:+16703220318", fax: "(670) 322-0317" };
export const ADDRESS = { street: "545 Chalan Machaute Street", town: "Maite, Guam 96910" };
