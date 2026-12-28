import { CX, TILT, baseline, bleed, face, front, half, slab, strip } from "./geometry";
import type { BandId, LayerId } from "../data";
import { VIEW } from "./view";

const GLASS = 7;

/** A block of ice in three flat tones. */
function Ice({ x, y, s, turn = 0, tone = "#fff" }: { x: number; y: number; s: number; turn?: number; tone?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} strokeLinejoin="round" strokeWidth={5} fill={tone} stroke={tone}>
      <path d="M-20 -13L2 -22L22 -12L0 -2Z" opacity={0.62} />
      <path d="M-20 -8L-1 3L-1 25L-20 13Z" opacity={0.3} />
      <path d="M4 3L22 -7L22 14L4 25Z" opacity={0.17} />
      <path d="M-14 0L-8 4" opacity={0.7} strokeWidth={4} fill="none" strokeLinecap="round" />
    </g>
  );
}

/** Stepped light and shade, the same on every layer so the glass reads as one object. */
function Light({ y0, y1, strong = 1 }: { y0: number; y1: number; strong?: number }) {
  return (
    <>
      <path d={strip(-1, -0.93, y0, y1)} fill="#1b0b04" opacity={0.2 * strong} />
      <path d={strip(0.72, 1, y0, y1)} fill="#1b0b04" opacity={0.13 * strong} />
      <path d={strip(0.9, 1, y0, y1)} fill="#1b0b04" opacity={0.16 * strong} />
      <path d={strip(-0.9, -0.83, y0, y1)} fill="#fff" opacity={0.42} />
      <path d={strip(-0.8, -0.775, y0, y1)} fill="#fff" opacity={0.28} />
      <path d={strip(0.84, 0.865, y0, y1)} fill="#fff" opacity={0.3} />
    </>
  );
}

function Drops({ at }: { at: [f: number, y: number, r: number][] }) {
  return (
    <g>
      {at.map(([f, y, r]) => {
        const [x, yy] = front(f, y);
        return (
          <g key={`${f}-${y}`}>
            <ellipse cx={x} cy={yy} rx={r} ry={r * 1.25} fill="#fff" opacity={0.26} />
            <ellipse cx={x + r * 0.15} cy={yy + r * 0.5} rx={r * 0.62} ry={r * 0.5} fill="#fff" opacity={0.3} />
            <circle cx={x - r * 0.3} cy={yy - r * 0.45} r={r * 0.28} fill="#fff" opacity={0.95} />
          </g>
        );
      })}
    </g>
  );
}

function TopFace({ y, fill, rim = "#fff", children }: { y: number; fill: string; rim?: string; children?: React.ReactNode }) {
  const w = half(y);
  return (
    <g>
      <ellipse cx={CX} cy={y} rx={w + GLASS} ry={(w + GLASS) * TILT} fill={rim} opacity={0.75} />
      <ellipse cx={CX} cy={y} rx={w} ry={w * TILT} fill={fill} />
      {children}
    </g>
  );
}

/** Rings on a cut surface. */
function Rings({ y, color, opacity = 0.5 }: { y: number; color: string; opacity?: number }) {
  const w = half(y);
  return (
    <g fill="none" stroke={color} opacity={opacity} strokeLinecap="round">
      <path d={`M${CX - w * 0.72} ${y + 1}A${w * 0.72} ${w * 0.72 * TILT} 0 0 1 ${CX + w * 0.5} ${y - w * 0.068}`} strokeWidth={5} />
      <path d={`M${CX + w * 0.66} ${y + 3}A${w * 0.62} ${w * 0.62 * TILT} 0 0 1 ${CX - w * 0.3} ${y + w * 0.076}`} strokeWidth={4} />
      <path d={`M${CX - w * 0.36} ${y - 1}A${w * 0.36} ${w * 0.36 * TILT} 0 0 1 ${CX + w * 0.3} ${y - 4}`} strokeWidth={3.5} />
    </g>
  );
}

function Glass({ y0, y1 }: { y0: number; y1: number }) {
  return (
    <>
      <path d={face(y0, y1, GLASS)} fill="#fff" opacity={0.55} />
      <path d={face(y0, y1, GLASS)} fill="none" stroke="#2A150B" strokeWidth={1.5} opacity={0.16} />
    </>
  );
}

const seeded = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

/** Flecks scattered over the front of a layer. */
function Flecks({ y0, y1, n, seed, fill, opacity, size = 2.6 }: { y0: number; y1: number; n: number; seed: number; fill: string; opacity: number; size?: number }) {
  return (
    <g fill={fill} opacity={opacity}>
      {Array.from({ length: n }, (_, i) => {
        const [x, y] = front(seeded(seed + i) * 1.86 - 0.93, y0 + 4 + seeded(seed + i + 50) * (y1 - y0 - 4));
        const s = size * (0.5 + seeded(seed + i + 99));
        return <ellipse key={i} cx={x} cy={y} rx={s * 1.3} ry={s} transform={`rotate(${seeded(i + seed + 7) * 90} ${x} ${y})`} />;
      })}
    </g>
  );
}

function Frappe({ clip }: { clip: string }) {
  const { y0, y1 } = slab("frappe");
  return (
    <>
      <Glass y0={y0} y1={y1} />
      <TopFace y={y0} fill="#C9D184" />
      {/* Back rim of the straw's hole is on the lid; the straw itself goes down into the swirl. */}
      <g className="tbs-straw-in">
        <Straw id="in" bottom={10} />
      </g>
      {/* The blended swirl that sits under the lid. */}
      <path d="M84 4C76 -26 112 -42 142 -42C150 -70 196 -82 224 -76C238 -104 288 -92 292 -66C330 -66 352 -46 350 -30C384 -26 408 -10 396 6C370 26 110 28 84 4Z" fill="#C3CC78" />
      <path d="M142 -42C160 -30 210 -24 262 -30C306 -36 344 -34 350 -30C384 -26 408 -10 396 6C388 13 330 21 240 21C150 21 96 14 84 4C80 -14 104 -30 142 -42Z" fill="#BCC670" />
      <path d="M118 -6C160 8 250 12 320 0C356 -6 380 -12 398 -4C402 4 388 12 360 16C300 24 150 23 104 12C90 8 100 -10 118 -6Z" fill="#B3BE64" />
      <path d="M160 -48C176 -62 206 -68 226 -66M306 -56C322 -54 334 -48 338 -42M108 -18C114 -26 126 -32 138 -34" fill="none" stroke="#E6EAB4" strokeWidth={7} strokeLinecap="round" />
      <g clipPath={`url(#${clip})`}>
        <path d={face(y0, y1)} fill="#A9B55C" />
        <path d={bleed(y0, 30, 1.4)} fill="#C3CC78" />
        <path d={bleed(y0 + 40, 34, 4.1)} fill="#97A349" opacity={0.55} />
        <Flecks y0={y0} y1={y1} n={34} seed={3} fill="#EDF0C4" opacity={0.65} />
        <Flecks y0={y0} y1={y1} n={16} seed={41} fill="#6F7B2E" opacity={0.55} size={2.2} />
        <Light y0={y0} y1={y1} strong={0.8} />
        <Drops at={[[0.62, 34, 5], [0.7, 58, 3.4], [-0.66, 64, 3]]} />
      </g>
    </>
  );
}

function Coffee({ clip }: { clip: string }) {
  const { y0, y1 } = slab("coffee");
  return (
    <>
      <Glass y0={y0} y1={y1} />
      <TopFace y={y0} fill="#B8752F">
        <Rings y={y0} color="#7A4217" opacity={0.85} />
        <Rings y={y0 + 2} color="#E3AC62" opacity={0.6} />
      </TopFace>
      <g clipPath={`url(#${clip})`}>
        <path d={face(y0, y1)} fill="#371A0E" />
        <path d={bleed(y0, 24, 2.2)} fill="#8D5423" />
        <path d={bleed(y0, 14, 5.2)} fill="#C48640" />
        <path d={bleed(y0 + 52, 26, 0.4)} fill="#4E2814" opacity={0.9} />
        <Ice x={318} y={158} s={0.98} turn={14} tone="#E9C9A0" />
        <Ice x={262} y={180} s={0.72} turn={-22} tone="#E9C9A0" />
        <Flecks y0={y0 + 14} y1={y1} n={16} seed={12} fill="#D9A25E" opacity={0.5} size={1.9} />
        <Light y0={y0} y1={y1} />
        <Drops at={[[-0.6, 156, 4.4], [0.42, 118, 3.2]]} />
      </g>
    </>
  );
}

function Tea({ clip }: { clip: string }) {
  const { y0, y1 } = slab("tea");
  return (
    <>
      <Glass y0={y0} y1={y1} />
      <TopFace y={y0} fill="#E29A45">
        <Rings y={y0} color="#F7CD8C" opacity={0.75} />
        <Ice x={300} y={y0 + 2} s={0.62} turn={8} />
        <Ice x={190} y={y0 + 4} s={0.5} turn={-14} />
      </TopFace>
      <g clipPath={`url(#${clip})`}>
        <path d={face(y0, y1)} fill="#D07A24" />
        <path d={bleed(y0, 40, 3.3)} fill="#A85714" />
        <path d={bleed(y0, 20, 0.9)} fill="#6B3010" />
        <path d={bleed(y0 + 56, 26, 2.6)} fill="#E4973C" opacity={0.85} />
        <Ice x={316} y={236} s={1.1} turn={-10} />
        <Ice x={252} y={222} s={0.7} turn={24} />
        <Ice x={268} y={256} s={0.56} turn={18} />
        <Light y0={y0} y1={y1} strong={0.8} />
        <Drops at={[[-0.5, 242, 4], [0.34, 188, 4.6], [-0.7, 222, 2.8]]} />
      </g>
    </>
  );
}

function Smoothie({ clip }: { clip: string }) {
  const { y0, y1 } = slab("smoothie");
  return (
    <>
      <Glass y0={y0} y1={y1} />
      <TopFace y={y0} fill="#F9CB66">
        <Rings y={y0} color="#FDE7AC" opacity={0.95} />
        <Rings y={y0 + 3} color="#E9A02A" opacity={0.5} />
      </TopFace>
      <g clipPath={`url(#${clip})`}>
        <path d={face(y0, y1)} fill="#F6BC45" />
        <path d={bleed(y0, 32, 5.6)} fill="#EDA02F" />
        <path d={bleed(y0, 13, 2.1)} fill="#D9812A" />
        <path d={bleed(y0 + 46, 28, 1.1)} fill="#FACF6E" />
        <Flecks y0={y0 + 8} y1={y1} n={22} seed={71} fill="#E08E1C" opacity={0.6} size={3} />
        <Flecks y0={y0 + 8} y1={y1} n={14} seed={23} fill="#FFF0C4" opacity={0.85} size={2.6} />
        <Light y0={y0} y1={y1} strong={0.7} />
        <Drops at={[[0.62, 304, 4.6], [0.68, 280, 3], [-0.62, 312, 3.2]]} />
      </g>
    </>
  );
}

function Syrup({ clip }: { clip: string }) {
  const { y0, y1 } = slab("syrup");
  return (
    <>
      {/* The thick clear base of the cup. */}
      <path d={face(y1, y1 + 15, GLASS)} fill="#fff" opacity={0.62} />
      <path d={face(y1 + 5, y1 + 15, GLASS - 2)} fill="#2A150B" opacity={0.1} />
      <path d={face(y0, y1 + 15, GLASS)} fill="none" stroke="#2A150B" strokeWidth={1.5} opacity={0.16} />
      <Glass y0={y0} y1={y1} />
      <TopFace y={y0} fill="#C42A4E">
        <Rings y={y0} color="#F08AA0" opacity={0.8} />
      </TopFace>
      <g clipPath={`url(#${clip})`}>
        <path d={face(y0, y1)} fill="#A3173A" />
        <path d={bleed(y0, 40, 0.2)} fill="#C73A3A" />
        <path d={bleed(y0, 18, 3.8)} fill="#EC8E38" />
        <path d={bleed(y0 + 50, 30, 5)} fill="#860F2E" />
        <Light y0={y0} y1={y1} />
        <Drops at={[[0.66, 360, 4.2], [-0.56, 398, 3.4]]} />
      </g>
    </>
  );
}

/** The lid: cups and printing. The straw stands in the drink, so the lid slides up it. */
function Lid() {
  const rim = half(0) + GLASS + 5;
  return (
    <>
      <g className="tbs-straw-out">
        <Straw id="out" bottom={64} />
        <path d="M-13 38H13V64H-13Z" transform={STRAW} fill="#A9B55C" opacity={0.85} />
      </g>
      <path d="M70 -14C74 -74 122 -112 190 -118L290 -118C358 -112 406 -74 410 -14L432 -26A196 26.5 0 0 1 48 -26L70 -14Z" fill="#fff" opacity={0.34} />
      <path d="M70 -14C74 -74 122 -112 190 -118M290 -118C358 -112 406 -74 410 -14" fill="none" stroke="#fff" strokeWidth={4} opacity={0.85} />
      <path d="M92 -30C98 -68 130 -94 168 -102" fill="none" stroke="#fff" strokeWidth={10} strokeLinecap="round" opacity={0.75} />
      <path d="M382 -34C378 -56 364 -76 344 -88" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.6} />
      {/* The hole: its back edge stops either side of the straw, its front edge passes in front. */}
      <path d="M188 -118A52 8 0 0 1 232 -125.9M276 -123.8A52 8 0 0 1 292 -118" fill="none" stroke="#fff" strokeWidth={4} />
      <path d="M188 -118A52 8 0 0 0 292 -118" fill="none" stroke="#fff" strokeWidth={4} />
      <path d={`M${CX - rim} -26A${rim} ${rim * TILT} 0 0 0 ${CX + rim} -26L${CX + rim} 6A${rim} ${rim * TILT} 0 0 1 ${CX - rim} 6Z`} fill="#F7F2E2" />
      <path d={`M${CX - rim} -2A${rim} ${rim * TILT} 0 0 0 ${CX + rim} -2L${CX + rim} 6A${rim} ${rim * TILT} 0 0 1 ${CX - rim} 6Z`} fill="#CBBF9E" />
      <path d={`M${CX - rim} -26A${rim} ${rim * TILT} 0 0 0 ${CX + rim} -26`} fill="none" stroke="#fff" strokeWidth={3} />
      <path d={`M${CX - rim} -26L${CX - rim} 6M${CX + rim} -26L${CX + rim} 6`} stroke="#2A150B" strokeWidth={1.5} opacity={0.16} />
    </>
  );
}

const STRAW = "translate(240 -40) rotate(9)";
const STRAW_TOP = -158;

function Straw({ id, bottom }: { id: string; bottom: number }) {
  const clip = `tbs-straw-${id}`;
  const h = bottom - STRAW_TOP;
  return (
    <g transform={STRAW}>
      <clipPath id={clip}>
        <rect x={-13} y={STRAW_TOP} width={26} height={h} />
      </clipPath>
      <rect x={-13} y={STRAW_TOP} width={26} height={h} fill="#F7F2E2" />
      <g clipPath={`url(#${clip})`} fill="#A3173A">
        {Array.from({ length: Math.ceil(h / 34) + 1 }, (_, i) => (
          <path key={i} d={`M-13 ${STRAW_TOP + i * 34}l26 -14v17l-26 14Z`} />
        ))}
      </g>
      <rect x={-13} y={STRAW_TOP} width={5} height={h} fill="#fff" opacity={0.55} />
      <rect x={6} y={STRAW_TOP} width={7} height={h} fill="#2A150B" opacity={0.16} />
      <ellipse cx={0} cy={STRAW_TOP} rx={13} ry={4.4} fill="#E9DFC4" />
      <ellipse cx={0} cy={STRAW_TOP} rx={8.6} ry={2.6} fill="#2A150B" opacity={0.55} />
    </g>
  );
}

/** The drip tray the drink stands on: machines and service. */
function Tray() {
  const slots = Array.from({ length: 13 }, (_, i) => i);
  return (
    <g transform="translate(0 12)">
      <path d="M62 416H418L466 452H14Z" fill="#8E8A80" />
      <path d="M62 416H418L424 420H56Z" fill="#fff" opacity={0.5} />
      {slots.map((i) => {
        const a = 80 + i * 26.6;
        const b = 38 + i * 33.6;
        return <path key={i} d={`M${a} 422H${a + 12}L${b + 17} 447H${b}Z`} fill="#2A150B" opacity={0.78} />;
      })}
      <ellipse cx={240} cy={424} rx={140} ry={16} fill="#2A150B" opacity={0.42} />
      <path d="M14 452H466V512Q466 524 454 524H26Q14 524 14 512Z" fill="#C9C5BA" />
      <path d="M14 452H466V459H14Z" fill="#F4F2EA" />
      <path d="M14 500H466V512Q466 524 454 524H26Q14 524 14 512Z" fill="#A8A397" />
      <path d="M60 459H128L98 500H30Z" fill="#fff" opacity={0.35} />
      <path d="M392 459H410L380 500H362Z" fill="#fff" opacity={0.3} />
      <circle cx={33} cy={487} r={4} fill="#8E8A80" />
      <circle cx={447} cy={487} r={4} fill="#8E8A80" />
      <path d="M40 524H92V534H40ZM388 524H440V534H388Z" fill="#2A150B" />
    </g>
  );
}

const ART: Record<BandId, (p: { clip: string }) => React.ReactNode> = {
  frappe: Frappe,
  coffee: Coffee,
  tea: Tea,
  smoothie: Smoothie,
  syrup: Syrup,
  cups: Lid,
  machines: Tray,
};

const LABEL_Y: Record<LayerId, number> = { frappe: 52, coffee: 139, tea: 221, smoothie: 297, syrup: 375 };

/** Plus when a layer can open, minus when it has. */
function Sign({ id, on, open }: { id: BandId; on: string; open: boolean }) {
  const [x, y] = id === "machines" ? [418, 491] : id === "cups" ? front(0.8, -14, GLASS + 5) : front(0.83, LABEL_Y[id] - 14);
  const s = id === "cups" ? 7 : 9;
  return <path d={`M${x - s} ${y}H${x + s}${open ? "" : `M${x} ${y - s}V${y + s}`}`} stroke={on} strokeWidth={id === "cups" ? 4.5 : 5.5} strokeLinecap="round" fill="none" className="tbs-sign" />;
}

/** Just inside one band's own edge, for the keyboard focus ring. */
function outline(id: BandId): string {
  if (id === "machines") return "M21 467L64 433H416L459 467V531H21Z";
  if (id === "cups") {
    const rim = half(0) + GLASS;
    // Low enough to clear the p and the g of "printing".
    const under = 11;
    return `M${CX - rim} ${under}V-24L76 -34C84 -78 126 -106 190 -112H290C354 -106 396 -78 404 -34L${CX + rim} -24V${under}A${rim} ${rim * TILT} 0 0 1 ${CX - rim} ${under}Z`;
  }
  const { y0, y1 } = slab(id);
  return face(y0 + 7, y1 - 6, 1);
}

/** One band of the drink as its own drawing, lettered around the glass. `below` when its contents are still off the screen. */
export function Band({ id, label, on, lettered = true, open, below = false }: { id: BandId; label: string; on: string; lettered?: boolean; open?: boolean; below?: boolean }) {
  const { top, bottom } = VIEW[id];
  const Art = ART[id];
  const layer = id !== "cups" && id !== "machines" ? slab(id) : null;
  const clip = `tbs-clip-${id}`;
  const line = `tbs-line-${id}`;
  const text = below ? `${label} below ↓` : label;
  // The small cup puts the count beside the name, and the frappe layer has the longest one.
  const usual = id === "cups" ? 25 : id === "machines" ? 28 : id === "frappe" ? (open === undefined ? 31 : 35) : 37;
  // Smaller with the cue on it, so it stays clear of the minus.
  const size = below ? Math.min(usual, (usual * (id === "machines" || id === "cups" ? 21 : 10.2)) / text.length) : usual;
  // The middle of the letters stays where it was as they shrink.
  const lift = (usual - size) * 0.35;
  return (
    <svg viewBox={`0 ${top} 480 ${bottom - top}`} aria-hidden="true" focusable="false" className="tbs-band-art">
      {layer && (
        <clipPath id={clip}>
          <path d={face(layer.y0, layer.y1)} />
        </clipPath>
      )}
      <Art clip={clip} />
      {lettered && id === "machines" && (
        <text x={240} y={501 - lift} textAnchor="middle" className="tbs-letter" fill={on} fontSize={size}>
          {text}
        </text>
      )}
      {lettered && id !== "machines" && (
        <>
          <path id={line} d={id === "cups" ? baseline(-5 - lift, -0.8, 0.8, GLASS + 5) : baseline(LABEL_Y[id] - lift, -0.76, 0.98)} fill="none" />
          <text className="tbs-letter" fill={on} fontSize={size}>
            {id === "cups" ? (
              <textPath href={`#${line}`} startOffset="50%" textAnchor="middle">
                {text}
              </textPath>
            ) : (
              <textPath href={`#${line}`}>{text}</textPath>
            )}
          </text>
        </>
      )}
      {open !== undefined && <Sign id={id} on={on} open={open} />}
      {open !== undefined && (
        <g className="tbs-ring" fill="none" strokeLinejoin="round">
          <path d={outline(id)} stroke="#FFFAEB" strokeWidth={10} />
          <path d={outline(id)} stroke="#2A150B" strokeWidth={5} />
        </g>
      )}
    </svg>
  );
}
