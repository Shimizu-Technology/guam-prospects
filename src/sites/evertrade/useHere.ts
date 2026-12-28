import { useEffect, useState } from "react";

/** Which section of a long page is being read, for the bar that stays at its top. */
export function useHere(ids: readonly string[], picked?: string): string {
  const [here, setHere] = useState(ids[0]!);
  const list = ids.join();
  useEffect(() => {
    const all = list.split(",");
    let due = 0;
    // The last section whose top has come into the top third of the screen. Of two side by side, it's the one picked, or else the first.
    const look = () => {
      due = 0;
      const line = window.innerHeight / 3;
      const tops = all.flatMap((id) => {
        const box = document.getElementById(id)?.getBoundingClientRect();
        return box?.height ? [{ id, top: box.top, bottom: box.bottom }] : [];
      });
      const reached = tops.filter(({ top }) => top <= line);
      const last = reached.reduce<(typeof tops)[number] | undefined>((best, one) => (best && one.top < best.top + 1 && !(one.id === picked && one.top > best.top - 1) ? best : one), undefined);
      setHere(last?.id ?? all[0]!);
    };
    const soon = () => {
      due ||= requestAnimationFrame(look);
    };
    look();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    return () => {
      cancelAnimationFrame(due);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
    };
  }, [list, picked]);
  return here;
}
