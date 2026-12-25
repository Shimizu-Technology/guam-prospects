import type { ReactNode } from "react";

/**
 * The hero cup's way of drawing, for everything else on the site: round things are tapered
 * cylinders seen from slightly above, lit from the left in flat steps.
 */
const DARK = "#1b0b04";
const r = (n: number) => Math.round(n * 10) / 10;

export interface Solid {
  cx: number;
  /** Top edge, and half its width there. */
  y0: number;
  a: number;
  /** Bottom edge, and half its width there. */
  y1: number;
  b: number;
  /** How far the edges bow: 0 is seen dead level. */
  tilt?: number;
}

/* eslint-disable react-refresh/only-export-components */
export function front({ cx, y0, a, y1, b, tilt = 0.16 }: Solid): string {
  return `M${r(cx - a)} ${r(y0)}A${r(a)} ${r(a * tilt)} 0 0 0 ${r(cx + a)} ${r(y0)}L${r(cx + b)} ${r(y1)}A${r(b)} ${r(b * tilt)} 0 0 1 ${r(cx - b)} ${r(y1)}Z`;
}

/** An upright strip of the front, from f0 to f1 (-1 is the left edge, 1 the right). */
export function lane({ cx, y0, a, y1, b, tilt = 0.16 }: Solid, f0: number, f1: number): string {
  const fs = Array.from({ length: 7 }, (_, i) => f0 + ((f1 - f0) * i) / 6);
  const at = (f: number, y: number, w: number) => `${r(cx + w * f)} ${r(y + w * tilt * Math.sqrt(Math.max(0, 1 - f * f)))}`;
  return `M${[...fs.map((f) => at(f, y0, a)), ...fs.reverse().map((f) => at(f, y1, b))].join("L")}Z`;
}

/** The part of a solid between two heights, for labels and rings. */
export function slice(s: Solid, from: number, to: number, grow = 0): Solid {
  const w = (y: number) => s.a + ((s.b - s.a) * (y - s.y0)) / (s.y1 - s.y0) + grow;
  return { ...s, y0: from, a: w(from), y1: to, b: w(to) };
}

export function Light({ of, gloss = 1, shade = 1 }: { of: Solid; gloss?: number; shade?: number }) {
  return (
    <>
      <path d={lane(of, -1, -0.9)} fill={DARK} opacity={0.2 * shade} />
      <path d={lane(of, 0.45, 1)} fill={DARK} opacity={0.12 * shade} />
      <path d={lane(of, 0.76, 1)} fill={DARK} opacity={0.18 * shade} />
      <path d={lane(of, -0.84, -0.64)} fill="#fff" opacity={0.5 * gloss} />
      <path d={lane(of, -0.56, -0.5)} fill="#fff" opacity={0.32 * gloss} />
      <path d={lane(of, 0.83, 0.89)} fill="#fff" opacity={0.3 * gloss} />
    </>
  );
}

/** A lit cylinder, with its top face when `top` is given. */
export function Can({ fill, top, gloss, shade, children, ...s }: Solid & { fill: string; top?: string; gloss?: number; shade?: number; children?: ReactNode }) {
  const tilt = s.tilt ?? 0.16;
  return (
    <g>
      <path d={front(s)} fill={fill} />
      {children}
      <Light of={s} gloss={gloss} shade={shade} />
      {top && <ellipse cx={s.cx} cy={s.y0} rx={s.a} ry={s.a * tilt} fill={top} />}
      {top && <path d={`M${r(s.cx - s.a)} ${s.y0}A${r(s.a)} ${r(s.a * tilt)} 0 0 0 ${r(s.cx + s.a)} ${s.y0}`} fill="none" stroke="#fff" strokeWidth={1.6} opacity={0.55} />}
    </g>
  );
}

/** Upright ribs that crowd together toward the edges, as on a screw cap. */
export function Ribs({ of, n = 13, opacity = 0.28 }: { of: Solid; n?: number; opacity?: number }) {
  return (
    <path
      d={Array.from({ length: n }, (_, i) => {
        const f = Math.sin(((i + 0.5) / n - 0.5) * Math.PI);
        return lane(of, f - 0.012, f + 0.012);
      }).join("")}
      fill={DARK}
      opacity={opacity}
    />
  );
}
