import { useCallback, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { layOut, metricsFor, spanFor, wordsTop, type Type } from "./layout";
import { NearImage } from "./NearImage";
import type { Piece } from "./pieces";
import { useSwell } from "./useSwell";

const SAMPLE = "Frozen, chilled and dry food";

/** The opening: every site we've made, each as the thing it grew out of, floating on one swell. Each is a link. */
export function Swell({ pieces }: { pieces: readonly Piece[] }) {
  const box = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLUListElement>(null);
  const sample = useRef<HTMLSpanElement>(null);
  const [room, setRoom] = useState(() => document.documentElement.clientWidth);
  const [type, setType] = useState<Type>({ char: 7.7, heights: {} });

  // Text can be any size: a bigger default, a phone's text setting, a zoom that only takes text. So the
  // rows are built around the words as they came out, and again whenever that changes.
  const measure = useCallback(() => {
    if (!box.current || !root.current || !sample.current) return;
    setRoom(box.current.clientWidth);
    const char = Math.round((sample.current.getBoundingClientRect().width / SAMPLE.length) * 50) / 50;
    const heights = Object.fromEntries([...root.current.querySelectorAll<HTMLElement>("[data-text]")].map((el) => [el.dataset.text!, Math.ceil(el.getBoundingClientRect().height)]));
    setType((was) => (was.char === char && Object.keys(heights).every((key) => was.heights[key] === heights[key]) ? was : { char, heights }));
  }, []);
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    const watch = new ResizeObserver(measure);
    [box.current, sample.current, ...(root.current?.querySelectorAll("[data-text]") ?? [])].forEach((el) => el && watch.observe(el));
    return () => watch.disconnect();
  }, [measure, pieces]);

  const m = useMemo(() => metricsFor(room), [room]);
  const width = spanFor(pieces, room, m);
  const { places, rows, height } = useMemo(() => layOut(pieces, width, m, type), [pieces, width, m, type]);
  const { raise, settle } = useSwell(root, pieces, places, rows, m, width);

  const follow = (e: PointerEvent<HTMLUListElement>) => {
    const at = e.currentTarget.getBoundingClientRect();
    raise(e.clientX - at.left, e.clientY - at.top);
  };

  return (
    <div ref={box} className="swl-box" data-few={width < room || undefined}>
      <span ref={sample} className="swl-under swl-sample" aria-hidden="true">
        {SAMPLE}
      </span>
      <ul
        ref={root}
        className="swl"
        style={{ height, width }}
        onPointerDown={follow}
        onPointerMove={follow}
        onPointerUp={(e) => e.pointerType !== "mouse" && settle()}
        onPointerCancel={settle}
        onPointerLeave={settle}
      >
        {pieces.map((p, i) => {
          const place = places[i]!;
          const row = rows[place.row]!;
          return (
            <li key={p.key} data-piece="" style={{ left: place.x, top: row.top, width: place.width, height: row.height, background: p.sky, color: p.ink }}>
              <a
                href={p.href}
                target="_blank"
                rel="noopener"
                data-open={p.id}
                draggable={false}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && raise(place.x + place.width / 2, row.top + m.line)}
                onBlur={settle}
              >
                <span className="swl-art" data-phone={p.phone || undefined} style={{ width: place.art.width, height: place.art.height, left: place.art.left }}>
                  <NearImage now={place.row < 3} src={p.art} width={Math.round(place.art.width)} height={Math.round(place.art.height)} />
                </span>
                <svg className="swl-water" width={place.width} height={row.height} aria-hidden="true" focusable="false">
                  <path data-sea="" fill={p.sea} />
                  <path data-foam="" />
                </svg>
                <span className="swl-words" style={{ top: m.line + wordsTop(m), padding: `0 ${m.pad}px` }}>
                  <span data-text={p.key}>
                    <b>{p.label}</b>
                    {p.mark && <span className="swl-mark">{p.mark}</span>}
                    <span className="swl-under">
                      <span>{p.kind}</span>
                      <span className="swl-hint" aria-hidden="true">
                        Open and {p.hint}
                      </span>
                    </span>
                    {p.note && <span className="swl-note">{p.note}</span>}
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
