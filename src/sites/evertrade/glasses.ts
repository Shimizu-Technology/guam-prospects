/** Sketches of glass shapes, sized by ounces. They show the kind of glass, not the maker's pattern. */
type Shape = "shot" | "rocks" | "nob" | "highball" | "facet" | "pint" | "mug" | "goblet" | "wine" | "brandy" | "flute" | "coupe" | "cocktail" | "pilsner" | "squall";

interface Form {
  /** Ounces the numbers below are drawn at. */
  oz: number;
  top: number;
  bottom: number;
  height: number;
}
const FORMS: Record<Shape, Form> = {
  shot: { oz: 2, top: 50, bottom: 38, height: 62 },
  rocks: { oz: 9, top: 86, bottom: 72, height: 90 },
  nob: { oz: 7.75, top: 84, bottom: 74, height: 84 },
  highball: { oz: 9, top: 66, bottom: 56, height: 124 },
  facet: { oz: 16, top: 90, bottom: 62, height: 148 },
  pint: { oz: 16, top: 88, bottom: 60, height: 149 },
  mug: { oz: 12, top: 78, bottom: 82, height: 112 },
  goblet: { oz: 10.5, top: 72, bottom: 70, height: 156 },
  wine: { oz: 16, top: 66, bottom: 76, height: 206 },
  brandy: { oz: 9, top: 56, bottom: 62, height: 112 },
  flute: { oz: 8, top: 50, bottom: 68, height: 222 },
  coupe: { oz: 5.5, top: 94, bottom: 68, height: 120 },
  cocktail: { oz: 6, top: 100, bottom: 72, height: 158 },
  pilsner: { oz: 12, top: 76, bottom: 64, height: 186 },
  squall: { oz: 15, top: 78, bottom: 70, height: 190 },
};

/** Item id in data/items.json, the sketch, and its ounces. */
export const GLASSES: [id: number, shape: Shape, oz: number | null][] = [
  [281, "shot", 1],
  [290, "shot", 2],
  [314, "shot", 2],
  [286, "highball", 5],
  [294, "coupe", 5.5],
  [287, "highball", 6],
  [307, "cocktail", 6],
  [300, "wine", 6.5],
  [279, "nob", 7.75],
  [299, "rocks", 7.75],
  [280, "highball", 8],
  [292, "highball", 8],
  [309, "flute", 8],
  [302, "highball", 9],
  [303, "rocks", 9],
  [301, "brandy", 9],
  [306, "goblet", 10],
  [289, "rocks", 10.25],
  [288, "goblet", 10.5],
  [283, "highball", 12],
  [293, "rocks", 12],
  [295, "mug", 12],
  [297, "highball", 12],
  [313, "pilsner", 12],
  [282, "highball", 12.5],
  [298, "highball", 14],
  [305, "highball", 14.5],
  [296, "squall", 15],
  [285, "facet", 16],
  [304, "pint", 16],
  [308, "mug", 16],
  [310, "wine", 16],
  [315, "wine", 16],
  [312, "mug", 21],
  [284, "mug", 34],
  [311, "goblet", null],
];

export interface Sketch {
  width: number;
  height: number;
  /** The outside, then the lines on it. Drawn with 0,0 at the left of the table line, y up negative. */
  body: string;
  lines: string;
  handle?: string;
  /** Stem and foot. */
  stand?: string;
  shine: string;
  /** The thick glass at the bottom. */
  heavy: string;
  /** The inside of the rim. */
  rim: string;
}

export function sketch(shape: Shape, oz: number | null): Sketch {
  const form = FORMS[shape];
  const k = Math.cbrt((oz ?? 12) / form.oz);
  const slim = shape === "highball" && (oz ?? 0) >= 12 ? 1.09 : 1;
  const t = (form.top * k) / slim;
  const b = (form.bottom * k) / slim;
  const h = form.height * k * slim * slim;
  const w = Math.max(t, b, shape === "goblet" ? 86 * k : shape === "wine" ? 92 * k : shape === "brandy" ? 88 * k : 0);
  const c = w / 2;
  const n = (v: number) => v.toFixed(1);

  if (["shot", "rocks", "nob", "highball", "facet", "pint"].includes(shape)) {
    const floor = shape === "shot" || shape === "rocks" || shape === "nob" ? h * 0.14 : h * 0.07;
    const at = (y: number) => b / 2 + ((t - b) / 2) * (y / h);
    const body = `M${n(c - t / 2)} ${n(-h)}L${n(c - b / 2)} -3Q${n(c - b / 2)} 0 ${n(c - b / 2 + 3)} 0H${n(c + b / 2 - 3)}Q${n(c + b / 2)} 0 ${n(c + b / 2)} -3L${n(c + t / 2)} ${n(-h)}Z`;
    const heavy = `M${n(c - at(floor) + 2.6)} ${n(-floor)}Q${n(c)} ${n(-floor + 6)} ${n(c + at(floor) - 2.6)} ${n(-floor)}L${n(c + b / 2 - 2)} -2.4H${n(c - b / 2 + 2)}Z`;
    let lines = "";
    if (shape === "facet") {
      const y = h * 0.74;
      lines += `M${n(c - at(y))} ${n(-y)}H${n(c + at(y))}`;
      for (const f of [-0.5, 0, 0.5]) lines += `M${n(c + f * 2 * at(y) * 0.72)} ${n(-y)}L${n(c + f * 2 * at(4) * 0.72)} -5`;
    }
    if (shape === "nob") {
      for (const row of [0.3, 0.5]) for (const f of [-0.62, -0.2, 0.22, 0.64]) {
        const x = c + f * at(h * row);
        const y = -h * row - (row > 0.4 ? 3 : 0);
        lines += `M${n(x - 6)} ${n(y)}a6 5 0 1 0 12 0a6 5 0 1 0 -12 0`;
      }
    }
    if (shape === "shot" && (oz ?? 0) >= 2) lines += `M${n(c - at(h * 0.8))} ${n(-h * 0.8)}H${n(c + at(h * 0.8))}`;
    const shine = `M${n(c - at(h * 0.86) + 8)} ${n(-h * 0.86)}L${n(c - at(h * 0.34) + 8)} ${n(-h * 0.34)}`;
    return { width: w, height: h, body, lines, shine, heavy, rim: `M${n(c - at(h - 3.4))} ${n(-h + 3.4)}H${n(c + at(h - 3.4))}` };
  }

  if (shape === "mug") {
    const body = `M${n(c - t / 2)} ${n(-h)}L${n(c - b / 2)} -4Q${n(c - b / 2)} 0 ${n(c - b / 2 + 4)} 0H${n(c + b / 2 - 4)}Q${n(c + b / 2)} 0 ${n(c + b / 2)} -4L${n(c + t / 2)} ${n(-h)}Z`;
    const x = c + b / 2 - 1;
    const handle = `M${n(x - 1)} ${n(-h * 0.8)}H${n(x + h * 0.16)}Q${n(x + h * 0.3)} ${n(-h * 0.8)} ${n(x + h * 0.3)} ${n(-h * 0.62)}V${n(-h * 0.42)}Q${n(x + h * 0.3)} ${n(-h * 0.2)} ${n(x + h * 0.12)} ${n(-h * 0.2)}H${n(x)}`;
    const heavy = `M${n(c - b / 2 + 2.6)} ${n(-h * 0.12)}Q${n(c)} ${n(-h * 0.07)} ${n(c + b / 2 - 2.6)} ${n(-h * 0.12)}V-2.4H${n(c - b / 2 + 2.6)}Z`;
    let lines = "";
    for (const f of [-0.56, -0.2, 0.2, 0.56]) lines += `M${n(c + (f * t) / 2)} ${n(-h * 0.72)}L${n(c + (f * b) / 2)} ${n(-h * 0.18)}`;
    return { width: w + h * 0.3, height: h, body, lines, handle, heavy, rim: `M${n(c - t / 2)} ${n(-h + 3.4)}H${n(c + t / 2)}`, shine: `M${n(c - t / 2 + 8)} ${n(-h * 0.88)}L${n(c - b / 2 + 8)} ${n(-h * 0.24)}` };
  }

  // Footed glasses: a bowl, a stem and a foot.
  const stem: Record<string, number> = { goblet: 0.3, wine: 0.42, brandy: 0.2, flute: 0.34, coupe: 0.52, cocktail: 0.5, pilsner: 0.1, squall: 0.14 };
  const s = h * (stem[shape] ?? 0.3);
  const foot = b / 2;
  const top = t / 2;
  // Half-width and height of the rim, the two curve handles and the point where the bowl meets the stem.
  const bowls: Record<string, [number, number][]> = {
    cocktail: [[top, h], [top * 0.68, h - (h - s) * 0.33], [top * 0.34, h - (h - s) * 0.67], [3, s]],
    coupe: [[top, h], [top, h * 0.7], [top * 0.5, s + 2], [3, s]],
    flute: [[top * 0.92, h], [top * 1.12, h * 0.72], [top * 0.7, s + 14], [3, s]],
    pilsner: [[top, h], [top * 0.92, h * 0.6], [top * 0.42, h * 0.3], [9, s]],
    squall: [[top, h], [top * 0.62, h * 0.7], [top * 1.28, h * 0.44], [7, s]],
  };
  const bowl = bowls[shape] ?? [[top, h], [c * 1.12, h - (h - s) * 0.55], [c * 0.9, s + 1], [4, s]];
  const side = (d: 1 | -1) => bowl.map(([x, y]) => `${n(c + d * x)} ${n(-y)}`);
  const left = side(-1);
  const right = side(1).reverse();
  const body = `M${left[0]}C${left.slice(1).join(" ")}L${right[0]}C${right.slice(1).join(" ")}Z`;
  const w2 = shape === "pilsner" ? 9 : shape === "squall" ? 7 : shape === "goblet" ? 4 : 3;
  const stand =
    `M${n(c - w2)} ${n(-s)}Q${n(c - 2.6)} ${n(-s * 0.45)} ${n(c - 5)} -5Q${n(c - foot * 0.6)} -3 ${n(c - foot)} -1.4V0H${n(c + foot)}V-1.4Q${n(c + foot * 0.6)} -3 ${n(c + 5)} -5Q${n(c + 2.6)} ${n(-s * 0.45)} ${n(c + w2)} ${n(-s)}Z`;
  const slant = shape === "cocktail" ? 0.3 : shape === "coupe" ? 0.08 : shape === "squall" || shape === "pilsner" ? 0.12 : 0;
  const shine = `M${n(c - top * 0.74)} ${n(-h + 9)}L${n(c - top * (0.74 - slant))} ${n(-h + (h - s) * 0.42)}`;
  const lean = (bowl[0]![0] - bowl[1]![0]) / Math.max(1, bowl[0]![1] - bowl[1]![1]);
  const lip = bowl[0]![0] - Math.max(-0.4, lean) * 3.4;
  const heavy = `M${n(c - foot)} -1.4H${n(c + foot)}V0H${n(c - foot)}Z`;
  return { width: w, height: h, body, lines: "", stand, shine, heavy, rim: `M${n(c - lip)} ${n(-h + 3.4)}H${n(c + lip)}` };
}
