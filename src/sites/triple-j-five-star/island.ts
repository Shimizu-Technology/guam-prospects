import { useState } from "react";
import { keep, kept } from "./kept";

export type Island = "Guam" | "Saipan";
const KEY = "five-star-island";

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
    },
  ];
}
