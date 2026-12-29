/** The slowest second tap of a double tap, and how far from the first a finger lands. The time is the same as in `oneTap`. */
const AGAIN = 600;
const REACH = 32;
/** A busy phone hands over a tap late. It counts from when the finger came down, so we go on listening a little longer. */
const LATE = 1000;

export interface Tap {
  x: number;
  y: number;
}
type Listens = Pick<Window, "addEventListener" | "removeEventListener" | "setTimeout">;

/**
 * Something just went, or came, under a finger. The second half of a double tap lands on whatever is there now: a phone
 * number, or a row that wasn't there a moment ago. For a moment a tap in that same spot does nothing. A tap anywhere else
 * works at once, and so does the keyboard, whose clicks come with no count.
 */
export function ignoreSameSpot({ x, y }: Tap, on: Listens = window, now = performance.now()): void {
  const stop = (e: MouseEvent) => {
    if (e.detail === 0 || e.timeStamp - now > AGAIN || Math.hypot(e.clientX - x, e.clientY - y) > REACH) return;
    e.preventDefault();
    e.stopPropagation();
  };
  // A press moves the focus before the click comes, and a box behind would bring up the keyboard.
  on.addEventListener("mousedown", stop, true);
  on.addEventListener("click", stop, true);
  on.setTimeout(() => {
    on.removeEventListener("mousedown", stop, true);
    on.removeEventListener("click", stop, true);
  }, AGAIN + LATE);
}
