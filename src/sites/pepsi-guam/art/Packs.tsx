import { useId, useMemo } from "react";
import { r1, seeded } from "./draw";
import type { Liquid } from "./Glass";

/** Outline of a 20 oz bottle, 150 wide by 500 tall, centred on x = 75. */
const BOTTLE =
  "M56 46H94V70C94 92 104 104 118 124C134 146 140 166 140 194V236C140 248 133 254 133 264V352C133 362 140 368 140 380V462Q140 482 130 490Q120 497 106 490Q96 484 86 492Q75 499 64 492Q54 484 44 490Q30 497 20 490Q10 482 10 462V380C10 368 17 362 17 352V264C17 254 10 248 10 236V194C10 166 16 146 32 124C46 104 56 92 56 70Z";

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

function BottleArt({ id, liquid, seed }: { id: string; liquid: Liquid; seed: number }) {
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
      {/* Grip rings and feet */}
      {[258, 280, 302, 324, 346].map((y) => (
        <path key={y} d={`M17 ${y}Q75 ${y + 9} 133 ${y}`} stroke="#fff" strokeOpacity="0.2" strokeWidth="3" fill="none" />
      ))}
      <path d="M14 194Q75 206 136 194M14 384Q75 396 136 384" stroke="#000" strokeOpacity="0.35" strokeWidth="4" fill="none" />
      <path d="M44 488Q40 452 54 430M106 488Q110 452 96 430M75 495V446" stroke={liquid.glow} strokeOpacity="0.6" strokeWidth="4" fill="none" strokeLinecap="round" />
      {beads.map((b, i) => (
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

/** A 12 oz can with nothing printed on it, 150 by 262. */
function CanArt({ id, seed }: { id: string; seed: number }) {
  const beads = useMemo(() => {
    const rand = seeded(seed);
    return Array.from({ length: 46 }, () => ({ x: r1(10 + rand() * 130), y: r1(40 + rand() * 190), r: r1(0.9 + rand() ** 4 * 4.2) }));
  }, [seed]);
  return (
    <g>
      <path d="M24 12L10 34V232L22 252Q75 266 128 252L140 232V34L126 12Z" fill={`url(#${id}can)`} />
      <path d="M22 252Q75 266 128 252L140 232Q75 248 10 232Z" fill={`url(#${id}rim)`} />
      <path d="M10 34Q75 48 140 34L126 12Q75 22 24 12Z" fill={`url(#${id}rim)`} />
      <ellipse cx="75" cy="12" rx="52" ry="8" fill="#dfe6ee" stroke="#76869b" strokeWidth="2.5" />
      <ellipse cx="75" cy="13" rx="42" ry="5" fill="#a9b6c6" />
      <path d="M10 34Q75 48 140 34M10 232Q75 248 140 232" stroke="#000" strokeOpacity="0.3" strokeWidth="1.6" fill="none" />
      {beads.map((b, i) => (
        <g key={i}>
          <circle cx={b.x} cy={r1(b.y + b.r * 0.35)} r={b.r} fill="#000" opacity="0.22" />
          <circle cx={b.x} cy={b.y} r={b.r} fill="#fff" opacity="0.6" />
        </g>
      ))}
    </g>
  );
}

const CAPS = { pepsi: ["#2b62d8", "#0f2f80"], rootBeer: ["#7a4a22", "#3a200b"] } as const;
const METALS = { diet: ["#e4e9ee", "#b9a3a4", "#7a3d42"], punch: ["#ff6a58", "#d8202a", "#8d0d16"] } as const;

/** One bay of the cooler: bottles three across, or cans three across and two high, with more cold ones behind. */
export function Bay(props: { kind: "bottle"; liquid: Liquid; cap: keyof typeof CAPS; seed: number } | { kind: "can"; metal: keyof typeof METALS; seed: number }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const across = [-1, 0, 1, 2, 3];
  return (
    <svg className="pg-bay-art" viewBox="0 -26 474 566" aria-hidden="true" focusable="false">
      <defs>
        {props.kind === "bottle" ? (
          <>
            <BottleDefs id={id} liquid={props.liquid} cap={[...CAPS[props.cap]]} />
            <g id={`${id}one`}>
              <BottleArt id={id} liquid={props.liquid} seed={props.seed} />
            </g>
          </>
        ) : (
          <>
            <CanDefs id={id} metal={[...METALS[props.metal]]} />
            <g id={`${id}one`}>
              <CanArt id={id} seed={props.seed} />
            </g>
          </>
        )}
        <linearGradient id={`${id}far`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#e6f2ff" stopOpacity="0.62" />
          <stop offset="0.6" stopColor="#8db6e6" stopOpacity="0.7" />
          <stop offset="1" stopColor="#5487c4" stopOpacity="0.8" />
        </linearGradient>
        <radialGradient id={`${id}foot`}>
          <stop offset="0" stopColor="#0a1c3c" stopOpacity="0.55" />
          <stop offset="1" stopColor="#0a1c3c" stopOpacity="0" />
        </radialGradient>
      </defs>
      {props.kind === "bottle" ? (
        <>
          <g>
            {across.map((i) => (
              <use key={i} href={`#${id}one`} transform={`translate(${i * 158 - 68} 12) scale(0.96)`} />
            ))}
          </g>
          <rect y="-26" width="474" height="566" fill={`url(#${id}far)`} />
          {across.map((i) => (
            <g key={i}>
              <ellipse cx={i * 158 + 81} cy="528" rx="80" ry="11" fill={`url(#${id}foot)`} />
              <use href={`#${id}one`} transform={`translate(${i * 158 + 6} 32)`} />
            </g>
          ))}
        </>
      ) : (
        <>
          {across.map((i) => (
            <g key={i}>
              <ellipse cx={i * 158 + 81} cy="528" rx="80" ry="11" fill={`url(#${id}foot)`} />
              <use href={`#${id}one`} transform={`translate(${i * 158 + 6} 269)`} />
              <use href={`#${id}one`} transform={`translate(${i * 158 + 6} 16)`} />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

/** One container on its own, for the list. */
export function OnePack(props: { kind: "bottle"; liquid: Liquid; cap: keyof typeof CAPS } | { kind: "can"; metal: keyof typeof METALS }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  return props.kind === "bottle" ? (
    <svg viewBox="0 4 150 500" aria-hidden="true" focusable="false">
      <defs>
        <BottleDefs id={id} liquid={props.liquid} cap={[...CAPS[props.cap]]} />
      </defs>
      <BottleArt id={id} liquid={props.liquid} seed={3} />
    </svg>
  ) : (
    <svg viewBox="0 0 150 264" aria-hidden="true" focusable="false">
      <defs>
        <CanDefs id={id} metal={[...METALS[props.metal]]} />
      </defs>
      <CanArt id={id} seed={3} />
    </svg>
  );
}
