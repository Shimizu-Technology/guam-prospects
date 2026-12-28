import type { Piece } from "./pieces";

export interface Metrics {
  /** Height of one row, and of the water in it, where the names are. */
  row: number;
  sea: number;
  /** Height and length of the standing wave, and how far a finger lifts it. */
  rise: number;
  length: number;
  lift: number;
  pad: number;
  /** Width of a character in the line under the name. */
  char: number;
}

export function metricsFor(width: number): Metrics {
  if (width < 600) return { row: 172, sea: 67, rise: 8, length: 300, lift: 16, pad: 11, char: 7 };
  if (width < 1000) return { row: 228, sea: 84, rise: 11, length: 460, lift: 22, pad: 15, char: 7.9 };
  return { row: Math.round(Math.min(340, Math.max(244, width * 0.192))), sea: 90, rise: 15, length: 640, lift: 28, pad: 18, char: 7.9 };
}

export interface Place {
  x: number;
  row: number;
  width: number;
  /** The drawing, inside its place. */
  art: { width: number; height: number; left: number };
}

/** Side room for a drawing to tilt in, as a share of its height. */
const TIP = 0.1;

/** Still water, measured from the top of a row. */
export const lineOf = (m: Metrics) => m.row - m.sea;

/**
 * Lays the pieces out like bricks: each as wide as its drawing asks for, every row filled to both
 * edges, and breaks put where the rows need the least stretching.
 */
export function layOut(pieces: readonly Piece[], width: number, m: Metrics): { places: Place[]; rows: number } {
  const tall = lineOf(m) - m.lift * 0.55;
  const above = (p: Piece) => tall / (1 - Math.max(p.sink, 0) + Math.max(-p.sink, 0));
  /** The words on one line, unless that's half the screen. */
  const needed = pieces.map((p) => Math.min(Math.max(p.kind.length, p.label.length * 1.2) * m.char + 2 * m.pad, width * 0.5));
  const natural = pieces.map((p, i) => Math.min(width, Math.max(above(p) * (p.ratio + TIP) + 1.4 * m.pad, needed[i]!)));
  const n = pieces.length;
  const best = [0, ...Array<number>(n).fill(Infinity)];
  const from = Array<number>(n + 1).fill(0);
  for (let end = 1; end <= n; end += 1) {
    let sum = 0;
    let words = 0;
    for (let start = end - 1; start >= 0; start -= 1) {
      sum += natural[start]!;
      words += needed[start]!;
      // A crowded row looks worse than an airy one.
      const strain = Math.log(sum / width);
      const cost = best[start]! + (strain > 0 ? 6 : 1) * strain * strain + (words > width ? 9 : 0);
      if (cost < best[end]!) {
        best[end] = cost;
        from[end] = start;
      }
      if (sum > width * 2) break;
    }
  }
  const breaks: [number, number][] = [];
  for (let end = n; end > 0; end = from[end]!) breaks.unshift([from[end]!, end]);

  const places: Place[] = [];
  breaks.forEach(([start, end], row) => {
    // A row with room to spare shares it out. A tight one takes it from the drawings, never the words.
    const total = (list: number[]) => list.slice(start, end).reduce((a, b) => a + b, 0);
    const [asked, words] = [total(natural), total(needed)];
    const give = asked > width && asked > words && words <= width ? (width - words) / (asked - words) : null;
    const wide = natural.map((n, i) => (give === null ? n : needed[i]! + (n - needed[i]!) * give));
    const sum = total(wide);
    let run = 0;
    for (let i = start; i < end; i += 1) {
      const x = Math.round((run / sum) * width);
      run += wide[i]!;
      const w = Math.round((run / sum) * width) - x;
      const p = pieces[i]!;
      const height = Math.min(above(p), (w - m.pad) / (p.ratio + TIP));
      places.push({ x, row, width: w, art: { width: height * p.ratio, height, left: (w - height * p.ratio) / 2 } });
    }
  });
  return { places, rows: breaks.length };
}
