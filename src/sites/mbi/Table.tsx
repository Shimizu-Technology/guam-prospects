import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { HOURS, hourAt } from "./hours";
import { ACROSS, along, art, PICTURES, timeAt, useMedia, usePicture, type PictureName } from "./light";
import { Sky } from "./Sky";

const LAST = HOURS.length - 1;

/** One hour, still. Used wherever the table isn't being dragged. */
export function StillTable({ hour, picture, alt = "", eager = false }: { hour: number; picture: PictureName; alt?: string; eager?: boolean }) {
  const { w, h } = PICTURES[picture];
  return (
    <div className="mbi-picture" style={{ aspectRatio: `${w} / ${h}` }}>
      <Sky t={hour} picture={picture} hint={false} />
      <img src={art(`${picture}-${hour}`)} alt={alt} width={w} height={h} loading={eager ? "eager" : "lazy"} decoding="async" />
    </div>
  );
}

/** The table by the window. Dragging the sun, or changing `hour`, moves the light and what's on the table. */
export function Table({ hour, onHour }: { hour: number; onHour: (hour: number) => void }) {
  const picture = usePicture();
  const { w, h, pane } = PICTURES[picture];
  const still = useMedia("(prefers-reduced-motion: reduce)");
  const [t, setT] = useState(hour);
  const [dragging, setDragging] = useState(false);
  const [touched, setTouched] = useState(false);
  const [all, setAll] = useState(false);
  const [ready, setReady] = useState<ReadonlySet<string>>(new Set());
  const now = useRef(t);
  const moveTo = useCallback((next: number) => {
    now.current = next;
    setT(next);
  }, []);

  // The hour on screen paints first; the other five follow once the page is quiet.
  const firstReady = ready.size > 0;
  useEffect(() => {
    if (!firstReady) return;
    const timer = window.setTimeout(() => setAll(true), 600);
    return () => window.clearTimeout(timer);
  }, [firstReady]);

  useEffect(() => {
    if (dragging || now.current === hour) return;
    const from = now.current;
    const span = still ? 0 : 420 + 260 * Math.abs(hour - from);
    const start = performance.now();
    let frame = requestAnimationFrame(function step(at) {
      const f = span === 0 ? 1 : Math.min(1, Math.max(0, at - start) / span);
      moveTo(f === 1 ? hour : from + (hour - from) * (1 - (1 - f) ** 3));
      if (f < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [hour, dragging, still, moveTo]);

  function follow(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const next = timeAt((e.clientX - box.left) / box.width);
    moveTo(still ? Math.round(next) : next);
    onHour(Math.round(next));
  }

  const under = Math.floor(t);
  const f = t - under;
  const over = f * f * (3 - 2 * f);
  const has = (i: number) => ready.has(`${picture}-${i}`);
  const shown = (i: number): number => {
    // Until a neighbor has loaded, the picture already here stays up.
    if (!has(under) && !has(under + 1)) return has(i) ? 1 : 0;
    if (i === under) return has(under) ? 1 : 0;
    if (i === under + 1) return has(under) ? over : 1;
    return 0;
  };
  const at = along(ACROSS, t);

  return (
    <div className="mbi-picture" style={{ aspectRatio: `${w} / ${h}` }}>
      <Sky t={t} picture={picture} hint={!touched} />
      {HOURS.map((item, i) =>
        i === hour || all || has(i) ? (
          <img
            key={`${picture}-${item.id}`}
            src={art(`${picture}-${i}`)}
            alt={i === hour ? item.picture : ""}
            aria-hidden={i === hour ? undefined : true}
            width={w}
            height={h}
            fetchPriority={all ? "auto" : "high"}
            draggable={false}
            style={{ opacity: shown(i) }}
            onLoad={() => setReady((was) => new Set(was).add(`${picture}-${i}`))}
          />
        ) : null,
      )}
      {/* A shortcut for pointers. The six hour buttons do the same for everyone. */}
      <div
        className="mbi-window"
        data-dragging={dragging || undefined}
        style={{ left: `${(pane.x / w) * 100}%`, top: `${(pane.y / h) * 100}%`, width: `${(pane.w / w) * 100}%`, height: `${(pane.h / h) * 100}%`, "--at": `${at * 100}%` } as CSSProperties}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          setTouched(true);
          follow(e);
        }}
        onPointerMove={(e) => dragging && follow(e)}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      />
      <span className="mbi-visually-hidden" aria-live="polite">
        {touched ? `${hourAt(Math.min(LAST, hour)).name} is on the table` : ""}
      </span>
    </div>
  );
}
