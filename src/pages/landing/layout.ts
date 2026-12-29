import type { Piece } from "./pieces";

export interface Metrics {
  /** From the top of a row to still water. */
  line: number;
  /** The least water a row has. The names stand in it, and it deepens when they need more. */
  sea: number;
  /** Height and length of the standing wave, and how far a finger lifts it. */
  rise: number;
  length: number;
  lift: number;
  pad: number;
}

export function metricsFor(width: number): Metrics {
  if (width < 600) return { line: 116, sea: 70, rise: 7, length: 300, lift: 14, pad: 11 };
  if (width < 1000) return { line: 156, sea: 84, rise: 10, length: 460, lift: 18, pad: 15 };
  return { line: Math.round(Math.min(262, Math.max(180, width * 0.142))), sea: 88, rise: 13, length: 640, lift: 22, pad: 18 };
}

/** How far the two sines in the wave can take it from still water. */
export const swing = (m: Metrics) => m.rise * 1.35;
/** From still water down to the names, and from the names to the bottom of the row. */
export const wordsTop = (m: Metrics) => swing(m) + 5;
const UNDER = 11;

export interface Row {
  top: number;
  height: number;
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

/** What the page measured: the width of a letter at the size text is shown, and how tall each piece's words came out. */
export interface Type {
  char: number;
  heights: Readonly<Record<string, number>>;
}

/**
 * Lays the pieces out like bricks: each as wide as its drawing asks for, every row filled to both
 * edges, and breaks put where the rows need the least stretching. Large text gets wider bricks and
 * deeper water, down to one brick a row.
 */
export function layOut(pieces: readonly Piece[], room: number, m: Metrics, type: Type): { places: Place[]; rows: Row[]; height: number } {
  // A hidden page measures nothing, and nothing divides by it.
  const width = Math.max(1, room || 0);
  // A crest has to pass under a drawing without pushing it out of the top.
  const tall = m.line - swing(m) - m.lift * 0.7 - 5;
  const above = (p: Piece) => tall / (1 - p.sink);
  const wide = (text: string, name = false) => text.length * type.char * (name ? 1.36 : 1);
  /** No word may be cut. */
  const least = pieces.map((p) => {
    const words = [...p.label.split(/\s+/).map((w) => wide(w, true)), ...`${p.kind} ${p.mark ?? ""} ${p.note ?? ""}`.split(/\s+/).map((w) => wide(w))];
    return Math.min(width, Math.max(...words) + 2 * m.pad);
  });
  /** The words on one line, unless that's half the screen. */
  const needed = pieces.map((p, i) => Math.max(least[i]!, Math.min(Math.max(wide(p.kind), wide(p.label, true)) + 2 * m.pad, width * 0.5)));
  const natural = pieces.map((p, i) => Math.min(width, Math.max(above(p) * (p.ratio + TIP) + 1.4 * m.pad, needed[i]!)));
  const n = pieces.length;
  const best = [0, ...Array<number>(n).fill(Infinity)];
  const from = Array<number>(n + 1).fill(0);
  for (let end = 1; end <= n; end += 1) {
    let sum = 0;
    let words = 0;
    let floor = 0;
    for (let start = end - 1; start >= 0; start -= 1) {
      sum += natural[start]!;
      words += needed[start]!;
      floor += least[start]!;
      if (floor > width && start < end - 1) break;
      // A crowded row looks worse than an airy one.
      const strain = Math.log(sum / width);
      const cost = best[start]! + (strain > 0 ? 6 : 1) * strain * strain + (words > width ? 9 : 0);
      if (cost < best[end]!) {
        best[end] = cost;
        from[end] = start;
      }
    }
  }
  const breaks: [number, number][] = [];
  for (let end = n; end > 0; end = from[end]!) breaks.unshift([from[end]!, end]);

  const places: Place[] = [];
  const rows: Row[] = [];
  let top = 0;
  breaks.forEach(([start, end], row) => {
    const total = (list: number[]) => list.slice(start, end).reduce((a, b) => a + b, 0);
    // A row with room to spare shares it out. A tight one takes it from the drawings first, then lets words wrap.
    const between = (low: number[], high: number[]) => {
      const share = Math.max(0, Math.min(1, (width - total(low)) / (total(high) - total(low) || 1)));
      return low.map((l, i) => l + (high[i]! - l) * share);
    };
    const sizes = total(natural) <= width ? natural : total(needed) <= width ? between(needed, natural) : between(least, needed);
    const sum = total(sizes);
    let run = 0;
    let words = 0;
    for (let i = start; i < end; i += 1) {
      const x = Math.round((run / sum) * width);
      run += sizes[i]!;
      const w = Math.round((run / sum) * width) - x;
      const p = pieces[i]!;
      const height = Math.min(above(p), (w - m.pad) / (p.ratio + TIP));
      words = Math.max(words, type.heights[p.key] ?? 0);
      places.push({ x, row, width: w, art: { width: height * p.ratio, height, left: (w - height * p.ratio) / 2 } });
    }
    const height = m.line + Math.max(m.sea, Math.ceil(wordsTop(m) + words + UNDER));
    rows.push({ top, height });
    top += height;
  });
  return { places, rows, height: top };
}

/** How wide the whole thing should be: all of it, unless there are only a couple to show on a big screen. */
export function spanFor(pieces: readonly Piece[], width: number, m: Metrics): number {
  if (width < 800 || pieces.length > 2) return width;
  const asked = pieces.reduce((sum, p) => sum + Math.max(m.line * (p.ratio + TIP), 230), 0);
  return Math.min(width, Math.round(Math.max(420, asked * 1.35)));
}
