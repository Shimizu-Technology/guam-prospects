import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { HOLD_BY_ID, HOLDS, type HoldDefinition, type HoldId } from "../data";
import { ChilledHoldCargo, DryHoldCargo, FrozenHoldCargo, PaperHoldCargo } from "./ShipCargo";
import { ICE, INK, PAPER, RED, ShipDefs, WatertightBulkhead, WHITE } from "./ShipParts";

interface ShipCutawayProps {
  activeHold: HoldId;
  onSelectHold: (hold: HoldId) => void;
  onAskHold: (hold: HoldDefinition) => void;
}

const DESKTOP_VB_W = 3840;
const DESKTOP_VB_H = 470;
const PHONE_VB_W = 2040;
const PHONE_VB_H = 420;

const DRAFT_MARKS = [
  { label: "20", y: 161, x: 158, inRed: false },
  { label: "18", y: 191, x: 179, inRed: false },
  { label: "16", y: 220, x: 196, inRed: false },
  { label: "14", y: 250, x: 211, inRed: false },
  { label: "12", y: 280, x: 224, inRed: false },
  { label: "10", y: 308, x: 234, inRed: false },
  { label: "8", y: 344, x: 247, inRed: true },
  { label: "6", y: 374, x: 253, inRed: true },
  { label: "4", y: 404, x: 261, inRed: true },
] as const;

function DesktopShipSvg({
  idPrefix,
  activeHold,
  onSelectHold,
}: {
  idPrefix: string;
  activeHold: HoldId;
  onSelectHold: (id: HoldId) => void;
}) {
  const topY = 114;
  const botY = 356;
  const wlY = 336;
  const keelY = 434;

  const holdOpacity = (id: HoldId) => (id === activeHold ? 1 : 0.78);

  return (
    <svg
      viewBox={`0 0 ${DESKTOP_VB_W} ${DESKTOP_VB_H}`}
      className="qd-ship-svg qd-ship-svg-desktop"
      role="img"
      aria-label="Naval cutaway drawing of a supply ship showing four stocked holds: frozen, chilled, dry, and paper and supplies."
    >
      <ShipDefs idPrefix={idPrefix} />

      {/* ===== ABOVE-DECK SUPERSTRUCTURE, CRANES, HATCH COAMINGS & MASTS ===== */}

      {/* Forward forecastle mast / stay, deck stanchion railings & anchor windlass */}
      <g stroke={INK} fill="none">
        {/* Forecastle deck safety stanchions & twin wire rails */}
        <path d="M98,66 Q340,82 612,92" strokeWidth="0.85" />
        <path d="M102,72 Q340,88 612,98" strokeWidth="0.7" />
        {Array.from({ length: 17 }, (_, i) => {
          const sx = 108 + i * 31;
          const sy = 67 + i * 1.5;
          return <line key={i} x1={sx} y1={sy} x2={sx} y2={sy + 12} strokeWidth="0.9" />;
        })}
        <line x1={420} y1={14} x2={420} y2={92} strokeWidth="2.3" />
        <line x1={402} y1={34} x2={438} y2={34} strokeWidth="1.4" />
        <circle cx={420} cy={12} r={2.2} fill={WHITE} strokeWidth="1.1" />
        <line x1={420} y1={18} x2={220} y2={82} strokeWidth="0.75" strokeOpacity="0.72" />
        <line x1={420} y1={24} x2={590} y2={98} strokeWidth="0.75" strokeOpacity="0.68" />
        {/* Anchor windlass, chain & deck bollards on forecastle */}
        <rect x={312} y={72} width={34} height={14} fill={PAPER} strokeWidth="1.4" />
        <circle cx={329} cy={79} r={5.2} fill={WHITE} strokeWidth="1.25" />
        <path d="M318,86 L312,148" strokeWidth="1.3" strokeDasharray="3 2" />
        <rect x={256} y={74} width={16} height={11} fill={WHITE} strokeWidth="1.2" />
        <rect x={252} y={71} width={24} height={3.5} fill={INK} stroke="none" />
      </g>

      {/* Deck cranes / derrick kingposts between holds */}
      {[1252, 2500].map((cx) => (
        <g key={cx} stroke={INK} fill="none">
          <rect x={cx - 8} y={36} width={16} height={68} fill={PAPER} strokeWidth="1.6" />
          <line x1={cx - 12} y1={42} x2={cx + 12} y2={42} strokeWidth="1.5" />
          {/* Left & right angled derrick booms */}
          <line x1={cx - 6} y1={72} x2={cx - 160} y2={20} strokeWidth="2.1" />
          <line x1={cx + 6} y1={72} x2={cx + 160} y2={24} strokeWidth="2.1" />
          {/* Wire rigging stays */}
          <line x1={cx - 4} y1={36} x2={cx - 160} y2={20} strokeWidth="0.8" />
          <line x1={cx + 4} y1={36} x2={cx + 160} y2={24} strokeWidth="0.8" />
          <line x1={cx - 160} y1={20} x2={cx - 160} y2={62} strokeWidth="0.75" strokeDasharray="3 2" />
          <line x1={cx + 160} y1={24} x2={cx + 160} y2={66} strokeWidth="0.75" strokeDasharray="3 2" />
          {/* Cowl ventilators flanking kingpost */}
          <path d={`M${cx - 26},104 L${cx - 26},84 C${cx - 26},76 ${cx - 38},76 ${cx - 38},84 L${cx - 34},88 L${cx - 34},104 Z`} fill={WHITE} strokeWidth="1.15" />
          <path d={`M${cx + 26},104 L${cx + 26},84 C${cx + 26},76 ${cx + 38},76 ${cx + 38},84 L${cx + 34},88 L${cx + 34},104 Z`} fill={WHITE} strokeWidth="1.15" />
        </g>
      ))}

      {/* Midship ventilator mast between Chilled and Dry */}
      <g stroke={INK} fill="none">
        <rect x={1870} y={56} width={12} height={48} fill={PAPER} strokeWidth="1.5" />
        <line x1={1862} y1={62} x2={1890} y2={62} strokeWidth="1.4" />
        <line x1={1876} y1={56} x2={1876} y2={22} strokeWidth="1.35" />
        <line x1={1876} y1={28} x2={1760} y2={98} strokeWidth="0.7" strokeOpacity="0.6" />
        <line x1={1876} y1={28} x2={1990} y2={98} strokeWidth="0.7" strokeOpacity="0.6" />
      </g>

      {/* Raised hatch coamings & folded pontoon covers over each of the 4 holds */}
      {HOLDS.map((hold) => {
        const [xStart, xEnd] = hold.desktopRange;
        const isActive = hold.id === activeHold;
        return (
          <g key={hold.id}>
            <rect x={xStart + 36} y={90} width={xEnd - xStart - 72} height={14} fill={PAPER} stroke={INK} strokeWidth="1.5" />
            {/* Folded hatch cover panels & cleats */}
            <rect x={xStart + 44} y={84} width={xEnd - xStart - 88} height={6} fill={isActive ? RED : ICE} stroke={INK} strokeWidth="1.15" />
            {Array.from({ length: 8 }, (_, i) => (
              <line
                key={i}
                x1={xStart + 74 + i * 62}
                y1={90}
                x2={xStart + 74 + i * 62}
                y2={104}
                stroke={INK}
                strokeWidth="0.9"
              />
            ))}
          </g>
        );
      })}

      {/* Aft Deckhouse / Wheelhouse / Funnel / Lifeboat (classic supply vessel, NO ship name or company mark) */}
      <g stroke={INK}>
        {/* Main aft accommodation tier */}
        <rect x={3156} y={58} width={356} height={46} fill={WHITE} strokeWidth="1.8" />
        <rect x={3466} y={60} width={44} height={42} fill={`url(#${idPrefix}-hatch-light)`} stroke="none" />
        {/* Second tier cabin */}
        <rect x={3188} y={32} width={274} height={26} fill={WHITE} strokeWidth="1.6" />
        {/* Navigation bridge / wheelhouse */}
        <path d="M3196,32 L3204,12 L3316,12 L3316,32 Z" fill={WHITE} strokeWidth="1.6" />
        {/* Bridge windows */}
        {[3212, 3234, 3256, 3278, 3296].map((wx) => (
          <rect key={wx} x={wx} y={16} width={14} height={9} fill={INK} fillOpacity="0.82" stroke="none" />
        ))}
        {/* Portholes along deckhouse */}
        {[3184, 3214, 3244, 3274, 3304, 3334, 3364, 3394, 3424, 3454, 3484].map((px) => (
          <circle key={px} cx={px} cy={78} r={4.2} fill={ICE} strokeWidth="1.15" />
        ))}
        {[3212, 3244, 3276, 3308, 3340, 3372, 3404, 3436].map((px) => (
          <circle key={px} cx={px} cy={45} r={3.6} fill={ICE} strokeWidth="1.05" />
        ))}
        {/* Raked funnel — crisp white, navy cap, single flat red band (no logo) */}
        <path d="M3362,32 L3374,6 L3434,6 L3426,32 Z" fill={WHITE} strokeWidth="1.8" />
        <path d="M3372,11 L3374,6 L3434,6 L3432,11 Z" fill={INK} stroke="none" />
        <path d="M3369,16 L3431,16 L3429,23 L3367,23 Z" fill={RED} stroke="none" />
        {/* Radar mast */}
        <line x1={3268} y1={12} x2={3268} y2={0} strokeWidth="1.6" />
        <line x1={3254} y1={4} x2={3282} y2={4} strokeWidth="1.3" />
        {/* Lifeboat slung on aft davits */}
        <path d="M3468,46 C3482,56 3534,56 3548,46 Z" fill={PAPER} strokeWidth="1.4" />
        <line x1={3478} y1={58} x2={3478} y2={38} strokeWidth="1.3" />
        <line x1={3538} y1={58} x2={3538} y2={38} strokeWidth="1.3" />
      </g>

      {/* ===== EXTERIOR BOW & STERN HULL PLATING (WHITE ABOVE WATERLINE, FLAT RED BELOW) ===== */}

      {/* BOW UPPER HULL (raked merchant bow sweeps past left edge on 1280 & 1536 while draft marks 4..20 sit flush on the stem!) */}
      <path
        d={`M96,78
            Q340,92 616,104
            L616,${wlY}
            L242,${wlY}
            C208,246 162,154 96,78 Z`}
        fill={WHITE}
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Bow hull flare shading hatching near stem & sheer */}
      <path
        d={`M96,78 C162,154 208,246 242,${wlY} L298,${wlY} C266,246 226,158 164,84 Z`}
        fill={`url(#${idPrefix}-hatch-light)`}
      />
      {/* Horizontal hull strake plate seams, vertical butt joints & rivet lines flush with bow stem */}
      {[
        { sy: 150, x1: 151 },
        { sy: 206, x1: 188 },
        { sy: 262, x1: 216 },
        { sy: 312, x1: 235 },
      ].map(({ sy, x1 }) => (
        <g key={sy}>
          <line x1={x1} y1={sy} x2={616} y2={sy} stroke={INK} strokeWidth="0.8" strokeOpacity="0.52" />
          {Array.from({ length: 12 }, (_, r) => (
            <circle key={r} cx={274 + r * 28} cy={sy - 3} r={1} fill={INK} fillOpacity="0.48" />
          ))}
        </g>
      ))}
      {/* Vertical riveted plate butt seams on bow hull */}
      {[368, 468, 560].map((vx, i) => (
        <line key={vx} x1={vx} y1={104 + i * 2} x2={vx} y2={wlY} stroke={INK} strokeWidth="0.65" strokeOpacity="0.34" strokeDasharray="4 2" />
      ))}
      {/* Classic geometric Plimsoll load-line disc near bow shoulder (no fake letters) */}
      <g transform="translate(556, 286)" stroke={INK} strokeWidth="1.4" fill="none">
        <circle cx={0} cy={0} r={9} />
        <line x1={-15} y1={0} x2={15} y2={0} />
      </g>
      {/* Forecastle portholes & bower anchor tucked in hawsepipe */}
      {[368, 408, 448, 488, 528, 568].map((px) => (
        <circle key={px} cx={px} cy={136} r={5} fill={ICE} stroke={INK} strokeWidth="1.35" />
      ))}
      <g transform="translate(310, 154)" stroke={INK} strokeWidth="1.5" fill={PAPER}>
        {/* Hawsepipe pocket & stockless bower anchor */}
        <ellipse cx={0} cy={0} rx={12} ry={7.5} fill={INK} fillOpacity="0.82" />
        <line x1={0} y1={4} x2={0} y2={36} strokeWidth="2.4" />
        <path d="M-16,24 C-14,42 14,42 16,24 L11,22 C8,32 -8,32 -11,22 Z" fill={WHITE} strokeWidth="1.5" />
        <path d="M-18,22 L-13,26 L-15,17 Z M18,22 L13,26 L15,17 Z" fill={INK} stroke="none" />
      </g>

      {/* BOW LOWER HULL BELOW WATERLINE (FLAT CRIMSON RED) */}
      <path
        d={`M242,${wlY}
            L616,${wlY}
            L616,${keelY}
            L298,${keelY}
            C270,${keelY} 252,418 250,398
            C248,380 250,364 242,${wlY} Z`}
        fill={RED}
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* DRAFT MARKS CLIMBING THE RAKED BOW STEM */}
      <g aria-hidden="true">
        {DRAFT_MARKS.map((m) => (
          <g key={m.label}>
            <line
              x1={m.x}
              y1={m.y}
              x2={m.x + 12}
              y2={m.y}
              stroke={m.inRed ? WHITE : INK}
              strokeWidth="1.35"
            />
            <text
              x={m.x + 16}
              y={m.y + 4}
              fill={m.inRed ? WHITE : INK}
              fontSize="11"
              fontWeight="600"
              fontFamily="var(--d-font-sans)"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {m.label}
            </text>
          </g>
        ))}
      </g>

      {/* STERN UPPER HULL (white paper above waterline y=336) */}
      <path
        d={`M3136,104
            L3718,96
            C3752,96 3768,128 3754,174
            C3736,232 3682,292 3628,${wlY}
            L3136,${wlY} Z`}
        fill={WHITE}
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d={`M3628,${wlY} C3682,292 3736,232 3754,174 C3762,148 3758,122 3746,108 L3688,108 C3692,162 3648,258 3580,${wlY} Z`}
        fill={`url(#${idPrefix}-hatch-light)`}
      />
      {/* Stern strake seams, butt joints, poop deck railings & portholes */}
      <g stroke={INK} fill="none">
        <line x1={3514} y1={88} x2={3716} y2={84} strokeWidth="0.85" />
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1={3524 + i * 26} y1={87} x2={3524 + i * 26} y2={98} strokeWidth="0.85" />
        ))}
      </g>
      {[156, 214, 272].map((sy) => (
        <g key={sy}>
          <line x1={3136} y1={sy} x2={3710 - (sy - 156) * 0.45} y2={sy} stroke={INK} strokeWidth="0.8" strokeOpacity="0.52" />
          {Array.from({ length: 14 }, (_, r) => (
            <circle key={r} cx={3170 + r * 32} cy={sy - 3} r={0.95} fill={INK} fillOpacity="0.45" />
          ))}
        </g>
      ))}
      {[3260, 3410, 3560].map((vx) => (
        <line key={vx} x1={vx} y1={104} x2={vx} y2={wlY} stroke={INK} strokeWidth="0.65" strokeOpacity="0.34" strokeDasharray="4 2" />
      ))}
      {[3184, 3230, 3276, 3322, 3368, 3414, 3460, 3506, 3552].map((px) => (
        <circle key={px} cx={px} cy={136} r={5} fill={ICE} stroke={INK} strokeWidth="1.35" />
      ))}

      {/* STERN LOWER HULL BELOW WATERLINE (FLAT CRIMSON RED) + RUDDER & PROPELLER */}
      <path
        d={`M3136,${wlY}
            L3628,${wlY}
            C3596,368 3558,392 3516,400
            L3492,400
            L3478,${keelY}
            L3136,${keelY} Z`}
        fill={RED}
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Stern aperture, 4-blade propeller & balanced rudder */}
      <path d="M3528,382 L3574,368 L3574,432 L3536,432 Z" fill={RED} stroke={INK} strokeWidth="2.1" />
      <line x1={3552} y1={350} x2={3552} y2={374} stroke={INK} strokeWidth="3" />
      <g transform="translate(3506, 398)" stroke={INK} strokeWidth="1.35" fill={PAPER}>
        <ellipse cx={0} cy={-16} rx={5.5} ry={14} transform="rotate(-12)" />
        <ellipse cx={0} cy={16} rx={5.5} ry={14} transform="rotate(-12)" />
        <ellipse cx={-10} cy={0} rx={10} ry={4.2} />
        <circle cx={0} cy={0} r={5.5} fill={INK} />
      </g>

      {/* ===== FOUR CUTAWAY HOLDS ===== */}
      <g style={{ opacity: holdOpacity("frozen"), cursor: "pointer" }} onClick={() => onSelectHold("frozen")}>
        <FrozenHoldCargo x0={640} w={600} topY={topY} botY={botY} idPrefix={idPrefix} />
      </g>
      <g style={{ opacity: holdOpacity("chilled"), cursor: "pointer" }} onClick={() => onSelectHold("chilled")}>
        <ChilledHoldCargo x0={1264} w={600} topY={topY} botY={botY} idPrefix={idPrefix} />
      </g>
      <g style={{ opacity: holdOpacity("dry"), cursor: "pointer" }} onClick={() => onSelectHold("dry")}>
        <DryHoldCargo x0={1888} w={600} topY={topY} botY={botY} idPrefix={idPrefix} />
      </g>
      <g style={{ opacity: holdOpacity("paper"), cursor: "pointer" }} onClick={() => onSelectHold("paper")}>
        <PaperHoldCargo x0={2512} w={600} topY={topY} botY={botY} idPrefix={idPrefix} />
      </g>

      {/* ===== DOUBLE-WALLED RIVETED WATERTIGHT BULKHEADS ===== */}
      <WatertightBulkhead x={616} topY={104} bottomY={botY} idPrefix={idPrefix} />
      <WatertightBulkhead x={1240} topY={104} bottomY={botY} idPrefix={idPrefix} />
      <WatertightBulkhead x={1864} topY={104} bottomY={botY} idPrefix={idPrefix} />
      <WatertightBulkhead x={2488} topY={104} bottomY={botY} idPrefix={idPrefix} />
      <WatertightBulkhead x={3112} topY={104} bottomY={botY} idPrefix={idPrefix} />

      {/* Main continuous weather-deck steel girder over the cutaway */}
      <rect x={616} y={104} width={2520} height={10} fill={PAPER} stroke={INK} strokeWidth="2.1" />
      {Array.from({ length: 62 }, (_, i) => (
        <circle key={i} cx={636 + i * 40} cy={109} r={1.05} fill={INK} />
      ))}

      {/* ===== DOUBLE BOTTOM & CONTINUOUS FLAT CRIMSON LOWER HULL ACROSS CUTAWAY ===== */}
      {/* Steel tank top girder with naval lightening holes strictly inside cutaway [616..3136] */}
      <rect x={616} y={botY} width={2520} height={16} fill={PAPER} stroke={INK} strokeWidth="2.1" />
      {Array.from({ length: 41 }, (_, i) => (
        <g key={i}>
          <line x1={646 + i * 60} y1={botY} x2={646 + i * 60} y2={botY + 16} stroke={INK} strokeWidth="1" />
          <ellipse cx={676 + i * 60} cy={botY + 8} rx={11} ry={4.2} fill={ICE} stroke={INK} strokeWidth="0.95" />
        </g>
      ))}
      {/* Continuous solid flat crimson red anti-fouling lower bilge & keel */}
      <rect x={616} y={botY + 16} width={2520} height={keelY - (botY + 16)} fill={RED} stroke={INK} strokeWidth="2.4" />
      {/* Subtle structural frame ticks etched lightly across top of crimson bilge */}
      {Array.from({ length: 41 }, (_, i) => (
        <line key={i} x1={646 + i * 60} y1={botY + 17} x2={646 + i * 60} y2={botY + 28} stroke={WHITE} strokeWidth="0.8" strokeOpacity="0.35" />
      ))}

      {/* Active hold drafting bracket directly beneath the keel */}
      {HOLDS.map((hold) => {
        if (hold.id !== activeHold) return null;
        const [xStart, xEnd] = hold.desktopRange;
        return (
          <g key={hold.id} aria-hidden="true">
            <line x1={xStart} y1={keelY + 10} x2={xEnd} y2={keelY + 10} stroke={INK} strokeWidth="2.4" />
            <line x1={xStart} y1={keelY + 4} x2={xStart} y2={keelY + 14} stroke={INK} strokeWidth="2.4" />
            <line x1={xEnd} y1={keelY + 4} x2={xEnd} y2={keelY + 14} stroke={INK} strokeWidth="2.4" />
            <polygon points={`${hold.desktopCenterX - 7},${keelY + 10} ${hold.desktopCenterX + 7},${keelY + 10} ${hold.desktopCenterX},${keelY + 20}`} fill={RED} />
          </g>
        );
      })}

      {/* Delicate naval waterline wave marks extending to both edges */}
      <g stroke={INK} strokeOpacity="0.48" fill="none">
        <line x1={0} y1={wlY} x2={240} y2={wlY} strokeWidth="1.25" />
        <line x1={3630} y1={wlY} x2={DESKTOP_VB_W} y2={wlY} strokeWidth="1.25" />
        <path d="M12,349 Q52,344 92,349 T172,349 T236,349" strokeWidth="0.85" />
        <path d="M128,361 Q158,358 188,361 T244,361" strokeWidth="0.7" strokeOpacity="0.35" />
        <path d="M3644,348 Q3684,344 3724,348 T3820,348" strokeWidth="0.85" />
        <line x1={0} y1={keelY + 26} x2={DESKTOP_VB_W} y2={keelY + 26} strokeWidth="0.7" strokeOpacity="0.25" />
      </g>
    </svg>
  );
}

function PhoneShipSvg({
  idPrefix,
  activeHold,
  onSelectHold,
}: {
  idPrefix: string;
  activeHold: HoldId;
  onSelectHold: (id: HoldId) => void;
}) {
  const topY = 72;
  const botY = 320;
  const wlY = 304;
  const keelY = 398;

  const holdOpacity = (id: HoldId) => (id === activeHold ? 1 : 0.8);

  return (
    <svg
      viewBox={`0 14 ${PHONE_VB_W} ${PHONE_VB_H - 18}`}
      className="qd-ship-svg qd-ship-svg-phone"
      role="img"
      aria-label="Naval cutaway drawing of a supply ship showing one hold at a time with the next hold visible at the edge."
    >
      <ShipDefs idPrefix={idPrefix} />

      {/* Hatches & compact deck fittings above each hold */}
      {HOLDS.map((hold) => {
        const [xStart, xEnd] = hold.phoneRange;
        const isActive = hold.id === activeHold;
        return (
          <g key={hold.id}>
            <rect x={xStart + 26} y={50} width={xEnd - xStart - 52} height={12} fill={PAPER} stroke={INK} strokeWidth="1.5" />
            <rect x={xStart + 34} y={44} width={xEnd - xStart - 68} height={6} fill={isActive ? RED : ICE} stroke={INK} strokeWidth="1.15" />
            {Array.from({ length: 6 }, (_, i) => (
              <line key={i} x1={xStart + 58 + i * 56} y1={50} x2={xStart + 58 + i * 56} y2={62} stroke={INK} strokeWidth="0.9" />
            ))}
          </g>
        );
      })}

      {/* Deck cranes between holds */}
      {[592, 1440].map((cx) => (
        <g key={cx} stroke={INK} fill="none">
          <rect x={cx - 7} y={12} width={14} height={50} fill={PAPER} strokeWidth="1.5" />
          <line x1={cx - 5} y1={34} x2={cx - 94} y2={6} strokeWidth="1.9" />
          <line x1={cx + 5} y1={34} x2={cx + 94} y2={8} strokeWidth="1.9" />
          <line x1={cx - 3} y1={14} x2={cx - 94} y2={6} strokeWidth="0.75" />
          <line x1={cx + 3} y1={14} x2={cx + 94} y2={8} strokeWidth="0.75" />
        </g>
      ))}

      {/* Bow snippet on left (raked stem + draft marks + red forefoot) */}
      <path d={`M0,54 L156,62 L156,${wlY} L40,${wlY} C26,222 14,136 0,54 Z`} fill={WHITE} stroke={INK} strokeWidth="2.3" />
      <path d={`M40,${wlY} L156,${wlY} L156,${keelY} L72,${keelY} C52,${keelY} 44,370 40,${wlY} Z`} fill={RED} stroke={INK} strokeWidth="2.3" />
      {[124, 174, 224, 274].map((sy) => (
        <line key={sy} x1={18} y1={sy} x2={156} y2={sy} stroke={INK} strokeWidth="0.75" strokeOpacity="0.45" />
      ))}
      <circle cx={110} cy={104} r={5} fill={ICE} stroke={INK} strokeWidth="1.3" />
      {/* Bold draft mark ticks along bow stem */}
      {[140, 178, 216, 254, 292, 330, 368].map((dy, idx) => (
        <line key={dy} x1={30 + idx * 5} y1={dy} x2={46 + idx * 5} y2={dy} stroke={dy > wlY ? WHITE : INK} strokeWidth="1.5" />
      ))}

      {/* Stern snippet on right (aft hull + riveted strakes + deckhouse + lifeboat davit + crimson counter) */}
      <rect x={1884} y={26} width={156} height={36} fill={WHITE} stroke={INK} strokeWidth="1.8" />
      <rect x={1986} y={28} width={54} height={32} fill={`url(#${idPrefix}-hatch-light)`} />
      {[1908, 1940, 1972, 2004].map((px) => (
        <circle key={px} cx={px} cy={44} r={4.2} fill={ICE} stroke={INK} strokeWidth="1.15" />
      ))}
      <path d={`M1876,62 L2044,58 L2044,${wlY} L1876,${wlY} Z`} fill={WHITE} stroke={INK} strokeWidth="2.3" />
      {[138, 192, 246, 286].map((sy) => (
        <g key={sy}>
          <line x1={1876} y1={sy} x2={2040} y2={sy} stroke={INK} strokeWidth="0.8" strokeOpacity="0.48" />
          {[1898, 1930, 1962, 1994, 2026].map((rx) => (
            <circle key={rx} cx={rx} cy={sy - 3} r={0.95} fill={INK} fillOpacity="0.45" />
          ))}
        </g>
      ))}
      <line x1={1964} y1={62} x2={1964} y2={wlY} stroke={INK} strokeWidth="0.65" strokeOpacity="0.34" strokeDasharray="4 2" />
      <path d={`M1876,${wlY} L2044,${wlY} L2018,${keelY} L1876,${keelY} Z`} fill={RED} stroke={INK} strokeWidth="2.3" />
      {[1908, 1950, 1992].map((px) => (
        <circle key={px} cx={px} cy={100} r={5} fill={ICE} stroke={INK} strokeWidth="1.35" />
      ))}

      {/* Four tall phone holds */}
      <g style={{ opacity: holdOpacity("frozen") }} onClick={() => onSelectHold("frozen")}>
        <FrozenHoldCargo x0={180} w={400} topY={topY} botY={botY} idPrefix={idPrefix} compact />
      </g>
      <g style={{ opacity: holdOpacity("chilled") }} onClick={() => onSelectHold("chilled")}>
        <ChilledHoldCargo x0={604} w={400} topY={topY} botY={botY} idPrefix={idPrefix} compact />
      </g>
      <g style={{ opacity: holdOpacity("dry") }} onClick={() => onSelectHold("dry")}>
        <DryHoldCargo x0={1028} w={400} topY={topY} botY={botY} idPrefix={idPrefix} compact />
      </g>
      <g style={{ opacity: holdOpacity("paper") }} onClick={() => onSelectHold("paper")}>
        <PaperHoldCargo x0={1452} w={400} topY={topY} botY={botY} idPrefix={idPrefix} compact />
      </g>

      {/* Riveted bulkheads */}
      <WatertightBulkhead x={156} topY={62} bottomY={botY} idPrefix={idPrefix} />
      <WatertightBulkhead x={580} topY={62} bottomY={botY} idPrefix={idPrefix} />
      <WatertightBulkhead x={1004} topY={62} bottomY={botY} idPrefix={idPrefix} />
      <WatertightBulkhead x={1428} topY={62} bottomY={botY} idPrefix={idPrefix} />
      <WatertightBulkhead x={1852} topY={62} bottomY={botY} idPrefix={idPrefix} />

      {/* Weather deck girder */}
      <rect x={156} y={62} width={1720} height={10} fill={PAPER} stroke={INK} strokeWidth="2.1" />
      {Array.from({ length: 42 }, (_, i) => (
        <circle key={i} cx={176 + i * 40} cy={67} r={1.05} fill={INK} />
      ))}

      {/* Double bottom tank top + flat crimson lower hull */}
      <rect x={156} y={botY} width={1720} height={16} fill={PAPER} stroke={INK} strokeWidth="2.1" />
      {Array.from({ length: 28 }, (_, i) => (
        <g key={i}>
          <line x1={186 + i * 60} y1={botY} x2={186 + i * 60} y2={botY + 16} stroke={INK} strokeWidth="1" />
          <ellipse cx={216 + i * 60} cy={botY + 8} rx={11} ry={4.2} fill={ICE} stroke={INK} strokeWidth="0.95" />
        </g>
      ))}
      <rect x={156} y={botY + 16} width={1720} height={keelY - (botY + 16)} fill={RED} stroke={INK} strokeWidth="2.3" />
      {Array.from({ length: 28 }, (_, i) => (
        <line key={i} x1={186 + i * 60} y1={botY + 17} x2={186 + i * 60} y2={botY + 28} stroke={WHITE} strokeWidth="0.8" strokeOpacity="0.35" />
      ))}

      {/* Active hold bracket below keel */}
      {HOLDS.map((hold) => {
        if (hold.id !== activeHold) return null;
        const [xStart, xEnd] = hold.phoneRange;
        const cx = (xStart + xEnd) / 2;
        return (
          <g key={hold.id} aria-hidden="true">
            <line x1={xStart} y1={keelY + 8} x2={xEnd} y2={keelY + 8} stroke={INK} strokeWidth="2.4" />
            <line x1={xStart} y1={keelY + 3} x2={xStart} y2={keelY + 12} stroke={INK} strokeWidth="2.4" />
            <line x1={xEnd} y1={keelY + 3} x2={xEnd} y2={keelY + 12} stroke={INK} strokeWidth="2.4" />
            <polygon points={`${cx - 6},${keelY + 8} ${cx + 6},${keelY + 8} ${cx},${keelY + 17}`} fill={RED} />
          </g>
        );
      })}
    </svg>
  );
}

export function ShipCutaway({ activeHold, onSelectHold, onAskHold }: ShipCutawayProps) {
  const idPrefix = useId().replace(/:/g, "");
  const viewportRef = useRef<HTMLDivElement>(null);
  const [vw, setVw] = useState<number>(() => (typeof window !== "undefined" ? window.innerWidth : 1280));
  const [dragDx, setDragDx] = useState(0);
  const [dragging, setDragging] = useState(false);

  const dragState = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lockedAxis: "none" | "x" | "y";
    dx: number;
  } | null>(null);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => setVw(el.clientWidth || window.innerWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const isPhone = vw < 768;

  // Compute exact rendered SVG pixel width and snap translateX for each hold
  const layout = useMemo(() => {
    if (isPhone) {
      // On phone, one hold (400 SVG units) fills ~74% of viewport width so ~65–75px of the NEXT hold is visibly cut off on the right!
      const holdPx = Math.round(vw * 0.74);
      const scale = holdPx / 400;
      const svgW = Math.round(PHONE_VB_W * scale);
      const svgH = Math.round((PHONE_VB_H - 18) * scale);
      const leftPad = Math.round(vw * 0.045);
      const snapFor = (hold: HoldDefinition) => {
        const raw = leftPad - hold.phoneRange[0] * scale;
        const minX = vw - svgW;
        return Math.max(minX, Math.min(0, raw));
      };
      return { svgW, svgH, scale, snapFor };
    }
    // On desktop, give the ship bigger monumental height (saved vertical room from side-by-side header!)
    // while keeping the active hold readout and crimson Ask button 100% cleanly above the fold on 1280x800 and 1536x900!
    const targetH = Math.min(448, Math.max(376, Math.round(vw * 0.292)));
    const scale = targetH / DESKTOP_VB_H;
    const svgW = Math.round(DESKTOP_VB_W * scale);
    const svgH = targetH;
    const snapFor = (hold: HoldDefinition) => {
      const raw = vw / 2 - hold.desktopCenterX * scale;
      const minX = vw - svgW;
      return Math.max(minX, Math.min(0, raw));
    };
    return { svgW, svgH, scale, snapFor };
  }, [isPhone, vw]);

  const currentHoldObj = HOLD_BY_ID[activeHold];
  const baseTranslate = layout.snapFor(currentHoldObj);
  const clampedLiveTranslate = useMemo(() => {
    const minX = vw - layout.svgW;
    const raw = baseTranslate + dragDx;
    if (raw > 0) return raw * 0.25;
    if (raw < minX) return minX + (raw - minX) * 0.25;
    return raw;
  }, [baseTranslate, dragDx, layout.svgW, vw]);

  const stepHold = useCallback(
    (delta: number) => {
      const idx = HOLDS.findIndex((h) => h.id === activeHold);
      const nextIdx = Math.max(0, Math.min(HOLDS.length - 1, idx + delta));
      const target = HOLDS[nextIdx];
      if (target) onSelectHold(target.id);
    },
    [activeHold, onSelectHold],
  );

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragState.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lockedAxis: "none",
      dx: 0,
    };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const st = dragState.current;
    if (!st || st.pointerId !== e.pointerId) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;

    if (st.lockedAxis === "none") {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.15) {
        st.lockedAxis = "y";
        return;
      }
      st.lockedAxis = "x";
      setDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore if pointer already released
      }
    }

    if (st.lockedAxis === "x") {
      st.dx = dx;
      setDragDx(dx);
    }
  }

  function finishDrag(e: React.PointerEvent<HTMLDivElement>) {
    const st = dragState.current;
    if (!st || st.pointerId !== e.pointerId) return;
    dragState.current = null;
    const finalDx = st.dx;
    setDragging(false);
    setDragDx(0);

    if (st.lockedAxis !== "x") return;

    // Pick nearest hold based on release position (or quick flick > 48px)
    const threshold = isPhone ? 42 : 56;
    if (Math.abs(finalDx) >= threshold) {
      const targetTx = baseTranslate + finalDx;
      // Find closest snap point in the direction of the drag
      let best = currentHoldObj;
      let bestDist = Infinity;
      for (const hold of HOLDS) {
        const d = Math.abs(layout.snapFor(hold) - targetTx);
        if (d < bestDist) {
          bestDist = d;
          best = hold;
        }
      }
      if (best.id === currentHoldObj.id) {
        stepHold(finalDx < 0 ? 1 : -1);
      } else {
        onSelectHold(best.id);
      }
    }
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      stepHold(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepHold(-1);
    } else if (e.key === "Home") {
      e.preventDefault();
      onSelectHold(HOLDS[0].id);
    } else if (e.key === "End") {
      e.preventDefault();
      onSelectHold(HOLDS[3].id);
    }
  }

  return (
    <section className="qd-hero-band" aria-label="Four holds cutaway">
      {/* Headline and four plain hold buttons sit in clear open space above the drawing */}
      <div className="qd-wrap qd-hero-head">
        <div className="qd-hero-title-col">
          <h1 className="qd-h1">Four holds for Guam’s kitchens.</h1>
        </div>

        <div className="qd-hero-controls-col">
          <p className="qd-hero-lede">
            Wholesale food and kitchen supplies out of Harmon. Slide along the hull or pick a hold to ask what’s available this week.
          </p>
          <div className="qd-hold-bar" role="tablist" aria-label="Select a cargo hold" onKeyDown={onKeyDown}>
            {HOLDS.map((hold) => {
              const active = hold.id === activeHold;
              return (
                <button
                  key={hold.id}
                  type="button"
                  role="tab"
                  id={`tab-${hold.id}`}
                  aria-selected={active}
                  aria-controls="qd-hold-panel"
                  tabIndex={active ? 0 : -1}
                  className="qd-hold-btn"
                  data-active={active ? "true" : "false"}
                  onClick={() => onSelectHold(hold.id)}
                >
                  <span className="qd-hold-btn-full">{hold.name}</span>
                  <span className="qd-hold-btn-short">{hold.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full-bleed edge-to-edge cutaway supply ship stage */}
      <div
        ref={viewportRef}
        className="qd-ship-stage"
        data-dragging={dragging ? "true" : "false"}
        tabIndex={0}
        role="region"
        aria-roledescription="interactive hull diagram"
        aria-label={`Supply ship cutaway showing ${currentHoldObj.name} hold. Use left and right arrow keys or drag sideways to inspect all four holds.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onKeyDown={onKeyDown}
      >
        <div
          className="qd-ship-track"
          style={{
            width: `${layout.svgW}px`,
            height: `${layout.svgH}px`,
            transform: `translate3d(${clampedLiveTranslate}px, 0, 0)`,
          }}
        >
          {isPhone ? (
            <PhoneShipSvg idPrefix={`${idPrefix}-m`} activeHold={activeHold} onSelectHold={onSelectHold} />
          ) : (
            <DesktopShipSvg idPrefix={`${idPrefix}-d`} activeHold={activeHold} onSelectHold={onSelectHold} />
          )}
        </div>
      </div>

      {/* Active hold readout: large hold name, one sentence, one Ask button — sitting directly on the page */}
      <div id="qd-hold-panel" role="tabpanel" aria-labelledby={`tab-${currentHoldObj.id}`} className="qd-wrap qd-hold-readout">
        <div className="qd-hold-readout-copy">
          <h2 className="qd-hold-title">{currentHoldObj.name}</h2>
          <p className="qd-hold-sentence">{currentHoldObj.summary}</p>
        </div>
        <div className="qd-hold-readout-action">
          <button type="button" className="qd-btn qd-btn-primary" onClick={() => onAskHold(currentHoldObj)}>
            {currentHoldObj.askLabel}
          </button>
        </div>
      </div>
    </section>
  );
}
