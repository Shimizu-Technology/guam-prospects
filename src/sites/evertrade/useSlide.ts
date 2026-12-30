import { useLayoutEffect, useMemo, useRef, type PointerEvent } from "react";

interface Hold {
  id: number;
  /** Where the finger went down. Once it drags, where the slide began to move with it. */
  x: number;
  y: number;
  /** Where the slide was then, and how many pixels it is to a millimeter. */
  from: number;
  scale: number;
  moving: boolean;
  /** The furthest it has gone sideways, in pixels. */
  far: number;
  /** It turned into a scroll. This is how far down the page and the finger were. */
  scroll?: { top: number; y: number };
}

/** How far a finger goes sideways before it's a drag. Only that much is held back, so a slow drag never jumps and a quick one loses nothing. */
const SLOP = 6;

/**
 * Dragging the caliper. A press alone never changes the rim. On touch it waits for a move that has gone a little way sideways
 * and further sideways than up or down, so a scroll that starts on the caliper stays a scroll, even a slanted one.
 * When the browser takes the touch over, or the finger goes further up or down than it ever went sideways, the slide goes
 * back to where it was, with the cup and lid that were picked. By then the browser has left the touch to us, so the page follows the finger from here.
 */
export function useSlide(on: { take: () => { at: number; scale: number }; move: (mm: number) => void; drop: () => void; cancel: () => void; tap?: (e: PointerEvent) => void }) {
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
        hold.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: 0, scale: 1, moving: false, far: 0 };
      },
      onPointerMove: (e: PointerEvent) => {
        const held = hold.current;
        if (!held || held.id !== e.pointerId) return;
        if (held.scroll) return window.scrollTo({ top: held.scroll.top + held.scroll.y - e.clientY, behavior: "instant" });
        const [dx, dy] = [Math.abs(e.clientX - held.x), Math.abs(e.clientY - held.y)];
        held.far = Math.max(held.far, dx);
        // A drag that has gone a long way sideways may drift as it comes back. Going mostly up or down is a scroll, however it started.
        if (held.moving && e.pointerType !== "mouse" && dy > 14 && dy > dx && (held.far < 36 || dy > held.far * 1.25)) {
          held.scroll = { top: window.scrollY, y: e.clientY };
          calls.current.cancel();
          return;
        }
        if (!held.moving) {
          if (e.pointerType !== "mouse" && dy > 6 && dy >= dx) {
            hold.current = null;
            return;
          }
          const slop = e.pointerType === "mouse" ? 2 : SLOP;
          if (dx < slop) return;
          const { at, scale } = calls.current.take();
          Object.assign(held, { moving: true, x: held.x + Math.sign(e.clientX - held.x) * slop, from: at, scale });
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        calls.current.move(held.from + (e.clientX - held.x) / held.scale);
      },
      onPointerUp: (e: PointerEvent) => end(e, "up"),
      onPointerCancel: (e: PointerEvent) => end(e, "cancel"),
      onPointerLeave: () => {
        if (hold.current && !hold.current.moving) hold.current = null;
      },
    };
  }, []);
}
