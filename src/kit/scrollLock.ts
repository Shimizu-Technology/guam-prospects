import { useEffect } from "react";

let locks = 0;
let before = "";

/**
 * Stops the page scrolling behind an open sheet. Sheets can stack and close together in any order,
 * so the page scrolls again only when the last one is gone.
 */
export function useScrollLock() {
  useEffect(() => {
    if (locks === 0) {
      before = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    locks += 1;
    return () => {
      locks -= 1;
      if (locks === 0) document.body.style.overflow = before;
    };
  }, []);
}
