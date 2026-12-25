import { useId } from "react";

/** The phone on the back room wall. 420 by 640, with the cord running off the bottom. */
export function WallPhone({ className }: { className?: string }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const url = (name: string) => `url(#${id}${name})`;
  // The cord hangs from the bottom of the handset and comes back up into the base.
  const coil = Array.from({ length: 40 }, (_, i) => {
    const t = i / 39;
    const u = 1 - t;
    const x = u * u * 96 + 2 * u * t * 176 + t * t * 296;
    const y = u * u * 482 + 2 * u * t * 742 + t * t * 488;
    const dx = 2 * u * 80 + 2 * t * 120;
    const dy = 2 * u * 260 - 2 * t * 254;
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, a: Math.round((Math.atan2(dy, dx) * 180) / Math.PI) };
  });
  return (
    <svg className={className} viewBox="0 0 420 640" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}red`} x1="0" x2="0.8" y1="0" y2="1">
          <stop offset="0" stopColor="#f0504c" />
          <stop offset="0.35" stopColor="#d11f26" />
          <stop offset="1" stopColor="#8a0f15" />
        </linearGradient>
        <linearGradient id={`${id}hand`} x1="0" x2="1">
          <stop offset="0" stopColor="#7d0c12" />
          <stop offset="0.22" stopColor="#e93b3a" />
          <stop offset="0.38" stopColor="#ff8f84" />
          <stop offset="0.55" stopColor="#d11f26" />
          <stop offset="1" stopColor="#74090f" />
        </linearGradient>
        <linearGradient id={`${id}key`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="1" stopColor="#d9cbb0" />
        </linearGradient>
        <linearGradient id={`${id}chrome`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#f7fafc" />
          <stop offset="0.5" stopColor="#8f9cab" />
          <stop offset="1" stopColor="#e2e8ef" />
        </linearGradient>
      </defs>
      {/* Coiled cord */}
      <g fill="none" strokeLinecap="round">
        {coil.map((c, i) => (
          <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.a + 14})`}>
            <ellipse rx="5" ry="15" stroke="#4d060a" strokeWidth="8" />
            <ellipse rx="5" ry="15" stroke="#dd2f33" strokeWidth="5" />
            <path d="M-4 -8A5 15 0 0 1 1 -15" stroke="#ffb0a8" strokeWidth="2" />
          </g>
        ))}
      </g>
      <rect x="86" y="40" width="296" height="440" rx="30" fill="#0c0603" opacity="0.5" transform="translate(16 20)" />
      <rect x="86" y="40" width="296" height="440" rx="30" fill={url("red")} />
      <rect x="93" y="47" width="282" height="426" rx="25" fill="none" stroke="#ff9a90" strokeOpacity="0.6" strokeWidth="3" />
      {/* Cradle and dial side */}
      <rect x="104" y="66" width="86" height="386" rx="22" fill="#5d080d" opacity="0.7" />
      <rect x="206" y="76" width="152" height="54" rx="7" fill="#fff4e0" stroke="#6d0a10" strokeWidth="2" />
      <text x="282" y="112" textAnchor="middle" fill="#12307c" fontFamily="Barlow Condensed, sans-serif" fontWeight="800" fontSize="29">
        646-6941
      </text>
      <rect x="206" y="150" width="152" height="246" rx="12" fill="#5d080d" opacity="0.55" />
      {["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((n, i) => {
        const x = 217 + (i % 3) * 45;
        const y = 162 + Math.floor(i / 3) * 57;
        return (
          <g key={n}>
            <rect x={x} y={y + 5} width="39" height="46" rx="7" fill="#2a0306" />
            <rect x={x} y={y} width="39" height="46" rx="7" fill={url("key")} />
            <text x={x + 19.5} y={y + 33} textAnchor="middle" fill="#1d140d" fontFamily="Barlow Condensed, sans-serif" fontWeight="700" fontSize="29">
              {n}
            </text>
          </g>
        );
      })}
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M${232 + i * 20} 418V444`} stroke="#5d080d" strokeWidth="7" strokeLinecap="round" />
      ))}
      {/* Handset on its hooks */}
      <g>
        <path d="M60 78Q60 46 92 46H152Q174 46 174 70V118Q174 138 154 142L142 146V376L154 380Q174 384 174 404V450Q174 474 152 474H92Q60 474 60 442Z" fill="#0c0603" opacity="0.45" transform="translate(10 12)" />
        <path d="M50 74Q50 40 84 40H148Q172 40 172 66V114Q172 134 152 138Q136 142 136 162V354Q136 374 152 378Q172 382 172 402V450Q172 476 148 476H84Q50 476 50 442Z" fill={url("hand")} />
        <path d="M68 84Q66 58 88 56" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="7" strokeLinecap="round" />
        <path d="M70 130V390" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="6" strokeLinecap="round" />
        <rect x="150" y="128" width="34" height="15" rx="4" fill={url("chrome")} />
        <rect x="150" y="372" width="34" height="15" rx="4" fill={url("chrome")} />
      </g>
    </svg>
  );
}
