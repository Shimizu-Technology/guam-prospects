import { useId } from "react";

/** One of our drinks behind the wall: its box on the shelf, the hose up to its pump, and the line out front. 300 by 556. */
export function BoxLine({
  color,
  dark,
  hose,
  bagInBox,
  chosen,
  boxOnly = false,
  name,
  className,
}: {
  color: string;
  dark: string;
  hose: string;
  bagInBox: boolean;
  chosen: boolean;
  /** Just the box, for a list. */
  boxOnly?: boolean;
  /** Printed on its panel. The counter sets the name over the picture instead. */
  name?: string;
  className?: string;
}) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const url = (name: string) => `url(#${id}${name})`;
  // The bases come in a pack nobody has published, so theirs is a plain white carton.
  const board = bagInBox
    ? { hi: "#e6bd85", mid: "#cb985a", lo: "#a4713a", topA: "#f3d7ac", topB: "#d6a86c", sideA: "#8f6030", sideB: "#5f3d1b", line: "#6f4a22" }
    : { hi: "#f1ece3", mid: "#d8d0c3", lo: "#b3a897", topA: "#fbf8f2", topB: "#e2dbce", sideA: "#94897a", sideB: "#655c50", line: "#6d6456" };
  const line = "M212 478C262 478 268 462 268 424V160C268 124 150 140 150 112V0";
  return (
    <svg className={className} viewBox={boxOnly ? "18 176 254 372" : "0 0 300 556"} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}front`} x1="0" x2="0.9" y1="0" y2="1">
          <stop offset="0" stopColor={board.hi} />
          <stop offset="0.5" stopColor={board.mid} />
          <stop offset="1" stopColor={board.lo} />
        </linearGradient>
        <linearGradient id={`${id}top`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={board.topB} />
          <stop offset="1" stopColor={board.topA} />
        </linearGradient>
        <linearGradient id={`${id}side`} x1="0" x2="1">
          <stop offset="0" stopColor={board.sideA} />
          <stop offset="1" stopColor={board.sideB} />
        </linearGradient>
        <linearGradient id={`${id}print`} x1="0" x2="0.7" y1="0" y2="1">
          <stop offset="0" stopColor={color} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id={`${id}pump`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#59616c" />
          <stop offset="0.2" stopColor="#39404a" />
          <stop offset="1" stopColor="#1c2027" />
        </linearGradient>
        <radialGradient id={`${id}floor`}>
          <stop offset="0" stopColor="#0c0704" stopOpacity="0.85" />
          <stop offset="1" stopColor="#0c0704" stopOpacity="0" />
        </radialGradient>
      </defs>

      {!boxOnly && (
        <g>
      <rect x="104" y="26" width="92" height="74" rx="9" fill="#0d0906" opacity="0.5" transform="translate(5 8)" />
      <rect x="104" y="26" width="92" height="74" rx="9" fill={url("pump")} stroke="#0f1217" strokeWidth="2" />
      <path d="M112 32H188" stroke="#9aa5b3" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
      <circle cx="150" cy="65" r="22" fill="#14171c" stroke="#79838f" strokeWidth="2.5" />
      <circle cx="150" cy="65" r="13" fill={hose} />
      <path d="M142 59A10 10 0 0 1 153 55" stroke="#fff" strokeOpacity="0.8" strokeWidth="3" fill="none" strokeLinecap="round" />
      {[113, 187].flatMap((x) => [37, 92].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="3" fill="#a9b2bd" />))}
        </g>
      )}

      {/* Box */}
      <ellipse cx="146" cy="530" rx="136" ry="16" fill={url("floor")} />
      <path d="M28 212L56 186H262L236 212Z" fill={url("top")} />
      <path d="M124 212L150 186H180L156 212Z" fill="#fff8e8" opacity={bagInBox ? 0.5 : 0.75} />
      <path d="M236 212L262 186V504L236 530Z" fill={url("side")} />
      <path d="M28 212H236V530H28Z" fill={url("front")} />
      {Array.from({ length: 20 }, (_, i) => (
        <path key={i} d={`M${38 + i * 10} 214V528`} stroke={board.line} strokeOpacity="0.09" strokeWidth="2" />
      ))}
      <path d="M28 212H236" stroke="#fff" strokeOpacity="0.5" strokeWidth="2.5" />
      <path d="M28 212V530" stroke="#fff" strokeOpacity="0.28" strokeWidth="2.5" />
      <path d="M28 529H236" stroke="#2a1807" strokeOpacity="0.5" strokeWidth="3" />
      {/* Hand hole */}
      <rect x="84" y="396" width="64" height="20" rx="10" fill="#2c1a0a" opacity="0.8" />
      <path d="M90 414H142" stroke="#fff" strokeOpacity="0.3" strokeWidth="2" />
      {/* The printed panel; the name sits on it as live text */}
      <path d="M28 238H236V374H28Z" fill={url("print")} />
      <path d="M28 238H236V245H28Z" fill="#fff" opacity="0.2" />
      {name && (
        <text x="132" y="323" textAnchor="middle" className="pg-band-name" fontSize="48">
          {name}
        </text>
      )}

      {/* Where the hose clips on */}
      <circle cx="206" cy="478" r="27" fill="#2a1807" opacity="0.55" />
      <circle cx="206" cy="478" r="22" fill="#1d2128" stroke="#8b95a2" strokeWidth="2.5" />
      <circle cx="206" cy="478" r="10" fill={hose} />

      {!boxOnly && (
        <g>
      <path d={line} fill="none" stroke="#0a0604" strokeOpacity="0.45" strokeWidth={chosen ? 19 : 15} transform="translate(5 6)" />
      <path d={line} fill="none" stroke="#120d0a" strokeWidth={chosen ? 18 : 13} />
      <path d={line} fill="none" stroke={hose} strokeWidth={chosen ? 13 : 9} />
      <path d={line} fill="none" stroke="#fff" strokeOpacity={chosen ? 0.5 : 0.28} strokeWidth="2.6" transform="translate(-2.4 -1)" />
      {chosen && <path d={line} className="pg-flow" fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="4" strokeDasharray="4 22" strokeLinecap="round" />}
      <rect x="136" y="100" width="28" height="13" rx="3" fill="#b9c2cd" stroke="#2a2f36" />
      <rect x="136" y="13" width="28" height="13" rx="3" fill="#b9c2cd" stroke="#2a2f36" />
        </g>
      )}
      {chosen && <path d="M28 212L56 186H262V504L236 530H28Z" fill="none" stroke="#ffdf9e" strokeWidth="5" strokeLinejoin="round" />}
    </svg>
  );
}

/** The CO2 tank and its regulator. 220 by 640. */
export function Tank({ className }: { className?: string }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const url = (name: string) => `url(#${id}${name})`;
  return (
    <svg className={className} viewBox="0 0 220 640" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}steel`} x1="0" x2="1">
          <stop offset="0" stopColor="#363d47" />
          <stop offset="0.12" stopColor="#8b96a4" />
          <stop offset="0.25" stopColor="#f3f7fb" />
          <stop offset="0.38" stopColor="#c3ccd7" />
          <stop offset="0.64" stopColor="#7d8896" />
          <stop offset="0.86" stopColor="#4a525e" />
          <stop offset="0.95" stopColor="#c08a4a" />
          <stop offset="1" stopColor="#3a2c1c" />
        </linearGradient>
        <linearGradient id={`${id}brass`} x1="0" x2="0.6" y1="0" y2="1">
          <stop offset="0" stopColor="#ffeeb8" />
          <stop offset="0.4" stopColor="#dcab48" />
          <stop offset="1" stopColor="#77530f" />
        </linearGradient>
        <linearGradient id={`${id}fall`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0.5" stopColor="#160e08" stopOpacity="0" />
          <stop offset="1" stopColor="#160e08" stopOpacity="0.55" />
        </linearGradient>
        <radialGradient id={`${id}floor`}>
          <stop offset="0" stopColor="#080503" stopOpacity="0.9" />
          <stop offset="1" stopColor="#080503" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="124" cy="620" rx="96" ry="18" fill={url("floor")} />
      <path d="M44 246C44 196 74 176 100 166V148H148V166C174 176 204 196 204 246V600Q204 622 180 622H68Q44 622 44 600Z" fill={url("steel")} />
      <path d="M44 246C44 196 74 176 100 166V148H148V166C174 176 204 196 204 246V600Q204 622 180 622H68Q44 622 44 600Z" fill={url("fall")} />
      <path d="M78 230V590" stroke="#fff" strokeOpacity="0.4" strokeWidth="9" strokeLinecap="round" />
      {/* Strap that holds it to the wall */}
      <path d="M40 330Q124 356 208 330" fill="none" stroke="#14100c" strokeWidth="13" />
      <path d="M40 328Q124 354 208 328" fill="none" stroke="#c0202a" strokeWidth="8" />
      <rect x="146" y="332" width="26" height="22" rx="3" fill="#cdd5de" stroke="#3b424c" strokeWidth="2" transform="rotate(-6 159 343)" />
      {/* Valve, hand wheel, regulator, two gauges */}
      <rect x="102" y="128" width="44" height="24" rx="4" fill={url("brass")} stroke="#523a0b" strokeWidth="1.5" />
      <rect x="114" y="86" width="20" height="46" rx="3" fill={url("brass")} stroke="#523a0b" strokeWidth="1.5" />
      <rect x="92" y="70" width="64" height="18" rx="8" fill="#c51e27" stroke="#5f0b10" strokeWidth="1.5" />
      {[102, 113, 124, 135, 146].map((x) => <path key={x} d={`M${x} 73V85`} stroke="#5f0b10" strokeOpacity="0.55" strokeWidth="2" />)}
      <rect x="58" y="96" width="62" height="24" rx="5" fill={url("brass")} stroke="#523a0b" strokeWidth="1.5" />
      <path d="M58 108H34Q14 108 14 88V0" fill="none" stroke="#130d09" strokeWidth="14" />
      <path d="M58 108H34Q14 108 14 88V0" fill="none" stroke="#c3ccd6" strokeWidth="9" />
      <path d="M56 106H34Q12 106 12 88V0" fill="none" stroke="#fff" strokeOpacity="0.9" strokeWidth="2.5" />
      {([[74, 66, 25, -50], [72, 144, 22, 35]] as const).map(([x, y, r, a]) => (
        <g key={y}>
          <circle cx={x} cy={y} r={r} fill={url("brass")} stroke="#523a0b" strokeWidth="1.5" />
          <circle cx={x} cy={y} r={r - 6} fill="#fbfaf4" stroke="#2c323a" strokeWidth="1.2" />
          {[-120, -75, -30, 15, 60, 105].map((t) => (
            <path key={t} d={`M${x} ${y - r + 9}V${y - r + 13}`} stroke="#2c323a" strokeWidth="1.6" transform={`rotate(${t} ${x} ${y})`} />
          ))}
          <path d={`M${x} ${y + 3}V${y - r + 11}`} stroke="#c51e27" strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${a} ${x} ${y})`} />
          <circle cx={x} cy={y} r="2.6" fill="#1c2129" />
        </g>
      ))}
    </svg>
  );
}
