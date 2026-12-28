import { CREAM, ESPRESSO, type BottleShape } from "../data";

/**
 * Each kind of bottle: the glass, the syrup inside it, where the syrup stops (`line`), and the light.
 * The glass is clear, so whatever is above the line shows the shelf behind it.
 */
interface Shape {
  glass: string;
  liquid: string;
  shade: string;
  /** Long highlight that follows the shoulder, and a thin one on the far side. */
  shine: string;
  rim: string;
  line: [y: number, half: number];
  label: [top: number, bottom: number];
}
const SHAPES: Record<BottleShape, Shape> = {
  // Long neck, sloping shoulders.
  original: {
    glass: "M28 44V62C28 83 8 88 8 117V287Q8 296 17 296H63Q72 296 72 287V117C72 88 52 83 52 62V44Z",
    liquid: "M31 68C30 87 11 92 11 118V286Q11 292.5 17.5 292.5H62.5Q69 292.5 69 286V118C69 92 50 87 49 68Z",
    shade: "M44 68C45 90 61 96 61 120V292.5H62.5Q69 292.5 69 286V118C69 92 50 87 49 68Z",
    shine: "M34.5 73C34 92 18 98 17 119V158",
    rim: "M65 118V156",
    line: [68, 9],
    label: [166, 280],
  },
  // Foil-wrapped neck on a tall round shoulder.
  puremade: {
    glass: "M29 70V78C29 90 8 90 8 112V287Q8 296 17 296H63Q72 296 72 287V112C72 90 51 90 51 78V70Z",
    liquid: "M22 95C14 98 11 104 11 113V286Q11 292.5 17.5 292.5H62.5Q69 292.5 69 286V113C69 104 66 98 58 95Z",
    shade: "M52 95C59 99 61 105 61 113V292.5H62.5Q69 292.5 69 286V113C69 104 66 98 58 95Z",
    shine: "M21 101C18 104 17 108 17 114V146",
    rim: "M65 112V146",
    line: [95, 18],
    label: [156, 268],
  },
  // A squat jug with a finger loop.
  sauce: {
    glass: "M28 116V128C28 141 5 141 5 163V287Q5 296 14 296H66Q75 296 75 287V163C75 141 52 141 52 128V116Z",
    liquid: "M21 145C12 149 8 155 8 164V286Q8 292.5 14.5 292.5H65.5Q72 292.5 72 286V164C72 155 68 149 59 145Z",
    shade: "M53 145C61 149 64 155 64 164V292.5H65.5Q72 292.5 72 286V164C72 155 68 149 59 145Z",
    shine: "M19 151C15 154 14 158 14 164V176",
    rim: "M68 162V176",
    line: [145, 19],
    label: [184, 281],
  },
};

function Top({ shape, cap }: { shape: BottleShape; cap: string }) {
  if (shape === "sauce")
    return (
      <>
        <path d="M52 122C68 118 74 132 62 142" fill="none" stroke="#fff" strokeWidth={5} opacity={0.75} strokeLinecap="round" />
        <path d="M22 96Q22 91 27 91H53Q58 91 58 96V120H22Z" fill={cap} />
        <path d="M22 96Q22 91 27 91H31V120H22Z" fill="#fff" opacity={0.25} />
        <path d="M51 91H53Q58 91 58 96V120H51Z" fill={ESPRESSO} opacity={0.18} />
        <path d="M22 120H58V123H22Z" fill={ESPRESSO} opacity={0.35} />
        <path d="M37 91V120M43 91V120M49 91V120" stroke={ESPRESSO} strokeWidth={1.5} opacity={0.25} />
      </>
    );
  if (shape === "puremade")
    return (
      <>
        <path d="M30 10Q30 7 33 7H47Q50 7 50 10V22H30Z" fill={cap} />
        <path d="M27 22H53L55 80C48 84 32 84 25 80Z" fill={cap} />
        <path d="M27 22H34L33 82C30 82 27 81 25 80ZM30 10H35V22H30Z" fill="#fff" opacity={0.25} />
        <path d="M48 22H53L55 80C53 81 51 82 49 82Z" fill={ESPRESSO} opacity={0.2} />
        <path d="M27 30H53M26 72C33 75 47 75 54 72" stroke={ESPRESSO} strokeWidth={1.5} opacity={0.35} fill="none" />
      </>
    );
  return (
    <>
      <path d="M29 4Q29 1 32 1H48Q51 1 51 4V14H29Z" fill={cap} />
      <path d="M26 14H54V44H26Z" fill={cap} />
      <path d="M26 14H33V44H26ZM29 4H34V14H29Z" fill="#fff" opacity={0.25} />
      <path d="M36 16V43M41 16V43M46 16V43M50 16V43" stroke={ESPRESSO} strokeWidth={1.3} opacity={0.22} />
      <path d="M48 14H54V44H48Z" fill={ESPRESSO} opacity={0.18} />
      <path d="M26 15H54" stroke="#fff" strokeWidth={2} opacity={0.5} />
      <path d="M26 42H54V47H26Z" fill={ESPRESSO} opacity={0.35} />
    </>
  );
}

/** Long names take two lines up the label. */
function split(name: string): string[] {
  const words = name.split(" ");
  if (name.length <= 11 || words.length < 2) return [name];
  const cut = words.length === 2 ? 1 : 2;
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
}

/** A plain bottle in the color of its flavor, lettered up the label. */
export function Bottle({ name, liquid, cap, shape }: { name: string; liquid: string; cap: string; shape: BottleShape }) {
  const art = SHAPES[shape];
  const [top, bottom] = art.label;
  const [line, half] = art.line;
  const [left, right] = shape === "sauce" ? [5, 75] : [8, 72];
  const rows = split(name);
  const size = Math.min(rows.length > 1 ? 15.5 : 17.5, (bottom - top - 20) / (Math.max(...rows.map((row) => row.length)) * 0.6));
  return (
    <svg viewBox="3 0 74 298" aria-hidden="true" focusable="false">
      <path d={art.glass} fill="#fff" opacity={0.2} />
      <path d={art.liquid} fill={liquid} />
      <path d={art.shade} fill={ESPRESSO} opacity={0.24} />
      {/* The top of the syrup, seen from slightly above */}
      <ellipse cx={40} cy={line} rx={half} ry={half * 0.2 + 1} fill={liquid} />
      <ellipse cx={40} cy={line} rx={half} ry={half * 0.2 + 1} fill="#fff" opacity={0.45} />
      <path d={`M${40 - half} ${line}A${half} ${half * 0.2 + 1} 0 0 0 ${40 + half} ${line}`} fill="none" stroke="#fff" strokeWidth={1.4} opacity={0.9} />
      <path d={art.glass} fill="none" stroke="#fff" strokeWidth={2} opacity={0.62} />
      <path d={art.shine} fill="none" stroke="#fff" strokeWidth={5} opacity={0.6} strokeLinecap="round" strokeLinejoin="round" />
      <path d={art.rim} fill="none" stroke="#fff" strokeWidth={2} opacity={0.5} strokeLinecap="round" />
      {/* Thick glass foot */}
      <path d={`M${left + 6} 293.5H${right - 6}`} stroke="#fff" strokeWidth={3.6} opacity={0.55} strokeLinecap="round" />
      <Top shape={shape} cap={cap} />
      <path d={`M${left} ${top}H${right}V${bottom}H${left}Z`} fill={CREAM} />
      <path d={`M${left + 5} ${top}H${left + 12}V${bottom}H${left + 5}Z`} fill="#fff" opacity={0.75} />
      <path d={`M60 ${top}H${right}V${bottom}H60Z`} fill={ESPRESSO} opacity={0.07} />
      <path
        d={`M${left} ${top}H${right}V${top + 6}H${left}ZM${left} ${bottom - 6}H${right}V${bottom}H${left}Z`}
        fill={shape === "puremade" ? "#A3173A" : ESPRESSO}
        opacity={0.9}
      />
      <g className="tbs-letter" fontSize={size} fill={ESPRESSO} textAnchor="middle">
        {rows.map((row, i) => (
          <text key={row} transform={`translate(${rows.length > 1 ? 37 + i * 17 : 46} ${(top + bottom) / 2}) rotate(-90)`}>
            {row}
          </text>
        ))}
      </g>
    </svg>
  );
}
