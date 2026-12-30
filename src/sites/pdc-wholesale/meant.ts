import { useEffect } from "react";

/** What moves when one of them is tapped: the doors, as the view goes in, and the shelves on a phone, as one unfolds. */
const MOVERS = ".bay-tap, .results h2 > button[aria-expanded]";
/** How soon a second tap is still for what they saw before the first one. */
const SOON = 600;
/** The view takes this long to move in on a door. */
const GOING_IN = 1000;
/** A swipe, the wheel or a key: what they tap after that is what they see now. The shared guard forgets on the same. */
const BETWEEN = ["pointercancel", "wheel", "keydown"];

interface Box {
  on: HTMLElement;
  left: number;
  top: number;
  right: number;
  bottom: number;
}
let boxes: Box[] = [];
let first: Element | null = null;
let at = 0;

/** A control's box, with what stands out of it: a door's tab is part of the door. */
function boxOf(on: HTMLElement): Box {
  const all = [on, ...on.querySelectorAll<HTMLElement>(".bay-tab")].map((el) => el.getBoundingClientRect());
  return { on, left: Math.min(...all.map((r) => r.left)), top: Math.min(...all.map((r) => r.top)), right: Math.max(...all.map((r) => r.right)), bottom: Math.max(...all.map((r) => r.bottom)) };
}

/** The door they tapped had to wait for its picture, and goes up now. */
export const startsMoving = () => {
  if (boxes.length > 0) at = performance.now();
};

/**
 * Two quick taps on two neighbors both count. The first moves everything, so the second would land on something else: it
 * goes to the one that was in that place when the first came down. Runs after the shared guard, which has already
 * dropped the second half of a double tap.
 */
export function useMeant() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      // The keyboard's own clicks, and a script's, have no place on the screen.
      if (e.detail === 0) return;
      const on = (e.target as Element).closest<HTMLElement>(MOVERS);
      const meant = boxes.find(({ left, top, right, bottom }) => e.clientX >= left && e.clientX <= right && e.clientY >= top && e.clientY <= bottom)?.on;
      const since = e.timeStamp - at;
      const goingIn = meant?.matches(".bay-tap") && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (meant?.isConnected && since <= (goingIn ? GOING_IN : SOON)) {
        const again = meant === first;
        if (again && on === meant && since > SOON) return;
        if (again || on !== meant) {
          e.preventDefault();
          e.stopImmediatePropagation();
          // Twice on the same one is one tap.
          if (again && since <= SOON) return;
          at = e.timeStamp;
          first = meant;
          if (document.activeElement?.matches(MOVERS)) meant.focus({ preventScroll: true });
          meant.click();
          return;
        }
      }
      at = e.timeStamp;
      first = on;
      // A door on its way down leaves nothing where it was.
      boxes = on && !(on.matches(".bay-tap") && on.getAttribute("aria-expanded") === "true") ? [...document.querySelectorAll<HTMLElement>(MOVERS)].map(boxOf) : [];
    };
    const forget = () => {
      boxes = [];
    };
    document.addEventListener("click", onClick, true);
    BETWEEN.forEach((type) => document.addEventListener(type, forget, { capture: true, passive: true }));
    return () => {
      document.removeEventListener("click", onClick, true);
      BETWEEN.forEach((type) => document.removeEventListener(type, forget, true));
    };
  }, []);
}
