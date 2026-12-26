import data from "./board.json";

/**
 * One long board with photos of real bread set on it (see the vault's render folder), drawn square on, so
 * sliding along it is a plain move of one strip. Everything here is in loaf units: 1 is the height
 * of a slice. x runs right, and heights in the JSON run up.
 */
type Kind = "wide" | "tall";
interface Board {
  dir: number[];
  tiles: number[][];
  bread: { x: number[]; y: number[]; from: number; top: number[] }[];
}
const BOARDS: Record<Kind, Board> = data;

export const LAST = data.tall.bread.length - 1;
export interface Size {
  w: number;
  h: number;
}
/** A line of text over the picture, in pixels from the picture's top left. */
export interface Line {
  right: number;
  bottom: number;
}

export const kindFor = ({ w, h }: Size): Kind => (w / h > 1.25 ? "wide" : "tall");

/** CSS pixels to a loaf unit. On a phone the whole uncut loaf fits across. */
export const unit = (size: Size) => (kindFor(size) === "wide" ? Math.min(size.h / 2.75, size.w / 5) : Math.min(size.w / 3.3, size.h / 3));

/**
 * The pictures the strip is made of, in pixels. `stop` is the bread each one shows, or -1 for plain
 * board. Neighbors share a few pixels where their shadows cross-fade, so each picture is set on
 * whole pixels and made to end exactly where the overlap does.
 */
export const tilesOf = (kind: Kind, u: number) => {
  const { tiles, bread } = BOARDS[kind];
  const ends = (tiles.length - bread.length) / 2;
  return tiles.map(([a, b, lo, hi], i) => {
    const next = tiles[i + 1]?.[0];
    const left = Math.round(a! * u);
    const right = next === undefined ? Math.round(b! * u) : Math.round(next * u) + Math.round((b! - next) * u);
    return { name: `${kind}-${i}`, stop: i - ends, left, top: Math.round(-hi! * u), width: right - left, height: (hi! - lo!) * u };
  });
};

const GAP = 10;

/**
 * Where the strip sits when the view is `at` a point along the breads. Wherever bread would pass
 * behind the words, the whole board drops just enough to stay below them, easing off to the sides
 * so the drop is never sudden.
 */
export function anchor(at: number, size: Size, lines: Line[]) {
  const kind = kindFor(size);
  const { dir, bread } = BOARDS[kind];
  const u = unit(size);
  const middle = size.w * (kind === "wide" ? 0.62 : 0.5);
  // A bread too long for a phone keeps its first slice whole and runs off the other side.
  const centers = bread.map(({ x: [a, b] }) => Math.min((a! + b!) / 2, kind === "tall" ? a! + (middle - 10) / u : Infinity));
  const i = Math.min(LAST - 1, Math.max(0, Math.floor(at)));
  const along = centers[i]! + (centers[i + 1]! - centers[i]!) * (at - i);
  const x = middle - along * u;
  const y = size.h - (kind === "wide" ? 0.86 : 0.76) * u + along * (dir[1]! / dir[0]!) * u;
  let drop = 0;
  for (const { from, top } of bread) {
    for (let k = 0; k < top.length; k++) {
      const px = x + (from + k * 0.1) * u;
      if (px < -u || px > size.w + u) continue;
      const py = y - top[k]! * u;
      for (const { right, bottom } of lines) {
        const aside = Math.max(0, px - right - GAP) + Math.max(0, -px);
        drop = Math.max(drop, bottom + GAP - aside * 1.15 - py);
      }
    }
  }
  return { x, y: y + drop };
}

/** The same place as text, for the first paint. */
export const layout = (at: number, view: { size: Size; lines: Line[] }) => {
  const { x, y } = anchor(at, view.size, view.lines);
  return `${x.toFixed(2)}px, ${y.toFixed(2)}px`;
};
