import { Fragment, type CSSProperties, type ReactNode } from "react";
import { fitText } from "./fit";
import { SIGN, sizeOf } from "./sizes";

/*
 * Every pack is drawn here from plain shapes. A pack carries its brand's name in the site's own
 * typeface and nothing else of the brand's: no logo, lettering, mascot or label design.
 * Light always comes from the upper left, in hard-edged shapes, and lettering goes on last so no shine crosses it. Units: a tall pack is about 200 high.
 */

const NAVY = "#1b2766";
const WHITE = "#ffffff";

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
        <radialGradient id="cz-balloon" cx=".34" cy=".28" r=".78">
          <stop offset="0" stopColor="#fff" stopOpacity=".62" />
          <stop offset=".22" stopColor="#fff" stopOpacity=".2" />
          <stop offset=".5" stopColor="#141c52" stopOpacity="0" />
          <stop offset="1" stopColor="#141c52" stopOpacity=".5" />
        </radialGradient>
        <radialGradient id="cz-pool">
          <stop offset="0" stopColor="#0b102f" stopOpacity=".55" />
          <stop offset=".6" stopColor="#0b102f" stopOpacity=".28" />
          <stop offset="1" stopColor="#0b102f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cz-under" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#0b102f" stopOpacity=".55" />
          <stop offset="1" stopColor="#0b102f" stopOpacity="0" />
        </linearGradient>
        <symbol id="cz-tub" viewBox="0 0 184 94">
          <CrackerTub />
        </symbol>
        <symbol id="cz-jug" viewBox="0 0 140 192">
          <Jug tag />
        </symbol>
        <symbol id="cz-jug-lavender" viewBox="0 0 140 192">
          <Jug tag lavender />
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

/** In this face a capital S or C is hardly taller than a small one, and "Skittles" reads as "skittles", so those open a size up. Sunsilk writes its own name small. */
const TALL_FIRST = /^[SC][a-z]/;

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
      {TALL_FIRST.test(t) && t !== "Sunsilk" ? (
        <>
          <tspan fontSize="1.2em">{t[0]}</tspan>
          {t.slice(1)}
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

/** The shaded side of a round thing: from its upper right, round the bottom, to its lower left. */
const shadeOf = (x: number, y: number, r: number, squash = 1) =>
  `M${x + r * 0.82} ${y - r * 0.57 * squash}A${r} ${r * squash} 0 0 1 ${x - r * 0.57} ${y + r * 0.82 * squash}A${r * 1.18} ${r * 1.18 * squash} 0 0 0 ${x + r * 0.82} ${y - r * 0.57 * squash}Z`;

/** Candy, cereal and balloons: flat color, one hard shadow, one hard highlight. */
function Ball({ x, y, r, c, shine = 0.85 }: { x: number; y: number; r: number; c: string; shine?: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={c} />
      <path d={shadeOf(x, y, r)} fill="#141c52" fillOpacity=".26" />
      <ellipse cx={x - r * 0.36} cy={y - r * 0.42} rx={r * 0.27} ry={r * 0.15} fill="#fff" fillOpacity={shine} transform={`rotate(-38 ${x - r * 0.36} ${y - r * 0.42})`} />
    </>
  );
}
/** A puff of cereal: lumpy and dry, with no shine to it. */
function Puff({ x, y, r, c, seed }: { x: number; y: number; r: number; c: string; seed: number }) {
  const at = Array.from({ length: 11 }, (_, k) => {
    const turn = (k / 11) * Math.PI * 2 + seed;
    const reach = r * (k % 2 ? 0.86 : 1.08 + 0.08 * Math.sin(k * 2.3 + seed * 1.7));
    return [Math.cos(turn) * reach, Math.sin(turn) * reach] as const;
  });
  const mid = at.map(([ax, ay], k) => {
    const [bx, by] = at[(k + 1) % at.length]!;
    return [(ax + bx) / 2, (ay + by) / 2] as const;
  });
  const round = (n: number) => n.toFixed(1);
  const edge = `M${mid[10]!.map(round).join(" ")}${at.map((point, k) => `Q${point.map(round).join(" ")} ${mid[k]!.map(round).join(" ")}`).join("")}Z`;
  // Lumps under the surface, each lit a little from the upper left.
  const lumps = Array.from({ length: 6 }, (_, k) => {
    const turn = k * 1.05 + seed;
    const out = k === 5 ? 0 : r * 0.56;
    return [Math.cos(turn) * out, Math.sin(turn) * out, r * (0.3 + 0.05 * (k % 3))] as const;
  });
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={edge} fill={c} />
      {lumps.map(([lx, ly, lr], k) => (
        <g key={k}>
          <circle cx={round(lx + 1.6)} cy={round(ly + 1.8)} r={round(lr)} fill="#3a1c10" fillOpacity=".15" />
          <circle cx={round(lx)} cy={round(ly)} r={round(lr)} fill={c} />
          <circle cx={round(lx - 0.6)} cy={round(ly - 0.8)} r={round(lr * 0.8)} fill="#fff" fillOpacity=".14" />
        </g>
      ))}
      <path d={shadeOf(0, 0, r * 0.96)} fill="#3a1c10" fillOpacity=".16" />
      <path d={edge} fill="none" stroke="#3a1c10" strokeOpacity=".3" strokeWidth="1.2" />
    </g>
  );
}

function Lentil({ x, y, r, c, a = 0 }: { x: number; y: number; r: number; c: string; a?: number }) {
  return (
    <g transform={`rotate(${a} ${x} ${y})`}>
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.7} fill={c} />
      <path d={shadeOf(x, y, r, 0.7)} fill="#141c52" fillOpacity=".26" />
      <path d={`M${x - r * 0.62} ${y - r * 0.16}Q${x - r * 0.4} ${y - r * 0.46} ${x} ${y - r * 0.5}`} stroke="#fff" strokeOpacity=".85" strokeWidth={r * 0.15} strokeLinecap="round" fill="none" />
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
/** White and clear packs get a thin edge where the page behind them is white. */
const ON_WHITE: CSSProperties = { stroke: "var(--cz-edge, none)" };

function Carton({ w, h, c, side, children, label, y = 0, edge = false }: { w: number; h: number; c: string; edge?: boolean; side?: string; children?: ReactNode; label?: ReactNode; y?: number }) {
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
      {edge && <path d={`M0 9L17 1H${w}V${h - 8}L${f} ${h}H0Z`} fill="none" strokeWidth="1.6" strokeLinejoin="round" style={ON_WHITE} />}
      {label && <g transform="translate(0 9)">{label}</g>}
    </g>
  );
}

function CerealBox({ c, side, lines, ink, children, panel, plate }: { c: string; side?: string; lines: string[]; ink: string; children: ReactNode; panel?: string; plate?: string }) {
  return (
    <Carton w={132} h={198} c={c} side={side} label={<Label lines={lines} x={57.5} y={lines.length > 2 ? 54 : 52} w={99} h={lines.length > 2 ? 86 : lines.length > 1 ? 72 : 48} fill={ink} />}>
      {plate && <path d="M0 22L115 10V84L0 92Z" fill={plate} />}
      {panel && <path d="M0 112Q58 92 115 112V190H0Z" fill={panel} />}
      {children}
    </Carton>
  );
}

function PancakeBox() {
  return (
    <Carton w={132} h={194} c="#ffdf3d" side="#e0a800" label={<Label lines={["Betty", "Crocker"]} x={57.5} y={45} w={93} h={56} fill={WHITE} />}>
      <path d="M0 10Q57 2 115 10V82Q57 90 0 82Z" fill="#cf2436" />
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
      <Carton w={186} h={88} c={c} side="#c8331f" label={<Label lines={["Lipton"]} x={70} y={33} w={122} h={38} fill="#a3221a" />}>
        <path d="M0 68H170" stroke="#c8331f" strokeWidth="9" />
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
      {[4, 64, 124].map((y, i) => (
        <g key={y} transform={`translate(${i === 1 ? 5 : 0} 0)`}>
          <Carton edge w={156} h={68} y={y} c={i === 1 ? "#cfe3f7" : "#ffffff"} side="#8fb4dd" label={<Label lines={["Dove"]} x={i === 2 ? 33 : 55} y={i === 2 ? 30 : 29} w={i === 2 ? 50 : 86} h={i === 2 ? 26 : 31} fill="#1f3f8c" />}>
            <path d="M139 0V60H114C122 40 118 18 106 0Z" fill={i === 1 ? "#ffffff" : "#9cc3ea"} />
          </Carton>
        </g>
      ))}
      {/* a bar out of its box, lying in front */}
      <ellipse cx="114" cy="191" rx="50" ry="5" fill="#141c52" fillOpacity=".3" />
      <path d="M64 162C64 176 62 193 82 193H144C164 193 162 176 162 162Z" fill="#b5c6de" />
      <path d="M82 144H144C166 144 168 178 144 178H82C58 178 60 144 82 144Z" fill="#fff" strokeWidth="1.6" style={ON_WHITE} />
      <path d="M150 145C168 150 166 178 144 178H82C74 178 70 174 67 170C100 176 146 172 150 145Z" fill="#dbe5f2" />
      <path d="M78 152Q84 149 104 149" stroke="#b5c6de" strokeWidth="3" strokeLinecap="round" fill="none" />
      {(
        [
          [140, 142, 10],
          [156, 149, 6],
          [126, 146, 5],
        ] as const
      ).map(([x, y, r]) => (
        <g key={x}>
          <circle cx={x} cy={y} r={r} fill="#d9f1fc" stroke="#5fa3cf" strokeWidth="1.800" />
          <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.25} fill="#fff" />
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
      <path d={body} fill="url(#cz-round)" />
      <Label lines={["Best", "Foods"]} x={62} y={107} w={82} h={51} fill="#1d3a9c" />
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
      <path d={body} fill="url(#cz-round)" />
      <Label lines={["Nutella"]} x={59} y={105} w={74} h={34} fill="#a11d1d" />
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
        <path d={body} fill="url(#cz-round)" />
        <Label lines={["Vaseline"]} x={59} y={59} w={94} h={22} fill={WHITE} />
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

/** Standing on its cap, with the end crimped flat. */
function JellyTube() {
  const body = "M26 12H98L92 152H32Z";
  return (
    <>
      <path d={body} fill="#f7ecc0" />
      <path d="M27.700 52H96.300L93.500 118H30.500Z" fill="#1f56c0" />
      <path d={body} fill="url(#cz-round)" />
      <path d="M24 0H100V14H24Z" fill="#e6d79c" />
      <path d={Array.from({ length: 12 }, (_, i) => `M${30 + i * 5.8} 2V12`).join("")} stroke="#000" strokeOpacity=".22" strokeWidth="1.6" />
      <path d="M24 14H100" stroke="#000" strokeOpacity=".25" strokeWidth="2" />
      <Lid x={34} y={152} w={56} h={31} c="#3f86e0" />
      <Label lines={["Vaseline"]} x={62} y={85} w={56} h={24} fill={WHITE} />
    </>
  );
}

function CrackerTub() {
  const body = "M6 20H176L168 86Q167 92 160 92H22Q15 92 14 86Z";
  return (
    <>
      <path d={body} fill="#1f2a78" />
      <path d="M12 68H170L168 86Q167 92 160 92H22Q15 92 14 86Z" fill="#fff" />
      <path d={Array.from({ length: 10 }, (_, i) => `M${15 + i * 16} 68h8v24h-8Z`).join("")} fill="#d8263a" />
      {[
        { cx: 146, cy: 52, a: 14 },
        { cx: 136, cy: 46, a: -8 },
      ].map(({ cx, cy, a }) => (
        <g key={cx} transform={`rotate(${a} ${cx} ${cy})`}>
          <rect x={cx - 16} y={cy - 15} width="34" height="34" rx="3" fill="#000" fillOpacity=".3" />
          <rect x={cx - 17} y={cy - 17} width="34" height="34" rx="3" fill="#f3d08a" />
          <path d={`M${cx + 17} ${cy - 17}V${cy + 17}H${cx - 17}Z`} fill="#cf9540" fillOpacity=".4" />
          <path d={dots([-9, 0, 9].flatMap((u) => [-9, 0, 9].map((v) => [cx + u, cy + v] as const)))} stroke="#a9702a" strokeWidth="3.4" strokeLinecap="round" />
        </g>
      ))}
      <path d={body} fill="url(#cz-matte)" />
      <path d="M0 10Q0 2 8 2H174Q182 2 182 10V22H0Z" fill="#2f55d4" />
      <path d="M0 10Q0 2 8 2H174Q182 2 182 10V22H0Z" fill="url(#cz-matte)" />
      <path d="M0 19H182V23H0Z" fill="#d8263a" />
      <path d="M6 5.500H176" stroke="#fff" strokeOpacity=".65" strokeWidth="2" strokeLinecap="round" />
      <Label lines={["SkyFlakes"]} x={66} y={46} w={100} h={30} fill={WHITE} />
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
      <path d={body} fill="url(#cz-round)" />
      <Label lines={lines ?? [name]} x={w / 2} y={middle} w={lines ? 120 : 122} h={lines ? 44 : 31} fill={ink} turn={-90} gap={6} />
    </>
  );
}

function PumpBottle({ c, pump, panel, lines, ink }: { c: string; pump: string; panel: string; lines: string[]; ink: string }) {
  const body = "M8 82Q8 62 26 60H64Q82 62 82 82V186Q82 198 70 198H20Q8 198 8 186Z";
  const nozzle = "M8 14Q6 4 18 4H52Q60 4 60 12V22H30Q22 22 20 17L10 21Z";
  return (
    <>
      <path d="M41 20h8v26h-8Z" fill={pump} />
      <path d={nozzle} fill={pump} />
      <path d={nozzle} fill="url(#cz-down)" />
      <rect x="29" y="42" width="32" height="20" rx="4" fill={pump} />
      <rect x="29" y="42" width="32" height="20" rx="4" fill="url(#cz-round)" />
      <path d={body} fill={c} />
      <path d="M8 98Q45 88 82 98V166Q45 176 8 166Z" fill={panel} />
      <path d={body} fill="url(#cz-round)" />
      <Label lines={lines} x={45} y={132} w={lines.length > 1 ? 60 : 68} h={lines.length > 1 ? 50 : 34} fill={ink} gap={7} />
    </>
  );
}

function SprayCan({ c, cap, lines, ink, band }: { c: string; cap: string; lines: string[]; ink: string; band?: string }) {
  return (
    <>
      <path d="M14 34V14Q14 0 28 0H52Q66 0 66 14V34Z" fill={cap} />
      <path d="M14 34V14Q14 0 28 0H52Q66 0 66 14V34Z" fill="url(#cz-round)" />
      {/* the nozzle, set back in its recess, and the rim the cap snaps onto */}
      <path d="M24 13Q24 6 31 6H49Q56 6 56 13V21Q56 27 40 27Q24 27 24 21Z" fill="#15204f" fillOpacity=".5" />
      <path d="M24 21Q24 27 40 27Q56 27 56 21" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="1.8" />
      <rect x="32" y="10" width="16" height="13" rx="4" fill={cap} />
      <rect x="32" y="10" width="16" height="13" rx="4" fill="url(#cz-round)" />
      <circle cx="40" cy="17" r="2.1" fill="#15204f" />
      <path d="M14 30H66" stroke="#15204f" strokeOpacity=".35" strokeWidth="1.8" />
      <path d="M4 54Q6 38 18 34H62Q74 38 76 54Z" fill="url(#cz-metal)" />
      <rect x="2" y="52" width="76" height="6" rx="3" fill="url(#cz-metal)" />
      <rect x="4" y="57" width="72" height="134" fill={c} />
      {band && <path d="M4 150Q40 136 76 150V191H4Z" fill={band} />}
      <rect x="4" y="57" width="72" height="134" fill="url(#cz-round)" />
      <Label lines={lines} x={40} y={lines.length > 1 ? 104 : 102} w={62} h={lines.length > 1 ? 66 : 50} fill={ink} />
      <rect x="2" y="190" width="76" height="7" rx="3" fill="url(#cz-metal)" />
    </>
  );
}

function BodySpray() {
  const body = "M4 44Q4 34 12 32H48Q56 34 56 44V188Q56 197 47 197H13Q4 197 4 188Z";
  return (
    <>
      <path d="M8 32V12Q8 0 20 0H40Q52 0 52 12V32Z" fill="#2a2a31" />
      <path d="M8 32V12Q8 0 20 0H40Q52 0 52 12V32Z" fill="url(#cz-round)" />
      <path d={body} fill="#23222b" />
      <path d="M4 112Q30 126 56 112V170Q30 184 4 170Z" fill="#0f5f6c" />
      <path d="M4 122Q30 136 56 122V132Q30 146 4 132ZM4 144Q30 158 56 144V149Q30 163 4 149Z" fill="#35c4cf" />
      <path d={body} fill="url(#cz-round)" />
      <Label lines={["Axe"]} x={30} y={74} w={40} h={42} fill={WHITE} />
    </>
  );
}

function Jug({ lavender = false, tag = false }: { lavender?: boolean; tag?: boolean }) {
  // The handle is a real opening: whatever stands behind the jug shows through.
  const hole = "M110 116C110 88 100 70 84 60C76 56 72 62 75 69C82 84 84 98 85 114Q86 122 94 122H104Q110 122 110 116Z";
  const outline = "M82 34H36C18 44 6 62 6 92V176Q6 192 22 192H118Q134 192 134 176V120C134 78 112 48 82 34Z";
  return (
    <>
      <rect x="40" y="9" width="38" height="28" rx="5" fill="#c81f2a" />
      <path d="M46 14V34M53 14V34M59 14V34M65 14V34M72 14V34" stroke="#7d0f18" strokeOpacity=".55" strokeWidth="2" />
      <rect x="40" y="9" width="38" height="28" rx="5" fill="url(#cz-round)" />
      {/* the clear measuring cup over the cap */}
      <path d="M34 5Q34 0 40 0H78Q84 0 84 5L81 23H37Z" fill="#eaf4fb" fillOpacity=".42" stroke="#fff" strokeOpacity=".85" strokeWidth="1.500" />
      <path d="M41 4L43 19" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d={outline + hole} fillRule="evenodd" fill="#df2b33" />
      <path d={outline + hole} fillRule="evenodd" fill="url(#cz-matte)" />
      {/* the thickness of the handle, on the side away from the light */}
      <path d="M110 116C110 88 100 70 84 60C78 57 74 60 74 65C90 72 101 90 102 122H104Q110 122 110 116Z" fill="#9c1420" />
      <path d="M12 136Q60 116 124 128V176Q64 190 14 178Z" fill={lavender ? "#ece4f4" : "#fff"} />
      {lavender && <path d="M13 164Q64 176 124 162V176Q64 190 14 178Z" fill="#9a7bc0" />}
      <path d="M15 116C15 84 24 60 44 48L49 54C33 66 24 86 23 116Z" fill="#fff" fillOpacity=".6" />
      <Label lines={["OMO"]} x={67} y={lavender ? 147 : 153} w={88} h={lavender ? 32 : 38} fill="#1f3fa8" />
      {tag && (
        <>
          <path d="M37 37L77 33L83 104L45 109Z" fill="#141c52" fillOpacity=".3" transform="translate(3 4)" />
          <path d="M35 37L76 33L82 104L43 109Z" fill="#fff" />
          <path d="M37 53L77.500 49L82 104L43 109Z" fill="#4e9bdc" />
          <path d="M39 76Q58 66 79.500 74L82 104L43 109Z" fill="#8cc3ec" />
          <circle cx="72" cy="98" r="9" fill="#fff" />
        </>
      )}
    </>
  );
}

/** A slim jug of softener, its handle cut through and its cap a cup. */
function SoftenerJug() {
  const outline = "M36 38C20 50 5 66 4 92V178Q4 196 20 196H84Q100 196 100 178V104C100 76 86 56 66 38Z";
  const hole = "M88 108C88 88 82 74 70 64C64 60 61 65 63 71C69 84 70 94 70 106Q70 114 77 114H82Q88 114 88 108Z";
  return (
    <>
      <path d="M34 6Q34 0 40 0H62Q68 0 68 6L70 40H32Z" fill="#fdf4f8" />
      <path d="M34 6Q34 0 40 0H62Q68 0 68 6L70 40H32Z" fill="url(#cz-round)" />
      <path d="M33 30H69" stroke="#a85f7d" strokeOpacity=".45" strokeWidth="1.6" />
      <path d={outline + hole} fillRule="evenodd" fill="#f3a9c4" />
      <path d={outline + hole} fillRule="evenodd" fill="url(#cz-matte)" />
      <path d="M88 108C88 88 82 74 70 64C66 62 63 63 62 67C74 76 80 90 80 114H82Q88 114 88 108Z" fill="#b9577e" />
      <path d="M4 124Q52 112 100 124V180Q52 192 4 180Z" fill="#fff4f8" />
      <path d="M10 104C11 80 20 64 32 54L36 59C25 70 18 84 17 104Z" fill="#fff" fillOpacity=".7" />
      <Label lines={["Comfort"]} x={52} y={152} w={84} h={27} fill="#27337f" />
    </>
  );
}

/** A clear-white jug with a green cap, so it never passes for the red one beside it. */
function DetergentJug() {
  const outline = "M44 36C22 46 4 64 4 96V176Q4 194 22 194H108Q126 194 126 176V122C126 82 106 52 82 36Z";
  const hole = "M104 118C104 92 96 76 82 66C75 62 71 67 74 74C81 88 82 100 82 115Q83 124 90 124H98Q104 124 104 118Z";
  return (
    <>
      <rect x="40" y="4" width="46" height="34" rx="6" fill="#1f9a4c" />
      <path d="M47 10V35M55 10V35M63 10V35M71 10V35M79 10V35" stroke="#0c5a2a" strokeOpacity=".5" strokeWidth="2" />
      <rect x="40" y="4" width="46" height="34" rx="6" fill="url(#cz-round)" />
      <path d={outline + hole} fillRule="evenodd" fill="#f6f8fb" />
      <path d={outline + hole} fillRule="evenodd" fill="url(#cz-matte)" />
      <path d="M104 118C104 92 96 76 82 66C76 63 72 65 73 71C88 80 96 98 96 124H98Q104 124 104 118Z" fill="#9aa7bb" />
      <path d="M4 134Q64 118 126 134V178Q64 192 4 178Z" fill="#8fd0ee" />
      <path d={outline} fill="none" strokeWidth="1.6" style={ON_WHITE} />
      <Label lines={["Persil"]} x={65} y={156} w={98} h={34} fill="#c9202f" />
    </>
  );
}

/** Dish soap you can see through, with a push-pull top. */
function DishBottle() {
  const body = "M22 34C20 46 6 54 6 74C6 88 12 96 12 110C12 122 4 132 4 148V184Q4 198 16 198H52Q64 198 64 184V148C64 132 56 122 56 110C56 96 62 88 62 74C62 54 48 46 46 34Z";
  return (
    <>
      <rect x="27" y="0" width="14" height="14" rx="4" fill="#fff" />
      <path d="M21 16Q21 11 27 11H41Q47 11 47 16V35H21Z" fill="#fff" />
      <path d="M21 16Q21 11 27 11H41Q47 11 47 16V35H21Z" fill="url(#cz-round)" />
      <path d={body} fill="#ffdf2b" />
      <path d="M6 72C22 78 46 78 62 70C62 88 56 96 56 110C56 122 64 132 64 148V166Q34 178 4 166V148C4 132 12 122 12 110C12 96 6 88 6 72Z" fill="#2f9e3f" />
      <path d={body} fill="url(#cz-round)" />
      <path d="M12 180Q34 188 56 180" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" fill="none" />
      <Label lines={["Sunlight"]} x={34} y={122} w={88} h={27} fill={WHITE} turn={-90} />
    </>
  );
}

/** A deodorant stick: a domed cap over a flat oval tube, and the dial it turns on. */
function Stick() {
  return (
    <>
      <path d="M5 58V26Q5 0 33 0T61 26V58Z" fill="#ffffff" />
      <path d="M5 58V26Q5 0 33 0T61 26V58Z" fill="url(#cz-round)" />
      <rect x="2" y="56" width="62" height="82" rx="6" fill="#1d63b8" />
      <path d="M2 108Q33 96 64 108V132Q64 138 58 138H8Q2 138 2 132Z" fill="#8ed2f0" />
      <rect x="2" y="56" width="62" height="82" rx="6" fill="url(#cz-round)" />
      <rect x="10" y="138" width="46" height="12" rx="3" fill="#dfe6ef" />
      <path d="M16 139V149M22 139V149M28 139V149M34 139V149M40 139V149M46 139V149M52 139V149" stroke="#7f8ca3" strokeWidth="2" />
      <path d="M5 58V26Q5 0 33 0T61 26V58" fill="none" strokeWidth="1.6" style={ON_WHITE} />
      <Label lines={["Rexona"]} x={33} y={82} w={54} h={20} fill={WHITE} />
    </>
  );
}

/** Bars wrapped together, with one out in front. */
function BarPack() {
  return (
    <>
      <Carton w={152} h={112} c="#1f6fc4" side="#174f94" label={<Label lines={["Lever", "2000"]} x={62} y={42} w={104} h={56} fill={WHITE} gap={7} />}>
        <path d="M0 84Q70 66 135 82V103H0Z" fill="#7fd6d0" />
      </Carton>
      <ellipse cx="116" cy="124" rx="44" ry="4" fill="#141c52" fillOpacity=".3" />
      <path d="M74 104C74 116 74 126 88 126H146C160 126 160 116 160 104Z" fill="#9fd0cf" />
      <path d="M88 88H146C164 88 165 116 146 116H88C70 116 70 88 88 88Z" fill="#e4f7f4" strokeWidth="1.6" style={ON_WHITE} />
      <path d="M86 95Q92 92 110 92" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
    </>
  );
}

/** The brand's name on a card that stands on the shelf, for when no pack drawn here is the one they mean. */
function NameSign({ name, w, h }: { name: string; w: number; h: number }) {
  const slim = h > w * 1.7;
  const words = name.split(" ");
  const lines = !slim && words.length === 2 ? words : [name];
  const tall = slim ? h * 0.86 : Math.min(h * 0.8, w * 0.72);
  const top = h - tall - 8;
  return (
    <>
      <path d={`M${w * 0.16} ${h - 14}h9l4 14h-17ZM${w * 0.84 - 9} ${h - 14}h9l4 14h-17Z`} fill="#8f6233" />
      <rect x="4" y={top + 4} width={w - 4} height={tall} rx="4" fill={NAVY} fillOpacity=".35" />
      <rect x="0" y={top} width={w - 4} height={tall} rx="4" fill="#fffdf3" />
      <rect x="5" y={top + 5} width={w - 14} height={tall - 10} rx="2" fill="none" stroke={NAVY} strokeWidth="2.5" />
      <Label lines={lines} x={(w - 4) / 2} y={top + tall / 2} w={slim ? tall - 34 : w - 34} h={slim ? w * 0.42 : tall * (lines.length > 1 ? 0.58 : 0.4)} fill={NAVY} turn={slim ? -90 : 0} />
    </>
  );
}

function BowlCleaner() {
  const body = "M30 62C18 72 8 88 8 106V184Q8 197 21 197H79Q92 197 92 184V96C92 80 84 68 74 60Z";
  const neck = "M28 66C34 54 38 46 40 34L70 42C70 50 72 56 77 64Q52 76 28 66Z";
  return (
    <>
      <path d="M52 0L62 3Q65 4 64 8L61 18L46 14L49 3Q50-1 52 0Z" fill="#26262c" />
      <path d="M40 14Q41 11 45 12L69 18Q73 19 72 23L68 42L35 33Z" fill="#17171b" />
      <path d="M44 15L38 32M52 17L46 35M60 19L55 37" stroke="#fff" strokeOpacity=".2" strokeWidth="2" />
      <path d={neck} fill="#f4f7f4" />
      <path d={neck} fill="url(#cz-matte)" />
      <path d={body} fill="#3fae2f" />
      <path d="M8 166Q50 154 92 166V184Q92 197 79 197H21Q8 197 8 184Z" fill="#a4dc3c" />
      <path d={body} fill="url(#cz-round)" />
      <Label lines={["Lime-", "A-Way"]} x={50} y={120} w={70} h={52} fill={WHITE} />
      <path d="M30 63Q52 74 74 61" stroke="#fff" strokeOpacity=".7" strokeWidth="2" fill="none" />
    </>
  );
}

/* ---------- bags and wrappers ---------- */

function Bag({ c, w = 126, h = 184, children, label, hole = false, window: pane, top: seal = c }: { c: string; w?: number; h?: number; children?: ReactNode; label: ReactNode; hole?: boolean; window?: string; top?: string }) {
  const body = `M3 16C-1 ${h * 0.3} -1 ${h * 0.7} 3 ${h - 15}H${w - 3}C${w + 1} ${h * 0.7} ${w + 1} ${h * 0.3} ${w - 3} 16Z`;
  const top = `M1 3${teeth(1, w - 1, 3, -3, 18)}V17H1Z`;
  const bottom = `M1 ${h - 3}${teeth(1, w - 1, h - 3, 3, 18)}V${h - 16}H1Z`;
  const folds = [0.14, 0.3, 0.46, 0.63, 0.8, 0.92];
  return (
    <>
      <path d={top} fill={seal} />
      <path d={bottom} fill={c} />
      <path d={body} fill={c} />
      {seal !== c && <path d={`M2 16H${w - 2}V34Q${w * 0.76} 24 ${w / 2} 30T2 32Z`} fill={seal} />}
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
      {label}
    </>
  );
}

/** A flow-wrapped bar with crimped ends. */
function Wrapper({ w, h, c, x = 0, y = 0, label, children }: { w: number; h: number; c: string; x?: number; y?: number; label: ReactNode; children?: ReactNode }) {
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
      {label}
    </g>
  );
}

function Bars({ colors, name, ink, w = 178, stripe, from = 0 }: { colors: string[]; name: string; ink: string; w?: number; stripe?: string; from?: number }) {
  const h = 46;
  return (
    <>
      {colors.map((c, i) => (
        <Wrapper key={i} w={w} h={h} c={c} x={[3, 9, 0, 6][i]} y={2 + (i + from) * (h + 2)} label={<Label lines={[name]} x={w / 2} y={stripe ? h / 2 - 5 : h / 2 + 1} w={w - 58} h={stripe ? 20 : 24} fill={ink} />}>
          {stripe && <path d={`M17 ${h - 13}H${w - 17}V${h - 6}H17Z`} fill={stripe} />}
        </Wrapper>
      ))}
    </>
  );
}

/** Three wrapped bars, and one bitten open on top: chocolate, caramel, peanuts, nougat. */
function PeanutBars() {
  return (
    <>
      <path d="M20 14Q20 6 30 6H128L122 13L130 20L121 28L129 36L122 48H30Q20 48 20 40Z" fill="#4a2413" />
      <path d="M20 14Q20 6 30 6H128L124 11H32Q26 11 25 16V42Q20 42 20 38Z" fill="#8a5232" />
      <path d="M122 13L130 20L121 28L129 36L122 48L158 44Q166 27 156 11L128 6Z" fill="#4a2413" />
      <path d="M124 15L132 20L124 27L131 35L125 43L153 40Q159 27 151 15Z" fill="#f1dcae" />
      <path d="M124 15L132 20L126 25.500L157 25Q157 20 151 15Z" fill="#d98f35" />
      {[
        [136, 20],
        [147, 21],
      ].map(([x, y]) => (
        <ellipse key={x} cx={x} cy={y} rx="5.500" ry="4" fill="#f7e6bd" stroke="#a5672a" strokeWidth="1.500" />
      ))}
      <path d="M34 20Q70 14 112 19M34 34Q70 29 112 33" stroke="#8a5232" strokeWidth="3" strokeLinecap="round" fill="none" />
      <Bars colors={["#6b3a1e", "#5c3018", "#6b3a1e"]} name="Snickers" ink="#ffffff" stripe="#d98f35" from={1} />
    </>
  );
}

function CupPacks() {
  const one = (y: number, x: number) => (
    <g transform={`translate(${x} ${y})`}>
      <Wrapper w={136} h={78} c="#f47a1f" label={<Label lines={["Reese’s"]} x={68} y={40} w={92} h={34} fill="#fff" />} />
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
      <rect x="11" y="1" width="158" height="42" rx="7" fill="url(#cz-down)" />
      <path d="M20 6H158" stroke="#fff" strokeOpacity=".7" strokeWidth="2.500" strokeLinecap="round" />
      <Label lines={["Mentos"]} x={104} y={23} w={106} h={23} fill={ink} />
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

/** A square chew in waxed paper, its ends folded in. */
function Chew({ x, y, a, c }: { x: number; y: number; a: number; c: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <path d="M-15-12L15-15L18 14L-13 17Z" fill={NAVY} fillOpacity=".28" transform="translate(1.500 3)" />
      <path d="M-15-14L15-15L16 14L-15 15Z" fill={c} />
      <path d="M-15-14L-4 0L-15 15ZM15-15L5 0L16 14Z" fill="#fff" fillOpacity=".42" />
      <path d="M-15 15L-4 0L5 0L16 14Z" fill={NAVY} fillOpacity=".2" />
      <path d="M-15-14L-4 0M15-15L5 0M-4 0H5" stroke="#fff" strokeOpacity=".8" strokeWidth="1.500" />
    </g>
  );
}

function ChewBag() {
  return (
    <Bag c="#ffcb1f" label={
        <g transform="matrix(1 0 0 1.1 0 -6.1)">
          <Label lines={["Starburst"]} x={63} y={61} w={112} h={52} fill="#c21f4b" />
        </g>
      }>
      <path d="M2 112Q40 94 63 104T124 98V170H2Z" fill="#f47aa8" />
      {(
        [
          [26, 124, -14, "#f4742a"],
          [60, 118, 10, "#ef4b7b"],
          [95, 124, -8, "#ffd93b"],
          [40, 150, 18, "#e3342f"],
          [78, 150, -12, "#f4742a"],
          [104, 150, 16, "#ef4b7b"],
        ] as const
      ).map(([x, y, a, c]) => (
        <Chew key={`${x}`} x={x} y={y} a={a} c={c} />
      ))}
    </Bag>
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
      <rect y="8" width="144" height="30" fill="url(#cz-face)" />
      <Label lines={["Trident"]} x={54} y={23} w={88} h={18} fill={WHITE} />
    </g>
  );
  return (
    <>
      {slab(154, 0, "#12824f", "#a8e08a")}
      {slab(123, 6, "#d93a68", "#7ed07c")}
      {slab(92, 1, "#12824f", "#a8e08a")}
      {slab(61, 5, "#1667b8", "#8fd3f4")}
      {slab(30, 0, "#12824f", "#a8e08a")}
      {slab(0, 6, "#2a9f8b", "#d6f3ea")}
    </>
  );
}

/** Slim black packs, the top one slid open on its tray of gum. */
function GumPacks() {
  const pack = (y: number, x: number) => (
    <g key={y} transform={`translate(${x} ${y})`}>
      <path d="M0 9L12 1H156L144 9Z" fill="#4a4c5a" />
      <path d="M144 9L156 1V37L144 46Z" fill="#0c0c12" />
      <rect y="9" width="144" height="37" fill="#1c1c25" />
      <path d="M0 9H144L122 20H0Z" fill="#fff" fillOpacity=".09" />
      <path d="M118 46L132 9H144V46Z" fill="#7fd3f2" />
      <path d="M110 46L124 9H128L114 46Z" fill="#d9f3fd" />
      <path d="M0 9.600H144" stroke="#fff" strokeOpacity=".5" strokeWidth="1.200" />
      <Label lines={["Dentyne"]} x={56} y={28} w={92} h={20} fill={WHITE} />
    </g>
  );
  const pieces = [0, 1, 2, 3, 4, 5].map((i) => 16 + i * 22);
  return (
    <>
      <path d="M2 24L16 4H154L142 24Z" fill="#dfe6ef" />
      <path d="M2 24H142V32H2Z" fill="#aab6c8" />
      <path d="M142 24L154 4V12L142 32Z" fill="#8794aa" />
      {pieces.map((x) => (
        <g key={x}>
          <path d={`M${x - 6} 20L${x + 2} 8H${x + 16}L${x + 9} 20Z`} fill="#8fa0ba" transform="translate(1.500 2.500)" />
          <path d={`M${x - 6} 20L${x + 2} 7H${x + 16}L${x + 9} 20Z`} fill="#fff" />
          <path d={`M${x - 6} 20H${x + 9}V23H${x - 6}Z`} fill="#c9d6e8" />
        </g>
      ))}
      {pack(26, 2)}
      {pack(66, 6)}
      {pack(106, 0)}
      {pack(146, 4)}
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
      <path d={shadeOf(x, y, 21)} fill="#5a2c06" fillOpacity=".45" />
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
      <path d="M4 14L14 4H160V160L150 170H4ZM4 14H150V170M150 14L160 4" fill="none" strokeWidth="1.8" strokeLinejoin="round" style={ON_WHITE} />
      <path d="M4 58H150V108H4Z" fill="#6a2f16" />
      <path d="M150 58L160 48V98L150 108Z" fill="#451b0b" />
      <path d="M4 61.500H150M4 104.500H150" stroke="#e2ad3f" strokeWidth="2" />
      <Label lines={["Ferrero", "Rocher"]} x={77} y={83} w={112} h={34} fill="#ffdf94" gap={5} />
      <path d="M12 22L56 22L14 160L12 160Z" fill="#fff" fillOpacity=".13" />
    </>
  );
}

function StandUpPouch({ fruit = true }: { fruit?: boolean }) {
  const body = "M5 4Q5 0 9 0H121Q125 0 125 4L130 176Q130 186 118 188Q65 198 12 188Q0 186 0 176Z";
  return (
    <>
      <path d={body} fill="#dfe6ec" />
      <path d="M1.500 116Q65 106 128.500 116L130 176Q130 186 118 188Q65 198 12 188Q0 186 0 176Z" fill="#f6f1e6" />
      <rect x="10" y="37" width="110" height="78" rx="4" fill="#f6dd96" />
      <path d="M10 99H120V111Q120 115 116 115H14Q10 115 10 111Z" fill="#5b3f9a" />
      <path d="M53 11a5 5 0 0 1 5-5h14a5 5 0 0 1 0 10H58a5 5 0 0 1-5-5Z" fill={NAVY} />
      <path d="M4 25H126M4 29H126" stroke="#000" strokeOpacity=".2" strokeWidth="1.500" />
      {fruit && (
      <>
      <g transform="translate(41 152) scale(.84)">
        <path d="M-3-26C-12-40-20-38-24-34-16-34-10-30-6-22ZM2-26C2-42 8-48 14-50 12-42 12-34 8-24ZM0-26C-4-42-8-46-12-50-12-40-10-32-4-24Z" fill="#23803f" />
        <ellipse cx="0" cy="4" rx="21" ry="28" fill="#f2922b" />
        <path d="M-17-12L14 24M-20 0L4 30M-8-22L20 10M17-12L-14 24M20 0L-4 30M8-22L-20 10" stroke="#a9560f" strokeWidth="1.800" />
        <path d="M14-17C27 0 22 32 0 32C-6 32-11 29-15 24C4 26 16 8 14-17Z" fill="#8c3c06" fillOpacity=".38" />
        <path d="M-15-4Q-14-14-7-19" stroke="#fff" strokeOpacity=".85" strokeWidth="3.500" strokeLinecap="round" fill="none" />
      </g>
      <g transform="translate(89 157) scale(.92)">
        <path d="M-25 6C-26-14-10-26 8-22 24-18 28 0 20 14 12 26-22 26-25 6Z" fill="#f0503c" />
        <path d="M-25 6C-27-6-22-15-15-19C-18 0-6 14 23 8C18 24-22 27-25 6Z" fill="#ffb02e" />
        <path d="M22-6C27 14 8 26-10 21C8 20 20 10 22-6Z" fill="#7c1420" fillOpacity=".34" />
        <path d="M-9-13Q-2-18 7-16" stroke="#fff" strokeOpacity=".85" strokeWidth="3.500" strokeLinecap="round" fill="none" />
        <path d="M6-22C10-32 20-34 28-30 24-22 14-20 6-22Z" fill="#23803f" />
      </g>
      </>
      )}
      <path d="M4 172Q65 160 126 172" stroke="#000" strokeOpacity=".14" strokeWidth="2" fill="none" />
      <path d={body} fill="url(#cz-matte)" />
      <path d="M9 40C6 70 6 110 8 150C12 112 13 72 9 40Z" fill="#fff" fillOpacity=".5" />
      <Label lines={["TropiGo", "Hawai’i"]} x={65} y={68} w={98} h={48} fill="#5b3f9a" gap={6} />
    </>
  );
}

function BurgerBag({ burger = true }: { burger?: boolean }) {
  return (
    <Bag c="#7a4bc2" hole window="#ffd9e6" label={<Label lines={["eFrutti"]} x={63} y={60} w={94} h={42} fill={WHITE} />}>
      {burger && (
      <g transform="translate(63 128)">
        <ellipse cx="0" cy="26" rx="40" ry="6" fill="#000" fillOpacity=".16" />
        <path d="M-36 12H36V16Q36 26 24 26H-24Q-36 26-36 16Z" fill="#e79a3c" />
        <path d="M-39 6Q-30 0-20 6T0 6T20 6T39 6V13H-39Z" fill="#63b345" />
        <rect x="-37" y="-2" width="74" height="9" rx="4" fill="#d8323a" />
        <path d="M-37-8H37V-1H-37Z" fill="#ffd21c" />
        <path d="M-36-9Q-36-32 0-32T36-9Z" fill="#f0a948" />
        <path d="M36-9Q36-32 6-32Q24-26 22-9Z" fill="#a85a14" fillOpacity=".4" />
        <path d="M-25-19Q-16-27-2-27" stroke="#fff" strokeOpacity=".9" strokeWidth="3.500" strokeLinecap="round" fill="none" />
      </g>
      )}
    </Bag>
  );
}

/** Round ears, short arms, sitting up. */
function GummyBear({ x, y, a, c }: { x: number; y: number; a: number; c: string }) {
  const body = "M-6-21A5.500 5.500 0 1 0-12-12Q-11-7-8-4Q-17-7-17-1Q-17 4-10 5V9Q-17 10-16 17Q-14 22-6 20H6Q14 22 16 17Q17 10 10 9V5Q17 4 17-1Q17-7 8-4Q11-7 12-12A5.500 5.500 0 1 0 6-21Q0-24-6-21Z";
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <path d={body} fill={NAVY} fillOpacity=".22" transform="translate(1.500 3)" />
      <path d={body} fill={c} />
      <path d="M12-12Q11-7 8-4Q17-7 17-1Q17 4 10 5V9Q17 10 16 17Q14 22 6 20H-3Q6 14 5 4Q4-2 8-8Q10-14 6-21L12-24Q18-16 12-12Z" fill={NAVY} fillOpacity=".22" />
      <path d="M-4-13h.01M4-13h.01" stroke={NAVY} strokeOpacity=".6" strokeWidth="3" strokeLinecap="round" />
      <path d="M-3-8Q0-6 3-8" stroke={NAVY} strokeOpacity=".5" strokeWidth="1.800" strokeLinecap="round" fill="none" />
      <path d="M-6 0Q-7 6-5 12" stroke="#fff" strokeOpacity=".8" strokeWidth="3" strokeLinecap="round" fill="none" />
    </g>
  );
}

/** A sugared gummy figure: head, arms out, feet apart. */
function Gummy({ x, y, a, c }: { x: number; y: number; a: number; c: string }) {
  const body = "M0-24A9.500 9.500 0 0 1 8-9L16-11Q20-10 19-6T14-2L9 0V8L14 17Q14 22 9 22T2 17L0 13L-2 17Q-4 22-9 22T-14 17L-9 8V0L-14-2Q-19-2-19-6T-16-11L-8-9A9.500 9.500 0 0 1 0-24Z";
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <path d={body} fill={NAVY} fillOpacity=".22" transform="translate(1.500 3)" />
      <path d={body} fill={c} />
      <path d="M8-9L16-11Q20-10 19-6T14-2L9 0V8L14 17Q14 22 9 22T2 17L3 0Q4-6 4-10Q8-14 6-21Q12-15 8-9Z" fill={NAVY} fillOpacity=".24" />
      <path d={dots([[-4, -17], [2, -14], [-13, -7], [-4, -4], [2, 2], [-5, 7], [-8, 17], [7, 16], [13, -6], [4, 9]])} stroke="#fff" strokeOpacity=".92" strokeWidth="2.600" strokeLinecap="round" />
    </g>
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
  lysol: <SprayCan c="#1f8fd6" cap="#ffffff" lines={["Lysol"]} ink={WHITE} band="#eaf5fd" />,
  "air-wick": <SprayCan c="#3f9a3f" cap="#7440a8" lines={["Air", "Wick"]} ink={WHITE} band="#c9b2ea" />,
  omo: <Jug />,
  "lime-a-way": <BowlCleaner />,
  tresemme: <Bottle shape="square" c="#26232b" cap="#0f0e12" name="TRESemmé" ink={WHITE} />,
  sunsilk: <Bottle shape="round" c="#ef3f8f" cap="#f98dbb" name="Sunsilk" ink={WHITE} />,
  "cream-silk": <Bottle shape="upside" c="#f1eef2" cap="#e5246b" name="Cream Silk" lines={["Cream", "Silk"]} ink="#6b2a86" />,
  suave: <Bottle shape="tapered" c="#c21f45" cap="#ffffff" name="Suave" ink={WHITE} />,
  dove: <SoapBoxes />,
  "dove-pump": (
    <g transform="translate(37 -2)">
      <PumpBottle c="#ffffff" pump="#e9eef6" panel="#1f3f8c" lines={["Dove"]} ink={WHITE} />
    </g>
  ),
  "lysol-pump": (
    <g transform="translate(0 22) scale(.888)">
      <PumpBottle c="#bfe4f7" pump="#ffffff" panel="#1f8fd6" lines={["Lysol"]} ink={WHITE} />
    </g>
  ),
  "best-foods-squeeze": (
    <g transform="translate(27.500 0) scale(.886)">
      <Bottle shape="upside" c="#fbf1d2" cap="#2447b8" name="Best Foods" lines={["Best", "Foods"]} ink="#1d3a9c" band="#ffd21c" />
    </g>
  ),
  comfort: <SoftenerJug />,
  persil: <DetergentJug />,
  sunlight: <DishBottle />,
  rexona: (
    <g transform="scale(1.2)">
      <Stick />
    </g>
  ),
  "lever-2000": <BarPack />,
  vaseline: <JellyJars />,
  "vaseline-tube": <JellyTube />,
  "vaseline-bottle": (
    <g transform="translate(20 -9)">
      <Bottle shape="round" c="#f4d24a" cap="#1f56c0" name="Vaseline" ink="#173f96" />
    </g>
  ),
  axe: <BodySpray />,
  "st-ives": <Bottle shape="upside" c="#7cc142" cap="#ffffff" name="St. Ives" ink={NAVY} band="#ffffff" />,
  lifebuoy: <PumpBottle c="#ffffff" pump="#d9202e" panel="#d9202e" lines={["Life", "buoy"]} ink={WHITE} />,
  snickers: <PeanutBars />,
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
      <CerealBox c="#cc2348" lines={["Lucky", "Charms"]} ink="#ffe27a" panel="#fff6e6">
        {scatter(CEREAL_SPOTS, (x, y, a, i) =>
          i % 2 ? <Lentil x={x} y={y} r={15} c={turnOf(["#f59ac0", "#8fb8f2", "#ffd76a"], i)} a={a} /> : <Square x={x} y={y} s={24} c="#e2b266" a={a} marks="dots" />,
        )}
      </CerealBox>
  ),
  trix: (
      <CerealBox c="#d9232e" side="#a8141f" lines={["Trix"]} ink="#13803f" plate="#fff6c9">
        {scatter([...CEREAL_SPOTS, [10, 172, 0], [57, 178, 0]], (x, y, _a, i) => (
          <Puff x={x} y={y - 4} r={19} c={turnOf(["#e0503f", "#eb9a3c", "#ecc94a", "#79b05a", "#9c78bd", "#6d9ccc"], i)} seed={i} />
        ))}
      </CerealBox>
  ),
  "cocoa-puffs": (
      <CerealBox c="#5a2a19" lines={["Cocoa", "Puffs"]} ink={WHITE} panel="#f3b04a">
        {scatter([...CEREAL_SPOTS, [10, 170, 0], [57, 182, 0]], (x, y, _a, i) => (
          <Ball x={x} y={y - 2} r={19} c={i % 2 ? "#8a4a26" : "#6b351b"} />
        ))}
      </CerealBox>
  ),
  "golden-grahams": (
      <CerealBox c="#ffc928" lines={["Golden", "Grahams"]} ink="#5a2d91" panel="#fff3d0">
        {scatter(CEREAL_SPOTS, (x, y, a) => (
          <Square x={x} y={y} s={33} c="#e8ab45" a={a} marks="dots" />
        ))}
      </CerealBox>
  ),
  "cinnamon-toast-crunch": (
      <CerealBox c="#ffffff" side="#d9592a" lines={["Cinnamon", "Toast", "Crunch"]} ink="#c8401c" panel="#e8743a">
        {scatter(CEREAL_SPOTS, (x, y, a) => (
          <Square x={x} y={y + 8} s={34} c="#e9b877" a={a} marks="lines" />
        ))}
      </CerealBox>
  ),
  "chex-mix": (
      <Bag c="#0f7fcb" w={130} h={188} window="#fff0cf" label={<Label lines={["Chex", "Mix"]} x={65} y={60} w={92} h={60} fill={WHITE} gap={7} />}>
        <Square x={34} y={134} s={27} c="#e8b765" a={12} marks="dots" />
        <Square x={98} y={146} s={27} c="#8a4a20" a={-16} marks="dots" />
        <g fill="none" stroke="#a65a1e" strokeWidth="6.500" strokeLinecap="round">
          <path d="M52 146C48 126 64 122 68 134C72 122 90 128 82 146C78 156 58 156 52 146M58 153L74 136M77 153L62 136" />
        </g>
        <Ring x={42} y={158} r={8} c="#d99a3d" />
      </Bag>
  ),
  "mms": (
      <Bag c="#5b2c17" label={<Label lines={["M&M’s"]} x={64} y={66} w={96} h={50} fill={WHITE} />}>
        {scatter(PILE, (x, y, a, i) => (
          <Lentil x={x} y={y} r={18} c={turnOf(CANDY, i * 5 + 1)} a={a} />
        ))}
      </Bag>
  ),
  skittles: (
      <Bag c="#d3222f" label={<Label lines={["Skittles"]} x={64} y={64} w={98} h={46} fill={WHITE} />}>
        {scatter([...PILE, [24, 112, 0], [100, 106, 0]], (x, y, _a, i) => (
          <Ball x={x} y={y - 2} r={i % 2 ? 14 : 16} c={turnOf(["#ffd21c", "#38a34a", "#7a4bc2", "#f58a1f"], i)} />
        ))}
      </Bag>
  ),
  trolli: (
      <Bag c="#57b9e8" hole window="#fff6c9" label={<Label lines={["Trolli"]} x={64} y={60} w={94} h={46} fill="#b01260" />}>
        {scatter(
          [
            [33, 138, -8],
            [64, 141, 3],
            [95, 137, 9],
          ],
          (x, y, a, i) => (
            <GummyBear x={x} y={y} a={a} c={turnOf(["#e3342f", "#38a34a", "#f58a1f"], i)} />
          ),
        )}
      </Bag>
  ),
  "sour-patch-kids": (
      <Bag c="#ffe23d" top="#2c8fdd" hole label={<Label lines={["Sour", "Patch", "Kids"]} x={64} y={73} w={88} h={72} fill="#1d6b34" gap={6} />}>
        {scatter(
          [
            [27, 142, -12],
            [63, 146, 4],
            [99, 141, 14],
          ],
          (x, y, a, i) => (
            <Gummy x={x} y={y} a={a} c={turnOf(["#e3342f", "#2f7fe0", "#38a34a"], i)} />
          ),
        )}
      </Bag>
  ),
  efrutti: <BurgerBag />,
  "efrutti-plain": <BurgerBag burger={false} />,
  "tropigo-hawaii": <StandUpPouch />,
  "tropigo-plain": <StandUpPouch fruit={false} />,
  hersheys: <Bars colors={["#4a2214", "#5a2b1a", "#4a2214", "#5a2b1a"]} name="Hershey’s" ink="#f3e7d8" />,
  mars: <Bars colors={["#1a1a20", "#232329", "#1a1a20", "#232329"]} name="Mars" ink="#ff3b30" stripe="#c99a3c" />,
  "milky-way": <Bars colors={["#2b3f8f", "#334aa3", "#2b3f8f", "#334aa3"]} name="Milky Way" ink="#ffffff" stripe="#8a5a34" />,
  kinder: <Bars colors={["#ffffff", "#ffffff", "#ffffff", "#ffffff"]} name="Kinder" ink="#d8432a" stripe="#f58a1f" />,
  reeses: <CupPacks />,
  mentos: <Rolls />,
  starburst: <ChewBag />,
  trident: <GumStack />,
  dentyne: <GumPacks />,
  "ferrero-rocher": <FoilBalls />,
};

/** A phone number standing on a shelf of the wall. */
export function NumberShelf({ text }: { text: string }) {
  return (
    <svg viewBox="0 0 620 114" aria-hidden="true" focusable="false">
      <Word t={text} x={310} y={41} w={612} cap={56} fill="currentColor" />
      <path d="M0 102H620V106H0Z" fill="#6d7cc4" />
      <path d="M0 106H620V114H0Z" fill="#18225c" />
    </svg>
  );
}

/** `drawing` is for when the usual pack doesn't show what they asked for. It fills the same box. */
export function Pack({ id, name = "", drawing = id, className }: { id: string; name?: string; drawing?: string; className?: string }) {
  const { w, h } = sizeOf(id);
  return (
    <svg className={className} viewBox={`0 0 ${w} ${h}`} data-drawing={drawing} aria-hidden="true" focusable="false">
      {drawing === SIGN ? <NameSign name={name} w={w} h={h} /> : <use href={`#cz-p-${drawing}`} width={w} height={h} />}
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
