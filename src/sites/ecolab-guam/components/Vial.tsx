import { TESTS } from "../data";

/** Each band wraps the front of the vial, so its top and bottom edges follow the curve. */
const wrap = (y: number, h: number) => `M30 ${y}a70 13 0 0 0 140 0v${h}a70 13 0 0 1-140 0Z`;

const STRIPS = [
  { x: 58, y: 34, turn: -9, pad: "#A9B25A" },
  { x: 84, y: 14, turn: -3, pad: "#F3B63F" },
  { x: 106, y: 26, turn: 4, pad: "#6FA064" },
  { x: 128, y: 42, turn: 10, pad: "#D6B747" },
];

/** An open vial of quat strips with its color scale around it, and the cap set down beside it. */
export function Vial() {
  return (
    <svg className="eg-vial" viewBox="0 0 300 340" aria-hidden="true">
      <defs>
        <linearGradient id="eg-vial-body">
          <stop stopColor="#b9c6cd" />
          <stop offset=".16" stopColor="#eef3f5" />
          <stop offset=".34" stopColor="#ffffff" />
          <stop offset=".72" stopColor="#dfe7ea" />
          <stop offset="1" stopColor="#9dacb5" />
        </linearGradient>
        <linearGradient id="eg-vial-light">
          <stop stopColor="#0b2545" stopOpacity=".34" />
          <stop offset=".15" stopColor="#0b2545" stopOpacity=".04" />
          <stop offset=".24" stopColor="#ffffff" stopOpacity=".62" />
          <stop offset=".33" stopColor="#ffffff" stopOpacity=".08" />
          <stop offset=".66" stopColor="#0b2545" stopOpacity=".04" />
          <stop offset="1" stopColor="#0b2545" stopOpacity=".42" />
        </linearGradient>
        <radialGradient id="eg-vial-shade">
          <stop stopColor="#0b2545" stopOpacity=".5" />
          <stop offset="1" stopColor="#0b2545" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="122" cy="322" rx="112" ry="15" fill="url(#eg-vial-shade)" />
      <ellipse cx="246" cy="325" rx="62" ry="10" fill="url(#eg-vial-shade)" />

      <ellipse cx="100" cy="110" rx="70" ry="13" fill="#8fa0aa" />
      {STRIPS.map(({ x, y, turn, pad }) => (
        <g key={x} transform={`rotate(${turn} ${x + 8} 200)`}>
          <path d={`M${x} ${y}h17v150h-17z`} fill="#fdfcf9" stroke="#0b2545" strokeOpacity=".22" />
          <path d={`M${x + 2} ${y + 5}h13v22h-13z`} fill={pad} />
          <path d={`M${x + 14} ${y}h3v150h-3z`} fill="#0b2545" fillOpacity=".09" />
        </g>
      ))}

      <path d={wrap(110, 206)} fill="url(#eg-vial-body)" />
      <path d={wrap(138, 156)} fill="#ffffff" />
      {TESTS.quat.readings.map((r, i) => (
        <path key={r.mark} d={wrap(148 + i * 23, 23)} fill={r.color} />
      ))}
      <path d={wrap(110, 206)} fill="url(#eg-vial-light)" />
      <path d="M30 110a70 13 0 0 0 140 0" fill="none" stroke="#ffffff" strokeWidth="4" />
      <path d="M30 114a70 13 0 0 0 140 0" fill="none" stroke="#0b2545" strokeOpacity=".2" />

      <path d="M196 292v28a47 8 0 0 0 94 0v-28Z" fill="url(#eg-vial-body)" />
      <path d="M196 292v28a47 8 0 0 0 94 0v-28Z" fill="url(#eg-vial-light)" opacity=".7" />
      <ellipse cx="243" cy="292" rx="47" ry="8" fill="#f7fafb" stroke="#0b2545" strokeOpacity=".18" />
    </svg>
  );
}
