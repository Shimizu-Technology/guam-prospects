import type { ReactNode } from "react";
import { BLUE, DEEP, ICE, INK, MID, WHITE } from "./ink";

type Mark = { d: string; f?: string; s?: string; w?: number; o?: number; t?: string };

/** A solid shape with an ink edge. */
export function Shape({ d, f = WHITE, s = INK, w = 2.4, t }: Mark) {
  return <path d={d} fill={f} stroke={s} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" transform={t} />;
}

/** A line with no fill. */
export function Line({ d, s = INK, w = 1.2, o, t }: Mark) {
  return <path d={d} fill="none" stroke={s} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" opacity={o} transform={t} />;
}

/** A shape with no edge: shadows, lights and swelled lines. */
export function Fill({ d, f = INK, o, t }: Mark) {
  return <path d={d} fill={f} opacity={o} transform={t} />;
}

/** The pale edge that lifts a thing off a dark ground. */
export function Rim({ d, w = 5, t }: { d: string; w?: number; t?: string }) {
  return <path d={d} fill={ICE} stroke={ICE} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" transform={t} />;
}

export function At({ x = 0, y = 0, r = 0, s = 1, sx, children }: { x?: number; y?: number; r?: number; s?: number; sx?: number; children: ReactNode }) {
  return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${sx ?? s} ${s})`}>{children}</g>;
}

function Hatch({ id, gap, w, color, turn = 45 }: { id: string; gap: number; w: number; color: string; turn?: number }) {
  return (
    <pattern id={id} width={gap} height={gap} patternUnits="userSpaceOnUse" patternTransform={`rotate(${turn})`}>
      <path d={`M0 ${gap / 2}H${gap}`} stroke={color} strokeWidth={w} />
    </pattern>
  );
}

/** Every hatch the drawing uses. Rendered once per page. */
export function Hatches() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
      <defs>
        <HatchDefs />
      </defs>
    </svg>
  );
}

export function HatchDefs() {
  return (
    <>
      <Hatch id="qd-h-fine" gap={4} w={0.9} color={INK} />
      <Hatch id="qd-h-mid" gap={3.4} w={1.3} color={INK} />
      <Hatch id="qd-h-heavy" gap={4.4} w={2.5} color={INK} />
      <Hatch id="qd-h-back" gap={4} w={0.9} color={INK} turn={-45} />
      <Hatch id="qd-h-blue" gap={4} w={1} color={BLUE} />
      <Hatch id="qd-h-pale" gap={5} w={1} color={MID} />
      <Hatch id="qd-h-deep" gap={3.4} w={1.4} color={DEEP} />
      <Hatch id="qd-h-white" gap={5} w={1} color={WHITE} />
      <clipPath id="qd-clip-waffle">
        <path d="M74 78C74 48 92 27 116 27C142 27 160 49 160 78C160 106 142 127 116 127C92 127 74 106 74 78Z" />
      </clipPath>
      <clipPath id="qd-clip-melon">
        <path d="M-78 0C-78 -40 -44 -62 0 -62C44 -62 78 -40 78 0C78 40 44 62 0 62C-44 62 -78 40 -78 0Z" />
      </clipPath>
      <Hatch id="qd-h-flat" gap={5} w={1.2} color={INK} turn={0} />
    </>
  );
}
export const FINE = "url(#qd-h-fine)";
export const HALF = "url(#qd-h-mid)";
export const HEAVY = "url(#qd-h-heavy)";
export const BACK = "url(#qd-h-back)";
export const BLUES = "url(#qd-h-blue)";
export const PALE = "url(#qd-h-pale)";
export const DEEPS = "url(#qd-h-deep)";
