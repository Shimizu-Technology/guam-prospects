import { useEffect } from "react";

/** A second tap this soon, this close to the first, is the same tap again. */
const SOON = 600;
const NEAR = 28;
/** Where to look for what else a finger could have been after, around a tap. */
const AROUND = [-28, -14, 0, 14, 28];

/** What a tap there would press or write in. A label stands for its box. */
function pressed(at: EventTarget | null): Element | null {
  const el = at instanceof Element ? at.closest("a, button, input, textarea, label") : null;
  return el instanceof HTMLLabelElement ? (el.control ?? el) : el;
}

/** Every control within reach of a tap, and where each one is. */
function within(x: number, y: number): Map<Element, DOMRect> {
  const all = new Map<Element, DOMRect>();
  for (const dx of AROUND)
    for (const dy of AROUND) {
      const el = pressed(document.elementFromPoint(x + dx, y + dy));
      if (el && !all.has(el)) all.set(el, el.getBoundingClientRect());
    }
  return all;
}

/**
 * Two quick taps are for what was under the first one. When that opened, closed or moved something, the second does nothing
 * to whatever is under the finger by then. The same control still gets both, and so does a neighbor that was there all along
 * when it's the finger that moved to it.
 */
export function useSteadyTaps() {
  useEffect(() => {
    let last: { on: Element; x: number; y: number; time: number; near: Map<Element, DOMRect> } | null = null;
    const guard = (e: MouseEvent) => {
      // From the keyboard, or a click made by code.
      if (e.detail === 0) return;
      const on = pressed(e.target);
      const moved = last ? Math.hypot(e.clientX - last.x, e.clientY - last.y) : Infinity;
      if (last && last.on !== on && e.timeStamp - last.time < SOON && moved < NEAR) {
        const was = on && last.near.get(on);
        const now = on?.getBoundingClientRect();
        const reached = was && now && moved > Math.hypot(now.x - was.x, now.y - was.y) + 6;
        if (!reached) {
          // Stopping the press as well keeps a box from taking the focus, and the keyboard from coming up.
          e.preventDefault();
          e.stopPropagation();
          if (e.type === "click") last.time = e.timeStamp;
          return;
        }
      }
      // This runs before anything the tap does, so it's how things stood.
      if (e.type === "click") last = on && { on, x: e.clientX, y: e.clientY, time: e.timeStamp, near: within(e.clientX, e.clientY) };
    };
    document.addEventListener("mousedown", guard, true);
    document.addEventListener("click", guard, true);
    return () => {
      document.removeEventListener("mousedown", guard, true);
      document.removeEventListener("click", guard, true);
    };
  }, []);
}
