import { useEffect, type SyntheticEvent } from "react";

const first = (box: Element | null) => box?.querySelector("img") ?? null;

/**
 * For whatever holds a picture that something else waits for: the shadow it stands in, or the name it covers.
 * Marked once its first picture is here.
 */
export const standing = {
  ref: (box: HTMLElement | null) => {
    const img = first(box);
    if (img?.complete && img.naturalWidth > 0) box!.dataset.here = "";
  },
  onLoadCapture: (e: SyntheticEvent<HTMLElement>) => {
    if (e.target === first(e.currentTarget)) e.currentTarget.dataset.here = "";
  },
};

/** A picture that failed leaves its place empty instead of showing the browser's broken-picture sign. The kit asks for it again. */
export function useNoBrokenSigns() {
  useEffect(() => {
    const mark = (e: Event) => {
      if (e.target instanceof HTMLImageElement) e.target.toggleAttribute("data-broken", e.type === "error");
    };
    document.addEventListener("error", mark, true);
    document.addEventListener("load", mark, true);
    return () => {
      document.removeEventListener("error", mark, true);
      document.removeEventListener("load", mark, true);
    };
  }, []);
}
