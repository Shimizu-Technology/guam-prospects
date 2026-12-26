import { useRef, type PointerEvent } from "react";

interface Hold {
  id: number;
  x: number;
  y: number;
  /** How far from the slide's edge it was taken hold of, in millimeters, so it never jumps to the pointer. */
  grip: number;
  moving: boolean;
}

/**
 * Dragging the caliper. A press alone never changes the rim. On touch it waits for a move that has gone 10 pixels sideways
 * and further sideways than up or down, so a scroll that starts on the caliper stays a scroll, even a slanted one.
 * When the browser takes the touch over, the slide goes back to where it was.
 */
export function useSlide({ read, onMove, onDrop, onCancel, onTap }: { read: (e: PointerEvent) => number; onMove: (mm: number) => void; onDrop: () => void; onCancel: () => void; onTap?: (mm: number) => void }) {
  const hold = useRef<Hold | null>(null);
  function end(e: PointerEvent, how: "up" | "cancel") {
    const held = hold.current;
    if (!held || held.id !== e.pointerId) return;
    hold.current = null;
    if (held.moving) (how === "cancel" ? onCancel : onDrop)();
    else if (how === "up") onTap?.(read(e));
  }
  return {
    /** Takes hold with the slide at `at`. */
    take: (e: PointerEvent, at: number) => {
      if (e.button !== 0 || !e.isPrimary) return;
      hold.current = { id: e.pointerId, x: e.clientX, y: e.clientY, grip: read(e) - at, moving: false };
    },
    handlers: {
      onPointerMove: (e: PointerEvent) => {
        const held = hold.current;
        if (!held || held.id !== e.pointerId) return;
        if (!held.moving) {
          const [dx, dy] = [Math.abs(e.clientX - held.x), Math.abs(e.clientY - held.y)];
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
