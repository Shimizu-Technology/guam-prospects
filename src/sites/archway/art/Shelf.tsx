import { CREAM, ESPRESSO } from "../data";

const BODY = "M27 62C27 82 8 86 8 116V288Q8 296 16 296H64Q72 296 72 288V116C72 86 53 82 53 62V30H27Z";
const JUG = "M29 92C29 104 8 104 8 128V288Q8 296 16 296H64Q72 296 72 288V128C72 104 51 104 51 92V74H29Z";

/** Long names take two lines up the label. */
function split(name: string): string[] {
  const words = name.split(" ");
  if (name.length <= 11 || words.length < 2) return [name];
  const cut = words.length === 2 ? 1 : 2;
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
}

/** A plain bottle in the color of its flavor, lettered up the label. */
export function Bottle({ name, liquid, cap, sauce = false }: { name: string; liquid: string; cap: string; sauce?: boolean }) {
  const shape = sauce ? JUG : BODY;
  const rows = split(name);
  const size = Math.min(rows.length > 1 ? 15.5 : 17.5, 96 / (Math.max(...rows.map((row) => row.length)) * 0.6));
  return (
    <svg viewBox="5 0 70 298" aria-hidden="true" focusable="false">
      <path d={shape} fill="#fff" opacity={0.75} />
      <path
        d={
          sauce
            ? "M31 108C28 114 12 114 12 132V287Q12 292 17 292H63Q68 292 68 287V132C68 114 52 114 49 108Z"
            : "M31 70C30 88 12 92 12 118V287Q12 292 17 292H63Q68 292 68 287V118C68 92 50 88 49 70Z"
        }
        fill={liquid}
      />
      <path d={sauce ? "M58 118C66 122 68 126 68 132V287Q68 292 63 292H58Z" : "M57 98C66 104 68 110 68 118V287Q68 292 63 292H57Z"} fill={ESPRESSO} opacity={0.16} />
      <path d={sauce ? "M17 134V280" : "M17 122V280"} stroke="#fff" strokeWidth={5} opacity={0.55} strokeLinecap="round" />
      {sauce ? (
        <>
          <path d="M22 54Q22 50 26 50H54Q58 50 58 54V84H22Z" fill={cap} />
          <path d="M22 54Q22 50 26 50H32V84H22Z" fill="#fff" opacity={0.25} />
          <path d="M22 78H58V84H22Z" fill={ESPRESSO} opacity={0.2} />
        </>
      ) : (
        <>
          <path d="M29 4Q29 1 32 1H48Q51 1 51 4V14H29Z" fill={cap} />
          <path d="M26 14H54V56H26Z" fill={cap} />
          <path d="M26 14H33V56H26ZM29 4H34V14H29Z" fill="#fff" opacity={0.25} />
          <path d="M26 20H54" stroke="#fff" strokeWidth={1.5} opacity={0.35} />
        </>
      )}
      <path d="M8 166H72V284H8Z" fill={CREAM} />
      <path d="M60 166H72V284H60Z" fill={ESPRESSO} opacity={0.07} />
      <path d="M8 166H72V172H8ZM8 278H72V284H8Z" fill={ESPRESSO} opacity={0.9} />
      <g className="tbs-letter" fontSize={size} fill={ESPRESSO} textAnchor="middle">
        {rows.map((row, i) => (
          <text key={row} transform={`translate(${rows.length > 1 ? 37 + i * 17 : 46} 225) rotate(-90)`}>
            {row}
          </text>
        ))}
      </g>
    </svg>
  );
}
