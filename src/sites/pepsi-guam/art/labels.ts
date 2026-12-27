import type { LiquidName } from "./liquids";
import type { MoldName } from "./shapes";

/** A plain color band with the drink's name in our own type. Never anyone's logo or label art. */
export interface Label {
  lines: string[];
  /** The first line is the name and the second only says what it is, so the first is set larger. */
  lead?: boolean;
  color: string;
  dark: string;
  /** What is in the bottle, and the color of its cap. */
  liquid: LiquidName;
  /** Its cap, when that isn't the color of its band. */
  cap?: [color: string, dark: string];
  /** The bottle it comes in, and the lines round its band. */
  mold?: MoldName;
  edge?: "wide" | "stitch";
  /** What is printed on its can. */
  can?: "lemon" | "citrus" | "splash" | "silver" | "slash";
}

export const LABELS = {
  pepsi: { lines: ["Pepsi"], color: "#1f55d0", dark: "#0e2f86", liquid: "cola", edge: "wide" },
  aw: { lines: ["A&W", "root beer"], lead: true, color: "#a9743a", dark: "#6b431b", liquid: "rootBeer", mold: "sloped", edge: "stitch", cap: ["#f0dcb4", "#a98a55"] },
  drPepper: { lines: ["Dr", "Pepper"], color: "#8c1c22", dark: "#560f14", liquid: "drPepper", mold: "square" },
  dietDrPepper: { lines: ["Diet", "Dr Pepper"], color: "#a5303a", dark: "#641219", liquid: "drPepper", can: "silver" },
  dew: { lines: ["Mtn Dew"], color: "#2f8a17", dark: "#1a560d", liquid: "dew", can: "slash" },
  sevenUp: { lines: ["7UP"], color: "#0f9150", dark: "#065a30", liquid: "lemonLime" },
  orangeCrush: { lines: ["Orange", "Crush"], color: "#e5680c", dark: "#a03f02", liquid: "orange", can: "citrus" },
  strawberryCrush: { lines: ["Strawberry", "Crush"], color: "#d9304c", dark: "#93142b", liquid: "punch", can: "slash" },
  hawaiianPunch: { lines: ["Hawaiian", "Punch"], color: "#d8202a", dark: "#8d0d16", liquid: "punch", can: "splash" },
  briskLemon: { lines: ["Brisk", "Lemon"], color: "#c98a04", dark: "#7d5200", liquid: "tea", can: "lemon" },
  dietPepsi: { lines: ["Diet", "Pepsi"], color: "#5f7086", dark: "#38465a", liquid: "dietCola" },
  wildCherry: { lines: ["Wild", "Cherry"], color: "#8f1a3c", dark: "#560c22", liquid: "cola" },
  codeRed: { lines: ["Code", "Red"], color: "#c41c1c", dark: "#7a0e0e", liquid: "punch" },
  fruitPunch: { lines: ["Fruit", "Punch"], color: "#c9372a", dark: "#821c14", liquid: "punch" },
  raspberryTea: { lines: ["Raspberry", "Tea"], color: "#9c2b4a", dark: "#5e1429", liquid: "raspberryTea" },
  orangeBase: { lines: ["Orange", "lemon-lime"], color: "#b85a10", dark: "#743405", liquid: "orange" },
} satisfies Record<string, Label>;

export type LabelName = keyof typeof LABELS;
