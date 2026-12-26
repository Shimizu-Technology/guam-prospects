import { useId } from "react";
import { r1 } from "./draw";

/** The coil of the cord, drawn as short loops along a curve from the handset down and back up into the base. */
const COILS = Array.from({ length: 40 }, (_, i) => {
  const t = i / 39;
  const at = (a: number, b: number, c: number, d: number) => a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t ** 2 * (1 - t) + d * t ** 3;
  const slope = (a: number, b: number, c: number, d: number) => 3 * (b - a) * (1 - t) ** 2 + 6 * (c - b) * t * (1 - t) + 3 * (d - c) * t ** 2;
  return {
    x: r1(at(98, 84, 306, 292)),
    y: r1(at(488, 660, 664, 488)),
    turn: r1((Math.atan2(slope(488, 660, 664, 488), slope(98, 84, 306, 292)) * 180) / Math.PI),
  };
});

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
const HANDSET = "M48 80Q48 36 88 36H140Q174 36 174 72V112Q174 138 152 144Q134 149 134 168V346Q134 365 152 370Q174 376 174 402V446Q174 482 140 482H88Q48 482 48 438Z";

/** The phone on the back room wall. 420 by 640, with the cord running off the bottom. */
export function WallPhone({ className }: { className?: string }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const url = (name: string) => `url(#${id}${name})`;
  return (
    <svg className={className} viewBox="0 0 420 640" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}red`} x1="0.1" x2="0.6" y1="0" y2="1">
          <stop offset="0" stopColor="#d2323a" />
          <stop offset="0.45" stopColor="#b91f27" />
          <stop offset="1" stopColor="#8d1218" />
        </linearGradient>
        <linearGradient id={`${id}side`} x1="0" x2="1">
          <stop offset="0" stopColor="#7c0e14" />
          <stop offset="1" stopColor="#4d070b" />
        </linearGradient>
        <linearGradient id={`${id}hand`} x1="0" x2="1">
          <stop offset="0" stopColor="#7d0f15" />
          <stop offset="0.14" stopColor="#b51f27" />
          <stop offset="0.3" stopColor="#dc4a4e" />
          <stop offset="0.46" stopColor="#c0252c" />
          <stop offset="0.82" stopColor="#8c1218" />
          <stop offset="1" stopColor="#5f090e" />
        </linearGradient>
        <linearGradient id={`${id}steel`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fbfdff" />
          <stop offset="0.35" stopColor="#b7c2cf" />
          <stop offset="0.6" stopColor="#e6ecf3" />
          <stop offset="1" stopColor="#6c7887" />
        </linearGradient>
        <linearGradient id={`${id}key`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.7" stopColor="#eadfc8" />
          <stop offset="1" stopColor="#cfc1a4" />
        </linearGradient>
        <linearGradient id={`${id}coil`} x1="0" x2="1">
          <stop offset="0" stopColor="#5f090e" />
          <stop offset="0.4" stopColor="#d8424a" />
          <stop offset="1" stopColor="#6d0c12" />
        </linearGradient>
        <radialGradient id={`${id}lamp`} cx="0.3" cy="0.12" r="0.9">
          <stop offset="0" stopColor="#ffd9a0" stopOpacity="0.36" />
          <stop offset="0.6" stopColor="#ffd9a0" stopOpacity="0.05" />
          <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}soft`} x="-20%" y="-20%" width="140%" height="150%">
          <feGaussianBlur stdDeviation="11" />
        </filter>
      </defs>

      {/* Its shadow on the block wall, thrown down and right by the lamp */}
      <rect x="104" y="66" width="296" height="438" rx="30" fill="#0c0603" opacity="0.62" filter={url("soft")} />

      {/* The housing, with its right side and its underside turned away from the lamp */}
      <rect x="92" y="46" width="298" height="442" rx="30" fill={url("side")} />
      <rect x="84" y="40" width="292" height="438" rx="28" fill={url("red")} />
      <rect x="84" y="40" width="292" height="438" rx="28" fill={url("lamp")} />
      <path d="M96 72Q96 52 116 51H346Q364 52 366 70" fill="none" stroke="#ffd3cf" strokeOpacity="0.6" strokeWidth="3" strokeLinecap="round" />
      <path d="M374 78V446Q373 472 350 475" fill="none" stroke="#43060a" strokeOpacity="0.65" strokeWidth="4" strokeLinecap="round" />

      {/* The well the handset hangs in */}
      <rect x="98" y="58" width="94" height="402" rx="26" fill="#3f0508" />
      <path d="M104 84Q104 66 124 64H168Q186 66 187 84" fill="none" stroke="#1d0204" strokeWidth="6" />
      <path d="M190 92V430" stroke="#e2565a" strokeOpacity="0.55" strokeWidth="2.5" />

      {/* Number card in its steel frame */}
      <rect x="208" y="68" width="150" height="62" rx="7" fill={url("steel")} stroke="#4b0a0e" strokeWidth="1.5" />
      <rect x="215" y="75" width="136" height="48" rx="3" fill="#fff4e0" />
      <path d="M215 78Q215 75 218 75H348Q351 75 351 78V81H215Z" fill="#7a5a32" opacity="0.32" />
      <text x="283" y="109" textAnchor="middle" fill="#12307c" fontFamily="Barlow Condensed, sans-serif" fontWeight="800" fontSize="29">
        646-6941
      </text>

      {/* Keys: each one stands proud of the plate and catches the lamp along its top */}
      <rect x="205" y="148" width="156" height="252" rx="12" fill="#2b0305" />
      <rect x="208" y="152" width="150" height="246" rx="10" fill="#7a1016" />
      {KEYS.map((n, i) => {
        const x = 217 + (i % 3) * 45;
        const y = 161 + Math.floor(i / 3) * 58;
        return (
          <g key={n}>
            <rect x={x - 2} y={y + 3} width="43" height="52" rx="9" fill="#250204" />
            <rect x={x} y={y + 4} width="39" height="47" rx="7" fill="#9b8c6f" />
            <rect x={x} y={y} width="39" height="46" rx="7" fill={url("key")} />
            <rect x={x + 4} y={y + 4} width="31" height="36" rx="8" fill="#fffdf6" opacity="0.6" />
            <path d={`M${x + 6} ${y + 2.5}H${x + 33}`} stroke="#fff" strokeWidth="2" strokeLinecap="round" />
            <text x={x + 19.5} y={y + 33} textAnchor="middle" fill="#1d140d" fontFamily="Barlow Condensed, sans-serif" fontWeight="800" fontSize="29">
              {n}
            </text>
          </g>
        );
      })}

      {/* Bell slots and the screws that hold the cover on */}
      {Array.from({ length: 7 }, (_, i) => (
        <g key={i}>
          <path d={`M${229 + i * 18} 422V446`} stroke="#2b0305" strokeWidth="7" strokeLinecap="round" />
          <path d={`M${232 + i * 18} 423V446`} stroke="#e2565a" strokeOpacity="0.5" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      ))}
      {[[220, 464], [346, 464]].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="6" fill={url("steel")} stroke="#43060a" strokeWidth="1.5" />
          <path d={`M${x! - 3.5} ${y! - 2}L${x! + 3.5} ${y! + 2}`} stroke="#39414c" strokeWidth="1.8" />
        </g>
      ))}

      {/* The steel hook under the earpiece */}
      <path d="M124 150H196Q206 150 206 140V126" fill="none" stroke="#23282f" strokeWidth="14" strokeLinecap="round" />
      <path d="M124 148H196Q204 148 204 139V127" fill="none" stroke={url("steel")} strokeWidth="9" strokeLinecap="round" />

      {/* Handset, with its shadow falling into the well */}
      <path d={HANDSET} fill="#170103" opacity="0.6" transform="translate(13 12)" />
      <path d={HANDSET} fill={url("hand")} stroke="#4d070b" strokeWidth="1.5" />
      <path d="M58 92Q58 48 94 46H138" fill="none" stroke="#ffd3cf" strokeOpacity="0.75" strokeWidth="4" strokeLinecap="round" />
      <path d="M82 118V404" stroke="#ff9a96" strokeOpacity="0.5" strokeWidth="7" strokeLinecap="round" />
      {/* The seams where the ear and mouth caps screw on */}
      <path d="M50 122Q110 137 172 122M50 396Q110 381 172 396" fill="none" stroke="#4d070b" strokeWidth="3" />
      <path d="M50 126Q110 141 172 126M50 400Q110 385 172 400" fill="none" stroke="#f0777a" strokeOpacity="0.5" strokeWidth="1.8" />

      {/* Cord: the strain relief at each end, then the coil */}
      {COILS.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.turn})`}>
          <ellipse rx="6.4" ry="14" fill="none" stroke="#1d0204" strokeWidth="7" />
          <ellipse rx="6.4" ry="14" fill="none" stroke={url("coil")} strokeWidth="4.6" />
          <path d="M-3 -12.5Q2 -15.5 5 -10" fill="none" stroke="#ffb9b4" strokeOpacity="0.8" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      ))}
      <rect x="86" y="476" width="24" height="24" rx="5" fill="#2a0305" stroke="#6d0c12" strokeWidth="1.5" />
      <rect x="280" y="474" width="24" height="24" rx="5" fill="#2a0305" stroke="#6d0c12" strokeWidth="1.5" />
    </svg>
  );
}
