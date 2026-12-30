import { useEffect } from "react";

/** How soon a second tap is still aimed at the page as it was before the first. */
const SOON = 600;
const PRESSABLE = "a, button";
/** What opens or closes a part of the page, and so moves what's under it. */
const OPENS = "button[aria-expanded], .chart-pick-more button";

interface Before {
  at: number;
  spots: [el: HTMLElement, box: DOMRect][];
}

/** Everything on screen that can be tapped, and where. */
const onScreen = (): Before["spots"] =>
  [...document.querySelectorAll<HTMLElement>(PRESSABLE)].flatMap((el): Before["spots"] => {
    const box = el.getBoundingClientRect();
    if (!box.width || box.bottom < 0 || box.top > window.innerHeight) return [];
    const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return top && el.contains(top) ? [[el, box]] : [];
  });

/**
 * "4 codes" on one row, then "6 codes" on the next: the first list pushes the second row away before the second tap lands.
 * That tap goes to what the finger was sent to, not to what slid in under it. It runs before `useOneTap`, which only knows to ignore it.
 */
export function useNeighbors() {
  useEffect(() => {
    let before: Before | null = null;
    const onClick = (e: MouseEvent) => {
      // A script's own clicks and the keyboard's have no place on the screen.
      if (e.detail === 0) return;
      const on = (e.target as Element).closest<HTMLElement>(PRESSABLE);
      const was = before && e.timeStamp - before.at < SOON ? before.spots.find(([, box]) => e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom)?.[0] : undefined;
      if (was && was !== on && was.isConnected) {
        e.preventDefault();
        e.stopImmediatePropagation();
        before!.at = e.timeStamp;
        was.click();
        return;
      }
      before = on?.matches(OPENS) ? { at: e.timeStamp, spots: onScreen() } : null;
    };
    // After a swipe the page isn't where it was.
    const forget = () => {
      before = null;
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointercancel", forget, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointercancel", forget, true);
    };
  }, []);
}
