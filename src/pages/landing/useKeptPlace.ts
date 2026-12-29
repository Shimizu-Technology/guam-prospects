import { useLayoutEffect, useRef } from "react";

const KEY = "cs-place";
interface Kept {
  y: number;
  /** The link that was opened. */
  open?: string;
}

const isBack = () => (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "back_forward";

/** The link they opened gets the keyboard's place back, without moving the page. */
function focusOn(open: string | undefined) {
  if (!open || (document.activeElement && document.activeElement !== document.body)) return;
  document.querySelector<HTMLElement>(`a[data-open="${CSS.escape(open)}"]`)?.focus({ preventScroll: true });
}

/**
 * Back from a site returns to the same spot on the page, on the link that was opened. Browsers
 * usually do this themselves, but Safari gives up when the page has to be built again, because
 * it's still empty when it tries. `ready` is when everything is on the page.
 */
export function useKeptPlace(ready: boolean) {
  const opened = useRef<string | undefined>(undefined);
  const done = useRef(false);
  useLayoutEffect(() => {
    const click = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest<HTMLElement>("a[data-open]") : null;
      // Opened in another tab, this page never goes away.
      if (link && link.getAttribute("target") !== "_blank" && !e.metaKey && !e.ctrlKey && !e.shiftKey) opened.current = link.dataset.open;
    };
    const leave = () => {
      try {
        sessionStorage.setItem(KEY, JSON.stringify({ y: Math.round(window.scrollY), open: opened.current } satisfies Kept));
      } catch {
        // Private windows can refuse storage. The page then opens at the top.
      }
    };
    // Back to a page the browser kept as it was: only the focus may be gone.
    const shown = (e: PageTransitionEvent) => {
      if (e.persisted) focusOn(opened.current);
      opened.current = undefined;
    };
    document.addEventListener("click", click);
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", shown);
    return () => {
      document.removeEventListener("click", click);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("pageshow", shown);
    };
  }, []);

  useLayoutEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    if (!isBack()) return;
    let kept: Partial<Kept> = {};
    try {
      kept = (JSON.parse(sessionStorage.getItem(KEY) ?? "{}") ?? {}) as Partial<Kept>;
    } catch {
      // As above.
    }
    const back = () => {
      if (kept.y) window.scrollTo({ top: kept.y, behavior: "instant" });
      focusOn(kept.open);
    };
    back();
    // Once more when the rows have been fitted to their words.
    const frame = requestAnimationFrame(back);
    return () => cancelAnimationFrame(frame);
  }, [ready]);
}
