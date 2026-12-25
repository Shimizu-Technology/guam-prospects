import { memo } from "react";
import { r1, seeded } from "./random";

/**
 * The awning, drawn 100 units to the stripe. CSS sets the width of one stripe (--cb-w), so the
 * lettering on the valance always lines up with the cloth. Stripes run together toward the wall,
 * the way they do when you stand on the sidewalk and look up.
 */
export const STRIPES = 24;
const SPAN = STRIPES * 100;
const RISE = 420;
const DROP = 74;
const SCALLOP = 30;
const PINCH = 0.66;

const up = (x: number) => r1(SPAN / 2 + (x - SPAN / 2) * PINCH);
/** x of a seam part of the way up the canopy: 0 at the bar, 1 at the wall. */
const along = (x: number, t: number) => r1(x + (up(x) - x) * t);
const rand = seeded(72);

const stripes = Array.from({ length: STRIPES }, (_, i) => ({ i, x: i * 100, green: i % 2 === 0 }));

/** Folds run up from where the cloth is laced to the frame: tight at the bar, gone by halfway. */
const folds = stripes.flatMap(({ x, i }) => {
  const laced = i % 2 === 0 ? x : x + 100;
  return Array.from({ length: 4 }, (_, k) => {
    const side = k < 2 ? 1 : -1;
    const at = laced + side * (3 + rand() * 16);
    const reach = 0.24 + rand() * 0.5;
    const lean = side * (14 + rand() * 44) * reach;
    const w = 2 + rand() * 4;
    const mid = (t: number) => r1(along(at, reach * t) + lean * t * t);
    const y = (t: number) => r1(RISE * (1 - reach * t));
    return {
      d: `M${r1(at - w)},${RISE} Q${r1(mid(0.5) - w * 1.5)},${y(0.5)} ${mid(1)},${y(1)} Q${r1(mid(0.5) + w * 1.7)},${y(0.5)} ${r1(at + w)},${RISE}Z`,
      light: k % 2 === 1,
      o: r1((0.24 + rand() * 0.26) * 100) / 100,
    };
  });
});

/** Each scallop hangs a little differently. */
const hang = stripes.map(() => ({ drop: r1((rand() - 0.5) * 7), lean: r1((rand() - 0.5) * 5), fold: Math.floor(rand() * 3) }));

function scallop(x: number, i: number): string {
  const { drop, lean } = hang[i]!;
  const y = DROP + drop * 0.3;
  return `M${x},0 L${x + 100},0 L${x + 99.4},${y} C${x + 94 + lean},${y + SCALLOP * 1.12 + drop} ${x + 6 + lean},${y + SCALLOP * 1.12 + drop} ${x + 0.6},${y} Z`;
}
function hem(x: number, i: number, inset: number): string {
  const { drop, lean } = hang[i]!;
  const y = DROP + drop * 0.3 - inset;
  return `M${x + 0.8},${y} C${x + 6 + lean},${y + SCALLOP * 1.12 + drop} ${x + 94 + lean},${y + SCALLOP * 1.12 + drop} ${x + 99.2},${y}`;
}

/** The sloping cloth. Kept apart from the valance so it never repaints while the valance moves. */
export const Canopy = memo(function Canopy() {
  return (
    <svg className="cb-awning-art cb-canopy-art" viewBox={`0 0 ${SPAN} ${RISE}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="cb-aw-green" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#12503c" />
          <stop offset="0.3" stopColor="#23795d" />
          <stop offset="0.68" stopColor="#3f9c7e" />
          <stop offset="0.9" stopColor="#2f8769" />
          <stop offset="1" stopColor="#23735a" />
        </linearGradient>
        <linearGradient id="cb-aw-cream" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9bf98" />
          <stop offset="0.3" stopColor="#eadfb9" />
          <stop offset="0.68" stopColor="#fdf7e0" />
          <stop offset="0.9" stopColor="#f3e8c6" />
          <stop offset="1" stopColor="#e2d4a8" />
        </linearGradient>
        <pattern id="cb-weave" width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M0,1H5M0,3.5H5" stroke="#04150e" strokeOpacity="0.07" strokeWidth="0.8" />
          <path d="M1,0V5M3.5,0V5" stroke="#fff" strokeOpacity="0.07" strokeWidth="0.8" />
        </pattern>
        <filter id="cb-soft" x="-2%" y="-10%" width="104%" height="120%">
          <feGaussianBlur stdDeviation="1.7" />
        </filter>
        <filter id="cb-sag" x="-2%" y="-10%" width="104%" height="120%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
        {(["green", "cream"] as const).map((tone) => (
          <clipPath key={tone} id={`cb-only-${tone}`}>
            {stripes.filter(({ green }) => green === (tone === "green")).map(({ i, x }) => (
              <path key={i} d={`M${x},${RISE} L${up(x)},0 L${up(x + 100)},0 L${x + 100},${RISE}Z`} />
            ))}
          </clipPath>
        ))}
        <clipPath id="cb-canopy">
          <path d={`M0,${RISE} L${up(0)},0 L${up(SPAN)},0 L${SPAN},${RISE}Z`} />
        </clipPath>
      </defs>

      {/* Canopy */}
      <g>
        {stripes.map(({ i, x, green }) => (
          <path key={i} d={`M${x},${RISE} L${up(x)},0 L${up(x + 100) + 0.4},0 L${x + 100.4},${RISE}Z`} fill={`url(#cb-aw-${green ? "green" : "cream"})`} />
        ))}
        <g clipPath="url(#cb-canopy)">
          {/* Between the arms of the frame the cloth sags a little and loses the sun. Shadows stay
              green on green and warm on cream, so neither colour goes muddy. */}
          {(["green", "cream"] as const).map((tone) => (
            <g key={tone} clipPath={`url(#cb-only-${tone})`}>
              <g filter="url(#cb-sag)">
                {stripes.filter(({ i }) => i % 2 === 1).map(({ i, x }) => (
                  <path key={i} d={`M${x - 30},${RISE} L${along(x - 12, 1)},0 L${along(x + 12, 1)},0 L${x + 30},${RISE}Z`} fill={tone === "green" ? "#0d4f3a" : "#a3905a"} opacity={tone === "green" ? 0.42 : 0.4} />
                ))}
              </g>
              <g filter="url(#cb-soft)">
                {folds.map((f, i) => (
                  <path key={i} d={f.d} fill={f.light ? (tone === "green" ? "#7cc4a7" : "#fffdf0") : tone === "green" ? "#0c4733" : "#9b854c"} opacity={f.light ? f.o * 0.75 : f.o * 1.15} />
                ))}
              </g>
            </g>
          ))}
          {stripes.map(({ i, x }) => (
            <g key={i}>
              <path d={`M${x},${RISE} L${up(x)},0`} stroke="#0a3324" strokeOpacity="0.4" strokeWidth="1.4" />
              <path d={`M${x + 4},${RISE} L${up(x + 4)},0`} stroke="#fff" strokeOpacity="0.25" strokeWidth="0.9" strokeDasharray="5 3" />
            </g>
          ))}
          <rect width={SPAN} height={RISE} fill="url(#cb-weave)" />
        </g>
      </g>

    </svg>
  );
});

/** The hanging edge. Its middle four scallops carry the menu. */
export const Valance = memo(function Valance() {
  return (
    <svg className="cb-awning-art cb-valance-art" viewBox={`0 -14 ${SPAN} ${14 + DROP + SCALLOP + 10}`} aria-hidden="true" focusable="false">
      <defs>
        {/* Valance: shaded by the bar at the top, sun coming through the single layer, dark again at the doubled hem. */}
        <linearGradient id="cb-va-green" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f4a37" />
          <stop offset="0.2" stopColor="#1a6249" />
          <stop offset="0.72" stopColor="#1f7456" />
          <stop offset="1" stopColor="#3aa57f" />
        </linearGradient>
        <linearGradient id="cb-va-cream" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bfa76e" />
          <stop offset="0.2" stopColor="#e6cf95" />
          <stop offset="0.72" stopColor="#f6e3b0" />
          <stop offset="1" stopColor="#fff2c8" />
        </linearGradient>
        <linearGradient id="cb-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff8dc" stopOpacity="0" />
          <stop offset="0.42" stopColor="#fff8dc" stopOpacity="0.3" />
          <stop offset="0.66" stopColor="#4d4a20" stopOpacity="0.08" />
          <stop offset="0.8" stopColor="#1d2a12" stopOpacity="0.5" />
          <stop offset="1" stopColor="#1d2a12" stopOpacity="0" />
        </linearGradient>
        {[
          [0.16, 0.5, 0.8],
          [0.28, 0.62, 0.9],
          [0.1, 0.38, 0.74],
        ].map(([a, b, c], i) => (
          <linearGradient key={i} id={`cb-fold-${i}`} x1="0" y1="0" x2="1" y2="0.06">
            <stop offset="0" stopColor="#3d3a14" stopOpacity="0.16" />
            <stop offset={a} stopColor="#fffbe4" stopOpacity="0.1" />
            <stop offset={b} stopColor="#3d3a14" stopOpacity="0.12" />
            <stop offset={c} stopColor="#fffbe4" stopOpacity="0.12" />
            <stop offset="1" stopColor="#3d3a14" stopOpacity="0.12" />
          </linearGradient>
        ))}
      </defs>
      <g>
        {stripes.map(({ i, x, green }) => (
          <g key={i} className="cb-scallop" style={{ transformOrigin: `${x + 50}px 0px`, animationDelay: `${(i % 12) * 34}ms` }}>
            <path d={scallop(x, i)} fill={`url(#cb-va-${green ? "green" : "cream"})`} />
            <path d={scallop(x, i)} fill={`url(#cb-fold-${hang[i]!.fold})`} />
            <clipPath id={`cb-sc-${i}`}>
              <path d={scallop(x, i)} />
            </clipPath>
            <g clipPath={`url(#cb-sc-${i})`}>
            <path d={hem(x, i, 4)} fill="none" stroke={green ? "#0e4634" : "#c9a964"} strokeOpacity={green ? 0.62 : 0.55} strokeWidth="9" />
            <path d={hem(x, i, 9)} fill="none" stroke={green ? "#d8efdf" : "#8d6f33"} strokeOpacity="0.5" strokeWidth="0.9" strokeDasharray="4 3" />
            <path d={hem(x, i, 0)} fill="none" stroke={green ? "#0c3d2d" : "#fffbe8"} strokeWidth="5" />
            </g>
          </g>
        ))}
        <rect width={SPAN} height={DROP + 6} fill="url(#cb-weave)" />
        <rect y="-13" width={SPAN} height="17" fill="url(#cb-bar)" />
      </g>
    </svg>
  );
});

/** What the sun throws on the wall: a green glow under each green stripe, warm shade under each cream one. */
export const Shade = memo(function Shade() {
  const h = 250;
  return (
    <svg className="cb-shade-art" viewBox={`0 0 ${SPAN} ${h + 46}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="cb-sh-green" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0e4a35" stopOpacity="0.62" />
          <stop offset="0.5" stopColor="#2a8a68" stopOpacity="0.36" />
          <stop offset="1" stopColor="#3aa57f" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id="cb-sh-cream" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#57502c" stopOpacity="0.52" />
          <stop offset="0.5" stopColor="#8a7c42" stopOpacity="0.24" />
          <stop offset="1" stopColor="#a08f4c" stopOpacity="0.19" />
        </linearGradient>
      </defs>
      {stripes.map(({ i, x, green }) => (
        <path key={i} d={`M${x},0 H${x + 100} V${h} C${x + 94},${h + 40} ${x + 6},${h + 40} ${x},${h}Z`} fill={`url(#cb-sh-${green ? "green" : "cream"})`} />
      ))}
    </svg>
  );
});

/** Stands in for the shop photo when it isn't in the build: the same cloth, on the shop's cream wall. */
export function ShopArt() {
  const n = 8;
  const at = (i: number) => 28 + i * 43;
  const top = (i: number) => 62 + i * 34.5;
  return (
    <svg className="cb-shop-art" viewBox="0 0 400 400" aria-hidden="true" focusable="false">
      <rect width="400" height="400" fill="#efe9d2" />
      <rect width="400" height="44" fill="#dcd5bb" />
      <rect y="44" width="400" height="5" fill="#b9b08e" />
      <rect y="352" width="400" height="48" fill="#cfc8ae" />
      <rect y="352" width="400" height="4" fill="#a79f80" />
      <rect x="48" y="186" width="190" height="136" fill="#0b3224" />
      <rect x="264" y="186" width="84" height="166" fill="#0b3224" />
      <path d="M48,186H238V206H48Z M264,186H348V206H264Z" fill="#04150e" opacity="0.5" />
      <path d="M60,300C64,268 108,268 112,300Z M118,300C122,268 166,268 170,300Z M176,300C180,268 224,268 228,300Z" fill="#b86d2b" />
      <path d="M72,284l10,-8M84,282l10,-8M130,284l10,-8M142,282l10,-8M188,284l10,-8M200,282l10,-8" stroke="#f3d9a0" strokeWidth="3" strokeLinecap="round" />
      <rect x="48" y="300" width="190" height="6" fill="#efe4b0" />
      <path d="M48,186H238V322H48Z M264,186H348V352H264Z" fill="none" stroke="#fbf6e2" strokeWidth="7" />
      <rect x="277" y="262" width="5" height="34" fill="#efe4b0" />
      {Array.from({ length: n }, (_, i) => {
        const tone = i % 2 === 0 ? "green" : "cream";
        const [a, b] = [at(i), at(i + 1)];
        return (
          <g key={i}>
            <path d={`M${top(i)},84H${top(i + 1) + 0.3}L${b + 0.3},166H${a}Z`} fill={`url(#cb-aw-${tone})`} />
            <path d={`M${a},166H${b + 0.3}V190C${b - 3},206 ${a + 3},206 ${a},190Z`} fill={`url(#cb-va-${tone})`} />
          </g>
        );
      })}
      <rect x="28" y="164" width="344" height="3" fill="#1d2a12" opacity="0.35" />
    </svg>
  );
}
