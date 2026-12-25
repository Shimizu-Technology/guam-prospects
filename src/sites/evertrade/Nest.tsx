import type { ReactNode } from "react";

/** Flat things drawn to scale from one corner, with an inch rule up the side and along the bottom. */
interface Flat {
  key: string;
  w: number;
  h: number;
  label: string;
}

/** `chosen` is drawn in full. `inside` fits within the chosen one, so it's only marked. `plain` waits behind it. */
type State = "chosen" | "inside" | "plain";

function Nest({
  shapes,
  value,
  onChange,
  across,
  up,
  every,
  label,
  draw,
  labelAt,
  light,
  className = "",
}: {
  shapes: Flat[];
  value?: string;
  onChange?: (key: string) => void;
  /** Inches shown on each rule. */
  across: number;
  up: number;
  /** Inches between numbers. */
  every: number;
  label: string;
  draw: (shape: Flat, state: State) => ReactNode;
  /** How far down from the top of the shape its name sits, in inches. */
  labelAt: (shape: Flat, line: number) => number;
  /** White lettering, for dark boards. */
  light?: boolean;
  className?: string;
}) {
  const t = Math.max(across, up) * 0.066;
  const marks = (n: number, step: number) => Array.from({ length: Math.floor(n / step) + 1 }, (_, i) => i * step);
  const fine = every / 4;
  const chosen = shapes.find((s) => s.key === value);
  const state = (s: Flat): State => (s === chosen ? "chosen" : chosen && s.w <= chosen.w && s.h <= chosen.h ? "inside" : "plain");
  const rank = { plain: 0, chosen: 1, inside: 2 };
  const ordered = [...shapes].sort((a, b) => rank[state(a)] - rank[state(b)] || b.w * b.h - a.w * a.h);
  const font = t * 0.54;
  const covered = (s: Flat) => chosen && state(s) === "plain" && s.h - labelAt(s, font) < chosen.h && s.w - s.label.length * font * 0.55 < chosen.w;
  return (
    <svg className={`nest ${className}`} viewBox={`${-t} ${-up - t * 0.5} ${across + t * 1.5} ${up + t * 1.5}`} role="img" aria-label={label}>
      {ordered.map((s) => (
        <g key={s.key} className="flat" data-state={state(s)} onClick={onChange && (() => onChange(s.key))}>
          <rect className="flat-hit" y={-s.h} width={s.w} height={s.h} />
          {draw(s, state(s))}
          {!covered(s) && (
            <text className="flat-label" data-light={state(s) !== "plain" || light ? "" : undefined} x={s.w - t * 0.28} y={-s.h + labelAt(s, font)} textAnchor="end" fontSize={font}>
              {s.label}
            </text>
          )}
        </g>
      ))}
      <path className="rule" d={`M${-t} ${-up - t * 0.5}H0V0H${across + t * 0.5}V${t}H${-t}Z`} />
      <path
        className="rule-tick"
        strokeWidth={t * 0.045}
        d={[
          ...marks(across, fine).map((i) => `M${i} 0V${t * (i % every === 0 ? 0.36 : 0.2)}`),
          ...marks(up, fine).map((i) => `M0 ${-i}H${-t * (i % every === 0 ? 0.36 : 0.2)}`),
        ].join("")}
      />
      {marks(across, every)
        .slice(1)
        .map((i) => (
          <text key={i} className="rule-number" x={i} y={t * 0.85} textAnchor="middle" fontSize={t * 0.5}>
            {i}
          </text>
        ))}
      {marks(up, every)
        .slice(1)
        .map((i) => (
          <text key={i} className="rule-number" transform={`translate(${-t * 0.48} ${-i}) rotate(-90)`} textAnchor="middle" fontSize={t * 0.5}>
            {i}
          </text>
        ))}
    </svg>
  );
}

const n = (v: number) => v.toFixed(2);

/* ---------- Bags ---------- */

const BAGS: Flat[] = [
  { key: "7–10 gal", w: 24, h: 24, label: "7–10 gal" },
  { key: "12–16 gal", w: 24, h: 33, label: "12–16" },
  { key: "33 gal", w: 33, h: 40, label: "33 gal" },
  { key: "45 gal", w: 40, h: 48, label: "45 gal" },
  { key: "55 gal", w: 36, h: 60, label: "55 gal" },
];

/** A bag gathered at the top, inside the size it lies flat at. */
function Bag({ w, h, state }: Flat & { state: State }) {
  const c = w / 2;
  const neck = 2.1;
  const y = (part: number) => n(-h * part);
  const top = h * 0.855;
  const side = (d: 1 | -1) => ({
    shoulder: `${n(c + d * c)} ${n(-h * 0.8)} ${n(c + d * neck * 2.6)} ${n(-top + 0.6)} ${n(c + d * neck)} ${n(-top)}`,
    flare: `${n(c + d * neck * 1.1)} ${n(-top - h * 0.05)} ${n(c + d * neck * 2.5)} ${n(-h * 0.95)} ${n(c + d * neck * 2.3)} ${n(-h + 0.5)}`,
  });
  const r = side(1);
  const lip = neck * 4.6;
  const ruffle = [0, 1, 2, 3].map((i) => `q${n(-lip / 8)} ${i % 2 ? 1.3 : -1.1} ${n(-lip / 4)} 0`).join("");
  const outline =
    `M1 0H${n(w - 1)}Q${w} 0 ${w} -1V${y(0.7)}C${r.shoulder}C${r.flare}${ruffle}` +
    `C${n(c - neck * 2.5)} ${n(-h * 0.95)} ${n(c - neck * 1.1)} ${n(-top - h * 0.05)} ${n(c - neck)} ${n(-top)}` +
    `C${n(c - neck * 2.6)} ${n(-top + 0.6)} 0 ${n(-h * 0.8)} 0 ${y(0.7)}V-1Q0 0 1 0Z`;
  const folds = [-0.78, -0.46, -0.16, 0.2, 0.5, 0.8]
    .map((f) => `M${n(c + f * neck)} ${n(-top + 0.3)}Q${n(c + f * neck * 2)} ${n(-h * 0.8)} ${n(c + f * c * 0.86)} ${y(0.66 - Math.abs(f) * 0.05 + (f * 10) % 3 * 0.02)}`)
    .join("");
  const frill = [-0.6, 0, 0.6].map((f) => `M${n(c + f * neck)} ${n(-top - 0.4)}L${n(c + f * neck * 2.6)} ${n(-h + 1.4)}`).join("");
  return (
    <>
      {state === "chosen" && <path className="flat-extent" d={`M0 ${-h}H${w}V0`} />}
      <path className="flat-body" d={outline} />
      {state === "chosen" && (
        <>
          <path className="flat-line" d={`${folds}${frill}`} />
          <path className="flat-tie" d={`M${n(c - neck - 0.15)} ${n(-top)}H${n(c + neck + 0.15)}`} />
          <path className="flat-line" d={`M0.2 -1.9H${n(w - 0.2)}`} />
          <path className="flat-stitch" d={`M0.6 -1.1H${n(w - 0.6)}`} />
        </>
      )}
    </>
  );
}
export function BagNest({ value, onChange }: { value: string; onChange?: (key: string) => void }) {
  return (
    <Nest
      className="nest-bags"
      shapes={BAGS}
      value={value}
      onChange={onChange}
      across={44}
      up={60}
      every={12}
      labelAt={(s) => s.h * 0.34}
      draw={(s, state) => <Bag {...s} state={state} />}
      label="Trash bags from one corner: 24 by 24, 24 by 33, 33 by 40, 40 by 48 and 36 by 60 inches lying flat"
    />
  );
}

/* ---------- Boxes ---------- */

const BOXES: Flat[] = [5, 6, 7, 8, 9].map((size) => ({ key: `${size}″`, w: size, h: size, label: `${size}″` }));

/** The base of a hinged box from above, with its closing tab. Smaller boxes only mark their corner. */
function Box({ w, h, state, parts }: Flat & { state: State; parts: 1 | 3 }) {
  if (state === "inside") return <path className="flat-corner" d={`M${n(w - 1.1)} ${-h}H${n(w - 0.3)}Q${w} ${-h} ${w} ${n(-h + 0.3)}V${n(-h + 1.1)}`} />;
  const cell = (x: number, y: number, cw: number, ch: number) => <rect key={`${x}${y}`} className="flat-well" x={x} y={y} width={cw} height={ch} rx="0.42" />;
  const e = 0.42;
  const half = (w - e * 2 - 0.22) / 2;
  return (
    <>
      <path className="flat-body" d={`M${n(w * 0.4)} ${-h}L${n(w * 0.415)} ${n(-h - 0.3)}H${n(w * 0.585)}L${n(w * 0.6)} ${-h}Z`} />
      <rect className="flat-body" y={-h} width={w} height={h} rx="0.36" />
      {state === "chosen" && (
        <>
          <rect className="flat-line" x="0.17" y={-h + 0.17} width={w - 0.34} height={h - 0.34} rx="0.28" />
          {parts === 3
            ? [cell(e, -h + e, half, half), cell(e + half + 0.22, -h + e, half, half), cell(e, -e - half, w - e * 2, half)]
            : cell(e, -h + e, w - e * 2, h - e * 2)}
        </>
      )}
    </>
  );
}
export function BoxNest({ value, onChange, parts }: { value: string; onChange: (key: string) => void; parts: 1 | 3 }) {
  return (
    <Nest
      shapes={BOXES}
      value={value}
      onChange={onChange}
      across={9.6}
      up={9.6}
      every={1}
      labelAt={(_, line) => line * 1.5}
      draw={(s, state) => <Box {...s} state={state} parts={parts} />}
      label={`Takeout boxes from one corner, 5, 6, 7, 8 and 9 inches. ${value} is drawn open, with ${parts === 3 ? "three compartments" : "one compartment"}`}
    />
  );
}

/* ---------- Boards ---------- */

const BOARDS: Flat[] = [
  { key: "a", w: 12, h: 18, label: "12 × 18″" },
  { key: "b", w: 15, h: 20, label: "15 × 20″" },
  { key: "c", w: 18, h: 24, label: "18 × 24″" },
];
export function BoardNest({ fill, light }: { fill: string; light: boolean }) {
  return (
    <div className="boards" style={{ ["--board" as string]: fill }}>
      <Nest
        shapes={BOARDS}
        across={19.5}
        up={24.5}
        every={6}
        light={light}
        labelAt={(_, line) => line * 1.35}
        draw={(s) => (
          <>
            <rect className="flat-body" y={-s.h} width={s.w} height={s.h} rx="0.6" />
            <path className="flat-edge" d={`M0.35 -0.3H${n(s.w - 0.35)}`} />
            <rect className="flat-slot" data-open={s.key === "c" ? "" : undefined} x={s.w / 2 - 1.7} y={-s.h + 0.75} width="3.4" height="0.8" rx="0.4" />
          </>
        )}
        label="Cutting boards from one corner: 12 by 18, 15 by 20 and 18 by 24 inches"
      />
    </div>
  );
}
