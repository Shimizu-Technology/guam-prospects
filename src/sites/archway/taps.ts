import { useEffect } from "react";

/** For this long after a layer is tapped, the drink is on the move and people still aim at how it stood. As in `oneTap`. */
const SOON = 600;
/** A second tap this close to the first is the same tap again. */
const SAME = 10;
/** Two taps of one finger can land this far apart. As in `oneTap`. */
const NEAR = 40;
const CONTROLS = "a, button, input, textarea";

const pressed = (at: EventTarget | null) => (at instanceof Element ? at.closest(CONTROLS) : null);
const isLayer = (el: Element | null) => Boolean(el?.classList.contains("tbs-band-button"));
const usable = (el: Element) => el.isConnected && !el.closest("[inert]") && el.getClientRects().length > 0;

/** Where a control was: its boxes, and for a layer its own curved shape in one. */
interface Area {
  top: number;
  boxes: DOMRect[];
  layer?: { shape: string; box: DOMRect; from: number };
}
/** The page as it stood when a layer was tapped. */
interface Shot {
  on: Element;
  x: number;
  y: number;
  time: number;
  areas: Map<Element, Area>;
}

function shoot(on: Element, x: number, y: number, time: number): Shot {
  const areas = new Map<Element, Area>();
  for (const el of document.querySelectorAll(CONTROLS)) {
    if (el.closest("[inert]")) continue;
    const box = el.getBoundingClientRect();
    if (box.width === 0) continue;
    const area: Area = { top: box.top, boxes: [box] };
    areas.set(el, area);
    if (!isLayer(el)) continue;
    // The button's box takes in its neighbors' edges, and beside the drink its count is part of it.
    const art = el.querySelector("svg");
    const shape = art?.querySelector(".tbs-ring path")?.getAttribute("d");
    if (art && shape) area.layer = { shape, box: art.getBoundingClientRect(), from: art.viewBox.baseVal.y };
    const count = el.querySelector(".tbs-callout")?.getBoundingClientRect();
    area.boxes = count?.width ? [count] : [];
  }
  return { on, x, y, time, areas };
}

let pen: CanvasRenderingContext2D | null | undefined;
/** `edge` takes in the rim, because the shape is drawn a little inside it. */
function inside({ boxes, layer }: Area, x: number, y: number, edge: boolean): boolean {
  if (boxes.some((b) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom)) return true;
  if (!layer) return false;
  if (pen === undefined) pen = document.createElement("canvas").getContext("2d");
  if (!pen) return false;
  const scale = 480 / layer.box.width;
  const at = [(x - layer.box.left) * scale, (y - layer.box.top) * scale + layer.from] as const;
  const path = new Path2D(layer.shape);
  pen.lineWidth = 14;
  return pen.isPointInPath(path, ...at) || (edge && pen.isPointInStroke(path, ...at));
}

/** What was there. A lower layer is drawn over the one above it. */
function wasAt({ areas }: Shot, x: number, y: number): Element | undefined {
  const there = (edge: boolean) => [...areas].filter(([, area]) => inside(area, x, y, edge)).map(([el]) => el);
  const all = there(true);
  return there(false).filter(isLayer).pop() ?? all.find(isLayer) ?? all.pop();
}

let aimed: { el: Element; by: number } | undefined;
/** How far a layer has slid from where they aimed, while a tap meant for its old place is passed on to it. */
export const slippedBy = (el: Element) => (aimed?.el === el ? aimed.by : 0);

/**
 * A layer moves the whole drink, farther than `oneTap` looks. So for a moment after one is tapped, a tap somewhere else goes to
 * what they saw there, even if that has slid away: Coffee and then Tea is both. With nothing there before, a layer they followed
 * gets it, and a product that just slid in never does. Everywhere else on the site is `oneTap`'s.
 */
export function useLayerTaps() {
  useEffect(() => {
    // Quick taps on layers in a row, oldest first.
    let shots: Shot[] = [];

    const meant = (now: Element | null, x: number, y: number, time: number): { el?: Element; by: number } => {
      const last = shots[shots.length - 1]!;
      const apart = Math.hypot(x - last.x, y - last.y);
      if (apart < SAME) return { by: 0 };
      let again = false;
      const young = (shot: Shot) => time - shot.time < SOON;
      // Three in a row may all be aimed at how it stood before the first.
      for (const shot of [...shots.filter(young), ...shots.filter((one) => !young(one)).reverse()]) {
        const was = wasAt(shot, x, y);
        if (was === last.on) {
          // The one they just tapped, a little to the side: still one tap.
          if (apart < NEAR) return { by: 0 };
          again = true;
        } else if (was && usable(was)) return { el: was, by: shot.areas.get(was)!.top - was.getBoundingClientRect().top };
      }
      return { el: isLayer(now) && now !== last.on && !again ? now! : undefined, by: 0 };
    };

    const guard = (e: MouseEvent) => {
      // From the keyboard, or a click made by code.
      if (e.detail === 0) return;
      const { clientX: x, clientY: y, timeStamp: time } = e;
      const now = pressed(e.target);
      const last = shots[shots.length - 1];
      shots = last && time - last.time < SOON ? shots.filter((shot) => time - shot.time < 2 * SOON) : [];
      const quick = shots.length > 0;
      const { el, by } = quick ? meant(now, x, y, time) : { el: now, by: 0 };
      // A box or a link that never moved is the browser's to press.
      const passes = !quick || (el === now && !isLayer(now) && Math.abs(by) < 2);
      if (!passes) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      if (e.type !== "click") return;
      // This runs before anything the tap does, so it's how things stood.
      if (el && isLayer(el)) shots.push(shoot(el, x, y, time));
      if (passes || !el) return;
      aimed = { el, by };
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) el.focus();
      else (el as HTMLElement).click();
      aimed = undefined;
    };
    // On the window, so it's before `oneTap`, which would hold back a neighbor for lifting a few pixels.
    window.addEventListener("mousedown", guard, true);
    window.addEventListener("click", guard, true);
    // After a swipe they've looked again.
    const forget = () => {
      shots = [];
    };
    window.addEventListener("pointercancel", forget, true);
    return () => {
      window.removeEventListener("pointercancel", forget, true);
      window.removeEventListener("mousedown", guard, true);
      window.removeEventListener("click", guard, true);
    };
  }, []);
}
