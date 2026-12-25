/** Wear in floor paint, laid in the same perspective as the lettering: chips, then scuffs along the way people drive. */

type Point = [x: number, y: number];
export type Quad = number[][];

/** Projective map from the unit square to a patch of floor (far left, far right, near right, near left). */
function project(quad: Quad) {
  const [[x0 = 0, y0 = 0] = [], [x1 = 0, y1 = 0] = [], [x2 = 0, y2 = 0] = [], [x3 = 0, y3 = 0] = []] = quad;
  const [dx1, dx2, sx] = [x1 - x2, x3 - x2, x0 - x1 + x2 - x3];
  const [dy1, dy2, sy] = [y1 - y2, y3 - y2, y0 - y1 + y2 - y3];
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const h = (dx1 * sy - sx * dy1) / det;
  return (u: number, v: number): Point => {
    const w = g * u + h * v + 1;
    return [((x1 - x0 + g * x1) * u + (x3 - x0 + h * x3) * v + x0) / w, ((y1 - y0 + g * y1) * u + (y3 - y0 + h * y3) * v + y0) / w];
  };
}

const made = new Map<string, { chips: string; scuffs: string }>();

/** `long` is how many times wider than deep the patch is, so chips come out the same shape in both directions. */
export function wear(key: string, quad: Quad, long: number) {
  const known = made.get(key);
  if (known) return known;
  const at = project(quad);
  let seed = 7331 + key.length * 977;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const shape = (points: Point[]) => `M${points.map(([x, y]) => at(x / long, y).map((n) => n.toFixed(1)).join(" ")).join("L")}Z`;

  let chips = "";
  for (let i = 0; i < 120 + long * 220; i++) {
    const [x, y] = [next() * long, next()];
    const size = 0.004 + 0.026 * next() ** 5;
    const sides = 8 + Math.floor(next() * 4);
    chips += shape(Array.from({ length: sides }, (_, k): Point => {
      const [turn, r] = [(k / sides) * Math.PI * 2, size * (0.4 + next())];
      return [x + Math.cos(turn) * r, y + Math.sin(turn) * r];
    }));
  }
  let scuffs = "";
  // Two wheel tracks, where the paint goes first, and stray marks between them.
  const tracks = [long * 0.27, long * 0.71];
  for (let i = 0; i < 90 + long * 60; i++) {
    const inTrack = i % 3 !== 0;
    const x = inTrack ? (tracks[i % 2] ?? 0) + (next() - 0.5) * 0.17 : next() * long;
    const [y, reach, wide, lean] = [next() * 1.1 - 0.1, 0.05 + next() * 0.34, 0.003 + next() * 0.009, (next() - 0.5) * (inTrack ? 0.02 : 0.2)];
    scuffs += shape([[x, y], [x + wide, y + reach * 0.4], [x + lean + wide * 0.5, y + reach], [x + lean * 0.5 - wide * 0.6, y + reach * 0.5]]);
  }
  const result = { chips, scuffs };
  made.set(key, result);
  return result;
}
