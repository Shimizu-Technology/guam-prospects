import { useEffect } from "react";

/** A finger that taps twice lands about this far from where it first did, within this long. */
const NEAR = 40;
const SOON = 450;
const TEXT = "input, textarea, select";

/** Kept here, so a tap that opened a page still counts once that page is up. */
let last: { x: number; y: number; at: number; on: EventTarget | null } | undefined;

/**
 * One tap, one answer. What opens, closes or moves leaves something else under the finger, so a second tap in the same
 * spot right after the first does nothing. The keyboard, drags and taps somewhere else go through as always.
 */
export function useOneTap() {
  useEffect(() => {
    const again = (e: MouseEvent) => last !== undefined && e.timeStamp - last.at < SOON && Math.hypot(e.clientX - last.x, e.clientY - last.y) < NEAR;
    /** Two taps on the words in a box choose a word, and a tap on a label comes again as a tap on its box. */
    const inText = ({ target }: MouseEvent) =>
      target instanceof Element && target.matches(TEXT) && (target === last?.on || [...((target as HTMLInputElement).labels ?? [])].some((label) => label.contains(last?.on as Node)));
    const stop = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    // A press moves the focus before the click comes.
    const onDown = (e: MouseEvent) => {
      if (again(e) && !inText(e)) stop(e);
    };
    const onClick = (e: MouseEvent) => {
      // The keyboard's own clicks have no place on the screen.
      if (e.detail === 0) return;
      if (again(e) && !inText(e)) stop(e);
      last = { x: e.clientX, y: e.clientY, at: e.timeStamp, on: e.target };
    };
    document.addEventListener("mousedown", onDown, true);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("mousedown", onDown, true);
      document.removeEventListener("click", onClick, true);
    };
  }, []);
}
