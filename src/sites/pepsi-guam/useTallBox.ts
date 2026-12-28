import { useLayoutEffect, useState, type RefObject } from "react";

/** What the browser can't do for itself: a box that grows with its words. */
const GROWS = CSS.supports("field-sizing", "content");
const LINE = 24;

/** The search box is as tall as what is in it, in whole lines, up to a limit in the styles. Past that it can be opened out. */
export function useTallBox(box: RefObject<HTMLTextAreaElement | null>, text: string) {
  const [over, setOver] = useState(false);
  const [open, setOpen] = useState(false);
  const long = over || open;
  // Emptied, the next order starts at its usual size.
  if (open && !text) setOpen(false);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      if (!GROWS) {
        el.rows = 1;
        el.rows = Math.max(1, Math.round(el.scrollHeight / LINE));
      }
      setOver(el.scrollHeight > el.clientHeight + 1);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [box, text, open]);
  return { long, open, setOpen };
}
