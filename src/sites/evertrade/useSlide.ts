import { useRef, type PointerEvent } from "react";

interface Hold {
  id: number;
  x: number;
  y: number;
  /** How far from the slide's edge it was taken hold of, in millimeters, so it never jumps to the pointer. */
  grip: number;
  moving: boolean;
  /** The furthest it has gone sideways, in pixels. */
  far: number;
  /** It turned into a scroll. This is how far down the page and the finger were. */
  scroll?: { top: number; y: number };
}

/**
 * Dragging the caliper. A press alone never changes the rim. On touch it waits for a move that has gone 10 pixels sideways
 * and further sideways than up or down, so a scroll that starts on the caliper stays a scroll, even a slanted one.
 * When the browser takes the touch over, or the finger goes further up or down than it ever went sideways, the slide goes
 * back to where it was, with the cup and lid that were picked. By then the browser has left the touch to us, so the page follows the finger from here.
 */
export function useSlide({ read, onMove, onDrop, onCancel, onTap }: { read: (e: PointerEvent) => number; onMove: (mm: number) => void; onDrop: () => void; onCancel: () => void; onTap?: (mm: number) => void }) {
  const hold = useRef<Hold | null>(null);
  function end(e: PointerEvent, how: "up" | "cancel") {
    const held = hold.current;
    if (!held || held.id !== e.pointerId) return;
    hold.current = null;
    if (held.scroll) return;
    if (held.moving) (how === "cancel" ? onCancel : onDrop)();
    else if (how === "up") onTap?.(read(e));
  }
  return {
    /** Takes hold with the slide at `at`. */
    take: (e: PointerEvent, at: number) => {
      if (e.button !== 0 || !e.isPrimary) return;
      hold.current = { id: e.pointerId, x: e.clientX, y: e.clientY, grip: read(e) - at, moving: false, far: 0 };
    },
    handlers: {
      onPointerMove: (e: PointerEvent) => {
        const held = hold.current;
        if (!held || held.id !== e.pointerId) return;
        if (held.scroll) return window.scrollTo({ top: held.scroll.top + held.scroll.y - e.clientY, behavior: "instant" });
        const [dx, dy] = [Math.abs(e.clientX - held.x), Math.abs(e.clientY - held.y)];
        held.far = Math.max(held.far, dx);
        // A drag that has gone a long way sideways may drift as it comes back. Going mostly up or down is a scroll, however it started.
        if (held.moving && e.pointerType !== "mouse" && dy > 14 && dy > dx && (held.far < 36 || dy > held.far * 1.25)) {
          held.scroll = { top: window.scrollY, y: e.clientY };
          onCancel();
          return;
        }
        if (!held.moving) {
          if (e.pointerType !== "mouse" && dy > 6 && dy >= dx) {
            hold.current = null;
            return;
          }
          if (dx < (e.pointerType === "mouse" ? 2 : 10)) return;
          held.moving = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        onMove(read(e) - held.grip);
      },
      onPointerUp: (e: PointerEvent) => end(e, "up"),
      onPointerCancel: (e: PointerEvent) => end(e, "cancel"),
      onPointerLeave: (e: PointerEvent) => {
        if (hold.current && !hold.current.moving) hold.current = null;
        void e;
      },
    },
  };
}
