import { HOLDS, holdOf, type Good, type HoldId } from "./data";
import { SHIP } from "./art/Ship";

type Span = [left: number, right: number];

/** Everything the ship needs to know about itself at this size, measured once so nothing is measured while it moves. In pixels from the bow. */
export interface Chart {
  /** The width of the view, and how far the ship can go. */
  wide: number;
  last: number;
  /** Drawing units to the pixel. */
  unit: number;
  names: Record<string, Span>;
  arts: Record<string, Span>;
  /** Each food's name, and the draft marks on the bow: what the edge of the screen mustn't cut. */
  whole: Span[];
  rests: Record<HoldId, number>;
  /**
   * Every place the ship stops: the bow, each hold, the stern, and enough between them that no name is passed by.
   * The hold names, the arrows and a mouse drag all come to rest at one of these.
   */
  stops: number[];
  /** Every place a push may come to rest, a finger's width or so apart, so the ship is only ever nudged to the nearest. */
  marks: number[];
  /** Where one hold gives way to the next. */
  turns: number[];
}

/** The shortest trip an arrow is worth, in pixels. */
export const STEP = 60;

/** How much of something is on the screen, from a place on the ship. */
export const seenFrom = ({ unit, wide }: Chart, at: number) => {
  const [from, to] = [at / unit + SHIP.left, (at + wide) / unit + SHIP.left];
  return ({ x, w }: { x: number; w: number }) => Math.min(to, x + w) - Math.max(from, x);
};
/** The hold filling most of the view. */
export const seenAt = (chart: Chart, at: number): HoldId => {
  // The stern is the paper hold, however much of dry a wide, low screen has beside it.
  if (at >= chart.last - 2) return "paper";
  const seen = seenFrom(chart, at);
  return HOLDS.reduce((most, one) => (seen(one) > seen(most) ? one : most)).id;
};
/** Does either edge of the screen cut one? */
export const cuts = ({ whole, wide }: Pick<Chart, "whole" | "wide">, at: number, spare: number) =>
  whole.some(([left, right]) => (left - spare < at && right + spare > at) || (left - spare < at + wide && right + spare > at + wide));
/** How much of the foods themselves the edges slice through at a stop, in pixels. */
const sliced = ({ arts, wide }: Chart, at: number) =>
  Object.values(arts).reduce((all, [left, right]) => all + [at, at + wide].reduce((sum, edge) => sum + Math.max(0, Math.min(edge - left, right - edge)), 0), 0);

/** The nearest place to stop between two others where neither edge of the screen cuts a name, with room to spare if there is any, and slices as little food as it can. */
export function clear(chart: Chart, to: number, from: number, until: number): number | undefined {
  // Whole pixels, the only places a page can stop at.
  const [low, high] = [Math.max(0, Math.ceil(from)), Math.min(chart.last, Math.floor(until))];
  for (const spare of [6, 3, 1, 0]) {
    let best: number | undefined;
    let least = Infinity;
    for (let at = low; at <= high; at += 1) {
      if (Math.abs(at - to) >= least || cuts(chart, at, spare)) continue;
      const cost = Math.abs(at - to) + sliced(chart, at);
      if (cost < least) [best, least] = [at, cost];
    }
    if (best !== undefined) return best;
  }
  return undefined;
}
export const near = (chart: Chart, to: number) => clear(chart, to, to - 30, to + 30) ?? clear(chart, to, to - 130, to + 130) ?? clear(chart, to, 0, chart.last) ?? to;

/** Where a hold is seen from. One that fits is centered; a wider one opens at its forward bulkhead. */
function restOf(chart: Chart, id: HoldId): number {
  const { wide, last, unit } = chart;
  const { x, w } = holdOf(id);
  if (id === "frozen") return 0;
  const from = (w + 40) * unit <= wide ? (x - SHIP.left + w / 2) * unit - wide / 2 : (x - SHIP.left - 20) * unit;
  // Paper's one name is at the far side of its hold, so that hold is seen from as far on as it takes to read it.
  const at = id === "paper" ? Math.max(from, chart.names["paper-products"]![1] + 10 - wide) : from;
  const rest = near(chart, Math.max(0, Math.min(last, at)));
  return last - rest < STEP ? last : rest;
}

function stopsOf(chart: Chart): number[] {
  const { whole, wide, last } = chart;
  const stops = [0];
  for (let at = 0; at < last - 2; ) {
    const next = Math.min(last, ...whole.filter(([left, right]) => right > at + wide && left > at + 2).map(([left]) => left));
    // A tap is worth at least a quarter of the screen, when there's a clear place that far on.
    const from = at;
    at = next >= last ? last : (clear(chart, next, at + wide / 4, next) ?? clear(chart, next, at + 2, next) ?? next);
    // Short of the stern by a hair, it stops sooner, so the last tap still goes somewhere.
    if (at < last && last - at < STEP) at = clear(chart, last - STEP, from + STEP, last - STEP) ?? at;
    stops.push(at);
  }
  return [...new Set([...stops, ...Object.values(chart.rests)])].sort((a, b) => a - b);
}

/** Between two places, the one where the edges of the screen cut the least off a name, and then off a food. */
function least(chart: Chart, from: number, until: number): number {
  const lost = (at: number) =>
    chart.whole.reduce((all, [left, right]) => all + [at, at + chart.wide].reduce((sum, edge) => sum + Math.max(0, Math.min(edge - left, right - edge)), 0), 0) * 4 + sliced(chart, at);
  let best = Math.ceil(from);
  for (let at = best; at <= Math.min(chart.last, until); at += 1) if (lost(at) < lost(best)) best = at;
  return best;
}

function marksOf(chart: Chart): number[] {
  const marks = [0];
  for (let at = 0; at < chart.last; ) {
    // Where names leave no clear place that near, the one that cuts the least of one will do: better that than a slow push sliding back.
    at = at + 160 >= chart.last ? (clear(chart, at + 90, at + 50, chart.last) ?? chart.last) : (clear(chart, at + 90, at + 50, at + 160) ?? least(chart, at + 130, at + 240));
    marks.push(at);
  }
  return [...new Set([...marks, ...chart.stops])].sort((a, b) => a - b);
}

/** Measures the ship, and sets where its far end is: the stern, less whatever would leave a name cut there. */
export function survey(view: HTMLElement): Chart {
  const hull = view.firstElementChild as HTMLElement;
  hull.style.width = "";
  const zero = hull.getBoundingClientRect().left;
  const span = (part: Element | Range): Span => {
    const { left, right } = part.getBoundingClientRect();
    return [left - zero, right - zero];
  };
  const wide = view.clientWidth;
  const names: Chart["names"] = {};
  const arts: Chart["arts"] = {};
  for (const good of hull.querySelectorAll<HTMLElement>(".qd-good")) {
    const id = good.dataset.id!;
    // The letters of a name, without the space around them.
    const words = document.createRange();
    words.selectNodeContents(good.querySelector(".qd-called")!);
    names[id] = span(words);
    arts[id] = span(good.querySelector(".qd-food")!);
  }
  const unit = hull.getBoundingClientRect().width / SHIP.width;
  const chart: Chart = {
    wide,
    last: Math.round(unit * SHIP.width) - wide,
    unit,
    names,
    arts,
    whole: [...Object.values(names), [100 * unit, 142 * unit]],
    rests: { frozen: 0, chilled: 0, dry: 0, paper: 0 },
    stops: [],
    marks: [],
    turns: [],
  };
  chart.last = clear(chart, chart.last, chart.last - 130, chart.last) ?? chart.last;
  hull.style.width = `${chart.last + wide}px`;
  for (const { id } of HOLDS) chart.rests[id] = restOf(chart, id);
  chart.stops = stopsOf(chart);
  chart.marks = marksOf(chart);
  let hold = 0;
  for (let at = 0; at <= chart.last; at += 1) {
    while (hold < HOLDS.findIndex(({ id }) => id === seenAt(chart, at))) {
      // Seen from its own resting place, a hold is always itself.
      chart.turns.push(Math.max(chart.rests[HOLDS[hold]!.id] + 1, Math.min(chart.rests[HOLDS[hold + 1]!.id], at)));
      hold += 1;
    }
  }
  return chart;
}

/** How far through the holds a place is: 0 is Frozen, 1 is Chilled, and between them the bulkhead is crossing the screen. */
export function through({ turns, wide, rests }: Chart, at: number): number {
  let holds = 0;
  turns.forEach((turn, i) => {
    const [from, to] = [Math.max(rests[HOLDS[i]!.id], turn - wide * 0.3), Math.min(rests[HOLDS[i + 1]!.id], turn + wide * 0.3)];
    const t = Math.max(0, Math.min(1, to > from ? (at - from) / (to - from) : at >= turn ? 1 : 0));
    holds += t * t * (3 - 2 * t);
  });
  return holds;
}

/** A food is brought to the middle, or as near to it as leaves every name whole. All of it stays in view, or its name does. */
export function placeOf(chart: Chart, good: Good): number {
  const { wide, last } = chart;
  const [[artLeft, artRight], [left, right]] = [chart.arts[good.id]!, chart.names[good.id]!];
  const to = Math.max(0, Math.min(last, (artLeft + artRight - wide) / 2));
  return clear(chart, to, Math.max(artRight, right) - wide, Math.min(artLeft, left)) ?? clear(chart, to, right - wide, left) ?? to;
}
