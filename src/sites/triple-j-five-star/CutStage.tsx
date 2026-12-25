import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { Star } from "./Star";

/**
 * The dish, the cut, and the gold line between them. `--fs-p` runs the whole stage: 0 is at rest
 * with both sides showing, 1 is all cut and, for `both`, -1 is all dish. A drag sets it by hand
 * and the button sends it the rest of the way.
 */
export function CutStage({
  className = "",
  side = "left",
  both = false,
  at,
  onAt,
  dish,
  under,
  over,
  children,
}: {
  className?: string;
  /** Where the navy side comes in from. */
  side?: "left" | "right";
  both?: boolean;
  at: number;
  onAt: (next: number) => void;
  dish: ReactNode;
  /** Painted on the navy side, holding still while the line passes over it. */
  under?: ReactNode;
  /** The raw cut, riding on the line. */
  over?: ReactNode;
  children?: ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; from: number; p: number; last: number; time: number; speed: number; on: boolean } | null>(null);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    const el = stage.current;
    if (!el || held) return;
    el.style.setProperty("--fs-p", String(at));
  }, [at, held]);

  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || (e.target as Element).closest("a, button")) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: at, p: at, last: e.clientX, time: e.timeStamp, speed: 0, on: false };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    const el = stage.current;
    if (!d || !el || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.on) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
      d.on = true;
      el.setPointerCapture(e.pointerId);
      setHeld(true);
    }
    const gone = Math.max(1, e.timeStamp - d.time);
    d.speed = 0.6 * d.speed + 0.4 * ((e.clientX - d.last) / gone);
    d.last = e.clientX;
    d.time = e.timeStamp;
    const toward = side === "left" ? 1 : -1;
    d.p = Math.min(1, Math.max(both ? -1 : 0, d.from + (toward * dx * (both ? 1.7 : 1.35)) / el.clientWidth));
    el.style.setProperty("--fs-p", String(d.p));
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.on) return;
    setHeld(false);
    const speed = side === "left" ? d.speed : -d.speed;
    if (both) onAt(Math.abs(speed) > 0.7 ? Math.sign(speed) : d.p);
    else onAt(speed > 0.35 || (speed > -0.35 && d.p > (d.from > 0.5 ? 0.65 : 0.35)) ? 1 : 0);
  }

  return (
    <div
      ref={stage}
      className={`fs-stage ${className}`}
      data-side={side}
      data-held={held || undefined}
      style={{ "--fs-p": at } as CSSProperties}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onDragStart={(e) => e.preventDefault()}
    >
      <div className="fs-dish">{dish}</div>
      <div className="fs-slab" aria-hidden={under ? undefined : true}>
        <div className="fs-slab-face">{under && <div className="fs-under">{under}</div>}</div>
        <span className="fs-line">
          <Star className="fs-grip" />
        </span>
      </div>
      {over && <div className="fs-over">{over}</div>}
      {children}
    </div>
  );
}

/** Dish and cut wording share one spot, so the next step is always under the same thumb. */
export function StageText({ cut, dishText, cutText }: { cut: boolean; dishText: ReactNode; cutText: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const before = useRef(cut);
  useEffect(() => {
    if (before.current === cut) return;
    before.current = cut;
    // The button that was pressed has just left, so its replacement takes the focus.
    const lost = document.activeElement === document.body || box.current?.contains(document.activeElement);
    if (lost) box.current?.querySelector<HTMLElement>(`[data-face="${cut ? "cut" : "dish"}"] [data-next]`)?.focus({ preventScroll: true });
  }, [cut]);
  return (
    <div ref={box} className="fs-text">
      <div className="fs-face" data-face="dish" data-on={!cut || undefined} inert={cut}>
        {dishText}
      </div>
      <div className="fs-face" data-face="cut" data-on={cut || undefined} inert={!cut}>
        {cutText}
      </div>
    </div>
  );
}
