import { useLayoutEffect } from "react";

const KEY = "cs-place";

/**
 * Back from a site returns to the same spot on the page. Browsers usually do this themselves, but
 * Safari gives up when the page has to be built again, because it's still empty when it tries.
 */
export function useKeptPlace() {
  useLayoutEffect(() => {
    const leave = () => {
      try {
        sessionStorage.setItem(KEY, String(Math.round(window.scrollY)));
      } catch {
        // Private windows can refuse storage. The page then opens at the top.
      }
    };
    window.addEventListener("pagehide", leave);
    const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (entry?.type === "back_forward") {
      try {
        const y = Number(sessionStorage.getItem(KEY));
        if (y > 0) window.scrollTo({ top: y, behavior: "instant" });
      } catch {
        // As above.
      }
    }
    return () => window.removeEventListener("pagehide", leave);
  }, []);
}
