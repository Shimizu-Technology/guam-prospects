import { useSyncExternalStore } from "react";
import { keep, kept } from "./kept";

/** The "Drag" cue leaves for good, on every picture, once someone has moved a star. */
const KEY = "five-star-moved";
const listeners = new Set<() => void>();
let moved = kept(KEY) === "yes";

export function starMoved() {
  if (moved) return;
  moved = true;
  keep(KEY, "yes");
  listeners.forEach((tell) => tell());
}
function subscribe(tell: () => void) {
  listeners.add(tell);
  return () => void listeners.delete(tell);
}
export const useStarMoved = () => useSyncExternalStore(subscribe, () => moved);
