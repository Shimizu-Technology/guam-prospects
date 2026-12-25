import { useEffect, useRef, useState, type PointerEvent } from "react";
import { stageCamera, type Line } from "./camera";
import { FlatBread } from "./FlatBread";
import { loafScene } from "./loafScene";
import { pixels, surface } from "./shared";

const LAST = 4;

/** Every line of the words over the picture, as it's actually set on this screen. */
function linesOver(box: HTMLElement): Line[] {
  const origin = box.getBoundingClientRect();
  const range = document.createRange();
  return [...(box.parentElement?.querySelectorAll("h1, p") ?? [])].flatMap((el) => {
    range.selectNodeContents(el);
    // Glyphs fill about the middle of their line box, so the last few pixels are only air.
    return [...range.getClientRects()].map((r) => ({ right: r.right - origin.left, bottom: r.bottom - origin.top - (el.tagName === "H1" ? r.height * 0.12 : 0) }));
  });
}

/**
 * The opening. `stop` is the cut the page is on; dragging the bread moves along the loaf and
 * reports the nearest cut through `onStop`.
 */
export function LoafStage({ stop, onStop, label }: { stop: number; onStop: (stop: number) => void; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const goal = useRef(stop);
  const wake = useRef<() => void>(() => undefined);
  const drag = useRef<{ x: number; at: number; id: number } | null>(null);
  const [flat, setFlat] = useState<{ w: number; h: number; lines: Line[] } | null>(null);

  useEffect(() => {
    if (!drag.current) goal.current = stop;
    wake.current();
  }, [stop]);

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Starts closed, as one loaf, and falls open once.
    let at = still.matches ? goal.current : goal.current - 0.72;
    let frame = 0;
    let last = 0;
    let started = false;
    let size = { w: 0, h: 0 };
    let lines: Line[] = [];

    const paint = () => {
      const { canvas, renderer } = surface("stage");
      if (!renderer) {
        setFlat({ w: size.w, h: size.h, lines });
        return;
      }
      const { w, h } = pixels(size.w, size.h);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const view = loafScene(at);
      renderer.draw(view.scene, stageCamera(at, view, size.w, size.h, lines), w, h);
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      const gap = goal.current - at;
      at = still.matches || Math.abs(gap) < 0.0015 ? goal.current : at + gap * (1 - Math.exp(-dt * (drag.current ? 16 : 5.2)));
      paint();
      frame = at === goal.current ? 0 : requestAnimationFrame(tick);
    };
    const run = () => {
      if (!started || frame) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };
    wake.current = run;

    let gone = false;
    const begin = async () => {
      const stage = surface("stage");
      await stage.ready;
      if (gone) return;
      const { canvas, renderer } = stage;
      if (renderer) {
        canvas.className = "ab-stage-canvas";
        box.appendChild(canvas);
      }
      started = true;
      run();
      // Shows on the frame after the first drawing, never as an empty canvas.
      requestAnimationFrame(() => requestAnimationFrame(() => (box.dataset.ready = "")));
    };
    const measure = () => {
      const r = box.getBoundingClientRect();
      if (r.width === size.w && r.height === size.h) return;
      size = { w: r.width, h: r.height };
      lines = linesOver(box);
      if (started) paint();
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    const redraw = () => started && paint();
    void document.fonts?.ready.then(() => {
      lines = linesOver(box);
      redraw();
    });
    window.addEventListener("resize", redraw);
    // The words come first; the loaf follows as soon as they're on screen.
    const later = setTimeout(() => void begin(), 30);
    return () => {
      gone = true;
      clearTimeout(later);
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("resize", redraw);
      wake.current = () => undefined;
      const { canvas } = surface("stage");
      if (canvas.parentNode === box) canvas.remove();
    };
  }, []);

  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { x: e.clientX, at: goal.current, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const reach = Math.min(420, e.currentTarget.clientWidth * 0.55);
    goal.current = Math.min(LAST + 0.15, Math.max(-0.15, d.at - (e.clientX - d.x) / reach));
    wake.current();
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const moved = goal.current - d.at;
    // A short flick is enough to reach the next cut.
    const next = Math.min(LAST, Math.max(0, Math.abs(moved) > 0.18 && Math.round(goal.current) === d.at ? d.at + Math.sign(moved) : Math.round(goal.current)));
    goal.current = next;
    onStop(next);
    wake.current();
  }

  const view = flat ? loafScene(stop) : null;
  return (
    <div ref={host} className="ab-stage" role="img" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {flat && view && <FlatBread scene={view.scene} camera={stageCamera(stop, view, flat.w, flat.h, flat.lines)} width={flat.w} height={flat.h} />}
    </div>
  );
}
