import { useState } from "react";
import { keep, kept } from "./kept";

export type Island = "Guam" | "Saipan";
const KEY = "five-star-island";
/** Set once they've tapped an island themselves. */
const TAPPED = "five-star-island-tapped";

/** An island typed in a search counts as an answer until they've tapped one. After that, only a tap changes it. */
export function heard(next: Island) {
  if (!kept(TAPPED)) keep(KEY, next);
}

/** The other island, when their own words name it and not the one that's picked. */
export function otherIsland(words: string, island: Island | null): Island | null {
  const says = (name: string) => new RegExp(`\\b${name}\\b`, "i").test(words);
  const other = island === "Guam" ? "Saipan" : "Guam";
  return island && says(other) && !says(island) ? other : null;
}

/** Nobody is assumed to be on either island. Asked once, then remembered for the visit. */
export function useIsland(): [Island | null, (next: Island) => void] {
  const [island, set] = useState<Island | null>(() => {
    const before = kept(KEY);
    return before === "Guam" || before === "Saipan" ? before : null;
  });
  return [
    island,
    (next) => {
      set(next);
      keep(KEY, next);
      keep(TAPPED, "yes");
    },
  ];
}
