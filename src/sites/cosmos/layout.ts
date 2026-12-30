import type { Size } from "./sizes";

export interface Spot {
  x: number;
  y: number;
  scale: number;
}

export interface Arrangement {
  spots: Map<string, Spot>;
  /** Where the feet of each row stand. */
  floors: number[];
  height: number;
}
type SizeOf = (id: string) => Size;

/** From the feet of one row to the air of the next: the shelf's front edge and its shadow. */
const LIP = 17;
/** Over the tallest pack of a row. */
const AIR = 11;
/** Between two packs, in the wall's own unit. */
const GAP = 8;
/** Taller than this and it stands on a tall shelf. Bars, jars and boxes of soap get lower ones, as in a store. */
const TALL = 131;

/** The least a thumb can hit. */
export const THUMB = 44;
/** Room over the first shelf for a line of words. */
export const SAY = 34;
/** A phone held sideways hasn't got it. */
export const roomToSay = (height: number) => height >= 200;
/** Height of the "Show all" strip under a phone's first shelves. */
export const STRIP = 54;
/** Clear of the edge of the screen. A phone's own gap is enough. */
const side = (width: number) => (width < 760 ? 4 : 24);

/** Every pack at one scale, so they're true to each other. A slim one still gets a thumb's width of shelf. */
const takes = (size: SizeOf, id: string, scale: number) => Math.max(size(id).w * scale, THUMB);
const across = (size: SizeOf, ids: string[], scale: number) => ids.reduce((sum, id) => sum + takes(size, id, scale) + GAP * scale, GAP * scale);

/** Split packs into `count` rows of near-equal width without changing their order. */
function split(size: SizeOf, ids: string[], count: number, scale: number): string[][] {
  const widths = ids.map((id) => takes(size, id, scale) + GAP * scale);
  const ideal = widths.reduce((a, b) => a + b, 0) / count;
  const known = new Map<string, { cost: number; start: number }>();

  function cheapest(end: number, rows: number): { cost: number; start: number } {
    if (rows === 0) return { cost: end === 0 ? 0 : Infinity, start: 0 };
    const key = `${rows}:${end}`;
    const found = known.get(key);
    if (found) return found;
    let best = { cost: Infinity, start: end };
    let sum = 0;
    for (let start = end - 1; start >= rows - 1; start -= 1) {
      sum += widths[start] ?? 0;
      const cost = cheapest(start, rows - 1).cost + (sum - ideal) ** 2;
      if (cost < best.cost) best = { cost, start };
    }
    known.set(key, best);
    return best;
  }

  const result: string[][] = [];
  for (let rows = count, end = ids.length; rows > 0; rows -= 1) {
    const { start } = cheapest(end, rows);
    result.unshift(ids.slice(start, end));
    end = start;
  }
  return result;
}
/** As few rows as hold them all. */
function rowsOf(size: SizeOf, ids: string[], scale: number, width: number): string[][] {
  if (ids.length === 0) return [];
  for (let count = Math.max(1, Math.ceil(across(size, ids, scale) / width)); count < ids.length; count += 1) {
    const rows = split(size, ids, count, scale);
    if (rows.every((row) => across(size, row, scale) <= width)) return rows;
  }
  return ids.map((id) => [id]);
}
/** A tall shelf, a low one, a tall one, the way a store hangs them. */
function shelve(size: SizeOf, ids: string[], scale: number, width: number): string[][] {
  const tall = rowsOf(size, ids.filter((id) => size(id).h >= TALL), scale, width);
  const low = rowsOf(size, ids.filter((id) => size(id).h < TALL), scale, width);
  const rows: string[][] = [];
  for (let i = 0; i < Math.max(tall.length, low.length); i += 1) rows.push(...[tall[i], low[i]].filter((row) => row !== undefined));
  return rows;
}

const tallest = (size: SizeOf, row: string[]) => Math.max(...row.map((id) => size(id).h));
const heightOf = (size: SizeOf, rows: string[][], scale: number) => rows.reduce((sum, row) => sum + tallest(size, row) * scale + AIR + LIP, 0);

/** Stand each row on its shelf, spread over the width. `spare` is height left over, shared between them. */
function stand(size: SizeOf, rows: string[][], scale: number, full: number, top: number, spare = 0): Arrangement {
  const edge = side(full);
  const width = full - edge * 2;
  const spots = new Map<string, Spot>();
  const floors: number[] = [];
  let y = top;
  for (const row of rows) {
    const floor = y + spare / rows.length + AIR + tallest(size, row) * scale;
    const used = row.reduce((sum, id) => sum + takes(size, id, scale), 0);
    const between = Math.min((width - used) / (row.length + 1), 46);
    let x = edge + (width - used - between * (row.length - 1)) / 2;
    for (const id of row) {
      const { w, h } = size(id);
      spots.set(id, { x: x + (takes(size, id, scale) - w * scale) / 2, y: floor - h * scale, scale });
      x += takes(size, id, scale) + between;
    }
    floors.push(floor);
    y = floor + LIP;
  }
  return { spots, floors, height: y };
}

export interface Walls {
  /** Left to right and top to bottom with every shelf open, which is also the order for a keyboard. */
  order: string[];
  front: Arrangement;
  open: Arrangement;
  /** Not every name fits on the first screen, so the first shelves show and the rest are a tap away. */
  short: boolean;
  /** Where the packs that aren't on the first shelves wait: past the edge of the screen, as they'd be if you stood closer. */
  aside: Map<string, Spot>;
}

/** What the shelves can't be shorter than at this scale, worked out without filling them. */
function atLeast(size: SizeOf, ids: string[], scale: number, width: number): number {
  let sum = 0;
  for (const group of [ids.filter((id) => size(id).h >= TALL), ids.filter((id) => size(id).h < TALL)]) {
    if (group.length === 0) continue;
    const heights = group.map((id) => size(id).h);
    const rows = Math.max(1, Math.ceil(across(size, group, scale) / width));
    sum += (Math.max(...heights) + (rows - 1) * Math.min(...heights)) * scale + rows * (AIR + LIP);
  }
  return sum;
}

/** The counter grows and shrinks a line as answers come and go, and the shelves behind it go back to the same places. */
const built = new Map<string, Walls>();
export function buildWalls(ids: string[], full: number, height: number, size: SizeOf): Walls {
  const key = `${full}|${height}`;
  let walls = built.get(key);
  if (!walls) {
    walls = build(ids, full, height, size);
    if (built.size > 40) built.clear();
    built.set(key, walls);
  }
  return walls;
}

/** The whole wall, on the first screen when there's room for it at a size worth looking at. */
function build(ids: string[], full: number, height: number, size: SizeOf): Walls {
  const say = roomToSay(height) ? SAY : 4;
  const width = full - side(full) * 2;
  const least = full < 760 ? 0.6 : 0.54;
  for (let scale = 1.7; scale >= least; scale -= 0.01) {
    if (atLeast(size, ids, scale, width) > height - say) continue;
    const rows = shelve(size, ids, scale, width);
    const left = height - say - heightOf(size, rows, scale);
    if (left < 0) continue;
    const all = stand(size, rows, scale, full, say, Math.min(left, 14 * rows.length));
    return { order: rows.flat(), front: all, open: { ...all, height: Math.max(all.height, height) }, short: false, aside: new Map() };
  }

  // Close up: the first shelves, as large as the screen lets them stand.
  const space = height - STRIP - say;
  // A build without the photos stands name tags on the shelves, and more of those fit.
  const tags = ids.every((id) => size(id).h < TALL);
  const near = (count: number) => {
    // Step back a little and there's more of each shelf, and more shelves.
    const guess = (space / count - AIR - LIP) / (tags ? 90 : 165);
    const far = Math.min(full < 760 ? 0.68 : 0.95, Math.max(0.58, guess * 0.8));
    const rows = shelve(size, ids, far, width);
    const first = (scale: number) =>
      rows.slice(0, count).map((row) => {
        let n = row.length;
        while (n > 1 && across(size, row.slice(0, n), scale) > width) n -= 1;
        return row.slice(0, n);
      });
    let scale = 1.5;
    while (scale > 0.4 && heightOf(size, first(scale), scale) > space) scale -= 0.01;
    return { rows, far, scale, first: first(scale) };
  };
  const most = Math.max(1, Math.round(space / (tags ? 84 : 150)));
  let count = most;
  let close = near(count);
  while (count > 1 && close.scale < 0.6) close = near((count -= 1));
  const { rows, far, scale, first } = close;
  const front = stand(size, first, scale, full, say, Math.max(0, space - heightOf(size, first, scale)));
  const open = stand(size, rows, far, full, say);

  const zoom = scale / far;
  const aside = new Map<string, Spot>();
  rows.forEach((row, i) => {
    const shown = first[i]?.length ?? 0;
    const start = i < count && row[shown] ? open.spots.get(row[shown])!.x : 0;
    row.slice(shown).forEach((id) => {
      const at = open.spots.get(id)!;
      const h = size(id).h;
      aside.set(id, i < count ? { x: full + 10 + (at.x - start) * zoom, y: front.floors[i]! - h * scale, scale } : { x: full / 2 + (at.x - full / 2) * zoom, y: front.height + (at.y - (open.floors[count - 1]! + LIP)) * zoom, scale });
    });
  });
  return { order: rows.flat(), front: { ...front, height: say + space + STRIP }, open: { ...open, height: open.height + STRIP }, short: true, aside };
}

/** The packs left after a search, as large as the space allows. */
export function gather(ids: string[], full: number, height: number, size: SizeOf): Arrangement {
  const edge = side(full);
  const width = full - edge * 2;
  const top = 12;
  let best: { scale: number; rows: string[][] } | undefined;
  // On a phone the names stay large enough to read, and the wall scrolls instead.
  const least = full < 760 ? 0.62 : 0.5;
  for (let scale = 1.9; scale >= least && !best; scale -= 0.02) {
    const rows = rowsOf(size, ids, scale, width);
    if (rows.every((row) => across(size, row, scale) <= width) && heightOf(size, rows, scale) + top <= height) best = { scale, rows };
  }
  best ??= { scale: least, rows: rowsOf(size, ids, least, width) };
  const needs = heightOf(size, best.rows, best.scale) + top;
  // On a phone the wall comes down to its shelves, so there's no empty stretch over two packs.
  const total = full < 760 ? needs : Math.max(height, needs);
  const wall = stand(size, best.rows, best.scale, full, top + total - needs);
  return { ...wall, height: total };
}

/** One pack alone, filling a box and standing on its floor. */
export function alone(id: string, box: { x: number; width: number; floor: number; height: number }, height: number, size: SizeOf, most = 3): Arrangement {
  const pack = size(id);
  const scale = Math.min(box.width / pack.w, box.height / pack.h, most);
  const x = box.x + (box.width - pack.w * scale) / 2;
  return { spots: new Map([[id, { x, y: box.floor - pack.h * scale, scale }]]), floors: [box.floor], height };
}
