import { useLayoutEffect, useMemo, useRef, type PointerEvent } from "react";

interface Hold {
  id: number;
  /** Where the finger went down. */
  x: number;
  y: number;
  /** Where the slide was then, and how many pixels it is to a millimeter. */
  from: number;
  scale: number;
  /** How far it goes sideways before it's a drag. */
  slop: number;
  moving: boolean;
  /** The furthest it has gone sideways, in pixels. */
  far: number;
  /** It turned into a scroll. This is how far down the page and the finger were. */
  scroll?: { top: number; y: number };
}

const SLOP = { touch: 6, mouse: 2 };

/**
 * How far the slide goes for a finger this far from where it went down. It rests until the finger has gone far enough to be a drag,
 * then catches up over the next few pixels, so nothing jumps and nothing is lost. Back where the finger went down, it's back where it began.
 */
function follow(dx: number, slop: number) {
  const far = Math.abs(dx);
  if (far <= slop) return 0;
  return far >= slop * 4 ? dx : (Math.sign(dx) * (far - slop) * 4) / 3;
}

/**
 * Dragging the caliper. A press alone never changes the rim. On touch it waits for a move that has gone a little way sideways
 * and further sideways than up or down, so a scroll that starts on the caliper stays a scroll, even a slanted one.
 * When the browser takes the touch over, or the finger goes further up or down than it ever went sideways, the slide goes
 * back to where it was, with the cup and lid that were picked. By then the browser has left the touch to us, so the page follows the finger from here.
 */
export function useSlide(on: { take: () => { at: number; scale: number }; move: (mm: number, /** The finger is back where it went down. */ home: boolean) => void; drop: () => void; cancel: () => void; tap?: (e: PointerEvent) => void }) {
  const hold = useRef<Hold | null>(null);
  const calls = useRef(on);
  useLayoutEffect(() => {
    calls.current = on;
  });
  return useMemo(() => {
    function end(e: PointerEvent, how: "up" | "cancel") {
      const held = hold.current;
      if (!held || held.id !== e.pointerId) return;
      hold.current = null;
      if (held.scroll) return;
      if (held.moving) calls.current[how === "cancel" ? "cancel" : "drop"]();
      else if (how === "up") calls.current.tap?.(e);
    }
    return {
      onPointerDown: (e: PointerEvent) => {
        if (e.button !== 0 || !e.isPrimary) return;
        hold.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: 0, scale: 1, slop: e.pointerType === "mouse" ? SLOP.mouse : SLOP.touch, moving: false, far: 0 };
      },
      onPointerMove: (e: PointerEvent) => {
        const held = hold.current;
        if (!held || held.id !== e.pointerId) return;
        if (held.scroll) return window.scrollTo({ top: held.scroll.top + held.scroll.y - e.clientY, behavior: "instant" });
        const [dx, dy] = [Math.abs(e.clientX - held.x), Math.abs(e.clientY - held.y)];
        held.far = Math.max(held.far, dx);
        // A drag that has gone a long way sideways may drift as it comes back. Going mostly up or down is a scroll, however it started.
        if (held.moving && e.pointerType !== "mouse" && dy > 14 && dy > dx && (held.far < 42 || dy > held.far * 1.25)) {
          held.scroll = { top: window.scrollY, y: e.clientY };
          calls.current.cancel();
          return;
        }
        if (!held.moving) {
          if (e.pointerType !== "mouse" && dy > 6 && dy >= dx) {
            hold.current = null;
            return;
          }
          if (dx < held.slop) return;
          const { at, scale } = calls.current.take();
          Object.assign(held, { moving: true, from: at, scale });
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        const gone = follow(e.clientX - held.x, held.slop);
        calls.current.move(held.from + gone / held.scale, gone === 0);
      },
      onPointerUp: (e: PointerEvent) => end(e, "up"),
      onPointerCancel: (e: PointerEvent) => end(e, "cancel"),
      onPointerLeave: () => {
        if (hold.current && !hold.current.moving) hold.current = null;
      },
    };
  }, []);
}
