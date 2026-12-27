import type { ReactNode } from "react";
import { C } from "./colors";

/** Every product line, drawn on the same 96 x 88 field and standing on y=84. */
export type GoodsId =
  | "produce"
  | "fish"
  | "soy"
  | "seasonings"
  | "tofu"
  | "seaweed"
  | "rice"
  | "noodles"
  | "snacks"
  | "drinks"
  | "frozen-fish"
  | "frozen-foods"
  | "kitchen"
  | "foodpack"
  | "daily"
  | "hotel"
  | "seasonal";

/** A white foam box with a chunky lip, the way chilled food ships. */
function FoamBox({ y = 54 }: { y?: number }) {
  return (
    <>
      <path d={`M6 ${y}h84v${84 - y - 3}a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z`} fill={C.foam} />
      <path d={`M78 ${y}h12v${84 - y - 3}a3 3 0 0 1-3 3h-9z`} fill={C.mist} />
      <rect x="3" y={y - 4} width="90" height="8" rx="2" fill={C.white} />
      <path d={`M6 ${y + 4}h84v2.5H6z`} fill={C.mist} />
    </>
  );
}

function Crystal({ x, y, r, color = C.white }: { x: number; y: number; r: number; color?: string }) {
  return (
    <g stroke={color} strokeWidth={r / 4} strokeLinecap="round" transform={`translate(${x} ${y})`}>
      {[0, 60, 120].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d={`M0 ${-r}V${r}M${-r / 3} ${-r * 0.85}L0 ${-r * 0.5}L${r / 3} ${-r * 0.85}M${-r / 3} ${r * 0.85}L0 ${r * 0.5}L${r / 3} ${r * 0.85}`} fill="none" />
        </g>
      ))}
    </g>
  );
}

function Produce() {
  return (
    <>
      {/* long onions */}
      <g strokeLinecap="round" fill="none">
        <path d="M72 56 83 20" stroke={C.white} strokeWidth="6" />
        <path d="M80 30 87 7M80 30 79 5M80 30 92 15" stroke={C.leaf} strokeWidth="4.5" />
        <path d="M82 57 91 32" stroke={C.white} strokeWidth="5.5" />
      </g>
      {/* daikon */}
      <path d="M17 26C11 16 8 12 3 12c1-5 7-5 10-1C12 5 14 1 18 0c3 3 4 7 3 11 3-6 8-8 13-6-1 5-6 6-9 10-1 3-1 6-1 11z" fill={C.leaf} />
      <path d="M20 26C19 14 18 8 18 2M20 24C16 16 11 13 6 12M22 24c2-9 5-13 9-16" stroke={C.forest} strokeWidth="1.3" fill="none" />
      <path d="M10 34c0-7 4-10 10-10s11 3 11 10v24H10z" fill={C.white} />
      <path d="M10 34c0-7 4-10 10-10s11 3 11 10c-6 3-15 3-21 0z" fill="#cfe0b8" />
      <path d="M13 43h6M23 48h6M14 52h4" stroke={C.mist} strokeWidth="1.6" strokeLinecap="round" />
      {/* cut kabocha */}
      <circle cx="52" cy="40" r="18" fill={C.forest} />
      <path d="M52 22c-3 5-3 11-2 16M41 26c1 4 3 8 6 11M63 26c-1 4-3 8-6 11" stroke="#6f9a6e" strokeWidth="1.6" fill="none" />
      <path d="M37 47c0-9 7-15 15-15s15 6 15 15z" fill={C.orange} />
      <path d="M44 47c0-5 4-8 8-8s8 3 8 8z" fill="#c9661f" />
      <path d="M48 45l1-3M52 44v-3M56 45l-1-3" stroke={C.cream} strokeWidth="2" strokeLinecap="round" />
      <FoamBox />
    </>
  );
}

function Fish() {
  return (
    <>
      <path d="M12 54 18 44l8 6 7-9 9 9 9-10 8 9 9-7 8 9 6-4 4 7z" fill={C.white} />
      <g transform="rotate(-9 48 36)">
        <path d="M34 22C44 8 60 12 66 26z" fill="#b82236" />
        <path d="M5 40C16 18 44 14 67 32L88 15c-4 12-3 22 3 35L67 43C48 60 18 58 5 40z" fill={C.red} />
        <path d="M5 40c13 16 42 19 62 3-18 5-44 6-62-3z" fill="#f3b7ae" />
        <path d="M27 24c-6 9-6 20 1 28" stroke="#a51d30" strokeWidth="2" fill="none" />
        <path d="M34 38c6-4 12-4 15 1-4 5-10 5-15-1z" fill="#a51d30" />
        <path d="M44 26c4 3 6 7 6 11M55 29c3 3 4 6 4 9" stroke="#e8798a" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="M74 32 86 21M74 37l13 1M74 40l14 8" stroke="#a51d30" strokeWidth="1.5" />
        <circle cx="17" cy="33" r="4" fill={C.white} />
        <circle cx="16.6" cy="33" r="2" fill={C.night} />
      </g>
      <path d="M8 56 14 47l7 5 6-5 7 9zM60 56l6-9 7 5 6-6 9 10z" fill="#dcebf6" />
      <FoamBox y={58} />
    </>
  );
}

function Soy() {
  return (
    <>
      {/* bottle */}
      <path d="M20 16h14v10c0 6 9 9 9 19v35a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4V45c0-10 9-13 9-19z" fill={C.soy} />
      <path d="M15 46c0-8 7-11 8-17h2c-1 7-6 10-6 18v31h-4z" fill="#6b3a2e" />
      <rect x="18" y="6" width="18" height="13" rx="2" fill={C.red} />
      <path d="M18 14h18v2.5H18z" fill="#a51d30" />
      <rect x="11" y="49" width="32" height="24" fill={C.cream} />
      <path d="M11 49h32v4H11zM11 70h32v3H11z" fill={C.red} />
      <circle cx="27" cy="61.5" r="5" fill="none" stroke={C.soy} strokeWidth="2.4" />
      {/* tub of miso */}
      <path d="M50 49c2-9 11-15 20-13s19 5 20 13z" fill="#a4602d" />
      <path d="M55 45c5-6 11-7 17-5" stroke="#c98548" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <path d="M76 40 88 18l6 3-11 23z" fill={C.cream} />
      <path d="M46 48h48l-4 33a3 3 0 0 1-3 3H53a3 3 0 0 1-3-3z" fill={C.tan} />
      <path d="M55 48l2 36M64 48l1 36M75 48l-1 36M85 48l-2 36" stroke={C.wood} strokeWidth="1.3" />
      <path d="M47 55h46l-.6 5H47.6zM49 72h42l-.6 5H49.6z" fill={C.ink} />
      <rect x="44" y="45" width="52" height="5" rx="1.5" fill={C.cream} />
    </>
  );
}

function Seasonings() {
  return (
    <>
      <path d="M13 22h11v9c0 6 6 7 6 15v34a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4V46c0-8 6-9 6-15z" fill="#f0c25c" />
      <path d="M11 47c0-6 5-8 5-15h2c0 8-4 10-4 16v31h-3z" fill="#fbe7b0" />
      <rect x="11" y="12" width="15" height="12" rx="2" fill={C.leaf} />
      <rect x="7" y="53" width="23" height="19" fill={C.white} />
      <path d="M7 53h23v4H7z" fill={C.leaf} />
      <path d="M12 62h13M12 66.5h9" stroke={C.mist} strokeWidth="2" />
      {/* shaker tin */}
      <path d="M38 40h22v41a3 3 0 0 1-3 3H41a3 3 0 0 1-3-3z" fill={C.red} />
      <path d="M38 52h22v18H38z" fill={C.yellow} />
      <path d="M49 54.5c4 3 5 9 0 13-5-4-4-10 0-13z" fill={C.red} />
      <path d="M36 32a3 3 0 0 1 3-3h20a3 3 0 0 1 3 3v9H36z" fill={C.white} />
      <path d="M43 33h.1M49 33h.1M55 33h.1" stroke={C.red} strokeWidth="3" strokeLinecap="round" />
      {/* chilli jar */}
      <path d="M67 54h25a2 2 0 0 1 2 2v25a3 3 0 0 1-3 3H68a3 3 0 0 1-3-3V56a2 2 0 0 1 2-2z" fill="#e9502f" />
      <path d="M65 66c8 4 20-4 29 0v15a3 3 0 0 1-3 3H68a3 3 0 0 1-3-3z" fill="#a52318" />
      <path d="M72 74l4 3M82 70l-3 4M86 77l4-3" stroke={C.yellow} strokeWidth="2" strokeLinecap="round" />
      <path d="M68 58v10" stroke="#ff9d7d" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="66" y="45" width="27" height="10" rx="2" fill={C.cream} />
    </>
  );
}

function Tofu() {
  return (
    <>
      <path d="M4 76h74l-5 6a5 5 0 0 1-4 2H13a5 5 0 0 1-4-2z" fill={C.sea} />
      <path d="M2 72h78v4H2z" fill={C.logo} />
      <path d="M12 42 43 30l28 9-30 13z" fill={C.white} />
      <path d="M12 42 41 52v22L12 66z" fill="#eef3f6" />
      <path d="M41 52 71 39v24L41 74z" fill="#d3dfe9" />
      <path d="M27 36 57 45.5M27 47v24M57 45.5v23" stroke="#b9cbda" strokeWidth="1.4" fill="none" />
      <path d="M36 38l5 2M43 36l5 2M40 42l5 1.5M48 40l4 1" stroke={C.leaf} strokeWidth="2.6" strokeLinecap="round" />
      {/* soybeans in the pod */}
      <path d="M62 24C66 10 82 4 94 8c0 13-12 24-28 24-3 0-5-3-4-8z" fill={C.leaf} />
      <path d="M94 8c0 13-12 24-28 24 12-4 21-12 28-24z" fill={C.forest} />
      <circle cx="70" cy="24" r="4.5" fill="#8cc07a" />
      <circle cx="78" cy="18" r="4.8" fill="#8cc07a" />
      <circle cx="86.5" cy="12.5" r="3.8" fill="#8cc07a" />
      <circle cx="84" cy="80" r="4" fill={C.tan} />
      <circle cx="92" cy="81" r="3" fill={C.tan} />
      <circle cx="88" cy="74" r="3.4" fill="#e8cb98" />
    </>
  );
}

function Seaweed() {
  return (
    <>
      {/* kombu, tied */}
      <path d="M10 84C5 66 13 52 8 34 5 24 9 14 14 8c5 7 4 15 6 24 3 16-2 34 2 52z" fill={C.forest} />
      <path d="M22 84c-5-18 2-34-2-52-2-10 2-20 8-26 5 8 3 18 5 28 3 17-2 32 2 50z" fill="#1d4032" />
      <path d="M35 84c-4-16 2-30 0-46-1-9 3-17 8-21 4 7 2 14 3 23 2 15-3 29 1 44z" fill="#39705a" />
      <path d="M14 14c1 20 1 48 2 68M28 13c1 20 0 46 1 69M41 24c0 18-1 40 0 58" stroke="#5d9278" strokeWidth="1.2" fill="none" />
      <path d="M6 56h42v6H6z" fill={C.cream} />
      <path d="M24 53h7v12h-7z" fill={C.tan} />
      {/* bonito flakes */}
      <path d="M52 64c-2-9 4-15 11-14 1-8 11-11 16-4 9-1 14 7 12 18z" fill="#eec3a4" />
      <path d="M57 60c1-6 6-8 10-5M68 52c3-5 9-4 10 1M75 60c2-6 9-6 11-1M63 63c3-4 8-4 10 0" stroke="#c77f5e" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M48 63h48c0 12-7 21-17 21H65c-10 0-17-9-17-21z" fill={C.red} />
      <path d="M48 63h48l-.6 4H48.6z" fill="#e8606b" />
    </>
  );
}

function Rice() {
  return (
    <>
      <path d="M9 28c12-4 30-4 42 0l4 50c0 4-3 6-7 6H12c-4 0-7-2-7-6z" fill={C.cream} />
      <path d="M43 26c3 .5 6 1 8 2l4 50c0 4-3 6-7 6h-6z" fill="#ead6ad" />
      <path d="M11 28 7 12c14 5 32 5 46 0l-4 16c-12-3-26-3-38 0z" fill="#ead6ad" />
      <path d="M9 27c14-4 28-4 42 0" stroke={C.red} strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M27 27l-6 9M31 27l5 9" stroke={C.red} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M18 44h24v30H18z" fill={C.white} />
      <path d="M30 71c0-9 1-15 5-22" stroke={C.leaf} strokeWidth="1.8" fill="none" />
      <g fill="#e2a72e">
        <ellipse cx="36" cy="49" rx="2" ry="3.4" transform="rotate(30 36 49)" />
        <ellipse cx="31" cy="51" rx="2" ry="3.4" transform="rotate(-25 31 51)" />
        <ellipse cx="35.5" cy="56" rx="2" ry="3.4" transform="rotate(40 35.5 56)" />
        <ellipse cx="29" cy="57.5" rx="2" ry="3.4" transform="rotate(-30 29 57.5)" />
        <ellipse cx="34" cy="63" rx="2" ry="3.4" transform="rotate(45 34 63)" />
      </g>
      {/* a full bowl */}
      <path d="M57 62c0-11 8-18 18-18s18 7 18 18z" fill={C.white} />
      <path d="M66 54l4-2M75 50l4 1M80 57l4-1M71 58l4 .5M63 59l3-1M87 60l3 .5" stroke={C.mist} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M54 61h42c0 10-6 18-14 19v4H68v-4c-8-1-14-9-14-19z" fill={C.red} />
      <path d="M54 61h42l-.6 4H54.6z" fill="#e8606b" />
    </>
  );
}

function Noodles() {
  return (
    <>
      <g strokeLinecap="round">
        <path d="M62 5 18 22M65 12 20 25" stroke={C.wood} strokeWidth="3.2" />
        <path d="M27 22c0 13-3 20 1 32M32 20c0 13-2 21 2 34M37 19c1 13-1 21 3 35M42 17c0 14 0 21 4 37M47 15c1 15 0 23 4 39" stroke="#f3dca2" strokeWidth="3.4" fill="none" />
        <path d="M29.5 21c0 14-2 21 1.5 33M39.5 18c1 14 0 21 3.5 36" stroke="#d9b767" strokeWidth="1" fill="none" />
      </g>
      <path d="M10 56c2-7 12-10 25-10s24 3 26 10z" fill="#f3dca2" />
      <path d="M15 54c6-5 12-1 17-4s12 1 23 3M22 50c6-3 9 2 15-1" stroke="#d9b767" strokeWidth="1.4" fill="none" />
      <circle cx="51" cy="51" r="4.5" fill={C.white} />
      <path d="M51 48.5c2.5 0 3 3 1 3.5s-2.5-1.5-1-2" stroke={C.coral} strokeWidth="1.3" fill="none" />
      <path d="M4 55h62c0 14-8 24-18 25v4H22v-4C12 79 4 69 4 55z" fill={C.logo} />
      <path d="M4 55h62l-.7 5H4.7z" fill={C.white} />
      <path d="M9 68h52M14 74h42" stroke={C.pale} strokeWidth="2" />
      {/* dried soba */}
      <path d="M73 24h20v60H73z" fill={C.tan} />
      <path d="M76 24v60M79.5 24v60M83 24v60M86.5 24v60M90 24v60" stroke={C.wood} strokeWidth="1" />
      <path d="M71.5 44h23v21h-23z" fill={C.white} />
      <path d="M71.5 44h23v5h-23z" fill={C.leaf} />
      <path d="M79 54h8M79 59h8" stroke={C.mist} strokeWidth="2" />
    </>
  );
}

function Snacks() {
  return (
    <>
      <path d="M6 84V56l30-8 14 5v27l-13 4z" fill="#f6cf5f" />
      <path d="M37 60l13-7v27l-13 4z" fill="#dda93a" />
      <path d="M6 56l30-8 14 5-13 7z" fill="#8a4a24" />
      <path d="M6 56l31 4v5L6 61z" fill="#a95d2d" />
      <path d="M6 80h31v4H6z" fill="#c58b2a" />
      {/* rice crackers */}
      <circle cx="74" cy="64" r="20" fill="#c98845" />
      <circle cx="74" cy="64" r="16.5" fill="#dca261" />
      <path d="M60 52l28 0v24H60z" fill="#1d4032" />
      <path d="M64 57h5M76 61h6M66 70h6" stroke="#39705a" strokeWidth="1.8" strokeLinecap="round" />
      {/* skewered dumplings */}
      <path d="M16 38 82 8" stroke={C.wood} strokeWidth="3" strokeLinecap="round" />
      <circle cx="60" cy="18" r="10" fill={C.cream} />
      <circle cx="43" cy="26" r="10" fill={C.cream} />
      <circle cx="26" cy="34" r="10" fill={C.cream} />
      <path d="M51 13c4-6 14-5 17 1 1 5-2 7-4 5s-4 3-7 1-5 0-6-7zM34 21c4-6 14-5 17 1 1 5-2 7-4 5s-4 3-7 1-5 0-6-7zM17 29c4-6 14-5 17 1 1 5-2 7-4 5s-4 3-7 1-5 0-6-7z" fill="#a8541f" />
    </>
  );
}

function Drinks() {
  return (
    <>
      {/* coffee tin */}
      <path d="M6 32h28v49a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill={C.soy} />
      <path d="M5 23a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v11H5z" fill="#6b3a2e" />
      <path d="M6 44h28v27H6z" fill={C.cream} />
      <g transform="rotate(28 20 57.5)">
        <ellipse cx="20" cy="57.5" rx="7" ry="10" fill="#6b3a2e" />
        <path d="M20 47.5c-4 6 4 13 0 20" stroke={C.cream} strokeWidth="2" fill="none" />
      </g>
      {/* a child's orange drink */}
      <path d="M46 20h12v7c0 4 6 6 6 12v41a4 4 0 0 1-4 4H44a4 4 0 0 1-4-4V39c0-6 6-8 6-12z" fill={C.orange} />
      <rect x="44.5" y="11" width="15" height="10" rx="2" fill={C.white} />
      <path d="M40 46h24v22H40z" fill={C.yellow} />
      <path d="M40 46h24v3.5H40zM40 64.5h24V68H40z" fill={C.red} />
      <circle cx="52" cy="57" r="5" fill={C.orange} />
      <path d="M44 38c0-4 4-6 5-9" stroke="#fbd6b2" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      {/* black tea, with the bag still in it */}
      <path d="M76 50c-3-5 3-7 0-13M84 50c-3-5 3-7 0-13" stroke={C.white} strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <path d="M88 62c8-2 8 12-1 11" stroke={C.logo} strokeWidth="3.4" fill="none" />
      <path d="M68 57h22c0 12-1 20-6 24H74c-5-4-6-12-6-24z" fill={C.logo} />
      <path d="M67 81h24a3 3 0 0 1-3 3H70a3 3 0 0 1-3-3z" fill={C.white} />
      <ellipse cx="79" cy="57" rx="11" ry="2.8" fill="#9c4420" />
      <path d="M74 58c-1 3-1 5-1 7" stroke={C.white} strokeWidth="1.4" fill="none" />
      <path d="M69.5 65h7v8h-7z" fill={C.yellow} />
    </>
  );
}

/** A cut portion of fish: skin, flesh and the bone in the middle. */
function Steak() {
  return (
    <>
      <path d="M0-29C17-29 28-18 27-3c-1 13-8 22-15 31L6 27C5 15 3 9 0 9s-5 6-6 18l-6 1C-19 19-26 10-27-3-28-18-17-29 0-29z" fill={C.mist} />
      <path d="M0-25c14 0 23 9 22 22-1 11-6 18-12 26C9 11 6 4 0 4s-9 7-10 19C-16 15-21 8-22-3-23-16-14-25 0-25z" fill={C.orange} />
      <path d="M-17-8c4-7 9-10 15-11M-16 1c3-7 7-10 12-12M-13 9c2-5 4-8 7-10M17-8C13-15 8-18 2-19M16 1C13-6 9-9 4-11M13 9c-2-5-4-8-7-10" stroke="#fbd6b2" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cy="-4" r="4.5" fill={C.white} />
      <circle cy="-4" r="1.8" fill={C.coral} />
    </>
  );
}

function FrozenFish() {
  return (
    <>
      <g transform="translate(63 38) rotate(9) scale(.98)">
        <Steak />
      </g>
      <g transform="translate(32 38) rotate(-7) scale(1.08)">
        <Steak />
      </g>
      <path d="M2 64h92l-7 17a5 5 0 0 1-5 3H14a5 5 0 0 1-5-3z" fill={C.logo} />
      <path d="M2 64h92l-1.8 5H3.8z" fill={C.pale} />
      <path d="M8 64l6-8 8 5 6-7 7 10zM38 64l6-7 7 4 6-6 7 9zM68 64l5-6 6 3 6-5 5 8z" fill={C.white} />
      <Crystal x={85} y={11} r={8} />
    </>
  );
}

function FrozenFoods() {
  return (
    <>
      <path d="M14 10c12-4 36-4 48 0l3 60H11z" fill={C.logo} />
      <path d="M14 10c12-4 36-4 48 0l.5 9c-14-3-35-3-49 0z" fill={C.sea} />
      <path d="M54 8c3 .5 6 1 8 2l3 60h-9z" fill={C.sea} />
      <Crystal x={36} y={38} r={13} />
      {/* dumplings on a tray */}
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${i * 19} 0)`}>
          <path d="M10 74c-1-14 5-22 13-22s13 9 12 22z" fill={C.cream} />
          <path d="M28 55c5 4 7 11 7 19h-7c1-7 1-13 0-19z" fill="#e6cf9f" />
          <path d="M14 60l5 5M19 55.5l4 7M25 54.5l1 7" stroke="#cfb27c" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      ))}
      <path d="M4 72h88l-4 10a3 3 0 0 1-3 2H11a3 3 0 0 1-3-2z" fill={C.ink} />
      <path d="M2 71h92v4H2z" fill={C.plum} />
    </>
  );
}

function Kitchen() {
  return (
    <>
      <path d="M8 40h50v40a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill={C.mist} />
      <path d="M44 40h14v40a4 4 0 0 1-4 4H44z" fill="#9fb6c9" />
      <path d="M15 46v32" stroke={C.white} strokeWidth="4" strokeLinecap="round" />
      <path d="M4 36h58v5H4z" fill={C.white} />
      <path d="M10 36c2-7 12-10 23-10s21 3 23 10z" fill="#b5c8d8" />
      <path d="M28 26v-3a5 5 0 0 1 10 0v3" stroke={C.ink} strokeWidth="3.5" fill="none" />
      <path d="M8 52H2.5v9H8M58 52h5.5v9H58" stroke={C.ink} strokeWidth="3" fill="none" />
      {/* knife */}
      <path d="M71 50V6c7 8 10 24 10 44z" fill={C.white} />
      <path d="M71 50V6c2 13 3 28 3 44z" fill={C.mist} />
      <path d="M70 50h12v5H70z" fill={C.yellow} />
      <path d="M71 55h10v26a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3z" fill={C.soy} />
      {/* ladle */}
      <path d="M90 10v58" stroke="#9fb6c9" strokeWidth="3" strokeLinecap="round" />
      <path d="M83 68h14c0 9-3 16-7 16s-7-7-7-16z" fill={C.logo} />
    </>
  );
}

function Foodpack() {
  return (
    <>
      {/* lidded bowls */}
      <path d="M36 30c2-10 13-16 27-16s25 6 27 16z" fill="#f7efe4" opacity=".92" />
      <path d="M45 27c3-6 10-9 18-9" stroke={C.white} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M33 30h60v4H33z" fill={C.white} />
      <path d="M36 34h54c-1 9-7 16-14 17H50c-7-1-13-8-14-17z" fill={C.red} />
      <path d="M36 34h54l-.8 4H36.8z" fill="#a51d30" />
      {/* bento */}
      <path d="M10 56h70l-3 8H13z" fill="#f7efe4" opacity=".92" />
      <path d="M5 62h80l-4 19a4 4 0 0 1-4 3H13a4 4 0 0 1-4-3z" fill={C.night} />
      <path d="M3 60h84v5H3z" fill={C.red} />
      <path d="M22 71v9M34 71v9M46 71v9M58 71v9M70 71v9" stroke="#33495f" strokeWidth="2" strokeLinecap="round" />
      <path d="M36 56h20v-4H36z" fill={C.white} />
    </>
  );
}

function Daily() {
  return (
    <>
      <path d="M10 46h28l-2 35a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z" fill={C.pale} />
      <path d="M15 50l1.5 29" stroke={C.white} strokeWidth="3" strokeLinecap="round" />
      <path d="M17 50 11 10M30 50l5-36" stroke={C.red} strokeWidth="4" strokeLinecap="round" />
      <path d="M30 50l5-36" stroke={C.sea} strokeWidth="4" strokeLinecap="round" />
      <path d="M4.5 8 10 7l2 13-5.5 1zM36 12.5l5.5.8-1.8 13-5.5-.8z" fill={C.white} />
      <path d="M10 49h28l-.4 6H10.4z" fill={C.logo} />
      {/* pump bottle */}
      <path d="M50 44h24a5 5 0 0 1 5 5v31a4 4 0 0 1-4 4H49a4 4 0 0 1-4-4V49a5 5 0 0 1 5-5z" fill={C.yellow} />
      <path d="M57 32h10v12H57z" fill={C.white} />
      <path d="M62 32v-9M50 23h16" stroke={C.ink} strokeWidth="4" strokeLinecap="round" />
      <path d="M45 57h34v17H45z" fill={C.white} />
      <path d="M52 63h20M52 68h12" stroke={C.mist} strokeWidth="2.2" />
      {/* pencil */}
      <path d="M85 84V34l4-10 4 10v50z" fill={C.leaf} />
      <path d="M85 34l4-10 4 10z" fill={C.cream} />
      <path d="M87.5 28l1.5-4 1.5 4z" fill={C.ink} />
    </>
  );
}

function Hotel() {
  return (
    <>
      <path d="M8 74h62a5 5 0 0 0 0-14H8a7 7 0 0 0 0 14z" transform="translate(0 10)" fill={C.white} />
      <path d="M8 60h62a5 5 0 0 1 0 14H8a7 7 0 0 1 0-14z" transform="translate(0 -4)" fill={C.pale} />
      <path d="M8 60h62a5 5 0 0 1 0 14H8a7 7 0 0 1 0-14z" transform="translate(0 -18)" fill={C.white} />
      <path d="M8 77h60M8 63h60M8 49h60" stroke={C.mist} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M50 42h8v42h-8z" fill={C.logo} opacity=".5" />
      {/* small bottles */}
      <path d="M14 22h13v20H14z" fill={C.leaf} />
      <path d="M17 14h7v8h-7z" fill={C.ink} />
      <path d="M31 26h12v16H31z" fill={C.yellow} />
      <path d="M34 18h6v8h-6z" fill={C.ink} />
      <path d="M14 29h13v6H14zM31 31h12v5H31z" fill={C.white} />
      {/* toothbrush and cup */}
      <path d="M77 50h17l-1.5 31a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3z" fill={C.logo} />
      <path d="M77 50h17l-.3 6H77.3z" fill={C.white} />
      <path d="M83 50 79 18" stroke={C.red} strokeWidth="3.6" strokeLinecap="round" />
      <path d="M73.5 15l5-.6 1.3 10-5 .6z" fill={C.white} />
    </>
  );
}

function Seasonal() {
  return (
    <>
      {/* new year rice cakes */}
      <path d="M8 66h46v5H8zM15 71h32l3 13H12z" fill={C.tan} />
      <path d="M26 75h10v5H26z" fill={C.wood} />
      <ellipse cx="31" cy="57" rx="21" ry="10" fill={C.white} />
      <ellipse cx="31" cy="43" rx="15" ry="8" fill={C.white} />
      <path d="M11 60c9 6 31 6 40 0-3 5-11 7-20 7s-17-2-20-7zM17 45c7 5 21 5 28 0-3 4-8 6-14 6s-11-2-14-6z" fill={C.mist} />
      <circle cx="31" cy="29" r="8.5" fill={C.orange} />
      <path d="M31 21c-3-7-10-8-14-6 2 6 8 9 14 6zM31 21c2-6 8-7 12-5-2 5-7 7-12 5z" fill={C.leaf} />
      {/* wrapped box */}
      <path d="M61 50h32v31a3 3 0 0 1-3 3H64a3 3 0 0 1-3-3z" fill={C.sea} />
      <path d="M58 42h38v9H58z" fill={C.logo} />
      <path d="M73 42h8v42h-8z" fill={C.yellow} />
      <path d="M77 42c-4-11-15-13-17-7 0 5 8 7 17 7zM77 42c4-11 15-13 17-7 0 5-8 7-17 7z" fill={C.yellow} />
      <path d="M77 42c-3-6-9-8-11-5 0 3 5 5 11 5zM77 42c3-6 9-8 11-5 0 3-5 5-11 5z" fill="#cda90f" />
    </>
  );
}

const DRAWINGS: Record<GoodsId, () => ReactNode> = {
  produce: Produce,
  fish: Fish,
  soy: Soy,
  seasonings: Seasonings,
  tofu: Tofu,
  seaweed: Seaweed,
  rice: Rice,
  noodles: Noodles,
  snacks: Snacks,
  drinks: Drinks,
  "frozen-fish": FrozenFish,
  "frozen-foods": FrozenFoods,
  kitchen: Kitchen,
  foodpack: Foodpack,
  daily: Daily,
  hotel: Hotel,
  seasonal: Seasonal,
};

/** For use inside another drawing. */
export function GoodsMark({ id }: { id: GoodsId }) {
  const Drawing = DRAWINGS[id];
  return <Drawing />;
}

export function Goods({ id, className }: { id: GoodsId; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 96 84" aria-hidden="true">
      <GoodsMark id={id} />
    </svg>
  );
}

/** A plain wooden crate with a blank label, for whatever the list doesn't name. */
export function Crate() {
  return (
    <svg viewBox="0 0 96 84" aria-hidden="true">
      <path d="M12 26h72v58H12z" fill={C.tan} />
      <path d="M72 26h12v58H72z" fill={C.wood} fillOpacity=".55" />
      <path d="M12 44h72M12 64h72" stroke={C.wood} strokeWidth="2.5" />
      <path d="M8 20h80v9H8zM8 77h80v7H8z" fill={C.wood} />
      <path d="M16 29h7v48h-7zM73 29h7v48h-7z" fill={C.wood} />
      <path d="M29 36h38v30H29z" fill={C.white} />
      <path d="M29 36h38v5H29z" fill={C.logo} />
      <path d="M35 57h26" stroke={C.mist} strokeWidth="3" strokeLinecap="round" />
      <path d="M41 28c-2-11 16-11 14 0" stroke={C.ink} strokeWidth="3" fill="none" />
    </svg>
  );
}
