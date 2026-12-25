import type { LiquidName } from "./liquids";

/** A plain color band with the drink's name in our own type. Never anyone's logo or label art. */
export interface Label {
  lines: string[];
  color: string;
  dark: string;
  /** What is in the bottle, and the color of its cap. */
  liquid: LiquidName;
}

export const LABELS = {
  pepsi: { lines: ["Pepsi"], color: "#1f55d0", dark: "#0e2f86", liquid: "cola" },
  aw: { lines: ["A&W", "root beer"], color: "#a9743a", dark: "#6b431b", liquid: "rootBeer" },
  drPepper: { lines: ["Dr Pepper"], color: "#8c1c22", dark: "#560f14", liquid: "drPepper" },
  dietDrPepper: { lines: ["Diet", "Dr Pepper"], color: "#a5303a", dark: "#641219", liquid: "drPepper" },
  dew: { lines: ["Mtn Dew"], color: "#2f8a17", dark: "#1a560d", liquid: "dew" },
  sevenUp: { lines: ["7UP"], color: "#0f9150", dark: "#065a30", liquid: "lemonLime" },
  orangeCrush: { lines: ["Orange", "Crush"], color: "#e5680c", dark: "#a03f02", liquid: "orange" },
  strawberryCrush: { lines: ["Strawberry", "Crush"], color: "#d9304c", dark: "#93142b", liquid: "punch" },
  hawaiianPunch: { lines: ["Hawaiian", "Punch"], color: "#d8202a", dark: "#8d0d16", liquid: "punch" },
  briskLemon: { lines: ["Brisk", "Lemon"], color: "#c98a04", dark: "#7d5200", liquid: "tea" },
  orangeBase: { lines: ["Orange", "lemon-lime"], color: "#b85a10", dark: "#743405", liquid: "orange" },
} satisfies Record<string, Label>;

export type LabelName = keyof typeof LABELS;
