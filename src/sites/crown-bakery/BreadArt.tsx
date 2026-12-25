import { memo, type ReactNode } from "react";
import { r1, seeded } from "./random";

/**
 * The breads, drawn. Every loaf is built the way it looks on a counter: crust first, then the
 * cut face, then what the baker did to it (score, seed, flour). Light comes from the upper left.
 */
type Tone = "white" | "gold" | "brown" | "rye" | "dark" | "egg";

const CRUST: Record<Tone, [string, string, string]> = {
  white: ["#f2c67f", "#d5964a", "#985c28"],
  gold: ["#eeb862", "#c97e34", "#84491c"],
  brown: ["#dca462", "#ad6d36", "#6e3f1b"],
  rye: ["#cf9759", "#9c6232", "#5d3518"],
  dark: ["#9a664a", "#693f2b", "#3a2115"],
  egg: ["#fbd077", "#dc9238", "#93501a"],
};
const CRUMB: Record<Tone, [string, string, string]> = {
  white: ["#fffbee", "#fbf0d4", "#e8d3a5"],
  gold: ["#fef4dc", "#f4e2b9", "#d8ba85"],
  brown: ["#f0d9ae", "#dfc08d", "#bb9159"],
  rye: ["#ead4ad", "#d5b688", "#a98257"],
  dark: ["#9a6a4f", "#7c5139", "#543322"],
  egg: ["#fff0bd", "#f8dc8c", "#d9ac52"],
};
const TONES = Object.keys(CRUST) as Tone[];

/** Gradients and textures shared by every drawing. Render once per page. */
export const BreadDefs = memo(function BreadDefs() {
  return (
    <svg className="cb-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        {TONES.map((tone) => (
          <g key={tone}>
            <linearGradient id={`cb-crust-${tone}`} x1="0.2" y1="0" x2="0.55" y2="1">
              <stop offset="0" stopColor={CRUST[tone][0]} />
              <stop offset="0.45" stopColor={CRUST[tone][1]} />
              <stop offset="1" stopColor={CRUST[tone][2]} />
            </linearGradient>
            <radialGradient id={`cb-round-${tone}`} cx="0.36" cy="0.24" r="0.86">
              <stop offset="0" stopColor={CRUST[tone][0]} />
              <stop offset="0.5" stopColor={CRUST[tone][1]} />
              <stop offset="1" stopColor={CRUST[tone][2]} />
            </radialGradient>
            <radialGradient id={`cb-crumb-${tone}`} cx="0.42" cy="0.4" r="0.75">
              <stop offset="0" stopColor={CRUMB[tone][0]} />
              <stop offset="0.68" stopColor={CRUMB[tone][1]} />
              <stop offset="1" stopColor={CRUMB[tone][2]} />
            </radialGradient>
          </g>
        ))}
        <radialGradient id="cb-shine" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff4d0" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff4d0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cb-ground" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#03130d" stopOpacity="0.62" />
          <stop offset="0.6" stopColor="#03130d" stopOpacity="0.32" />
          <stop offset="1" stopColor="#03130d" stopOpacity="0" />
        </radialGradient>
        {/* Uneven browning on crust: broad, soft and slight, with a fine grain over it. */}
        <filter id="cb-bake" x="-2%" y="-2%" width="104%" height="104%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.016 0.034" numOctaves="2" seed="4" result="n" />
          <feColorMatrix in="n" values="0 0 0 0 .36  0 0 0 0 .15  0 0 0 0 .03  0 0 0 1.5 -.6" result="broad" />
          <feTurbulence type="fractalNoise" baseFrequency="0.5 0.7" numOctaves="2" seed="8" result="g" />
          <feColorMatrix in="g" values="0 0 0 0 .3  0 0 0 0 .13  0 0 0 0 .04  0 0 0 .8 -.36" result="grain" />
          <feMerge result="both">
            <feMergeNode in="broad" />
            <feMergeNode in="grain" />
          </feMerge>
          <feComposite in="both" in2="SourceAlpha" operator="in" result="on" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="on" />
          </feMerge>
        </filter>
        {/* The open texture of a cut face. */}
        <filter id="cb-open" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.24 0.3" numOctaves="3" seed="9" result="n" />
          <feColorMatrix in="n" values="0 0 0 0 .58  0 0 0 0 .37  0 0 0 0 .16  0 0 0 1.5 -.78" result="holes" />
          <feComposite in="holes" in2="SourceAlpha" operator="in" result="on" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="on" />
          </feMerge>
        </filter>
        {/* Fine crumbs, for pan de sal. */}
        <filter id="cb-crumbs" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.42" numOctaves="2" seed="3" result="n" />
          <feColorMatrix in="n" values="0 0 0 0 1  0 0 0 0 .93  0 0 0 0 .76  0 0 0 5 -2.6" result="dust" />
          <feComposite in="dust" in2="SourceAlpha" operator="in" />
        </filter>
        {/* Flour that sits in patches. */}
        <filter id="cb-flour" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.11 0.13" numOctaves="3" seed="21" result="n" />
          <feColorMatrix in="n" values="0 0 0 0 1  0 0 0 0 .98  0 0 0 0 .92  0 0 0 4 -1.75" result="dust" />
          <feComposite in="dust" in2="SourceAlpha" operator="in" />
        </filter>
      </defs>
    </svg>
  );
});

function Ground({ cx = 120, cy = 148, rx = 104, ry = 11 }: { cx?: number; cy?: number; rx?: number; ry?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#cb-ground)" />;
}

/** A few larger bubbles, so a cut face doesn't read as flat paper. */
function Pores({ w, h, seed, tone, n = 16 }: { w: number; h: number; seed: number; tone: Tone; n?: number }) {
  const rand = seeded(seed);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = r1((rand() - 0.5) * w * 0.8);
        const y = r1(-h * (0.1 + rand() * 0.74));
        const r = 0.9 + rand() * 1.7;
        return <ellipse key={i} cx={x} cy={y} rx={r1(r * 1.35)} ry={r1(r)} transform={`rotate(${r1(rand() * 90 - 45)} ${x} ${y})`} fill={CRUMB[tone][2]} opacity="0.8" />;
      })}
    </>
  );
}

type Profile = "square" | "dome" | "oval";

/** The cut face of a loaf, standing on y = 0 and centred on x = 0. */
function profile(kind: Profile, w: number, h: number): string {
  const a = w / 2;
  if (kind === "square") {
    return `M${-a + 5},0 Q${-a},0 ${-a},-5 L${-a - 1},${-h + 9} Q${-a - 1},${-h} ${-a + 9},${-h} Q0,${-h - 3} ${a - 9},${-h} Q${a + 1},${-h} ${a + 1},${-h + 9} L${a},-5 Q${a},0 ${a - 5},0 Z`;
  }
  if (kind === "dome") {
    return `M${-a + 6},0 Q${-a},0 ${-a},-6 L${-a},${-h * 0.5} C${-a - 9},${-h * 0.58} ${-a - 7},${-h * 0.86} ${-a * 0.62},${-h * 0.95} Q0,${-h * 1.08} ${a * 0.62},${-h * 0.95} C${a + 7},${-h * 0.86} ${a + 9},${-h * 0.58} ${a},${-h * 0.5} L${a},-6 Q${a},0 ${a - 6},0 Z`;
  }
  return `M${-a * 0.66},0 C${-a * 1.08},0 ${-a * 1.1},${-h * 0.5} ${-a * 0.82},${-h * 0.76} Q${-a * 0.4},${-h * 1.05} ${a * 0.1},${-h} C${a * 0.8},${-h * 0.96} ${a * 1.12},${-h * 0.5} ${a * 0.86},${-h * 0.16} Q${a * 0.76},0 ${a * 0.5},0 Z`;
}

interface LoafSpec {
  kind: Profile;
  tone: Tone;
  w: number;
  h: number;
  /** Where the cut face stands. */
  x: number;
  y: number;
  /** How far the loaf runs back. */
  dx: number;
  dy: number;
  /** Slices marked along the loaf; 0 leaves it whole. */
  slices?: number;
  crust?: number;
  topping?: (x: number, y: number, t: number, i: number) => ReactNode;
  toppingCount?: number;
  seed?: number;
}

/** A loaf seen from the cut end. Drawn back to front, one thin step at a time. */
function Loaf({ kind, tone, w, h, x, y, dx, dy, slices = 0, crust = 4.5, topping, toppingCount = 60, seed = 1 }: LoafSpec) {
  const outer = profile(kind, w, h);
  const inner = profile(kind, w - crust * 2, h - crust * 2);
  const steps = Math.max(12, Math.round(Math.hypot(dx, dy) / 3));
  const every = slices ? steps / slices : 0;
  const body = [];
  for (let i = steps; i >= 1; i--) {
    const t = i / steps;
    const cut = every > 0 && i < steps && Math.floor(i / every) !== Math.floor((i - 1) / every);
    body.push(
      <path
        key={i}
        d={outer}
        transform={`translate(${r1(x + dx * t)} ${r1(y + dy * t)}) scale(${r1((1 - 0.1 * t) * 100) / 100})`}
        fill={cut ? CRUMB[tone][1] : `url(#cb-crust-${tone})`}
        stroke={cut ? CRUST[tone][2] : "none"}
        strokeWidth={cut ? 1.4 : 0}
        strokeOpacity="0.6"
      />,
    );
  }
  const rand = seeded(seed);
  const bits = topping
    ? Array.from({ length: toppingCount }, (_, i) => {
        const t = rand();
        const a = rand() * 2 - 1;
        const s = 1 - 0.1 * t;
        const top = kind === "square" ? h : h * (1.03 - 0.12 * a * a - (Math.abs(a) > 0.8 ? 0.1 : 0));
        return topping(x + dx * t + a * w * 0.47 * s, y + dy * t - top * s + 1.5, t, i);
      })
    : null;
  return (
    <g>
      <g filter="url(#cb-bake)">{body}</g>
      {bits}
      <g transform={`translate(${x} ${y})`}>
        <path d={outer} fill={`url(#cb-crust-${tone})`} />
        <g transform={`translate(0 ${-crust})`} filter="url(#cb-open)">
          <path d={inner} fill={`url(#cb-crumb-${tone})`} />
          <Pores w={w} h={h} seed={seed + 40} tone={tone} />
        </g>
      </g>
    </g>
  );
}

/** One loose slice, tipped forward from the loaf. */
function Slice({ kind, tone, w, h, x, y, rot, depth = 7, crust = 4.5 }: { kind: Profile; tone: Tone; w: number; h: number; x: number; y: number; rot: number; depth?: number; crust?: number }) {
  const outer = profile(kind, w, h);
  const layers = [];
  for (let i = depth; i >= 1; i--) layers.push(<path key={i} d={outer} transform={`translate(${i} ${-i * 0.35})`} fill={`url(#cb-crust-${tone})`} />);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d={outer} transform={`translate(${depth + 5} -1)`} fill="#6b3a14" opacity="0.4" />
      <g filter="url(#cb-bake)">{layers}</g>
      <path d={outer} fill={`url(#cb-crust-${tone})`} />
      <g transform={`translate(0 ${-crust})`} filter="url(#cb-open)">
        <path d={profile(kind, w - crust * 2, h - crust * 2)} fill={`url(#cb-crumb-${tone})`} />
        <Pores w={w} h={h} seed={Math.round(x)} tone={tone} />
      </g>
    </g>
  );
}

const oat = (seed: number) => {
  const rand = seeded(seed);
  return (x: number, y: number, _t: number, i: number) => {
    const rot = r1(rand() * 180);
    const k = rand();
    const fill = k < 0.5 ? "#f3dfb4" : k < 0.8 ? "#3a2415" : "#d8a657";
    return <ellipse key={i} cx={r1(x)} cy={r1(y + rand() * 3)} rx={k < 0.5 ? 3.4 : 2.1} ry={k < 0.5 ? 1.8 : 1.1} transform={`rotate(${rot} ${r1(x)} ${r1(y)})`} fill={fill} stroke="#5b3516" strokeOpacity="0.35" strokeWidth="0.5" />;
  };
};

function Pullman() {
  return (
    <>
      <Ground cx={128} />
      <Loaf kind="square" tone="white" w={82} h={84} x={86} y={146} dx={104} dy={-22} slices={9} />
      <Slice kind="square" tone="white" w={82} h={84} x={50} y={149} rot={-7} />
    </>
  );
}
function WholeWheat() {
  return (
    <>
      <Ground cx={126} />
      <Loaf kind="dome" tone="brown" w={76} h={88} x={78} y={146} dx={106} dy={-22} />
    </>
  );
}
function TexasToast() {
  return (
    <>
      <Ground cx={124} />
      <Slice kind="square" tone="white" w={82} h={86} x={148} y={142} rot={7} depth={24} />
      <Slice kind="square" tone="white" w={82} h={86} x={104} y={145} rot={2} depth={24} />
      <Slice kind="square" tone="white" w={82} h={86} x={58} y={149} rot={-4} depth={24} />
    </>
  );
}
function Pumpernickel() {
  return (
    <>
      <Ground cx={124} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Slice key={i} kind="square" tone="dark" w={78} h={80 - i * 0.6} x={178 - i * 29} y={140 + i * 2.2} rot={13 - i * 4.4} depth={9} crust={3.4} />
      ))}
    </>
  );
}

/** A lens-shaped slash across the crust. */
function Score({ x, y, len, rot, open = 7, tone }: { x: number; y: number; len: number; rot: number; open?: number; tone: Tone }) {
  const a = len / 2;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d={`M${-a},0 Q0,${-open * 1.25} ${a},0 Q0,${open} ${-a},0Z`} fill={CRUST[tone][2]} opacity="0.75" />
      <path d={`M${-a + 2},0.6 Q0,${-open * 0.75} ${a - 2},0.6 Q0,${open * 1.1} ${-a + 2},0.6Z`} fill={CRUMB[tone][1]} />
      <path d={`M${-a + 4},1.6 Q0,${open * 0.2} ${a - 4},1.6 Q0,${open * 1.05} ${-a + 4},1.6Z`} fill={CRUMB[tone][2]} opacity="0.75" />
    </g>
  );
}

const BATARD = "M22,126 C14,100 34,66 82,56 C130,45 190,52 214,84 C228,106 220,136 196,145 C150,152 82,152 46,145 C32,142 25,137 22,126Z";

function Rye() {
  return (
    <>
      <Ground />
      <path d={BATARD} fill="url(#cb-round-rye)" filter="url(#cb-bake)" />
      {[58, 92, 126, 160, 190].map((x, i) => (
        <Score key={x} x={x} y={[96, 86, 82, 84, 94][i]!} len={[44, 54, 58, 54, 42][i]!} rot={58} open={8} tone="rye" />
      ))}
      <ellipse cx="92" cy="72" rx="58" ry="13" transform="rotate(-10 92 72)" fill="url(#cb-shine)" opacity="0.5" />
    </>
  );
}
function NineGrain() {
  return (
    <>
      <Ground cx={126} />
      <Loaf kind="dome" tone="rye" w={76} h={86} x={78} y={146} dx={106} dy={-22} topping={oat(5)} toppingCount={150} seed={12} />
    </>
  );
}
function Sourdough() {
  return (
    <>
      <Ground />
      <path d={BATARD} fill="url(#cb-round-gold)" filter="url(#cb-bake)" />
      <path d="M40,84 C70,58 170,50 206,78 C190,70 140,70 100,78 C74,84 54,96 46,108Z" fill="#fff" filter="url(#cb-flour)" opacity="0.5" />
      <path d="M44,104 C74,62 156,52 204,88 C160,70 92,76 60,112 C52,116 44,112 44,104Z" fill="#6b3513" opacity="0.8" />
      <path d="M52,106 C84,72 154,62 200,89 C164,80 96,84 64,113 C56,116 50,112 52,106Z" fill="#f3d9a4" />
      <path d="M62,109 C94,82 152,74 192,88 C160,84 100,90 70,113Z" fill="#d6a45c" opacity="0.85" filter="url(#cb-open)" />
    </>
  );
}
function Challah() {
  const rand = seeded(31);
  const n = 7;
  const lobes: { x: number; y: number; rx: number; ry: number; rot: number; k: number }[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const swell = Math.sin(Math.PI * (0.16 + t * 0.68));
    const x = 34 + t * 172;
    const size = 0.5 + 0.5 * swell;
    lobes.push({ x: x + 4, y: 122 + (1 - swell) * 4, rx: 25 * size, ry: 17 * size, rot: 14, k: 0 });
    lobes.push({ x, y: 94 + (1 - swell) * 34, rx: 30 * size, ry: 19 * size, rot: 36, k: 1 });
    lobes.push({ x: x + 5, y: 109 + (1 - swell) * 16, rx: 30 * size, ry: 18 * size, rot: -38, k: 2 });
  }
  return (
    <>
      <Ground />
      <path d="M20,132 C30,146 210,146 220,130 C222,144 200,151 120,151 C40,151 18,144 20,132Z" fill="#7d3f12" />
      <path d="M22,130 C40,92 76,72 120,72 C166,72 204,92 220,130 C190,150 50,150 22,130Z" fill="#8d4a16" />
      {lobes.map((l, i) => (
        <g key={i} transform={`translate(${r1(l.x)} ${r1(l.y)}) rotate(${l.rot})`}>
          <ellipse cx="0.8" cy="1.6" rx={r1(l.rx + 1)} ry={r1(l.ry + 1)} fill="#743a10" opacity="0.6" />
          <ellipse rx={r1(l.rx)} ry={r1(l.ry)} fill="url(#cb-round-egg)" />
          <ellipse cx={r1(-l.rx * 0.12)} cy={r1(-l.ry * 0.34)} rx={r1(l.rx * 0.62)} ry={r1(l.ry * 0.36)} fill="url(#cb-shine)" opacity="0.85" />
        </g>
      ))}
      {Array.from({ length: 90 }, (_, i) => {
        const x = 30 + rand() * 180;
        const edge = Math.abs(x - 120) / 90;
        const y = 78 + edge * edge * 36 + rand() * (52 - edge * 30);
        return <ellipse key={i} cx={r1(x)} cy={r1(y)} rx="2.2" ry="1.2" transform={`rotate(${r1(rand() * 180)} ${r1(x)} ${r1(y)})`} fill="#fff6dc" stroke="#a5662a" strokeOpacity="0.45" strokeWidth="0.4" />;
      })}
    </>
  );
}
function Baguette() {
  const one = (key: string, transform: string) => (
    <g key={key} transform={transform}>
      <path d="M-112,2 C-112,-12 -88,-19 0,-20 C88,-19 112,-12 112,2 C112,13 88,18 0,18 C-88,18 -112,13 -112,2Z" fill="url(#cb-crust-gold)" filter="url(#cb-bake)" />
      {[-78, -44, -10, 24, 58, 88].map((x) => (
        <Score key={x} x={x} y={-5} len={44} rot={-22} open={6} tone="gold" />
      ))}
    </g>
  );
  return (
    <>
      <Ground cy={146} rx={112} />
      {one("back", "translate(122 98) rotate(-13)")}
      <path d="M14,138 C60,128 180,128 226,140 L226,124 L14,124Z" fill="#1a0c04" opacity="0.25" />
      {one("front", "translate(118 128) rotate(4)")}
    </>
  );
}
function Boule() {
  const dome = "M30,122 C24,78 66,34 122,34 C180,34 218,78 212,122 C208,142 176,150 121,150 C66,150 34,142 30,122Z";
  return (
    <>
      <Ground cx={121} rx={100} />
      <path d={dome} fill="url(#cb-round-gold)" filter="url(#cb-bake)" />
      <g fill="none" stroke="#fffaf0" strokeWidth="5" opacity="0.75" filter="url(#cb-flour)">
        <ellipse cx="121" cy="92" rx="82" ry="48" />
        <ellipse cx="121" cy="88" rx="66" ry="38" />
        <ellipse cx="121" cy="84" rx="50" ry="28" />
        <ellipse cx="121" cy="80" rx="33" ry="18" />
      </g>
      <Score x={121} y={78} len={112} rot={-14} open={11} tone="gold" />
      <Score x={121} y={78} len={66} rot={58} open={8} tone="gold" />
    </>
  );
}
function Bagels() {
  const ring = (x: number, y: number, s: number, key: string) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-57,2 C-57,-24 -32,-34 0,-34 C32,-34 57,-24 57,2 C57,25 33,33 0,33 C-33,33 -57,25 -57,2Z" fill="url(#cb-round-gold)" filter="url(#cb-bake)" />
      <path d="M-54,12 C-40,30 40,30 54,12 C50,27 30,33 0,33 C-30,33 -50,27 -54,12Z" fill="#7a4119" opacity="0.45" />
      <path d="M-19,-9 C-19,-17 -10,-20 0,-20 C10,-20 19,-17 19,-9 C19,-2 10,2 0,2 C-10,2 -19,-2 -19,-9Z" fill="#5c2f10" />
      <path d="M-18,-7 C-14,-14 14,-14 18,-7 C17,-1 9,2 0,2 C-9,2 -17,-1 -18,-7Z" fill="#b8742f" />
      <path d="M-46,-6 C-42,-24 -18,-31 4,-30 C-14,-26 -32,-20 -40,-4 C-42,0 -46,0 -46,-6Z" fill="#fff0c4" opacity="0.5" />
      <path d="M22,-22 C36,-18 46,-10 47,0 C42,-10 34,-16 22,-22Z" fill="#fff0c4" opacity="0.28" />
    </g>
  );
  return (
    <>
      <Ground cy={146} />
      {ring(122, 78, 0.94, "a")}
      <path d="M72,102 Q122,120 172,102 L172,114 L72,114Z" fill="#1a0c04" opacity="0.3" />
      {ring(65, 117, 1, "b")}
      {ring(177, 117, 1, "c")}
    </>
  );
}
function Ciabatta() {
  return (
    <>
      <Ground cy={146} rx={110} />
      <path d="M84,72 C120,56 192,52 220,70 C232,84 230,110 220,120 C190,134 150,140 118,142 L70,140Z" fill="url(#cb-crust-gold)" filter="url(#cb-bake)" />
      <path d="M84,72 C120,56 192,52 220,70 C206,88 150,96 112,96 C96,92 86,84 84,72Z" fill="#fff" filter="url(#cb-flour)" opacity="0.95" />
      <g>
        <path d="M18,104 C16,84 40,72 72,72 C104,72 126,86 124,108 C124,132 104,146 70,146 C36,146 20,130 18,104Z" fill="url(#cb-crust-gold)" />
        <path d="M24,106 C22,90 44,78 72,78 C100,78 120,90 118,109 C118,130 100,141 71,141 C42,141 26,128 24,106Z" fill="url(#cb-crumb-white)" filter="url(#cb-open)" />
        {[
          [44, 98, 9, 6, -20], [66, 92, 6, 4, 10], [88, 98, 11, 7, 15], [104, 112, 6, 5, 40], [58, 116, 12, 7, -10], [82, 122, 8, 5, 8], [38, 118, 5, 4, 0], [72, 106, 4, 3, 0], [98, 126, 5, 3, -20], [54, 131, 5, 3, 0],
        ].map(([cx, cy, rx, ry, rot], i) => (
          <g key={i} transform={`translate(${cx} ${cy}) rotate(${rot})`}>
            <ellipse rx={rx} ry={ry} fill="#b98d55" />
            <ellipse cx="0.8" cy="1.2" rx={rx! * 0.82} ry={ry! * 0.74} fill="#e4cb99" />
          </g>
        ))}
      </g>
    </>
  );
}

function HamburgerBuns() {
  const bun = (x: number, y: number, s: number, key: string) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-58,20 C-60,34 -40,40 0,40 C40,40 60,34 58,20 L56,6 L-56,6Z" fill="url(#cb-crust-white)" />
      <path d="M-59,10 C-40,20 40,20 59,10 L58,16 C38,27 -38,27 -58,16Z" fill="#f3dba6" />
      <path d="M-59,13 C-40,24 40,24 59,13" fill="none" stroke="#a8652c" strokeOpacity="0.45" strokeWidth="1.2" />
      <path d="M-62,8 C-62,-26 -34,-42 0,-42 C34,-42 62,-26 62,8 C40,20 -40,20 -62,8Z" fill="url(#cb-round-gold)" filter="url(#cb-bake)" />
      <ellipse cx="-20" cy="-24" rx="28" ry="10" transform="rotate(-16 -20 -24)" fill="url(#cb-shine)" />
    </g>
  );
  return (
    <>
      <Ground cy={146} rx={112} />
      {bun(168, 98, 0.86, "b")}
      {bun(82, 108, 1.02, "a")}
    </>
  );
}
function PanDeSal() {
  const roll = (x: number, y: number, s: number, rot: number, key: number) => (
    <g key={key} transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d="M-46,8 C-48,-18 -26,-30 0,-30 C28,-30 48,-18 46,8 C44,24 24,28 0,28 C-24,28 -44,24 -46,8Z" fill="url(#cb-round-white)" />
      <path d="M-30,-14 C-14,-22 18,-22 34,-12 C18,-14 -10,-14 -30,-14Z" fill="#8b4f1f" opacity="0.5" />
      <path d="M-44,2 C-44,-18 -24,-28 0,-28 C26,-28 44,-18 44,2 C30,-2 -30,-2 -44,2Z" fill="#fff" filter="url(#cb-crumbs)" opacity="0.8" />
    </g>
  );
  return (
    <>
      <Ground cy={146} rx={110} />
      {roll(88, 82, 0.92, -6, 1)}
      {roll(160, 84, 0.92, 7, 2)}
      {roll(54, 120, 1, -3, 3)}
      {roll(124, 122, 1, 3, 4)}
      {roll(192, 120, 0.96, 5, 5)}
    </>
  );
}
function Ensaymada() {
  const coil = (x: number, y: number, s: number, key: string) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-60,6 C-62,-22 -34,-38 0,-38 C36,-38 62,-22 60,6 C58,28 34,36 0,36 C-34,36 -58,28 -60,6Z" fill="url(#cb-round-egg)" filter="url(#cb-bake)" />
      <path d="M-46,8 C-46,-16 -22,-27 2,-27 C28,-27 45,-14 43,3 C41,17 20,22 1,20 C-16,18 -26,9 -24,-1 C-22,-10 -8,-14 4,-12 C15,-10 18,-2 10,3" fill="none" stroke="#8d4a16" strokeWidth="4.5" strokeLinecap="round" opacity="0.62" />
      <path d="M-43,5 C-42,-14 -20,-24 2,-24 C26,-24 42,-12 40,2" fill="none" stroke="#ffe6a3" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
      <path d="M-50,-4 C-40,-30 34,-34 50,-6 C30,-18 -30,-18 -50,-4Z" fill="#fff" filter="url(#cb-flour)" opacity="0.9" />
    </g>
  );
  return (
    <>
      <Ground cy={146} rx={112} />
      {coil(166, 92, 0.86, "b")}
      {coil(80, 110, 1, "a")}
    </>
  );
}
function PigInBlanket() {
  const pig = (y: number, x: number, key: number) => (
    <g key={key} transform={`translate(${x} ${y}) rotate(-7)`}>
      <rect x="-94" y="-13" width="188" height="27" rx="13.5" fill="#a63d24" />
      <rect x="-88" y="-11" width="176" height="8" rx="4" fill="#e98a63" opacity="0.65" />
      {[-56, -28, 0, 28, 56].map((cx) => (
        <g key={cx} transform={`translate(${cx} 0) skewX(-14)`}>
          <rect x="-18" y="-24" width="32" height="48" rx="13" fill="url(#cb-round-gold)" stroke="#7a4119" strokeOpacity="0.5" />
          <ellipse cx="-5" cy="-13" rx="9" ry="6" fill="url(#cb-shine)" />
        </g>
      ))}
    </g>
  );
  return (
    <>
      <Ground cy={146} rx={110} />
      {pig(80, 128, 1)}
      {pig(120, 114, 2)}
    </>
  );
}

const ART = {
  pullman: Pullman,
  wheat: WholeWheat,
  texas: TexasToast,
  pumpernickel: Pumpernickel,
  rye: Rye,
  grain: NineGrain,
  sourdough: Sourdough,
  challah: Challah,
  baguette: Baguette,
  boule: Boule,
  bagels: Bagels,
  ciabatta: Ciabatta,
  buns: HamburgerBuns,
  pandesal: PanDeSal,
  ensaymada: Ensaymada,
  pig: PigInBlanket,
} as const;

export type BreadArtName = keyof typeof ART;

export const BreadArt = memo(function BreadArt({ name, className }: { name: BreadArtName; className?: string }) {
  const Art = ART[name];
  return (
    <svg className={className} viewBox="0 22 240 138" aria-hidden="true" focusable="false">
      <Art />
    </svg>
  );
});
