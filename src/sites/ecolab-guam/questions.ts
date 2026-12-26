import type { Pad, Product, Reading, StripTest } from "./data.ts";
import { amount, SHARED_CODE } from "./data.ts";
import { includes, notListed, packOf, same, type Found, type Want } from "./find.ts";

/** One question about one thing, ready to preview. */
export interface AskAbout {
  title: string;
  /** What it's about, line by line, in the message. */
  about: [label: string, value: string][];
  question: string;
  /** Which of several. */
  pick?: { label: string; row: string; options: string[]; chosen?: string };
  /** One line the buyer can fill in or correct. */
  line?: { label: string; row: string; value: string; hint?: string; unit?: string; required?: boolean };
}

export const NOT_SURE = "Not sure yet";

const caution = (p: Product): [string, string][] => (p.caution ? [p.caution] : []);
const packLabel = (k: { size: string; code?: string }) => (k.code ? `${k.size} (${k.code})` : k.size);
const PACK = { label: "Which pack?", row: "Pack" };

/** What a search was after, where a row covers more than one thing or does a job. The first that fits is asked about. */
type Asked = [words: RegExp, title: (typed: string) => string, question: (typed: string) => string];
const which = (words: RegExp, noun: string, job = ""): Asked => [words, () => noun, () => `Which ${noun} do you have on Guam${job && ` ${job}`}?`];

const TYPES: [RegExp, string][] = [
  [/high|hi[- ]?temp/i, "high-temp"],
  [/low/i, "low-temp"],
  [/single/i, "single-rack"],
  [/double/i, "double-rack"],
  [/convey/i, "conveyor"],
  [/under/i, "undercounter"],
];
const machines = (typed: string) => [TYPES.filter(([words]) => words.test(typed)).map(([, name]) => name).join(", "), "dish machines"].filter(Boolean).join(" ");
const aMachine = (typed: string) => (machines(typed) === "dish machines" ? "a dish machine" : machines(typed));

/** The pest itself, without the words around it: "hotel roach problem" is roaches. */
const PESTS =
  /cock ?roach\w*|roach\w*|ipis|daga|langaws?|langgam|anay|surot|(?:(?:fruit|small|large|drain) )?(?:fly|flies)|rats?|mouse|mice|rodents?|\bants?\b|termites?|bed ?bugs?|insects?|bugs?/i;

/** "rat" is rats. The Tagalog names and "mice" stay as they are. */
const many = (pest: string) =>
  /^(?:cock ?roach|roach|rat|rodent|ant|termite|bed ?bug|insect|bug)$/.test(pest) ? `${pest}${pest.endsWith("ch") ? "es" : "s"}` : pest.replace(/fly$/, "flies").replace(/^mouse$/, "mice");

const DETERGENTS = which(/detergent|soap|chemical/i, "dish machine detergents");
const RINSE = which(/rinse/i, "rinse additives");

const ASKED: Record<string, Asked[]> = {
  smartpower: [DETERGENTS, RINSE],
  "solid-power-xl": [DETERGENTS, RINSE],
  dishmachines: [
    [/train|staff/i, () => "staff training", () => "Do you offer dishwashing training for staff on Guam?"],
    [/\brent/i, () => "renting a dish machine", (typed) => `Can we rent or lease ${aMachine(typed)} on Guam?`],
    [/\bleas/i, () => "leasing a dish machine", (typed) => `Can we lease ${aMachine(typed)} on Guam?`],
    which(/glass/i, "glasswashers"),
    [/./, machines, (typed) => `Which ${machines(typed)} do you have on Guam?`],
  ],
  "hand-dishwashing": [
    which(/hard water|calcium/i, "delimers", "for hard water scale"),
    which(/de-? ?lim|de-? ?scal|\blime\b(?!.?a)|lime ?scale|\bscale\b/i, "delimers"),
    which(/pre-? ?soak/i, "presoaks"),
    which(/detergent/i, "dish detergents"),
    which(/soap|liquid/i, "dish soaps"),
  ],
  "orange-force": [which(/greas/i, "degreasers")],
  "blue-towel": [which(/towel/i, "towels"), which(/cloth|rag/i, "cleaning cloths")],
  aquanomic: [
    which(/soften/i, "fabric softeners"),
    which(/dispens|equip/i, "laundry dispensers"),
    [/./, () => "laundry", (typed) => `Which laundry detergents do you have on Guam${/hotel|resort/i.test(typed) ? " for a hotel" : ""}?`],
  ],
  stainblaster: [which(/sunscreen/i, "stain removers", "for sunscreen"), which(/./, "stain removers")],
  "hand-care": [
    which(/(?=.*dispens)(?=.*(?:touch|hands.?free|automatic))/i, "touch-free dispensers"),
    which(/(?=.*dispens)(?=.*saniti)/i, "hand sanitizer dispensers"),
    which(/(?=.*dispens)(?=.*soap)/i, "soap dispensers"),
    which(/touch|hands.?free|automatic|dispens/i, "touch-free dispensers"),
    which(/soap|wash|antibac/i, "hand soaps"),
    which(/saniti|gel/i, "hand sanitizers"),
    [/./, () => "hand soap and sanitizer", () => "What do you have on Guam for hand soap and sanitizer?"],
  ],
  "floor-care": [which(/tool|mop/i, "floor cleaning tools"), which(/clean|soap/i, "floor cleaners")],
  restrooms: [
    [/toilet|urinal|bowl/i, () => "restroom cleaners", () => "What do you have on Guam for cleaning toilets?"],
    which(/clean/i, "restroom cleaners"),
  ],
  "bar-glass": [which(/glass/i, "bar glass detergents")],
  "bar-mat": [which(/strip/i, "bar mat strips"), which(/mat/i, "bar mats")],
  filtration: [which(/ice/i, "water filters", "for ice"), which(/filt/i, "water filters")],
  "pest-elimination": [
    [PESTS, () => "pest control", (typed) => `Do you run pest control on Guam? We need help with ${many(PESTS.exec(typed)![0].toLowerCase())}.`],
    [/pest|exterm|problem|infest|control/i, () => "pest control", () => "Do you run pest control on Guam?"],
    [/hotel|resort/i, () => "pest control", () => "Do you run pest control for hotels on Guam?"],
  ],
};

/** The model or product inside this row that was typed, longest first: ES-2000HT before ES-2000. */
function named(p: Product, typed: string): string | undefined {
  const names = [...(p.models ?? []), ...(p.names ?? [])].sort((a, b) => b.length - a.length);
  const whole = names.find((name) => includes(typed, name) || same(typed, name));
  if (whole || p.program) return whole;
  // "solid power" can only be Solid Power XL. "solid" could be either, so it names neither.
  const part = names.filter((name) => includes(name, typed));
  return part.length === 1 ? part[0] : undefined;
}

/** What they want done, put to the office about one thing or about nothing in particular. */
const WANT: Record<Want, [title: string, question: (thing?: string) => string]> = {
  repair: ["a repair", (thing) => (thing ? `Can you help us with service for ${thing}?` : "Can you help us with service or a repair?")],
  jobs: ["jobs", () => "Are you hiring on Guam?"],
  parts: ["parts", (thing) => `Do you have parts${thing ? ` for ${thing}` : ""} on Guam?`],
  delivery: ["delivery", (thing) => `Can you deliver ${thing ?? "to us"} on Guam?`],
  // The label decides the dose, so the site never does.
  mix: ["using it", (thing) => (thing ? `What does the label say about using ${thing}?` : "How do we find the directions for a product?")],
  price: ["prices", (thing) => (thing ? `What is the price of ${thing}?` : "Can you send us prices?")],
};
/** What needs service, in the buyer's kitchen. */
const OURS: Record<string, string> = { dishmachines: "our dish machine", "hand-care": "our dispenser", aquanomic: "our laundry equipment", filtration: "our water filter" };
const SILVER: [string, string] = ["Label says", "Ultra San™ is not for silver or silver plate."];

export function askAboutProduct(p: Product, found: Found | null): AskAbout {
  const asked = found?.asked;
  const base: [string, string][] = [[p.program ? "Program" : "Product", p.name]];
  const looking: [string, string][] = asked && !same(asked, p.name) ? [["Looking for", asked]] : [];

  if (found?.silver) {
    return {
      title: "Ask about silver",
      about: [...looking, SILVER],
      question: /\bsilver power\b/i.test(asked ?? "")
        ? "Is Solid Silver Power available on Guam?"
        : `Which ${/saniti|chlorine|bleach|ultra|oasis|quat/i.test(asked ?? "") ? "sanitizer" : "product"} do you have on Guam that is safe on silver?`,
    };
  }
  // A size this isn't listed in goes in the message as typed, and no listed pack goes with it.
  const other = notListed(p, found);
  if (other) {
    return {
      title: `Ask about ${p.inAsk ?? p.name}`,
      about: [...looking, ...base, ["Size", `${other} (not on the list)`], ...caution(p)],
      question: `Can we get ${p.inAsk ?? p.name} in that size on Guam?`,
    };
  }
  if (found?.heat) {
    return { title: "Ask about high-temp machines", about: [...looking, ...base], question: "What do we need for a high-temp dish machine?" };
  }

  const packs = (p.packs ?? []).map(packLabel);
  const pack = found ? packOf(p, found) : undefined;
  const one: [string, string][] = packs.length === 1 ? [["Pack", packs[0]!]] : [];
  const pick = packs.length > 1 ? { ...PACK, options: [...packs, NOT_SURE], chosen: pack && packLabel(pack) } : undefined;

  const name = asked && named(p, asked);
  if (found?.wants) {
    const [title, question] = WANT[found.wants];
    // "Dish machine lease price" is about the lease.
    if (!/\b(?:rent|leas)/i.test(asked ?? "")) {
      return {
        title: `Ask about ${title}`,
        about: [...looking, ...base, ...one, ...caution(p)],
        question: question(found.wants === "repair" ? (OURS[p.id] ?? p.name) : name || p.inAsk || p.name),
        pick,
      };
    }
  }
  if (name) {
    const type = /\b(?:rent|leas)/i.test(asked) ? `Can we ${/rent/i.test(asked) ? "rent or lease" : "lease"} the ${name} on Guam?` : undefined;
    return {
      title: `Ask about ${name}`,
      about: [...(same(asked, name) ? [] : looking), ...base, ...(p.models?.includes(name) ? [["Model", name] as [string, string]] : []), ...caution(p)],
      question: type ?? (p.program ? `Do you run ${name} on Guam?` : `Is ${p.models?.includes(name) ? "the " : ""}${name} available on Guam?`),
    };
  }

  const fit = asked && !same(asked, p.name) ? ASKED[p.id]?.find(([words]) => words.test(asked)) : undefined;
  if (fit) {
    const title = fit[1](asked!);
    return { title: `Ask about ${title}`, about: [...looking, ...base, ...one, ...caution(p)], question: fit[2](asked!), pick };
  }
  return {
    title: `Ask about ${p.inAsk ?? p.name}`,
    about: [...looking, ...base, ...one, ...caution(p)],
    question: p.program ?? (p.models ? `Which ${p.inAsk} do you have on Guam?` : p.inAsk ? `What do you have on Guam for ${p.inAsk}?` : `${p.be ?? "Is"} ${p.name} available on Guam?`),
    pick,
  };
}

/** One code, two things: the buyer says which. */
export const askAboutSharedCode = (): AskAbout => ({
  title: `Ask about ${SHARED_CODE.code}`,
  about: [["Code", SHARED_CODE.code]],
  pick: { label: "Which one do you mean?", row: "Item", options: [...SHARED_CODE.items.map((i) => i.label), NOT_SURE] },
  question: `Is ${SHARED_CODE.code} available on Guam?`,
});

export function askAboutStrips(asked = "", silver = false): AskAbout {
  const chlorine = /chlor|bleach|dish|low|ultra/i.test(asked);
  const quat = /quat|third|3|sink|oasis|qt/i.test(asked);
  const kind = chlorine === quat ? "" : chlorine ? "chlorine " : "quat ";
  return {
    title: `Ask about ${kind}test strips`,
    about: [["Looking for", asked || "Test strips"], ...(silver ? [SILVER] : [])],
    line: { label: "Sanitizer you use (optional)", row: "We use", value: "" },
    question: `Which ${kind}test strips fit our sanitizer?`,
  };
}

export const askAboutMissing = (asked: string, wants?: Want): AskAbout => ({
  title: wants ? `Ask about ${WANT[wants][0]}` : "Ask about this",
  about: [["Looking for", asked]],
  question: wants ? WANT[wants][1]() : "Do you have this on Guam, or something like it?",
});

export const askAboutPad = (pad: Pad): AskAbout => ({
  title: `Ask about ${pad.inAsk}`,
  about: [pad.program ? ["Program", pad.program] : ["About", pad.name]],
  question: `What do you have on Guam for ${pad.inAsk}?`,
});

export const askAboutReading = (test: StripTest, reading: Reading): AskAbout => ({
  title: "Ask about this reading",
  about: [
    ["Test", `${test.place}, ${test.strip.toLowerCase()}`],
    ["Product", test.product],
    ["Label says", test.caution],
  ],
  // The chart has six numbers and a kit can show others, so the real one goes in the message.
  line: {
    label: "What your kit read, ppm",
    row: "Reading",
    value: amount(reading).replace(/\s*ppm$/, ""),
    hint: "Change it if your kit gave another number.",
    unit: "ppm",
    required: true,
  },
  question: reading.out ? "Can you help us fix this reading?" : "Is this reading right for our setup?",
});

/** The message as the office would get it. */
export function messageFor(ask: AskAbout, said: { pick?: string; line?: string; question: string; from: string }): string {
  const line = said.line?.trim();
  const unit = ask.line?.unit;
  const rows = [
    ...(ask.line?.required ? [[ask.line.row, unit && line && !new RegExp(`${unit}$`, "i").test(line) ? `${line} ${unit}` : (line ?? "")]] : []),
    ...ask.about,
    ...(ask.pick && said.pick ? [[ask.pick.row, said.pick]] : []),
    ...(ask.line && !ask.line.required && line ? [[ask.line.row, line]] : []),
  ];
  return [...rows.map(([label, value]) => `${label}: ${value}`), "", said.question.trim(), "", said.from].join("\n").trim();
}
