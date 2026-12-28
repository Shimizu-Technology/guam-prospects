import { useId, useMemo, type ReactNode } from "react";
import type { Liquid } from "./Glass";
import { LABELS, type Label, type LabelName } from "./labels";
import { LIQUIDS } from "./liquids";
import { halfAt, MOLDS, outline, seam, strip, wet, type MoldName, type Wet } from "./shapes";

type Kind = "bottle" | "can";

/** Every outline is worked out once, when the page loads. */
const SHAPED = Object.fromEntries(
  Object.entries(MOLDS).map(([name, mold]) => {
    const { profile, fill } = mold;
    return [
      name,
      {
        ...mold,
        half: (y: number) => halfAt(profile, y),
        body: outline(profile, 46),
        drink: outline(profile, fill),
        edges: [-0.93, 0.93].map((at) => seam(profile, fill + 26, 462, at)).join(""),
        // The cooler's strip light: a long one down the near side, broken by the band, and a thin one on the far shoulder
        light: strip(profile, fill + 24, 244, -0.8, -0.6) + strip(profile, 368, 452, -0.84, -0.7),
        far: strip(profile, fill + 40, 236, 0.74, 0.84) + strip(profile, 374, 440, 0.8, 0.87),
        band: strip(profile, 254, 354, -1, 1),
      },
    ];
  }),
) as unknown as Record<MoldName, (typeof MOLDS)[MoldName] & { half: (y: number) => number; body: string; drink: string; edges: string; light: string; far: string; band: string }>;

/** The name in our own type, set to fit the part of the side that faces you. `turn` is how far round it stands, in units. */
function Name({ label, middle, wide, turn = 0 }: { label: Label; middle: number; wide: number; turn?: number }) {
  const fit = (letters: number, most: number) => Math.min(most, (wide * 1.95) / letters);
  const same = fit(Math.max(...label.lines.map((line) => line.length)), label.lines.length > 1 ? 38 : 48);
  const sizes = label.lines.map((line, i) => (label.lead && i === 0 ? fit(line.length, 46) : same));
  const deep = sizes.reduce((sum, size) => sum + size * 0.92, 0);
  // Each line stands under the ones before it, and the lot is centered on the band.
  const foot = (i: number) => middle - deep / 2 + sizes.slice(0, i + 1).reduce((sum, size) => sum + size * 0.92, 0) - sizes[i]! * 0.12;
  return (
    <g transform={turn ? `translate(${75 + turn} 0) scale(${1 - Math.abs(turn) / 90} 1) translate(-75 0)` : undefined}>
      {label.lines.map((line, i) => (
        <text key={line} x="75" y={foot(i)} textAnchor="middle" className="pg-band-name" fontSize={sizes[i]}>
          {line}
        </text>
      ))}
    </g>
  );
}

function Drops({ id, water }: { id: string; water: Wet }) {
  return (
    <g clipPath={`url(#${id}skin)`}>
      <path d={water.runs} stroke="#fff" strokeOpacity="0.34" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d={water.body} fill={`url(#${id}bead)`} />
      <path d={water.shade} stroke="#050b18" strokeOpacity="0.55" strokeWidth="0.9" fill="none" />
      <path d={water.glow} fill="#fff" fillOpacity="0.72" />
      <path d={water.spark} fill="#fff" />
    </g>
  );
}

/** Light on anything round: a soft strip left of the middle, dark where it turns away, a little coming back at the far edge. */
function RoundDefs({ id }: { id: string }) {
  return (
    <>
      <linearGradient id={`${id}round`} x1="0" x2="1">
        <stop offset="0" stopColor="#000" stopOpacity="0.66" />
        <stop offset="0.07" stopColor="#000" stopOpacity="0.26" />
        <stop offset="0.14" stopColor="#fff" stopOpacity="0.02" />
        <stop offset="0.22" stopColor="#fff" stopOpacity="0.14" />
        <stop offset="0.34" stopColor="#fff" stopOpacity="0.04" />
        <stop offset="0.56" stopColor="#000" stopOpacity="0" />
        <stop offset="0.83" stopColor="#000" stopOpacity="0.46" />
        <stop offset="0.93" stopColor="#000" stopOpacity="0.26" />
        <stop offset="0.965" stopColor="#fff" stopOpacity="0.34" />
        <stop offset="1" stopColor="#000" stopOpacity="0.6" />
      </linearGradient>
      {/* The strip light, as it shows in the side of the poured glass: sharp at its edges, brightest near the top */}
      <linearGradient id={`${id}window`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.3" />
        <stop offset="0.14" stopColor="#fff" stopOpacity="0.85" />
        <stop offset="0.6" stopColor="#fff" stopOpacity="0.4" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      {/* The same light down the side of a can, which goes out behind the name */}
      <linearGradient id={`${id}side-light`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
        <stop offset="0.1" stopColor="#fff" stopOpacity="0.85" />
        <stop offset="0.2" stopColor="#fff" stopOpacity="0.06" />
        <stop offset="0.76" stopColor="#fff" stopOpacity="0.06" />
        <stop offset="0.88" stopColor="#fff" stopOpacity="0.55" />
        <stop offset="1" stopColor="#fff" stopOpacity="0.1" />
      </linearGradient>
      <linearGradient id={`${id}bead`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.36" />
        <stop offset="1" stopColor="#fff" stopOpacity="0.22" />
      </linearGradient>
      {/* Cold air settles low, so the mist is thickest there */}
      <linearGradient id={`${id}mist`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#e3f0ff" stopOpacity="0.1" />
        <stop offset="0.4" stopColor="#e3f0ff" stopOpacity="0.02" />
        <stop offset="1" stopColor="#e3f0ff" stopOpacity="0.14" />
      </linearGradient>
    </>
  );
}

function BottleDefs({ id, liquid, cap }: { id: string; liquid: Liquid; cap: [string, string] }) {
  return (
    <>
      <linearGradient id={`${id}drink`} x1="0" x2="1">
        <stop offset="0" stopColor={liquid.glow} />
        <stop offset="0.14" stopColor={liquid.deep} />
        <stop offset="0.6" stopColor={liquid.deep} />
        <stop offset="0.86" stopColor={liquid.glow} />
        <stop offset="1" stopColor={liquid.deep} />
      </linearGradient>
      <linearGradient id={`${id}low`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0.1" stopColor={liquid.glow} stopOpacity="0.55" />
        <stop offset="0.32" stopColor={liquid.glow} stopOpacity="0" />
        <stop offset="0.8" stopColor={liquid.glow} stopOpacity="0" />
        <stop offset="1" stopColor={liquid.glow} stopOpacity="0.62" />
      </linearGradient>
      <linearGradient id={`${id}cap`} x1="0" x2="1">
        <stop offset="0" stopColor={cap[1]} />
        <stop offset="0.28" stopColor={cap[0]} />
        <stop offset="0.4" stopColor="#fff" stopOpacity="0.9" />
        <stop offset="0.52" stopColor={cap[0]} />
        <stop offset="1" stopColor={cap[1]} />
      </linearGradient>
      <linearGradient id={`${id}neck`} x1="0" x2="1">
        <stop offset="0" stopColor="#8fa5bd" />
        <stop offset="0.35" stopColor="#f4f9fd" />
        <stop offset="1" stopColor="#7e94ad" />
      </linearGradient>
    </>
  );
}

/** Lines run round the band: two thin ones, a wide pale one, or a stitched edge. */
function BandPrint({ label, half }: { label: Label; half: number }) {
  const round = (y: number) => `M${75 - half} ${y}Q75 ${y + 14} ${75 + half} ${y}`;
  if (label.edge === "wide")
    return (
      <>
        <path d={round(261)} stroke="#fff" strokeOpacity="0.92" strokeWidth="8" fill="none" />
        <path d={round(347)} stroke={label.dark} strokeWidth="13" fill="none" />
        <path d={round(339)} stroke="#fff" strokeOpacity="0.8" strokeWidth="2" fill="none" />
      </>
    );
  if (label.edge === "stitch")
    return (
      <>
        <path d={round(263)} stroke="#fff0cf" strokeOpacity="0.95" strokeWidth="3.4" fill="none" />
        <path d={round(270)} stroke="#fff0cf" strokeOpacity="0.85" strokeWidth="2.4" strokeDasharray="4 4" fill="none" />
        <path d={round(345)} stroke="#fff0cf" strokeOpacity="0.95" strokeWidth="3.4" fill="none" />
        <path d={round(338)} stroke="#fff0cf" strokeOpacity="0.85" strokeWidth="2.4" strokeDasharray="4 4" fill="none" />
      </>
    );
  return (
    <>
      <path d={round(262)} stroke="#fff" strokeOpacity="0.85" strokeWidth="2.2" fill="none" />
      <path d={round(267)} stroke="#fff" strokeOpacity="0.5" strokeWidth="1.2" fill="none" />
      <path d={round(346)} stroke="#fff" strokeOpacity="0.85" strokeWidth="2.2" fill="none" />
      <path d={round(341)} stroke="#fff" strokeOpacity="0.5" strokeWidth="1.2" fill="none" />
    </>
  );
}

function BottleArt({ id, liquid, label }: { id: string; liquid: Liquid; label: Label }) {
  const mold = SHAPED[label.mold ?? "curved"];
  const { half, cap, fill, grooves } = mold;
  const flutes = "flutes" in mold ? mold.flutes : undefined;
  const band = half(300);
  const ring = (y: number) => `M${75 - half(y) + 2} ${y - 3}Q75 ${y + 11} ${75 + half(y) - 2} ${y - 3}`;
  const ribs = Array.from({ length: cap.ribs }, (_, i) => Math.sin(((i + 0.5) / cap.ribs - 0.5) * Math.PI) * (cap.half - 1.5));
  return (
    <g>
      <path d={mold.body} fill={`url(#${id}neck)`} />
      <path d={mold.drink} fill={`url(#${id}drink)`} />
      <path d={mold.body} fill={`url(#${id}low)`} />
      {/* The surface, with the light coming through the neck above it, and the fizz that gathers under it */}
      <ellipse cx="75" cy={fill} rx={half(fill) - 1} ry="3.4" fill={liquid.foam} />
      {[-9, -4, 2, 7, 11].map((x, i) => (
        <circle key={x} cx={75 + x} cy={fill + 5 + ((i * 5) % 9)} r={1.6 - i * 0.16} fill={liquid.foam} opacity="0.85" />
      ))}
      {/* Thick plastic goes dark just inside its edge */}
      <path d={mold.edges} stroke="#000" strokeOpacity="0.3" strokeWidth="7" fill="none" />
      {flutes && (
        <>
          <path d={flutes.at.map((at) => seam(mold.profile, flutes.from, flutes.to, at)).join("")} stroke="#000" strokeOpacity="0.42" strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d={flutes.at.map((at) => seam(mold.profile, flutes.from + 2, flutes.to - 2, at - 0.055)).join("")} stroke={liquid.glow} strokeOpacity="0.75" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </>
      )}
      {grooves.map((y) => (
        <g key={y} fill="none">
          <path d={ring(y)} stroke="#000" strokeOpacity="0.42" strokeWidth={grooves.length > 2 ? 3 : 4} />
          <path d={ring(y + 3.6)} stroke="#fff" strokeOpacity="0.24" strokeWidth="1.8" />
        </g>
      ))}
      {/* Between the feet */}
      <path d="M46 490C39 474 41 458 52 444M104 490C111 474 109 458 98 444" stroke="#000" strokeOpacity="0.45" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M51 489C45 474 47 458 57 447M99 489C105 474 103 458 93 447M75 494V452" stroke={liquid.glow} strokeOpacity="0.75" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      {/* The band sits just proud of the plastic, so it throws a line of shadow */}
      <path d={`M${75 - band} 358Q75 372 ${75 + band} 358V366Q75 380 ${75 - band} 366Z`} fill="#000" opacity="0.42" />
      <path d={`M${75 - band} 254Q75 268 ${75 + band} 254V354Q75 368 ${75 - band} 354Z`} fill={label.color} />
      <BandPrint label={label} half={band} />
      <path d={`M${75 - band} 254Q75 268 ${75 + band} 254V354Q75 368 ${75 - band} 354Z`} fill={`url(#${id}round)`} opacity="0.85" />
      {/* A film label is never quite flat */}
      <path d={`M${75 + band * 0.42} 262C${75 + band * 0.5} 292 ${75 + band * 0.34} 318 ${75 + band * 0.44} 362`} stroke="#fff" strokeOpacity="0.16" strokeWidth="3" fill="none" />
      <path d={`M${75 - band} 255Q75 269 ${75 + band} 255`} stroke="#fff" strokeOpacity="0.75" strokeWidth="1.8" fill="none" />
      <path d={mold.light} fill={`url(#${id}window)`} />
      <path d={mold.far} fill={liquid.foam} opacity="0.42" />
      <path d={mold.body} fill={`url(#${id}mist)`} />
      <path d={mold.body} fill="none" stroke="#1a0c06" strokeOpacity="0.55" strokeWidth="2" />
      {/* Collar, the ring that snaps, and the cap */}
      <path d={`M${75 - cap.collar} 65H${75 + cap.collar}V73Q75 79 ${75 - cap.collar} 73Z`} fill={`url(#${id}neck)`} stroke="#5d7089" strokeWidth="1" />
      <path d={`M${77 - cap.half} 54H${73 + cap.half}V62Q75 66 ${77 - cap.half} 62Z`} fill={`url(#${id}cap)`} />
      <path d={`M${77 - cap.half} 55Q75 59 ${73 + cap.half} 55`} stroke="#000" strokeOpacity="0.5" strokeWidth="2" fill="none" />
      <path d={`M${75 - cap.half} ${cap.top + 8}Q${75 - cap.half} ${cap.top} ${83 - cap.half} ${cap.top - 1}Q75 ${cap.top - 4} ${67 + cap.half} ${cap.top - 1}Q${75 + cap.half} ${cap.top} ${75 + cap.half} ${cap.top + 8}V51Q75 57 ${75 - cap.half} 51Z`} fill={`url(#${id}cap)`} />
      <path d={ribs.map((x) => `M${75 + x} ${cap.top + 11}V${52 + 3 * (1 - (x / cap.half) ** 2)}`).join("")} stroke="#000" strokeOpacity="0.32" strokeWidth={cap.ribs > 12 ? 1.2 : 1.7} />
      <path d={`M${78 - cap.half} ${cap.top + 7}Q${84 - cap.half} ${cap.top + 1} 75 ${cap.top}Q${66 + cap.half} ${cap.top + 1} ${72 + cap.half} ${cap.top + 7}Q75 ${cap.top + 11} ${78 - cap.half} ${cap.top + 7}Z`} fill="#fff" opacity="0.38" />
    </g>
  );
}

function CanDefs({ id, metal, label }: { id: string; metal: [string, string, string]; label: Label }) {
  return (
    <>
      <linearGradient id={`${id}can`} x1="0" x2="1">
        <stop offset="0" stopColor={metal[2]} />
        <stop offset="0.12" stopColor={metal[1]} />
        <stop offset="0.24" stopColor="#fff" />
        <stop offset="0.34" stopColor={metal[0]} />
        <stop offset="0.66" stopColor={metal[1]} />
        <stop offset="0.86" stopColor={metal[2]} />
        <stop offset="0.94" stopColor={metal[0]} />
        <stop offset="1" stopColor={metal[2]} />
      </linearGradient>
      <linearGradient id={`${id}rim`} x1="0" x2="1">
        <stop offset="0" stopColor="#66758a" />
        <stop offset="0.25" stopColor="#fff" />
        <stop offset="0.5" stopColor="#a5b3c4" />
        <stop offset="0.8" stopColor="#eef3f8" />
        <stop offset="1" stopColor="#59677c" />
      </linearGradient>
      <linearGradient id={`${id}ink`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor={label.color} />
        <stop offset="0.55" stopColor={label.color} />
        <stop offset="1" stopColor={label.dark} />
      </linearGradient>
      <clipPath id={`${id}side`}>
        <path d={SIDE} />
      </clipPath>
    </>
  );
}

const SIDE = "M10 46Q75 60 140 46V224Q75 239 10 224Z";

/** Half a slice of citrus, for the drinks that taste of it. */
function Slice({ x, y, r, rind, flesh }: { x: number; y: number; r: number; rind: string; flesh: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(-18)`}>
      <circle r={r} fill={rind} />
      <circle r={r * 0.88} fill="#fff8dc" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M0 ${-r * 0.1}Q${-r * 0.27} ${-r * 0.44} ${-r * 0.25} ${-r * 0.75}Q0 ${-r * 0.88} ${r * 0.25} ${-r * 0.75}Q${r * 0.27} ${-r * 0.44} 0 ${-r * 0.1}Z`} fill={flesh} transform={`rotate(${i * 40})`} />
      ))}
    </g>
  );
}

/** What is printed on a can under its name. Our own drawing, never anyone's art. */
function CanPrint({ label }: { label: Label }) {
  const round = (y: number) => `M10 ${y}Q75 ${y + 15} 140 ${y}`;
  switch (label.can) {
    case "lemon":
      return (
        <>
          <path d="M10 168Q75 142 140 182V240H10Z" fill="#7d4a00" opacity="0.55" />
          <Slice x={108} y={204} r={37} rind="#f3c51d" flesh="#f8d837" />
          <path d="M66 196C44 178 30 184 22 200C38 212 54 210 66 196ZM66 196L30 200" fill="#2f7a2c" stroke="#1c4f1b" strokeWidth="1.4" />
        </>
      );
    case "citrus":
      return <Slice x={112} y={206} r={40} rind={label.dark} flesh="#ffb04a" />;
    case "splash":
      return (
        <>
          <path d="M10 194C28 178 38 206 54 190C68 174 78 208 96 188C110 172 122 196 140 180V240H10Z" fill="#ffc23a" />
          <path d="M10 208C30 192 44 218 62 204C80 190 92 220 112 202C124 192 132 204 140 198V240H10Z" fill="#f26a1b" />
          <path d="M50 176a5 6.5 0 1 0 .1 0ZM92 172a4 5.4 0 1 0 .1 0ZM118 166a3 4 0 1 0 .1 0ZM30 172a3 4 0 1 0 .1 0Z" fill="#ffc23a" />
        </>
      );
    case "silver":
      return (
        <>
          <path d="M10 46Q75 60 140 46V88Q75 103 10 88Z" fill="#dfe5ec" />
          <path d={round(92)} stroke="#fff" strokeOpacity="0.9" strokeWidth="2.4" fill="none" />
          <path d={round(192)} stroke="#dfe5ec" strokeWidth="9" fill="none" />
          <path d={round(203)} stroke="#dfe5ec" strokeWidth="2.4" fill="none" />
        </>
      );
    case "slash":
      return <path d="M10 210L140 150V178L10 238ZM10 196L140 136V142L10 202Z" fill="#fff" opacity="0.34" />;
    default:
      return (
        <>
          <path d={round(70)} stroke="#fff" strokeOpacity="0.85" strokeWidth="3" fill="none" />
          <path d={round(198)} stroke="#fff" strokeOpacity="0.85" strokeWidth="6" fill="none" />
        </>
      );
  }
}

/** A 12 oz can. Its color stops at its own height on the shoulder, and the tab lies where it was seamed. 150 by 262. */
function CanArt({ id, label, turn = 0 }: { id: string; label: Label; turn?: number }) {
  const inked = label.can === "lemon" || label.can === "splash";
  return (
    <g>
      {/* Foot: it tucks in, then catches the light on the ring it stands on */}
      <path d="M10 222Q75 237 140 222C140 236 129 239 126 250Q75 263 24 250C21 239 10 236 10 222Z" fill={`url(#${id}can)`} />
      <path d="M22 243Q75 256 128 243L126 250Q75 263 24 250Z" fill="#0c1626" opacity="0.5" />
      <path d="M24 250Q75 262 126 250" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" fill="none" />
      {/* Side */}
      <path d={SIDE} fill={`url(#${id}ink)`} />
      <g clipPath={`url(#${id}side)`}>
        {/* It runs right round the can, so turning one brings the far side in at the edge */}
        {(turn ? [turn, turn - Math.sign(turn) * 130] : [0]).map((x) => (
          <g key={x} transform={x ? `translate(${x} 0)` : undefined}>
            <CanPrint label={label} />
          </g>
        ))}
      </g>
      <path d={SIDE} fill={`url(#${id}round)`} />
      <path d={SIDE} fill={`url(#${id}mist)`} />
      <path d="M25 66Q26 58 32 59L42 61V196Q35 206 25 196Z" fill={`url(#${id}side-light)`} />
      <path d="M125 62L130 61V188L125 190Z" fill={`url(#${id}window)`} opacity="0.7" />
      {/* Neck: in from the side to the rim, brightest across its shoulder */}
      <path d="M23 15C23 30 10 31 10 46Q75 60 140 46C140 31 127 30 127 15Q75 27 23 15Z" fill={`url(#${id}can)`} />
      {inked && (
        <>
          <path d="M17 31C12 36 10 40 10 46Q75 60 140 46C140 40 138 36 133 31Q75 45 17 31Z" fill={label.color} />
          <path d="M17 31C12 36 10 40 10 46Q75 60 140 46C140 40 138 36 133 31Q75 45 17 31Z" fill={`url(#${id}round)`} opacity="0.8" />
        </>
      )}
      <path d="M17 32Q75 46 133 32" stroke="#fff" strokeOpacity="0.8" strokeWidth={inked ? 1.8 : 3.5} strokeLinecap="round" fill="none" />
      {!inked && <path d="M12 40Q75 54 138 40" stroke="#22324a" strokeOpacity="0.32" strokeWidth="4" fill="none" />}
      <path d="M10 46Q75 60 140 46" stroke="#fff" strokeOpacity={inked ? 0.3 : 0.7} strokeWidth="1.8" fill="none" />
      <path d="M10 224Q75 239 140 224" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.6" fill="none" />
      {/* Lid: a rolled rim, the sunk panel inside it, and the tab */}
      <ellipse cx="75" cy="13" rx="53" ry="10" fill={`url(#${id}rim)`} stroke="#4f5e74" strokeWidth="1.4" />
      <path d="M22.5 14.5A53 10 0 0 0 127.5 14.5" fill="none" stroke="#fff" strokeWidth="2.6" />
      <path d="M23 19.5A53 10 0 0 0 127 19.5" fill="none" stroke="#1d2c44" strokeOpacity="0.45" strokeWidth="2.4" />
      <ellipse cx="75" cy="13.4" rx="46" ry="7.2" fill="#5c6c83" />
      <ellipse cx="75" cy="15" rx="43" ry="5.6" fill="#c3cedb" />
      <g transform={label.can === "silver" || label.can === "splash" ? "translate(150 0) scale(-1 1)" : undefined}>
        <ellipse cx="66" cy="15.6" rx="13" ry="2.6" fill="#8595aa" />
        <path d="M68 13.4Q70 10.6 80 10.8Q91 11 92 13.6Q91 16.4 80 16.4Q70 16.4 68 13.4Z" fill="#eef3f8" stroke="#66768c" strokeWidth="1.1" />
        <ellipse cx="85" cy="13.6" rx="3.6" ry="1.3" fill="#66768c" />
      </g>
    </g>
  );
}

const METAL: [string, string, string] = ["#f2f6fa", "#b4c0ce", "#5f6d81"];

function Defs({ id, kind, label }: { id: string; kind: Kind; label: Label }) {
  return (
    <>
      <RoundDefs id={id} />
      {/* The bottle narrows upward, so a drop's track stops at its edge */}
      <clipPath id={`${id}skin`}>
        <path d={kind === "bottle" ? SHAPED[label.mold ?? "curved"].body : SIDE} />
      </clipPath>
      {kind === "bottle" ? <BottleDefs id={id} liquid={LIQUIDS[label.liquid]} cap={label.cap ?? [label.color, label.dark]} /> : <CanDefs id={id} metal={METAL} label={label} />}
    </>
  );
}

const MIDDLE = { bottle: 308, can: 128 };
const WIDE = { bottle: 114, can: 114 };
/** Where a name is, the water keeps off it, so it can be read. */
const readable = (kind: Kind) => (y: number) => Math.abs(y - (kind === "bottle" ? 306 : 130)) > (kind === "bottle" ? 38 : 42);

const water = (kind: Kind, label: Label, seed: number, many: number) =>
  kind === "bottle" ? wet(seed, many, 112, 470, SHAPED[label.mold ?? "curved"].half, readable(kind)) : wet(seed, many, 52, 222, () => 64, readable(kind));

/** Spaced so they carry on across the join from one bay to the next. */
const WIRES = Array.from({ length: 12 }, (_, i) => 19.75 + i * 39.5);
/** From one drink to the next along the shelf. */
const STEP = 158;
/** Nobody squares up every bottle, so each stands turned a little its own way. */
const TURNS = [-9, 5, 0, 8, -4, 3];

/**
 * The front of the cardboard tray they came in, cut low in the middle so the drink shows. Its edge is the cut
 * end of the board, with the wave inside it.
 */
function Tray({ id, wide, y, deep, label, plain = false }: { id: string; wide: number; y: number; deep: number; label: Label; plain?: boolean }) {
  const dip = `M0 ${y}H${wide * 0.16}C${wide * 0.23} ${y} ${wide * 0.22} ${y + deep * 0.42} ${wide * 0.3} ${y + deep * 0.42}H${wide * 0.7}C${wide * 0.78} ${y + deep * 0.42} ${wide * 0.77} ${y} ${wide * 0.84} ${y}H${wide}`;
  return (
    <g>
      <path d={`${dip}V${y + deep}H0Z`} fill="#02060f" opacity="0.5" transform="translate(0 -5)" />
      <path d={`${dip}V${y + deep}H0Z`} fill={`url(#${id}board)`} />
      {!plain && <path d={`M0 ${y + deep * 0.66}H${wide}V${y + deep * 0.86}H0Z`} fill={label.color} opacity="0.92" />}
      <path d={dip} fill="none" stroke="#fbe6c2" strokeWidth="4" />
      <path d={dip} fill="none" stroke="#8a5f2f" strokeWidth="1.6" strokeDasharray="2 3.4" transform="translate(0 1)" />
      <path d={`M1.5 ${y}V${y + deep}M${wide - 1.5} ${y}V${y + deep}`} stroke="#5b3a18" strokeOpacity="0.55" strokeWidth="3" />
      <path d={`M0 ${y + deep}H${wide}`} stroke="#3d2610" strokeOpacity="0.7" strokeWidth="2.5" />
    </g>
  );
}

/**
 * One bay of the cooler, faced two or three across and full to the front, with the next row back in the shade
 * behind it. Cans stand two trays high, so they fill the shelf the way the bottles do.
 */
export function Bay({ kind, label: name, seed, across }: { kind: Kind; label: LabelName; seed: number; across: 2 | 3 }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const label: Label = LABELS[name];
  const wide = across * STEP;
  const front = Array.from({ length: across }, (_, i) => 4 + i * STEP);
  const between = front.slice(1).map((x) => x - STEP / 2);
  // Every one in front is wet in its own way: the lower row, then the upper.
  const drops = useMemo(() => Array.from({ length: across * 2 }, (_, i) => water(kind, label, seed * 31 + i * 7, kind === "bottle" ? 96 : 84)), [kind, label, seed, across]);
  const turned = kind === "can" && label.can !== undefined && label.can !== "silver";
  const back = (x: number, y: number) => (
    <use key={`${x} ${y}`} href={`#${id}one`} transform={`translate(${x + 6} ${y}) scale(0.92)`} />
  );
  const one = (x: number, y: number, n: number): ReactNode => (
    <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
      <use href={`#${id}${turned && n % 2 ? "two" : "one"}`} />
      <Name label={label} middle={MIDDLE[kind]} wide={WIDE[kind]} turn={TURNS[(n + seed) % TURNS.length]} />
      <Drops id={id} water={drops[n]!} />
    </g>
  );
  return (
    <svg className="pg-bay-art" data-kind={kind} viewBox={`0 -40 ${wide} 582`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <Defs id={id} kind={kind} label={label} />
        <g id={`${id}one`}>{kind === "bottle" ? <BottleArt id={id} liquid={LIQUIDS[label.liquid]} label={label} /> : <CanArt id={id} label={label} turn={turned ? 7 : 0} />}</g>
        {turned && (
          <g id={`${id}two`}>
            <CanArt id={id} label={label} turn={-19} />
          </g>
        )}
        <radialGradient id={`${id}foot`}>
          <stop offset="0" stopColor="#020916" stopOpacity="0.95" />
          <stop offset="0.6" stopColor="#020916" stopOpacity="0.55" />
          <stop offset="1" stopColor="#020916" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}deck`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#0b1a36" />
          <stop offset="1" stopColor="#3b5d8e" />
        </linearGradient>
        <linearGradient id={`${id}shade`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#0c2048" stopOpacity="0.34" />
          <stop offset="0.35" stopColor="#081838" stopOpacity="0.62" />
          <stop offset="1" stopColor="#050f26" stopOpacity="0.72" />
        </linearGradient>
        <linearGradient id={`${id}board`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#d9ab6c" />
          <stop offset="0.5" stopColor="#c08e4e" />
          <stop offset="1" stopColor="#8f6331" />
        </linearGradient>
      </defs>
      {/* The wire shelf, seen a little from above, running back into the dark */}
      <path d={`M0 470H${wide}V542H0Z`} fill={`url(#${id}deck)`} />
      {WIRES.slice(0, across * 4).map((x) => (
        <path key={x} d={`M${x} 470V542`} stroke="#9fb6d4" strokeOpacity="0.45" strokeWidth="2.5" />
      ))}
      {/* The next row back, out of the light. Only slivers of it show, so its names are left off: half a word reads as a mistake. */}
      {kind === "bottle" ? (
        between.map((x) => back(x, 32))
      ) : (
        <>
          {between.map((x) => back(x, 262))}
          <g className="pg-upper">{between.map((x) => back(x, 34))}</g>
        </>
      )}
      <path d={`M0 -10H${wide}V500H0Z`} fill={`url(#${id}shade)`} />
      {front.map((x) => (
        <ellipse key={x} cx={x + 75} cy="526" rx="88" ry="14" fill={`url(#${id}foot)`} />
      ))}
      {front.map((x, i) => one(x, kind === "bottle" ? 32 : 268, i))}
      <Tray id={id} wide={wide} y={496} deep={40} label={label} />
      {kind === "can" && (
        <g className="pg-upper">
          {front.map((x, i) => one(x, 18, across + i))}
          <Tray id={id} wide={wide} y={250} deep={34} label={label} />
        </g>
      )}
    </svg>
  );
}

/** One container on its own, for the list. Its name is beside it there, so the band is plain unless `named`. */
export function OnePack({ kind, label: name, named = false }: { kind: Kind; label: LabelName; named?: boolean }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const label: Label = LABELS[name];
  const drops = useMemo(() => water(kind, label, 3, named ? 60 : 26), [kind, label, named]);
  return (
    <svg viewBox={kind === "bottle" ? "0 4 150 500" : "0 0 150 264"} aria-hidden="true" focusable="false">
      <defs>
        <Defs id={id} kind={kind} label={label} />
      </defs>
      {kind === "bottle" ? <BottleArt id={id} liquid={LIQUIDS[label.liquid]} label={label} /> : <CanArt id={id} label={label} />}
      {named && <Name label={label} middle={MIDDLE[kind]} wide={WIDE[kind] * (kind === "can" ? 0.95 : 1)} />}
      <Drops id={id} water={drops} />
    </svg>
  );
}
