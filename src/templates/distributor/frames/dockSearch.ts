import { createContext, useContext, useEffect, type RefObject } from "react";

/**
 * The dock's search button stands down while a page's own search field is on screen, so the
 * visitor never sees two search bars at once. Frames without a dock provide nothing, and the
 * hook does nothing there.
 */
export const DockSearchContext = createContext<((visible: boolean) => void) | null>(null);

/** The dock's height: a field parked behind the dock doesn't count as on screen. */
const DOCK_CLEARANCE = 88;

/**
 * Report whether `ref`'s search field is on screen and clear of the dock. Only the input counts:
 * results or chips still showing below a field that has scrolled away don't keep the dock's
 * search hidden.
 */
export function useInlineSearch(ref: RefObject<HTMLElement | null>) {
  const setVisible = useContext(DockSearchContext);

  useEffect(() => {
    const wrapper = ref.current;
    const el = wrapper?.matches("input") ? wrapper : (wrapper?.querySelector("input") ?? wrapper);
    if (!setVisible || !el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), {
      rootMargin: `0px 0px -${DOCK_CLEARANCE}px 0px`,
    });
    io.observe(el);
    return () => {
      io.disconnect();
      setVisible(false);
    };
  }, [ref, setVisible]);
}
