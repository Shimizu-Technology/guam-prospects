import type { Route } from "./safety.ts";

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
  /** The top of the interval, when the band is one. Any number a kit can give has its own button. */
  to?: string;
  /** When the band is everything past that number. */
  past?: "Over";
  /** A plain word beside the mark, where the number is a limit or a target. */
  word?: string;
  color: string;
  /** Text on the band is dark or light. */
  ink: "dark" | "light";
  /** Said first: whether it's in range. */
  verdict: string;
  /** Said beside the verdict, where the number is one the label allows for something narrower. */
  beside?: string;
  /** The one thing to do, starting with a verb. */
  act: string;
  /** What comes right after that, on the same dishes or in the log. On a phone it's above the chart too. */
  next?: string;
  why: string;
  /** Outside the range the page works to, so ASK_FIRST goes with it and the call button leads. */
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
  /** The product’s limit, kept with any question about a reading. */
  caution: string;
  readings: Reading[];
}

/** "100 ppm", "50 to 99 ppm", "Over 200 ppm". */
export const amount = (r: Reading) => `${r.past ? `${r.past}\u00a0` : ""}${r.mark}${r.to ? ` to ${r.to}` : ""}\u00a0ppm`;

export const ASK_FIRST = "Ask your manager or call before using those dishes.";
export const WET = "Keep dishes fully immersed in the sanitizer for at least 1 minute."; // f16
const DRY = "Let dishes air dry, or rinse them with drinking water."; // f15
export const FRESH = "Mix a fresh sink as soon as the water is dirty or diluted."; // f16
const DRAIN = "Drain thoroughly and air dry. No rinse."; // f16
const REMAKE = "Prepare fresh sanitizer at 200\u00a0ppm.";
export const LOG_IT = "Log the number your kit shows.";
/** Before the third sink. */
export const FIRST = ["Remove food.", "Wash with detergent.", "Rinse with drinking water.", "Then sanitize."]; // f16
export const HARDNESS = "For water up to 500 ppm hardness."; // f16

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
    caution: "For automatic dispensing systems. Not for silver or silver plate.",
    readings: [
      { mark: "0", color: "#F1EDE6", ink: "dark", verdict: "Stop.", act: "Adjust the dispenser.", why: `The label’s lowest is 50. Test the rinse again. ${LOG_IT}`, out: true },
      { mark: "1", to: "49", color: "#DAD3E0", ink: "dark", verdict: "Stop.", act: "Adjust the dispenser.", why: `The label’s lowest is 50. Test the rinse again. ${LOG_IT}`, out: true },
      { mark: "50", to: "99", word: "below target", color: "#B5A8C8", ink: "dark", verdict: "Below target.", act: "Adjust the dispenser toward 100. Then test again.", next: DRY, why: `It’s inside the label’s limits: 50 is the lowest it allows. ${LOG_IT}` },
      { mark: "100", word: "target", color: "#685990", ink: "light", verdict: "On target.", act: DRY, next: LOG_IT, why: "100 is the label’s target." },
      { mark: "101", to: "200", word: "above target", color: "#46397A", ink: "light", verdict: "Above target.", act: "Adjust the dispenser toward 100. Then test again.", next: DRY, why: `It’s inside the label’s limits: 200 is the highest it allows. ${LOG_IT}` },
      { mark: "200", past: "Over", color: "#211B44", ink: "light", verdict: "Stop.", act: "Adjust the dispenser.", why: `The label’s highest is 200. Test the rinse again. ${LOG_IT}`, out: true },
    ],
  },
  // f11 f16
  quat: {
    id: "quat",
    place: "Third sink",
    strip: "Quat strip",
    product: "Oasis™ 146 Multi-Quat Sanitizer",
    short: "Oasis™ 146",
    where: "in the third sink, on hard, nonporous items. First remove food, wash with detergent and rinse with drinking water.",
    reg: "Reg. No. 1677-198",
    caution: "At 200 to 400 ppm, for water up to 500 ppm hardness.",
    readings: [
      { mark: "0", color: "#F3B63F", ink: "dark", verdict: "Stop.", act: REMAKE, why: `This is below the label’s range. Test the new sink. ${LOG_IT}`, out: true },
      { mark: "1", to: "149", color: "#D6B747", ink: "dark", verdict: "Stop.", act: REMAKE, why: `This is below the label’s range. Test the new sink. ${LOG_IT}`, out: true },
      { mark: "150", to: "199", word: "below target", color: "#A9B25A", ink: "dark", verdict: "Stop.", beside: "Below this page’s 200\u00a0ppm target.", act: REMAKE, why: `This page uses 200 to 400. Test the new sink. ${LOG_IT}`, out: true },
      { mark: "200", to: "399", word: "in range", color: "#7CA875", ink: "dark", verdict: "In range.", act: WET, next: DRAIN, why: `${HARDNESS} ${FRESH} ${LOG_IT}` },
      { mark: "400", word: "highest", color: "#2B7063", ink: "light", verdict: "In range.", act: WET, next: DRAIN, why: `400 is the highest the label allows, ${HARDNESS.replace("For", "for")} ${FRESH} ${LOG_IT}` },
      { mark: "400", past: "Over", color: "#14434C", ink: "light", verdict: "Stop.", act: REMAKE, why: `The label’s highest is 400. Test the new sink. ${LOG_IT}`, out: true },
    ],
  },
};

export const OTHER_PRODUCT = "Using another product? Follow its label.";

/** Said above the chart, where nobody can miss it. */
export const COLORS_NOTE = "Colors are decoration only.";

export const WHAT_WE_DO = "Commercial dish machines, sanitizers and laundry supplies."; // f8 f12
export const WHO = "Ecolab’s Guam office, in Harmon."; // f2

/** All three sanitizers' labels print this line for medical emergencies. */
export const EMERGENCY = { line: "1-800-328-0026", href: "tel:+18003280026" } as const;

/**
 * First aid, from the labels for 1677-52, 1677-198 and 1677-260. The last one has no line for swallowing.
 * None has one for breathing it in: fresh air is the CDC's, for chlorine gas.
 */
const CALL_ONE = "Call a poison control center or doctor for treatment advice.";
export const FIRST_AID: Record<Route, { from: string; short: string; first: string; then: string }> = {
  eyes: {
    from: "Eyes",
    short: `Hold the eye open. Rinse slowly and gently with water for 15 to 20\u00a0minutes. Take out contact lenses after the first\u00a05, then keep rinsing. ${CALL_ONE}`,
    first: "Hold the eye open. Rinse slowly and gently with water for 15 to 20\u00a0minutes.",
    then: `Take out contact lenses after the first 5 minutes, then keep rinsing. ${CALL_ONE}`,
  },
  skin: {
    from: "Skin or clothes",
    short: `Take off contaminated clothing. Rinse skin right away with plenty of water for 15 to 20\u00a0minutes. ${CALL_ONE}`,
    first: "Take off contaminated clothing. Rinse skin right away with plenty of water for 15 to 20\u00a0minutes.",
    then: CALL_ONE,
  },
  swallowed: {
    from: "Swallowed",
    short: `${CALL_ONE} Don’t induce vomiting unless they tell you to.`,
    first: "Call a poison control center or doctor right away. Don’t induce vomiting unless they tell you to.",
    then: "That’s from the Ultra San™ and Oasis™ 146 labels. They also say to have the person sip a glass of water if they can swallow, and to give nothing by mouth to someone who is unconscious.",
  },
  breathed: {
    from: "Breathed in",
    short: "Get to fresh air. Call 911.",
    first: "Get to fresh air. Call 911.",
    then: "That’s the CDC’s advice for chlorine gas. The Ultra San™, Oasis™ 146 and Sink & Surface labels have no step for fumes.",
  },
};
/** The one sanitizer label with no line for swallowing: 1677-260. */
export const NO_SWALLOW_LINE = {
  first: "Call for help right away.",
  then: "The Sink & Surface label has no steps for swallowing. The Ultra San™ and Oasis™ 146 labels do: call a poison control center or doctor for treatment advice, and don’t induce vomiting unless they tell you to.",
};
/** The Ultra San label's storage section. The other two sanitizer labels have no line for a spill. */
export const SPILL_LINE = "The Ultra San™ label says: “In case of spill, flood area with large quantities of water.”";
export const NO_SPILL_LINE = "Its label has no line for a spill.";
export const ROUTES = Object.keys(FIRST_AID) as Route[];
/** The ones the labels have steps for. */
export const LABEL_ROUTES = ROUTES.filter((r) => r !== "breathed");

export const AVAILABILITY = "Ask the Harmon office which ones are on Guam.";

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
  /** Each name, and the row on the products page that has it. */
  names: [name: string, row: string][];
  /** The link to this group on the products page. Only groups with packs promise pack sizes. */
  more: string;
}

const PACKS = "Pack sizes and order codes";
const HANDS = "Hand soap, foam hand sanitizer and touch-free dispensers."; // f6 f18

export const PADS: Pad[] = [
  {
    id: "dish-machine",
    name: "Dish machine",
    inAsk: "dish machines",
    color: "#685990",
    sentence: `Dish machines, and the detergents and sanitizers that go in them. Ask about leasing and staff training too.`, // f8 f9
    names: [
      ["Ultra San™", "ultra-san"],
      ["SMARTPOWER™", "smartpower"],
      ["Solid Power™ XL", "solid-power-xl"],
    ],
    more: PACKS,
  },
  {
    id: "sinks",
    name: "Sinks and surfaces",
    inAsk: "sinks and surfaces",
    color: "#7CA875",
    sentence: `Sanitizer for the third sink, and cleaners for counters, grease, lime and stainless steel.`, // f11 f14
    names: [
      ["Oasis™ 146 Multi-Quat Sanitizer", "oasis-146"],
      ["Sink & Surface Cleaner Sanitizer", "sink-surface"],
      ["Lime-A-Way", "hand-dishwashing"],
      ["Orange Force", "orange-force"],
    ],
    more: PACKS,
  },
  {
    id: "bar",
    name: "Bar",
    inAsk: "the bar",
    color: "#E2A33B",
    sentence: `Detergent for bar glasses, water filtration, and mats for behind the bar.`, // f14
    names: [
      ["Liquid Bar Glass Detergent", "bar-glass"],
      ["Interlocking Bar Mat and Strips", "bar-mat"],
    ],
    more: PACKS,
  },
  {
    id: "laundry",
    name: "Laundry",
    inAsk: "laundry",
    color: "#5C93B8",
    sentence: `Detergents, stain removers and dispensing equipment for hotels that wash their own linens.`, // f12
    names: [
      ["Aquanomic™ 2.0 Low-Temp Laundry", "aquanomic"],
      ["Aquanomic™ BioCare Solid Laundry", "biocare"],
      ["StainBlaster™", "stainblaster"],
    ],
    more: "See the laundry products",
  },
  {
    id: "hands",
    name: "Hands",
    inAsk: "hand soap and sanitizer",
    color: "#D9827B",
    sentence: HANDS,
    names: [
      ["Foam hand sanitizer", "hand-care"],
      ["Hand soap", "hand-care"],
      ["Touch-free dispensers", "hand-care"],
    ],
    more: "See the hand products",
  },
  {
    id: "pests",
    name: "Pests",
    inAsk: "pest control",
    program: "Pest control",
    color: "#8A7156",
    sentence: "Commercial programs for cockroaches, rodents, flies, bed bugs, ants and termites. Ask whether they run on Guam.", // f13
    names: [
      ["Food Protect", "pest-elimination"],
      ["Hotel Protect", "pest-elimination"],
      ["Ecolab Pest Intelligence", "pest-elimination"],
    ],
    more: "See the pest programs",
  },
];

export interface Product {
  id: string;
  pad: PadId;
  name: string;
  /** How a plain name reads after “Ask about”. */
  inAsk?: string;
  /** How the question starts, when it isn't a plain "Is". */
  be?: "Are" | "Are the" | "Is the";
  what?: string;
  reg?: string;
  /** Model names, each kept on one line. */
  models?: string[];
  /** `also` is another pack Ecolab has printed for the same code. */
  packs?: { size: string; code?: string; also?: string }[];
  /** Said beside the packs when a search left some of them out. */
  packsNote?: string;
  /** They asked for a size that more than one pack here could be, so the page asks this before it shows any. */
  which?: string;
  /** For a service rather than something in a box: the question that fits it. */
  program?: string;
  /** A warning or limit on its label, shown with any question about it. */
  caution?: string;
  /** Things named inside this row, so a question can be about one of them. */
  names?: string[];
}

export const PRODUCTS: Product[] = [
  {
    id: "ultra-san",
    pad: "dish-machine",
    name: "Ultra San™",
    what: "Chlorine sanitizer and destainer for the final rinse in low-temp dish machines. For automatic dispensing systems. Don’t use it on silver or silver plate.", // f15
    reg: "EPA Reg. No. 1677-52",
    caution: "For automatic dispensing systems. Not for silver or silver plate.", // f15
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
    name: "Solid Power™ XL",
    what: "Solid detergent for dish machines.",
  },
  {
    id: "solid-brilliance",
    pad: "dish-machine",
    name: "Solid Brilliance",
    what: "Solid rinse additive for dish machines.",
  },
  {
    id: "dishmachines",
    pad: "dish-machine",
    name: "Dish machines",
    inAsk: "dish machines",
    what: "Low-temp and high-temp models. Single-rack, double-rack, conveyor and undercounter types. Ask Harmon about leasing and staff training on Guam. Models include", // f8 f9
    models: ["ELT", "EHT", "ES-2000", "ES-2000HT", "ES 4000", "SMARTPOWER TSC", "Omega 5", "U-HT", "U-LT", "EC-LW"],
  },
  {
    id: "oasis-146",
    pad: "sinks",
    name: "Oasis™ 146 Multi-Quat Sanitizer",
    what: "No-rinse quat sanitizer for the third sink, spray-and-wipe and mop buckets.", // f11
    reg: "EPA Reg. No. 1677-198",
    caution: "At 200 to 400 ppm, for water up to 500 ppm hardness.", // f16
    packs: [
      { size: "4 × 1 gal", code: "6117781", also: "1 gal" },
      { size: "6 × 64 oz", code: "6102194", also: "2 × 64 oz" },
      { size: "1 × 2.5 gal", code: "6100536" },
      { size: "15 gal", code: "6117718" },
    ],
    // The product page and the bar sheet differ on one, the page and an older Oasis sheet on the other. See printedToo.
  },
  {
    id: "sink-surface",
    pad: "sinks",
    name: "Sink & Surface Cleaner Sanitizer",
    what: "Cleans and sanitizes hard, nonporous food-contact surfaces. Never mix it with bleach: that can release toxic gases.", // f14 f17, and its EPA label
    caution: "For hard, nonporous food-contact surfaces. Do not mix with bleach or other chlorinated products as this will cause the formation of chlorine gas.",
    reg: "EPA Reg. No. 1677-260",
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
    inAsk: "hand dishwashing",
    what: "Detergents, presoaks and delimers: PanTastic, Lime-A-Way, Solid Lime-A-Way, Dip-It XP, Solid Silver Power and Scout.", // f14
    names: ["PanTastic", "Lime-A-Way", "Solid Lime-A-Way", "Dip-It XP", "Solid Silver Power", "Scout"],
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
  },
  {
    id: "stainless",
    pad: "sinks",
    name: "Stainless Steel Cleaner and Polish",
    what: "Takes off light soil, brings back the sheen and leaves a barrier against new soil.", // f17
    packs: [{ size: "12 × 17 oz", code: "6100467" }],
  },
  {
    id: "dry-wipe",
    pad: "sinks",
    name: "Disposable Dry Wipe Cleaning System",
    be: "Is the",
    what: "Rolls of dry wipes and reusable canisters, to use with your own cleaner, sanitizer or disinfectant.", // f17
    // The published code for the canisters is also another product's code, so it's left off. See SHARED_CODE.
    packs: [{ size: "12 rolls of 56 wipes", code: "6102274" }, { size: "6 empty canisters" }],
  },
  {
    id: "blue-towel",
    pad: "sinks",
    name: "Wet Wipe Blue Towel",
    be: "Is the",
    what: "Holds up to repeated wet use, rinses out easily and works well with sanitizer.", // f17
    packs: [{ size: "150 per pack", code: "6111-01-00" }],
  },
  {
    id: "floor-care",
    pad: "sinks",
    name: "Floor care",
    inAsk: "floor care",
    what: "Cleaners and tools for commercial floors.", // f8 f19
    program: "What do you have on Guam for floors?",
  },
  {
    id: "restrooms",
    pad: "sinks",
    name: "Restrooms",
    inAsk: "restrooms",
    what: "Cleaners and supplies for commercial restrooms.", // f8 f19
    program: "What do you have on Guam for restrooms?",
  },
  {
    id: "bar-glass",
    pad: "bar",
    name: "Liquid Bar Glass Detergent",
    what: "Low foam, for spotless glasses.", // f17
    packs: [{ size: "2 × 64 oz", code: "6102322" }],
  },
  {
    id: "bar-mat",
    pad: "bar",
    name: "Interlocking Bar Mat and Strips",
    be: "Are the",
    what: "Mats for larger areas like beverage and wait stations, safe in the dish machine. Strips for speed rails, under beer taps and in bar-top troughs.", // f17
    packs: [
      { size: "Mat, 12 × 12 in.", code: "92972082" },
      { size: "Strip, 3.5 × 12 in.", code: "92972074" },
    ],
  },
  {
    id: "filtration",
    pad: "bar",
    name: "Water filtration",
    inAsk: "water filtration",
    what: "For better-tasting mixed drinks, soda and ice.", // f17
  },
  {
    id: "aquanomic",
    pad: "laundry",
    name: "Aquanomic™ 2.0 Low-Temp Laundry",
    what: "Commercial laundry program, solid or liquid.", // f12
  },
  {
    id: "biocare",
    pad: "laundry",
    name: "Aquanomic™ BioCare Solid Laundry",
    what: "Commercial laundry program, solid.", // f12
  },
  {
    id: "stainblaster",
    pad: "laundry",
    name: "StainBlaster™",
    what: "Stain removers, including one for sunscreen.", // f12
  },
  {
    id: "hand-care",
    pad: "hands",
    name: "Hand care",
    inAsk: "hand care",
    what: HANDS,
  },
  {
    id: "pest-elimination",
    pad: "pests",
    name: "Pest Elimination",
    what: "Food Protect, Hotel Protect and Ecolab Pest Intelligence, for cockroaches, rodents, large and small flies, bed bugs, ants and termites. Ask whether they run on Guam.", // f13
    program: "Do you run this on Guam?",
    names: ["Food Protect", "Hotel Protect", "Ecolab Pest Intelligence"],
  },
];

/** One code the bar sheet prints for two things, so a search for it has to ask which. */
export const SHARED_CODE = {
  code: "6102047",
  items: [
    { id: "sink-surface", size: "4 × 1 gal", also: "empty wipe canisters" },
    { id: "dry-wipe", size: "6 empty canisters", also: "Sink & Surface, 4 × 1 gal" },
  ],
};

/** Ecolab has printed some codes for two packs. It's said on the pack itself, so it's read before the tap. */
export function printedToo(id: string, { size, code = SHARED_CODE.code, also }: NonNullable<Product["packs"]>[number]): string | undefined {
  const whole = (pack: string) => pack.replace(/ × (\S+) /, "\u00a0×\u00a0$1\u00a0");
  if (also) return `Also printed for ${whole(also)}. Confirm with Harmon.`;
  const other = code === SHARED_CODE.code && SHARED_CODE.items.find((i) => i.id === id && i.size === size);
  return other ? `Also printed for ${whole(other.also)}. Say which you want.` : undefined;
}
