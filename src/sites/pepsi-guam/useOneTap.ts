import { useEffect } from "react";

/** Longer than anything here takes to open, close or slide. */
const SAME_TAP = 650;
const SAME_PLACE = 36;

const control = (target: EventTarget | null) => (target instanceof Element ? target.closest("a, button, input, textarea, select, label") : null);
const words = (el: Element | null) => el?.textContent ?? "";

/**
 * The second half of a double tap belongs to what the first half hit. When that has slid away, closed or turned into
 * something else, the second tap does nothing instead of pressing whatever is under the finger now.
 * An arrow or a filter that stays put still takes every tap.
 */
export function useOneTap() {
  useEffect(() => {
    let last: { at: number; x: number; y: number; on: Element | null; said: string } | null = null;
    const strays = (e: MouseEvent) => {
      // The keyboard's clicks have no place on the screen.
      if (!last || (e.type === "click" && e.detail === 0)) return false;
      if (e.timeStamp - last.at > SAME_TAP || Math.hypot(e.clientX - last.x, e.clientY - last.y) > SAME_PLACE) return false;
      const on = control(e.target);
      // A tap on a label is also a click on its field.
      if (last.on instanceof HTMLLabelElement && last.on.control === on) return false;
      return on !== last.on || words(on) !== last.said;
    };
    const stop = (e: MouseEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const onDown = (e: MouseEvent) => {
      if (strays(e)) stop(e);
    };
    const onClick = (e: MouseEvent) => {
      if (e.detail === 0) return;
      if (strays(e)) {
        stop(e);
        last!.at = e.timeStamp;
        return;
      }
      const on = control(e.target);
      last = { at: e.timeStamp, x: e.clientX, y: e.clientY, on, said: words(on) };
    };
    document.addEventListener("mousedown", onDown, true);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("mousedown", onDown, true);
      document.removeEventListener("click", onClick, true);
    };
  }, []);
}
