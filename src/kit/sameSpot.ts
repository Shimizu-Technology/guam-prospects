/** How long a second tap may trail the first, and how far from it a finger lands. */
const TRAILS = 400;
const REACH = 32;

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
export function ignoreSameSpot({ x, y }: Tap, on: Listens = window): void {
  const stop = (e: MouseEvent) => {
    if (e.detail === 0 || Math.hypot(e.clientX - x, e.clientY - y) > REACH) return;
    e.preventDefault();
    e.stopPropagation();
  };
  on.addEventListener("click", stop, true);
  on.setTimeout(() => on.removeEventListener("click", stop, true), TRAILS);
}
