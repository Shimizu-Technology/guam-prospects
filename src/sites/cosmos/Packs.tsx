import { Fragment, type ReactNode } from "react";
import { fitText } from "./fit";
import { sizeOf } from "./sizes";

/*
 * Every pack is drawn here from plain shapes. A pack carries its brand's name in the site's own
 * typeface and nothing else of the brand's: no logo, lettering, mascot or label design.
 * Light always comes from the upper left. Units: a tall pack is about 200 high.
 */

const NAVY = "#1b2766";
const WHITE = "#ffffff";
const CREAM = "#fff3d6";

/** Every pack once, as a symbol, with the light and shade they share. Everything else on the page points here. */
export function PackDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="cz-round" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".34" />
          <stop offset=".1" stopColor="#000" stopOpacity=".1" />
          <stop offset=".2" stopColor="#fff" stopOpacity=".4" />
          <stop offset=".3" stopColor="#fff" stopOpacity=".14" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
          <stop offset=".78" stopColor="#000" stopOpacity=".14" />
          <stop offset=".95" stopColor="#000" stopOpacity=".42" />
          <stop offset="1" stopColor="#000" stopOpacity=".3" />
        </linearGradient>
        <linearGradient id="cz-matte" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".2" />
          <stop offset=".18" stopColor="#fff" stopOpacity=".26" />
          <stop offset=".46" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".34" />
        </linearGradient>
        <linearGradient id="cz-face" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".26" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".16" />
        </linearGradient>
        <linearGradient id="cz-down" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".42" />
          <stop offset=".3" stopColor="#fff" stopOpacity=".1" />
          <stop offset=".55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".38" />
        </linearGradient>
        <linearGradient id="cz-side" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".42" />
          <stop offset="1" stopColor="#000" stopOpacity=".24" />
        </linearGradient>
        <linearGradient id="cz-metal" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#7f8794" />
          <stop offset=".2" stopColor="#ffffff" />
          <stop offset=".42" stopColor="#aab1bd" />
          <stop offset=".62" stopColor="#e9ecf1" />
          <stop offset="1" stopColor="#6b7280" />
        </linearGradient>
        <radialGradient id="cz-ball" cx=".34" cy=".28" r=".8">
          <stop offset="0" stopColor="#fff" stopOpacity=".75" />
          <stop offset=".22" stopColor="#fff" stopOpacity=".2" />
          <stop offset=".5" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".45" />
        </radialGradient>
        <linearGradient id="cz-glint" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".75" />
          <stop offset=".7" stopColor="#fff" stopOpacity=".28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <symbol id="cz-tub" viewBox="0 0 184 94">
          <CrackerTub />
        </symbol>
        {Object.entries(PACKS).map(([id, drawing]) => (
          <symbol key={id} id={`cz-p-${id}`} viewBox={`0 0 ${sizeOf(id).w} ${sizeOf(id).h}`} style={{ overflow: "visible" }}>
            {drawing}
          </symbol>
        ))}
      </defs>
    </svg>
  );
}

const CAP = 0.71;

function Word({ t, x, y, w, cap, fill, widest }: { t: string; x: number; y: number; w: number; cap: number; fill: string; widest?: number }) {
  const { size, stretch, length } = fitText(t, w, cap / CAP, widest);
  return (
    <text
      x={x}
      y={y + (size * CAP) / 2}
      textAnchor="middle"
      textLength={length}
      lengthAdjust="spacingAndGlyphs"
      fill={fill}
      style={{ fontFamily: "var(--d-font-display)", fontWeight: 800, fontSize: size, fontStretch: `${stretch}%` }}
    >
      {/* In this face a capital S is hardly taller than a small one, and beside an l and a k it reads as "silk". */}
      {t === "Silk" ? (
        <>
          <tspan fontSize="1.2em">S</tspan>ilk
        </>
      ) : (
        t
      )}
    </text>
  );
}

/** Set lines so they fill a label box, each stretched to the full measure. */
function Label({ lines, x, y, w, h, fill, turn = 0, gap = 5, widest }: { lines: string[]; x: number; y: number; w: number; h: number; fill: string; turn?: number; gap?: number; widest?: number }) {
  const each = (h - gap * (lines.length - 1)) / lines.length;
  return (
    <g transform={turn ? `rotate(${turn} ${x} ${y})` : undefined}>
      {lines.map((t, i) => (
        <Word key={t + i} t={t} x={x} y={y - h / 2 + each / 2 + i * (each + gap)} w={w} cap={each} fill={fill} widest={widest} />
      ))}
    </g>
  );
}

function teeth(x0: number, x1: number, y: number, amp: number, n: number): string {
  const step = (x1 - x0) / n;
  let d = "";
  for (let i = 0; i < n; i += 1) d += `L${(x0 + step * (i + 0.5)).toFixed(1)} ${y + amp}L${(x0 + step * (i + 1)).toFixed(1)} ${y}`;
  return d;
}

/** Round dots as one path: each is a line of no length with round ends. */
const dots = (points: (readonly [number, number])[]) => points.map(([x, y]) => `M${x} ${y}h.01`).join("");

/* ---------- small things printed or poured ---------- */

export function Ball({ x, y, r, c }: { x: number; y: number; r: number; c: string }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={c} />
      <circle cx={x} cy={y} r={r} fill="url(#cz-ball)" />
    </>
  );
}
function Lentil({ x, y, r, c, a = 0 }: { x: number; y: number; r: number; c: string; a?: number }) {
  return (
    <g transform={`rotate(${a} ${x} ${y})`}>
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.7} fill={c} />
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.7} fill="url(#cz-ball)" />
    </g>
  );
}
function Ring({ x, y, r, c = "#d99a3d" }: { x: number; y: number; r: number; c?: string }) {
  return (
    <g fill="none">
      <circle cx={x} cy={y + r * 0.12} r={r} stroke="#000" strokeOpacity=".22" strokeWidth={r * 0.78} />
      <circle cx={x} cy={y} r={r} stroke={c} strokeWidth={r * 0.72} />
      <path d={`M${x - r * 0.96} ${y + r * 0.2}A${r} ${r} 0 0 1 ${x + r * 0.3} ${y - r * 0.95}`} stroke="#fff" strokeOpacity=".45" strokeWidth={r * 0.16} strokeLinecap="round" />
    </g>
  );
}
function Square({ x, y, s, c, a, marks }: { x: number; y: number; s: number; c: string; a: number; marks: "dots" | "lines" }) {
  const d = s / 2;
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <rect x={-d + 1.5} y={-d + 3} width={s} height={s} rx={s * 0.12} fill="#000" fillOpacity=".25" />
      <rect x={-d} y={-d} width={s} height={s} rx={s * 0.12} fill={c} />
      <rect x={-d} y={-d} width={s} height={s} rx={s * 0.12} fill="url(#cz-face)" />
      {marks === "dots"
        ? <path d={dots([-0.24, 0.24].flatMap((u) => [-0.24, 0.24].map((v) => [u * s, v * s] as const)))} stroke="#7c4310" strokeWidth={s * 0.11} strokeLinecap="round" />
        : <path d={[-0.26, 0, 0.26].map((u) => `M${-d * 0.7} ${u * s - 2}q${d * 0.7} 5 ${d * 1.4} 0`).join("")} stroke="#8c4318" strokeWidth={s * 0.08} fill="none" strokeLinecap="round" />}
    </g>
  );
}

/* ---------- cartons ---------- */

/** A carton seen from slightly right of front. The face is w-18 wide, starting at y=9. */
function Carton({ w, h, c, side, children, y = 0 }: { w: number; h: number; c: string; side?: string; children?: ReactNode; y?: number }) {
  const f = w - 17;
  return (
    <g transform={y ? `translate(0 ${y})` : undefined}>
      <path d={`M0 9L17 1H${w}L${f} 9Z`} fill={c} />
      <path d={`M0 9L17 1H${w}L${f} 9Z`} fill="#fff" fillOpacity=".36" />
      <path d={`M${f} 9L${w} 1V${h - 8}L${f} ${h}Z`} fill={side ?? c} />
      <path d={`M${f} 9L${w} 1V${h - 8}L${f} ${h}Z`} fill="url(#cz-side)" />
      <rect y="9" width={f} height={h - 9} fill={c} />
      <svg x="0" y="9" width={f} height={h - 9} overflow="hidden">
        {children}
      </svg>
      <rect y="9" width={f} height={h - 9} fill="url(#cz-face)" />
      <path d={`M0 9.6H${f}`} stroke="#fff" strokeOpacity=".6" strokeWidth="1.2" />
      <path d={`M${f} 9V${h}`} stroke="#fff" strokeOpacity=".28" strokeWidth="1" />
    </g>
  );
}

function CerealBox({ c, side, lines, ink, children, panel }: { c: string; side?: string; lines: string[]; ink: string; children: ReactNode; panel?: string }) {
  return (
    <Carton w={132} h={198} c={c} side={side}>
      {panel && <path d="M0 112Q58 92 115 112V190H0Z" fill={panel} />}
      {children}
      <Label lines={lines} x={57.5} y={lines.length > 2 ? 58 : 52} w={99} h={lines.length > 2 ? 90 : lines.length > 1 ? 72 : 48} fill={ink} />
    </Carton>
  );
}

function PancakeBox() {
  return (
    <Carton w={132} h={194} c="#d92f3a">
      <rect y="88" width="115" height="100" fill={CREAM} />
      <Label lines={["Betty", "Crocker"]} x={57.5} y={46} w={99} h={64} fill={WHITE} />
      <ellipse cx="57" cy="170" rx="50" ry="11" fill="#c9d3ea" />
      <ellipse cx="57" cy="167" rx="50" ry="10" fill="#fff" />
      {[158, 148, 138, 128].map((y, i) => (
        <g key={y}>
          <ellipse cx={57 + (i % 2 ? 2 : -1)} cy={y + 3} rx="39" ry="10" fill="#b9702a" />
          <ellipse cx={57 + (i % 2 ? 2 : -1)} cy={y} rx="39" ry="10" fill="#e9b05c" />
        </g>
      ))}
      <ellipse cx="59" cy="126" rx="33" ry="7.5" fill="#c67a2c" />
      <path d="M36 125c3-6 40-7 45 0 3 5-4 7-3 14 0 5-7 5-7 0 0-7-5-8-9-8-6 0-8 3-8 12 0 5-7 5-7 0 0-10-14-11-11-18Z" fill="#8a3f12" />
      <path d="M48 116l17-5 12 6-17 6Z" fill="#ffe06b" />
      <path d="M48 116l12 7v7l-12-7Z" fill="#e8bb34" />
      <path d="M60 123l17-6v7l-17 6Z" fill="#f4cd49" />
    </Carton>
  );
}

function TeaBoxes() {
  const box = (y: number, x: number, c: string) => (
    <g transform={`translate(${x} ${y})`}>
      <Carton w={186} h={88} c={c} side="#c8331f">
        <path d="M0 68H170" stroke="#c8331f" strokeWidth="9" />
        <Label lines={["Lipton"]} x={70} y={33} w={122} h={38} fill="#a3221a" />
      </Carton>
    </g>
  );
  return (
    <>
      {box(92, 0, "#ffd21c")}
      {box(12, 6, "#ffd21c")}
      <path d="M152 20C143 36 162 46 154 62" stroke="#fff" strokeWidth="2" fill="none" />
      <g transform="translate(110 -10) rotate(7 43 88)">
        <rect x="28" y="73" width="31" height="33" rx="2" fill="#000" fillOpacity=".25" />
        <rect x="27" y="70" width="31" height="33" rx="2" fill="#fff" />
        <path d="M34 91c0-13 8-15 17-15 0 11-5 17-17 15Zm0 6c3-9 7-13 12-16" fill="#2f9e4f" stroke="#1d6b34" strokeWidth="1.4" />
      </g>
    </>
  );
}

function SoapBoxes() {
  return (
    <>
      <g>
        <path d="M22 28C22 10 34 4 74 4s56 5 56 24-10 24-56 24S22 47 22 28Z" fill="#dfe6f2" />
        <path d="M24 24C26 8 40 5 75 5s50 5 53 18c1 15-14 20-53 20S23 38 24 24Z" fill="#fff" />
        <path d="M44 23c4-8 14-9 32-9s28 2 31 8c0 8-10 10-31 10s-33-1-32-9Z" fill="#eef2f9" />
        <path d="M44 23c4-8 14-9 32-9s28 2 31 8" fill="none" stroke="#c3cee2" strokeWidth="2" />
        <path d="M34 17c5-6 14-8 26-8" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
      </g>
      {[44, 94, 144].map((y, i) => (
        <g key={y} transform={`translate(${i === 1 ? 5 : 0} 0)`}>
          <Carton w={156} h={56} y={y - 4} c={i === 1 ? "#cfe3f7" : "#ffffff"} side="#8fb4dd">
            <path d="M139 0V60H112C122 40 118 18 104 0Z" fill={i === 1 ? "#ffffff" : "#9cc3ea"} />
            <Label lines={["Dove"]} x={57} y={24} w={86} h={27} fill="#1f3f8c" />
          </Carton>
        </g>
      ))}
    </>
  );
}

/* ---------- jars and tubs ---------- */

function Lid({ x, y, w, h, c }: { x: number; y: number; w: number; h: number; c: string }) {
  const n = Math.round(w / 6);
  return (
    <>
      <path d={`M${x} ${y + 6}Q${x} ${y} ${x + 7} ${y}H${x + w - 7}Q${x + w} ${y} ${x + w} ${y + 6}V${y + h}H${x}Z`} fill={c} />
      <path d={Array.from({ length: n - 1 }, (_, i) => `M${x + ((i + 1) * w) / n} ${y + 8}V${y + h - 2}`).join("")} stroke="#000" strokeOpacity=".2" strokeWidth="1.3" />
      <path d={`M${x} ${y + 6}Q${x} ${y} ${x + 7} ${y}H${x + w - 7}Q${x + w} ${y} ${x + w} ${y + 6}V${y + h}H${x}Z`} fill="url(#cz-round)" />
      <path d={`M${x + 6} ${y + 2}H${x + w - 6}`} stroke="#fff" strokeOpacity=".6" strokeWidth="2" strokeLinecap="round" />
    </>
  );
}

function MayoJar() {
  const body = "M10 48C10 38 20 34 24 32H100C104 34 114 38 114 48V160Q114 172 102 172H22Q10 172 10 160Z";
  return (
    <>
      <Lid x={18} y={0} w={88} h={31} c="#2447b8" />
      <path d={body} fill="#fbf1d2" />
      <path d="M10 68H114V146H10Z" fill="#ffd21c" />
      <path d="M10 68H114V73H10ZM10 141H114V146H10Z" fill="#2447b8" />
      <Label lines={["Best", "Foods"]} x={62} y={107} w={82} h={51} fill="#1d3a9c" />
      <path d={body} fill="url(#cz-round)" />
      <path d="M26 44Q22 48 22 58V60" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" strokeOpacity=".9" />
    </>
  );
}

function SpreadJar() {
  const body = "M8 52C8 42 16 38 20 35H98C102 38 110 42 110 52C110 74 101 82 101 104C101 126 110 134 110 154Q110 172 96 172H22Q8 172 8 154C8 134 17 126 17 104C17 82 8 74 8 52Z";
  return (
    <>
      <Lid x={14} y={0} w={90} h={35} c="#fbfaf5" />
      <path d={body} fill="#4a2010" />
      <path d="M12.600 72C16 84 17 94 17 104S16 128 12 140H106C102 128 101 114 101 104S102 84 105.400 72Z" fill="#fffaf0" />
      <Label lines={["Nutella"]} x={59} y={105} w={74} h={34} fill="#a11d1d" />
      <path d={body} fill="url(#cz-round)" />
      <path d="M22 46Q18 50 19 60" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" strokeOpacity=".7" />
    </>
  );
}

function JellyJars() {
  const one = (y: number, x: number) => {
    const body = "M4 34Q4 26 12 26H106Q114 26 114 34V76Q114 90 100 90H18Q4 90 4 76Z";
    return (
      <g transform={`translate(${x} ${y})`}>
        <path d={body} fill="#f7ecc0" />
        <path d="M4 40H114V78H4Z" fill="#1f56c0" />
        <Label lines={["Vaseline"]} x={59} y={59} w={94} h={22} fill={WHITE} />
        <path d={body} fill="url(#cz-round)" />
        <Lid x={2} y={0} w={114} h={26} c="#3f86e0" />
      </g>
    );
  };
  return (
    <>
      {one(92, 0)}
      {one(2, 5)}
    </>
  );
}

function CrackerTub() {
  return (
    <>
      <path d="M6 20H176L168 86Q167 92 160 92H22Q15 92 14 86Z" fill="#1b7f83" />
      <path d="M13 34H169L165 74H17Z" fill="#f7f5ee" />
      <Label lines={["Sky", "Flakes"]} x={66} y={54} w={82} h={34} fill="#0d5359" gap={4} />
      {[
        { cx: 138, cy: 58, a: 10 },
        { cx: 130, cy: 50, a: -8 },
      ].map(({ cx, cy, a }) => (
        <g key={cx} transform={`rotate(${a} ${cx} ${cy})`}>
          <rect x={cx - 17} y={cy - 16} width="36" height="36" rx="3" fill="#000" fillOpacity=".22" />
          <rect x={cx - 18} y={cy - 18} width="36" height="36" rx="3" fill="#f0c878" stroke="#cf9540" strokeWidth="1.6" strokeDasharray="4 2.500" />
          <path d={dots([-9, 0, 9].flatMap((u) => [-9, 0, 9].map((v) => [cx + u, cy + v] as const)))} stroke="#b87a2a" strokeWidth="3.4" strokeLinecap="round" />
        </g>
      ))}
      <path d="M6 20H176L168 86Q167 92 160 92H22Q15 92 14 86Z" fill="url(#cz-matte)" />
      <path d="M0 10Q0 2 8 2H174Q182 2 182 10V22H0Z" fill="#f2953a" />
      <path d="M0 10Q0 2 8 2H174Q182 2 182 10V22H0Z" fill="url(#cz-matte)" />
      <path d="M6 5H176" stroke="#fff" strokeOpacity=".65" strokeWidth="2" strokeLinecap="round" />
    </>
  );
}

function CrackerTubs() {
  return (
    <>
      <use href="#cz-tub" y="92" width="184" height="94" />
      <use href="#cz-tub" x="5" y="2" width="184" height="94" />
    </>
  );
}

/* ---------- bottles and cans ---------- */

type BottleShape = "square" | "round" | "tapered" | "upside";
const BOTTLES: Record<BottleShape, { body: string; cap: [number, number, number, number, number]; w: number; h: number }> = {
  square: { w: 74, h: 198, body: "M3 62Q3 40 22 37H52Q71 40 71 62V188Q71 198 61 198H13Q3 198 3 188Z", cap: [20, 0, 34, 38, 5] },
  round: { w: 80, h: 192, body: "M14 40H66C78 58 80 88 80 116C80 150 76 176 70 186Q67 192 60 192H20Q13 192 10 186C4 176 0 150 0 116C0 88 2 58 14 40Z", cap: [17, 6, 46, 35, 9] },
  tapered: { w: 80, h: 196, body: "M20 34C16 44 6 58 3 86L8 184Q9 196 20 196H60Q71 196 72 184L77 86C74 58 64 44 60 34Z", cap: [23, 0, 34, 35, 12] },
  upside: { w: 78, h: 194, body: "M4 14Q4 2 16 2H62Q74 2 74 14L68 150Q67 160 58 160H20Q11 160 10 150Z", cap: [9, 158, 60, 36, 7] },
};

function Bottle({ shape, c, cap, name, ink, band, lines }: { shape: BottleShape; c: string; cap: string; name: string; ink: string; band?: string; lines?: string[] }) {
  const { body, w, h, cap: k } = BOTTLES[shape];
  const middle = shape === "upside" ? 80 : (h + k[3] + 6) / 2 + 2;
  return (
    <>
      <rect x={k[0]} y={k[1]} width={k[2]} height={k[3]} rx={k[4]} fill={cap} />
      <rect x={k[0]} y={k[1]} width={k[2]} height={k[3]} rx={k[4]} fill="url(#cz-round)" />
      {shape !== "upside" && <path d={`M${k[0] + 2} ${k[1] + 13}H${k[0] + k[2] - 2}`} stroke="#000" strokeOpacity=".25" strokeWidth="1.5" />}
      <path d={body} fill={c} />
      {band && <path d={`M${w / 2 - 25} ${middle - 66}h50v132h-50Z`} fill={band} />}
      <Label lines={lines ?? [name]} x={w / 2} y={middle} w={lines ? 120 : 122} h={lines ? 44 : 31} fill={ink} turn={-90} gap={6} />
      <path d={body} fill="url(#cz-round)" />
    </>
  );
}

function PumpBottle() {
  const body = "M8 82Q8 62 26 60H64Q82 62 82 82V186Q82 198 70 198H20Q8 198 8 186Z";
  return (
    <>
      <path d="M41 20h8v26h-8Z" fill="url(#cz-metal)" />
      <path d="M8 14Q6 4 18 4H52Q60 4 60 12V22H30Q22 22 20 17L10 21Z" fill="#fff" />
      <path d="M8 14Q6 4 18 4H52Q60 4 60 12V22H30Q22 22 20 17L10 21Z" fill="url(#cz-down)" />
      <rect x="29" y="42" width="32" height="20" rx="4" fill="#fff" />
      <rect x="29" y="42" width="32" height="20" rx="4" fill="url(#cz-round)" />
      <path d={body} fill="#f79a4b" />
      <path d="M8 96H82V176H8Z" fill="#fff6e6" />
      <Label lines={["St.", "Ives"]} x={45} y={136} w={60} h={56} fill="#1f6b4a" gap={7} />
      <path d={body} fill="url(#cz-round)" />
    </>
  );
}

function SprayCan({ c, cap, lines, ink, band }: { c: string; cap: string; lines: string[]; ink: string; band?: string }) {
  return (
    <>
      <path d="M14 34V14Q14 0 28 0H52Q66 0 66 14V34Z" fill={cap} />
      <path d="M14 34V14Q14 0 28 0H52Q66 0 66 14V34Z" fill="url(#cz-round)" />
      <path d="M30 6H50Q54 6 54 11V16H26V11Q26 6 30 6Z" fill="#000" fillOpacity=".14" />
      <path d="M4 54Q6 38 18 34H62Q74 38 76 54Z" fill="url(#cz-metal)" />
      <rect x="2" y="52" width="76" height="6" rx="3" fill="url(#cz-metal)" />
      <rect x="4" y="57" width="72" height="134" fill={c} />
      {band && <path d="M4 150Q40 136 76 150V191H4Z" fill={band} />}
      <Label lines={lines} x={40} y={lines.length > 1 ? 104 : 102} w={62} h={lines.length > 1 ? 66 : 50} fill={ink} />
      <rect x="4" y="57" width="72" height="134" fill="url(#cz-round)" />
      <rect x="2" y="190" width="76" height="7" rx="3" fill="url(#cz-metal)" />
    </>
  );
}

function BodySpray() {
  const body = "M4 44Q4 34 12 32H48Q56 34 56 44V188Q56 197 47 197H13Q4 197 4 188Z";
  return (
    <>
      <path d="M8 32V12Q8 0 20 0H40Q52 0 52 12V32Z" fill="#3a3a44" />
      <path d="M8 32V12Q8 0 20 0H40Q52 0 52 12V32Z" fill="url(#cz-round)" />
      <path d={body} fill="#23222b" />
      <path d="M4 132L56 104V122L4 150Z" fill="#f2542d" />
      <path d="M4 156L56 128V134L4 162Z" fill="#f2542d" />
      <Label lines={["Axe"]} x={30} y={74} w={40} h={42} fill={WHITE} />
      <path d={body} fill="url(#cz-round)" />
    </>
  );
}

function Jug() {
  // The handle is a real opening: whatever stands behind the jug shows through.
  const body = "M58 34H104C122 44 134 62 134 92V176Q134 192 118 192H22Q6 192 6 176V120C6 78 28 48 58 34ZM32 116C32 88 42 70 58 60C66 56 70 62 67 69C60 84 58 98 57 114Q56 122 48 122H38Q32 122 32 116Z";
  return (
    <>
      <rect x="60" y="0" width="42" height="35" rx="6" fill="#fff" />
      <path d="M67 6V32M74 6V32M81 6V32M88 6V32M95 6V32" stroke="#1b2766" strokeOpacity=".25" strokeWidth="2" />
      <rect x="60" y="0" width="42" height="35" rx="6" fill="url(#cz-round)" />
      <path d={body} fillRule="evenodd" fill="#df2b33" />
      <path d={body} fillRule="evenodd" fill="url(#cz-matte)" />
      <path d="M32 116C32 88 42 70 58 60C66 56 70 62 67 69" fill="none" stroke="#7c0f18" strokeWidth="4" />
      <path d="M57 114C58 98 60 84 67 69" stroke="#ff9a94" strokeWidth="2.500" fill="none" />
      <path d="M22 134Q70 116 126 126V178Q70 186 22 178Z" fill="#fff" />
      <Label lines={["OMO"]} x={75} y={153} w={84} h={36} fill="#1f3fa8" />
      <path d="M80 48C102 54 116 70 119 98" stroke="#fff" strokeOpacity=".7" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M14 126C14 102 22 82 34 66" stroke="#fff" strokeOpacity=".5" strokeWidth="5" strokeLinecap="round" fill="none" />
    </>
  );
}

function BowlCleaner() {
  const body = "M30 54C16 66 8 82 8 104V184Q8 197 21 197H79Q92 197 92 184V104C92 82 84 66 70 54Z";
  return (
    <>
      <path d="M36 56C38 42 34 36 26 28L44 12C56 22 66 36 66 56Z" fill="#0f8f97" />
      <path d="M36 56C38 42 34 36 26 28L44 12C56 22 66 36 66 56Z" fill="url(#cz-matte)" />
      <path d="M4 14L20 0Q25-3 30 2L46 15L28 34L6 24Q0 20 4 14Z" fill="#d9ea4e" />
      <path d="M4 14L20 0Q25-3 30 2L46 15L28 34L6 24Q0 20 4 14Z" fill="url(#cz-down)" />
      <path d={body} fill="#12a3a8" />
      <path d="M8 108Q50 94 92 108V178Q50 188 8 178Z" fill="#d9ea4e" />
      <Label lines={["Lime-", "A-Way"]} x={50} y={143} w={68} h={48} fill="#0b4d59" />
      <path d={body} fill="url(#cz-round)" />
    </>
  );
}

/* ---------- bags and wrappers ---------- */

function Bag({ c, w = 126, h = 184, children, hole = false, window: pane }: { c: string; w?: number; h?: number; children: ReactNode; hole?: boolean; window?: string }) {
  const body = `M3 16C-1 ${h * 0.3} -1 ${h * 0.7} 3 ${h - 15}H${w - 3}C${w + 1} ${h * 0.7} ${w + 1} ${h * 0.3} ${w - 3} 16Z`;
  const top = `M1 3${teeth(1, w - 1, 3, -3, 18)}V17H1Z`;
  const bottom = `M1 ${h - 3}${teeth(1, w - 1, h - 3, 3, 18)}V${h - 16}H1Z`;
  const folds = [0.14, 0.3, 0.46, 0.63, 0.8, 0.92];
  return (
    <>
      <path d={top} fill={c} />
      <path d={bottom} fill={c} />
      <path d={body} fill={c} />
      {pane && <path d={`M10 ${h * 0.55}Q${w / 2} ${h * 0.46} ${w - 10} ${h * 0.55}V${h - 24}Q${w / 2} ${h - 18} 10 ${h - 24}Z`} fill={pane} />}
      {children}
      <path d={body} fill="url(#cz-matte)" />
      <path d={`M1 3H${w - 1}V17H1Z`} fill="#fff" fillOpacity=".2" />
      <path d={`M1 ${h - 16}H${w - 1}V${h - 3}H1Z`} fill="#000" fillOpacity=".16" />
      <path d={`M2 7H${w - 2}M2 11H${w - 2}M2 ${h - 11}H${w - 2}M2 ${h - 7}H${w - 2}`} stroke="#000" strokeOpacity=".13" strokeWidth="1.400" />
      {[0, 1].map((odd) => (
        <path key={odd} d={folds.map((f, i) => (i % 2 === odd ? `M${f * w - 4} 17L${f * w + (odd ? 3 : -2)} ${36 + (i % 3) * 7}L${f * w + 4} 17Z` : "")).join("")} fill={odd ? "#000" : "#fff"} fillOpacity={odd ? 0.13 : 0.34} />
      ))}
      {[0, 1].map((odd) => (
        <path key={odd} d={folds.map((f, i) => (i % 2 === odd ? `M${f * w - 4} ${h - 16}L${f * w + (odd ? -3 : 2)} ${h - 32 - (i % 3) * 5}L${f * w + 4} ${h - 16}Z` : "")).join("")} fill={odd ? "#fff" : "#000"} fillOpacity={odd ? 0.3 : 0.14} />
      ))}
      <path d={`M9 ${h * 0.24}C6 ${h * 0.4} 6 ${h * 0.56} 9 ${h * 0.72}C14 ${h * 0.56} 14 ${h * 0.4} 9 ${h * 0.24}Z`} fill="#fff" fillOpacity=".6" />
      {hole && <path d={`M${w / 2 - 13} 9.500a4 4 0 0 1 4-4h5a4.500 4.500 0 0 1 8 0h5a4 4 0 0 1 0 8h-18a4 4 0 0 1-4-4Z`} fill={NAVY} />}
    </>
  );
}

/** A flow-wrapped bar with crimped ends. */
function Wrapper({ w, h, c, x = 0, y = 0, children }: { w: number; h: number; c: string; x?: number; y?: number; children: ReactNode }) {
  const zig = (at: number, dir: 1 | -1) => {
    const n = 6;
    let d = "";
    for (let i = 0; i < n; i += 1) d += `L${at + dir * 4} ${((i + 0.5) * h) / n}L${at} ${((i + 1) * h) / n}`;
    return d;
  };
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M4 0${zig(4, -1)}H16V0Z`} fill={c} />
      <path d={`M${w - 4} 0${zig(w - 4, 1)}H${w - 16}V0Z`} fill={c} />
      <path d={`M4 0${zig(4, -1)}H16V0Z`} fill="#fff" fillOpacity=".22" />
      <path d={`M${w - 4} 0${zig(w - 4, 1)}H${w - 16}V0Z`} fill="#000" fillOpacity=".24" />
      <path d={`M8 0V${h}M12 0V${h}M${w - 8} 0V${h}M${w - 12} 0V${h}`} stroke="#000" strokeOpacity=".16" strokeWidth="1.300" />
      <path d={`M15 1Q${w / 2} -2 ${w - 15} 1V${h - 1}Q${w / 2} ${h + 2} 15 ${h - 1}Z`} fill={c} />
      {children}
      <path d={`M15 1Q${w / 2} -2 ${w - 15} 1V${h - 1}Q${w / 2} ${h + 2} 15 ${h - 1}Z`} fill="url(#cz-down)" />
      <path d={`M15 2L26 ${h * 0.3}L15 ${h * 0.5}ZM15 ${h * 0.6}L24 ${h * 0.8}L15 ${h - 2}Z`} fill="#fff" fillOpacity=".24" />
      <path d={`M${w - 15} 2L${w - 27} ${h * 0.4}L${w - 15} ${h * 0.6}ZM${w - 15} ${h * 0.65}L${w - 24} ${h * 0.85}L${w - 15} ${h - 2}Z`} fill="#000" fillOpacity=".17" />
      <path d={`M26 ${h * 0.14}Q${w / 2} ${h * 0.07} ${w - 34} ${h * 0.14}`} stroke="#fff" strokeOpacity=".75" strokeWidth={h * 0.055} strokeLinecap="round" fill="none" />
    </g>
  );
}

function Bars({ colors, name, ink, w = 178, stripe }: { colors: string[]; name: string; ink: string; w?: number; stripe?: string }) {
  const h = 46;
  return (
    <>
      {colors.map((c, i) => (
        <Wrapper key={i} w={w} h={h} c={c} x={[3, 9, 0, 6][i]} y={2 + i * (h + 2)}>
          {stripe && <path d={`M17 ${h - 13}H${w - 17}V${h - 6}H17Z`} fill={stripe} />}
          <Label lines={[name]} x={w / 2} y={stripe ? h / 2 - 5 : h / 2 + 1} w={w - 58} h={stripe ? 20 : 24} fill={ink} />
        </Wrapper>
      ))}
    </>
  );
}

function CupPacks() {
  const one = (y: number, x: number) => (
    <g transform={`translate(${x} ${y})`}>
      <Wrapper w={136} h={78} c="#f47a1f">
        <Label lines={["Reese’s"]} x={68} y={40} w={92} h={34} fill="#fff" />
      </Wrapper>
    </g>
  );
  const cup = (x: number, y: number) => {
    const flutes = Array.from({ length: 11 }, (_, i) => x - 30 + i * 6);
    return (
      <g>
        <path d={`M${x - 33} ${y}L${x - 27} ${y + 25}H${x + 27}L${x + 33} ${y}Z`} fill="#4d2413" />
        {["#8a4a2a", "#2c1208"].map((c, odd) => (
          <path key={c} d={flutes.map((f, i) => (i % 2 === odd ? `M${f} ${y + 2}L${x + (f - x) * 0.84} ${y + 25}` : "")).join("")} stroke={c} strokeWidth="2" />
        ))}
        <ellipse cx={x} cy={y} rx="33" ry="8" fill="#8b4a26" />
        <ellipse cx={x} cy={y} rx="28" ry="6" fill="#6b331a" />
        <path d={`M${x - 22} ${y - 2}Q${x - 8} ${y - 6} ${x + 8} ${y - 5}`} stroke="#d99a6a" strokeWidth="2" strokeLinecap="round" fill="none" />
      </g>
    );
  };
  return (
    <>
      {cup(40, 9)}
      {cup(98, 9)}
      {one(34, 2)}
      {one(114, 0)}
    </>
  );
}

function Rolls() {
  const roll = (y: number, x: number, c: string, end: string, ink = WHITE) => (
    <g transform={`translate(${x} ${y})`}>
      <path d="M14 6L2 0Q-3 22 2 44L14 38ZM166 6L178 0Q183 22 178 44L166 38Z" fill="#dfe4ee" />
      <path d="M12 8L3 4M12 16L1 14M12 24L1 25M12 32L2 36M168 8L177 4M168 16L179 14M168 24L179 25M168 32L178 36" stroke="#8d97ab" strokeWidth="1.500" />
      <rect x="11" y="1" width="158" height="42" rx="7" fill={c} />
      <path d="M11 1H40V43H18Q11 43 11 36Z" fill={end} />
      <Label lines={["Mentos"]} x={104} y={22} w={106} h={24} fill={ink} />
      <rect x="11" y="1" width="158" height="42" rx="7" fill="url(#cz-down)" />
      <path d="M20 7H158" stroke="#fff" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
  return (
    <>
      {roll(138, 0, "#2f7fe0", "#ffffff")}
      {roll(92, 7, "#f2608f", "#ffffff")}
      {roll(46, 1, "#7cb82f", "#ffffff")}
      {roll(0, 6, "#ffffff", "#36a3d7", "#1d4fb3")}
    </>
  );
}

function Twists() {
  const one = (y: number, x: number, c: string, ink: string) => (
    <g transform={`translate(${x} ${y})`}>
      <path d="M40 24L6 2Q-2 22 4 30Q-3 40 8 54L40 34ZM132 24L166 2Q174 22 168 30Q175 40 164 54L132 34Z" fill={c} />
      <path d="M40 26L10 10M40 28L4 28M40 32L10 48" stroke="#fff" strokeOpacity=".6" strokeWidth="2.500" />
      <path d="M132 26L162 10M132 28L168 28M132 32L162 48" stroke="#000" strokeOpacity=".22" strokeWidth="2.500" />
      <path d="M40 10Q86 -5 132 10Q142 29 132 48Q86 63 40 48Q30 29 40 10Z" fill={c} />
      <Label lines={["Starburst"]} x={86} y={30} w={82} h={26} fill={ink} />
      <path d="M40 10Q86 -5 132 10Q142 29 132 48Q86 63 40 48Q30 29 40 10Z" fill="url(#cz-down)" />
      <path d="M40 12L52 22L38 24ZM40 46L54 38L38 34Z" fill="#fff" fillOpacity=".4" />
      <path d="M132 12L118 22L134 25ZM132 46L120 40L134 33Z" fill="#000" fillOpacity=".18" />
      <path d="M52 11Q86 2 116 10" stroke="#fff" strokeOpacity=".8" strokeWidth="3.500" strokeLinecap="round" fill="none" />
    </g>
  );
  return (
    <>
      {one(122, 0, "#ef4b7b", WHITE)}
      {one(62, 6, "#ffcf1f", "#8c2b12")}
      {one(2, 1, "#f4742a", WHITE)}
    </>
  );
}

function GumStack() {
  const slab = (y: number, x: number, c: string, stripe: string) => (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 8L10 1H152L144 8Z" fill={c} />
      <path d="M0 8L10 1H152L144 8Z" fill="#fff" fillOpacity=".42" />
      <path d="M144 8L152 1V30L144 38Z" fill={c} />
      <path d="M144 8L152 1V30L144 38Z" fill="url(#cz-side)" />
      <rect y="8" width="144" height="30" fill={c} />
      <path d="M118 8H144V38H106Z" fill={stripe} />
      <Label lines={["Trident"]} x={54} y={23} w={88} h={18} fill={WHITE} />
      <rect y="8" width="144" height="30" fill="url(#cz-face)" />
    </g>
  );
  return (
    <>
      {slab(154, 0, "#1667b8", "#8fd3f4")}
      {slab(123, 6, "#e23f6d", "#7ed07c")}
      {slab(92, 1, "#1667b8", "#8fd3f4")}
      {slab(61, 5, "#5a6ad0", "#ffffff")}
      {slab(30, 0, "#1b9a86", "#d6f3ea")}
      {slab(0, 6, "#1667b8", "#8fd3f4")}
    </>
  );
}

function BlisterPack() {
  const pieces = [0, 1, 2, 3].flatMap((r) => [0, 1, 2].map((k) => [18 + k * 31, 80 + r * 27] as const));
  return (
    <>
      <path d="M8 6L98 0Q104 0 104 6V182L98 188Z" fill="#7d8ba6" />
      <rect y="4" width="98" height="188" rx="6" fill="#e8f3fb" />
      <path d="M0 10Q0 4 6 4H92Q98 4 98 10V66Q49 80 0 66Z" fill="#1aa0d8" />
      <Label lines={["Dentyne"]} x={49} y={37} w={80} h={32} fill={WHITE} />
      {(
        [
          ["#8ea6c0", 1, 2],
          ["#ffffff", 0, 0],
        ] as const
      ).map(([c, dx, dy]) => (
        <path key={c} d={pieces.map(([x, y]) => `M${x - 8 + dx} ${y - 1 + dy}h15`).join("")} stroke={c} strokeWidth="20" strokeLinecap="butt" />
      ))}
      <rect y="4" width="98" height="188" rx="6" fill="url(#cz-face)" />
    </>
  );
}

function FoilBalls() {
  const ball = (x: number, y: number) => (
    <g key={`${x}${y}`}>
      <path d={`M${x - 23} ${y + 6}L${x - 17} ${y + 25}H${x + 17}L${x + 23} ${y + 6}Z`} fill="#5a2c16" />
      <path d={[-14, -7, 0, 7, 14].map((f) => `M${x + f * 1.25} ${y + 10}L${x + f} ${y + 25}`).join("")} stroke="#9a5a34" strokeWidth="1.8" />
      <circle cx={x} cy={y} r="21" fill="#dda02c" />
      <path d={`M${x - 20} ${y - 5}l10-7 6 8-9 9zM${x - 4} ${y - 20}l12 3-4 11-10-2zM${x + 9} ${y - 5}l11 2-3 12-9-4zM${x - 6} ${y + 6}l12-1 2 13-11 2z`} fill="#ffe08a" fillOpacity=".85" />
      <path d={`M${x + 4} ${y - 8}l8-6 7 8-10 5zM${x - 15} ${y + 7}l8-2 1 12-8-4z`} fill="#9a6410" fillOpacity=".6" />
      <circle cx={x} cy={y} r="21" fill="url(#cz-ball)" />
      <ellipse cx={x} cy={y - 7} rx="8" ry="5.500" fill="#fff6df" />
    </g>
  );
  return (
    <>
      <path d="M4 14L14 4H160V160L150 170H4Z" fill="#fff" fillOpacity=".2" />
      {[30, 77, 124].map((x) => ball(x, 34))}
      {[30, 77, 124].map((x) => ball(x, 128))}
      <path d="M150 14L160 4V160L150 170Z" fill="#fff" fillOpacity=".16" />
      <path d="M4 14H150V170H4Z" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2.500" />
      <path d="M4 14L14 4H160V160L150 170M150 14L160 4" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="1.800" />
      <path d="M4 58H150V108H4Z" fill="#6a2f16" />
      <path d="M150 58L160 48V98L150 108Z" fill="#451b0b" />
      <path d="M4 61.500H150M4 104.500H150" stroke="#e2ad3f" strokeWidth="2" />
      <Label lines={["Ferrero", "Rocher"]} x={77} y={83} w={112} h={34} fill="#ffdf94" gap={5} />
      <path d="M12 22L56 22L14 160L12 160Z" fill="#fff" fillOpacity=".13" />
    </>
  );
}

function StandUpPouch() {
  const body = "M5 4Q5 0 9 0H121Q125 0 125 4L130 176Q130 186 118 188Q65 198 12 188Q0 186 0 176Z";
  return (
    <>
      <path d={body} fill="#18a999" />
      <path d="M1.500 118C40 96 92 100 129 124V176Q130 186 118 188Q65 198 12 188Q0 186 0 176Z" fill="#ffd34d" />
      <path d="M53 11a5 5 0 0 1 5-5h14a5 5 0 0 1 0 10H58a5 5 0 0 1-5-5Z" fill={NAVY} />
      <path d="M4 25H126M4 29H126" stroke="#000" strokeOpacity=".2" strokeWidth="1.500" />
      <Label lines={["TropiGo", "Hawai’i"]} x={65} y={68} w={104} h={56} fill={WHITE} gap={7} />
      <g transform="translate(40 146)">
        <path d="M-3-26C-12-40-20-38-24-34-16-34-10-30-6-22ZM2-26C2-42 8-48 14-50 12-42 12-34 8-24ZM0-26C-4-42-8-46-12-50-12-40-10-32-4-24Z" fill="#23803f" />
        <ellipse cx="0" cy="4" rx="21" ry="28" fill="#f2922b" />
        <path d="M-17-12L14 24M-20 0L4 30M-8-22L20 10M17-12L-14 24M20 0L-4 30M8-22L-20 10" stroke="#a9560f" strokeWidth="1.800" />
        <ellipse cx="0" cy="4" rx="21" ry="28" fill="url(#cz-ball)" />
      </g>
      <g transform="translate(90 156)">
        <path d="M-25 6C-26-14-10-26 8-22 24-18 28 0 20 14 12 26-22 26-25 6Z" fill="#f0503c" />
        <path d="M-25 6C-26-14-10-26 8-22 24-18 28 0 20 14 12 26-22 26-25 6Z" fill="url(#cz-ball)" />
        <path d="M6-22C10-32 20-34 28-30 24-22 14-20 6-22Z" fill="#23803f" />
      </g>
      <path d="M4 172Q65 160 126 172" stroke="#000" strokeOpacity=".14" strokeWidth="2" fill="none" />
      <path d={body} fill="url(#cz-matte)" />
      <path d="M12 40C9 70 9 110 11 150C17 112 18 72 12 40Z" fill="#fff" fillOpacity=".5" />
    </>
  );
}

function BurgerBag() {
  return (
    <Bag c="#7a4bc2" hole window="#ffd9e6">
      <Label lines={["eFrutti"]} x={63} y={60} w={98} h={42} fill={WHITE} />
      <g transform="translate(63 128)">
        <ellipse cx="0" cy="26" rx="40" ry="6" fill="#000" fillOpacity=".16" />
        <path d="M-36 12H36V16Q36 26 24 26H-24Q-36 26-36 16Z" fill="#e79a3c" />
        <path d="M-39 6Q-30 0-20 6T0 6T20 6T39 6V13H-39Z" fill="#63b345" />
        <rect x="-37" y="-2" width="74" height="9" rx="4" fill="#d8323a" />
        <path d="M-37-8H37V-1H-37Z" fill="#ffd21c" />
        <path d="M-36-9Q-36-32 0-32T36-9Z" fill="#f0a948" />
        <path d="M-36-9Q-36-32 0-32T36-9Z" fill="url(#cz-down)" />
        <path d="M-25-19Q-16-27-2-27" stroke="#fff" strokeOpacity=".9" strokeWidth="3.500" strokeLinecap="round" fill="none" />
      </g>
    </Bag>
  );
}

/** Colors repeat in order. */
const turnOf = (colors: string[], i: number) => colors[i % colors.length] ?? WHITE;
const CANDY = ["#e3342f", "#f58a1f", "#ffd21c", "#38a34a", "#7a4bc2", "#2f7fe0"];

function scatter(points: [number, number, number][], draw: (x: number, y: number, a: number, i: number) => ReactNode) {
  return points.map(([x, y, a], i) => <Fragment key={i}>{draw(x, y, a, i)}</Fragment>);
}

const PILE: [number, number, number][] = [
  [22, 134, 12],
  [48, 124, -18],
  [76, 130, 24],
  [104, 124, -8],
  [34, 152, -24],
  [62, 150, 8],
  [92, 150, -30],
];

/** An unprinted shipping carton, for a name that isn't on the wall. */
function PlainCarton() {
  return (
    <>
      <path d="M0 34L30 12H220L196 34Z" fill="#dcb27c" />
      <path d="M196 34L220 12V166L196 190Z" fill="#8f6233" />
      <rect y="34" width="196" height="156" fill="#c89358" />
      <rect y="34" width="196" height="156" fill="url(#cz-face)" />
      <path d="M86 34L112 12H132L108 34V82L97 77L86 82Z" fill="#ead3a6" />
      <path d="M86 34H108V82L97 77L86 82Z" fill="#000" fillOpacity=".06" />
      <path d="M0 34.600H196" stroke="#f3d6a8" strokeWidth="1.500" />
      <g stroke="#7d5327" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 168V146M15 153L22 145L29 153M46 168V146M39 153L46 145L53 153M14 174H54" />
      </g>
      <rect x="126" y="126" width="54" height="42" rx="2" fill="#f7efe0" />
    </>
  );
}

/* ---------- the wall's packs ---------- */

const CEREAL_SPOTS: [number, number, number][] = [
  [18, 126, 0],
  [56, 118, 20],
  [96, 128, -14],
  [34, 162, 30],
  [76, 158, 8],
  [108, 172, 24],
];

const PACKS: Record<string, ReactNode> = {
  carton: <PlainCarton />,
  lysol: <SprayCan c="#1f8fd6" cap="#ffffff" lines={["Lysol"]} ink={WHITE} band="#ffd21c" />,
  "air-wick": <SprayCan c="#d9c8f2" cap="#8a5bd0" lines={["Air", "Wick"]} ink="#4b2a93" band="#a9d88a" />,
  omo: <Jug />,
  "lime-a-way": <BowlCleaner />,
  tresemme: <Bottle shape="square" c="#26232b" cap="#0f0e12" name="TRESemmé" ink={WHITE} />,
  sunsilk: <Bottle shape="round" c="#f7629b" cap="#ffd21c" name="Sunsilk" ink={WHITE} />,
  "cream-silk": <Bottle shape="upside" c="#6b3fb8" cap="#ecdcff" name="Cream Silk" lines={["Cream", "Silk"]} ink={WHITE} />,
  suave: <Bottle shape="tapered" c="#c21f45" cap="#ffffff" name="Suave" ink={WHITE} />,
  dove: <SoapBoxes />,
  vaseline: <JellyJars />,
  axe: <BodySpray />,
  "st-ives": <PumpBottle />,
  "best-foods": <MayoJar />,
  nutella: <SpreadJar />,
  lipton: <TeaBoxes />,
  skyflakes: <CrackerTubs />,
  "betty-crocker": <PancakeBox />,
  cheerios: (
      <CerealBox c="#ffcf1f" lines={["Cheerios"]} ink={NAVY}>
        {scatter(CEREAL_SPOTS, (x, y) => (
          <Ring x={x} y={y - 14} r={15} />
        ))}
      </CerealBox>
  ),
  "lucky-charms": (
      <CerealBox c="#2f9e4f" lines={["Lucky", "Charms"]} ink={WHITE} panel="#f7fbe9">
        {scatter(CEREAL_SPOTS, (x, y, a, i) =>
          i % 2 ? <Lentil x={x} y={y} r={15} c={turnOf(["#f59ac0", "#8fb8f2", "#ffd76a"], i)} a={a} /> : <Square x={x} y={y} s={24} c="#e2b266" a={a} marks="dots" />,
        )}
      </CerealBox>
  ),
  trix: (
      <CerealBox c="#ffffff" side="#d92f6a" lines={["Trix"]} ink="#d92f6a">
        {scatter([...CEREAL_SPOTS, [10, 172, 0], [57, 178, 0]], (x, y, _a, i) => (
          <Ball x={x} y={y - 4} r={20} c={turnOf(CANDY, i)} />
        ))}
      </CerealBox>
  ),
  "cocoa-puffs": (
      <CerealBox c="#f7a52c" lines={["Cocoa", "Puffs"]} ink="#4a2010">
        {scatter([...CEREAL_SPOTS, [10, 170, 0], [57, 182, 0]], (x, y, _a, i) => (
          <Ball x={x} y={y - 2} r={19} c={i % 2 ? "#6b351b" : "#4a2010"} />
        ))}
      </CerealBox>
  ),
  "golden-grahams": (
      <CerealBox c="#1f56c0" lines={["Golden", "Grahams"]} ink="#ffd86b">
        {scatter(CEREAL_SPOTS, (x, y, a) => (
          <Square x={x} y={y} s={33} c="#e8ab45" a={a} marks="dots" />
        ))}
      </CerealBox>
  ),
  "cinnamon-toast-crunch": (
      <CerealBox c="#c2401f" lines={["Cinnamon", "Toast", "Crunch"]} ink="#fff3d6">
        {scatter(CEREAL_SPOTS, (x, y, a) => (
          <Square x={x} y={y + 8} s={34} c="#e9b877" a={a} marks="lines" />
        ))}
      </CerealBox>
  ),
  "chex-mix": (
      <Bag c="#d8323a" w={130} h={188} window="#fff0cf">
        <Label lines={["Chex", "Mix"]} x={65} y={58} w={98} h={60} fill={WHITE} gap={7} />
        <Square x={34} y={134} s={27} c="#e8b765" a={12} marks="dots" />
        <Square x={98} y={146} s={27} c="#8a4a20" a={-16} marks="dots" />
        <g fill="none" stroke="#a65a1e" strokeWidth="6.500" strokeLinecap="round">
          <path d="M52 146C48 126 64 122 68 134C72 122 90 128 82 146C78 156 58 156 52 146M58 153L74 136M77 153L62 136" />
        </g>
        <Ring x={42} y={158} r={8} c="#d99a3d" />
      </Bag>
  ),
  "mms": (
      <Bag c="#5b2c17">
        <Label lines={["M&M’s"]} x={63} y={66} w={100} h={50} fill={WHITE} />
        {scatter(PILE, (x, y, a, i) => (
          <Lentil x={x} y={y} r={18} c={turnOf(CANDY, i * 5 + 1)} a={a} />
        ))}
      </Bag>
  ),
  skittles: (
      <Bag c="#e0332e">
        <Label lines={["Skittles"]} x={63} y={64} w={102} h={46} fill={WHITE} />
        {scatter([...PILE, [24, 112, 0], [100, 106, 0]], (x, y, _a, i) => (
          <Ball x={x} y={y - 2} r={i % 2 ? 14 : 16} c={turnOf(["#ffd21c", "#38a34a", "#7a4bc2", "#f58a1f"], i)} />
        ))}
      </Bag>
  ),
  trolli: (
      <Bag c="#f0418a" hole window="#fff6c9">
        <Label lines={["Trolli"]} x={63} y={60} w={100} h={46} fill={WHITE} />
        {[
          ["M22 146C30 118 46 150 56 126S82 132 78 150", "#38a34a", "#ffd21c"],
          ["M48 156C60 134 76 156 88 132S108 122 104 144", "#e3342f", "#f58a1f"],
        ].map(([d, a, b]) => (
          <g key={d} fill="none" strokeLinecap="round">
            <path d={d} stroke="#000" strokeOpacity=".18" strokeWidth="13" transform="translate(1 3)" />
            <path d={d} stroke={a} strokeWidth="12" />
            <path d={d} stroke={b} strokeWidth="12" strokeDasharray="9 10" strokeLinecap="butt" />
            <path d={d} stroke="#fff" strokeOpacity=".6" strokeWidth="2.500" transform="translate(-2 -3)" />
          </g>
        ))}
      </Bag>
  ),
  "sour-patch-kids": (
      <Bag c="#b8d432" hole>
        <Label lines={["Sour", "Patch", "Kids"]} x={63} y={67} w={94} h={78} fill="#1f5a2c" gap={6} />
        {scatter(
          [
            [28, 140, -14],
            [62, 146, 6],
            [97, 138, 18],
          ],
          (x, y, a, i) => (
            <g transform={`rotate(${a} ${x} ${y})`}>
              <path d={`M${x - 14} ${y + 16}V${y - 4}A14 14 0 0 1 ${x + 14} ${y - 4}V${y + 16}Q${x} ${y + 21} ${x - 14} ${y + 16}Z`} fill={turnOf(["#e3342f", "#2f7fe0", "#f58a1f"], i)} />
              <path d={`M${x - 14} ${y + 16}V${y - 4}A14 14 0 0 1 ${x + 14} ${y - 4}V${y + 16}Q${x} ${y + 21} ${x - 14} ${y + 16}Z`} fill="url(#cz-matte)" />
              <path d={([[-7, -5], [1, -11], [8, -3], [-3, 3], [5, 9], [-8, 11], [10, 14], [1, 16], [0, -3]] as const).map(([u, v]) => `M${x + u} ${y + v - 1.6}l1.6 1.6-1.6 1.6-1.6-1.6Z`).join("")} fill="#fff" fillOpacity=".9" />
            </g>
          ),
        )}
      </Bag>
  ),
  efrutti: <BurgerBag />,
  "tropigo-hawaii": <StandUpPouch />,
  hersheys: <Bars colors={["#4a2214", "#5a2b1a", "#4a2214", "#5a2b1a"]} name="Hershey’s" ink="#f3e7d8" />,
  mars: <Bars colors={["#7d1f35", "#8c2740", "#7d1f35", "#8c2740"]} name="Mars" ink="#ffe9cf" stripe="#f0955a" />,
  kinder: <Bars colors={["#ffffff", "#ffffff", "#ffffff", "#ffffff"]} name="Kinder" ink="#d8432a" stripe="#f58a1f" />,
  reeses: <CupPacks />,
  mentos: <Rolls />,
  starburst: <Twists />,
  trident: <GumStack />,
  dentyne: <BlisterPack />,
  "ferrero-rocher": <FoilBalls />,
};

/** A phone number, worn as a candy bar: flat color, crimped ends, nothing across the digits. */
export function NameBar({ text, c, ink, stretch = 1 }: { text: string; c: string; ink: string; stretch?: number }) {
  const w = 420 * stretch;
  const h = 88;
  const end = 30;
  const zig = Array.from({ length: 7 }, (_, i) => `L${i % 2 ? 0 : 7} ${((i + 1) * h) / 8}`).join("");
  const crimp = `M0 0${zig}L0 ${h}H${end}V0Z`;
  const fold = `M${end} 0L${end + 20} ${h * 0.24}L${end} ${h * 0.44}ZM${end} ${h * 0.56}L${end + 16} ${h * 0.78}L${end} ${h}Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
      <path d={`M${end} 0H${w - end}V${h}H${end}Z`} fill={c} />
      <path d={`M${end} ${h - 13}H${w - end}V${h}H${end}Z`} fill={NAVY} fillOpacity=".16" />
      {[undefined, `translate(${w} 0) scale(-1 1)`].map((flip) => (
        <g key={flip ?? "left"} transform={flip}>
          <path d={crimp} fill={c} />
          <path d={crimp} fill={NAVY} fillOpacity=".2" />
          <path d={`M13 0V${h}M21 0V${h}`} stroke={NAVY} strokeOpacity=".28" strokeWidth="2.5" />
          <path d={fold} fill={NAVY} fillOpacity=".13" />
        </g>
      ))}
      <Label lines={[text]} x={w / 2} y={42} w={w - 124} h={44} fill={ink} />
    </svg>
  );
}

export function Pack({ id, className }: { id: string; className?: string }) {
  const { w, h } = sizeOf(id);
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
      <use href={`#cz-p-${id}`} width={w} height={h} />
    </svg>
  );
}

/** Words cut out as a sign: thick outline, our own type. */
export function SignText({ t, x, y, w, cap, fill, edge }: { t: string; x: number; y: number; w: number; cap: number; fill: string; edge: string }) {
  return (
    <>
      <g stroke={edge} strokeWidth={cap * 0.36} strokeLinejoin="round">
        <Word t={t} x={x} y={y + cap * 0.07} w={w} cap={cap} fill={edge} />
      </g>
      <Word t={t} x={x} y={y} w={w} cap={cap} fill={fill} />
    </>
  );
}
