import { useEffect } from "react";

/** The slowest second tap of a double tap. */
const AGAIN = 600;
/** How far apart two taps of one finger land. */
const NEAR = 40;
/** A control that moved more than this isn't where the finger saw it. */
const STILL = 6;
/**
 * What nobody does in the middle of a double tap: a swipe, which the browser takes the finger for, a letter, or a key.
 * It's `beforeinput` and not `input`, because a tap on a checkbox fires `input` too.
 */
const BETWEEN = ["pointercancel", "beforeinput", "keydown"];
/** What does something when it's tapped. The backdrop is there because a tap on it closes the slip. */
const PRESSABLE = "a, button, summary, input, select, textarea, label, [role=button], [role=tab], .kit-backdrop";

interface Seen {
  x: number;
  y: number;
  open: string | null;
  /** The words that show. "Show all" that now says "Show less" is a different control. */
  says: string;
}
interface Tap {
  x: number;
  y: number;
  at: number;
  on: Element;
  there: Map<Element, Seen>;
}

const pressable = (at: EventTarget | null) => (at as Element | null)?.closest?.(PRESSABLE) ?? null;

function see(el: Element): Seen {
  const { left, top } = el.getBoundingClientRect();
  return { x: left, y: top, open: el.getAttribute("aria-expanded"), says: el.matches("a, button, summary") ? (el as HTMLElement).innerText : "" };
}

/**
 * A double tap is one tap. The first may open, close or move something, and then the second lands on what wasn't there
 * when the finger came down. That one does nothing. What was already in reach and hasn't moved still works straight away:
 * the button beside it (even if the first tap changed its words), an arrow tapped twice, a word chosen in a box. So
 * does the keyboard, and so does the first tap after a swipe or after typing.
 */
export function guardTaps(page: Document): () => void {
  let last: Tap | null = null;

  const strays = (e: MouseEvent) => {
    if (!last || e.timeStamp - last.at > AGAIN || Math.hypot(e.clientX - last.x, e.clientY - last.y) > NEAR) return false;
    const on = pressable(e.target);
    if (!on) return false;
    // A tap on a label comes again as a click on its box.
    if ((last.on as HTMLLabelElement).control === on) return false;
    const was = last.there.get(on);
    if (!was) return true;
    const now = see(on);
    return now.open !== was.open || (on === last.on && now.says !== was.says) || Math.abs(now.x - was.x) > STILL || Math.abs(now.y - was.y) > STILL;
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
    const on = pressable(e.target);
    // A tap that pressed nothing changed nothing, so the next one is meant.
    if (!on || on.matches(":disabled")) return;
    const { clientX: x, clientY: y, timeStamp: at } = e;
    const there = new Map([[on, see(on)]]);
    for (let dx = -NEAR; dx <= NEAR; dx += NEAR / 2)
      for (let dy = -NEAR; dy <= NEAR; dy += NEAR / 2) {
        const it = pressable(page.elementFromPoint(x + dx, y + dy));
        if (it && !there.has(it)) there.set(it, see(it));
      }
    last = { x, y, at, on, there };
  };
  const forget = () => {
    last = null;
  };
  BETWEEN.forEach((type) => page.addEventListener(type, forget, true));
  page.addEventListener("mousedown", onDown, true);
  page.addEventListener("click", onClick, true);
  return () => {
    BETWEEN.forEach((type) => page.removeEventListener(type, forget, true));
    page.removeEventListener("mousedown", onDown, true);
    page.removeEventListener("click", onClick, true);
  };
}

export function useOneTap() {
  useEffect(() => guardTaps(document), []);
}
