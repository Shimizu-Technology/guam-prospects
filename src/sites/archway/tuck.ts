import { useLayoutEffect, useRef, useState, type RefObject } from "react";

/** Two lines of the search box, with its padding and border. */
const SHORT = 79;
/** How far they scroll after opening it before it closes again. */
const ON_PURPOSE = 120;

/**
 * A pasted order can be fourteen lines, and the bar stays on screen. Once they scroll into the list the box is two lines, and a tap or a key opens it.
 * Returns how much shorter it is, which the bar keeps as a margin, so nothing on the page moves.
 */
export function useTucked(box: RefObject<HTMLTextAreaElement | null>, list: RefObject<HTMLElement | null>, bar: RefObject<HTMLElement | null>, typed: string): number {
  const [less, setLess] = useState(0);
  const now = useRef(0);
  const opened = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const set = (next: number) => {
      if (next === now.current) return;
      if (next > 0) el.scrollTop = 0;
      now.current = next;
      setLess(next);
    };
    const look = () => {
      if (opened.current !== null && Math.abs(window.scrollY - opened.current) >= ON_PURPOSE) opened.current = null;
      const more = now.current > 0 ? now.current : el.offsetHeight - SHORT;
      const stuck = bar.current !== null && getComputedStyle(bar.current).position === "sticky";
      // Only once the list has gone that far under the bar, so closing it uncovers rows and leaves no gap.
      set(more > 8 && stuck && opened.current === null && (list.current?.getBoundingClientRect().top ?? 0) <= -more ? more : 0);
    };
    const open = () => {
      opened.current = window.scrollY;
      set(0);
    };
    const resized = () => {
      now.current = 0;
      setLess(0);
      requestAnimationFrame(look);
    };
    window.addEventListener("scroll", look, { passive: true });
    window.addEventListener("resize", resized);
    for (const sign of ["click", "focus", "input"]) el.addEventListener(sign, open);
    return () => {
      window.removeEventListener("scroll", look);
      window.removeEventListener("resize", resized);
      for (const sign of ["click", "focus", "input"]) el.removeEventListener(sign, open);
    };
  }, [box, list, bar]);
  // Clear, Back and a link change what's in it without a key.
  useLayoutEffect(() => {
    now.current = 0;
    setLess(0);
  }, [typed]);
  return less;
}
