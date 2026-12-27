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

/** The least a thumb can hit. */
export const THUMB = 44;
/** Room over the first shelf for a line of words. */
export const SAY = 34;
/** A phone held sideways hasn't got it. */
export const roomToSay = (height: number) => height >= 200;
/** Clear of the edge of the screen. A phone's own gap is enough. */
const side = (width: number) => (width < 760 ? 6 : 20);

/** A slim bottle still gets a thumb's width of shelf. */
const room = (id: string, least: number) => Math.max(sizeOf(id).w, least);
const span = (ids: string[], gap: number, least = 0) => ids.reduce((sum, id) => sum + room(id, least) + gap, gap);

/** Split packs into `count` rows of near-equal width without changing their order. */
function split(ids: string[], count: number, gap: number, least = 0): string[][] {
  const widths = ids.map((id) => room(id, least) + gap);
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
export function stockWall(ids: string[], full: number): Arrangement {
  const gap = 13;
  const edge = side(full);
  const width = full - edge * 2;
  const least = THUMB / (full < 760 ? 0.62 : 0.7);
  // Three rows on a computer, so every name is on the first screen. A phone gets a taller, tighter wall.
  const rowHeight = width < 760 ? 138 : 175;
  const count = width >= 1100 ? 3 : Math.max(3, Math.round((span(ids, gap, least) * (rowHeight / HEADROOM)) / width));
  const spots = new Map<string, Spot>();
  const floors: number[] = [];
  let y = 14 + SAY;
  for (const row of split(ids, count, gap, least)) {
    const scale = width / span(row, gap, least);
    const floor = y + HEADROOM * scale;
    let x = edge + gap * scale;
    for (const id of row) {
      spots.set(id, { x: x + ((room(id, least) - sizeOf(id).w) / 2) * scale, y: floor - sizeOf(id).h * scale, scale });
      x += (room(id, least) + gap) * scale;
    }
    floors.push(floor);
    y = floor + LEDGE + 6;
  }
  return { spots, floors, height: y - LEDGE - 6 };
}

/** Height of the "Show all" strip under a phone's first shelves. */
export const STRIP = 54;

/** A first screen too short for every name: as many as fill it, on whole shelves, the last one standing on the strip. */
export function frontWall(ids: string[], full: number, height: number, shelves = 0): Arrangement {
  const gap = 13;
  const say = roomToSay(height) ? SAY : 0;
  const edge = side(full);
  const width = full - edge * 2;
  // The smallest phones get two shelves of smaller packs, not one of three.
  const count = shelves || Math.max(full < 760 && height >= 296 ? 2 : 1, Math.round((height - STRIP - LEDGE - say) / (full < 760 ? 146 : 165)));
  const space = height - STRIP - LEDGE - 10 - say - (count - 1) * (LEDGE + 6);
  const least = THUMB / Math.min(full < 760 ? 0.62 : 0.7, space / count / HEADROOM);
  let rows = split(ids.slice(0, count * 2), count, gap, least);
  let spare = 0;
  let best = Infinity;
  for (let n = count * 2; n < ids.length; n += 1) {
    const tried = split(ids.slice(0, n), count, gap, least);
    const tall = tried.map((row) => (HEADROOM * width) / span(row, gap, least));
    const left = space - tall.reduce((a, b) => a + b, 0);
    // Fill the space, on shelves of much the same height: three big packs under five small ones looks like a mistake.
    const cost = left + 400 * Math.max(0, Math.max(...tall) / Math.min(...tall) - 1.15);
    if (left >= 0 && cost < best) {
      best = cost;
      rows = tried;
      spare = left / count;
    }
  }
  // Even with every pack on them, that many shelves stand too tall.
  if (best === Infinity && count > 1) return frontWall(ids, full, height, count - 1);
  // One shelf of big packs leaves a gap over them, so the wall is shorter instead.
  spare = Math.min(spare, 24);
  const spots = new Map<string, Spot>();
  const floors: number[] = [];
  let y = 10 + say;
  for (const row of rows) {
    const scale = Math.min(width / span(row, gap, least), space / count / HEADROOM + 0.12);
    const floor = y + spare + HEADROOM * (width / span(row, gap, least));
    // A shelf that would come out too tall keeps its size and spreads out instead.
    const between = (width - row.reduce((sum, id) => sum + room(id, least) * scale, 0)) / (row.length + 1);
    let x = edge + between;
    for (const id of row) {
      spots.set(id, { x: x + ((room(id, least) - sizeOf(id).w) / 2) * scale, y: floor - sizeOf(id).h * scale, scale });
      x += room(id, least) * scale + between;
    }
    floors.push(floor);
    y = floor + LEDGE + 6;
  }
  return { spots, floors, height: (floors[floors.length - 1] ?? 0) + LEDGE + STRIP };
}

/** "Show all": the shelves already in view stay as they are, and the rest carry on below at about the same height. */
export function openWall(ids: string[], front: Arrangement, full: number): Arrangement {
  const gap = 13;
  const edge = side(full);
  const width = full - edge * 2;
  const scales = [...front.spots.values()].map(({ scale }) => scale);
  const usual = scales.reduce((a, b) => a + b, 0) / scales.length;
  const least = THUMB / Math.min(full < 760 ? 0.62 : 0.7, usual);
  const rest = ids.slice(front.spots.size);
  const off = (rows: string[][]) => Math.max(...rows.map((row) => Math.abs(Math.log(width / span(row, gap, least) / usual))));
  const [rows = [rest]] = [...Array(Math.min(12, rest.length)).keys()].map((n) => split(rest, n + 1, gap, least)).sort((a, b) => off(a) - off(b));
  const spots = new Map(front.spots);
  const floors = [...front.floors];
  for (const row of rows) {
    const scale = width / span(row, gap, least);
    const floor = floors[floors.length - 1]! + LEDGE + 6 + HEADROOM * scale;
    let x = edge + gap * scale;
    for (const id of row) {
      spots.set(id, { x: x + ((room(id, least) - sizeOf(id).w) / 2) * scale, y: floor - sizeOf(id).h * scale, scale });
      x += (room(id, least) + gap) * scale;
    }
    floors.push(floor);
  }
  return { spots, floors, height: floors[floors.length - 1]! + LEDGE + STRIP };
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
  // A phone keeps names readable and lets the wall scroll instead. Held sideways, every pack stands clear of the counter.
  const scale = height < 280 && width >= 560 ? best.scale : Math.max(best.scale, Math.min(0.5, width / Math.max(...best.rows.map((row) => span(row, gap)))));
  const step = (HEADROOM + 14) * scale;
  const needs = step * best.rows.length + 24;
  // On a phone the wall comes down to its shelves, so there's no empty stretch over two packs.
  const total = width < (height < 280 ? 560 : 760) ? needs : Math.max(height, needs);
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
