/** The whole story in one drawing. `p` runs 0 to 4: whole, thick slices, sandwich slices, croutons, crumbs. Nothing is swapped on the way. */
import { bagBack, bagFront, bagPath, fill, mound } from "./bag";
import { cube, drawCube, type Cube } from "./cubes";
import { getSkinsReady, GRID, OUT, PIECES, piece, placer, pose, T, thickOf, tight } from "./slices";
import { mix, project, shadow, span, type Ctx, type P3, type View } from "./solid";

export const LAST = 4;

/** Slices that stand tight together, as runs from the back of the loaf to the front. */
function standing(p: number) {
  const runs: [number, number][] = [];
  for (let i = 0; i < PIECES; i++) {
    if (tight(i - 1, p)) runs[runs.length - 1]![1] = i;
    else runs.push([i, i]);
  }
  return runs;
}
const corners = ([i, j]: [number, number], p: number): P3[] => {
  const at = placer(pose(i, p)), a = (j - i) * T + thickOf(j);
  return OUT.flatMap(([x, y]) => [at(0, x, y), at(a, x, y)]);
};

/** `loose` can leave out the croutons and crumbs lying round the bag. Shadows stay on the `floor`. */
export function draw(c: Ctx, v: View, p: number, shade: string, { loose = true, floor }: { loose?: boolean; floor?: Path2D } = {}) {
  const onFloor = (shadows: () => void) => {
    c.save();
    if (floor) c.clip(floor);
    shadows();
    c.restore();
  };
  /** The bread before it's in the bag. A cube comes down from the loaf's place to its own as it travels. */
  const up = (done = 0): View => (v.lift ? { ...v, y: v.y - v.lift * (1 - done) } : v);
  if (p < 2.3) {
    const runs = standing(p), grid = span(p, 2, 2.28);
    onFloor(() => runs.forEach((r) => shadow(c, up(), corners(r, p), shade)));
    for (const [i, j] of runs) piece(c, up(), i, j, p, grid);
    getSkinsReady();
    return;
  }
  const on = span(p, 2.42, 2.62), open = 1 - span(p, 2.86, 2.99), crumble = span(p, 3.05, 3.8);
  const cubes: Cube[] = [];
  if (p < 3.8) for (let i = 0; i < PIECES; i++) for (let x = 0; x < GRID; x++) for (let y = 0; y < GRID; y++) cubes.push(cube(i, x, y, p));
  cubes.sort((a, b) => a.d - b.d);
  const settled = (q: Cube) => q.inside && q.done > 0.8;
  const out = cubes.filter((q) => !settled(q) && (loose || q.inside));
  onFloor(() => out.forEach((q) => Math.max(...q.at.map((a) => a[1])) < 0.9 && shadow(c, up(q.done), q.at, shade)));
  if (on > 0) bagBack(c, v, open, on, shade);
  if (cubes.some(settled)) {
    c.save();
    c.clip(bagPath(v, open));
    for (const q of cubes) if (settled(q)) drawCube(c, up(q.done), q);
    c.restore();
  }
  fill(c, v, p);
  if (on > 0) bagFront(c, v, open, on, p);
  if (loose) {
    mound(c, v, 1.36, 0.32, 0.46, 0.3, 5, crumble, shade);
    mound(c, v, -1.3, 0.4, 0.34, 0.19, 9, crumble, shade);
  }
  for (const q of out) drawCube(c, up(q.done), q);
}

export interface Box { left: number; top: number; right: number; bottom: number }

/** How much room the bread takes at each step, for a loaf one unit wide, and where its furthest foot stands. */
const ROOM = [0, 1, 2, 3, 4].map((p): Box & { foot: number } => {
  if (p > 2) return { left: -1.95, right: 1.95, top: -2.34, bottom: 0.34, foot: 0 };
  const all = standing(p).flatMap((r) => corners(r, p)), one: View = { x: 0, y: 0, k: 1 };
  const at = all.map((q) => project(one, q)), feet = all.filter((q) => q[1] < 0.01).map((q) => project(one, q)[1]);
  const xs = at.map((q) => q[0]), ys = at.map((q) => q[1]);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys), foot: Math.min(...feet) };
});

/** Fits a step into a space, standing on the counter, which begins at `back`. */
function settle(stop: number, box: Box, back: number): View {
  const r = ROOM[stop]!, w = box.right - box.left, h = box.bottom - box.top;
  let k = Math.min(w / (r.right - r.left), h / (r.bottom - r.top), 260);
  // Never less than nothing, for the moment before the page has its styles.
  k = Math.max(0, Math.min(k, (box.bottom - back - 10) / (r.bottom - r.foot)));
  const free = h - k * (r.bottom - r.top);
  const y = Math.max(box.bottom - free * 0.35 - k * r.bottom, back + 10 - k * r.foot);
  return { x: box.left + w / 2 - (k * (r.left + r.right)) / 2, y, k };
}
/** The lowest edge of the end slice while it falls, every tenth of a step. */
const FALL = Array.from({ length: 21 }, (_, i) => Math.max(...corners([PIECES - 1, PIECES - 1], i / 10).map((q) => project({ x: 0, y: 0, k: 1 }, q)[1])));
const lowest = (p: number) => {
  const i = Math.min(19, Math.floor(p * 10));
  return mix(FALL[i]!, FALL[i + 1]!, p * 10 - i);
};
/** The bag opens where it will stand, so the view gets there before the bag does. */
export function viewAt(p: number, box: Box, back: number): View {
  const i = Math.min(LAST - 1, Math.max(0, Math.floor(p))), a = settle(i, box, back), b = settle(i + 1, box, back), t = i === 2 ? span(p, 2, 2.42) : p - i;
  const v: View = { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), k: mix(a.k, b.k, t) };
  // The end slice tips forward on its way down. The loaf stands back a little for it, so it never hangs over the red wave.
  if (p < 2) v.y = Math.min(v.y, box.bottom - v.k * lowest(p));
  // Then the view closes in on the bag, and the end slice has to stay off the wave until it's in there.
  else if (p < 3) v.lift = Math.max(0, v.y + v.k * ROOM[2]!.bottom - box.bottom);
  return v;
}

const COUNTER = "#3f58a6", STRIPE = "#c23f3f";
export const SHADE = "#324788";

/** The flat counter, blue, with their red stripe waving along its front edge. Hands back its outline. */
export function counter(c: Ctx, w: number, h: number, back: number) {
  const wide = w >= 700 && h > 340, t = wide ? 15 : 9, sway = wide ? 13 : 7, lip = h - t * 2.1;
  const top = (from: number, y: number, color: string) => {
    const path = new Path2D();
    path.moveTo(0, from);
    path.lineTo(w, from);
    path.lineTo(w, y - sway * 0.4);
    path.bezierCurveTo(w * 0.84, y + sway * 1.3, w * 0.67, y + sway * 1.1, w * 0.5, y);
    path.bezierCurveTo(w * 0.33, y - sway * 1.1, w * 0.17, y - sway * 1.2, 0, y + sway * 0.3);
    c.fillStyle = color;
    c.fill(path);
    return path;
  };
  top(back + 40, lip + t, STRIPE);
  return top(back, lip, COUNTER);
}
