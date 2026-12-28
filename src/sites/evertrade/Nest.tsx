import type { ReactNode } from "react";
import { Link } from "react-router";
import { usePhone } from "./usePhone";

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
  to,
  across,
  up,
  every,
  label,
  draw,
  labelAt,
  labelIn,
  light,
  short,
  className = "",
}: {
  shapes: Flat[];
  value?: string;
  onChange?: (key: string) => void;
  /** Where a shape leads, when a tap opens another page. */
  to?: (key: string) => string;
  /** Inches shown on each rule. */
  across: number;
  up: number;
  /** Inches between numbers. */
  every: number;
  label: string;
  draw: (shape: Flat, state: State) => ReactNode;
  /** How far down from the top of the shape its name sits, in inches. */
  labelAt: (shape: Flat, line: number) => number;
  /** How far in from the right its name ends, when the usual place is taken. */
  labelIn?: (shape: Flat, state: State) => number | undefined;
  /** White lettering, for dark boards. */
  light?: boolean;
  /** Kept low enough on a phone to leave the first row under it in view, so its lettering is drawn bigger. */
  short?: boolean;
  className?: string;
}) {
  const phone = usePhone();
  const t = Math.max(across, up) * (short && phone ? 0.09 : 0.066);
  const marks = (n: number, step: number) => Array.from({ length: Math.floor(n / step) + 1 }, (_, i) => i * step);
  const fine = every / 4;
  const chosen = shapes.find((s) => s.key === value);
  const state = (s: Flat): State => (s === chosen ? "chosen" : chosen && s.w <= chosen.w && s.h <= chosen.h ? "inside" : "plain");
  const rank = { plain: 0, chosen: 1, inside: 2 };
  const ordered = [...shapes].sort((a, b) => rank[state(a)] - rank[state(b)] || b.w * b.h - a.w * a.h);
  const font = t * 0.54;
  const covered = (s: Flat) => chosen && state(s) === "plain" && s.h - labelAt(s, font) < chosen.h && s.w - s.label.length * font * 0.55 < chosen.w;
  /** Where a name sits: along the top of its own shape, or up the only edge that shows. */
  const nameAt = (s: Flat) => (covered(s) ? (s.w > chosen!.w ? { x: (s.w + chosen!.w) / 2, y: -s.h / 2, up: true } : null) : { x: s.w - (labelIn?.(s, state(s)) ?? t * 0.28), y: -s.h + labelAt(s, font), up: false });
  /** A name can stand on a bigger shape, so its own tap area lies over everything. */
  const nameHit = (s: Flat) => {
    const at = nameAt(s);
    if (!at) return null;
    const wide = s.label.length * font * 0.56 + font * 0.5;
    const high = font * 1.5;
    return at.up ? <rect className="flat-hit" x={at.x - high / 2} y={at.y - wide / 2} width={high} height={wide} /> : <rect className="flat-hit" x={at.x - wide + font * 0.25} y={at.y - font * 1.1} width={wide} height={high} />;
  };
  const shape = (s: Flat) => (
    <>
      <rect className="flat-hit" y={-s.h} width={s.w} height={s.h} />
      {draw(s, state(s))}
      {covered(s) && s.w > chosen!.w && (
        // Only its right edge shows, so its name runs up that edge.
        <text className="flat-label" transform={`translate(${(s.w + chosen!.w) / 2 + font * 0.33} ${-s.h / 2}) rotate(-90)`} textAnchor="middle" fontSize={font * 0.9}>
          {s.label}
        </text>
      )}
      {!covered(s) && (
        <text className="flat-label" data-light={state(s) !== "plain" || light ? "" : undefined} x={s.w - (labelIn?.(s, state(s)) ?? t * 0.28)} y={-s.h + labelAt(s, font)} textAnchor="end" fontSize={font}>
          {s.label}
        </text>
      )}
    </>
  );
  /**
   * On a drawing of links, each one's tap area is the part of its shape that shows, never less than 8 inches down from its top.
   * That's 44 px on the smallest phone, and no two areas meet.
   */
  const down = [...shapes].sort((a, b) => b.h - a.h);
  const areas = down.reduce<{ s: Flat; d: string; low: number }[]>((all, s, i) => {
    const top = all.at(-1)?.low ?? s.h;
    const low = i + 1 < down.length ? Math.min(down[i + 1]!.h, top - 8) : 0;
    const side = Math.max(0, ...down.slice(i + 1).map((one) => one.w));
    return [...all, { s, low, d: `M0 ${-top}H${s.w}V${side < s.w ? 0 : -low}H${side < s.w && low ? side : s.w}V${-low}H0Z` }];
  }, []);
  return (
    <svg className={`nest ${className}`} data-short={short ? "" : undefined} viewBox={`${-t} ${-up - t * 0.5} ${across + t * 1.5} ${up + t * 1.5}`} role={to ? "group" : "img"} aria-label={label}>
      {ordered.map((s) => (
        <g key={s.key} className="flat" data-state={state(s)} data-tap={onChange && ""} onClick={onChange && (() => onChange(s.key))}>
          {shape(s)}
        </g>
      ))}
      {onChange &&
        ordered.map((s) => (
          <g key={s.key} className="flat" data-tap="" data-name={s.key} onClick={() => onChange(s.key)}>
            {nameHit(s)}
          </g>
        ))}
      {to &&
        areas.map(({ s, d }) => (
          <Link key={s.key} className="flat" to={to(s.key)} aria-label={`${s.key} trash bags`}>
            <path className="flat-hit" d={d} />
            <rect className="flat-ring" y={-s.h} width={s.w} height={s.h} rx="0.7" />
          </Link>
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

export const BAGS: Flat[] = [
  { key: "7–10 gal", w: 24, h: 24, label: "7–10 gal" },
  { key: "12–16 gal", w: 24, h: 33, label: "12–16 gal" },
  { key: "33 gal", w: 33, h: 40, label: "33 gal" },
  { key: "45 gal", w: 40, h: 48, label: "45 gal" },
  { key: "55 gal", w: 36, h: 60, label: "55 gal" },
];

/** An empty liner lying flat: open at the top, creased where it was folded, sealed along the bottom. */
function Bag({ w, h, state }: Flat & { state: State }) {
  const mouth = 1.5;
  return (
    <>
      <path className="flat-body" d={`M0 ${-h}H${w}V-0.7Q${w} 0 ${n(w - 0.7)} 0H0.7Q0 0 0 -0.7Z`} />
      {state === "chosen" && (
        <>
          <path className="flat-mouth" d={`M0 ${-h}H${w}V${n(-h + mouth)}H0Z`} />
          <path className="flat-crease" d={[1 / 4, 1 / 2, 3 / 4].map((part) => `M${n(w * part)} ${n(-h + mouth)}V-2.4`).join("")} />
        </>
      )}
      <path className="flat-seal" d={`M0 -2.4H${w}`} />
      {state === "chosen" && <path className="flat-stitch" d={`M0.5 -1.2H${n(w - 0.5)}`} />}
    </>
  );
}
export function BagNest({ value, onChange, to }: { value: string; onChange?: (key: string) => void; to?: (key: string) => string }) {
  return (
    <Nest
      className="nest-bags"
      shapes={BAGS}
      value={value}
      onChange={onChange}
      to={to}
      across={44}
      up={60}
      every={12}
      short={!to}
      // The widest one ends the drawing, so its name keeps clear of that edge.
      labelIn={(s) => (s.key === "45 gal" ? 2.3 : undefined)}
      labelAt={(_, line) => line * 1.35 + 1.7}
      draw={(s, state) => <Bag {...s} state={state} />}
      label="Trash bags from one corner: 24 by 24, 24 by 33, 33 by 40, 40 by 48 and 36 by 60, lying flat, drawn assuming inches"
    />
  );
}

/* ---------- Boxes ---------- */

const BOXES: Flat[] = [5, 6, 7, 8, 9].map((size) => ({ key: `${size}″`, w: size, h: size, label: `${size}″` }));

/** The base of a hinged box from above, with its closing tab. Smaller boxes only mark their corner. */
function Box({ w, h, state, parts, wall }: Flat & { state: State; parts: 1 | 3; wall: number }) {
  if (state === "inside") {
    // A mark stops short of the wall between compartments.
    const arm = Math.min(1.1, w - wall);
    // Right beside the wall there's no room for two lines, so the corner itself is marked.
    if (arm < 0.5) return <circle className="flat-dot" cx={w} cy={-h} r="0.09" />;
    const turn = 0.3;
    return <path className="flat-corner" d={`M${n(w - arm)} ${-h}H${n(w - turn)}Q${w} ${-h} ${w} ${n(-h + turn)}V${n(-h + arm)}`} />;
  }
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
  const side = parseFloat(value);
  /** Where the middle wall ends, when there is one. */
  const wall = parts === 3 ? side / 2 + 0.2 : 0;
  // With no room between its corner and the wall, a name stands outside the corner.
  const tight = (s: Flat) => parts === 3 && s.w < side && s.w - wall < 0.7;
  return (
    <Nest
      shapes={BOXES}
      value={value}
      onChange={onChange}
      across={9.6}
      up={9.6}
      every={1}
      labelAt={(s, line) => (s.key === value ? line * 1.5 + 0.3 : line * (tight(s) ? 0.8 : 1.5))}
      labelIn={(s, state) => (state === "chosen" ? 0.7 : state === "inside" && tight(s) ? -0.58 : undefined)}
      draw={(s, state) => <Box {...s} state={state} parts={parts} wall={wall} />}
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
        short
        // On a phone the lettering is bigger, and the smallest board's name goes under its slot.
        labelAt={(s, line) => line * 1.35 + (s.key === "a" && line > 1 ? 1.4 : 0)}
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
