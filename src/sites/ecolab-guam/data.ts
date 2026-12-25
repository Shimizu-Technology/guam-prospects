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
  /** "Under" or "Over", when the band is everything past that number. */
  past?: "Under" | "Over";
  /** A plain word beside the mark, where the number is a limit or a target. */
  word?: string;
  color: string;
  /** Text on the band is dark or light. */
  ink: "dark" | "light";
  /** The one thing to do, starting with a verb. */
  act: string;
  why: string;
  /** Outside the range the page works to, so the call button leads. */
  out?: true;
}

export interface StripTest {
  id: TestId;
  place: string;
  strip: string;
  product: string;
  /** The product’s name as the kitchen says it, for the answer itself. */
  short: string;
  /** Where that product is used and its limits, read straight after its name. */
  where: string;
  reg: string;
  note?: string;
  /** Which number to tap when the kit's reading falls between two of these. */
  between: string;
  readings: Reading[];
}

/** "50 ppm", "Over 200 ppm". */
export const amount = (r: Reading) => `${r.past ? `${r.past}\u00a0` : ""}${r.mark}\u00a0ppm`;

const ASK_FIRST = "Ask your manager or call before using those dishes.";
const DRY = "Let dishes air dry, or rinse them with drinking water."; // f15
export const FRESH = "Mix a fresh sink as soon as the water is dirty or diluted."; // f16
export const NOT_ENOUGH =
  "The label allows 150 for some uses, but it isn’t enough for Listeria, Salmonella or E. coli O157:H7."; // f16

export const TESTS: Record<TestId, StripTest> = {
  // f15
  chlorine: {
    id: "chlorine",
    place: "Dish machine",
    strip: "Chlorine strip",
    product: "Ultra San™",
    short: "Ultra San™",
    where: "in a low-temp dish machine with an automatic dispensing system. Don’t use it on silver or silver plate.",
    reg: "Reg. No. 1677-52",
    note: "High-temp machines sanitize with heat, so this check isn’t for them.",
    // 50 to 200 is allowed, and both ends say to adjust toward 100, so the farther number is always right.
    between: "Between two numbers? Tap the one farther from 100.",
    readings: [
      { mark: "0", color: "#F1EDE6", ink: "dark", act: "Stop and adjust the dispenser.", why: `The label’s lowest is 50. Test the rinse again. ${ASK_FIRST}`, out: true },
      { mark: "50", past: "Under", color: "#DAD3E0", ink: "dark", act: "Stop and adjust the dispenser.", why: `The label’s lowest is 50. Test the rinse again. ${ASK_FIRST}`, out: true },
      { mark: "50", word: "lowest", color: "#B5A8C8", ink: "dark", act: "Adjust the dispenser toward 100. Then test again.", why: `50 is the lowest the label allows. ${DRY}` },
      { mark: "100", word: "target", color: "#685990", ink: "light", act: "Let dishes air dry, or rinse them with drinking water.", why: "100 is the label’s target." },
      { mark: "200", word: "highest", color: "#46397A", ink: "light", act: "Adjust the dispenser toward 100. Then test again.", why: `200 is the highest the label allows. ${DRY}` },
      { mark: "200", past: "Over", color: "#211B44", ink: "light", act: "Stop and adjust the dispenser.", why: `The label’s highest is 200. Test the rinse again. ${ASK_FIRST}`, out: true },
    ],
  },
  // f11 f16
  quat: {
    id: "quat",
    place: "Third sink",
    strip: "Quat strip",
    product: "Oasis™ 146 Multi-Quat Sanitizer",
    short: "Oasis™ 146",
    where: "in the third sink, after dishes are washed and rinsed.",
    reg: "Reg. No. 1677-198",
    // Under 200 needs a fresh sink, and 200 to 400 is all handled the same way.
    between: "Between two numbers? Tap the lower one.",
    readings: [
      { mark: "0", color: "#F3B63F", ink: "dark", act: "Stop and mix a fresh sink at 200.", why: `This is below the label’s range. Test the new sink. ${ASK_FIRST}`, out: true },
      { mark: "150", past: "Under", color: "#D6B747", ink: "dark", act: "Stop and mix a fresh sink at 200.", why: `This is below the label’s range. Test the new sink. ${ASK_FIRST}`, out: true },
      { mark: "150", word: "not enough", color: "#A9B25A", ink: "dark", act: "Mix a fresh sink at 200 and test again.", why: `${NOT_ENOUGH} ${ASK_FIRST}`, out: true },
      { mark: "200", word: "in range", color: "#7CA875", ink: "dark", act: "Keep dishes in it for at least 1 minute.", why: `Then drain and air dry. No rinse. ${FRESH}` },
      { mark: "400", word: "highest", color: "#2B7063", ink: "light", act: "Keep dishes in it for at least 1 minute.", why: `Then drain and air dry. No rinse. ${FRESH} 400 is the highest the label allows.` },
      { mark: "400", past: "Over", color: "#14434C", ink: "light", act: "Stop and mix a fresh sink at 200.", why: `The label’s highest is 400. Test the new sink. ${ASK_FIRST}`, out: true },
    ],
  },
};

export const OTHER_PRODUCT = "Using another product? Follow its label.";

/** Said above the chart, where nobody can miss it. */
export const COLORS_NOTE = "Colors are decoration only.";

export const WHAT_WE_DO = "Ecolab’s Guam office, in Harmon. Ask about dish machines, sanitizers and laundry."; // f2 f8 f12

export const AVAILABILITY =
  "The Harmon office will tell you what’s available on Guam.";

export type PadId = "dish-machine" | "sinks" | "bar" | "laundry" | "hands" | "pests";

export interface Pad {
  id: PadId;
  name: string;
  /** How the name reads after “Ask about”. */
  inAsk: string;
  /** For a service, what the form calls it. */
  program?: string;
  color: string;
  sentence: string;
  names: string[];
  /** The link to this group on the products page. Only groups with packs promise pack sizes. */
  more: string;
}

const PACKS = "Pack sizes and order codes";
const HANDS = "Foam hand sanitizer, hand soap and touch-free dispensers. Ask Harmon which ones are on Guam."; // f6 f18

export const PADS: Pad[] = [
  {
    id: "dish-machine",
    name: "Dish machine",
    inAsk: "dish machines",
    color: "#685990",
    sentence: "Dish machines to lease, the detergents and sanitizers that go in them, and training for the staff who run them.", // f8 f9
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
    names: ["Liquid Bar Glass Detergent", "Interlocking Bar Mat and Strips"],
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
    inAsk: "hand soap and sanitizer",
    color: "#D9827B",
    sentence: HANDS,
    names: ["Foam hand sanitizer", "Hand soap", "Touch-free dispensers"],
    more: "See the hand products",
  },
  {
    id: "pests",
    name: "Pests",
    inAsk: "pest control",
    program: "Pest control",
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
  /** How a plain name reads after “Ask about”. */
  inAsk?: string;
  what?: string;
  reg?: string;
  /** Model names, each kept on one line. */
  models?: string[];
  packs?: { size: string; code?: string }[];
  note?: string;
  /** For a service rather than something in a box: the question that fits it. */
  program?: string;
  /** What a search was really after, so the question asks about that and not the row it landed on. */
  asks?: [typed: RegExp, noun: string][];
  /** Other words a kitchen would type to find it. */
  also: string;
}

const CHLORINE = "bleach chlorine sanitiser dishwasher dishmachine dish machine low temp warewashing";
const QUAT = "quat quats sanitiser 3rd sink 3 compartment three compartment sink floor floors mop mopping";

export const PRODUCTS: Product[] = [
  {
    id: "ultra-san",
    pad: "dish-machine",
    name: "Ultra San™",
    what: "Chlorine sanitizer and destainer for the final rinse in low-temp dish machines. For automatic dispensing systems. Don’t use it on silver or silver plate.", // f15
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
    name: "Dish machines",
    inAsk: "dish machines",
    what: "Low-temp and high-temp, in single-rack, double-rack, conveyor and undercounter types. Models include", // f9
    models: ["ELT", "EHT", "ES-2000", "ES-2000HT", "ES-4000", "SMARTPOWER TSC", "Omega 5", "U-HT", "U-LT", "EC-LW"],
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
    inAsk: "hand dishwashing",
    what: "Detergents, presoaks and delimers: Pantastic, Lime-A-Way, Solid Lime-A-Way, Dip-It XP, Solid Silver Power and Scout.", // f14
    asks: [
      [/de-?lim|descal|\blime$/i, "delimers"],
      [/pre-?soak/i, "presoaks"],
    ],
    also: "dish soap pots pans delimer descaler limeaway lime scale 3 compartment sink",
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
    id: "floor-care",
    pad: "sinks",
    name: "Floor care",
    inAsk: "floor care",
    what: "Cleaners and tools for commercial floors. Ask Harmon which ones are on Guam.", // f8 f19
    program: "What do you have on Guam for floors?",
    also: "floor cleaner cleaning mop mopping tile wax stripper finish",
  },
  {
    id: "restrooms",
    pad: "sinks",
    name: "Restrooms",
    inAsk: "restrooms",
    what: "Cleaners and supplies for commercial restrooms. Ask Harmon which ones are on Guam.", // f8 f19
    program: "What do you have on Guam for restrooms?",
    also: "bathroom cleaner cleaning toilet bowl comfort room cr washroom urinal",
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
    name: "Interlocking Bar Mat and Strips",
    what: "Mats for larger areas like beverage and wait stations, safe in the dish machine. Strips for speed rails, under beer taps and in bar-top troughs.", // f17
    packs: [
      { size: "Mat, 12 × 12 in.", code: "92972082" },
      { size: "Strip, 3.5 × 12 in.", code: "92972074" },
    ],
    also: "matting",
  },
  {
    id: "filtration",
    pad: "bar",
    name: "Water filtration",
    inAsk: "water filtration",
    what: "For better-tasting mixed drinks, soda and ice.", // f17
    also: "water filter ice machine",
  },
  {
    id: "aquanomic",
    pad: "laundry",
    name: "Aquanomic™ 2.0 Low-Temp and BioCare",
    what: "Two commercial laundry programs. 2.0 Low-Temp comes solid or liquid, and BioCare comes solid.", // f12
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
    id: "hand-care",
    pad: "hands",
    name: "Hand care",
    inAsk: "hand care",
    what: HANDS,
    asks: [
      [/soap/i, "hand soap"],
      [/saniti[sz]er|gel/i, "hand sanitizer"],
      [/dispenser|touch/i, "touch-free dispensers"],
    ],
    also: "sanitiser handsoap antibacterial gel automatic hands-free hygiene",
  },
  {
    id: "pest-elimination",
    pad: "pests",
    name: "Pest Elimination",
    what: "FoodProtect, HotelProtect and Ecolab Pest Intelligence, for cockroaches, rodents, large and small flies, bed bugs, ants and termites. Ask whether they run on Guam.", // f13
    program: "Do you run this on Guam?",
    also: "ipis daga langaw langgam roach rat mouse mice insects exterminator pest control bugs",
  },
];

/** Not a product on the list, so the search answers it directly. */
export const TEST_STRIPS_WORDS = "test strips test papers test kit chlorine strips quat strips sanitizer strips ppm litmus qt 40 qt-40 qt-10 hydrion";
