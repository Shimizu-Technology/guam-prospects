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
  amount: string;
  verdict: string;
  out?: true;
}

export interface StripTest {
  id: TestId;
  place: string;
  strip: string;
  range: string;
  source: string;
  readings: Reading[];
}

/** The reading each test opens on. */
export const START = 3;

export const TESTS: Record<TestId, StripTest> = {
  chlorine: {
    id: "chlorine",
    place: "Dish machine",
    strip: "Chlorine strip",
    range: "The label sets 100 ppm for the final rinse, never below 50 and never above 200.", // f10
    source: "Numbers from the Low Temp Dishmachine Sanitizer label, EPA Reg. No. 1677-52-541.", // f10
    readings: [
      { mark: "0", color: "#F1EDE6", ink: "dark", amount: "0 ppm.", verdict: "Below the label’s range.", out: true },
      { mark: "25", color: "#DAD3E0", ink: "dark", amount: "25 ppm.", verdict: "Below the label’s range.", out: true },
      { mark: "50", word: "lowest", color: "#B5A8C8", ink: "dark", amount: "50 ppm.", verdict: "The lowest the label allows." },
      { mark: "100", word: "target", color: "#77689F", ink: "light", amount: "100 ppm.", verdict: "That’s the label target." },
      { mark: "200", word: "highest", color: "#46397A", ink: "light", amount: "200 ppm.", verdict: "The highest the label allows." },
      { mark: "Over 200", color: "#211B44", ink: "light", amount: "Over 200.", verdict: "Above the label’s range.", out: true },
    ],
  },
  quat: {
    id: "quat",
    place: "Third sink",
    strip: "Quat strip",
    range:
      "200 to 400 ppm for the full list of germs. From 150 for E. coli and S. aureus. Allow at least 1 minute.", // f11
    source: "Numbers for Oasis™ 146 Multi-Quat Sanitizer, EPA Reg. No. 1677-198. The full list includes Listeria and Salmonella.", // f11
    readings: [
      { mark: "0", color: "#F3B63F", ink: "dark", amount: "0 ppm.", verdict: "Below the range.", out: true },
      { mark: "100", color: "#D6B747", ink: "dark", amount: "100 ppm.", verdict: "Below the range.", out: true },
      { mark: "150", word: "E. coli, S. aureus", color: "#A9B25A", ink: "dark", amount: "150 ppm.", verdict: "E. coli and S. aureus only." },
      { mark: "200", word: "full list", color: "#6FA064", ink: "dark", amount: "200 ppm.", verdict: "In range for the full list." },
      { mark: "400", word: "highest", color: "#2B7063", ink: "light", amount: "400 ppm.", verdict: "The top of the range." },
      { mark: "Over 400", color: "#14434C", ink: "light", amount: "Over 400.", verdict: "Above the range.", out: true },
    ],
  },
};

/** Said once, under the chart. */
export const COLORS_NOTE =
  "Colors here are only a guide. Your test kit’s own chart, the product label and your health inspector decide.";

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
}

export const PADS: Pad[] = [
  {
    id: "dish-machine",
    name: "Dish machine",
    inAsk: "dish machines",
    color: "#77689F",
    sentence: "Dishmachines to lease, the detergents and sanitizers that go in them, and training for the staff who run them.", // f8 f9
    names: ["Low Temp Dishmachine Sanitizer", "Ultra San™", "SMARTPOWER™", "Solid Power™ XL"],
  },
  {
    id: "sinks",
    name: "Sinks and surfaces",
    inAsk: "sinks and surfaces",
    color: "#6FA064",
    sentence: "Sanitizer for the third sink, and cleaners for counters, grease, lime and stainless steel.", // f11 f14
    names: ["Oasis™ 146 Multi-Quat Sanitizer", "Sink & Surface Cleaner Sanitizer", "Lime-A-Way", "Orange Force"],
  },
  {
    id: "bar",
    name: "Bar",
    inAsk: "the bar",
    color: "#E2A33B",
    sentence: "Detergent for bar glasses, water filtration, and mats for behind the bar.", // f14
    names: ["Liquid Bar Glass Detergent", "Interlocking Bar Mat", "Interlocking Bar Mat Strips"],
  },
  {
    id: "laundry",
    name: "Laundry",
    inAsk: "laundry",
    color: "#5C93B8",
    sentence: "Detergents, stain removers and dispensing equipment for hotels that wash their own linens.", // f12
    names: ["Aquanomic™ 2.0 Low-Temp Laundry", "Aquanomic™ BioCare Solid Laundry", "StainBlaster™"],
  },
  {
    id: "hands",
    name: "Hands",
    inAsk: "hand sanitizer",
    color: "#D9827B",
    sentence: "Hand sanitizer, and touch-free dispensers to put it in.", // f6 f8
    names: ["Gentle Hand Sanitizer", "Touch-Free Hand Sanitizer Dispensers"],
  },
  {
    id: "pests",
    name: "Pests",
    inAsk: "pests",
    color: "#8A7156",
    sentence: "Commercial programs for cockroaches, rodents, flies, bed bugs, ants and termites. Ask whether they run on Guam.", // f13
    names: ["FoodProtect", "HotelProtect", "Ecolab Pest Intelligence"],
  },
];

export interface Product {
  id: string;
  pad: PadId;
  name: string;
  what: string;
  packs?: { size: string; code?: string }[];
}

export const PRODUCTS: Product[] = [
  {
    id: "low-temp-sanitizer",
    pad: "dish-machine",
    name: "Low Temp Dishmachine Sanitizer",
    what: "Chlorine sanitizer for the final rinse. EPA Reg. No. 1677-52-541.", // f10
    packs: [{ size: "5 US gal (18.9 L)", code: "8000016" }],
  },
  {
    id: "ultra-san",
    pad: "dish-machine",
    name: "Ultra San™",
    what: "Low-temp liquid sanitizer and destainer.",
    packs: [{ size: "5 gal", code: "6113961" }],
  },
  {
    id: "smartpower",
    pad: "dish-machine",
    name: "SMARTPOWER™",
    what: "Solid and liquid dishwashing program: detergents, presoaks, rinse additives and solid sanitizers.", // f9
  },
  {
    id: "solid-power-xl",
    pad: "dish-machine",
    name: "Solid Power™ XL and Solid Brilliance",
    what: "Solid detergent and rinse additive for dish machines.",
  },
  {
    id: "dishmachines",
    pad: "dish-machine",
    name: "Dishmachines",
    what: "Low-temp and high-temp, in single-rack, double-rack, conveyor and undercounter types. Models include ELT, EHT, ES-2000/HT, ES-4000, SMARTPOWER TSC, Omega 5, U-HT/U-LT and EC-LW.", // f9
  },
  {
    id: "oasis-146",
    pad: "sinks",
    name: "Oasis™ 146 Multi-Quat Sanitizer",
    what: "No-rinse quat sanitizer for the third sink, spray-and-wipe and mop buckets. EPA Reg. No. 1677-198.", // f11
    packs: [
      { size: "4 × 1 gal, or 1 gal", code: "6117781" },
      { size: "1 × 2.5 gal", code: "6100536" },
      { size: "15 gal", code: "6117718" },
      { size: "6 × 64 oz, or 2 × 64 oz", code: "6102194" },
    ],
  },
  {
    id: "sink-surface",
    pad: "sinks",
    name: "Sink & Surface Cleaner Sanitizer",
    what: "Cleans and sanitizes food-contact surfaces. EPA Reg. No. 1677-260.", // f14
    packs: [
      { size: "2 × 2 L", code: "6102048" },
      { size: "4 × 1 gal", code: "6102047" },
      { size: "1 × 2.5 gal", code: "6102046" },
    ],
  },
  {
    id: "hand-dishwashing",
    pad: "sinks",
    name: "Hand dishwashing",
    what: "Detergents, presoaks and delimers: Pantastic, Lime-A-Way, Solid Lime-A-Way, Dip-It XP, Solid Silver Power and Scout.", // f14
  },
  {
    id: "orange-force",
    pad: "sinks",
    name: "Orange Force (Oasis™ 137)",
    what: "Multi-surface degreaser.",
    packs: [
      { size: "6 × 32 oz", code: "6100463" },
      { size: "1 × 2.5 gal", code: "6114559" },
    ],
  },
  {
    id: "stainless",
    pad: "sinks",
    name: "Stainless Steel Cleaner and Polish",
    what: "Cleans and polishes stainless steel.",
    packs: [{ size: "12 × 17 oz", code: "6100467" }],
  },
  {
    id: "dry-wipe",
    pad: "sinks",
    name: "Disposable Dry Wipe Cleaning System",
    what: "Dry wipes and the canisters they go in.",
    // The published code for the canisters is also another product's code, so it's left off.
    packs: [{ size: "12 rolls of 56 wipes", code: "6102274" }, { size: "6 empty canisters" }],
  },
  {
    id: "blue-towel",
    pad: "sinks",
    name: "Wet Wipe Blue Towel",
    what: "Towels for wiping down.",
    packs: [{ size: "150 per pack", code: "6111-01-00" }],
  },
  {
    id: "bar-glass",
    pad: "bar",
    name: "Liquid Bar Glass Detergent",
    what: "For washing bar glasses by hand.",
    packs: [{ size: "2 × 64 oz", code: "6102322" }],
  },
  {
    id: "bar-mat",
    pad: "bar",
    name: "Interlocking Bar Mat",
    what: "For the bar or the dishroom.",
    packs: [{ size: "12 × 12 in.", code: "92972082" }],
  },
  {
    id: "bar-mat-strips",
    pad: "bar",
    name: "Interlocking Bar Mat Strips",
    what: "Narrow strips for the bar or the dishroom.",
    packs: [{ size: "3.5 × 12 in.", code: "92972074" }],
  },
  {
    id: "filtration",
    pad: "bar",
    name: "Water filtration",
    what: "Part of Ecolab’s bar and food service programs.", // f8 f14
  },
  {
    id: "aquanomic-low-temp",
    pad: "laundry",
    name: "Aquanomic™ 2.0 Low-Temp Laundry",
    what: "Laundry program, solid or liquid.", // f12
  },
  {
    id: "aquanomic-biocare",
    pad: "laundry",
    name: "Aquanomic™ BioCare Solid Laundry",
    what: "Solid laundry program.", // f12
  },
  {
    id: "stainblaster",
    pad: "laundry",
    name: "StainBlaster™",
    what: "Stain removers, including one for sunscreen.", // f12
  },
  {
    id: "gentle-sanitizer",
    pad: "hands",
    name: "Gentle Hand Sanitizer",
    what: "Hand sanitizer.", // f6
  },
  {
    id: "touch-free",
    pad: "hands",
    name: "Touch-Free Hand Sanitizer Dispensers",
    what: "Dispensers for hand sanitizer.", // f6
  },
  {
    id: "pest-elimination",
    pad: "pests",
    name: "Pest Elimination",
    what: "FoodProtect, HotelProtect and Ecolab Pest Intelligence, for cockroaches, rodents, large and small flies, bed bugs, ants and termites.", // f13
  },
];
