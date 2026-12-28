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
  /** We can't say it's current: last ordered in 2025 or before. */
  older?: boolean;
  /** Rows that stand together under one name, and what this one is called there. */
  row?: { name: string; line: string };
  /** Listed under "Water and ice". */
  apart?: boolean;
  /** Found by searching, but not in the list. */
  searchOnly?: boolean;
  /** Said under its name on the list, in place of its size. */
  asks?: string;
  /** The Guam Product Seal listing that names it. */
  seal?: string;
  /** The year of the last federal order we found, for what isn't in this year's or last year's. */
  last?: number;
  /** The month of the last one, for an older row that is still on the list. */
  ordered?: string;
  /** Say that month on the row, where it changes what a buyer would do. The rest are covered by the line over the list. */
  dated?: boolean;
  question: string;
  /** The name in the middle of a sentence, for "We'd like 10 cases of ___". */
  says: string;
  /** Said as "them", not "it". */
  many?: boolean;
}

type Extra = Partial<Pick<Product, "older" | "sugarFree" | "ordered" | "dated">> & { ask?: string };

function cooler(id: string, name: string, form: "can" | "bottle", label: LabelName, extra: Extra & { detail?: string; one?: string } = {}): Product {
  const { detail, one = "a box of 24", ...rest } = extra;
  const pack: Pack = { form, size: form === "can" ? 12 : 20, unit: "oz", one };
  const says = `${name} ${pack.size} oz ${form}s`;
  // The drink is already named, so "a box of two 12-packs of" loses its last word and a bare "24" says 24 what.
  const those = one === "24" ? `24 ${form}s` : one.replace(/ of$/, "");
  const question = rest.older ? `Do you have ${says} now? If so, what would ${those} cost us?` : `What would ${one} ${says} cost us, and do you have them now?`;
  return { id, name, detail: detail ?? `${pack.size} oz ${form}s, 24 per box`, pack, group: "cans", art: form, label, says, many: true, question, ...rest };
}
/** The orders say "24/12 oz" for these and name no box or case. */
const LOOSE = { detail: "12 oz cans, 24 count", one: "24" };

function syrup(id: string, name: string, liquid: LiquidName): Product {
  const pack: Pack = { form: "syrup", size: 5, unit: "gal", one: "" };
  return { id, name, detail: "5-gallon bag-in-box", pack, group: "fountain", art: "box", liquid, says: name, question: `What would a 5-gallon bag-in-box of ${name} cost us, and do you have it now?` };
}

/** Everything whose pack no order names, so the question has to ask. */
function loose(item: Omit<Product, "question" | "says"> & { says?: string; ask?: string }): Product {
  const { ask = "how is it packed", says = item.name, ...rest } = item;
  return { ...rest, says, question: `Do you have ${says} now? If so, ${ask && `${ask}, and `}what would it cost us?` };
}

/* No order says how these come. The Ask button is right beside each one, so the row only says what isn't known. */
const PACKED = "Pack size on request";
const WHICH_SIZES = "Sizes on request";
const BRANDS_TOO = "Brands and sizes on request";

const base = (id: string, name: string, liquid: LiquidName, extra: Extra & { label?: LabelName; searchOnly?: boolean } = {}): Product =>
  loose({ id, name, detail: PACKED, group: "fountain", art: "base", liquid, says: `the ${name[0]!.toLowerCase()}${name.slice(1)}`, ...extra });

const SIZES = "which sizes does it come in";

/** One flavor of Gatorade, found by searching for it. */
const flavor = (name: string, liquid: LiquidName, extra: Extra = {}): Product =>
  loose({ id: `gatorade-${name.toLowerCase().replaceAll(" ", "-")}`, name: `Gatorade ${name}`, detail: WHICH_SIZES, group: "more", art: "glass", liquid, vessel: "sport", searchOnly: true, ask: SIZES, ...extra });

/** Something last ordered before 2025, by the name on the order. Only the last year is given: earlier records are patchy. */
function past(id: string, name: string, detail: string, last: number | undefined, liquid: LiquidName, group: Group, extra: Extra & Partial<Pick<Product, "art" | "says" | "label">> = {}): Product {
  const [, gallons] = detail.match(/^(\d)-gallon/) ?? [];
  const [, ounces, form] = detail.match(/^(\d+) oz (can|bottle)s/) ?? [];
  const pack: Pack | undefined = gallons ? { form: "syrup", size: Number(gallons), unit: "gal", one: "" } : ounces ? { form: form as "can" | "bottle", size: Number(ounces), unit: "oz", one: "" } : undefined;
  const says = gallons ? `${name} in ${detail}` : ounces ? `${name} ${ounces} oz ${form}s` : name;
  const item = loose({ id, name, detail, pack, group, art: gallons ? "box" : "glass", liquid, says, older: true, last, searchOnly: true, ask: pack ? "" : detail === WHICH_SIZES ? SIZES : undefined, ...extra });
  return ounces ? { ...item, many: true, question: item.question.replace("it cost", "they cost") } : item;
}

/** Each row names the month of the directory it is in. */
const SEAL = "Guam Product Seal, March 2026";
/** What the seal names without a brand. */
const sealed = (id: string, name: string, detail: string, liquid: LiquidName, extra: Partial<Product> = {}): Product => ({
  id, name, detail, seal: SEAL, group: "local", art: "glass", liquid, says: name.toLowerCase(),
  question: `Which ${name.toLowerCase()} do you have now, in which sizes, and what would it cost us?`, ...extra,
});

/** Everything ordered from the company in 2025 or 2026, plus what its Guam Product Seal names. The ones marked searchOnly come up only when someone asks for them. */
export const PRODUCTS: Product[] = [
  cooler("pepsi-20oz", "Pepsi", "bottle", "pepsi"),
  cooler("pepsi-cans", "Pepsi", "can", "pepsi"),
  cooler("dr-pepper-20oz", "Dr Pepper", "bottle", "drPepper"),
  cooler("dr-pepper-cans", "Dr Pepper", "can", "drPepper", { older: true, ordered: "May 2025" }),
  cooler("aw-root-beer-20oz", "A&W Root Beer", "bottle", "aw"),
  cooler("aw-root-beer-cans", "A&W Root Beer", "can", "aw", LOOSE),
  cooler("dew-cans", "Mountain Dew", "can", "dew", { older: true, ordered: "September 2025" }),
  cooler("diet-dr-pepper-cans", "Diet Dr Pepper", "can", "dietDrPepper", { older: true, ordered: "March 2026", dated: true, sugarFree: true, detail: "12 oz cans, two 12-packs", one: "a box of two 12-packs of" }),
  cooler("7up-cans", "7UP", "can", "sevenUp", { older: true, ordered: "July 2025", detail: "12 oz cans, 24 per case", one: "a case of 24" }),
  // Another order says "7 UP, lemon-lime" and never how it comes.
  loose({ id: "7up-loose", name: "7UP", detail: WHICH_SIZES, row: { name: "7UP", line: "Ask about other sizes" }, group: "cans", art: "glass", liquid: "lemonLime", older: true, ordered: "August 2025", ask: "how does it come" }),
  cooler("orange-crush-cans", "Orange Crush", "can", "orangeCrush", { older: true, ordered: "October 2025", ...LOOSE }),
  cooler("strawberry-crush-cans", "Strawberry Crush", "can", "strawberryCrush", { older: true, ordered: "August 2025", ...LOOSE }),
  cooler("hawaiian-punch-cans", "Hawaiian Punch Original Red", "can", "hawaiianPunch"),
  cooler("brisk-lemon-cans", "Lipton Brisk Lemon", "can", "briskLemon"),
  {
    id: "gatorade",
    name: "Gatorade",
    detail: "Cool Blue, Fruit Punch, Lemon-Lime, Orange, Frost Glacier Freeze and Frost Glacier Cherry, plus Zero",
    group: "more",
    art: "glass",
    liquid: "coolBlue",
    vessel: "sport",
    says: "Gatorade",
    question: "Which flavors of Gatorade do you have now, in which sizes, and what would they cost us?",
  },
  {
    id: "gatorade-2025",
    name: "Gatorade",
    detail: "Strawberry Watermelon and Fierce Blue Cherry",
    group: "more",
    art: "glass",
    liquid: "punch",
    vessel: "sport",
    older: true,
    ordered: "2025",
    dated: true,
    many: true,
    says: "Gatorade Strawberry Watermelon and Fierce Blue Cherry",
    question: "Do you have Gatorade Strawberry Watermelon or Fierce Blue Cherry now? If so, in which sizes, and what would they cost us?",
  },
  flavor("Cool Blue", "coolBlue"),
  flavor("Fruit Punch", "punch"),
  flavor("Lemon-Lime", "dew"),
  flavor("Orange", "orange"),
  flavor("Frost Glacier Freeze", "water"),
  flavor("Frost Glacier Cherry", "water"),
  flavor("Fierce Blue Cherry", "coolBlue", { older: true, ordered: "2025" }),
  flavor("Strawberry Watermelon", "punch", { older: true, ordered: "2025" }),
  flavor("Zero", "coolBlue", { sugarFree: true }),
  loose({ id: "baja-blast", name: "Mountain Dew Baja Blast", detail: PACKED, group: "more", art: "glass", liquid: "baja", vessel: "flared" }),
  loose({ id: "brisk-raspberry", name: "Lipton Brisk Raspberry Tea", detail: PACKED, group: "more", art: "glass", liquid: "raspberryTea", vessel: "jar" }),
  loose({ id: "tropicana-punch", name: "Tropicana Fruit Punch", detail: PACKED, group: "more", art: "glass", liquid: "fruitPunch", vessel: "footed" }),
  {
    ...past("lemon-lime-soda", "Lemon-lime soda", BRANDS_TOO, undefined, "lemonLime", "more"),
    question: "Which lemon-lime soda do you have now, how is it packed, and what would it cost us?",
  },
  {
    ...past("root-beer-soda", "Root beer soda", BRANDS_TOO, undefined, "rootBeer", "more", { older: false }),
    question: "Which root beer soda do you have now, how is it packed, and what would it cost us?",
  },
  loose({ id: "chamorro-punch", name: "Chamorro Punch", detail: WHICH_SIZES, seal: SEAL, group: "local", art: "glass", liquid: "punch", vessel: "low", ask: SIZES }),
  loose({ id: "chamorro-cha", name: "Chamorro Cha Lemon Tea", detail: "Launched in 2015", group: "local", art: "glass", liquid: "tea", vessel: "tea", older: true, ask: SIZES }),
  sealed("sealed-water", "Locally bottled water", "Guam Product Seal, January and March 2026", "water", { vessel: "water", apart: true, seal: undefined, row: { name: "Water", line: "Locally bottled" } }),
  loose({ id: "drinking-water", name: "Drinking water", detail: BRANDS_TOO, group: "local", art: "glass", liquid: "water", vessel: "jug", apart: true, row: { name: "Water", line: "Ask about another brand" }, says: "drinking water", ask: "which brand is it, which sizes does it come in" }),
  loose({ id: "hanom-water", name: "Hanom water", detail: WHICH_SIZES, group: "local", art: "glass", liquid: "water", vessel: "tumbler", apart: true, row: { name: "Water", line: "Hanom" }, older: true, ordered: "June 2025", dated: true, ask: SIZES }),
  loose({ id: "ice", name: "Packaged ice", detail: "Guam Product Seal, January 2026. Bag sizes on request.", group: "local", art: "ice", apart: true, says: "packaged ice", ask: "which bag sizes does it come in" }),
  sealed("sealed-tea", "Locally bottled or packaged tea", BRANDS_TOO, "tea", { vessel: "tea", searchOnly: true }),
  sealed("sealed-soda", "Locally bottled or packaged soft drinks", BRANDS_TOO, "cola", {
    searchOnly: true, question: "Which locally bottled or packaged soft drinks do you have now, in which sizes, and what would they cost us?",
  }),
  syrup("pepsi-bib", "Pepsi-Cola syrup", "cola"),
  syrup("dr-pepper-bib", "Dr Pepper syrup", "drPepper"),
  syrup("mug-bib", "Mug Root Beer syrup", "rootBeer"),
  syrup("dew-bib", "Mountain Dew syrup", "dew"),
  base("sugar-free-cola-base", "Sugar-free cola base", "dietCola", { sugarFree: true }),
  base("lemon-lime-base", "Lemon-lime base", "lemonLime"),
  base("lemonade-base", "Yellow lemonade base", "lemonade"),
  base("orange-lemon-lime-base", "Sugar-free orange lemon-lime base", "orange", { sugarFree: true, label: "orangeBase", older: true, ordered: "September 2025" }),

  loose({ id: "co2", name: "CO2 for fountain systems", detail: WHICH_SIZES, asks: "Ask how it’s supplied", group: "fountain", art: "tank", says: "CO2 for fountain systems", ask: "how do you supply it" }),

  past("diet-pepsi-3gal", "Diet Pepsi", "3-gallon bag-in-box", 2024, "dietCola", "fountain", { sugarFree: true, label: "dietPepsi" }),
  past("diet-pepsi-5gal", "Diet Pepsi", "5-gallon bag-in-box", 2016, "dietCola", "fountain", { sugarFree: true, label: "dietPepsi" }),
  past("pepsi-free", "Pepsi Free", "12 oz cans, 24 count", 2023, "cola", "cans"),
  past("pepsi-free-diet", "Pepsi Free, Diet", "12 oz cans, 24 count", 2016, "dietCola", "cans", { sugarFree: true }),
  past("caffeine-free-cola", "Caffeine-free sugar-free cola", PACKED, 2022, "dietCola", "more", { sugarFree: true }),
  past("wild-cherry", "Wild Cherry Pepsi", "3-gallon bag-in-box", 2021, "cola", "fountain", { label: "wildCherry" }),
  past("code-red", "Mountain Dew Code Red", "3-gallon bag-in-box", 2021, "punch", "fountain", { label: "codeRed" }),
  past("gatorade-bib", "Gatorade Fruit Punch for the fountain", "3-gallon bag-in-box", 2021, "punch", "fountain", { label: "fruitPunch" }),
  past("g2", "Gatorade G2 Fruit Punch", WHICH_SIZES, 2022, "punch", "more"),
  past("rain-berry", "Gatorade Frost Rain Berry", WHICH_SIZES, 2024, "water", "more"),
  past("7up-20oz", "7UP", "20 oz bottles, 24 per box", 2020, "lemonLime", "cans"),
  past("raspberry-lipton-3gal", "Raspberry Lipton Tea", "3-gallon bag-in-box", 2020, "raspberryTea", "fountain", { label: "raspberryTea" }),
  past("raspberry-lipton-5gal", "Raspberry Lipton Tea", "5-gallon bag-in-box", 2020, "raspberryTea", "fountain", { label: "raspberryTea" }),
  past("brisk-tea-bib", "Lipton Brisk Tea", "3-gallon bag-in-box", 2021, "tea", "fountain", { label: "briskLemon" }),
  past("sf-lemon-lime-base", "Sugar-free lemon-lime base", PACKED, 2023, "lemonLime", "fountain", { sugarFree: true, says: "the sugar-free lemon-lime base" }),
  past("chamorro-punch-base", "Chamorro Punch base", PACKED, 2019, "punch", "fountain", { says: "the Chamorro Punch base" }),
  past("lemon-base", "Lemon base", PACKED, 2021, "lemonade", "fountain", { says: "the lemon base" }),
  past("co2-20lb", "CO2, 20 lb", "Details on request", 2022, "water", "fountain", { ask: "how do you supply it", art: "tank" }),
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
  { id: "more", label: "Gatorade & more", title: "Gatorade and more", note: "Pack sizes on request." },
  { id: "local", label: "Local & ice", title: "Local drinks", note: "Chamorro Punch is on our March 2026 Guam Product Seal listing. Sizes on request." },
  { id: "fountain", label: "Fountain & CO2", title: "For the fountain", note: "Ask how each base is packed." },
];

/** The pack said first and large, the count after it: "20 oz bottles" then "24 per box". */
export function packOf(item: Product): { size: string; count?: string } {
  if (!item.pack) return { size: item.detail };
  const [size, count] = item.detail.split(/, (.+)/);
  return { size: size!, count };
}

/** What an Ask button says it is about, so two buttons on one row never sound the same. */
export const spoken = (item: Product) => (item.id === "7up-loose" ? "7UP in other sizes" : item.pack?.form === "syrup" || item.id === "gatorade-2025" ? `${item.name} ${item.detail}` : item.pack ? item.says : item.name);

/** A row's own words without "Sizes on request", for a list that says so once, over all of them. */
export const saidOnce = (words: string) => words.replace(/(?:^|(?<=\.) )[^.]*on request\.?$/, "").replace(/\.$/, "");

/** "Ask if it's in", for what we can't say is current. */
export const askIfIn = (item: Product) => (item.older ? "Ask if it’s in" : undefined);

/**
 * Under a row where the date changes what a buyer would do: one order of it, or years since the last. The line over
 * the list already says to ask what's in stock, so the everyday rows leave it at that.
 */
export const whenOrdered = (item: Product): string[] => {
  const when = item.last ?? (item.dated ? item.ordered : undefined);
  const ask = askIfIn(item);
  if (!ask || (item.ordered && !when)) return [];
  return when ? [`Ordered in ${when}`.replace(/ (?=20\d\d$)/, "\u00a0"), ask] : [ask];
};

/** For someone who needs the machine as well as what runs through it. */
export const EQUIPMENT = {
  title: "Ask about a fountain",
  about: [["About", "Fountain equipment"]] as [string, string][],
  question: "We're putting in a soda fountain. Can you help with the machine, and what would we need from you?",
};
