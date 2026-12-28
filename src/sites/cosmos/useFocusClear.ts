import { useEffect } from "react";

/** Everything here that can stay put while the page scrolls under it. */
const BARS = ".cz-counter, .cz-all, .cz-top, .cz-find";
/** How long a pack may still be on its way after the focus reaches it. */
const WATCH = 1200;

interface Box {
  top: number;
  bottom: number;
}
/** The control and the line around it. */
function boxOf(el: Element): Box {
  const { top, bottom } = el.getBoundingClientRect();
  const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(el);
  const line = outlineStyle === "none" ? 0 : Math.max(0, parseFloat(outlineWidth) + parseFloat(outlineOffset));
  return { top: top - line, bottom: bottom + line };
}
/** A pack on its way up its shelf, or about to be: it waits a moment before it sets off. */
const moving = (el: Element) => [el.closest("li"), el.closest("ul")].some((one) => one?.getAnimations().length);
/** How far to scroll so that nothing covers it: down when it's behind a bar at the foot, up when it's behind one at the top. */
function hidden(el: Element): number {
  const box = boxOf(el);
  const { left, right } = el.getBoundingClientRect();
  let [from, to] = [0, window.innerHeight];
  for (const bar of document.querySelectorAll(BARS)) {
    const { position, bottom } = getComputedStyle(bar);
    if (position !== "sticky" || bar.contains(el) || el.contains(bar)) continue;
    const at = bar.getBoundingClientRect();
    if (at.height === 0 || at.right <= left || at.left >= right) continue;
    // One that has come to rest in its own place, off the edge, covers nothing.
    if (bottom !== "auto") {
      if (at.top < to && at.bottom > box.top) to = at.top;
    } else if (at.bottom > from && at.top < box.bottom) from = at.bottom;
  }
  if (box.bottom > to + 1 && box.bottom - box.top <= to - from) return Math.ceil(box.bottom - to);
  if (box.top < from - 1 || box.bottom > to + 1) return Math.floor(box.top - from);
  return 0;
}

/** Whatever the keyboard is on stands clear of the bars, with the whole line around it. */
export function useFocusClear() {
  useEffect(() => {
    let frame = 0;
    const stop = () => cancelAnimationFrame(frame);
    const follow = ({ target }: FocusEvent) => {
      stop();
      if (!(target instanceof HTMLElement) || !target.closest('[data-site="cosmos"]') || target.closest('[role="dialog"]') || !target.matches(":focus-visible")) return;
      const until = performance.now() + WATCH;
      let last = NaN;
      const look = () => {
        if (document.activeElement !== target) return;
        const at = target.getBoundingClientRect().top + window.scrollY;
        // Not while it's still moving: where it will stand is what counts.
        if (Math.abs(at - last) < 0.5 && !moving(target)) {
          // A bar can let go as the page moves, so it's measured again.
          for (let i = 0; i < 4; i += 1) {
            const by = hidden(target);
            if (by === 0) break;
            const before = window.scrollY;
            window.scrollBy({ top: by, behavior: "instant" });
            if (window.scrollY === before) return;
            // It stands right on the bar, and they move together.
            if (Math.abs(hidden(target)) < Math.abs(by)) continue;
            return window.scrollTo({ top: before, behavior: "instant" });
          }
        }
        last = target.getBoundingClientRect().top + window.scrollY;
        if (performance.now() < until) frame = requestAnimationFrame(look);
      };
      frame = requestAnimationFrame(look);
    };
    const options = { passive: true, capture: true };
    document.addEventListener("focusin", follow);
    // From here on they're moving the page themselves.
    for (const type of ["wheel", "touchmove", "pointerdown"]) window.addEventListener(type, stop, options);
    window.addEventListener("keydown", stop, options);
    return () => {
      stop();
      document.removeEventListener("focusin", follow);
      for (const type of ["wheel", "touchmove", "pointerdown"]) window.removeEventListener(type, stop, options);
      window.removeEventListener("keydown", stop, options);
    };
  }, []);
}
