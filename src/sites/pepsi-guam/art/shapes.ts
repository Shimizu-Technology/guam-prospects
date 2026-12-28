import { r1, seeded } from "./draw";

/** How wide a bottle is at each height, from the neck to the foot. All of them are 20 oz and stand 500 tall. */
export type Profile = readonly (readonly [y: number, half: number])[];

export interface Mold {
  profile: Profile;
  /** Rings pressed in around it. */
  grooves: readonly number[];
  /** Pressed in down its length: over the shoulder, or in the grip under the band. */
  flutes?: { from: number; to: number; at: readonly number[] };
  cap: { half: number; top: number; ribs: number; collar: number };
  /** Where the drink stands in the neck. */
  fill: number;
}

export const MOLDS = {
  /** A long curve down to a low, round shoulder, a deep waist and a full foot. */
  curved: {
    profile: [[46, 19], [70, 19], [94, 23], [126, 34], [160, 49], [194, 61], [220, 66], [236, 65], [250, 57], [264, 54], [350, 54], [364, 57], [388, 65], [412, 67], [448, 66], [470, 62], [490, 50]],
    grooves: [222, 404],
    cap: { half: 26, top: 12, ribs: 11, collar: 27 },
    fill: 82,
  },
  /** High, square shoulders and straight sides, pulled in only at the grip, which is fluted. */
  square: {
    profile: [[46, 19], [66, 19], [74, 25], [84, 44], [98, 58], [118, 65], [150, 66], [240, 66], [250, 64], [262, 63], [350, 63], [362, 62], [380, 55], [396, 52], [436, 52], [450, 56], [464, 65], [480, 64], [490, 56]],
    grooves: [136, 150, 164],
    flutes: { from: 384, to: 450, at: [-0.78, -0.5, -0.17, 0.17, 0.5, 0.78] },
    cap: { half: 25, top: 18, ribs: 15, collar: 29 },
    fill: 74,
  },
  /** Straight slopes from the neck, cut in panels like an old soda-shop bottle. */
  sloped: {
    profile: [[46, 21], [78, 23], [112, 32], [150, 43], [188, 54], [214, 63], [228, 67], [242, 67], [252, 61], [262, 59], [350, 59], [364, 59], [400, 61], [440, 64], [468, 67], [482, 65], [490, 58]],
    grooves: [235, 456],
    flutes: { from: 92, to: 208, at: [-0.7, -0.32, 0.08, 0.46, 0.8] },
    cap: { half: 27, top: 8, ribs: 9, collar: 28 },
    fill: 94,
  },
} satisfies Record<string, Mold>;
export type MoldName = keyof typeof MOLDS;

/** Half its width at any height, eased between the points so no corner shows. */
export function halfAt(profile: Profile, y: number): number {
  const i = Math.max(1, profile.findIndex(([at]) => at >= y));
  const [[y0, h0], [y1, h1]] = [profile[i - 1]!, profile[i]!];
  const slope = (a: number, b: number) => (a < 0 || b >= profile.length ? 0 : (profile[b]![1] - profile[a]![1]) / (profile[b]![0] - profile[a]![0]));
  const d = y1 - y0;
  const t = Math.min(1, Math.max(0, (y - y0) / d));
  // Flat runs stay flat.
  const m0 = h0 === h1 ? 0 : slope(i - 2, i) * d;
  const m1 = h0 === h1 ? 0 : slope(i - 1, i + 1) * d;
  return (2 * t ** 3 - 3 * t ** 2 + 1) * h0 + (t ** 3 - 2 * t ** 2 + t) * m0 + (-2 * t ** 3 + 3 * t ** 2) * h1 + (t ** 3 - t ** 2) * m1;
}

const heights = (from: number, to: number) => Array.from({ length: Math.max(2, Math.ceil((to - from) / 5) + 1) }, (_, i, all = Math.max(1, Math.ceil((to - from) / 5))) => from + ((to - from) * i) / all);
const line = (points: [number, number][]) => points.map(([x, y]) => `${r1(x)} ${r1(y)}`).join("L");

/** A strip down the side of it, from one part of its width to another. -1 is the left edge and 1 the right. */
export function strip(profile: Profile, from: number, to: number, left: number, right: number): string {
  const ys = heights(from, to);
  return `M${line([...ys.map((y): [number, number] => [75 + halfAt(profile, y) * left, y]), ...ys.reverse().map((y): [number, number] => [75 + halfAt(profile, y) * right, y])])}Z`;
}
/** One line down it, at a part of its width. */
export const seam = (profile: Profile, from: number, to: number, at: number) => `M${line(heights(from, to).map((y) => [75 + halfAt(profile, y) * at, y]))}`;

/** The five feet it stands on, closing the outline from `from` down. */
export function outline(profile: Profile, from: number): string {
  const ys = heights(from, 490);
  const side = (sign: 1 | -1, list: number[]) => line(list.map((y) => [75 + sign * halfAt(profile, y), y]));
  return `M${side(1, ys)}Q120 498 106 490Q96 484 86 492Q75 499 64 492Q54 484 44 490Q30 498 ${r1(75 - halfAt(profile, 490))} 490L${side(-1, [...ys].reverse())}Z`;
}

export interface Wet {
  /** The dark line over each drop. */
  shade: string;
  body: string;
  /** Light gathered in the bottom of it. */
  glow: string;
  spark: string;
  /** Drops that have run, and wiped the mist off behind them. */
  runs: string;
}

const drop = (x: number, y: number, rx: number, ry: number) => `M${r1(x - rx)} ${r1(y)}a${r1(rx)} ${r1(ry)} 0 1 0 ${r1(rx * 2)} 0a${r1(rx)} ${r1(ry)} 0 1 0 ${r1(-rx * 2)} 0Z`;

/** Water on something cold. Every bottle and can gets its own, so no two in a row are the same. */
export function wet(seed: number, many: number, from: number, to: number, half: (y: number) => number, clear: (y: number) => boolean = () => true): Wet {
  const rand = seeded(seed);
  const out: Wet = { shade: "", body: "", glow: "", spark: "", runs: "" };
  for (let i = 0; i < many; i += 1) {
    const y = from + (to - from) * rand() ** 0.8;
    const across = (rand() * 2 - 1) * 0.93;
    const r = 0.9 + rand() ** 2.7 * 5;
    const ran = rand();
    if (!clear(y)) continue;
    const x = 75 + across * half(y);
    // Drops narrow as the side turns away from you.
    const rx = r * (1 - across ** 2 * 0.45);
    const ry = r * (1.05 + rand() * 0.4);
    out.body += drop(x, y, rx, ry);
    if (r > 1.7) {
      out.shade += `M${r1(x - rx)} ${r1(y - ry * 0.1)}a${r1(rx)} ${r1(ry)} 0 0 1 ${r1(rx * 2)} 0`;
      out.glow += `M${r1(x - rx * 0.72)} ${r1(y + ry * 0.3)}q${r1(rx * 0.72)} ${r1(ry * 0.95)} ${r1(rx * 1.44)} 0q${r1(-rx * 0.72)} ${r1(ry * 0.4)} ${r1(-rx * 1.44)} 0Z`;
      out.spark += drop(x - rx * 0.32, y - ry * 0.38, rx * 0.24, ry * 0.24);
    }
    if (r > 2.9 && ran > 0.45) out.runs += `M${r1(x)} ${r1(y - ry)}q${r1(rand() * 3 - 1.5)} ${r1(-10 - rand() * 14)} ${r1(rand() * 2 - 1)} ${r1(-24 - rand() * 26)}`;
  }
  return out;
}
