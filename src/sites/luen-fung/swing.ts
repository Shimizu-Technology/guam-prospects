/**
 * How the door moves. It's one heavy sheet on a chain: slow to break free, a long run, and it slows down
 * into its stop without a bounce. The same sum takes it from a standstill, from halfway, or out of
 * someone's hand at the speed they let go of it, so it can turn round anywhere without a jerk.
 */

/** How quickly it answers, per millisecond. Lower is heavier. */
const PULL = 0.0085;
/** This close to its stop, in pixels, it has landed. Nobody sees the door creep up the last of it, only that it isn't done. */
const LANDED = 1.5;

export interface Swing {
  /** Where the door is and how fast it's going, `t` milliseconds in. */
  at: (t: number) => { y: number; v: number };
  /** How long until it lands. */
  time: number;
}

/** From `from` to `to`, starting at `speed` pixels a millisecond. */
export function swing(from: number, to: number, speed = 0): Swing {
  const a = from - to;
  const b = speed + PULL * a;
  const c = PULL * b - (PULL * PULL * a) / 2;
  const free = (t: number) => {
    const fade = Math.exp(-PULL * t);
    const reach = a + b * t + c * t * t;
    return { y: to + reach * fade, v: (b + 2 * c * t - PULL * reach) * fade };
  };
  // Thrown hard enough to run past its stop, it's there when it reaches it.
  const past = (t: number) => (free(t).y - to) * (a || -speed) < 0;
  let time = 60;
  while (time < 2400 && !past(time) && (Math.abs(free(time).y - to) > LANDED || Math.abs(free(time).v) > 0.02)) time += 10;
  // What's left at the end is taken off a little at a time along the way, so it lands on the line and doesn't jump to it.
  const left = free(time).y - to;
  const at = (t: number) => {
    const { y, v } = free(t);
    const part = Math.min(1, t / time);
    return { y: y - left * part ** 3, v: v - (3 * left * part ** 2) / time };
  };
  return { at, time };
}

/** The whole run as places for the browser to play by itself, so nothing else on the page can hold it up. */
export function places(run: Swing, depth: number): Keyframe[] {
  const steps = Math.ceil(run.time / 16);
  return Array.from({ length: steps + 1 }, (_, i) => ({ transform: lift(i === steps ? Math.round(run.at(run.time).y) : run.at((i / steps) * run.time).y, depth) }));
}

/** `y` is how far down the door is: 0 lifted, `depth` on the sill. It's hung from the sill. */
export const lift = (y: number, depth: number) => `translate3d(0, ${(Math.min(depth, Math.max(-1, y)) - depth).toFixed(2)}px, 0)`;
