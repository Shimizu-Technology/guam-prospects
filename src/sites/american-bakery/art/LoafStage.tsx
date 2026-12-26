import { useEffect, useRef, useState, type PointerEvent } from "react";
import { kept } from "../kept";
import { counter, draw, LAST, SHADE, viewAt, type Box } from "./loaf";

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/**
 * The opening. One loaf on a counter, and `stop` is how far it has been taken apart. Dragging pulls it
 * apart or puts it back together, and `onStop` hears each step as it goes by.
 *
 * The headline stands on the counter's back edge, so the drawing is measured from the words:
 * `h1 i` marks the foot of its letters. On a phone the bread starts below the words. On a wide
 * screen it stands beside them.
 */
export function LoafStage({ stop, onStop, label }: { stop: number; onStop: (stop: number) => void; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const first = useRef(stop);
  /** Set by the drawing: send the loaf to a step, or hold it under a finger. */
  const send = useRef<(to: number, near?: number) => void>(() => undefined);
  const hold = useRef<(at: number) => void>(() => undefined);
  /** The step the loaf was last sent to. */
  const sent = useRef(stop);
  const drag = useRef<{ x: number; at: number; id: number } | null>(null);
  const [touched, setTouched] = useState(() => kept.get("dragged") === "yes");

  useEffect(() => {
    if (drag.current || sent.current === stop) return;
    sent.current = stop;
    send.current(stop);
  }, [stop]);

  useEffect(() => {
    const box = host.current, el = canvas.current, c = el?.getContext("2d");
    if (!box || !el || !c) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    // On the first visit the loaf comes apart once, by itself.
    const fresh = kept.get("opened") !== "yes" && !still.matches;
    kept.set("opened", "yes");
    let at = fresh ? 0 : first.current;
    let frame = 0;
    let trip = { from: at, to: at, start: 0, time: 1 };
    let held: number | null = null;
    let last = 0;
    let size = { w: 0, h: 0, back: 0, room: { left: 0, top: 0, right: 0, bottom: 0 } as Box };

    const paint = () => {
      if (!size.w) return;
      const d = el.width / size.w;
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, size.w, size.h);
      const floor = counter(c, size.w, size.h, size.back);
      draw(c, viewAt(at, size.room, size.back), at, SHADE, { floor });
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      let more = false;
      if (held !== null) {
        // Never further behind the hand than the step the words are on.
        at = clamp(at, held - 0.5, held + 0.5);
        at = still.matches ? Math.round(held) : Math.abs(held - at) < 0.002 ? held : at + (held - at) * (1 - Math.exp(-dt * 18));
        more = at !== held && !still.matches;
      } else {
        trip.start ||= now;
        const t = clamp((now - trip.start) / trip.time, 0, 1);
        at = t === 1 ? trip.to : trip.from + (trip.to - trip.from) * inOut(t);
        more = t < 1;
      }
      paint();
      frame = more ? requestAnimationFrame(tick) : 0;
    };
    const run = () => {
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };
    // The name, the facts and the button have already changed, so the step they're about shows at once,
    // and only its last bit of settling is seen.
    send.current = (to, near = to ? 0.24 : 0.12) => {
      held = null;
      at = still.matches ? to : clamp(at, to - near, to + near);
      trip = { from: at, to, start: 0, time: still.matches || Math.abs(to - at) < 0.001 ? 1 : 420 };
      paint();
      run();
    };
    hold.current = (to) => {
      held = to;
      run();
    };

    const measure = () => {
      const o = box.getBoundingClientRect(), words = box.parentElement!;
      const foot = words.querySelector("h1 i")!.getBoundingClientRect(), says = words.querySelector(".ab-hero-words p")!.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(words.querySelector("h1")!);
      const wide = o.width >= 900, h1Right = Math.max(...[...range.getClientRects()].map((r) => r.right)) - o.left;
      const lip = o.height - (o.width >= 700 ? 48 : 28);
      const gutter = wide ? 40 : 14;
      const middle = o.width / 2, side = Math.min(o.width / 2, 720) - gutter;
      size = {
        w: o.width,
        h: o.height,
        back: Math.round(foot.bottom - o.top),
        room: wide
          ? { left: h1Right + 24, right: middle + side, top: 8, bottom: lip - 6 }
          : // A phone keeps a line at the bottom of the counter for the word about dragging.
            { left: middle - Math.min(side, 330), right: middle + Math.min(side, 330), top: says.bottom - o.top + (o.height < 330 ? 6 : 14), bottom: lip - (o.height < 330 ? 16 : 24) },
      };
      const d = Math.min(3, window.devicePixelRatio || 1), w = Math.round(o.width * d), h = Math.round(o.height * d);
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }
      paint();
    };
    measure();
    if (fresh) {
      trip = { from: 0, to: first.current, start: 0, time: 1500 };
      frame = requestAnimationFrame(tick);
    }
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    void document.fonts?.ready.then(measure);
    void document.fonts?.load('800 20px "Besley Variable"').then(measure, () => undefined);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      send.current = () => undefined;
      hold.current = () => undefined;
    };
  }, []);

  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { x: e.clientX, at: stop, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const far = e.clientX - d.x;
    if (Math.abs(far) < 6) return;
    if (!touched) {
      setTouched(true);
      kept.set("dragged", "yes");
    }
    // About a third of a phone's width, or a hand on a desk, from one step to the next.
    const to = clamp(d.at + far / clamp(e.currentTarget.clientWidth * 0.32, 100, 230), 0, LAST);
    hold.current(to);
    onStop(Math.round(to));
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const far = e.clientX - d.x;
    if (Math.abs(far) < 6) return;
    const to = clamp(d.at + far / clamp(e.currentTarget.clientWidth * 0.32, 100, 230), 0, LAST);
    // A short flick is enough to reach the next step.
    const from = Math.round(d.at), near = Math.round(to);
    const next = near === from && Math.abs(far) > 24 ? clamp(from + Math.sign(far), 0, LAST) : near;
    sent.current = next;
    onStop(next);
    send.current(next, 0.5);
  }

  return (
    <div ref={host} className="ab-stage" role="img" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <canvas ref={canvas} />
      <p className="ab-slide" data-gone={touched || undefined} aria-hidden="true">
        Drag the loaf
      </p>
    </div>
  );
}
