import { useEffect } from "react";

/** A second tap this soon, this close to the first, is the same tap again. */
const SOON = 600;
const NEAR = 28;

/** What a tap there would press or write in. A label stands for its box. */
function pressed(at: EventTarget | null): Element | null {
  const el = at instanceof Element ? at.closest("a, button, input, textarea, label") : null;
  return el instanceof HTMLLabelElement ? (el.control ?? el) : el;
}

/**
 * Two quick taps are for what was under the first one. When that opened, closed or moved something, the second does nothing
 * to whatever is under the finger by then. The same control still gets both.
 */
export function useSteadyTaps() {
  useEffect(() => {
    let last: { on: Element; x: number; y: number; time: number } | null = null;
    const guard = (e: MouseEvent) => {
      // From the keyboard, or a click made by code.
      if (e.detail === 0) return;
      const on = pressed(e.target);
      if (last && last.on !== on && e.timeStamp - last.time < SOON && Math.hypot(e.clientX - last.x, e.clientY - last.y) < NEAR) {
        // Stopping the press as well keeps a box from taking the focus, and the keyboard from coming up.
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "click") last.time = e.timeStamp;
        return;
      }
      if (e.type === "click") last = on && { on, x: e.clientX, y: e.clientY, time: e.timeStamp };
    };
    document.addEventListener("mousedown", guard, true);
    document.addEventListener("click", guard, true);
    return () => {
      document.removeEventListener("mousedown", guard, true);
      document.removeEventListener("click", guard, true);
    };
  }, []);
}
