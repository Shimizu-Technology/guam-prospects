import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { askAbout, useAsk, type Ask } from "./ask";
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
  /** A finger goes sideways only, since up and down are how it scrolls. A mouse can go any way. */
  touch: boolean;
  /** Moving mostly sideways, so how far across decides, whatever is holding the star. */
  level: boolean;
  /** Smoothed travel toward the cut, so a flick and a change of mind both count. */
  drift: number;
  on: boolean;
}

/** How close the star's middle may get to the edge, so 28px stays clear beside it. Matches --inset in the theme. */
const INSET = 56;
/** Once a buyer has moved one star, by hand or with "See it raw", they know, and every picture drops its hint. */
let known = false;
const waiting = new Set<() => void>();
const useKnown = () =>
  useSyncExternalStore(
    (tell) => {
      waiting.add(tell);
      return () => waiting.delete(tell);
    },
    () => known,
    () => false,
  );
const learn = () => {
  known = true;
  waiting.forEach((tell) => tell());
};

const within = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/**
 * The dish, the cut, and the gold line between them. `--fs-p` runs the whole stage: 0 is at rest
 * with the dish whole and the cut just coming in, and 1 is all cut. The star is the handle. It goes
 * with the finger, the line follows at its own angle, and letting go finishes the move.
 */
export function CutStage({
  className = "",
  side = "left",
  at,
  onAt,
  label,
  says,
  hint,
  dish,
  under,
  credit,
  children,
}: {
  className?: string;
  /** Where the second picture comes in from. */
  side?: "left" | "right";
  at: number;
  onAt: (next: number) => void;
  /** What the star does, for a screen reader. */
  label: string;
  /** What's showing at each end. Every stop between says how much of it is raw and how much is cooked. */
  says: [cooked: string, raw: string];
  /** Which way the star goes. Left out where the words need its place. */
  hint?: string;
  dish: ReactNode;
  /** Painted on the second side, holding still while the line passes over it. */
  under: ReactNode;
  /** Who filmed it. */
  credit?: string | false;
  children?: ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const hold = useRef<Hold | null>(null);
  const dragged = useRef(false);
  const tapped = useRef(-1000);
  const [held, setHeld] = useState(false);
  const told = useKnown();

  useEffect(() => {
    if (at > 0) learn();
  }, [at]);

  useEffect(() => {
    const el = stage.current;
    if (!el || held) return;
    el.style.setProperty("--fs-p", String(at));
    el.style.setProperty("--fs-slide", "0px");
    // While the star is on its way, there's more room around it to catch it.
    el.dataset.moving = "";
    const timer = window.setTimeout(() => delete el.dataset.moving, 500);
    return () => window.clearTimeout(timer);
  }, [at, held]);

  function go(next: number) {
    learn();
    onAt(within(next, 0, 1));
  }

  /**
   * On a tall picture in a short window, the star can come to rest off the top. Once it's been let go, the page
   * moves just enough to bring it back. Never while it's held, and never for the buttons, which have to stay under the thumb.
   */
  function follow(next: number) {
    const el = stage.current;
    if (!el) return;
    const { along, across, rest, end } = layout();
    const css = getComputedStyle(rail.current as Element);
    const [first, last] = ["--fs-from", "--fs-to"].map((name) => parseFloat(css.getPropertyValue(name))) as Point;
    const box = el.getBoundingClientRect();
    const middle = box.top + el.clientTop + el.clientHeight / 2 + (first + (last - first) * next) * along[1] + (rest + (end - rest) * next) * across[1];
    const room = 50;
    const off = middle < room ? middle - room : middle > window.innerHeight - room ? middle - window.innerHeight + room : 0;
    if (off !== 0) window.scrollBy({ top: off, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  /** The line's angle and its stopping places, in pixels, as the stylesheet has them right now. */
  function layout() {
    const css = getComputedStyle(rail.current as Element);
    const px = (name: string) => parseFloat(css.getPropertyValue(name));
    const turn = (px("--fs-turn") * Math.PI) / 180;
    const along: Point = [Math.cos(turn), Math.sin(turn)];
    const across: Point = [-Math.sin(turn), Math.cos(turn)];
    const rest = px("--fs-rest");
    const end = px("--fs-end");
    // How far from the left the star is at each end of its trip.
    const from = px("--fs-from") * along[0] + rest * across[0];
    const to = px("--fs-to") * along[0] + end * across[0];
    return { along, across, grip: px("--fs-grip"), rest, end, from, to, high: px("--fs-high") };
  }

  /** How far a movement went toward the cut. */
  function toward(h: Hold, [x, y]: Point) {
    if (h.level) return side === "left" ? x : -x;
    const { across } = layout();
    return -(x * across[0] + y * across[1]);
  }

  function down(e: PointerEvent<HTMLDivElement>) {
    dragged.current = false;
    if (e.button !== 0 || !stage.current) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Some browsers refuse. The drag still works while the pointer stays on the star.
    }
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
      touch: e.pointerType !== "mouse",
      level: e.pointerType !== "mouse",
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
      const x = Math.abs(moved[0]);
      const y = Math.abs(moved[1]);
      if (h.touch ? x < 10 || x <= y : Math.hypot(x, y) < 6) return;
      h.on = true;
      h.level = h.touch || x >= y;
      dragged.current = true;
      setHeld(true);
      el.dataset.held = "";
    }
    h.drift = 0.7 * h.drift + toward(h, [e.clientX - h.last[0], e.clientY - h.last[1]]);
    h.last = [e.clientX, e.clientY];
    const { along, across, rest, end, from, to, high } = layout();
    if (h.level) {
      // The finger or the mouse sets how far across the star is, and the star keeps to its own diagonal.
      h.p = within((h.star[0] + moved[0] - from) / (to - from), 0, 1);
      el.style.setProperty("--fs-p", String(h.p));
      el.style.setProperty("--fs-slide", "0px");
      return;
    }
    const halfWide = Math.max(0, el.clientWidth / 2 - INSET);
    const halfTall = Math.max(0, el.clientHeight / 2 - INSET);
    const spot: Point = [within(h.star[0] + moved[0], -halfWide, halfWide), within(h.star[1] + moved[1], -high, halfTall)];
    const edge = within(spot[0] * across[0] + spot[1] * across[1], end, rest);
    h.p = (rest - edge) / (rest - end);
    el.style.setProperty("--fs-p", String(h.p));
    // The star's own place on the line changes as the line moves, so it's read after that.
    el.style.setProperty("--fs-slide", `${spot[0] * along[0] + spot[1] * along[1] - layout().grip}px`);
  }

  function up(e: PointerEvent<HTMLDivElement>) {
    const h = hold.current;
    if (!h || h.id !== e.pointerId) return;
    hold.current = null;
    if (h.on) setHeld(false);
    // The browser took the finger to scroll with. The picture goes back as it was.
    if (e.type === "pointercancel") return;
    const moved: Point = [e.clientX - h.finger[0], e.clientY - h.finger[1]];
    // A short nudge up or down isn't a tap.
    if (h.touch && (Math.abs(moved[1]) > 6 || Math.abs(moved[0]) >= 10)) dragged.current = true;
    if (!h.on) return;
    const travel = toward(h, moved);
    // The last thing the finger did decides. If it had stopped, the whole drag does.
    const way = Math.abs(h.drift) > 4 ? h.drift : travel;
    const next = Math.abs(travel) < 12 ? at : way > 0 ? 1 : 0;
    if (Math.abs(travel) >= 12) go(next);
    follow(next);
  }

  function key(e: KeyboardEvent<HTMLDivElement>) {
    // Up always brings the cut in. Sideways, the star goes the way of the key.
    const across = side === "left" ? 0.25 : -0.25;
    const other = at > 0.5 ? 0 : 1;
    const next: Record<string, number> = {
      ArrowRight: at + across,
      ArrowLeft: at - across,
      ArrowUp: at + 0.25,
      ArrowDown: at - 0.25,
      PageUp: at + 0.5,
      PageDown: at - 0.5,
      Home: 0,
      End: 1,
      Enter: other,
      " ": other,
    };
    const to = next[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
    follow(within(to, 0, 1));
  }

  const share = Math.round(at * 100);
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
          aria-orientation="horizontal"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={share}
          aria-valuetext={share <= 0 ? says[0] : share >= 100 ? says[1] : share === 50 ? "Half cooked, half raw" : `${share} percent raw, ${100 - share} percent cooked`}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onKeyDown={key}
          onClick={(e) => {
            // A double tap is one tap, even when the star hasn't left the finger yet.
            if (dragged.current || (e.detail > 0 && e.timeStamp - tapped.current < 600)) return;
            tapped.current = e.timeStamp;
            const next = at > 0.5 ? 0 : 1;
            go(next);
            follow(next);
          }}
        >
          <Star />
        </div>
      </div>
      {hint && !told && (
        <p className="fs-hint" aria-hidden="true">
          {hint}
        </p>
      )}
      {credit && <p className="fs-credit">{credit}</p>}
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
export function StageText({ className, turned, before, after, cut, thing = cut.said, first, see, back, onTurn }: { className: string; turned: boolean; before: ReactNode; after: ReactNode; cut: Cut; thing?: string; /** The question before the cut has been named. */ first?: { says: string; ask: () => Ask }; see: string; back: string; onTurn: () => void }) {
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
        <button type="button" className="fs-btn" onClick={() => ask(first && !turned ? first.ask() : askAbout(cut))}>
          {first ? <Swap turned={turned} off={first.says} on={`Ask about ${thing}`} /> : `Ask about ${thing}`}
        </button>
        <button type="button" className="fs-quiet" onClick={onTurn}>
          <Swap turned={turned} off={see} on={back} />
        </button>
      </div>
    </div>
  );
}
