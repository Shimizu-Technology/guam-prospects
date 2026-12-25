// Fact ids in the comments point to the private facts file.

export const BASE = "/ecolab-guam";

export const BRANCH = {
  legalName: "Ecolab (Guam) LLC", // f1
  name: "Ecolab Guam", // f2
  street: "193 Rojas Street", // f2
  area: "Harmon Industrial Park", // f2
  mail: "P.O. Box 9183, Tamuning, Guam 96931", // f2
  phone: "(671) 648-5221", // f3
  phoneHref: "tel:+16716485221", // f3
  usLine: "1-800-352-5326", // f3
  usLineHref: "tel:+18003525326", // f3
} as const;

export type TestId = "chlorine" | "quat";

export interface Reading {
  /** What the band is marked with, in ppm. */
  mark: string;
  /** A plain word beside the mark, where the number is a limit or a target. */
  word?: string;
  color: string;
  /** Text on the band is dark or light. */
  ink: "dark" | "light";
  verdict: string;
  /** What to do next. */
  next: string;
  out?: true;
}

export interface StripTest {
  id: TestId;
  place: string;
  strip: string;
  product: string;
  /** The product’s name as the kitchen says it, for the answer itself. */
  short: string;
  /** Where that product is used, read straight after its name. */
  where: string;
  reg: string;
  note?: string;
  readings: Reading[];
}

/** The reading each test opens on: the label target, or the start of the full range. */
export const START = 3;

/** "50" becomes "50 ppm", "Over 200" becomes "Over 200 ppm". */
export const amount = (r: Reading) => `${r.mark}\u00a0ppm`;

const STOP_MACHINE = "Stop. Adjust the sanitizer dispenser, then test the rinse again."; // f15
const STOP_SINK = "Stop. Mix a fresh sink, then test it again."; // f16
const SOAK = "Keep dishes in it for at least 1 minute, then drain and air dry. No rinse."; // f16

export const TESTS: Record<TestId, StripTest> = {
  // f15
  chlorine: {
    id: "chlorine",
    place: "Dish machine",
    strip: "Chlorine strip",
    product: "Ultra San™",
    short: "Ultra San™",
    where: "in a low-temp dish machine",
    reg: "EPA Reg. No. 1677-52",
    note: "High-temp machines sanitize with heat, so this check isn’t for them.",
    readings: [
      { mark: "0", color: "#F1EDE6", ink: "dark", verdict: "Below the label’s limit.", next: STOP_MACHINE, out: true },
      { mark: "25", color: "#DAD3E0", ink: "dark", verdict: "Below the label’s limit.", next: STOP_MACHINE, out: true },
      { mark: "50", word: "lowest", color: "#B5A8C8", ink: "dark", verdict: "The lowest the label allows.", next: "The target is 100. Any lower is out of range." },
      { mark: "100", word: "target", color: "#685990", ink: "light", verdict: "That’s the label target.", next: "Let dishes air dry, or rinse them with drinking water." },
      { mark: "200", word: "highest", color: "#46397A", ink: "light", verdict: "The highest the label allows.", next: "The target is 100. Any higher is out of range." },
      { mark: "Over 200", color: "#211B44", ink: "light", verdict: "Above the label’s limit.", next: STOP_MACHINE, out: true },
    ],
  },
  // f11 f16
  quat: {
    id: "quat",
    place: "Third sink",
    strip: "Quat strip",
    product: "Oasis™ 146 Multi-Quat Sanitizer",
    short: "Oasis™ 146",
    where: "in the third sink",
    reg: "EPA Reg. No. 1677-198",
    readings: [
      { mark: "0", color: "#F3B63F", ink: "dark", verdict: "Below the label’s range.", next: STOP_SINK, out: true },
      { mark: "100", color: "#D6B747", ink: "dark", verdict: "Below the label’s range.", next: STOP_SINK, out: true },
      { mark: "150", word: "caution", color: "#A9B25A", ink: "dark", verdict: "Covers E. coli and S. aureus only.", next: "Raise it to 200 for Listeria, Salmonella and the rest on the label." },
      { mark: "200", word: "lowest", color: "#7CA875", ink: "dark", verdict: "In range.", next: SOAK },
      { mark: "400", word: "highest", color: "#2B7063", ink: "light", verdict: "The highest the label allows.", next: SOAK },
      { mark: "Over 400", color: "#14434C", ink: "light", verdict: "Above the label’s range.", next: STOP_SINK, out: true },
    ],
  },
};

export const OTHER_PRODUCT = "Using another product? Follow its label.";

/** Said once, under the chart. */
export const COLORS_NOTE =
  "The colors here are decoration, not a match for your strip. Your test kit’s chart, the product label and your health inspector decide.";

export const WHAT_WE_DO = "Dish machines, sanitizers, laundry and pest programs. Harmon, Guam."; // f2 f8 f12 f13

export const AVAILABILITY =
  "These are Ecolab products and programs. The Harmon office will tell you what’s available on Guam.";

export type PadId = "dish-machine" | "sinks" | "bar" | "laundry" | "hands" | "pests";

export interface Pad {
  id: PadId;
  name: string;
  /** How the name reads after “Ask about”. */
  inAsk: string;
  color: string;
  sentence: string;
  names: string[];
  /** The link to this group on the products page. Only groups with packs promise pack sizes. */
  more: string;
}

const PACKS = "Pack sizes and order codes";

export const PADS: Pad[] = [
  {
    id: "dish-machine",
    name: "Dish machine",
    inAsk: "dish machines",
    color: "#685990",
    sentence: "Dishmachines to lease, the detergents and sanitizers that go in them, and training for the staff who run them.", // f8 f9
    names: ["Ultra San™", "SMARTPOWER™", "Solid Power™ XL"],
    more: PACKS,
  },
  {
    id: "sinks",
    name: "Sinks and surfaces",
    inAsk: "sinks and surfaces",
    color: "#7CA875",
    sentence: "Sanitizer for the third sink, and cleaners for counters, grease, lime and stainless steel.", // f11 f14
    names: ["Oasis™ 146 Multi-Quat Sanitizer", "Sink & Surface Cleaner Sanitizer", "Lime-A-Way", "Orange Force"],
    more: PACKS,
  },
  {
    id: "bar",
    name: "Bar",
    inAsk: "the bar",
    color: "#E2A33B",
    sentence: "Detergent for bar glasses, water filtration, and mats for behind the bar.", // f14
    names: ["Liquid Bar Glass Detergent", "Interlocking Bar Mat", "Interlocking Bar Mat Strips"],
    more: PACKS,
  },
  {
    id: "laundry",
    name: "Laundry",
    inAsk: "laundry",
    color: "#5C93B8",
    sentence: "Detergents, stain removers and dispensing equipment for hotels that wash their own linens.", // f12
    names: ["Aquanomic™ 2.0 Low-Temp Laundry", "Aquanomic™ BioCare Solid Laundry", "StainBlaster™"],
    more: "See the laundry products",
  },
  {
    id: "hands",
    name: "Hands",
    inAsk: "hand sanitizer",
    color: "#D9827B",
    sentence: "Hand sanitizer, and touch-free dispensers to put it in.", // f6 f8
    names: ["Gentle Hand Sanitizer", "Touch-Free Hand Sanitizer Dispensers"],
    more: "See the hand products",
  },
  {
    id: "pests",
    name: "Pests",
    inAsk: "pests",
    color: "#8A7156",
    sentence: "Commercial programs for cockroaches, rodents, flies, bed bugs, ants and termites. Ask whether they run on Guam.", // f13
    names: ["FoodProtect", "HotelProtect", "Ecolab Pest Intelligence"],
    more: "See the pest programs",
  },
];

export interface Product {
  id: string;
  pad: PadId;
  name: string;
  what?: string;
  reg?: string;
  packs?: { size: string; code?: string }[];
  note?: string;
  /** Other words a kitchen would type to find it. */
  also: string;
}

const CHLORINE = "bleach chlorine sanitiser dishwasher dishmachine dish machine low temp warewashing";
const QUAT = "quat quats sanitiser 3rd sink 3 compartment three compartment sink";

export const PRODUCTS: Product[] = [
  {
    id: "ultra-san",
    pad: "dish-machine",
    name: "Ultra San™",
    what: "Chlorine sanitizer and destainer for the final rinse in low-temp machines.", // f15
    reg: "EPA Reg. No. 1677-52",
    packs: [{ size: "5 gal", code: "6113961" }],
    also: `${CHLORINE} ultrasan`,
  },
  {
    id: "smartpower",
    pad: "dish-machine",
    name: "SMARTPOWER™",
    what: "Solid and liquid dishwashing program: detergents, presoaks, rinse additives and solid sanitizers.", // f9
    also: "dishwasher dishmachine soap rinse aid sanitiser smart power",
  },
  {
    id: "solid-power-xl",
    pad: "dish-machine",
    name: "Solid Power™ XL and Solid Brilliance",
    what: "Solid detergent and rinse additive for dish machines.",
    also: "dishwasher dishmachine soap rinse aid",
  },
  {
    id: "dishmachines",
    pad: "dish-machine",
    name: "Dishmachines",
    what: "Low-temp and high-temp, in single-rack, double-rack, conveyor and undercounter types. Models include ELT, EHT, ES-2000/HT, ES-4000, SMARTPOWER TSC, Omega 5, U-HT/U-LT and EC-LW.", // f9
    also: "dishwasher dish machine warewasher glasswasher lease rent low temp high temp",
  },
  {
    id: "oasis-146",
    pad: "sinks",
    name: "Oasis™ 146 Multi-Quat Sanitizer",
    what: "No-rinse quat sanitizer for the third sink, spray-and-wipe and mop buckets.", // f11
    reg: "EPA Reg. No. 1677-198",
    packs: [
      { size: "4 × 1 gal", code: "6117781" },
      { size: "6 × 64 oz", code: "6102194" },
      { size: "1 × 2.5 gal", code: "6100536" },
      { size: "15 gal", code: "6117718" },
    ],
    note: "Confirm the pack with Harmon before you order.",
    also: QUAT,
  },
  {
    id: "sink-surface",
    pad: "sinks",
    name: "Sink & Surface Cleaner Sanitizer",
    what: "Cleans and sanitizes food-contact surfaces.", // f14
    reg: "EPA Reg. No. 1677-260",
    packs: [
      { size: "2 × 2 L", code: "6102048" },
      { size: "4 × 1 gal", code: "6102047" },
      { size: "1 × 2.5 gal", code: "6102046" },
    ],
    also: "sanitiser 3rd sink 3 compartment counter",
  },
  {
    id: "hand-dishwashing",
    pad: "sinks",
    name: "Hand dishwashing",
    what: "Detergents, presoaks and delimers: Pantastic, Lime-A-Way, Solid Lime-A-Way, Dip-It XP, Solid Silver Power and Scout.", // f14
    also: "dish soap pots pans descaler limeaway lime scale 3 compartment sink",
  },
  {
    id: "orange-force",
    pad: "sinks",
    name: "Orange Force (Oasis™ 137)",
    what: "Cuts greasy soil and smoke on many surfaces, with no streaks.", // f17
    packs: [
      { size: "6 × 32 oz", code: "6100463" },
      { size: "1 × 2.5 gal", code: "6114559" },
    ],
    also: "degreaser grease hood multi-surface cleaner",
  },
  {
    id: "stainless",
    pad: "sinks",
    name: "Stainless Steel Cleaner and Polish",
    what: "Takes off light soil, brings back the sheen and leaves a barrier against new soil.", // f17
    packs: [{ size: "12 × 17 oz", code: "6100467" }],
    also: "metal shine spray",
  },
  {
    id: "dry-wipe",
    pad: "sinks",
    name: "Disposable Dry Wipe Cleaning System",
    what: "Rolls of dry wipes and reusable canisters, to use with your own cleaner, sanitizer or disinfectant.", // f17
    // The published code for the canisters is also another product's code, so it's left off.
    packs: [{ size: "12 rolls of 56 wipes", code: "6102274" }, { size: "6 empty canisters" }],
    also: "wipes bucket towel",
  },
  {
    id: "blue-towel",
    pad: "sinks",
    name: "Wet Wipe Blue Towel",
    what: "Holds up to repeated wet use, rinses out easily and works well with sanitizer.", // f17
    packs: [{ size: "150 per pack", code: "6111-01-00" }],
    also: "61110100 rag cloth wipes",
  },
  {
    id: "bar-glass",
    pad: "bar",
    name: "Liquid Bar Glass Detergent",
    what: "Low foam, for spotless glasses.", // f17
    packs: [{ size: "2 × 64 oz", code: "6102322" }],
    also: "soap glassware",
  },
  {
    id: "bar-mat",
    pad: "bar",
    name: "Interlocking Bar Mat",
    what: "For larger areas like beverage and wait stations. Safe in the dish machine.", // f17
    packs: [{ size: "12 × 12 in.", code: "92972082" }],
    also: "matting",
  },
  {
    id: "bar-mat-strips",
    pad: "bar",
    name: "Interlocking Bar Mat Strips",
    what: "For speed rails, under beer taps and in bar-top troughs.", // f17
    packs: [{ size: "3.5 × 12 in.", code: "92972074" }],
    also: "matting",
  },
  {
    id: "filtration",
    pad: "bar",
    name: "Water filtration",
    what: "For better-tasting mixed drinks, soda and ice.", // f17
    also: "water filter ice machine",
  },
  {
    id: "aquanomic-low-temp",
    pad: "laundry",
    name: "Aquanomic™ 2.0 Low-Temp Laundry",
    what: "Commercial laundry program, solid or liquid.", // f12
    also: "linen linens sheets towels soap detergent opl",
  },
  {
    id: "aquanomic-biocare",
    pad: "laundry",
    name: "Aquanomic™ BioCare Solid Laundry",
    also: "linen linens sheets towels soap detergent opl",
  },
  {
    id: "stainblaster",
    pad: "laundry",
    name: "StainBlaster™",
    what: "Stain removers, including one for sunscreen.", // f12
    also: "linen linens sheets towels spot remover",
  },
  {
    id: "gentle-sanitizer",
    pad: "hands",
    name: "Gentle Hand Sanitizer", // f6
    also: "sanitiser gel",
  },
  {
    id: "touch-free",
    pad: "hands",
    name: "Touch-Free Hand Sanitizer Dispensers", // f6
    also: "sanitiser automatic hands-free",
  },
  {
    id: "pest-elimination",
    pad: "pests",
    name: "Pest Elimination",
    what: "FoodProtect, HotelProtect and Ecolab Pest Intelligence, for cockroaches, rodents, large and small flies, bed bugs, ants and termites. Ask whether they run on Guam.", // f13
    also: "roach rat mouse mice insects exterminator pest control bugs",
  },
];

/** Not a product on the list, so the search answers it directly. */
export const TEST_STRIPS_WORDS = "test strips test papers test kit chlorine strips quat strips sanitizer strips ppm litmus";
