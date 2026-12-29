import { barAt, barDown, type Cut } from "./cloth";

const GREEN = "#1c7a58";
const CREAM = "#fbf4dc";

/** One scallop of cloth hanging from a straight edge, with the piping along its hem. */
function Scallop({ x, w, top, drop, green }: { x: number; w: number; top: number; drop: number; green: boolean }) {
  const side = top + drop * 0.7;
  const low = top + drop * 1.09;
  const hem = `C${x + w - w * 0.03},${low} ${x + w * 0.03},${low} ${x},${side}`;
  const inside = `C${x + w - w * 0.05},${low - 3} ${x + w * 0.05},${low - 3} ${x + 1.5},${side}`;
  return (
    <>
      <path d={`M${x},${top}H${x + w + 0.3}V${side}${hem}Z`} fill={green ? "#146046" : "#f1e7c9"} />
      <path d={`M${x + w - 1.5},${side}${inside}`} fill="none" stroke={green ? CREAM : GREEN} strokeWidth="3" />
    </>
  );
}

/** The awning at rest, for a browser that can't hang the cloth. The same sizes, so nothing around it moves. */
export function AwningStill({ cut }: { cut: Cut }) {
  const wall = barAt(cut, 0);
  const bar = barDown(cut, 0);
  const half = Math.ceil(cut.width / wall.stripe / 2) + 1;
  const mid = cut.width / 2;
  return (
    <svg className="cb-cloth" width={cut.width} height={cut.height} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="cb-still" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b2118" stopOpacity="0.5" />
          <stop offset="0.3" stopColor="#0b2118" stopOpacity="0" />
        </linearGradient>
      </defs>
      {Array.from({ length: half * 2 }, (_, i) => i - half).map((i) => {
        const green = ((i % 2) + 2) % 2 === 0;
        const x = mid + i * bar.stripe;
        return (
          <g key={i}>
            <path d={`M${mid + i * wall.stripe},0H${mid + (i + 1) * wall.stripe + 0.4}L${x + bar.stripe + 0.4},${bar.y}H${x}Z`} fill={green ? GREEN : CREAM} />
            <Scallop x={x} w={bar.stripe} top={bar.y} drop={bar.stripe * cut.valance} green={green} />
          </g>
        );
      })}
      <rect width={cut.width} height={bar.y} fill="url(#cb-still)" />
      <rect y={bar.y - 1} width={cut.width} height="5" fill="#0b2118" opacity="0.28" />
    </svg>
  );
}

/** The same awning rolled up under the sign: only its scallops show. It tops every page but Home. */
export function Rolled() {
  return (
    <svg className="cb-rolled" viewBox="-1200 0 2400 62" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      {Array.from({ length: 32 }, (_, i) => i - 16).map((i) => (
        <Scallop key={i} x={i * 75 - 37.5} w={75} top={0} drop={56} green={((i % 2) + 2) % 2 === 0} />
      ))}
      <linearGradient id="cb-under-sign" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0b2118" stopOpacity="0.42" />
        <stop offset="1" stopColor="#0b2118" stopOpacity="0" />
      </linearGradient>
      <rect x="-1200" width="2400" height="16" fill="url(#cb-under-sign)" />
    </svg>
  );
}

/** Stands in for the shop photo when it isn't in the build: the same cloth, on the shop's cream wall. */
export function ShopArt() {
  const n = 8;
  const at = (i: number) => 28 + i * 43;
  const top = (i: number) => 62 + i * 34.5;
  return (
    <svg className="cb-shop-art" viewBox="0 0 400 400" aria-hidden="true" focusable="false">
      <rect width="400" height="400" fill="#efe9d2" />
      <rect width="400" height="44" fill="#dcd5bb" />
      <rect y="44" width="400" height="5" fill="#b9b08e" />
      <rect y="352" width="400" height="48" fill="#cfc8ae" />
      <rect y="352" width="400" height="4" fill="#a79f80" />
      <rect x="48" y="186" width="190" height="136" fill="#0b3224" />
      <rect x="264" y="186" width="84" height="166" fill="#0b3224" />
      <path d="M48,186H238V206H48Z M264,186H348V206H264Z" fill="#04150e" opacity="0.5" />
      <path d="M60,300C64,268 108,268 112,300Z M118,300C122,268 166,268 170,300Z M176,300C180,268 224,268 228,300Z" fill="#b86d2b" />
      <path d="M72,284l10,-8M84,282l10,-8M130,284l10,-8M142,282l10,-8M188,284l10,-8M200,282l10,-8" stroke="#f3d9a0" strokeWidth="3" strokeLinecap="round" />
      <rect x="48" y="300" width="190" height="6" fill="#efe4b0" />
      <path d="M48,186H238V322H48Z M264,186H348V352H264Z" fill="none" stroke="#fbf6e2" strokeWidth="7" />
      <rect x="277" y="262" width="5" height="34" fill="#efe4b0" />
      {Array.from({ length: n }, (_, i) => (
        <g key={i}>
          <path d={`M${top(i)},84H${top(i + 1) + 0.3}L${at(i + 1) + 0.3},166H${at(i)}Z`} fill={i % 2 === 0 ? GREEN : CREAM} />
          <Scallop x={at(i)} w={43} top={166} drop={34} green={i % 2 === 0} />
        </g>
      ))}
      <rect x="28" y="164" width="344" height="3" fill="#1d2a12" opacity="0.35" />
    </svg>
  );
}
