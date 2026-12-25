import type { ReactNode } from "react";

/**
 * Naval architectural SVG primitives for the cutaway supply ship.
 * Three disciplined navy ink weights (heavy 2.3, medium 1.25, fine 0.65),
 * crisp drafting paper fills, rich pen-and-ink hatching patterns for shadow,
 * and zero fake codes or tiny unreadable text.
 */

export const INK = "#0B2545";
export const NAVY = "#0D4C8C";
export const RED = "#BD1E32";
export const PAPER = "#FAF9F5";
export const WHITE = "#FFFFFF";
export const ICE = "#EEF4F8";

export function ShipDefs({ idPrefix }: { idPrefix: string }) {
  return (
    <defs>
      {/* Light diagonal shadow hatching for hull recesses and back-layer depth */}
      <pattern id={`${idPrefix}-hatch-light`} width="5.5" height="5.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="5.5" stroke={INK} strokeWidth="0.65" strokeOpacity="0.28" />
      </pattern>

      {/* Medium shadow hatching for shaded box sides, under-sack shadows, cylindrical turns */}
      <pattern id={`${idPrefix}-hatch-mid`} width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="3.6" stroke={INK} strokeWidth="0.78" strokeOpacity="0.52" />
      </pattern>

      {/* Deep cross-hatching for deep bulkhead shadows, undersides & voids behind cargo */}
      <pattern id={`${idPrefix}-hatch-cross`} width="4.5" height="4.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="4.5" stroke={INK} strokeWidth="0.7" strokeOpacity="0.45" />
        <line x1="0" y1="0" x2="4.5" y2="0" stroke={INK} strokeWidth="0.6" strokeOpacity="0.3" />
      </pattern>

      {/* Thermal bulkhead insulation hatching for Frozen & Chilled */}
      <pattern id={`${idPrefix}-hatch-insul`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <line x1="0" y1="0" x2="0" y2="7" stroke={NAVY} strokeWidth="0.75" strokeOpacity="0.34" />
        <line x1="3.5" y1="0" x2="3.5" y2="7" stroke={INK} strokeWidth="0.5" strokeOpacity="0.2" />
      </pattern>

      {/* Layered horizontal sheet lines for compressed paper bales */}
      <pattern id={`${idPrefix}-hatch-paper`} width="8" height="3" patternUnits="userSpaceOnUse">
        <line x1="0" y1="1.1" x2="8" y2="1.1" stroke={INK} strokeWidth="0.65" strokeOpacity="0.58" />
        <line x1="0" y1="2.5" x2="8" y2="2.5" stroke={INK} strokeWidth="0.45" strokeOpacity="0.3" />
      </pattern>
    </defs>
  );
}

/** Wooden pallet / slatted duckboard sitting on the tank top or tween-deck */
export function TimberPallet({ x, y, w, h = 9 }: { x: number; y: number; w: number; h?: number }) {
  const blocks = Math.max(3, Math.round(w / 54));
  const step = (w - 10) / (blocks - 1);
  return (
    <g>
      <rect x={x} y={y} width={w} height={3.5} fill={PAPER} stroke={INK} strokeWidth="1.15" />
      <rect x={x} y={y + h - 2.5} width={w} height={2.5} fill={ICE} stroke={INK} strokeWidth="0.95" />
      {Array.from({ length: blocks }, (_, i) => (
        <rect key={i} x={x + 1 + i * step} y={y + 3.5} width={8} height={h - 6} fill={INK} fillOpacity="0.88" />
      ))}
    </g>
  );
}

/** Shipboard steel tween-deck rack shelf with vertical stanchions & under-girder shadow */
export function SteelRackShelf({
  x,
  y,
  w,
  legBottomY,
  idPrefix,
}: {
  x: number;
  y: number;
  w: number;
  legBottomY: number;
  idPrefix: string;
}) {
  return (
    <g>
      {/* Vertical steel angle stanchions */}
      <rect x={x + 2} y={y + 5} width={4.5} height={legBottomY - (y + 5)} fill={PAPER} stroke={INK} strokeWidth="1.1" />
      <rect x={x + w - 6.5} y={y + 5} width={4.5} height={legBottomY - (y + 5)} fill={PAPER} stroke={INK} strokeWidth="1.1" />
      {/* Corner gusset brackets */}
      <polygon points={`${x + 6.5},${y + 6} ${x + 16},${y + 6} ${x + 6.5},${y + 15}`} fill={INK} />
      <polygon points={`${x + w - 6.5},${y + 6} ${x + w - 16},${y + 6} ${x + w - 6.5},${y + 15}`} fill={INK} />
      {/* Cast shadow band directly under steel deck girder */}
      <rect x={x + 6.5} y={y + 6} width={w - 13} height={5} fill={`url(#${idPrefix}-hatch-mid)`} />
      {/* Horizontal steel channel shelf beam */}
      <rect x={x} y={y} width={w} height={6} fill={PAPER} stroke={INK} strokeWidth="1.35" />
      <line x1={x + 2} y1={y + 3} x2={x + w - 2} y2={y + 3} stroke={INK} strokeWidth="0.65" strokeOpacity="0.55" />
    </g>
  );
}

/**
 * Sculptural hanging butcher beef side suspended on an overhead steel gambrel & roller trolley.
 * Straight split chine/backbone on one side with vertebral saw-cut ticks; curved anatomical round,
 * loin, flared ribcage, and tapered chuck/shoulder on the opposite side.
 */
export function BeefSide({
  x,
  railY,
  len = 108,
  w = 36,
  tilt = 0,
  mirror = false,
  back = false,
  idPrefix,
}: {
  x: number;
  railY: number;
  len?: number;
  w?: number;
  tilt?: number;
  mirror?: boolean;
  back?: boolean;
  idPrefix: string;
}) {
  const sx = mirror ? -1 : 1;
  const hookLen = 14;
  const bodyH = len - hookLen;
  const bodyFill = back ? ICE : WHITE;
  const strokeOpacity = back ? 0.52 : 1;
  return (
    <g transform={`translate(${x}, ${railY}) rotate(${tilt})`} opacity={strokeOpacity}>
      {/* Overhead steel roller trolley, wheel & steel S-hook */}
      <rect x={-2.5} y={-4} width={5} height={7} fill={PAPER} stroke={INK} strokeWidth="1.1" />
      <circle cx={0} cy={-1} r={3} fill={WHITE} stroke={INK} strokeWidth="1.25" />
      <path d={`M0,3 L0,${hookLen - 2} C0,${hookLen + 3} 4,${hookLen + 3} 4,${hookLen}`} fill="none" stroke={INK} strokeWidth="1.45" />
      {/* Exposed hock shank bone & Achilles tendon */}
      <path d={`M-2,${hookLen} L3,${hookLen} L5,${hookLen + 11} L-3,${hookLen + 11} Z`} fill={PAPER} stroke={INK} strokeWidth="1.1" />

      {/* Split butcher beef side: straight vertical backbone left, sculptural curved rump/ribs/shoulder right */}
      <g transform={`translate(0, ${hookLen + 10}) scale(${sx}, 1)`}>
        <path
          d={`M-3,0
              C${w * 0.14},1 ${w * 0.36},${bodyH * 0.06} ${w * 0.44},${bodyH * 0.18}
              C${w * 0.48},${bodyH * 0.27} ${w * 0.34},${bodyH * 0.36} ${w * 0.36},${bodyH * 0.44}
              C${w * 0.46},${bodyH * 0.53} ${w * 0.54},${bodyH * 0.66} ${w * 0.46},${bodyH * 0.78}
              C${w * 0.4},${bodyH * 0.87} ${w * 0.26},${bodyH * 0.93} ${w * 0.06},${bodyH * 0.92}
              L-${w * 0.26},${bodyH * 0.88}
              L-${w * 0.32},${bodyH * 0.72}
              L-${w * 0.28},${bodyH * 0.45}
              L-${w * 0.3},${bodyH * 0.18}
              L-${w * 0.14},2
              Z`}
          fill={bodyFill}
          stroke={INK}
          strokeWidth={back ? "1.05" : "1.5"}
          strokeLinejoin="round"
        />
        {/* Split vertebral chine line & bone cross-section notches down the straight back edge */}
        <path
          d={`M-${w * 0.22},${bodyH * 0.14} L-${w * 0.21},${bodyH * 0.84}`}
          fill="none"
          stroke={INK}
          strokeWidth="0.85"
          strokeDasharray="4 2.5"
          strokeOpacity={back ? 0.4 : 0.75}
        />
        {/* Deep hollow ribcage interior cavity (dark cross-hatching makes it immediately read as split beef!) */}
        <path
          d={`M-${w * 0.18},${bodyH * 0.38}
              C${w * 0.08},${bodyH * 0.38} ${w * 0.3},${bodyH * 0.46} ${w * 0.32},${bodyH * 0.63}
              C${w * 0.3},${bodyH * 0.76} ${w * 0.1},${bodyH * 0.82} -${w * 0.18},${bodyH * 0.78} Z`}
          fill={`url(#${idPrefix}-hatch-mid)`}
          stroke={INK}
          strokeWidth="0.7"
          strokeOpacity={back ? 0.35 : 0.7}
        />
        {/* Sweeping curved butcher ribs fanning across the ribcage */}
        <path
          d={`M-${w * 0.18},${bodyH * 0.44} Q${w * 0.08},${bodyH * 0.49} ${w * 0.3},${bodyH * 0.47}
              M-${w * 0.18},${bodyH * 0.52} Q${w * 0.1},${bodyH * 0.57} ${w * 0.34},${bodyH * 0.55}
              M-${w * 0.18},${bodyH * 0.60} Q${w * 0.1},${bodyH * 0.65} ${w * 0.34},${bodyH * 0.63}
              M-${w * 0.18},${bodyH * 0.68} Q${w * 0.08},${bodyH * 0.73} ${w * 0.3},${bodyH * 0.71}
              M-${w * 0.16},${bodyH * 0.76} Q${w * 0.06},${bodyH * 0.80} ${w * 0.22},${bodyH * 0.78}`}
          fill="none"
          stroke={INK}
          strokeWidth="0.9"
          strokeOpacity={back ? 0.4 : 0.82}
        />
        {/* Hindquarter round fat-cap shading along upper curve */}
        <path
          d={`M${w * 0.08},${bodyH * 0.06}
              C${w * 0.32},${bodyH * 0.08} ${w * 0.42},${bodyH * 0.18} ${w * 0.36},${bodyH * 0.3}
              C${w * 0.24},${bodyH * 0.28} ${w * 0.16},${bodyH * 0.18} ${w * 0.08},${bodyH * 0.06} Z`}
          fill={`url(#${idPrefix}-hatch-light)`}
        />
      </g>
    </g>
  );
}

/** Waxed master carton (boxed beef, bacon, frozen bakery, dry grocery, paper goods) */
export function MasterCarton({
  x,
  y,
  w,
  h,
  idPrefix,
  straps = 2,
  handHold = true,
  depth = 7,
  shaded = false,
  tilt = 0,
  lidStyle = "taped",
  emblem,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  idPrefix: string;
  straps?: number;
  handHold?: boolean;
  depth?: number;
  shaded?: boolean;
  tilt?: number;
  lidStyle?: "taped" | "telescoping" | "open-flap";
  emblem?: "beef" | "fish" | "shrimp" | "crab" | "butter" | "paper" | "none";
}) {
  const fillMain = shaded ? ICE : WHITE;
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <g transform={tilt ? `rotate(${tilt} ${cx} ${cy})` : undefined}>
      {/* Subtle 3/4 right & top faces */}
      {depth > 0 && (
        <polygon
          points={`${x + w},${y} ${x + w + depth},${y - depth * 0.5} ${x + w + depth},${y + h - depth * 0.5} ${x + w},${y + h}`}
          fill={`url(#${idPrefix}-hatch-mid)`}
          stroke={INK}
          strokeWidth="1"
          strokeLinejoin="round"
        />
      )}
      {depth > 0 && (
        <polygon
          points={`${x},${y} ${x + depth},${y - depth * 0.5} ${x + w + depth},${y - depth * 0.5} ${x + w},${y}`}
          fill={PAPER}
          stroke={INK}
          strokeWidth="0.95"
          strokeLinejoin="round"
        />
      )}
      {/* Main box face */}
      <rect x={x} y={y} width={w} height={h} fill={fillMain} stroke={INK} strokeWidth="1.35" />
      {/* Right & bottom engraving shadow strips for volume */}
      <rect x={x + w - Math.min(12, w * 0.22)} y={y + 1} width={Math.min(11, w * 0.2)} height={h - 2} fill={`url(#${idPrefix}-hatch-light)`} />
      <rect x={x + 1} y={y + h - 4} width={w - 2} height={3.5} fill={`url(#${idPrefix}-hatch-mid)`} opacity="0.6" />
      {/* Lid construction */}
      {lidStyle === "telescoping" && (
        <rect x={x - 1} y={y} width={w + 2} height={Math.min(11, h * 0.34)} fill={WHITE} stroke={INK} strokeWidth="1.2" />
      )}
      {lidStyle === "taped" && (
        <line x1={x + w * 0.14} y1={y + 3.5} x2={x + w * 0.86} y2={y + 3.5} stroke={INK} strokeWidth="0.85" strokeDasharray="6 2" />
      )}
      {lidStyle === "open-flap" && (
        <>
          <polygon points={`${x},${y} ${x - 6},${y - 8} ${x + w * 0.44},${y - 8} ${x + w * 0.48},${y}`} fill={PAPER} stroke={INK} strokeWidth="1.05" />
          <polygon points={`${x + w},${y} ${x + w + 5},${y - 7} ${x + w * 0.56},${y - 7} ${x + w * 0.52},${y}`} fill={ICE} stroke={INK} strokeWidth="1.05" />
        </>
      )}
      {/* Vertical packing straps */}
      {straps >= 1 && (
        <line x1={x + w * (straps === 1 ? 0.5 : 0.23)} y1={y} x2={x + w * (straps === 1 ? 0.5 : 0.23)} y2={y + h} stroke={INK} strokeWidth="1.2" />
      )}
      {straps >= 2 && <line x1={x + w * 0.77} y1={y} x2={x + w * 0.77} y2={y + h} stroke={INK} strokeWidth="1.2" />}
      {/* Die-cut hand hold */}
      {handHold && h >= 22 && w >= 36 && (
        <rect
          x={x + w * 0.5 - 8}
          y={y + (lidStyle === "telescoping" ? 13 : 7)}
          width={16}
          height={4.2}
          rx={2}
          fill={INK}
          fillOpacity="0.78"
        />
      )}
      {/* Bold graphic icon stencil (NO tiny unreadable text!) */}
      {emblem === "fish" && w >= 42 && h >= 22 && (
        <g transform={`translate(${x + w * 0.5}, ${y + h * 0.62})`} stroke={INK} strokeWidth="1.05" fill="none">
          <path d="M-12,0 Q-3,-6 8,0 Q-3,6 -12,0 M8,0 L13,-4 L13,4 Z" />
          <circle cx={-7} cy={-1} r={1} fill={INK} />
        </g>
      )}
      {emblem === "shrimp" && w >= 38 && h >= 22 && (
        <g transform={`translate(${x + w * 0.5}, ${y + h * 0.62})`} stroke={INK} strokeWidth="1.05" fill="none">
          <path d="M-7,4 C-10,-4 -2,-7 6,-4 C9,-2 8,3 4,3 C0,3 0,-1 3,-1 M6,-4 L11,-7 M6,-3 L11,-3" />
        </g>
      )}
      {emblem === "crab" && w >= 40 && h >= 24 && (
        <g transform={`translate(${x + w * 0.5}, ${y + h * 0.62})`} stroke={INK} strokeWidth="1" fill="none">
          <ellipse cx={0} cy={1} rx={6.5} ry={4} />
          <path d="M-6,-1 L-10,-5 M6,-1 L10,-5 M-6,2 L-11,2 M6,2 L11,2 M-5,4 L-9,6 M5,4 L9,6" />
        </g>
      )}
      {emblem === "beef" && w >= 42 && h >= 24 && (
        <g transform={`translate(${x + w * 0.5}, ${y + h * 0.62})`} stroke={INK} strokeWidth="1" fill="none">
          <path d="M-11,-3 C-5,-6 6,-5 11,-1 C12,3 5,6 -4,5 C-11,4 -13,0 -11,-3 Z" />
          <path d="M-5,-1 C-1,-2 4,-1 6,1" strokeWidth="0.75" />
        </g>
      )}
      {emblem === "butter" && w >= 36 && h >= 20 && (
        <g transform={`translate(${x + w * 0.5}, ${y + h * 0.62})`} stroke={INK} strokeWidth="0.95" fill="none">
          <rect x={-9} y={-4} width={18} height={8} />
          <line x1={-3} y1={-4} x2={-3} y2={4} />
          <line x1={3} y1={-4} x2={3} y2={4} />
        </g>
      )}
      {emblem === "paper" && w >= 36 && h >= 24 && (
        <g transform={`translate(${x + w * 0.5}, ${y + h * 0.62})`} stroke={INK} strokeWidth="0.95" fill="none">
          <ellipse cx={-4} cy={0} rx={3} ry={5} />
          <path d="M-4,-5 L6,-5 A3,5 0 0 1 6,5 L-4,5" />
          <ellipse cx={-4} cy={0} rx={1} ry={1.8} />
        </g>
      )}
    </g>
  );
}

/** Slatted wooden produce crate showing leafy cabbages / greens / roots peeking over and between slats */
export function ProduceCrate({
  x,
  y,
  w,
  h,
  idPrefix,
  produce = "cabbage",
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  idPrefix: string;
  produce?: "cabbage" | "greens" | "mixed";
}) {
  const slatCount = Math.max(3, Math.round(h / 10));
  const slatH = (h - 6) / slatCount;
  const heads = Math.max(3, Math.floor(w / 18));
  return (
    <g>
      {/* Interior cavity with dark cross-hatched shadow */}
      <rect x={x + 2} y={y + 2} width={w - 4} height={h - 3} fill={`url(#${idPrefix}-hatch-cross)`} />
      {/* Produce mounded above top slat & visible through gaps */}
      {Array.from({ length: heads }, (_, i) => {
        const hx = x + 10 + (i * (w - 20)) / Math.max(1, heads - 1);
        const r = produce === "cabbage" ? 8.8 : 7.5;
        return (
          <g key={i}>
            <circle cx={hx} cy={y + 2 + (i % 2) * 1.5} r={r} fill={WHITE} stroke={INK} strokeWidth="1.15" />
            {produce === "cabbage" ? (
              <path d={`M${hx - 4.5},${y + 1} Q${hx},${y - 3.5} ${hx + 4.5},${y + 2} M${hx - 2},${y + 5.5} Q${hx + 2},${y + 2} ${hx + 5},${y + 4}`} fill="none" stroke={INK} strokeWidth="0.7" />
            ) : (
              <path d={`M${hx - 3.5},${y + 4} Q${hx - 6.5},${y - 4.5} ${hx},${y - 6.5} Q${hx + 5.5},${y - 3.5} ${hx + 3.5},${y + 4}`} fill={ICE} stroke={INK} strokeWidth="0.85" />
            )}
          </g>
        );
      })}
      {/* Horizontal wood slats with faint woodgrain lines */}
      {Array.from({ length: slatCount }, (_, i) => (
        <g key={i}>
          <rect x={x} y={y + 4 + i * slatH} width={w} height={Math.max(4.8, slatH - 2.4)} fill={PAPER} stroke={INK} strokeWidth="1.15" />
          <line x1={x + 12} y1={y + 6.5 + i * slatH} x2={x + w - 16} y2={y + 6.5 + i * slatH} stroke={INK} strokeWidth="0.45" strokeOpacity="0.4" />
        </g>
      ))}
      {/* Vertical corner cleats with nail dots */}
      <rect x={x} y={y + 2} width={6.8} height={h - 2} fill={WHITE} stroke={INK} strokeWidth="1.2" />
      <rect x={x + w - 6.8} y={y + 2} width={6.8} height={h - 2} fill={WHITE} stroke={INK} strokeWidth="1.2" />
      <circle cx={x + 3.4} cy={y + 7} r={1} fill={INK} />
      <circle cx={x + 3.4} cy={y + h - 5} r={1} fill={INK} />
      <circle cx={x + w - 3.4} cy={y + 7} r={1} fill={INK} />
      <circle cx={x + w - 3.4} cy={y + h - 5} r={1} fill={INK} />
    </g>
  );
}

/** Open-slat harvest bin heaped high with unmistakable striped oval watermelons (f15) */
export function WatermelonBin({ x, y, w, h, idPrefix }: { x: number; y: number; w: number; h: number; idPrefix: string }) {
  const melons = [
    { cx: x + w * 0.23, cy: y + 7, rx: 17, ry: 11.5, rot: -10 },
    { cx: x + w * 0.53, cy: y + 4, rx: 18, ry: 12, rot: 7 },
    { cx: x + w * 0.8, cy: y + 8, rx: 16, ry: 11, rot: -8 },
    { cx: x + w * 0.37, cy: y + 20, rx: 17, ry: 11, rot: 12 },
    { cx: x + w * 0.68, cy: y + 21, rx: 17, ry: 11, rot: -11 },
  ];
  return (
    <g>
      <rect x={x + 2} y={y + 18} width={w - 4} height={h - 18} fill={`url(#${idPrefix}-hatch-cross)`} />
      {melons.map((m, idx) => (
        <g key={idx} transform={`translate(${m.cx}, ${m.cy}) rotate(${m.rot})`}>
          <ellipse cx={0} cy={0} rx={m.rx} ry={m.ry} fill={WHITE} stroke={INK} strokeWidth="1.35" />
          {/* Bold dark striped watermelon bands */}
          <path
            d={`M${-m.rx + 2.5},0 Q0,${-m.ry + 2} ${m.rx - 2.5},0 M${-m.rx + 3.5},4 Q0,${m.ry - 1.5} ${m.rx - 3.5},4 M${-m.rx + 4.5},-4 Q0,-1 ${m.rx - 4.5},-4`}
            fill="none"
            stroke={INK}
            strokeWidth="1.25"
            strokeDasharray="4 1.8"
          />
          <ellipse cx={m.rx * 0.32} cy={m.ry * 0.3} rx={m.rx * 0.44} ry={m.ry * 0.42} fill={`url(#${idPrefix}-hatch-mid)`} />
        </g>
      ))}
      {/* Open-front lower timber slats leaving the top pile of melons clearly visible */}
      {[0.46, 0.68, 0.9].map((frac, i) => (
        <rect key={i} x={x} y={y + h * frac - 3} width={w} height={6.5} fill={PAPER} stroke={INK} strokeWidth="1.2" />
      ))}
      <rect x={x} y={y + 18} width={7} height={h - 18} fill={WHITE} stroke={INK} strokeWidth="1.25" />
      <rect x={x + w - 7} y={y + 18} width={7} height={h - 18} fill={WHITE} stroke={INK} strokeWidth="1.25" />
    </g>
  );
}

/** Open-grid dairy milk crate filled with molded gallon milk jugs (f15) */
export function MilkCrate({ x, y, w, h, jugs = 4, idPrefix }: { x: number; y: number; w: number; h: number; jugs?: number; idPrefix: string }) {
  const jugW = (w - 10) / jugs;
  return (
    <g>
      <rect x={x + 1} y={y + 4} width={w - 2} height={h - 4} fill={`url(#${idPrefix}-hatch-mid)`} opacity="0.55" />
      {/* Gallon milk jugs standing inside */}
      {Array.from({ length: jugs }, (_, i) => {
        const jx = x + 5 + i * jugW;
        const jw = jugW - 2;
        return (
          <g key={i}>
            <path
              d={`M${jx + jw * 0.34},${y - 3} L${jx + jw * 0.66},${y - 3} L${jx + jw * 0.66},${y + 1} L${jx + jw},${y + 8} L${jx + jw},${y + h - 3} L${jx},${y + h - 3} L${jx},${y + 8} L${jx + jw * 0.34},${y + 1} Z`}
              fill={WHITE}
              stroke={INK}
              strokeWidth="1.1"
            />
            {/* Cap in navy ink with crisp neck collar */}
            <rect x={jx + jw * 0.28} y={y - 5.5} width={jw * 0.44} height={3} fill={INK} />
            <line x1={jx + jw * 0.24} y1={y - 1.5} x2={jx + jw * 0.76} y2={y - 1.5} stroke={INK} strokeWidth="1.2" />
            <rect x={jx + jw * 0.56} y={y + 8} width={jw * 0.24} height={7} rx={1.5} fill={ICE} stroke={INK} strokeWidth="0.85" />
          </g>
        );
      })}
      {/* Interlocking dairy crate outer frame & grid rails */}
      <rect x={x} y={y + 9} width={w} height={4.5} fill={PAPER} stroke={INK} strokeWidth="1.2" />
      <rect x={x} y={y + h - 5} width={w} height={5} fill={PAPER} stroke={INK} strokeWidth="1.2" />
      <rect x={x} y={y + 9} width={4.5} height={h - 9} fill={PAPER} stroke={INK} strokeWidth="1.2" />
      <rect x={x + w - 4.5} y={y + 9} width={4.5} height={h - 9} fill={PAPER} stroke={INK} strokeWidth="1.2" />
      <line x1={x + 4} y1={y + h * 0.6} x2={x + w - 4} y2={y + h * 0.6} stroke={INK} strokeWidth="1.1" />
      {Array.from({ length: jugs - 1 }, (_, i) => (
        <line key={i} x1={x + 5 + (i + 1) * jugW - 1} y1={y + 13} x2={x + 5 + (i + 1) * jugW - 1} y2={y + h - 5} stroke={INK} strokeWidth="1" />
      ))}
    </g>
  );
}

/** Stacked waxed cheese wheels with a classic cut wedge out of the top wheel (f15) */
export function CheeseWheelStack({ x, y, r = 18, count = 2, idPrefix }: { x: number; y: number; r?: number; count?: number; idPrefix: string }) {
  const wheelH = 12;
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const wy = y - i * (wheelH + 1);
        const isTop = i === count - 1;
        return (
          <g key={i}>
            <path
              d={`M${x - r},${wy} L${x - r},${wy + wheelH} A${r},${r * 0.32} 0 0 0 ${x + r},${wy + wheelH} L${x + r},${wy} Z`}
              fill={WHITE}
              stroke={INK}
              strokeWidth="1.2"
            />
            <path
              d={`M${x + r * 0.25},${wy} L${x + r * 0.25},${wy + wheelH} A${r},${r * 0.32} 0 0 0 ${x + r},${wy + wheelH} L${x + r},${wy} Z`}
              fill={`url(#${idPrefix}-hatch-mid)`}
            />
            <ellipse cx={x} cy={wy} rx={r} ry={r * 0.32} fill={PAPER} stroke={INK} strokeWidth="1.15" />
            {/* Iconic triangular cut wedge out of the top cheese wheel */}
            {isTop && (
              <g>
                <polygon
                  points={`${x},${wy} ${x + r * 0.78},${wy + r * 0.2} ${x + r * 0.78},${wy + wheelH + r * 0.14} ${x},${wy + wheelH}`}
                  fill={`url(#${idPrefix}-hatch-cross)`}
                  stroke={INK}
                  strokeWidth="1.05"
                />
                <polygon
                  points={`${x},${wy} ${x + r * 0.78},${wy + r * 0.2} ${x + r * 0.96},${wy - r * 0.06}`}
                  fill={ICE}
                  stroke={INK}
                  strokeWidth="0.95"
                />
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Plump tied woven dry-bulk sack (flour / rice / dry commodities) with pinched ears & under-shadow */
export function BulkSack({
  x,
  y,
  w = 68,
  h = 26,
  tilt = 0,
  idPrefix,
  shaded = false,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  tilt?: number;
  idPrefix: string;
  shaded?: boolean;
}) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <g transform={tilt ? `rotate(${tilt} ${cx} ${cy})` : undefined}>
      <path
        d={`M${x + 5},${y + 3}
            C${x + w * 0.25},${y - 2} ${x + w * 0.75},${y - 2} ${x + w - 5},${y + 3}
            L${x + w + 2},${y + 1}
            C${x + w + 1},${y + h * 0.35} ${x + w + 1},${y + h * 0.68} ${x + w + 2},${y + h - 2}
            L${x + w - 6},${y + h - 2}
            C${x + w * 0.75},${y + h + 2} ${x + w * 0.25},${y + h + 2} ${x + 6},${y + h - 2}
            L${x - 2},${y + h - 2}
            C${x - 1},${y + h * 0.68} ${x - 1},${y + h * 0.35} ${x - 2},${y + 1}
            Z`}
        fill={shaded ? ICE : PAPER}
        stroke={INK}
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      {/* Heavy under-belly shadow hatching */}
      <path
        d={`M${x + 4},${y + h * 0.54}
            C${x + w * 0.3},${y + h * 0.72} ${x + w * 0.72},${y + h * 0.7} ${x + w - 4},${y + h * 0.52}
            L${x + w - 5},${y + h - 2}
            C${x + w * 0.75},${y + h + 1.5} ${x + w * 0.25},${y + h + 1.5} ${x + 5},${y + h - 2} Z`}
        fill={`url(#${idPrefix}-hatch-mid)`}
      />
      {/* Subtle dark contact shadow directly underneath the sack so stacked tiers feel heavy */}
      <line x1={x + 6} y1={y + h + 0.5} x2={x + w - 6} y2={y + h + 0.5} stroke={INK} strokeWidth="1.6" strokeOpacity="0.4" />
      {/* Stitched seam, burlap creases & tied ears */}
      <path d={`M${x + 5},${y + 5} L${x + 12},${y + 10} M${x + w - 5},${y + 5} L${x + w - 12},${y + 10}`} stroke={INK} strokeWidth="0.85" />
      <path d={`M${x + 14},${y + h * 0.38} Q${cx},${y + h * 0.48} ${x + w - 14},${y + h * 0.38}`} fill="none" stroke={INK} strokeWidth="0.7" strokeOpacity="0.6" />
      <line x1={x + 2.5} y1={y + 4} x2={x + 2.5} y2={y + h - 4} stroke={INK} strokeWidth="0.9" strokeDasharray="2.2 1.8" />
    </g>
  );
}

/** Ribbed steel 55-gallon supply drum with rolling hoops, curved hatching & top chime */
export function SteelDrum({
  x,
  y,
  w = 42,
  h = 68,
  tilt = 0,
  idPrefix,
  bandAccent = false,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  tilt?: number;
  idPrefix: string;
  bandAccent?: boolean;
}) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <g transform={tilt ? `rotate(${tilt} ${cx} ${cy})` : undefined}>
      <rect x={x} y={y + 3} width={w} height={h - 6} rx={2} fill={WHITE} stroke={INK} strokeWidth="1.4" />
      {bandAccent && <rect x={x + 1} y={y + h * 0.35} width={w - 2} height={h * 0.3} fill={ICE} />}
      {/* Curved cylindrical hatching on right 40% */}
      <rect x={x + w * 0.6} y={y + 4} width={w * 0.38} height={h - 8} fill={`url(#${idPrefix}-hatch-mid)`} />
      <line x1={x + w * 0.16} y1={y + 6} x2={x + w * 0.16} y2={y + h - 6} stroke={INK} strokeWidth="0.65" strokeOpacity="0.45" />
      <ellipse cx={cx} cy={y + 3} rx={w / 2} ry={3.4} fill={PAPER} stroke={INK} strokeWidth="1.25" />
      <circle cx={cx - w * 0.2} cy={y + 3} r={1.8} fill={INK} />
      <circle cx={cx + w * 0.22} cy={y + 3} r={1.2} fill={INK} />
      <rect x={x - 1.6} y={y + h * 0.32} width={w + 3.2} height={4.2} rx={1.5} fill={PAPER} stroke={INK} strokeWidth="1.2" />
      <rect x={x - 1.6} y={y + h * 0.65} width={w + 3.2} height={4.2} rx={1.5} fill={PAPER} stroke={INK} strokeWidth="1.2" />
    </g>
  );
}

/** Open tray of bold gleaming #10 foodservice tin cans with bead ribs and rim tops */
export function CanTray({
  x,
  y,
  w,
  h = 28,
  cans = 4,
  idPrefix,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  cans?: number;
  idPrefix: string;
}) {
  const count = Math.min(cans, Math.max(3, Math.floor(w / 17)));
  const canW = (w - 6) / count;
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const cx = x + 3 + i * canW;
        const cw = canW - 1.6;
        return (
          <g key={i}>
            <rect x={cx} y={y + 2} width={cw} height={h - 4} fill={WHITE} stroke={INK} strokeWidth="1.15" />
            <rect x={cx + cw * 0.56} y={y + 3} width={cw * 0.4} height={h - 6} fill={`url(#${idPrefix}-hatch-mid)`} opacity="0.72" />
            {/* Specular highlight line on left curve */}
            <line x1={cx + cw * 0.22} y1={y + 4} x2={cx + cw * 0.22} y2={y + h - 10} stroke={INK} strokeWidth="0.5" strokeOpacity="0.35" />
            {/* Horizontal bead ribs */}
            <line x1={cx + 0.5} y1={y + h * 0.34} x2={cx + cw - 0.5} y2={y + h * 0.34} stroke={INK} strokeWidth="0.75" strokeOpacity="0.7" />
            <line x1={cx + 0.5} y1={y + h * 0.54} x2={cx + cw - 0.5} y2={y + h * 0.54} stroke={INK} strokeWidth="0.75" strokeOpacity="0.7" />
            {/* Top metal chime ellipse */}
            <ellipse cx={cx + cw / 2} cy={y + 2} rx={cw / 2} ry={2.1} fill={PAPER} stroke={INK} strokeWidth="1.05" />
          </g>
        );
      })}
      <rect x={x} y={y + h - 9} width={w} height={9} fill={PAPER} stroke={INK} strokeWidth="1.2" />
      <rect x={x + w - 12} y={y + h - 8} width={11} height={7} fill={`url(#${idPrefix}-hatch-mid)`} opacity="0.65" />
    </g>
  );
}

/** Heavy wire-strapped compressed paper bale with cinched edges & horizontal layered paper hatching */
export function PaperBale({
  x,
  y,
  w = 88,
  h = 48,
  straps = 3,
  idPrefix,
  tilt = 0,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  straps?: number;
  idPrefix: string;
  tilt?: number;
}) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const strapPositions = Array.from({ length: straps }, (_, i) => x + ((i + 1) * w) / (straps + 1));
  return (
    <g transform={tilt ? `rotate(${tilt} ${cx} ${cy})` : undefined}>
      <path
        d={`M${x + 2},${y}
            Q${x + w * 0.16},${y - 2} ${strapPositions[0]},${y + 2}
            Q${cx},${y - 2} ${strapPositions[strapPositions.length - 1]},${y + 2}
            Q${x + w * 0.86},${y - 2} ${x + w - 2},${y}
            C${x + w + 2},${y + h * 0.3} ${x + w + 2},${y + h * 0.7} ${x + w - 2},${y + h}
            L${x + 2},${y + h}
            C${x - 2},${y + h * 0.7} ${x - 2},${y + h * 0.3} ${x + 2},${y} Z`}
        fill={WHITE}
        stroke={INK}
        strokeWidth="1.4"
      />
      <rect x={x + 2} y={y + 3} width={w - 4} height={h - 6} fill={`url(#${idPrefix}-hatch-paper)`} />
      <rect x={x + w - 14} y={y + 2} width={12} height={h - 4} fill={`url(#${idPrefix}-hatch-mid)`} />
      {strapPositions.map((sx, idx) => (
        <g key={idx}>
          <line x1={sx} y1={y + 1.5} x2={sx} y2={y + h} stroke={INK} strokeWidth="1.5" />
          <rect x={sx - 2.3} y={y + h * 0.45} width={4.6} height={5} fill={INK} />
        </g>
      ))}
    </g>
  );
}

/** Giant industrial paper roll (upright or end-on spiral core) */
export function PaperRoll({
  x,
  y,
  r = 22,
  h = 74,
  orientation = "upright",
  idPrefix,
}: {
  x: number;
  y: number;
  r?: number;
  h?: number;
  orientation?: "upright" | "end";
  idPrefix: string;
}) {
  if (orientation === "end") {
    return (
      <g>
        <circle cx={x} cy={y} r={r} fill={WHITE} stroke={INK} strokeWidth="1.4" />
        <circle cx={x} cy={y} r={r * 0.78} fill="none" stroke={INK} strokeWidth="0.7" strokeOpacity="0.68" />
        <circle cx={x} cy={y} r={r * 0.56} fill="none" stroke={INK} strokeWidth="0.7" strokeOpacity="0.58" />
        <circle cx={x} cy={y} r={r * 0.36} fill={PAPER} stroke={INK} strokeWidth="0.95" />
        <circle cx={x} cy={y} r={r * 0.22} fill={`url(#${idPrefix}-hatch-cross)`} stroke={INK} strokeWidth="1.2" />
      </g>
    );
  }
  return (
    <g>
      <rect x={x - r} y={y} width={r * 2} height={h} fill={WHITE} stroke={INK} strokeWidth="1.35" />
      <rect x={x + r * 0.2} y={y + 2} width={r * 0.76} height={h - 4} fill={`url(#${idPrefix}-hatch-mid)`} />
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.26} fill={PAPER} stroke={INK} strokeWidth="1.25" />
      <ellipse cx={x} cy={y} rx={r * 0.35} ry={r * 0.09} fill={INK} fillOpacity="0.76" />
      <path d={`M${x - r},${y + h} A${r},${r * 0.26} 0 0 0 ${x + r},${y + h}`} fill="none" stroke={INK} strokeWidth="1.35" />
    </g>
  );
}

/** Tied stack of knocked-down flat corrugated cartons */
export function FlatCartonBundle({ x, y, w, h, idPrefix }: { x: number; y: number; w: number; h: number; idPrefix: string }) {
  const layers = Math.max(4, Math.round(h / 4.2));
  const step = h / layers;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={PAPER} stroke={INK} strokeWidth="1.25" />
      {Array.from({ length: layers - 1 }, (_, i) => (
        <line key={i} x1={x} y1={y + (i + 1) * step} x2={x + w} y2={y + (i + 1) * step} stroke={INK} strokeWidth="0.65" strokeOpacity="0.68" />
      ))}
      <rect x={x + w - 11} y={y + 1} width={10} height={h - 2} fill={`url(#${idPrefix}-hatch-mid)`} opacity="0.6" />
      <line x1={x + w * 0.26} y1={y} x2={x + w * 0.26} y2={y + h} stroke={INK} strokeWidth="1.25" />
      <line x1={x + w * 0.74} y1={y} x2={x + w * 0.74} y2={y + h} stroke={INK} strokeWidth="1.25" />
    </g>
  );
}

/** Faceless naval-drafted scale crew figure (~64px tall) — never cartoon, zero faces */
export function CrewFigure({
  x,
  footY,
  pose,
  scale = 1,
}: {
  x: number;
  footY: number;
  pose: "handtruck" | "tally" | "drum" | "palletjack";
  scale?: number;
}) {
  return (
    <g transform={`translate(${x}, ${footY}) scale(${scale})`} stroke={INK} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {pose === "handtruck" && (
        <>
          <ellipse cx={-2} cy={-58} rx={4.8} ry={5.2} fill={WHITE} />
          <path d="M-7,-59 C-6,-65 2,-65 3,-59 Z" fill={INK} />
          <path d="M-9,-52 L5,-51 L8,-28 L-10,-28 Z" fill={ICE} />
          <path d="M-7,-28 L-9,-3 L-3,-3 L-1,-24 L3,-3 L9,-3 L6,-28" fill={INK} />
          <path d="M4,-47 L15,-39" fill="none" strokeWidth="1.6" />
          <path d="M15,-43 L23,-8 L37,-8" fill="none" strokeWidth="1.6" />
          <circle cx={21} cy={-5} r={4.5} fill={WHITE} strokeWidth="1.4" />
          <rect x={21} y={-24} width={15} height={14} transform="rotate(-14 28 -17)" fill={WHITE} strokeWidth="1.15" />
          <rect x={19} y={-37} width={14} height={12} transform="rotate(-14 26 -31)" fill={PAPER} strokeWidth="1.15" />
        </>
      )}
      {pose === "tally" && (
        <>
          <ellipse cx={0} cy={-59} rx={4.6} ry={5.2} fill={WHITE} />
          <path d="M-5,-61 L7,-61 L5,-64 L-4,-64 Z" fill={INK} />
          <path d="M-7,-52 L6,-52 L7,-29 L-6,-29 Z" fill={WHITE} />
          <path d="M-6,-52 L5,-52 L5,-36 L-5,-36 Z" fill={ICE} strokeWidth="0.95" />
          <path d="M-5,-29 L-6,-3 L-1,-3 L1,-23 L4,-3 L9,-3 L6,-29" fill={INK} />
          <path d="M4,-48 L12,-41 L16,-44" fill="none" strokeWidth="1.5" />
          <rect x={13} y={-50} width={8} height={10} transform="rotate(14 17 -45)" fill={PAPER} strokeWidth="1.15" />
        </>
      )}
      {pose === "drum" && (
        <>
          <ellipse cx={-3} cy={-56} rx={4.6} ry={5} fill={WHITE} />
          <path d="M-9,-50 L3,-49 L1,-27 L-10,-28 Z" fill={WHITE} />
          <path d="M-9,-28 L-14,-3 L-9,-3 L-3,-22 L2,-3 L7,-3 L1,-27" fill={INK} />
          <path d="M2,-46 L14,-44 M1,-41 L14,-38" fill="none" strokeWidth="1.55" />
        </>
      )}
      {pose === "palletjack" && (
        <>
          <ellipse cx={2} cy={-58} rx={4.6} ry={5.2} fill={WHITE} />
          <path d="M-3,-60 L7,-60 L6,-63 L-2,-63 Z" fill={INK} />
          <path d="M-5,-52 L8,-52 L9,-29 L-5,-29 Z" fill={WHITE} />
          <path d="M-4,-29 L-7,-3 L-2,-3 L2,-23 L5,-3 L10,-3 L8,-29" fill={INK} />
          <path d="M-4,-46 L-14,-36" fill="none" strokeWidth="1.5" />
          <path d="M-15,-38 L-24,-10 L-24,-5 M-24,-6 L-44,-6" fill="none" strokeWidth="1.7" />
          <circle cx={-24} cy={-4} r={3.5} fill={WHITE} strokeWidth="1.2" />
          <circle cx={-41} cy={-3.2} r={2.4} fill={WHITE} strokeWidth="1.1" />
        </>
      )}
    </g>
  );
}

/** Structural riveted steel hull frame ribs & overhead deck beams inside a hold */
export function HoldInteriorFrame({
  x,
  w,
  topY,
  bottomY,
  idPrefix,
  insulated = false,
  children,
}: {
  x: number;
  w: number;
  topY: number;
  bottomY: number;
  idPrefix: string;
  insulated?: boolean;
  children?: ReactNode;
}) {
  const ribSpacing = 44;
  const ribCount = Math.floor(w / ribSpacing);
  return (
    <g>
      {/* Crisp white/ice interior paper wall */}
      <rect x={x} y={topY} width={w} height={bottomY - topY} fill={insulated ? "#F7FAFC" : WHITE} />
      {/* Top deckhead shadow hatching band & side corner recess shadows */}
      <rect x={x} y={topY} width={w} height={24} fill={`url(#${idPrefix}-hatch-light)`} />
      <rect x={x} y={topY} width={22} height={bottomY - topY} fill={`url(#${idPrefix}-hatch-light)`} />
      <rect x={x + w - 22} y={topY} width={22} height={bottomY - topY} fill={`url(#${idPrefix}-hatch-light)`} />
      {/* Vertical riveted steel hull frames (ribs) & knee brackets */}
      {Array.from({ length: ribCount }, (_, i) => {
        const rx = x + 22 + i * ribSpacing;
        return (
          <g key={i} stroke={INK} strokeOpacity="0.28">
            <line x1={rx} y1={topY} x2={rx} y2={bottomY} strokeWidth="1.15" />
            <line x1={rx + 3.5} y1={topY} x2={rx + 3.5} y2={bottomY} strokeWidth="0.6" strokeOpacity="0.18" />
            <polygon points={`${rx},${topY} ${rx + 10},${topY} ${rx},${topY + 13}`} fill={INK} fillOpacity="0.2" stroke="none" />
          </g>
        );
      })}
      {/* Horizontal hull stringers */}
      {[0.3, 0.62].map((frac, i) => (
        <g key={i} stroke={INK} strokeOpacity="0.22">
          <line x1={x} y1={topY + (bottomY - topY) * frac} x2={x + w} y2={topY + (bottomY - topY) * frac} strokeWidth="0.85" />
          <line x1={x} y1={topY + (bottomY - topY) * frac + 3} x2={x + w} y2={topY + (bottomY - topY) * frac + 3} strokeWidth="0.5" />
        </g>
      ))}
      {/* Thick insulated lining strips on Frozen & Chilled bulkheads */}
      {insulated && (
        <>
          <rect x={x} y={topY} width={9.5} height={bottomY - topY} fill={`url(#${idPrefix}-hatch-insul)`} stroke={INK} strokeWidth="0.95" />
          <rect x={x + w - 9.5} y={topY} width={9.5} height={bottomY - topY} fill={`url(#${idPrefix}-hatch-insul)`} stroke={INK} strokeWidth="0.95" />
          <rect x={x} y={topY} width={w} height={8} fill={`url(#${idPrefix}-hatch-insul)`} stroke={INK} strokeWidth="0.95" />
        </>
      )}
      {children}
    </g>
  );
}

/** Riveted double-walled watertight bulkhead dividing two holds */
export function WatertightBulkhead({ x, topY, bottomY, width = 24, idPrefix }: { x: number; topY: number; bottomY: number; width?: number; idPrefix: string }) {
  const rivets = Math.floor((bottomY - topY) / 13);
  return (
    <g>
      <rect x={x} y={topY} width={width} height={bottomY - topY} fill={PAPER} stroke={INK} strokeWidth="2.2" />
      <rect x={x + 4} y={topY + 2} width={width - 8} height={bottomY - topY - 4} fill={`url(#${idPrefix}-hatch-light)`} />
      <line x1={x + width / 2} y1={topY} x2={x + width / 2} y2={bottomY} stroke={INK} strokeWidth="1.2" />
      {Array.from({ length: rivets }, (_, i) => {
        const ry = topY + 10 + i * 13;
        return (
          <g key={i}>
            <circle cx={x + 4.5} cy={ry} r={1.15} fill={INK} />
            <circle cx={x + width - 4.5} cy={ry} r={1.15} fill={INK} />
          </g>
        );
      })}
      <polygon points={`${x},${topY} ${x - 10},${topY} ${x},${topY + 13}`} fill={INK} />
      <polygon points={`${x + width},${topY} ${x + width + 10},${topY} ${x + width},${topY + 13}`} fill={INK} />
      <polygon points={`${x},${bottomY} ${x - 10},${bottomY} ${x},${bottomY - 13}`} fill={INK} />
      <polygon points={`${x + width},${bottomY} ${x + width + 10},${bottomY} ${x + width},${bottomY - 13}`} fill={INK} />
    </g>
  );
}

/** Overhead cooling coils (Frozen) or chiller air ducting (Chilled) */
export function OverheadCooling({ x, y, w, kind }: { x: number; y: number; w: number; kind: "coils" | "duct" }) {
  if (kind === "coils") {
    const fins = Math.floor(w / 9);
    return (
      <g>
        <line x1={x + 14} y1={y + 4.5} x2={x + w - 14} y2={y + 4.5} stroke={INK} strokeWidth="1.6" />
        <line x1={x + 14} y1={y + 9.5} x2={x + w - 14} y2={y + 9.5} stroke={INK} strokeWidth="1.6" />
        {Array.from({ length: fins }, (_, i) => (
          <line key={i} x1={x + 16 + i * 9} y1={y + 2} x2={x + 16 + i * 9} y2={y + 12} stroke={NAVY} strokeWidth="0.75" />
        ))}
      </g>
    );
  }
  const vents = Math.floor(w / 68);
  return (
    <g>
      <rect x={x + 14} y={y + 2} width={w - 28} height={11} fill={ICE} stroke={INK} strokeWidth="1.15" />
      {Array.from({ length: vents }, (_, i) => {
        const vx = x + 28 + i * 68;
        return (
          <g key={i}>
            <rect x={vx} y={y + 4.5} width={22} height={6} fill={WHITE} stroke={INK} strokeWidth="0.8" />
            <line x1={vx + 5} y1={y + 4.5} x2={vx + 5} y2={y + 10.5} stroke={INK} strokeWidth="0.65" />
            <line x1={vx + 11} y1={y + 4.5} x2={vx + 11} y2={y + 10.5} stroke={INK} strokeWidth="0.65" />
            <line x1={vx + 17} y1={y + 4.5} x2={vx + 17} y2={y + 10.5} stroke={INK} strokeWidth="0.65" />
          </g>
        );
      })}
    </g>
  );
}
