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
 * `h1 i` marks the line its letters stand on. Round letters reach a little under that line, so on a wide
 * screen, or a phone held sideways, the counter starts just where they end and the bread stands beside
 * them. Stacked on a phone or a tablet, the counter starts a little lower and the bread is below the words.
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
  const drag = useRef<{ x: number; y: number; at: number; id: number; on: boolean } | null>(null);
  const [touched, setTouched] = useState(() => kept.get("dragged") === "yes");

  useEffect(() => {
    if (drag.current || sent.current === stop) return;
    sent.current = stop;
    send.current(stop);
    // A tab does what the drag does, so nobody needs telling any more.
    setTouched(true);
  }, [stop]);

  useEffect(() => {
    const box = host.current, el = canvas.current, c = el?.getContext("2d");
    if (!box || !el || !c) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    // A phone on its side, as in theme.css: the words and the loaf stand side by side.
    const sideways = window.matchMedia("(min-width: 640px) and (max-height: 500px)");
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
      const h1 = words.querySelector("h1")!, type = getComputedStyle(h1);
      c.font = `${type.fontWeight} ${type.fontSize} ${type.fontFamily}`;
      const round = c.measureText("to crumb.").actualBoundingBoxDescent;
      const range = document.createRange();
      range.selectNodeContents(h1);
      const wide = o.width >= 900 || sideways.matches, h1Right = Math.max(...[...range.getClientRects()].map((r) => r.right)) - o.left;
      const lip = o.height - (o.width >= 700 && o.height > 340 ? 48 : 28);
      const gutter = sideways.matches ? 20 : wide ? 40 : 14;
      const middle = o.width / 2, side = Math.min(o.width / 2, 720) - gutter;
      size = {
        w: o.width,
        h: o.height,
        back: Math.ceil(foot.bottom - o.top + round) + (wide ? 0 : 10),
        // A line at the bottom of the counter is kept for the word about dragging.
        room: wide
          ? { left: h1Right + 24, right: middle + side, top: 8, bottom: lip - (sideways.matches ? 20 : 34) }
          : { left: middle - Math.min(side, 330), right: middle + Math.min(side, 330), top: says.bottom - o.top + (o.height < 330 ? 2 : 8), bottom: lip - (o.height < 330 ? 14 : 20) },
      };
      box.style.setProperty("--loaf", `${Math.round((size.room.left + size.room.right) / 2)}px`);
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
    if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag.current = { x: e.clientX, y: e.clientY, at: stop, id: e.pointerId, on: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  /**
   * How far the hand has pulled the loaf, or null while it isn't a drag. A thumb that scrolls the page leans up to 35 degrees,
   * so a touch only counts once it's 10 px sideways and further sideways than up or down. One that isn't is left to the page.
   */
  function pulled(e: PointerEvent<HTMLDivElement>): number | null {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return null;
    const far = e.clientX - d.x, along = Math.abs(far), up = Math.abs(e.clientY - d.y), start = e.pointerType === "mouse" ? 6 : 10;
    if (!d.on) {
      if (e.pointerType !== "mouse" && up >= 10 && up >= along) drag.current = null;
      if (along < start || (e.pointerType !== "mouse" && up >= along)) return null;
      d.on = true;
      setTouched(true);
    }
    return far;
  }
  /** About a third of a phone's width, or a hand on a desk, from one step to the next. */
  const reach = (e: PointerEvent<HTMLDivElement>, from: number, far: number) => clamp(from + far / clamp(e.currentTarget.clientWidth * 0.32, 100, 230), 0, LAST);

  function move(e: PointerEvent<HTMLDivElement>) {
    const far = pulled(e), d = drag.current;
    if (far === null || !d) return;
    const to = reach(e, d.at, far);
    hold.current(to);
    onStop(Math.round(to));
  }
  /** The browser took the touch over, usually to scroll the page, so the loaf goes back to where it was. */
  function cancel(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.on) return;
    setTouched(kept.get("dragged") === "yes");
    sent.current = d.at;
    onStop(d.at);
    send.current(d.at, 0.5);
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    const far = pulled(e), d = drag.current;
    if (d?.id === e.pointerId) drag.current = null;
    if (far === null || !d) return;
    kept.set("dragged", "yes");
    // A short flick is enough to reach the next step.
    const from = Math.round(d.at), near = Math.round(reach(e, d.at, far));
    const next = near === from && Math.abs(far) > 24 ? clamp(from + Math.sign(far), 0, LAST) : near;
    sent.current = next;
    onStop(next);
    send.current(next, 0.5);
  }

  return (
    <div ref={host} className="ab-stage" role="img" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}>
      <canvas ref={canvas} />
      <p className="ab-slide" data-gone={touched || undefined} aria-hidden="true">
        Drag to change the cut
      </p>
    </div>
  );
}
