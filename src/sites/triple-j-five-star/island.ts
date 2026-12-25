import { useState } from "react";

export type Island = "Guam" | "Saipan";
const KEY = "five-star-island";

function saved(): Island {
  try {
    return window.sessionStorage.getItem(KEY) === "Saipan" ? "Saipan" : "Guam";
  } catch {
    return "Guam";
  }
}

/** Asked once, then remembered for the visit. */
export function useIsland(): [Island, (next: Island) => void] {
  const [island, set] = useState<Island>(saved);
  return [
    island,
    (next) => {
      set(next);
      try {
        window.sessionStorage.setItem(KEY, next);
      } catch {
        // Private windows can refuse storage. The choice still holds for this question.
      }
    },
  ];
}
