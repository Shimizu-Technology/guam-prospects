import { useEffect } from "react";

let last: { x: number; y: number; at: number } | undefined;

/** Remembers the last tap anywhere but the window, so it still counts when the tap opened Home or closed the sheet over it. */
export function useTapped() {
  useEffect(() => {
    const note = (e: MouseEvent) => {
      if (e.detail > 0 && !(e.target as Element).closest(".mbi-window")) last = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    };
    document.addEventListener("click", note, true);
    return () => document.removeEventListener("click", note, true);
  }, []);
}

/** The second half of a double tap that began on something else. The window listens to fingers, not clicks, so the kit's guard can't stop it. */
export const secondTap = (e: { clientX: number; clientY: number; timeStamp: number }) => last !== undefined && e.timeStamp - last.at < 450 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 40;
