import { useId, useMemo } from "react";
import { r1, seeded } from "./draw";
import type { Liquid } from "./Glass";
import { LABELS, type Label, type LabelName } from "./labels";
import { LIQUIDS } from "./liquids";

/** Outline of a 20 oz bottle, 150 wide by 500 tall, centred on x = 75. */
const BOTTLE =
  "M56 46H94V70C94 92 104 104 118 124C134 146 140 166 140 194V236C140 248 133 254 133 264V352C133 362 140 368 140 380V462Q140 482 130 490Q120 497 106 490Q96 484 86 492Q75 499 64 492Q54 484 44 490Q30 497 20 490Q10 482 10 462V380C10 368 17 362 17 352V264C17 254 10 248 10 236V194C10 166 16 146 32 124C46 104 56 92 56 70Z";

/** The band across a bottle or can: one color, shaded round, and the name if there is room to read it. */
function Band({ id, label, top, bottom, left, named }: { id: string; label: Label; top: number; bottom: number; left: number; named: boolean }) {
  const right = 150 - left;
  const middle = (top + bottom) / 2 + 9;
  const longest = Math.max(...label.lines.map((line) => line.length));
  // Clear of the edges, where the band turns away round the side.
  const size = Math.min(label.lines.length > 1 ? 32 : 46, ((right - left) * 1.68) / longest);
  return (
    <g>
      <path d={`M${left} ${top}Q75 ${top + 14} ${right} ${top}V${bottom}Q75 ${bottom + 14} ${left} ${bottom}Z`} fill={label.color} />
      <path d={`M${left} ${top}Q75 ${top + 14} ${right} ${top}V${bottom}Q75 ${bottom + 14} ${left} ${bottom}Z`} fill={`url(#${id}round)`} />
      <path d={`M${left} ${top}Q75 ${top + 14} ${right} ${top}M${left} ${bottom}Q75 ${bottom + 14} ${right} ${bottom}`} stroke="#fff" strokeOpacity="0.6" strokeWidth="2.5" fill="none" />
      {named &&
        label.lines.map((line, i) => (
          <text key={line} x="75" y={middle + (i - (label.lines.length - 1) / 2) * size * 0.92 + size * 0.34} textAnchor="middle" className="pg-band-name" fontSize={size}>
            {line}
          </text>
        ))}
    </g>
  );
}

function RoundDefs({ id }: { id: string }) {
  return (
    <linearGradient id={`${id}round`} x1="0" x2="1">
      <stop offset="0" stopColor="#050a18" stopOpacity="0.55" />
      <stop offset="0.12" stopColor="#050a18" stopOpacity="0.1" />
      <stop offset="0.2" stopColor="#fff" stopOpacity="0.34" />
      <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
      <stop offset="0.72" stopColor="#050a18" stopOpacity="0.08" />
      <stop offset="1" stopColor="#050a18" stopOpacity="0.6" />
    </linearGradient>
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
        <stop offset="1" stopColor={liquid.glow} stopOpacity="0.9" />
      </linearGradient>
      <linearGradient id={`${id}cap`} x1="0" x2="1">
        <stop offset="0" stopColor={cap[1]} />
        <stop offset="0.3" stopColor={cap[0]} />
        <stop offset="0.45" stopColor="#fff" stopOpacity="0.9" />
        <stop offset="0.55" stopColor={cap[0]} />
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

function BottleArt({ id, liquid, seed, label, named }: { id: string; liquid: Liquid; seed: number; label: Label; named: boolean }) {
  const beads = useMemo(() => {
    const rand = seeded(seed);
    return Array.from({ length: 34 }, () => ({ x: r1(16 + rand() * 118), y: r1(150 + rand() * 320), r: r1(0.9 + rand() ** 3 * 3) }));
  }, [seed]);
  return (
    <g>
      <path d={BOTTLE} fill={`url(#${id}neck)`} />
      <path d="M58 78H92C95 94 106 107 118 124C134 146 140 166 140 194V236C140 248 133 254 133 264V352C133 362 140 368 140 380V462Q140 482 130 490Q120 497 106 490Q96 484 86 492Q75 499 64 492Q54 484 44 490Q30 497 20 490Q10 482 10 462V380C10 368 17 362 17 352V264C17 254 10 248 10 236V194C10 166 16 146 32 124C44 107 55 94 58 78Z" fill={`url(#${id}drink)`} />
      <path d={BOTTLE} fill={`url(#${id}low)`} />
      <ellipse cx="75" cy="79" rx="17" ry="3.5" fill={liquid.foam} />
      {/* Band, shoulder and feet */}
      <Band id={id} label={label} top={256} bottom={354} left={16} named={named} />
      <path d="M14 194Q75 206 136 194M14 384Q75 396 136 384" stroke="#000" strokeOpacity="0.35" strokeWidth="4" fill="none" />
      <path d="M44 488Q40 452 54 430M106 488Q110 452 96 430M75 495V446" stroke={liquid.glow} strokeOpacity="0.6" strokeWidth="4" fill="none" strokeLinecap="round" />
      {beads.filter((b) => !named || Math.abs(b.y - 314) > 34).map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="#fff" opacity={b.r > 2 ? 0.55 : 0.35} />
      ))}
      {/* Tall strip light in the cooler door */}
      <path d="M34 142C24 160 22 178 22 200V234C22 246 29 254 29 266V350C29 360 22 370 22 382V458" stroke="#fff" strokeOpacity="0.62" strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M124 160C129 172 130 184 130 200V232" stroke="#fff" strokeOpacity="0.4" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d={BOTTLE} fill="none" stroke="#1a0c06" strokeOpacity="0.45" strokeWidth="2" />
      {/* Cap */}
      <path d="M50 66H100V74H50Z" fill={`url(#${id}neck)`} stroke="#6d8199" strokeWidth="1" />
      <path d="M49 18Q49 12 56 12H94Q101 12 101 18V60H49Z" fill={`url(#${id}cap)`} />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M${52.5 + i * 4.1} 22V58`} stroke="#000" strokeOpacity="0.2" strokeWidth="1.4" />
      ))}
    </g>
  );
}

function CanDefs({ id, metal }: { id: string; metal: [string, string, string] }) {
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
    </>
  );
}

/** A 12 oz can, bare metal but for its band. 150 by 262. */
function CanArt({ id, seed, label, named }: { id: string; seed: number; label: Label; named: boolean }) {
  const beads = useMemo(() => {
    const rand = seeded(seed);
    return Array.from({ length: 30 }, () => ({ x: r1(10 + rand() * 130), y: r1(40 + rand() * 190), r: r1(0.9 + rand() ** 4 * 4.2) }));
  }, [seed]);
  return (
    <g>
      <path d="M24 12L10 34V232L22 252Q75 266 128 252L140 232V34L126 12Z" fill={`url(#${id}can)`} />
      <path d="M22 252Q75 266 128 252L140 232Q75 248 10 232Z" fill={`url(#${id}rim)`} />
      <path d="M10 34Q75 48 140 34L126 12Q75 22 24 12Z" fill={`url(#${id}rim)`} />
      <ellipse cx="75" cy="12" rx="52" ry="8" fill="#dfe6ee" stroke="#76869b" strokeWidth="2.5" />
      <ellipse cx="75" cy="13" rx="42" ry="5" fill="#a9b6c6" />
      <path d="M10 34Q75 48 140 34M10 232Q75 248 140 232" stroke="#000" strokeOpacity="0.3" strokeWidth="1.6" fill="none" />
      <Band id={id} label={label} top={70} bottom={196} left={10} named={named} />
      {beads.filter((b) => !named || Math.abs(b.y - 142) > 34).map((b, i) => (
        <g key={i}>
          <circle cx={b.x} cy={r1(b.y + b.r * 0.35)} r={b.r} fill="#000" opacity="0.22" />
          <circle cx={b.x} cy={b.y} r={b.r} fill="#fff" opacity="0.6" />
        </g>
      ))}
    </g>
  );
}

const METAL: [string, string, string] = ["#f2f6fa", "#b4c0ce", "#5f6d81"];

function Defs({ id, kind, label }: { id: string; kind: "bottle" | "can"; label: Label }) {
  return (
    <>
      <RoundDefs id={id} />
      {kind === "bottle" ? <BottleDefs id={id} liquid={LIQUIDS[label.liquid]} cap={[label.color, label.dark]} /> : <CanDefs id={id} metal={METAL} />}
    </>
  );
}

function One({ id, kind, label, seed, named }: { id: string; kind: "bottle" | "can"; label: Label; seed: number; named: boolean }) {
  return kind === "bottle" ? (
    <BottleArt id={id} liquid={LIQUIDS[label.liquid]} seed={seed} label={label} named={named} />
  ) : (
    <CanArt id={id} seed={seed} label={label} named={named} />
  );
}

/** Spaced so they carry on across the join from one bay to the next. */
const WIRES = Array.from({ length: 12 }, (_, i) => 19.75 + i * 39.5);

/** Where each one stands, left edge first. `up` is the second layer of cans, `turned` shows its plain side. */
export interface Spot {
  x: number;
  up?: boolean;
  turned?: boolean;
}

/** One bay of the cooler. Each is faced differently, the way a shelf is once people have been buying from it. */
export function Bay({ kind, label: name, seed, spots, back = [94, 252] }: { kind: "bottle" | "can"; label: LabelName; seed: number; spots: readonly Spot[]; back?: readonly number[] }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const label = LABELS[name];
  const floor = kind === "bottle" ? 32 : 269;
  /* Cold ones further back show in the gaps, never over the edge of the bay, where the next drink would cut them off */
  const rows = kind === "bottle" ? [26] : [251, -4];
  return (
    <svg className="pg-bay-art" viewBox="0 -40 474 624" aria-hidden="true" focusable="false">
      <defs>
        <Defs id={id} kind={kind} label={label} />
        <g id={`${id}one`}>
          <One id={id} kind={kind} label={label} seed={seed} named />
        </g>
        <g id={`${id}far`}>
          <One id={id} kind={kind} label={label} seed={seed} named={false} />
        </g>
        <radialGradient id={`${id}foot`}>
          <stop offset="0" stopColor="#020916" stopOpacity="0.9" />
          <stop offset="0.6" stopColor="#020916" stopOpacity="0.5" />
          <stop offset="1" stopColor="#020916" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}deck`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#0b1a36" />
          <stop offset="1" stopColor="#30507f" />
        </linearGradient>
        <linearGradient id={`${id}rod`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#7f93ad" />
          <stop offset="0.3" stopColor="#ffffff" />
          <stop offset="1" stopColor="#6a7d97" />
        </linearGradient>
      </defs>
      {/* The wire shelf, seen a little from above, running back into the dark */}
      <path d="M0 470H474V540H0Z" fill={`url(#${id}deck)`} />
      {WIRES.map((x) => (
        <path key={x} d={`M${x} 470V540`} stroke="#9fb6d4" strokeOpacity="0.4" strokeWidth="2.5" />
      ))}
      <path d="M0 471H474" stroke="#6f88aa" strokeOpacity="0.6" strokeWidth="2" />
      {/* The ones behind stand further back, out of the light */}
      <g opacity="0.42">
        {back.flatMap((x) => rows.map((y) => <use key={`${x}${y}`} href={`#${id}far`} transform={`translate(${x} ${y}) scale(0.92)`} />))}
      </g>
      {spots.map(({ x, up, turned }) => (
        <g key={`${x}${up}`}>
          {!up && <ellipse cx={x + 75} cy="527" rx="86" ry="13" fill={`url(#${id}foot)`} />}
          <use href={`#${id}${turned ? "far" : "one"}`} transform={`translate(${x} ${up ? floor - 255 : floor})`} />
        </g>
      ))}
      {/* Its front edge: two rods and the wires between them */}
      <path d="M0 546H474V584H0Z" fill="#081329" />
      {WIRES.map((x) => (
        <path key={x} d={`M${x} 544V578`} stroke="#b9c8da" strokeWidth="4" />
      ))}
      <rect x="0" y="537" width="474" height="11" fill={`url(#${id}rod)`} />
      <rect x="0" y="573" width="474" height="9" fill={`url(#${id}rod)`} />
    </svg>
  );
}

/** One container on its own, for the list. Its name is beside it there, so the band is plain unless `named`. */
export function OnePack({ kind, label: name, named = false }: { kind: "bottle" | "can"; label: LabelName; named?: boolean }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const label = LABELS[name];
  return (
    <svg viewBox={kind === "bottle" ? "0 4 150 500" : "0 0 150 264"} aria-hidden="true" focusable="false">
      <defs>
        <Defs id={id} kind={kind} label={label} />
      </defs>
      <One id={id} kind={kind} label={label} seed={3} named={named} />
    </svg>
  );
}
