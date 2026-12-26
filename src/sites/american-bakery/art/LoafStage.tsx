import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { getPrivateImage } from "../../../lib/privateAssets";
import { kept } from "../kept";
import site from "../site.json";
import { anchor, kindFor, layout, LAST, tilesOf, unit, type Line, type Size } from "./board";

/** The drawing that stands in when the pictures aren't there, as in a fresh clone. */
const FlatStage = lazy(() => import("./Flat").then((m) => ({ default: m.FlatStage })));

/** Every line of the words over the picture, as it's actually set on this screen. */
function linesOver(box: HTMLElement): Line[] {
  const origin = box.getBoundingClientRect();
  const range = document.createRange();
  return [...(box.parentElement?.querySelectorAll("h1, p:not(.ab-slide)") ?? [])].flatMap((el) => {
    range.selectNodeContents(el);
    // Glyphs fill about the middle of their line box, so the last few pixels are only air.
    return [...range.getClientRects()].map((r) => ({ right: r.right - origin.left, bottom: r.bottom - origin.top - (el.tagName === "H1" ? r.height * 0.12 : 0) }));
  });
}

/** One piece of the board. Its `src` is set once it's inside its picture, so Safari loads one format, not two. */
function Tile({ name, left, top, width, height, first, onLoad }: { name: string; left: number; top: number; width: number; height: number; first: boolean; onLoad?: () => void }) {
  const image = getPrivateImage(site.slug, name);
  const src = image?.src;
  const img = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    if (src && img.current) img.current.src = src;
  }, [src]);
  if (!image) return null;
  return (
    <picture>
      {image.srcSets.map((s) => (
        <source key={s.type} type={s.type} srcSet={s.srcSet} sizes={`${Math.ceil(width)}px`} />
      ))}
      <img ref={img} alt="" draggable={false} width={image.width} height={image.height} fetchPriority={first ? "high" : "low"} decoding="async" style={{ left, top, width, height }} onLoad={onLoad} />
    </picture>
  );
}

/**
 * The opening: one long board with five breads on it, sliding under a fixed view. `stop` is the
 * cut the page is on. Dragging moves along the board, and `onStop` hears each cut as it comes by.
 */
export function LoafStage({ stop, onStop, label }: { stop: number; onStop: (stop: number) => void; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const goal = useRef(stop);
  const wake = useRef<() => void>(() => undefined);
  const put = useRef<() => void>(() => undefined);
  const drag = useRef<{ x: number; at: number; id: number } | null>(null);
  const [view, setView] = useState<{ size: Size; lines: Line[] } | null>(null);
  const [touched, setTouched] = useState(() => kept.get("dragged") === "yes");
  // First the bread in view, then the board beside it, then the other cuts once a hand comes near.
  const [drawnFirst, setDrawnFirst] = useState(false);
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (!drag.current) goal.current = stop;
    wake.current();
  }, [stop]);

  // A resize re-renders the strip at its first place, so put it back where the board is.
  useLayoutEffect(() => put.current(), [view]);

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Comes to rest from a hand's width along the board, so it reads as something that slides.
    let at = still.matches ? goal.current : goal.current + 0.16;
    let frame = 0;
    let last = 0;
    let size: Size = { w: 0, h: 0 };
    let lines: Line[] = [];

    const place = () => {
      if (!strip.current || !size.w) return;
      const { x, y } = anchor(at, size, lines);
      // At rest the board sits on whole pixels, which keeps the pictures crisp and their joins clean.
      const to = (n: number) => (at === goal.current ? Math.round(n) : n.toFixed(2));
      strip.current.style.transform = `translate3d(${to(x)}px, ${to(y)}px, 0)`;
    };
    put.current = place;
    const tick = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      const gap = goal.current - at;
      at = still.matches || Math.abs(gap) < 0.0006 ? goal.current : at + gap * (1 - Math.exp(-dt * (drag.current ? 16 : 5.2)));
      place();
      frame = at === goal.current ? 0 : requestAnimationFrame(tick);
    };
    const run = () => {
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };
    wake.current = run;

    const measure = () => {
      const r = box.getBoundingClientRect();
      size = { w: r.width, h: r.height };
      lines = linesOver(box);
      setView((v) => (v && v.size.w === size.w && v.size.h === size.h && v.lines.length === lines.length ? v : { size, lines }));
      place();
    };
    measure();
    run();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    void document.fonts?.ready.then(measure);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      wake.current = () => undefined;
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
    const swing = Math.min(420, e.currentTarget.clientWidth * 0.55);
    goal.current = Math.min(LAST + 0.15, Math.max(-0.15, d.at - (e.clientX - d.x) / swing));
    if (Math.abs(e.clientX - d.x) > 8) {
      setTouched(true);
      kept.set("dragged", "yes");
    }
    onStop(Math.min(LAST, Math.max(0, Math.round(goal.current))));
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

  const kind = view && kindFor(view.size);
  const u = view ? unit(view.size, view.lines) : 0;
  const tiles = useMemo(() => (kind ? tilesOf(kind, u) : []), [kind, u]);
  const drawn = tiles.length > 0 && !getPrivateImage(site.slug, tiles[0]!.name);
  const [first] = useState(stop);
  const seen = useMemo(() => {
    if (!view || !drawnFirst) return null;
    const { x } = anchor(first, view.size, view.lines);
    return { from: -x - 60, to: view.size.w - x + 60 };
  }, [view, drawnFirst, first]);
  const wanted = (t: { stop: number; left: number; width: number }) => t.stop === first || (drawnFirst && near) || (!!seen && t.left < seen.to && t.left + t.width > seen.from);

  // The rest of the board loads when someone reaches for it: a pointer, a finger or the Tab key on the opening.
  useEffect(() => {
    const opening = host.current?.closest("section");
    if (!opening) return;
    const come = () => setNear(true);
    const signs = ["pointerover", "pointerdown", "touchstart", "focusin"] as const;
    signs.forEach((s) => opening.addEventListener(s, come, { once: true, passive: true }));
    return () => signs.forEach((s) => opening.removeEventListener(s, come));
  }, []);

  return (
    <div ref={host} className="ab-stage" role="img" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {view && drawn && (
        <Suspense fallback={null}>
          <FlatStage stop={stop} size={view.size} lines={view.lines} />
        </Suspense>
      )}
      {view && !drawn && (
        <div ref={strip} className="ab-strip" style={{ transform: `translate3d(${layout(first, view)}, 0)` }}>
          {tiles.filter(wanted).map((t) => (
            <Tile key={t.name} name={t.name} left={t.left} top={t.top} width={t.width} height={t.height} first={t.stop === first} onLoad={t.stop === first ? () => setDrawnFirst(true) : undefined} />
          ))}
        </div>
      )}
      <p className="ab-slide" data-gone={touched || stop !== first || undefined} aria-hidden="true">
        Drag the bread
      </p>
    </div>
  );
}
