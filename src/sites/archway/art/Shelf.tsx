import { CREAM, ESPRESSO, type BottleShape } from "../data";

/** Glass outline, liquid, shade and highlight for each kind of bottle, plus where its label sits. */
const SHAPES: Record<BottleShape, { glass: string; liquid: string; shade: string; shine: string; label: [top: number, bottom: number] }> = {
  // Long neck, sloping shoulders.
  original: {
    glass: "M27 62C27 82 8 86 8 116V288Q8 296 16 296H64Q72 296 72 288V116C72 86 53 82 53 62V30H27Z",
    liquid: "M31 70C30 88 12 92 12 118V287Q12 292 17 292H63Q68 292 68 287V118C68 92 50 88 49 70Z",
    shade: "M57 98C66 104 68 110 68 118V287Q68 292 63 292H57Z",
    shine: "M17 122V158",
    label: [166, 284],
  },
  // Foil-wrapped neck on a tall round shoulder, with a ring pressed into the glass.
  puremade: {
    glass: "M29 78C29 88 8 88 8 110V288Q8 296 16 296H64Q72 296 72 288V110C72 88 51 88 51 78V60H29Z",
    liquid: "M33 86C32 94 12 94 12 112V287Q12 292 17 292H63Q68 292 68 287V112C68 94 48 94 47 86Z",
    shade: "M57 96C66 100 68 104 68 112V287Q68 292 63 292H57Z",
    shine: "M17 114V140",
    label: [156, 270],
  },
  // A squat jug with a finger loop.
  sauce: {
    glass: "M28 128C28 140 5 140 5 162V288Q5 296 13 296H67Q75 296 75 288V162C75 140 52 140 52 128V116H28Z",
    liquid: "M32 136C30 146 9 146 9 164V287Q9 292 14 292H66Q71 292 71 287V164C71 146 50 146 48 136Z",
    shade: "M60 148C69 152 71 156 71 164V287Q71 292 66 292H60Z",
    shine: "M14 166V178",
    label: [184, 284],
  },
};

function Top({ shape, cap }: { shape: BottleShape; cap: string }) {
  if (shape === "sauce")
    return (
      <>
        <path d="M52 122C68 118 74 132 62 142" fill="none" stroke="#fff" strokeWidth={5} opacity={0.75} strokeLinecap="round" />
        <path d="M22 96Q22 91 27 91H53Q58 91 58 96V120H22Z" fill={cap} />
        <path d="M22 96Q22 91 27 91H31V120H22Z" fill="#fff" opacity={0.25} />
        <path d="M37 91V120M43 91V120M49 91V120" stroke={ESPRESSO} strokeWidth={1.5} opacity={0.25} />
      </>
    );
  if (shape === "puremade")
    return (
      <>
        <path d="M30 10Q30 7 33 7H47Q50 7 50 10V22H30Z" fill={cap} />
        <path d="M27 22H53L55 80C48 84 32 84 25 80Z" fill={cap} />
        <path d="M27 22H34L33 82C30 82 27 81 25 80ZM30 10H35V22H30Z" fill="#fff" opacity={0.25} />
        <path d="M27 30H53M26 72C33 75 47 75 54 72" stroke={ESPRESSO} strokeWidth={1.5} opacity={0.35} fill="none" />
      </>
    );
  return (
    <>
      <path d="M29 4Q29 1 32 1H48Q51 1 51 4V14H29Z" fill={cap} />
      <path d="M26 14H54V44H26Z" fill={cap} />
      <path d="M26 14H33V44H26ZM29 4H34V14H29Z" fill="#fff" opacity={0.25} />
      <path d="M26 20H54" stroke="#fff" strokeWidth={1.5} opacity={0.35} />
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
  const [left, right] = shape === "sauce" ? [5, 75] : [8, 72];
  const rows = split(name);
  const size = Math.min(rows.length > 1 ? 15.5 : 17.5, (bottom - top - 20) / (Math.max(...rows.map((row) => row.length)) * 0.6));
  return (
    <svg viewBox="5 0 70 298" aria-hidden="true" focusable="false">
      <path d={art.glass} fill="#fff" opacity={0.75} />
      <path d={art.liquid} fill={liquid} />
      <path d={art.shade} fill={ESPRESSO} opacity={0.16} />
      <path d={art.shine} stroke="#fff" strokeWidth={5} opacity={0.55} strokeLinecap="round" />
      <Top shape={shape} cap={cap} />
      <path d={`M${left} ${top}H${right}V${bottom}H${left}Z`} fill={CREAM} />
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
