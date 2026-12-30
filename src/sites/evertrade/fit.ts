/**
 * Which lid goes with which cup, only where Evertrade's own item text says so: the same rim in millimeters
 * on both, or a lid sold by the name of the cup. Numbers are item ids in data/items.json.
 */
export type CupKind = "clear" | "paper" | "tub";
export type LidKind = "flat" | "nohole" | "sipper" | "dome" | "domeclosed" | "hot";

export interface Cup {
  /** The item shown, then every version of it. */
  id: number;
  ids: number[];
  size: string;
  /** Ounces, for the drawing and to compare with what a lid is listed for. */
  oz: number;
  low?: number;
  name: string;
}
export interface Lid {
  /** The item shown, then every version of it. */
  id: number;
  ids: number[];
  kind: LidKind;
  name: string;
  /** The ounces this lid is listed for. */
  from: number;
  to: number;
  note?: string;
  /** The lid's own listing gives no rim, only the cup. */
  noRim?: boolean;
}
export interface Rim {
  mm: number;
  kind: CupKind;
  what: string;
  cups: Cup[];
  lids: Lid[];
}

export const RIMS: Rim[] = [
  {
    mm: 80,
    kind: "paper",
    what: "Paper cup",
    cups: [{ id: 388, ids: [388, 389], size: "8 oz", oz: 8, name: "Paper cup" }],
    lids: [{ id: 192, ids: [192], kind: "hot", name: "Sipper dome lid", from: 8, to: 8, noRim: true }],
  },
  {
    mm: 90,
    kind: "paper",
    what: "Paper cups",
    cups: [
      { id: 391, ids: [391, 390], size: "12 oz", oz: 12, name: "Paper cup" },
      { id: 392, ids: [392, 393], size: "16 oz", oz: 16, name: "Paper cup" },
      { id: 398, ids: [398, 394], size: "20 oz", oz: 20, name: "Paper cup" },
      { id: 399, ids: [399, 400], size: "24 oz", oz: 24, name: "Paper cup" },
    ],
    lids: [{ id: 194, ids: [194, 196], kind: "hot", name: "Sipper dome lid, white or black", from: 12, to: 20 }],
  },
  {
    mm: 92,
    kind: "clear",
    what: "Clear plastic cups",
    cups: [
      { id: 12, ids: [12], size: "9 oz", oz: 9, name: "Clear plastic cup" },
      { id: 10, ids: [10], size: "12 oz", oz: 12, name: "Clear plastic cup" },
    ],
    lids: [
      { id: 17, ids: [17], kind: "flat", name: "Flat lid", from: 9, to: 12 },
      { id: 18, ids: [18], kind: "nohole", name: "Flat lid, no hole", from: 9, to: 12 },
    ],
  },
  {
    mm: 96,
    kind: "tub",
    what: "Food containers",
    cups: [
      { id: 155, ids: [155], size: "8 oz", oz: 8, name: "Gourmet food container" },
      { id: 157, ids: [157], size: "10 oz", oz: 10, name: "Gourmet food container" },
      { id: 158, ids: [158], size: "16 oz", oz: 16, name: "Gourmet food container" },
    ],
    lids: [{ id: 166, ids: [166], kind: "nohole", name: "Flat lid", from: 8, to: 16, note: "For the 96 mm gourmet food containers" }],
  },
  {
    mm: 98,
    kind: "clear",
    what: "Clear plastic cups",
    cups: [
      { id: 7, ids: [7], size: "12–14 oz", oz: 14, low: 12, name: "Clear plastic cup" },
      { id: 9, ids: [9], size: "16 oz", oz: 16, name: "Clear plastic cup" },
      { id: 4, ids: [4], size: "20 oz", oz: 20, name: "Clear plastic cup" },
      { id: 11, ids: [11], size: "24 oz", oz: 24, name: "Clear plastic cup" },
    ],
    lids: [
      { id: 16, ids: [16], kind: "flat", name: "Flat lid", from: 12, to: 24 },
      { id: 15, ids: [15], kind: "nohole", name: "Flat lid, no hole", from: 12, to: 24 },
      { id: 14, ids: [14], kind: "sipper", name: "Straw-less sipper lid", from: 12, to: 24 },
      { id: 197, ids: [197], kind: "dome", name: "Dome lid", from: 14, to: 24 },
      { id: 198, ids: [198], kind: "domeclosed", name: "Dome lid, no hole", from: 14, to: 24 },
    ],
  },
  {
    mm: 107,
    kind: "clear",
    what: "Clear plastic cup",
    cups: [{ id: 8, ids: [8], size: "32 oz", oz: 32, name: "Clear plastic cup" }],
    lids: [
      { id: 19, ids: [19], kind: "flat", name: "Flat lid", from: 32, to: 32 },
      { id: 20, ids: [20], kind: "sipper", name: "Straw-less sipper lid", from: 32, to: 32 },
      { id: 191, ids: [191], kind: "dome", name: "Dome lid", from: 32, to: 32 },
    ],
  },
];

/** The rim to show: 98 mm unless another is asked for. */
export const rimOf = (mm: number): Rim => (RIMS.find((r) => r.mm === mm) ?? RIMS.find((r) => r.mm === 98))!;
/** The 96 mm items are food containers, not cups. */
export const thing = (rim: Rim) => (rim.kind === "tub" ? "food container" : "cup");
const COUNTS = ["no", "one", "two", "three", "four", "five"];
/** "four cup sizes, one lid": a size can have a white and a generic code. */
export const tally = (rim: Rim) =>
  `${COUNTS[rim.cups.length]} ${thing(rim).replace("food ", "")} size${rim.cups.length === 1 ? "" : "s"}, ${COUNTS[rim.lids.length]} lid${rim.lids.length === 1 ? "" : "s"}${rim.lids.every((lid) => lid.noRim) ? " to ask about" : ""}`;
/** The same count in one line, for the first screen: "4 cup sizes, 5 lids". */
export const count = (rim: Rim) =>
  `${rim.cups.length} ${thing(rim).replace("food ", "")} size${rim.cups.length === 1 ? "" : "s"}, ${rim.lids.length} lid${rim.lids.length === 1 ? "" : "s"}${rim.lids.every((lid) => lid.noRim) ? " to ask about" : ""}`;
/** Beside the count, how far the lids reach, when they don't all fit every cup at this rim. */
export function reach(rim: Rim): string | undefined {
  const all = rim.lids.filter((lid) => !lid.noRim && rim.cups.every((cup) => covers(lid, cup)));
  const some = rim.lids.filter((lid) => !lid.noRim && !all.includes(lid));
  if (!some.length) return undefined;
  const [lid] = some as [Lid];
  const left = rim.cups.filter((cup) => !covers(lid, cup)).map((cup) => cup.size);
  if (!all.length) return `Lid${some.length > 1 ? "s" : ""} listed for ${listedFor(lid)}. Ask about ${left.join(" and ")}.`;
  const said = COUNTS[all.length]!;
  return `${said.charAt(0).toUpperCase()}${said.slice(1)} lids cover all ${COUNTS[rim.cups.length]} sizes. ${some.every((one) => one.kind.startsWith("dome")) ? "Domes" : "The others"} start at ${lid.from} oz.`;
}
export const covers = (lid: Lid, cup: Cup) => lid.from <= (cup.low ?? cup.oz) && lid.to >= cup.oz;
/** What to say beside a lid: its listed sizes, and any cup at the same rim that the listing leaves out. */
export function fitNote(lid: Lid, rim: Rim): string {
  if (lid.note ?? LID_NOTE[lid.id]) return (lid.note ?? LID_NOTE[lid.id])!;
  const left = rim.cups.filter((cup) => !covers(lid, cup)).map((cup) => cup.size);
  return left.length ? `Listed for ${listedFor(lid)}. Ask about the ${left.join(" and ")}.` : `For ${listedFor(lid)}`;
}
/** The 96 mm lid is for three containers, not for everything from 8 to 16 oz. */
export const listedFor = (lid: Lid) => (lid.from === lid.to ? `${lid.from} oz` : `${lid.from}–${lid.to} oz`);

/** Sold by the name of the cup, with no rim size published. The lid's title and its text agree. */
export const BY_NAME: { id: string; title: string; short: string; pairs: { cups: number[]; lids: number[]; note?: string }[] }[] = [
  {
    id: "portion",
    title: "Portion cups",
    short: "Portion cups",
    pairs: [
      { cups: [172], lids: [190], note: "Squat. Does not fit the tall 1 oz cup." },
      { cups: [189], lids: [188], note: "For the 1 oz tall cup" },
      { cups: [173], lids: [195] },
      { cups: [180], lids: [193] },
    ],
  },
  {
    id: "foam",
    title: "Styrofoam and squat cups",
    short: "Styrofoam cups",
    pairs: [
      { cups: [340], lids: [345] },
      { cups: [341], lids: [344] },
      { cups: [177], lids: [178] },
    ],
  },
  {
    id: "bowls",
    title: "Styrofoam bowls",
    short: "Foam bowls",
    pairs: [
      { cups: [411], lids: [412] },
      { cups: [410], lids: [413] },
    ],
  },
];

/** Said beside every lid whose title and text name different things. */
const TWO_WAYS = "Listed two ways: its title says food container, its text says cup. Ask which.";
/** What a lid the list doesn't settle always says, wherever it's shown. */
export const LID_NOTE: Record<number, string> = {
  192: "For 8 oz hot cups. Rim not listed, so ask.",
  360: "Listed for 4J6 and 6J6. Ask which.",
  361: TWO_WAYS,
  362: "Listed for 8SJ20, 12SJ20 and 16MJ20. Ask which.",
  363: TWO_WAYS,
  401: "Listed two ways: its title says paper cup, its text says paper food container.",
};
/** Styrofoam containers and the lids whose title gives the same ounces. */
export const ASK_WHICH: { cups: number[]; lids: number[] }[] = [
  { cups: [353, 354], lids: [360] },
  { cups: [355, 358], lids: [362] },
  { cups: [359], lids: [361, 362] },
  { cups: [356], lids: [363] },
];

/** On the list, with no lid listed for them. */
export const NO_LID = [401, 387, 338, 339, 342, 357];

/** Cup height in millimeters, worked out from its ounces and rim. The catalog publishes no heights. */
export function cupShape(kind: CupKind, mm: number, oz: number): { base: number; height: number } {
  const base = mm * (kind === "tub" ? 0.8 : kind === "paper" ? 0.67 : 0.62);
  const R = mm / 2;
  const r = base / 2;
  const slack = kind === "tub" ? 1.05 : kind === "paper" ? 1.14 : 1.08;
  return { base, height: Math.round(((oz * 29574) / ((Math.PI / 3) * (R * R + R * r + r * r))) * slack) };
}
