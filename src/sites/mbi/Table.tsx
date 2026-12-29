import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { HOURS, hourAt } from "./hours";
import { HINTS, paneStyle, PICTURES, timeAt, useMedia, usePicture } from "./light";
import { Painting } from "./Painting";
import { Sky, type Light } from "./Sky";
import { secondTap } from "./tapped";

const LAST = HOURS.length - 1;

/** What the picture is showing, for everything around it that has to match. */
export interface Shown {
  shown: number;
  /** False until the first painting is up. */
  painted: boolean;
}

/** The hours either side of `at` that have arrived without a gap: as far as the light may go. */
function reach(ready: readonly number[], at: number): [number, number] {
  let lo = at;
  let hi = at;
  while (ready.includes(lo - 1)) lo -= 1;
  while (ready.includes(hi + 1)) hi += 1;
  return [lo, hi];
}

/**
 * The table by the window. Dragging the sun, or changing `hour`, moves the light and what's on the table.
 *
 * Two clocks, kept apart. The light follows the finger, or glides for a moment after a tap, and is written straight to
 * the page. What's on the table is one hour or another: it changes in one crossfade, and `onScene` tells the lettering
 * and the packs to change from the same frame, at the same pace.
 */
export function Table({ hour, shown, painted, onHour, onScene }: { hour: number; onHour: (hour: number) => void; onScene: (scene: Shown) => void } & Shown) {
  const picture = usePicture();
  const { w, h } = PICTURES[picture];
  const still = useMedia("(prefers-reduced-motion: reduce)");
  const [dragging, setDragging] = useState(false);
  const [touched, setTouched] = useState(false);
  const [loaded, setLoaded] = useState<ReadonlySet<string>>(new Set());
  const light = useRef<Light>(null);
  const at = useRef(hour);
  const moveTo = useCallback((t: number) => {
    at.current = t;
    light.current?.(t);
  }, []);

  // How much of each painting shows. Together they always make one whole, however often the hour changes on the way.
  const tables = useRef<(HTMLDivElement | null)[]>([]);
  const parts = useRef(HOURS.map((_, i) => Number(i === shown)));
  const settle = useCallback(() => tables.current.forEach((table, i) => table && (table.style.opacity = String(parts.current[i]))), []);
  useLayoutEffect(settle);

  const ready = HOURS.map((_, i) => i).filter((i) => loaded.has(`${picture}-${i}`));
  const first = ready.length === 0;
  const here = ready.includes(hour);

  // A beat after the first painting is up, everything else may start to load.
  useEffect(() => {
    if (first || painted) return;
    const timer = window.setTimeout(() => onScene({ shown, painted: true }), 200);
    return () => window.clearTimeout(timer);
  }, [first, painted, shown, onScene]);

  // The table changes the moment its painting is ready, and never before. Until then the last hour stays whole, words and all.
  useLayoutEffect(() => {
    if (!dragging && (here || first) && shown !== hour) onScene({ shown: hour, painted });
  }, [dragging, here, first, shown, hour, painted, onScene]);

  // One table gives way to the next: the new one grows by the clock and the rest share what's left.
  useLayoutEffect(() => {
    const turn = still ? 0 : dragging ? 260 : 440;
    let last = 0;
    let next = requestAnimationFrame(function step(now) {
      const was = parts.current[shown] ?? 0;
      const is = turn && last ? Math.min(1, was + Math.min(34, now - last) / turn) : turn ? was : 1;
      last = now;
      parts.current = parts.current.map((part, i) => (i === shown ? is : was < 1 ? (part * (1 - is)) / (1 - was) : 0));
      settle();
      if (is < 1) next = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(next);
  }, [shown, dragging, still, settle]);

  // The light catches up with the hour. A new drag stops it at once, before a frame of it can land under the finger.
  const frame = useRef(0);
  useEffect(() => {
    if (dragging || at.current === hour || !(here || first)) return;
    const start = at.current;
    if (still || first) return moveTo(hour);
    const span = 380 + 60 * Math.abs(hour - start);
    let began = 0;
    frame.current = requestAnimationFrame(function step(now) {
      began ||= now;
      const f = Math.min(1, (now - began) / span);
      moveTo(f === 1 ? hour : start + (hour - start) * (f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) ** 2));
      if (f < 1) frame.current = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame.current);
  }, [hour, here, first, dragging, still, moveTo]);

  // A finger that lands on the window may be scrolling the page. It drags the sun after 10 px sideways, or picks an hour with a clean tap.
  const finger = useRef<{ x: number; y: number } | null>(null);
  const before = useRef(hour);
  const timeUnder = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return timeAt((e.clientX - box.left) / box.width, picture);
  };
  function take(e: PointerEvent<HTMLDivElement>) {
    finger.current = null;
    e.currentTarget.setPointerCapture(e.pointerId);
    before.current = hour;
    cancelAnimationFrame(frame.current);
    setDragging(true);
    setTouched(true);
    follow(e);
  }
  function follow(e: PointerEvent<HTMLDivElement>) {
    const asked = timeUnder(e);
    onHour(Math.round(asked));
    if (first) return;
    // The sun waits at the last painting that has arrived.
    const [lo, hi] = reach(ready, shown);
    const t = Math.min(hi, Math.max(lo, asked));
    moveTo(still ? Math.round(t) : t);
    // Under a finger the table changes at halfway, and stays changed however long the sun is held there.
    if (Math.round(t) !== shown) onScene({ shown: Math.round(t), painted });
  }

  function step(e: KeyboardEvent<HTMLDivElement>) {
    const next = { ArrowRight: hour + 1, ArrowUp: hour + 1, ArrowLeft: hour - 1, ArrowDown: hour - 1, Home: 0, End: LAST }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setTouched(true);
    onHour(Math.max(0, Math.min(LAST, next)));
  }

  const [hintX, hintY] = HINTS[picture][shown] ?? [0, 0];
  return (
    <div className="mbi-picture" data-held={dragging || undefined} style={{ background: hourAt(shown).wall }}>
      <div className="mbi-room" style={{ aspectRatio: `${w} / ${h}` }}>
        <Sky key={picture} hour={shown} picture={picture} painted={painted} at={at} light={light} />
        <div className="mbi-tables">
          {HOURS.map(
            (item, i) =>
              // The hour on screen comes first. Once it's up, the rest of the day follows, so every tap finds its painting waiting.
              (i === hour || painted || loaded.has(`${picture}-${i}`)) && (
                <div key={`${picture}-${item.id}`} ref={(el) => void (tables.current[i] = el)} data-on={i === shown || undefined}>
                  <Painting
                    name={`${picture}-${i}`}
                    alt={i === shown ? item.picture : ""}
                    width={w}
                    height={h}
                    priority={i === hour ? "high" : "low"}
                    onReady={() => setLoaded((was) => new Set(was).add(`${picture}-${i}`))}
                  />
                </div>
              ),
          )}
        </div>
        {!touched && shown === hour && (
          <p key={shown} className="mbi-hint" aria-hidden="true" data-moon={shown === 0 || shown > 3 || undefined} style={{ left: `${(hintX / w) * 100}%`, top: `${(hintY / h) * 100}%` }}>
            {shown > 0 && <span>‹ </span>}
            {shown === 0 || shown > 3 ? "Drag the moon" : "Drag the sun"}
            {shown < LAST && <span> ›</span>}
          </p>
        )}
        <div
          className="mbi-window"
          role="slider"
          tabIndex={0}
          aria-label="Time of day"
          aria-valuemin={0}
          aria-valuemax={LAST}
          aria-valuenow={hour}
          aria-valuetext={`${hourAt(hour).name}, ${hourAt(hour).time}`}
          data-dragging={dragging || undefined}
          style={paneStyle(picture)}
          onKeyDown={step}
          onPointerDown={(e) => {
            if (e.button !== 0 || !e.isPrimary || secondTap(e)) return;
            if (e.pointerType === "mouse") take(e);
            else finger.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            if (!e.isPrimary) return;
            if (dragging) return follow(e);
            const from = finger.current;
            if (!from) return;
            const across = Math.abs(e.clientX - from.x);
            const down = Math.abs(e.clientY - from.y);
            if (across >= 10 && across > down) take(e);
            else if (down >= 10) finger.current = null;
          }}
          onPointerUp={(e) => {
            if (!e.isPrimary) return;
            // Where it lets go is the hour, for the painting, the sky, the packs and the links alike.
            if (dragging) follow(e);
            else if (finger.current) {
              setTouched(true);
              onHour(Math.round(timeUnder(e)));
            }
            finger.current = null;
            setDragging(false);
          }}
          // The page took the finger for a scroll, so the hour goes back to what it was.
          onPointerCancel={(e) => {
            if (!e.isPrimary) return;
            finger.current = null;
            if (dragging) onHour(before.current);
            setDragging(false);
          }}
        />
      </div>
    </div>
  );
}
