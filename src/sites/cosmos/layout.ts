import { sizeOf } from "./sizes";

export interface Spot {
  x: number;
  y: number;
  scale: number;
}

export interface Arrangement {
  spots: Map<string, Spot>;
  /** Where each row of packs stands. */
  floors: number[];
  height: number;
}

const LEDGE = 9;
const HEADROOM = 200;

const span = (ids: string[], gap: number) => ids.reduce((sum, id) => sum + sizeOf(id).w + gap, gap);

/** Split packs into `count` rows of near-equal width without changing their order. */
function split(ids: string[], count: number, gap: number): string[][] {
  const widths = ids.map((id) => sizeOf(id).w + gap);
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

/** The full wall: rows run edge to edge, each scaled to the width it has. */
export function stockWall(ids: string[], width: number): Arrangement {
  const gap = 13;
  // Three rows on a computer, so every name is on the first screen. A phone gets a taller, tighter wall.
  const rowHeight = width < 760 ? 138 : 175;
  const count = width >= 1100 ? 3 : Math.max(3, Math.round((span(ids, gap) * (rowHeight / HEADROOM)) / width));
  const spots = new Map<string, Spot>();
  const floors: number[] = [];
  let y = 14;
  for (const row of split(ids, count, gap)) {
    const scale = width / span(row, gap);
    const floor = y + HEADROOM * scale;
    let x = gap * scale;
    for (const id of row) {
      spots.set(id, { x, y: floor - sizeOf(id).h * scale, scale });
      x += (sizeOf(id).w + gap) * scale;
    }
    floors.push(floor);
    y = floor + LEDGE + 6;
  }
  return { spots, floors, height: y - LEDGE - 6 };
}

/** Height of the "Show all" strip under a phone's first shelves. */
export const STRIP = 54;

/** A first screen too short for every name: as many as fill it, on whole shelves, the last one standing on the strip. */
export function frontWall(ids: string[], width: number, height: number): Arrangement {
  const gap = 13;
  const count = Math.max(1, Math.round((height - STRIP - LEDGE) / (width < 760 ? 146 : 165)));
  const space = height - STRIP - LEDGE - 10 - (count - 1) * (LEDGE + 6);
  let rows = split(ids.slice(0, count * 2), count, gap);
  let spare = 0;
  let best = Infinity;
  for (let n = count * 2; n < ids.length; n += 1) {
    const tried = split(ids.slice(0, n), count, gap);
    const tall = tried.map((row) => (HEADROOM * width) / span(row, gap));
    const left = space - tall.reduce((a, b) => a + b, 0);
    // Fill the space, on shelves of much the same height: three big packs under five small ones looks like a mistake.
    const cost = left + 400 * Math.max(0, Math.max(...tall) / Math.min(...tall) - 1.15);
    if (left >= 0 && cost < best) {
      best = cost;
      rows = tried;
      spare = left / count;
    }
  }
  const spots = new Map<string, Spot>();
  const floors: number[] = [];
  let y = 10;
  for (const row of rows) {
    const scale = Math.min(width / span(row, gap), space / count / HEADROOM + 0.12);
    const floor = y + spare + HEADROOM * (width / span(row, gap));
    // A shelf that would come out too tall keeps its size and spreads out instead.
    const between = (width - row.reduce((sum, id) => sum + sizeOf(id).w * scale, 0)) / (row.length + 1);
    let x = between;
    for (const id of row) {
      spots.set(id, { x, y: floor - sizeOf(id).h * scale, scale });
      x += sizeOf(id).w * scale + between;
    }
    floors.push(floor);
    y = floor + LEDGE + 6;
  }
  return { spots, floors, height: (floors[floors.length - 1] ?? 0) + LEDGE + STRIP };
}

/** The packs left after a search, as large as the space allows, standing on the counter. */
export function gather(ids: string[], width: number, height: number): Arrangement {
  const gap = 22;
  let best = { scale: 0, rows: [ids] };
  for (let count = 1; count <= Math.min(ids.length, 10); count += 1) {
    const rows = split(ids, count, gap);
    const widest = Math.max(...rows.map((row) => span(row, gap)));
    const scale = Math.min(width / widest, (height - 24) / (count * (HEADROOM + 14)), 2.1);
    if (scale > best.scale) best = { scale, rows };
  }
  // A phone keeps names readable and lets the wall scroll instead.
  const scale = Math.max(best.scale, Math.min(0.5, width / Math.max(...best.rows.map((row) => span(row, gap)))));
  const step = (HEADROOM + 14) * scale;
  const total = Math.max(height, step * best.rows.length + 24);
  const spots = new Map<string, Spot>();
  const floors: number[] = [];
  best.rows.forEach((row, i) => {
    const floor = total - step * (best.rows.length - 1 - i);
    let x = (width - span(row, gap) * scale) / 2 + gap * scale;
    for (const id of row) {
      spots.set(id, { x, y: floor - sizeOf(id).h * scale, scale });
      x += (sizeOf(id).w + gap) * scale;
    }
    floors.push(floor);
  });
  return { spots, floors, height: total };
}

/** One pack alone, filling a box and standing on its floor. */
export function alone(id: string, box: { x: number; width: number; floor: number; height: number }, height: number): Arrangement {
  const pack = sizeOf(id);
  const scale = Math.min(box.width / pack.w, box.height / pack.h);
  const x = box.x + (box.width - pack.w * scale) / 2;
  return { spots: new Map([[id, { x, y: box.floor - pack.h * scale, scale }]]), floors: [box.floor], height };
}
