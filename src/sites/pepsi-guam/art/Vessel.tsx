import { useId, useMemo } from "react";
import { r1, seeded } from "./draw";
import { Glass, Ice, type Cube, type GlassShape, type Liquid } from "./Glass";

export type VesselShape = GlassShape | "carafe";

const BODY = "M146 112Q158 122 158 142V238C158 306 78 344 78 468V606Q78 656 130 660H270Q322 656 322 606V468C322 344 242 306 242 238V142Q242 122 254 112Z";
const INSIDE = "M168 112V240C168 314 89 352 89 470V602Q89 640 132 644H268Q311 640 311 602V470C311 352 232 314 232 240V112Z";
const LEVEL = 318;
const HALF = 68;
const ICE: Cube[] = [[166, 342, 58, 0.6, 0.5, 0.2], [226, 348, 60, 0.9, 0.8, -0.3], [190, 404, 62, 1.2, 0.4, 0.7]];

/** Water, in a plain clear carafe. Same shelf and light as the glasses, 400 by 690. */
function Carafe({ liquid, seed = 7, from = 0, lite = false, dark = false }: { liquid: Liquid; seed?: number; from?: number; lite?: boolean; dark?: boolean }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const url = (name: string) => `url(#${id}${name})`;
  const edge = dark ? "#dcebfb" : "#2b3d59";
  const beads = useMemo(() => {
    const rand = seeded(seed);
    return Array.from({ length: lite ? 14 : 64 }, () => {
      const side = rand() < 0.5 ? -1 : 1;
      const r = 1.3 + rand() ** 4 * 6;
      return { x: r1(200 + side * 112 * (1 - rand() ** 1.7 * 0.95)), y: r1(436 + rand() * 196), r: r1(r), long: r1(r * (1.1 + rand() * 0.35)) };
    });
  }, [seed, lite]);
  return (
    <svg viewBox={`0 ${from} 400 ${690 - from}`} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={`${id}in`}>
          <path d={INSIDE} />
        </clipPath>
        <clipPath id={`${id}wet`}>
          <path d={`M0 ${LEVEL}H${200 - HALF}A${HALF} 13 0 0 0 ${200 + HALF} ${LEVEL}H400V690H0Z`} />
        </clipPath>
        <linearGradient id={`${id}water`} x1="0" x2="0.35" y1="0" y2="1">
          <stop offset="0" stopColor="#d6e8fb" stopOpacity="0.5" />
          <stop offset="0.6" stopColor={liquid.deep} stopOpacity="0.36" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.62" />
        </linearGradient>
        <linearGradient id={`${id}round`} x1="0" x2="1">
          <stop offset="0" stopColor={edge} stopOpacity="0.7" />
          <stop offset="0.05" stopColor={edge} stopOpacity="0.14" />
          <stop offset="0.11" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="0.18" stopColor="#fff" stopOpacity="0.03" />
          <stop offset="0.82" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.91" stopColor="#fff" stopOpacity="0.42" />
          <stop offset="1" stopColor={edge} stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id={`${id}bead`} x1="0.2" x2="0.7" y1="0" y2="1">
          <stop offset="0" stopColor="#0c1424" stopOpacity="0.5" />
          <stop offset="0.45" stopColor="#dfeaf6" stopOpacity="0.32" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.85" />
        </linearGradient>
        <radialGradient id={`${id}shadow`}>
          <stop offset="0" stopColor="#0a1222" stopOpacity="0.75" />
          <stop offset="1" stopColor="#0a1222" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="200" cy="664" rx="150" ry="17" fill={url("shadow")} />
      <ellipse cx="200" cy="112" rx="54" ry="10" fill={dark ? "#9fc0ea" : "#c9d8ea"} fillOpacity="0.2" stroke={edge} strokeOpacity="0.6" strokeWidth="2.5" />
      <g clipPath={url("in")}>
        <g clipPath={url("wet")}>
          <rect y={LEVEL - 2} width="400" height="360" fill={url("water")} />
        </g>
        <ellipse cx="200" cy={LEVEL} rx={HALF} ry="13" fill={liquid.top} opacity="0.5" />
        {ICE.map((at, i) => (
          <Ice key={i} at={at} tint={dark ? "#f4faff" : "#9bb1c8"} deep={dark ? "#e2eefb" : "#fff"} line={dark ? "#fff" : "#7d95ae"} wet={0.3 + i * 0.12} />
        ))}
        <path d={`M${200 - HALF} ${LEVEL}A${HALF} 13 0 0 0 ${200 + HALF} ${LEVEL}`} fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="3" />
      </g>
      {/* The thick foot, then the wall and its light */}
      <path d="M84 612Q86 640 130 642H270Q314 640 316 612Q314 654 270 658H130Q86 654 84 612Z" fill="#e4effb" fillOpacity="0.75" />
      <path d={BODY} fill={url("round")} />
      {beads.map((b, i) => (
        <g key={i}>
          <ellipse cx={b.x} cy={b.y} rx={b.r} ry={b.long} fill={url("bead")} />
          {b.r > 2 && <circle cx={r1(b.x - b.r * 0.3)} cy={r1(b.y - b.long * 0.42)} r={r1(b.r * 0.26)} fill="#fff" />}
        </g>
      ))}
      <path d="M112 470C112 420 132 392 152 362" fill="none" stroke="#fff" strokeOpacity="0.72" strokeWidth="13" strokeLinecap="round" />
      <path d="M112 500V588" stroke="#fff" strokeOpacity="0.5" strokeWidth="13" strokeLinecap="round" />
      <path d="M173 138V236" stroke="#fff" strokeOpacity="0.7" strokeWidth="6" strokeLinecap="round" />
      <path d="M296 470V570" stroke="#fff" strokeOpacity="0.4" strokeWidth="6" strokeLinecap="round" />
      <path d={BODY} fill="none" stroke={edge} strokeOpacity={dark ? 0.75 : 0.6} strokeWidth="2.5" />
      <path d="M146 112A54 11 0 0 0 254 112" fill="none" stroke="#fff" strokeOpacity="0.95" strokeWidth="5" />
    </svg>
  );
}

/** Tea, punch and water each stand in the kind of glass you'd serve them in. None of them is a real pack. */
export function Vessel({ shape = "fountain", ...rest }: { shape?: VesselShape; liquid: Liquid; seed?: number; from?: number; lite?: boolean; dark?: boolean }) {
  return shape === "carafe" ? <Carafe {...rest} /> : <Glass shape={shape} {...rest} />;
}
