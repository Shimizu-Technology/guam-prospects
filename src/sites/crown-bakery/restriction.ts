import { useSyncExternalStore } from "react";
import type { Pictured } from "./search";

/** A search with a no in it, for everything on the page outside the list: the pictures above it and the menu over the door. It lasts until they clear the search. */
export interface Restriction {
  /** Their words, carried to the other pages by the menu. */
  words: string;
  /** Pictures that show something they turned down. */
  hidden: readonly Pictured[];
  /** What was picked under the list, so the next page doesn't ask again. */
  state?: object;
}
const NONE: Restriction = { words: "", hidden: [] };
let current = NONE;
const watching = new Set<() => void>();
export function restrict(next: Restriction | null): void {
  const to = next ?? NONE;
  if (to.words === current.words && to.state === current.state && to.hidden.join() === current.hidden.join()) return;
  current = to;
  watching.forEach((changed) => changed());
}
export const useRestriction = (): Restriction =>
  useSyncExternalStore(
    (changed) => {
      watching.add(changed);
      return () => watching.delete(changed);
    },
    () => current,
  );
