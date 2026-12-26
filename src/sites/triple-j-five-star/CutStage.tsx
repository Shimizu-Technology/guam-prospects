import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { askAbout, useAsk } from "./ask";
import type { Cut } from "./data";
import { Star } from "./Star";

type Point = [number, number];
interface Hold {
  id: number;
  /** Where the finger landed, and where the star's middle was at that moment. */
  finger: Point;
  star: Point;
  p: number;
  last: Point;
  /** Smoothed travel across the line, so a flick and a change of mind both count. */
  drift: number;
  on: boolean;
}

/** How close the star's middle may get to the edge, so 28px stays clear beside it. Matches --inset in the theme. */
const INSET = 56;
const within = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/**
 * The dish, the cut, and the gold line between them. `--fs-p` runs the whole stage: 0 is at rest
 * with both sides showing, 1 is all cut and, for `both`, -1 is all dish. The star is the handle.
 * It stays under the finger, the line follows at its own angle, and letting go finishes the move.
 */
export function CutStage({
  className = "",
  side = "left",
  both = false,
  at,
  onAt,
  label,
  says,
  way,
  dish,
  under,
  children,
}: {
  className?: string;
  /** Where the second picture comes in from. */
  side?: "left" | "right";
  both?: boolean;
  at: number;
  onAt: (next: number) => void;
  /** What the star does, for a screen reader. */
  label: string;
  /** What's showing at the start, near the middle and at the end, and what the percentage counts. */
  says: [start: string, middle: string, end: string, counts: string];
  /** The direction on the star's tag. */
  way: ReactNode;
  dish: ReactNode;
  /** Painted on the second side, holding still while the line passes over it. */
  under: ReactNode;
  children?: ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const hold = useRef<Hold | null>(null);
  const dragged = useRef(false);
  const [held, setHeld] = useState(false);
  /** The tag goes once this star has been moved. The other pictures keep theirs, since each one goes its own way. */
  const [moved, setMoved] = useState(false);
  const [start] = useState(at);
  // "See it raw" moves it too, and a tag pointing off the picture would be wrong.
  if (!moved && at !== start) setMoved(true);
  const low = both ? -1 : 0;

  useEffect(() => {
    const el = stage.current;
    if (!el || held) return;
    el.style.setProperty("--fs-p", String(at));
    el.style.setProperty("--fs-slide", "0px");
  }, [at, held]);

  function go(next: number) {
    setMoved(true);
    onAt(within(next, low, 1));
  }

  /** The line's angle and its stopping places, in pixels, as the stylesheet has them right now. */
  function layout() {
    const css = getComputedStyle(rail.current as Element);
    const px = (name: string) => parseFloat(css.getPropertyValue(name));
    const turn = (px("--fs-turn") * Math.PI) / 180;
    return { along: [Math.cos(turn), Math.sin(turn)] as Point, across: [-Math.sin(turn), Math.cos(turn)] as Point, grip: px("--fs-grip"), rest: px("--fs-rest"), end: px("--fs-end"), back: px("--fs-back") };
  }

  function down(e: PointerEvent<HTMLDivElement>) {
    dragged.current = false;
    if (e.button !== 0 || !stage.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const el = stage.current;
    const box = el.getBoundingClientRect();
    // A stage can have a border, and everything in it is placed from inside that.
    const middle: Point = [box.left + el.clientLeft + el.clientWidth / 2, box.top + el.clientTop + el.clientHeight / 2];
    const star = e.currentTarget.getBoundingClientRect();
    const finger: Point = [e.clientX, e.clientY];
    hold.current = {
      id: e.pointerId,
      finger,
      star: [star.left + star.width / 2 - middle[0], star.top + star.height / 2 - middle[1]],
      p: Number(getComputedStyle(el).getPropertyValue("--fs-p")),
      last: finger,
      drift: 0,
      on: false,
    };
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const h = hold.current;
    const el = stage.current;
    if (!h || !el || h.id !== e.pointerId) return;
    const moved: Point = [e.clientX - h.finger[0], e.clientY - h.finger[1]];
    if (!h.on) {
      if (Math.hypot(...moved) < 6) return;
      h.on = true;
      dragged.current = true;
      setHeld(true);
      el.dataset.held = "";
    }
    const { along, across, rest, end, back } = layout();
    const halfWide = Math.max(0, el.clientWidth / 2 - INSET);
    const halfTall = Math.max(0, el.clientHeight / 2 - INSET);
    const spot: Point = [within(h.star[0] + moved[0], -halfWide, halfWide), within(h.star[1] + moved[1], -halfTall, halfTall)];
    const edge = within(spot[0] * across[0] + spot[1] * across[1], end, both ? back : rest);
    h.p = edge <= rest ? (rest - edge) / (rest - end) : -(edge - rest) / (back - rest);
    h.drift = 0.7 * h.drift - ((e.clientX - h.last[0]) * across[0] + (e.clientY - h.last[1]) * across[1]);
    h.last = [e.clientX, e.clientY];
    el.style.setProperty("--fs-p", String(h.p));
    // The star's own place on the line changes as the line moves, so it's read after that.
    el.style.setProperty("--fs-slide", `${spot[0] * along[0] + spot[1] * along[1] - layout().grip}px`);
  }

  function up(e: PointerEvent<HTMLDivElement>) {
    const h = hold.current;
    if (!h || h.id !== e.pointerId) return;
    hold.current = null;
    if (!h.on) return;
    setHeld(false);
    if (e.type === "pointercancel") return;
    const { across } = layout();
    const travel = -((e.clientX - h.finger[0]) * across[0] + (e.clientY - h.finger[1]) * across[1]);
    // The last thing the finger did decides. If it had stopped, the whole drag does.
    const way = Math.abs(h.drift) > 4 ? h.drift : travel;
    if (Math.abs(travel) < 12) return;
    const stops = both ? [-1, 0, 1] : [0, 1];
    // A star that started beside the edge may have had no room to move. The drag still counts.
    const stuck = Math.abs(h.p - at) < 0.02;
    const open = stops.filter((s) => !(stuck && s === at));
    const next = way > 0 ? open.find((s) => s > h.p - 0.02) : open.reverse().find((s) => s < h.p + 0.02);
    go(next ?? (way > 0 ? 1 : low));
  }

  function key(e: KeyboardEvent<HTMLDivElement>) {
    // The line leans, so on a stage that opens from the right the star goes up and to the left.
    const right = side === "left" ? 0.25 : -0.25;
    const next: Record<string, number> = {
      ArrowRight: at + right,
      ArrowLeft: at - right,
      ArrowUp: at + 0.25,
      ArrowDown: at - 0.25,
      PageUp: at + 0.5,
      PageDown: at - 0.5,
      Home: low,
      End: 1,
      Enter: at > 0.5 ? low : 1,
      " ": at > 0.5 ? low : 1,
    };
    const to = next[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
  }

  const share = Math.round(((at - low) / (1 - low)) * 100);
  return (
    <div
      ref={stage}
      className={`fs-stage ${className}`}
      data-side={side}
      data-held={held ? "" : undefined}
      style={{ "--fs-p": at } as CSSProperties}
      onDragStart={(e) => e.preventDefault()}
    >
      <div className="fs-dish">{dish}</div>
      <div className="fs-slab">
        <div className="fs-slab-face">
          <div className="fs-under">{under}</div>
        </div>
      </div>
      <div ref={rail} className="fs-rail">
        <div
          className="fs-grip"
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={share}
          aria-valuetext={share <= 0 ? says[0] : share >= 100 ? says[2] : Math.abs(share - 50) <= 10 ? says[1] : `${share} percent ${says[3]}`}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onKeyDown={key}
          onClick={() => {
            if (!dragged.current) go(at > 0.5 ? low : 1);
          }}
        >
          <Star />
          {!moved && <span aria-hidden="true">Drag {way}</span>}
        </div>
      </div>
      {children}
    </div>
  );
}

/** Two wordings in one spot. The longer one sets the size, so nothing around it moves. */
export function Swap({ on, off, turned }: { off: ReactNode; on: ReactNode; turned: boolean }) {
  return (
    <span className="fs-swap">
      <span aria-hidden={turned || undefined}>{off}</span>
      <span aria-hidden={!turned || undefined}>{on}</span>
    </span>
  );
}

/**
 * The words that go with a stage. The question comes first and stays put, whichever side is
 * showing. The quieter control moves the line. Both wordings share one spot, so nothing jumps.
 */
export function StageText({ className, turned, before, after, cut, thing = cut.said, see, back, onTurn }: { className: string; turned: boolean; before: ReactNode; after: ReactNode; cut: Cut; thing?: string; see: string; back: string; onTurn: () => void }) {
  const ask = useAsk();
  return (
    <div className={className}>
      <div className="fs-faces">
        <div className="fs-face" data-on={!turned || undefined}>
          {before}
        </div>
        <div className="fs-face" data-on={turned || undefined}>
          {after}
        </div>
      </div>
      <div className="fs-go">
        <button type="button" className="fs-btn" onClick={() => ask(askAbout(cut))}>
          Ask about {thing}
        </button>
        <button type="button" className="fs-quiet" onClick={onTurn}>
          <Swap turned={turned} off={see} on={back} />
        </button>
      </div>
    </div>
  );
}

/** The line lies flatter on a phone, so the star goes another way there. */
export function Way({ phone, wide }: { phone: string; wide: string }) {
  return (
    <>
      <span className="fs-narrow">{phone}</span>
      <span className="fs-broad">{wide}</span>
    </>
  );
}
