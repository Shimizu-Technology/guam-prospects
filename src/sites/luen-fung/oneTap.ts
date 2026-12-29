import { useEffect } from "react";

/** The slowest second tap of a double tap, and the time the door takes to clear the spot. */
const AGAIN = 600;
/** How far apart two taps of one finger land. */
const NEAR = 32;
/** What does something when it's tapped. The backdrop is there because a tap on it closes the slip. */
const PRESSABLE = "a, button, .kit-backdrop";

const under = (x: number, y: number) => document.elementFromPoint(x, y)?.closest(PRESSABLE);

/**
 * A double tap is one tap. The first may lift the door, fold the menu away or bring up more rows, and then the
 * second lands on something that wasn't there when the finger came down. That one does nothing. Whatever was
 * already in reach still works, and so does anything elsewhere on the page, straight away.
 */
export function useOneTap() {
  useEffect(() => {
    let last: { x: number; y: number; t: number; there: Set<Element> } | null = null;
    const tap = (e: MouseEvent) => {
      // The keyboard, or a script.
      if (e.detail === 0) return;
      const { clientX: x, clientY: y, timeStamp: t } = e;
      const on = e.target instanceof Element ? e.target.closest(PRESSABLE) : null;
      if (last && on && t - last.t < AGAIN && Math.hypot(x - last.x, y - last.y) <= NEAR && !last.there.has(on)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        // A third tap right behind it is no more meant than the second.
        last.t = t;
        return;
      }
      const there = new Set<Element>();
      if (on) there.add(on);
      for (const dx of [-NEAR, 0, NEAR])
        for (const dy of [-NEAR, 0, NEAR]) {
          const it = under(x + dx, y + dy);
          if (it) there.add(it);
        }
      last = { x, y, t, there };
    };
    window.addEventListener("click", tap, true);
    return () => window.removeEventListener("click", tap, true);
  }, []);
}
