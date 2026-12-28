import { useEffect, type RefObject } from "react";

/** Marks which ends of a sideways strip have more past them, so the page can fade those edges. */
export function useStripEdges(strip: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const row = strip.current;
    if (!row) return;
    const mark = () => {
      row.toggleAttribute("data-more-left", row.scrollLeft > 4);
      row.toggleAttribute("data-more-right", row.scrollLeft < row.scrollWidth - row.clientWidth - 4);
    };
    mark();
    const sized = new ResizeObserver(mark);
    sized.observe(row);
    row.addEventListener("scroll", mark, { passive: true });
    return () => {
      sized.disconnect();
      row.removeEventListener("scroll", mark);
    };
  }, [strip]);
}
