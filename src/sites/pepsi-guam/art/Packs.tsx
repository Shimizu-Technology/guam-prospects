import { useId, useMemo } from "react";
import { r1, seeded } from "./draw";
import type { Liquid } from "./Glass";
import { LABELS, type Label, type LabelName } from "./labels";
import { LIQUIDS } from "./liquids";

/** Outline of a 20 oz bottle, 150 wide by 500 tall, centred on x = 75. */
const BOTTLE =
  "M56 46H94V70C94 92 104 104 118 124C134 146 140 166 140 194V236C140 248 133 254 133 264V352C133 362 140 368 140 380V462Q140 482 130 490Q120 497 106 490Q96 484 86 492Q75 499 64 492Q54 484 44 490Q30 497 20 490Q10 482 10 462V380C10 368 17 362 17 352V264C17 254 10 248 10 236V194C10 166 16 146 32 124C46 104 56 92 56 70Z";

/** The name in our own type, set to fit the part of the side that faces you. */
function Name({ label, middle, wide }: { label: Label; middle: number; wide: number }) {
  const longest = Math.max(...label.lines.map((line) => line.length));
  const size = Math.min(label.lines.length > 1 ? 33 : 48, (wide * 1.7) / longest);
  return label.lines.map((line, i) => (
    <text key={line} x="75" y={middle + (i - (label.lines.length - 1) / 2) * size * 0.92 + size * 0.34} textAnchor="middle" className="pg-band-name" fontSize={size}>
      {line}
    </text>
  ));
}

/** Light on anything round: a soft strip left of the middle, dark where it turns away, a little coming back at the far edge. */
function RoundDefs({ id }: { id: string }) {
  return (
    <linearGradient id={`${id}round`} x1="0" x2="1">
      <stop offset="0" stopColor="#000" stopOpacity="0.62" />
      <stop offset="0.08" stopColor="#000" stopOpacity="0.2" />
      <stop offset="0.15" stopColor="#fff" stopOpacity="0.1" />
      <stop offset="0.21" stopColor="#fff" stopOpacity="0.62" />
      <stop offset="0.27" stopColor="#fff" stopOpacity="0.5" />
      <stop offset="0.36" stopColor="#fff" stopOpacity="0.06" />
      <stop offset="0.58" stopColor="#000" stopOpacity="0" />
      <stop offset="0.84" stopColor="#000" stopOpacity="0.46" />
      <stop offset="0.93" stopColor="#000" stopOpacity="0.24" />
      <stop offset="0.965" stopColor="#fff" stopOpacity="0.3" />
      <stop offset="1" stopColor="#000" stopOpacity="0.6" />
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
    return Array.from({ length: 30 }, () => ({ x: r1(18 + rand() * 114), y: r1(150 + rand() * 320), r: r1(0.9 + rand() ** 3 * 2.8) })).filter((b) => b.y < 250 || b.y > 362);
  }, [seed]);
  const drink = "M58 80H92C95 95 106 107 118 124C134 146 140 166 140 194V236C140 248 133 254 133 264V352C133 362 140 368 140 380V462Q140 482 130 490Q120 497 106 490Q96 484 86 492Q75 499 64 492Q54 484 44 490Q30 497 20 490Q10 482 10 462V380C10 368 17 362 17 352V264C17 254 10 248 10 236V194C10 166 16 146 32 124C44 107 55 95 58 80Z";
  return (
    <g>
      <path d={BOTTLE} fill={`url(#${id}neck)`} />
      <path d={drink} fill={`url(#${id}drink)`} />
      <path d={BOTTLE} fill={`url(#${id}low)`} />
      {/* The surface, with the light coming through the neck above it */}
      <ellipse cx="75" cy="80" rx="17" ry="3.6" fill={liquid.foam} />
      <path d="M61 77V71M66 77V71" stroke="#fff" strokeOpacity="0.85" strokeWidth="3" strokeLinecap="round" />
      {/* Thick plastic goes dark just inside its edge */}
      <path d="M36 126C20 148 15 168 15 196V234C15 246 21 253 21 264V352C21 362 15 370 15 381V460M114 126C130 148 135 168 135 196V234C135 246 129 253 129 264V352C129 362 135 370 135 381V460" stroke="#000" strokeOpacity="0.3" strokeWidth="7" fill="none" />
      {/* Shoulder groove, waist and feet */}
      <path d="M12 192Q75 206 138 192M12 386Q75 399 138 386" stroke="#000" strokeOpacity="0.42" strokeWidth="4" fill="none" />
      <path d="M13 196Q75 210 137 196M13 390Q75 403 137 390" stroke="#fff" strokeOpacity="0.2" strokeWidth="2" fill="none" />
      <path d="M46 490C38 470 40 448 54 428M104 490C112 470 110 448 96 428" stroke="#000" strokeOpacity="0.45" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M51 489C44 470 46 450 58 432M99 489C106 470 104 450 92 432M75 494V442" stroke={liquid.glow} strokeOpacity="0.75" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      {beads.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="#fff" opacity={b.r > 2 ? 0.5 : 0.32} />
      ))}
      {/* The band sits just proud of the plastic, so it throws a line of shadow */}
      <path d="M15 358Q75 372 135 358V366Q75 380 15 366Z" fill="#000" opacity="0.4" />
      <path d="M15 254Q75 268 135 254V354Q75 368 15 354Z" fill={label.color} />
      <path d="M15 330Q75 344 135 330V354Q75 368 15 354Z" fill={label.dark} opacity="0.35" />
      <path d="M15 254Q75 268 135 254V354Q75 368 15 354Z" fill={`url(#${id}round)`} opacity="0.85" />
      <path d="M15 255Q75 269 135 255" stroke="#fff" strokeOpacity="0.75" strokeWidth="2.2" fill="none" />
      {named && <Name label={label} middle={311} wide={118} />}
      {/* The cooler's strip light: a long one down the near side that thins out at both ends, a short one on the far shoulder */}
      <path d="M46 112C28 136 21 156 20 188C19 206 20 224 24 242C26 224 26 208 28 190C31 160 38 138 54 116Z" fill="#fff" opacity="0.78" />
      <path d="M20 374C18 396 18 430 22 460C27 430 27 396 26 374Z" fill="#fff" opacity="0.6" />
      <path d="M116 136C126 154 130 172 131 192C132 210 131 222 129 232C126 214 126 176 116 136Z" fill={liquid.foam} opacity="0.55" />
      <path d={BOTTLE} fill="none" stroke="#1a0c06" strokeOpacity="0.55" strokeWidth="2" />
      {/* Collar and cap */}
      <path d="M48 66H102V75Q75 80 48 75Z" fill={`url(#${id}neck)`} stroke="#5d7089" strokeWidth="1" />
      <path d="M52 54H98V63Q75 67 52 63Z" fill={`url(#${id}cap)`} />
      <path d="M52 55Q75 59 98 55" stroke="#000" strokeOpacity="0.5" strokeWidth="2" fill="none" />
      <path d="M49 20Q49 12 57 11Q75 8 93 11Q101 12 101 20V52Q75 57 49 52Z" fill={`url(#${id}cap)`} />
      {[52, 55, 59, 64, 69.5, 75, 80.5, 86, 91, 95, 98].map((x) => (
        <path key={x} d={`M${x} 23V${x > 60 && x < 90 ? 53.5 : 52}`} stroke="#000" strokeOpacity="0.3" strokeWidth="1.5" />
      ))}
      <path d="M52 19Q56 13 75 12Q94 13 98 19Q75 23 52 19Z" fill="#fff" opacity="0.35" />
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

/** A 12 oz can: a plain color up to the bare metal of its neck and its foot. 150 by 262. */
function CanArt({ id, seed, label, named }: { id: string; seed: number; label: Label; named: boolean }) {
  const beads = useMemo(() => {
    const rand = seeded(seed);
    return Array.from({ length: 34 }, () => ({ x: r1(15 + rand() * 120), y: r1(54 + rand() * 168), r: r1(0.8 + rand() ** 4 * 3.6) }));
  }, [seed]);
  const side = "M10 46Q75 60 140 46V224Q75 239 10 224Z";
  return (
    <g>
      {/* Foot: it tucks in, then catches the light on the ring it stands on */}
      <path d="M10 222Q75 237 140 222C140 236 129 239 126 250Q75 263 24 250C21 239 10 236 10 222Z" fill={`url(#${id}can)`} />
      <path d="M22 243Q75 256 128 243L126 250Q75 263 24 250Z" fill="#0c1626" opacity="0.5" />
      <path d="M24 250Q75 262 126 250" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" fill="none" />
      {/* Side */}
      <path d={side} fill={label.color} />
      <path d="M10 176Q75 191 140 176V224Q75 239 10 224Z" fill={label.dark} opacity="0.3" />
      <path d={side} fill={`url(#${id}round)`} />
      {/* Neck: in from the side to the rim, brightest across its shoulder */}
      <path d="M23 15C23 30 10 31 10 46Q75 60 140 46C140 31 127 30 127 15Q75 27 23 15Z" fill={`url(#${id}can)`} />
      <path d="M17 32Q75 46 133 32" stroke="#fff" strokeOpacity="0.8" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <path d="M12 40Q75 54 138 40" stroke="#22324a" strokeOpacity="0.32" strokeWidth="4" fill="none" />
      <path d="M10 46Q75 60 140 46" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.8" fill="none" />
      <path d="M10 224Q75 239 140 224" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.6" fill="none" />
      {/* Lid: a rolled rim, the sunk panel inside it, and the tab */}
      <ellipse cx="75" cy="13" rx="53" ry="10" fill={`url(#${id}rim)`} stroke="#4f5e74" strokeWidth="1.4" />
      <ellipse cx="75" cy="13.4" rx="46" ry="7.2" fill="#74849a" />
      <ellipse cx="75" cy="15" rx="43" ry="5.6" fill="#c3cedb" />
      <ellipse cx="66" cy="15.6" rx="13" ry="2.6" fill="#8595aa" />
      <path d="M68 13.4Q70 10.6 80 10.8Q91 11 92 13.6Q91 16.4 80 16.4Q70 16.4 68 13.4Z" fill="#eef3f8" stroke="#66768c" strokeWidth="1.1" />
      <ellipse cx="85" cy="13.6" rx="3.6" ry="1.3" fill="#66768c" />
      {named && <Name label={label} middle={138} wide={124} />}
      {beads.filter((b) => !named || Math.abs(b.y - 138) > 32).map((b, i) => (
        <g key={i}>
          <circle cx={b.x} cy={r1(b.y + b.r * 0.4)} r={b.r} fill="#000" opacity="0.28" />
          <circle cx={b.x} cy={b.y} r={b.r} fill="#fff" opacity="0.55" />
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
/** From one drink to the next along the shelf. */
const STEP = 158;

/**
 * One bay of the cooler, faced two or three across and full to the front, with the next row back in the shade
 * behind it. Cans stand two high, so they fill the shelf the way the bottles do.
 */
export function Bay({ kind, label: name, seed, across }: { kind: "bottle" | "can"; label: LabelName; seed: number; across: 2 | 3 }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const label = LABELS[name];
  const wide = across * STEP;
  const front = Array.from({ length: across }, (_, i) => 4 + i * STEP);
  const between = front.slice(1).map((x) => x - STEP / 2);
  const one = (x: number, y: number, size = 1) => <use key={`${x} ${y}`} href={`#${id}one`} transform={`translate(${x} ${y})${size === 1 ? "" : ` scale(${size})`}`} />;
  return (
    <svg className="pg-bay-art" data-kind={kind} viewBox={`0 -40 ${wide} 582`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <Defs id={id} kind={kind} label={label} />
        <g id={`${id}one`}>
          <One id={id} kind={kind} label={label} seed={seed} named />
        </g>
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
      </defs>
      {/* The wire shelf, seen a little from above, running back into the dark */}
      <path d={`M0 470H${wide}V542H0Z`} fill={`url(#${id}deck)`} />
      {WIRES.slice(0, across * 4).map((x) => (
        <path key={x} d={`M${x} 470V542`} stroke="#9fb6d4" strokeOpacity="0.45" strokeWidth="2.5" />
      ))}
      {/* The next row back, out of the light */}
      {kind === "bottle" ? (
        between.map((x) => one(x + 6, 32, 0.92))
      ) : (
        <>
          {between.map((x) => one(x + 6, 262, 0.92))}
          <g className="pg-upper">{between.map((x) => one(x + 6, 34, 0.92))}</g>
        </>
      )}
      <path d={`M0 -10H${wide}V500H0Z`} fill={`url(#${id}shade)`} />
      {front.map((x) => (
        <ellipse key={x} cx={x + 75} cy="526" rx="88" ry="14" fill={`url(#${id}foot)`} />
      ))}
      {front.map((x) => one(x, kind === "bottle" ? 32 : 268))}
      {kind === "can" && <g className="pg-upper">{front.map((x) => one(x, 26))}</g>}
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
