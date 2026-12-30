import { memo, useId, type ReactNode } from "react";
import { C } from "./colors";
import { Hatch } from "./Hatch";
import { GoodsMark, type GoodsId } from "./Goods";

/** One bay of a cut-open hold. The cargo stands on the floor of the bay. */
function Bay({ x, floor, width, id }: { x: number; floor: number; width: number; id: GoodsId }) {
  const scale = (width - 10) / 96;
  return (
    <g transform={`translate(${x + 5} ${floor - 84 * scale}) scale(${scale})`}>
      <GoodsMark id={id} />
    </g>
  );
}

function Hold({ x, y, width, height, bays, bay, children }: { x: number; y: number; width: number; height: number; bays: number; bay: number; children?: ReactNode }) {
  return (
    <>
      <rect x={x - 5} y={y - 5} width={width + 10} height={height + 10} rx="9" fill={C.yellow} />
      <rect x={x} y={y} width={width} height={height} rx="5" fill={C.ink} />
      {Array.from({ length: bays - 1 }, (_, i) => (
        <path key={i} d={`M${x + bay * (i + 1)} ${y}v${height}`} stroke="#2b4a69" strokeWidth="2.5" />
      ))}
      <path d={`M${x} ${y + height - 4}h${width}v0a5 5 0 0 1-5 4h${-(width - 10)}a5 5 0 0 1-5-4z`} fill="#2b4a69" />
      {children}
    </>
  );
}

const PLANE_BAY = 92;

/** Where a hold's bays are in its drawing. */
interface Bays {
  width: number;
  height: number;
  /** Each bay's own ground: left, top, width and height. */
  bays: [x: number, y: number, w: number, h: number][];
}
export const PLANE_HOLD: Bays = { width: 624, height: 292, bays: [0, 1, 2].map((i) => [172 + i * PLANE_BAY, 94, PLANE_BAY, 82]) };

/** A cargo plane cut open along the side, its three bays empty: Load stands the goods in them. */
export const Plane = memo(function Plane({ className }: { className?: string }) {
  const hold = PLANE_HOLD.bays.length * PLANE_BAY;
  const left = 172;
  const r = left + hold;
  const clip = useId();
  const ink = useId();
  const body = `M8 112C44 92 104 82 ${left} 80H${r + 18}c66 0 112 26 142 66 10 14 5 28-12 35-34 14-76 21-128 21H${left + 30}C120 202 56 158 12 128c-6-5-9-12-4-16z`;
  return (
    <svg className={className} viewBox={`0 0 ${r + 176} 292`} aria-hidden="true">
      <clipPath id={clip}>
        <path d={body} />
      </clipPath>
      <Hatch id={ink} />
      {/* far wing and far tailplane */}
      <path d={`M${left + hold * 0.52} 92 L${left + hold * 0.3} 40 L${left + hold * 0.38} 40 L${left + hold * 0.78} 92z`} fill={C.pale} />
      <path d="M52 104 24 84h26l44 18z" fill={C.pale} />
      {/* fin */}
      <path d="M30 116 14 10h48l74 82z" fill={C.sea} />
      <path d="M24 72 14 10h48l12 14z" fill={C.logo} />
      <path d="M30 116 24 72l50-48 62 68z" fill={`url(#${ink})`} />
      {/* body */}
      <path d={body} fill={C.white} />
      <path clipPath={`url(#${clip})`} d={`M0 122c70 28 124 50 ${left} 54H${r + 46}c60 0 100-6 130-20v60H0z`} fill={C.mist} />
      <g clipPath={`url(#${clip})`}>
        <path d={`M0 128c70 34 124 58 ${left} 62H${r + 46}c60 0 100-8 130-26v60H0z`} fill={`url(#${ink})`} />
        <path d={`M150 86H${r + 18}c40 0 74 10 100 26`} stroke={C.mist} strokeWidth="2.5" fill="none" />
      </g>
      {/* cockpit */}
      <path d={`M${r + 92} 108c18 8 34 18 46 30l-34-2a14 14 0 0 1-13-13z`} fill={C.ink} />
      <path d={`M${r + 110} 116l4 21`} stroke={C.white} strokeWidth="4" />
      {/* forward door */}
      <rect x={r + 34} y="104" width="28" height="58" rx="7" fill="none" stroke={C.mist} strokeWidth="3" />
      <rect x={r + 42} y="114" width="12" height="14" rx="5" fill={C.ink} />
      {/* near tailplane */}
      <path d="M34 124 2 146h30l66-20z" fill={C.logo} />
      <Hold x={left} y={94} width={hold} height={86} bays={PLANE_HOLD.bays.length} bay={PLANE_BAY} />
      {/* near wing and engine */}
      <path d={`M${left + hold * 0.42} 190H${left + hold * 0.82}L${left + hold * 0.3} 284h-34z`} fill={C.logo} />
      <path d={`M${left + hold * 0.62} 190H${left + hold * 0.82}L${left + hold * 0.3} 284h-16z`} fill={`url(#${ink})`} />
      <path d={`M${left + hold * 0.42} 190h26L${left + hold * 0.3 - 20} 284h-14z`} fill={C.pale} />
      <g transform={`translate(${left + hold * 0.62} 214)`}>
        <path d="M0 6C10-2 30-4 62-4c10 0 14 8 14 20s-4 20-14 20C32 36 10 32 0 26c-4-6-4-14 0-20z" fill={C.white} />
        <path d="M2 22c22 6 50 6 73 2-2 8-6 12-13 12C32 36 10 32 0 26z" fill={C.mist} />
        <ellipse cx="66" cy="16" rx="8" ry="19" fill={C.ink} />
        <ellipse cx="67" cy="16" rx="3" ry="8" fill={C.logo} />
      </g>
    </svg>
  );
});

const SHIP_BAY = 104;
/** The last bay is a little wider than the other three. */
export const SHIP_HOLD: Bays = { width: 618, height: 300, bays: [0, 1, 2, 3].map((i) => [44 + i * SHIP_BAY, 146, SHIP_BAY + (i === 3 ? 8 : 0), 84]) };

/** A freighter cut open below the deck. The water line sits at y=262 of 300. Without `cargo` its bays are empty, for Load. */
export const Ship = memo(function Ship({ cargo = [], className }: { cargo?: GoodsId[]; className?: string }) {
  const hold = SHIP_HOLD.bays.length * SHIP_BAY;
  const left = 74;
  const r = left + hold;
  const ink = useId();
  const boxes: string[] = [C.yellow, C.white, C.plum, C.pale, C.coral, C.white];
  const boxW = 96;
  const count = Math.floor((hold - 118) / boxW);
  return (
    <svg className={className} viewBox={`0 0 ${r + 128} 300`} aria-hidden="true">
      <Hatch id={ink} />
      {/* bridge */}
      <path d="M44 128V56h100v72z" fill={C.white} />
      <path d="M120 56h24v72h-24z" fill={C.mist} />
      <path d="M120 56h24v72h-24z" fill={`url(#${ink})`} />
      <path d="M30 56h126v-9H30zM54 47V24h70v23z" fill={C.white} />
      <path d="M106 24h18v23h-18z" fill={C.mist} />
      <path d="M62 30h56v9H62zM54 68h80v9H54zM54 90h80v9H54z" fill={C.ink} />
      <path d="M34 47V20H12v108h22z" fill={C.yellow} />
      <path d="M12 20h22v14H12z" fill={C.ink} />
      {/* boxes on deck */}
      {Array.from({ length: count }, (_, i) => (
        <g key={i} transform={`translate(${166 + i * boxW} 0)`}>
          <DeckBox y={84} fill={boxes[(i + 2) % boxes.length]!} />
          {i < count - 1 && <DeckBox y={42} fill={boxes[i % boxes.length]!} />}
        </g>
      ))}
      {/* hull */}
      <path d={`M4 126H${r + 34}c30 0 62-10 88-28l-44 154c-4 14-14 22-30 22H40c-16 0-24-8-27-22z`} fill={C.white} />
      <path d={`M${r + 34} 126c30 0 62-10 88-28l-44 154c-4 14-14 22-30 22h-34c30-44 34-98 20-148z`} fill={C.mist} />
      <path d={`M${r + 54} 146c22-3 44-9 63-19l-30 105h-38c12-34 14-62 5-86z`} fill={`url(#${ink})`} />
      <path d={`M7 144H${r + 36}l2 10H9z`} fill={`url(#${ink})`} />
      <path d={`M4 126H${r + 34}c30 0 62-10 88-28l-5 17c-24 14-52 21-83 21H6z`} fill={C.ink} />
      <path d={`M11.5 242H${r + 81}l-3 10c-4 14-14 22-30 22H40c-16 0-24-8-27-22z`} fill={C.red} />
      <path d={`M14 253H${r + 78}c-4 14-14 21-30 21H40c-14 0-22-7-26-21z`} fill={`url(#${ink})`} />
      <path d={`M${r + 60} 152v16M${r + 52} 162c0 12 16 12 16 0`} stroke={C.ink} strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <Hold x={left - 30} y={146} width={hold + 8} height={88} bays={SHIP_HOLD.bays.length} bay={SHIP_BAY}>
        {cargo.map((id, i) => (
          <Bay key={i} x={left - 26 + i * SHIP_BAY} floor={230} width={SHIP_BAY - 6} id={id} />
        ))}
      </Hold>
      {/* the sea in front of the hull */}
      <path d={waves(r + 128, 266)} fill={C.sea} />
      <path d={`M-8 262${"q12-9 24 0t24 0".repeat(Math.ceil((r + 90) / 48))}`} stroke={C.white} strokeWidth="5" strokeLinecap="round" fill="none" />
    </svg>
  );
});

const waves = (width: number, y: number) => `M-8 ${y}${"q12-9 24 0t24 0".repeat(Math.ceil((width + 16) / 48))}V320H-8z`;

function DeckBox({ y, fill }: { y: number; fill: string }) {
  return (
    <>
      <rect x="0" y={y} width="92" height="42" fill={fill} />
      <path d={`M10 ${y + 7}v28M22 ${y + 7}v28M34 ${y + 7}v28M46 ${y + 7}v28M58 ${y + 7}v28M70 ${y + 7}v28M82 ${y + 7}v28`} stroke={C.ink} strokeOpacity=".16" strokeWidth="3" />
      <path d={`M0 ${y + 40}h92v2H0z`} fill={C.ink} fillOpacity=".25" />
    </>
  );
}
