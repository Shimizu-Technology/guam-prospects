import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { layOut, metricsFor } from "./layout";
import { NearImage } from "./NearImage";
import type { Piece } from "./pieces";
import { useSwell } from "./useSwell";

/** The opening: every site we've made, each as the thing it grew out of, floating on one swell. Each is a link. */
export function Swell({ pieces }: { pieces: readonly Piece[] }) {
  const root = useRef<HTMLUListElement>(null);
  const [width, setWidth] = useState(() => document.documentElement.clientWidth);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const m = useMemo(() => metricsFor(width), [width]);
  const { places, rows } = useMemo(() => layOut(pieces, width, m), [pieces, width, m]);
  const { raise, settle } = useSwell(root, pieces, places, m, width);

  const follow = (e: PointerEvent<HTMLUListElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    raise(e.clientX - box.left, e.clientY - box.top);
  };

  return (
    <ul
      ref={root}
      className="swl"
      style={{ height: rows * m.row }}
      onPointerDown={follow}
      onPointerMove={follow}
      onPointerUp={(e) => e.pointerType !== "mouse" && settle()}
      onPointerCancel={settle}
      onPointerLeave={settle}
    >
      {pieces.map((p, i) => {
        const place = places[i]!;
        return (
          <li key={p.key} data-piece="" style={{ left: place.x, top: place.row * m.row, width: place.width, height: m.row, background: p.sky, color: p.ink }}>
            <a
              href={p.href}
              draggable={false}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && raise(place.x + place.width / 2, place.row * m.row + m.row / 2)}
              onBlur={settle}
            >
              <span className="swl-art" data-phone={p.phone || undefined} style={{ width: place.art.width, height: place.art.height, left: place.art.left }}>
                <NearImage now={place.row < 3} src={p.art} width={Math.round(place.art.width)} height={Math.round(place.art.height)} />
              </span>
              <svg className="swl-water" width={place.width} height={m.row} aria-hidden="true" focusable="false">
                <path data-sea="" fill={p.sea} />
                <path data-foam="" />
              </svg>
              <span className="swl-words" style={{ height: m.sea - m.rise * 1.35 - 5, padding: `0 ${m.pad}px` }}>
                <b>{p.label}</b>
                <span className="swl-under">
                  <span>{p.kind}</span>
                  <span className="swl-hint" aria-hidden="true">
                    {p.hint}
                  </span>
                </span>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
