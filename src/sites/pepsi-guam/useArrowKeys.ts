import { useEffect, useRef, type RefObject } from "react";

/**
 * Left and right arrows move one drink along while the counter is on screen.
 * They leave the keys alone while a sheet is open, in a text field, or when focus is elsewhere on the page.
 */
export function useArrowKeys(area: RefObject<HTMLElement | null>, onStep: (by: 1 | -1) => void) {
  const step = useRef(onStep);
  useEffect(() => {
    step.current = onStep;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const el = area.current;
      if (!el || document.querySelector("[role=dialog]")) return;
      const focus = document.activeElement;
      const free = !focus || focus === document.body || focus.classList.contains("kit-main");
      const { top, bottom } = el.getBoundingClientRect();
      if (!el.contains(focus) && !(free && bottom > 120 && top < window.innerHeight - 120)) return;
      e.preventDefault();
      step.current(e.key === "ArrowRight" ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [area]);
}
