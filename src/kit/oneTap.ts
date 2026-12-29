import { useEffect } from "react";

/** The slowest second tap of a double tap. */
const AGAIN = 600;
/** How far apart two taps of one finger land. */
const NEAR = 40;
/** A control that moved more than this isn't where the finger saw it. */
const STILL = 6;
/** What does something when it's tapped. The backdrop is there because a tap on it closes the slip. */
const PRESSABLE = "a, button, summary, input, select, textarea, label, [role=button], [role=tab], .kit-backdrop";

interface Seen {
  x: number;
  y: number;
  /** Its words and whether it's open: "Show all" that now says "Show less" is a different control. */
  says: string;
}
interface Tap {
  x: number;
  y: number;
  at: number;
  on: Element | null;
  there: Map<Element, Seen>;
}

const pressable = (at: EventTarget | null) => (at as Element | null)?.closest?.(PRESSABLE) ?? null;

function see(el: Element): Seen {
  const { left, top } = el.getBoundingClientRect();
  return { x: left, y: top, says: `${el.getAttribute("aria-expanded") ?? ""} ${el.matches("a, button, summary") ? el.textContent : ""}` };
}

/**
 * A double tap is one tap. The first may open, close or move something, and then the second lands on what wasn't there
 * when the finger came down. That one does nothing. What was already in reach and hasn't moved still works straight away:
 * the button beside it, an arrow tapped twice, a word chosen in a box. So does the keyboard.
 */
export function guardTaps(page: Document): () => void {
  let last: Tap | null = null;

  const strays = (e: MouseEvent) => {
    if (!last || e.timeStamp - last.at > AGAIN || Math.hypot(e.clientX - last.x, e.clientY - last.y) > NEAR) return false;
    const on = pressable(e.target);
    if (!on) return false;
    // A tap on a label comes again as a click on its box.
    if (last.on && (last.on as HTMLLabelElement).control === on) return false;
    const was = last.there.get(on);
    if (!was) return true;
    const now = see(on);
    return now.says !== was.says || Math.abs(now.x - was.x) > STILL || Math.abs(now.y - was.y) > STILL;
  };
  const stop = (e: MouseEvent) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  // A press moves the focus before the click comes.
  const onDown = (e: MouseEvent) => {
    if (strays(e)) stop(e);
  };
  const onClick = (e: MouseEvent) => {
    // The keyboard's own clicks, and a script's, have no place on the screen.
    if (e.detail === 0) return;
    if (strays(e)) {
      stop(e);
      return;
    }
    const { clientX: x, clientY: y, timeStamp: at } = e;
    const on = pressable(e.target);
    const there = new Map<Element, Seen>();
    if (on) there.set(on, see(on));
    for (let dx = -NEAR; dx <= NEAR; dx += NEAR / 2)
      for (let dy = -NEAR; dy <= NEAR; dy += NEAR / 2) {
        const it = pressable(page.elementFromPoint(x + dx, y + dy));
        if (it && !there.has(it)) there.set(it, see(it));
      }
    last = { x, y, at, on, there };
  };
  page.addEventListener("mousedown", onDown, true);
  page.addEventListener("click", onClick, true);
  return () => {
    page.removeEventListener("mousedown", onDown, true);
    page.removeEventListener("click", onClick, true);
  };
}

export function useOneTap() {
  useEffect(() => guardTaps(document), []);
}
