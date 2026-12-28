import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { HOURS, hourAt } from "./hours";
import { paneStyle, PICTURES, timeAt, useMedia, usePicture, type PictureName } from "./light";
import { Painting } from "./Painting";
import { Sky } from "./Sky";

const LAST = HOURS.length - 1;

/** One hour, still. The bare room stands in until `painted`, so a small picture never holds up the big one. */
export function StillTable({ hour, picture, sizes, painted }: { hour: number; picture: PictureName; sizes: string; painted: boolean }) {
  const { w, h } = PICTURES[picture];
  return (
    <div className="mbi-picture" style={{ aspectRatio: `${w} / ${h}`, background: hourAt(hour).wall }}>
      <Sky t={hour} picture={picture} hint={false} painted={painted} />
      {painted && <Painting name={`${picture}-${hour}`} width={w} height={h} sizes={sizes} lazy />}
    </div>
  );
}

/** What the picture is showing, for everything around it that has to match. */
export interface Shown {
  shown: number;
  dark: boolean;
  /** False until the first painting is up. */
  painted: boolean;
}

/** What is on the table at time t: two paintings, and how far the earlier one has given way to the later. */
interface Scene {
  under: number;
  over: number;
  mix: number;
}

const ease = (f: number) => {
  const c = Math.max(0, Math.min(1, f));
  return c * c * (3 - 2 * c);
};

/** A tap on another hour: the table it leaves, the one it goes to, and where the light set out from. */
interface Glide {
  from: number;
  to: number;
  start: number;
  /** Set off while the last one was still on its way, so the table changes in one blink instead of a long dissolve. */
  late: boolean;
}

/** Only paintings that have arrived are ever shown. An hour still on its way is passed over. */
function sceneAt(t: number, ready: readonly number[], glide: Glide | undefined): Scene {
  // Straight from one table to the other, whatever hours the light passes.
  if (glide) {
    const f = (t - glide.start) / (glide.to - glide.start);
    return { under: glide.from, over: glide.to, mix: glide.from === glide.to ? 0 : glide.late ? Number(f >= 0.5) : ease((f - 0.2) / 0.6) };
  }
  const under = ready.filter((i) => i <= t).at(-1) ?? ready[0] ?? 0;
  const over = ready.find((i) => i >= t) ?? under;
  const f = over > under ? (t - under) / (over - under) : 0;
  // Under a finger it's always one table or the other, wherever the sun is held.
  return { under, over, mix: Number(f >= 0.5) };
}

/**
 * The table by the window. Dragging the sun, or changing `hour`, moves the light and what's on the table.
 * `hour` is what the visitor asked for. `onScene` says what the picture is showing, so the lettering and the
 * product names change with the picture and never ahead of it.
 */
export function Table({ hour, onHour, onScene }: { hour: number; onHour: (hour: number) => void; onScene: (scene: Shown) => void }) {
  const picture = usePicture();
  const { w, h } = PICTURES[picture];
  const still = useMedia("(prefers-reduced-motion: reduce)");
  const [t, setT] = useState(hour);
  const [dragging, setDragging] = useState(false);
  const [glide, setGlide] = useState<Glide>();
  const [touched, setTouched] = useState(false);
  const [loaded, setLoaded] = useState<ReadonlySet<string>>(new Set());
  const now = useRef(t);
  const moveTo = useCallback((next: number) => {
    now.current = next;
    setT(next);
  }, []);

  const ready = HOURS.map((_, i) => i).filter((i) => loaded.has(`${picture}-${i}`));
  const first = ready.length === 0;
  const here = ready.includes(hour);
  // A beat after the first painting is up, everything else may start to load.
  const [painted, setPainted] = useState(false);
  useEffect(() => {
    if (first || painted) return;
    const timer = window.setTimeout(() => setPainted(true), 200);
    return () => window.clearTimeout(timer);
  }, [first, painted]);
  // A finger on the sun, or a sun at rest, shows its own hour. A glide only counts while it's running.
  const running = dragging || t === hour ? undefined : glide;
  const scene = first ? { under: hour, over: hour, mix: 0 } : sceneAt(t, ready, running);
  const shown = scene.mix < 0.5 ? scene.under : scene.over;
  const onTable = useRef(shown);
  useLayoutEffect(() => {
    onTable.current = shown;
  }, [shown]);
  // The wall darkens with the light, so type on it turns pale at the same moment.
  const from = Number(hourAt(scene.under).dark);
  const shade = from + (Number(hourAt(scene.over).dark) - from) * scene.mix;
  const dark = shade > 0.55;
  useLayoutEffect(() => onScene({ shown, dark, painted }), [shown, dark, painted, onScene]);

  // The hour on screen comes first, then its neighbors. The rest wait until the visitor starts moving through the day.
  const [firstHour] = useState(hour);
  const moving = touched || hour !== firstHour;
  const beside = ready.includes(hour - 1) || hour === 0 ? ready.includes(hour + 1) || hour === LAST : false;
  const wanted = (i: number) => i === hour || loaded.has(`${picture}-${i}`) || (painted && here && Math.abs(i - hour) === 1) || (here && beside && moving);

  // A new drag stops the last glide at once, before a frame of it can land under the finger.
  const frame = useRef(0);
  useEffect(() => {
    if (dragging || !here || now.current === hour) return;
    const start = now.current;
    const span = still ? 0 : 560 + 120 * Math.abs(hour - start);
    const began = performance.now();
    const from = onTable.current;
    const late = !Number.isInteger(start);
    frame.current = requestAnimationFrame(function step(at) {
      setGlide({ from, to: hour, start, late });
      const f = span === 0 ? 1 : Math.min(1, Math.max(0, at - began) / span);
      moveTo(f === 1 ? hour : start + (hour - start) * (1 - (1 - f) ** 3));
      if (f < 1) frame.current = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame.current);
  }, [hour, here, dragging, still, moveTo]);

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
    setGlide(undefined);
    setTouched(true);
    follow(e);
  }
  function follow(e: PointerEvent<HTMLDivElement>) {
    const asked = timeUnder(e);
    onHour(Math.round(asked));
    // The sun waits at the last painting that has arrived.
    const next = Math.min(ready.at(-1) ?? hour, Math.max(ready[0] ?? hour, asked));
    moveTo(still ? nearest(next, ready) : next);
  }

  function step(e: KeyboardEvent<HTMLDivElement>) {
    const next = { ArrowRight: hour + 1, ArrowUp: hour + 1, ArrowLeft: hour - 1, ArrowDown: hour - 1, Home: 0, End: LAST }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setTouched(true);
    onHour(Math.max(0, Math.min(LAST, next)));
  }

  const opacity = (i: number) => {
    if (i === scene.under) return 1 - scene.mix;
    return i === scene.over ? scene.mix : 0;
  };

  return (
    <div className="mbi-picture" data-waiting={!here || undefined} data-held={!running || running.late || undefined} style={{ aspectRatio: `${w} / ${h}`, background: hourAt(shown).wall, "--shade": shade } as CSSProperties}>
      <Sky t={t} picture={picture} hint={!touched && t === hour} painted={painted} all={here && moving} orb />
      <div className="mbi-tables">
        {HOURS.map(
          (item, i) =>
            wanted(i) && (
              <Painting
                key={`${picture}-${item.id}`}
                name={`${picture}-${i}`}
                alt={i === shown ? item.picture : ""}
                width={w}
                height={h}
                priority={i === hour ? "high" : "low"}
                opacity={opacity(i)}
                onReady={() => setLoaded((was) => new Set(was).add(`${picture}-${i}`))}
              />
            ),
        )}
      </div>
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
          if (e.button !== 0 || !e.isPrimary) return;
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
          // Where it lets go is the hour, for the painting, the sky, the name and the links alike.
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
  );
}

function nearest(t: number, ready: readonly number[]): number {
  return ready.reduce((best, i) => (Math.abs(i - t) < Math.abs(best - t) ? i : best), ready[0] ?? Math.round(t));
}
