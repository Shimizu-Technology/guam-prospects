import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

/** Whether the page is being put on paper. The rows behind "Show more" are drawn before the browser takes its copy, and go again after. */
let printing = false;
const told = new Set<() => void>();
const set = (is: boolean) => {
  if (is === printing) return;
  printing = is;
  flushSync(() => told.forEach((tell) => tell()));
};
const start = () => set(true);
const end = () => set(false);
/** Older Safari only says so this way. */
const change = (e: MediaQueryListEvent) => set(e.matches);

let paper: MediaQueryList | null = null;

function listen(tell: () => void) {
  paper ??= matchMedia("print");
  if (told.size === 0) {
    window.addEventListener("beforeprint", start);
    window.addEventListener("afterprint", end);
    paper.addEventListener("change", change);
  }
  told.add(tell);
  return () => {
    told.delete(tell);
    if (told.size > 0) return;
    window.removeEventListener("beforeprint", start);
    window.removeEventListener("afterprint", end);
    paper?.removeEventListener("change", change);
    printing = false;
  };
}
export const usePrinting = () => useSyncExternalStore(listen, () => printing);
