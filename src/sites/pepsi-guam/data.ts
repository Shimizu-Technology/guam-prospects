import type { LabelName } from "./art/labels";
import type { LiquidName } from "./art/liquids";
import type { VesselShape } from "./art/Vessel";

export const BUSINESS = {
  legalName: "Pepsi-Cola Bottling Company of Guam, Inc.",
  tradeName: "Pepsi Guam Bottling",
  street: "210 Rojas Street, Harmon Industrial Park",
  city: "Tamuning, Guam 96913",
  phone: "(671) 646-6941",
  phoneHref: "tel:+16716466941",
} as const;

/** The space is a hard one, so the number never splits across two lines. */
export const ASK_CONTACT = { label: BUSINESS.tradeName, phone: BUSINESS.phone.replace(" ", "\u00a0") };

export type Group = "cans" | "more" | "local" | "fountain";

/** A pack we can name, because an order names it. */
export interface Pack {
  form: "can" | "bottle" | "syrup";
  size: number;
  unit: "oz" | "gal";
  /** How many come together. Two numbers when a box holds smaller packs. */
  counts: number[];
  /** What one of them is called in a question: "a box of 24", or "24" where no container is named. */
  one: string;
}

export interface Product {
  id: string;
  /** The name as a buyer would say it. */
  name: string;
  /** Size and count when the pack is known, otherwise what kind of drink it is. */
  detail: string;
  /** Set only when the pack is known. */
  pack?: Pack;
  group: Group;
  art: "box" | "base" | "tank" | "bottle" | "can" | "glass" | "ice";
  liquid?: LiquidName;
  /** What it is poured in for its picture, when that isn't the fountain glass. */
  vessel?: VesselShape;
  /** The color band on its bottle, can or carton. */
  label?: LabelName;
  sugarFree?: boolean;
  /** Last supplied in 2025 as far as we know, so the question starts with whether it's in now. */
  older?: boolean;
  /** Listed under "Water and ice". */
  apart?: boolean;
  /** Found by searching, but not in the list: we can't say which brand it is. */
  searchOnly?: boolean;
  question: string;
  /** What the buyer typed, when it isn't what this row is. It goes in the message. */
  looking?: string;
}

type Extra = Partial<Pick<Product, "older" | "sugarFree">>;

/** A question about a drink whose pack we know. Search adds to it; see `withContext` in lookup.ts. */
export function packQuestion(name: string, pack: Pack, older?: boolean, deliver = "when could you deliver"): string {
  const what = pack.form === "syrup" ? `a 5-gallon box of ${name}` : `${pack.one}${pack.one ? " " : ""}${name} ${pack.size} oz ${pack.form}s`;
  return older ? `Do you have ${name} ${pack.size} oz ${pack.form}s now? If so, what would ${what} cost us, and ${deliver}?` : `What would ${what} cost us, and ${deliver}?`;
}

function cooler(id: string, name: string, form: "can" | "bottle", label: LabelName, extra: Extra & { detail?: string; one?: string; counts?: number[] } = {}): Product {
  const { detail, one = "a box of 24", counts = [24], ...rest } = extra;
  const pack: Pack = { form, size: form === "can" ? 12 : 20, unit: "oz", counts, one };
  return { id, name, detail: detail ?? `${pack.size} oz ${form}s, 24 per box`, pack, group: "cans", art: form, label, question: packQuestion(name, pack, rest.older), ...rest };
}
/** The orders say "24/12 oz" for these and name no box or case. */
const LOOSE = { detail: "24 cans, 12 oz each", one: "24" };

function syrup(id: string, name: string, liquid: LiquidName): Product {
  const pack: Pack = { form: "syrup", size: 5, unit: "gal", counts: [], one: "" };
  return { id, name, detail: "5-gallon bag-in-box", pack, group: "fountain", art: "box", liquid, question: packQuestion(name, pack) };
}

function base(id: string, name: string, liquid: LiquidName, extra: Extra & { label?: LabelName } = {}): Product {
  const says = `${name[0]!.toLowerCase()}${name.slice(1)}`;
  return {
    id,
    name,
    detail: "Beverage base. Ask how it’s packed",
    group: "fountain",
    art: "base",
    liquid,
    question: extra.older
      ? `Do you have the ${says} now? If so, how is it packed and hooked up, and what would it cost us?`
      : `How is the ${says} packed and hooked up, and what would it cost us?`,
    ...extra,
  };
}

/** The orders name these two drinks and nothing about how they come. */
const inWhat = (name: string) => `Do you supply ${name} for fountains, in cans or in bottles?`;

/** Everything ordered from the company in 2025 or 2026, plus what its Guam Product Seal names. */
export const PRODUCTS: Product[] = [
  cooler("pepsi-20oz", "Pepsi", "bottle", "pepsi"),
  cooler("pepsi-cans", "Pepsi", "can", "pepsi"),
  cooler("dr-pepper-20oz", "Dr Pepper", "bottle", "drPepper", { older: true }),
  cooler("dr-pepper-cans", "Dr Pepper", "can", "drPepper", { older: true }),
  cooler("aw-root-beer-20oz", "A&W Root Beer", "bottle", "aw"),
  cooler("aw-root-beer-cans", "A&W Root Beer", "can", "aw", LOOSE),
  cooler("dew-cans", "Mountain Dew", "can", "dew", { older: true }),
  cooler("diet-dr-pepper-cans", "Diet Dr Pepper", "can", "dietDrPepper", { sugarFree: true, detail: "12 oz cans, two 12-packs per box", one: "a box of two 12-packs of", counts: [12, 24] }),
  cooler("7up-cans", "7UP", "can", "sevenUp", { older: true, detail: "12 oz cans, 24 per case", one: "a case of 24" }),
  cooler("orange-crush-cans", "Orange Crush", "can", "orangeCrush", { older: true, ...LOOSE }),
  cooler("strawberry-crush-cans", "Strawberry Crush", "can", "strawberryCrush", { older: true, ...LOOSE }),
  cooler("hawaiian-punch-cans", "Hawaiian Punch Original Red", "can", "hawaiianPunch"),
  cooler("brisk-lemon-cans", "Lipton Brisk Lemon", "can", "briskLemon"),
  {
    id: "gatorade",
    name: "Gatorade",
    detail: "Cool Blue, Fruit Punch, Lemon-Lime, Orange, Frost Glacier Freeze, Frost Glacier Cherry, Fierce Blue Cherry and Strawberry Watermelon, plus Zero",
    group: "more",
    art: "glass",
    liquid: "coolBlue",
    sugarFree: true,
    question: "Which sizes and case counts does Gatorade come in, and which flavors do you have now?",
  },
  {
    id: "baja-blast",
    name: "Mountain Dew Baja Blast",
    detail: "Soft drink. Ask how it’s packed",
    group: "more",
    art: "glass",
    liquid: "baja",
    question: "How does Mountain Dew Baja Blast come, and in what sizes?",
  },
  {
    id: "brisk-raspberry",
    name: "Lipton Brisk Raspberry Tea",
    detail: "Iced tea. Ask how it’s packed",
    group: "more",
    art: "glass",
    liquid: "raspberryTea",
    vessel: "tea",
    question: inWhat("Lipton Brisk Raspberry Tea"),
  },
  {
    id: "tropicana-punch",
    name: "Tropicana Fruit Punch",
    detail: "Fruit drink. Ask how it’s packed",
    group: "more",
    art: "glass",
    liquid: "punch",
    vessel: "low",
    question: inWhat("Tropicana Fruit Punch"),
  },
  {
    id: "lemon-lime-soda",
    name: "Lemon-lime soda",
    detail: "Ask which brand, and how it’s packed",
    group: "more",
    art: "glass",
    liquid: "lemonLime",
    older: true,
    searchOnly: true,
    question: "Which lemon-lime soda do you have now, and how is it packed?",
  },
  {
    id: "root-beer-soda",
    name: "Root beer soda",
    detail: "Ask which brand, and how it’s packed",
    group: "more",
    art: "glass",
    liquid: "rootBeer",
    searchOnly: true,
    question: "Which root beer do you have, and how is it packed?",
  },
  {
    id: "chamorro-punch",
    name: "Chamorro Punch",
    detail: "On our 2026 Guam Product Seal",
    group: "local",
    art: "glass",
    liquid: "punch",
    vessel: "low",
    question: "How does Chamorro Punch come, in which sizes, and how many to a case?",
  },
  {
    id: "chamorro-cha",
    name: "Chamorro Cha Lemon Tea",
    detail: "Launched in March 2015. Ask if it’s available",
    group: "local",
    art: "glass",
    liquid: "tea",
    vessel: "tea",
    question: "Is Chamorro Cha Lemon Tea available now, and in which sizes?",
  },
  {
    id: "hanom-water",
    name: "Hanom water",
    detail: "Drinking water. Ask if it’s in",
    group: "local",
    art: "glass",
    liquid: "water",
    vessel: "carafe",
    apart: true,
    older: true,
    question: "Do you have Hanom water now? If so, which sizes does it come in, and how many to a case?",
  },
  {
    id: "ice",
    name: "Packaged ice",
    detail: "Ask for sizes",
    group: "local",
    art: "ice",
    apart: true,
    question: "Which sizes does your packaged ice come in, and could you deliver it to us?",
  },
  syrup("pepsi-bib", "Pepsi-Cola syrup", "cola"),
  syrup("dr-pepper-bib", "Dr Pepper syrup", "drPepper"),
  syrup("mug-bib", "Mug Root Beer syrup", "rootBeer"),
  syrup("dew-bib", "Mountain Dew syrup", "dew"),
  base("sugar-free-cola-base", "Sugar-free cola base", "dietCola", { sugarFree: true }),
  base("lemon-lime-base", "Lemon-lime base", "lemonLime"),
  base("lemonade-base", "Yellow lemonade base", "lemonade"),
  base("orange-lemon-lime-base", "Sugar-free orange lemon-lime base", "orange", { sugarFree: true, label: "orangeBase", older: true }),
  {
    id: "7up-fountain",
    name: "7UP for the fountain",
    detail: "Ask how it comes",
    group: "fountain",
    art: "glass",
    liquid: "lemonLime",
    older: true,
    question: "Do you have 7UP for the fountain now? If so, how does it come, and what would it cost us?",
  },
  {
    id: "co2",
    name: "CO2 for fountain systems",
    detail: "Carbon dioxide. Ask how it’s supplied",
    group: "fountain",
    art: "tank",
    question: "We need CO2 for our soda fountain. How do you supply it, and what would it cost us?",
  },
];

/** What the pages list. Search looks through everything. */
export const LISTED = PRODUCTS.filter((p) => !p.searchOnly);

export function product(id: string): Product {
  const found = PRODUCTS.find((p) => p.id === id);
  if (!found) throw new Error(`Unknown product ${id}`);
  return found;
}

/** The seven drinks on the fountain, in the order the nozzles stand. */
export interface Drink {
  id: string;
  productId: string;
  name: string;
  /** What the nameplate and the box say, one or two lines. */
  plate: string[];
  liquid: LiquidName;
  color: string;
  dark: string;
  hose: string;
  bagInBox: boolean;
}

export const DRINKS: Drink[] = [
  { id: "pepsi", productId: "pepsi-bib", name: "Pepsi-Cola", plate: ["Pepsi"], liquid: "cola", color: "#1a47b0", dark: "#0e2a72", hose: "#3d78f0", bagInBox: true },
  { id: "dr-pepper", productId: "dr-pepper-bib", name: "Dr Pepper", plate: ["Dr Pepper"], liquid: "drPepper", color: "#8c1c22", dark: "#560f14", hose: "#d2453f", bagInBox: true },
  { id: "mug", productId: "mug-bib", name: "Mug Root Beer", plate: ["Mug"], liquid: "rootBeer", color: "#8d4513", dark: "#572908", hose: "#dd8a38", bagInBox: true },
  { id: "sugar-free-cola", productId: "sugar-free-cola-base", name: "Sugar-free cola", plate: ["Sugar-free", "cola"], liquid: "dietCola", color: "#46566e", dark: "#2a3648", hose: "#94abc9", bagInBox: false },
  { id: "lemon-lime", productId: "lemon-lime-base", name: "Lemon-lime", plate: ["Lemon-lime"], liquid: "lemonLime", color: "#147a55", dark: "#0a4c35", hose: "#3fc992", bagInBox: false },
  { id: "lemonade", productId: "lemonade-base", name: "Yellow lemonade", plate: ["Yellow", "lemonade"], liquid: "lemonade", color: "#8a6a00", dark: "#5b4500", hose: "#f2cf3a", bagInBox: false },
  { id: "dew", productId: "dew-bib", name: "Mountain Dew", plate: ["Mtn Dew"], liquid: "dew", color: "#2f7d17", dark: "#1c5410", hose: "#7ac93a", bagInBox: true },
];

/** In the order they stand on the page, from the cooler out front to the wall in back. */
export const GROUPS: { id: Group; label: string; title: string; note?: string }[] = [
  { id: "cans", label: "Cans & bottles", title: "Cans and bottles" },
  { id: "more", label: "Gatorade & more", title: "Gatorade and more", note: "Ask us how these are packed." },
  { id: "local", label: "Local & ice", title: "Bottled or packaged on Guam", note: "Ask us which sizes these come in." },
  { id: "fountain", label: "Fountain & CO2", title: "For the fountain", note: "The four syrups come in 5-gallon bag-in-box. The plain white boxes are only drawings: ask us how the bases are packed." },
];

/** The pack said first and large, the count after it: "20 oz bottles" then "24 per box". */
export function packOf(item: Product): { size: string; count?: string } {
  if (!item.pack) return { size: item.detail };
  const [size, count] = item.detail.split(/, (.+)/);
  return { size: size!, count };
}

/** What an Ask button says it is about, so two buttons on one row never sound the same. */
export const spoken = (item: Product) => (!item.pack ? item.name : item.pack.form === "syrup" ? `${item.name} ${item.detail}` : `${item.name} ${item.pack.size} oz ${item.pack.form}s`);

/** For someone who needs the machine as well as what runs through it. */
export const EQUIPMENT = {
  title: "Ask about a fountain",
  about: [["About", "Fountain equipment"]] as [string, string][],
  question: "We're putting in a soda fountain. Can you help with the machine, and what would we need from you?",
};
