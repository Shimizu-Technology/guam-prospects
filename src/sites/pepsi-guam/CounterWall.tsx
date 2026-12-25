import { useRef, useState, type PointerEvent } from "react";
import { Link } from "react-router";
import {
  CO2_UNIT,
  COUNTER_VALVES,
  PHONE_VALVES,
  PRODUCTS,
  type CounterValve,
  type ProductLine,
} from "./data";

export type CounterSide = "front" | "behind";
export type CounterSelection = CounterValve["id"] | "co2";

interface CounterWallProps {
  side: CounterSide;
  selectedId: CounterSelection;
  onSelect: (id: CounterSelection) => void;
  onToggleSide: (side: CounterSide) => void;
  onAskProduct: (product: ProductLine) => void;
  headingFront?: { line1: string; line2: string; sub: string };
  headingBehind?: { line1: string; line2: string; sub: string };
}

/* Desktop coordinate system: viewBox 0 0 1440 490
   Six nozzles + six aligned BIB boxes at the EXACT same X columns, plus right bay (ice chute front / CO2 tank behind). */
const DESKTOP_X = [145, 335, 525, 715, 905, 1095] as const;
const DESKTOP_CO2_X = 1300;

/* Phone coordinate system: viewBox 0 0 390 420 (front) and 0 0 390 440 (behind)
   Three large, touchable nozzles mapped 1-to-1 to three large BIB boxes behind, plus CO2 cylinder bay below. */
const PHONE_X = [72, 195, 318] as const;

function findProductFor(selection: CounterSelection): ProductLine | undefined {
  if (selection === "co2") {
    return PRODUCTS.find((p) => p.id === CO2_UNIT.productId);
  }
  const valve = COUNTER_VALVES.find((v) => v.id === selection);
  return valve ? PRODUCTS.find((p) => p.id === valve.productId) : undefined;
}

export function CounterWall({
  side,
  selectedId,
  onSelect,
  onToggleSide,
  onAskProduct,
  headingFront = {
    line1: "Pour in front.",
    line2: "Boxes and gas behind.",
    sub: "Fountain syrups, CO2, Harmon-bottled drinks, and cooler cases on Guam — including Dr Pepper.",
  },
  headingBehind = {
    line1: "Behind the counter.",
    line2: "Syrup, hoses & CO2.",
    sub: "Every 5-gallon bag-in-box lines up with its nozzle in front. Tap a box or the CO2 tank to ask.",
  },
}: CounterWallProps) {
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const [dragTilt, setDragTilt] = useState(0);

  // Resolve active valve for desktop (any of 6) and phone (one of the 3 featured)
  const desktopValveIdx = COUNTER_VALVES.findIndex((v) => v.id === selectedId);
  const activeDesktopValve = COUNTER_VALVES[desktopValveIdx >= 0 ? desktopValveIdx : 2]!;
  const desktopPourX = DESKTOP_X[desktopValveIdx >= 0 ? desktopValveIdx : 2]!;

  const phoneValveIdx = PHONE_VALVES.findIndex((v) => v.id === selectedId);
  const activePhoneValve = PHONE_VALVES[phoneValveIdx >= 0 ? phoneValveIdx : 1]!;
  const phonePourX = PHONE_X[phoneValveIdx >= 0 ? phoneValveIdx : 1]!;

  // Behind-the-counter active callout data
  const isCo2Selected = selectedId === "co2";
  const selectedValveDesktop = COUNTER_VALVES.find((v) => v.id === selectedId) ?? COUNTER_VALVES[2]!;
  const selectedValvePhone = PHONE_VALVES.find((v) => v.id === selectedId) ?? PHONE_VALVES[1]!;

  const desktopBehindProduct = findProductFor(selectedId);
  const phoneBehindSelection: CounterSelection =
    isCo2Selected || PHONE_VALVES.some((v) => v.id === selectedId) ? selectedId : "v3";
  const phoneBehindProduct = findProductFor(phoneBehindSelection);

  const rawTargetPct = isCo2Selected
    ? (DESKTOP_CO2_X / 1440) * 100
    : ((DESKTOP_X[desktopValveIdx >= 0 ? desktopValveIdx : 2]!) / 1440) * 100;
  const desktopPopoverLeftPct = Math.min(84, Math.max(16, rawTargetPct));
  // Keep pointer arrow aimed squarely at the tapped box/tank even when callout is edge-clamped
  const desktopArrowOffsetPx = Math.round(((rawTargetPct - desktopPopoverLeftPct) / 100) * 1280);

  const phonePopoverAlign =
    phoneBehindSelection === "co2"
      ? "co2"
      : phoneValveIdx === 0
        ? "left"
        : phoneValveIdx === 2
          ? "right"
          : "center";

  function handlePointerDown(e: PointerEvent<HTMLElement>) {
    // Do not hijack button clicks or links
    if ((e.target as HTMLElement).closest("button, a")) return;
    dragStart.current = { x: e.clientX, y: e.clientY };
  }

  function handlePointerMove(e: PointerEvent<HTMLElement>) {
    if (!dragStart.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 14) {
      dragStart.current = null;
      setDragTilt(0);
      return;
    }
    if (Math.abs(dx) > 12) {
      setDragTilt(Math.max(-10, Math.min(10, dx / 16)));
    }
  }

  function handlePointerUp(e: PointerEvent<HTMLElement>) {
    if (!dragStart.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    dragStart.current = null;
    setDragTilt(0);
    if (Math.abs(dx) >= 62 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      onToggleSide(side === "front" ? "behind" : "front");
    }
  }

  const isBehind = side === "behind";
  const activeHeading = isBehind ? headingBehind : headingFront;

  return (
    <section
      className="pg-room"
      data-side={side}
      aria-labelledby="pg-counter-heading"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragStart.current = null;
        setDragTilt(0);
      }}
    >
      {/* Upper clear space in the room: big architectural headline + integrated physical wall switch */}
      <div className="pg-room-top">
        <div className="pg-room-top-inner">
          <div className="pg-room-headline">
            <h1 id="pg-counter-heading" className="pg-room-h1">
              <span>{activeHeading.line1}</span>
              <span className="pg-room-h1-accent">{activeHeading.line2}</span>
            </h1>
            <p className="pg-room-sub">{activeHeading.sub}</p>
          </div>

          {/* Physical riveted stainless wall switch mounted right into the scene */}
          <div className="pg-switch-plate">
            <span className="pg-screw pg-screw-tl" aria-hidden="true" />
            <span className="pg-screw pg-screw-tr" aria-hidden="true" />
            <span className="pg-screw pg-screw-bl" aria-hidden="true" />
            <span className="pg-screw pg-screw-br" aria-hidden="true" />
            <button
              type="button"
              className="pg-wall-lever"
              aria-pressed={isBehind}
              onClick={() => onToggleSide(isBehind ? "front" : "behind")}
            >
              <span className="pg-lever-track" aria-hidden="true">
                <span className="pg-lever-knob" />
              </span>
              <span className="pg-lever-text">
                <span className="pg-lever-action">
                  {isBehind ? "Back to the front" : "Go behind the counter"}
                </span>
                <span className="pg-lever-hint">
                  {isBehind ? "See the fountain nozzles" : "See the boxes, hoses & CO2"}
                </span>
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ================= 3D ROOM-TURN COUNTER STAGE (FULL BLEED) ================= */}
      <div
        className="pg-turn-perspective"
        style={
          dragTilt !== 0
            ? { ["--pg-drag-tilt" as string]: `${dragTilt}deg` }
            : undefined
        }
      >
        <div className="pg-turn-wall" data-side={side}>
          {/* ==================== FRONT FACE: BRIGHT STAINLESS COUNTER ==================== */}
          <div
            className="pg-face pg-face-front"
            aria-hidden={isBehind}
            {...(isBehind ? { inert: true } : {})}
          >
            {/* -------- DESKTOP FRONT (6 BIG NOZZLES + BIG CUP + ICE CHUTE) -------- */}
            <div className="pg-counter-desktop">
              <div className="pg-desktop-canvas">
                <svg
                  className="pg-counter-svg"
                  viewBox="0 0 1440 490"
                  aria-hidden="true"
                >
                  <defs>
                    {/* Crisp daylight brushed 304 stainless steel */}
                    <linearGradient id="pg-df-steel-h" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#BAC7D8" />
                      <stop offset="8%" stopColor="#E6EEF7" />
                      <stop offset="16%" stopColor="#FFFFFF" />
                      <stop offset="28%" stopColor="#CFD9E7" />
                      <stop offset="44%" stopColor="#F5F8FC" />
                      <stop offset="56%" stopColor="#D7E1EE" />
                      <stop offset="72%" stopColor="#BCC9DA" />
                      <stop offset="84%" stopColor="#F7FAFE" />
                      <stop offset="93%" stopColor="#D3DEEC" />
                      <stop offset="100%" stopColor="#B0BFD2" />
                    </linearGradient>

                    <linearGradient id="pg-df-canopy-lip" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="30%" stopColor="#DFE8F2" />
                      <stop offset="78%" stopColor="#A9B8CC" />
                      <stop offset="100%" stopColor="#7C8DA5" />
                    </linearGradient>

                    <linearGradient id="pg-df-splash" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#CBD6E4" />
                      <stop offset="14%" stopColor="#E5ECF5" />
                      <stop offset="55%" stopColor="#F1F5FA" />
                      <stop offset="90%" stopColor="#DAE3EE" />
                      <stop offset="100%" stopColor="#B9C6D7" />
                    </linearGradient>

                    <linearGradient id="pg-df-chrome" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#5D6B7E" />
                      <stop offset="18%" stopColor="#E3ECF7" />
                      <stop offset="36%" stopColor="#FFFFFF" />
                      <stop offset="60%" stopColor="#8E9DB3" />
                      <stop offset="82%" stopColor="#D8E3F0" />
                      <stop offset="100%" stopColor="#495567" />
                    </linearGradient>

                    <linearGradient id="pg-df-housing" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#263145" />
                      <stop offset="22%" stopColor="#445572" />
                      <stop offset="52%" stopColor="#2A364B" />
                      <stop offset="84%" stopColor="#3B4B66" />
                      <stop offset="100%" stopColor="#1B2333" />
                    </linearGradient>

                    <linearGradient id="pg-df-drip-top" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#B5C2D4" />
                      <stop offset="24%" stopColor="#EEF4FA" />
                      <stop offset="50%" stopColor="#CBD6E4" />
                      <stop offset="78%" stopColor="#F6F9FD" />
                      <stop offset="100%" stopColor="#A8B6CA" />
                    </linearGradient>

                    <linearGradient id="pg-df-counter" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="18%" stopColor="#EEF3F8" />
                      <stop offset="85%" stopColor="#DCE4EE" />
                      <stop offset="100%" stopColor="#C1CDDC" />
                    </linearGradient>

                    <linearGradient id="pg-df-liquid" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor={activeDesktopValve.liquid} />
                      <stop offset="32%" stopColor={activeDesktopValve.liquidHighlight} />
                      <stop offset="65%" stopColor={activeDesktopValve.liquidMid} />
                      <stop offset="100%" stopColor={activeDesktopValve.liquid} />
                    </linearGradient>

                    <linearGradient id="pg-df-cup-glass" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
                      <stop offset="18%" stopColor="#E6F3FF" stopOpacity="0.18" />
                      <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.06" />
                      <stop offset="82%" stopColor="#DCEEFF" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.7" />
                    </linearGradient>

                    <radialGradient id="pg-df-flavor-wash" cx="50%" cy="32%" r="58%">
                      <stop offset="0%" stopColor={activeDesktopValve.accent} stopOpacity="0.24" />
                      <stop offset="65%" stopColor={activeDesktopValve.accent} stopOpacity="0.06" />
                      <stop offset="100%" stopColor={activeDesktopValve.accent} stopOpacity="0" />
                    </radialGradient>

                    <radialGradient id="pg-df-cup-caustic" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor={activeDesktopValve.liquidHighlight} stopOpacity="0.45" />
                      <stop offset="100%" stopColor={activeDesktopValve.liquidHighlight} stopOpacity="0" />
                    </radialGradient>

                    <filter id="pg-df-shadow" x="-12%" y="-12%" width="124%" height="130%">
                      <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#182742" floodOpacity="0.22" />
                    </filter>

                    <clipPath id="pg-df-cup-clip">
                      <path
                        d={`M ${desktopPourX - 50} 288 L ${desktopPourX + 50} 288 L ${desktopPourX + 38} 418 Q ${desktopPourX} 427 ${desktopPourX - 38} 418 Z`}
                      />
                    </clipPath>
                  </defs>

                  {/* Full-bleed brushed stainless backsplash with architectural depth */}
                  <rect x="0" y="0" width="1440" height="410" fill="url(#pg-df-splash)" />
                  {/* Subtle recessed dark chrome top reveal directly under canopy */}
                  <rect x="0" y="24" width="1440" height="22" fill="#182742" opacity="0.12" />
                  {/* Subtle vertical steel grain lines */}
                  {Array.from({ length: 48 }).map((_, i) => (
                    <line
                      key={i}
                      x1={15 + i * 30}
                      y1="26"
                      x2={15 + i * 30}
                      y2="405"
                      stroke="#FFFFFF"
                      strokeOpacity={i % 4 === 0 ? 0.62 : 0.24}
                      strokeWidth="1.2"
                    />
                  ))}

                  {/* Diagonal window-light specular sweep across the brushed stainless */}
                  <polygon points="150,24 410,24 220,405 -10,405" fill="#FFFFFF" opacity="0.32" />
                  <polygon points="445,24 505,24 315,405 260,405" fill="#FFFFFF" opacity="0.18" />
                  <polygon points="940,24 1140,24 965,405 780,405" fill="#FFFFFF" opacity="0.22" />
                  {/* Lower stainless base bounce */}
                  <rect x="0" y="382" width="1440" height="22" fill="#9AA9BE" opacity="0.22" />

                  {/* Colored light bounce on steel behind active pouring nozzle */}
                  <ellipse cx={desktopPourX} cy="215" rx="140" ry="150" fill="url(#pg-df-flavor-wash)" />

                  {/* Heavy stainless fountain canopy overhang */}
                  <rect x="0" y="0" width="1440" height="24" fill="url(#pg-df-canopy-lip)" />
                  <line x1="0" y1="2" x2="1440" y2="2" stroke="#FFFFFF" strokeWidth="2" opacity="0.9" />
                  <rect x="0" y="24" width="1440" height="10" fill="#182742" opacity="0.14" />

                  {/* Recessed stainless mounting bar */}
                  <rect x="34" y="34" width="1372" height="10" rx="2" fill="#92A2B8" opacity="0.45" />

                  {/* ================= SIX LARGE COMMERCIAL POST-MIX VALVES ================= */}
                  {COUNTER_VALVES.map((valve, idx) => {
                    const cx = DESKTOP_X[idx]!;
                    const isSelected = valve.id === activeDesktopValve.id;
                    return (
                      <g key={valve.id} filter="url(#pg-df-shadow)">
                        {/* Active illuminated top bar */}
                        {isSelected && (
                          <rect x={cx - 60} y="22" width="120" height="6" rx="3" fill={valve.accent} />
                        )}

                        {/* Molded stainless & gunmetal valve housing */}
                        <rect
                          x={cx - 68}
                          y="34"
                          width="136"
                          height="128"
                          rx="8"
                          fill="url(#pg-df-housing)"
                          stroke={isSelected ? valve.accent : "#8D9DB4"}
                          strokeWidth={isSelected ? 3 : 1.5}
                        />

                        {/* Glossy flavor push-plate */}
                        <rect
                          x={cx - 59}
                          y="43"
                          width="118"
                          height="92"
                          rx="5"
                          fill={valve.accent}
                        />
                        <rect
                          x={cx - 59}
                          y="108"
                          width="118"
                          height="27"
                          rx="4"
                          fill={valve.accentDark}
                          opacity="0.55"
                        />
                        {/* Curved top glass sheen */}
                        <path
                          d={`M ${cx - 58} 44 L ${cx + 58} 44 L ${cx + 58} 82 Q ${cx} 70 ${cx - 58} 82 Z`}
                          fill="#FFFFFF"
                          opacity={isSelected ? 0.28 : 0.16}
                        />

                        {/* Large, clean flavor lettering — sized cleanly inside push-plate */}
                        <text
                          x={cx}
                          y="97"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontFamily="Barlow Condensed, Arial Narrow, sans-serif"
                          fontWeight="800"
                          fontSize={valve.shortLabel.length > 8 ? "23" : valve.shortLabel.length > 6 ? "27" : "33"}
                          letterSpacing="0.5"
                        >
                          {valve.shortLabel}
                        </text>

                        {/* Sub-strip for Dr Pepper Guam callout or clean stainless accent */}
                        {valve.guamNote ? (
                          <text
                            x={cx}
                            y="124"
                            textAnchor="middle"
                            fill="#FFE8A3"
                            fontFamily="IBM Plex Sans, sans-serif"
                            fontWeight="700"
                            fontSize="11.5"
                            letterSpacing="0.4"
                          >
                            ON GUAM
                          </text>
                        ) : (
                          <rect x={cx - 20} y="119" width="40" height="3.5" rx="2" fill="#FFFFFF" opacity="0.45" />
                        )}

                        {/* Lower bezel LED & manual bar */}
                        <rect x={cx - 38} y="144" width="76" height="9" rx="3" fill="#121A2A" />
                        <rect
                          x={cx - 18}
                          y="146.5"
                          width="36"
                          height="4"
                          rx="2"
                          fill={isSelected ? "#FFFFFF" : "#7D91B0"}
                        />
                        <circle cx={cx + 50} cy="148.5" r="3.2" fill={isSelected ? "#34D399" : "#4E607A"} />

                        {/* Machined chrome nozzle diffuser */}
                        <rect x={cx - 24} y="162" width="48" height="16" rx="3" fill="url(#pg-df-chrome)" stroke="#536175" strokeWidth="1.2" />
                        <path
                          d={`M ${cx - 20} 178 L ${cx + 20} 178 L ${cx + 14} 214 L ${cx - 14} 214 Z`}
                          fill="url(#pg-df-chrome)"
                          stroke="#4C5A6E"
                          strokeWidth="1.2"
                        />
                        <rect x={cx - 11.5} y="214" width="23" height="12" rx="2" fill="#1F293B" stroke="#6E7F99" strokeWidth="1" />
                        <line x1={cx - 7} y1="220" x2={cx + 7} y2="220" stroke="#A6B7CE" strokeWidth="1.2" />

                        {/* Stainless cup-push actuator paddle behind nozzle */}
                        <path
                          d={
                            isSelected
                              ? `M ${cx - 16} 182 L ${cx + 16} 182 L ${cx + 19} 292 Q ${cx} 301 ${cx - 19} 292 Z`
                              : `M ${cx - 19} 182 L ${cx + 19} 182 L ${cx + 23} 308 Q ${cx} 318 ${cx - 23} 308 Z`
                          }
                          fill="#202B3F"
                          stroke="#5D6F8A"
                          strokeWidth="1.3"
                          opacity={isSelected ? 0.55 : 0.9}
                        />
                        <rect
                          x={cx - 3.5}
                          y="214"
                          width="7"
                          height={isSelected ? 64 : 78}
                          rx="3"
                          fill="url(#pg-df-chrome)"
                          opacity="0.82"
                        />
                      </g>
                    );
                  })}

                  {/* ================= RIGHT BAY: STAINLESS ICE CHUTE (ALIGNED WITH CO2 BEHIND) ================= */}
                  <g filter="url(#pg-df-shadow)">
                    <rect x={DESKTOP_CO2_X - 52} y="34" width="104" height="122" rx="7" fill="url(#pg-df-steel-h)" stroke="#7E8FA8" strokeWidth="1.5" />
                    <rect x={DESKTOP_CO2_X - 38} y="54" width="76" height="44" rx="4" fill="#17243D" />
                    <text
                      x={DESKTOP_CO2_X}
                      y="85"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontFamily="Barlow Condensed, sans-serif"
                      fontWeight="800"
                      fontSize="30"
                      letterSpacing="2"
                    >
                      ICE
                    </text>
                    <path
                      d={`M ${DESKTOP_CO2_X - 30} 156 L ${DESKTOP_CO2_X + 30} 156 L ${DESKTOP_CO2_X + 20} 206 L ${DESKTOP_CO2_X - 20} 206 Z`}
                      fill="url(#pg-df-chrome)"
                      stroke="#536278"
                      strokeWidth="1.4"
                    />
                    <ellipse cx={DESKTOP_CO2_X} cy="206" rx="20" ry="5" fill="#1B273B" />
                    {/* Stainless ice push lever */}
                    <rect
                      x={DESKTOP_CO2_X - 28}
                      y="218"
                      width="56"
                      height="136"
                      rx="8"
                      fill="url(#pg-df-steel-h)"
                      stroke="#74869F"
                      strokeWidth="1.4"
                    />
                    <rect x={DESKTOP_CO2_X - 18} y="232" width="36" height="108" rx="4" fill="#B5C4D8" opacity="0.45" />
                  </g>

                  {/* ================= SLOTTED STAINLESS DRIP TRAY & BRIGHT COUNTER DECK ================= */}
                  <g>
                    <polygon points="0,404 1440,404 1440,444 0,444" fill="url(#pg-df-drip-top)" />
                    <line x1="0" y1="404" x2="1440" y2="404" stroke="#8597B0" strokeWidth="1.6" />
                    <rect x="44" y="411" width="1352" height="24" rx="3" fill="#2A364B" />
                    {Array.from({ length: 42 }).map((_, i) => (
                      <rect
                        key={i}
                        x={58 + i * 32}
                        y="415"
                        width="20"
                        height="16"
                        rx="2"
                        fill="#CFD9E7"
                        opacity="0.88"
                      />
                    ))}
                    {/* Counter lip & bright stone deck */}
                    <rect x="0" y="444" width="1440" height="46" fill="url(#pg-df-counter)" />
                    <line x1="0" y1="444" x2="1440" y2="444" stroke="#FFFFFF" strokeWidth="2.2" />
                    <line x1="0" y1="446" x2="1440" y2="446" stroke="#99A9C0" strokeWidth="1" />
                  </g>

                  {/* ================= BIG FROSTED CUP & SODA IN MOTION (STILL) ================= */}
                  <g>
                    {/* Wet caustic reflection & shadow on stainless grate */}
                    <ellipse cx={desktopPourX} cy="425" rx="76" ry="14" fill="url(#pg-df-cup-caustic)" />
                    <ellipse cx={desktopPourX} cy="424" rx="52" ry="10" fill="#111C30" opacity="0.34" />

                    {/* Dynamic mid-pour ribbon of soda */}
                    <path
                      d={`M ${desktopPourX - 6.5} 226 C ${desktopPourX - 5} 262, ${desktopPourX - 4.2} 288, ${desktopPourX - 3.6} 312 L ${desktopPourX + 3.6} 312 C ${desktopPourX + 4.2} 288, ${desktopPourX + 5} 262, ${desktopPourX + 6.5} 226 Z`}
                      fill="url(#pg-df-liquid)"
                    />
                    {/* Glossy white specular ribbon down the falling liquid */}
                    <path
                      d={`M ${desktopPourX - 2.2} 228 L ${desktopPourX - 1.2} 310`}
                      stroke="#FFFFFF"
                      strokeWidth="2.2"
                      strokeOpacity="0.82"
                      strokeLinecap="round"
                    />

                    {/* Frozen crown splash & airborne droplets right at impact */}
                    <path
                      d={`M ${desktopPourX - 24} 312 Q ${desktopPourX - 11} 291 ${desktopPourX - 3} 308 M ${desktopPourX + 24} 311 Q ${desktopPourX + 12} 289 ${desktopPourX + 4} 307`}
                      fill="none"
                      stroke={activeDesktopValve.liquidHighlight}
                      strokeWidth="3.6"
                      strokeLinecap="round"
                    />
                    <path
                      d={`M ${desktopPourX - 14} 309 Q ${desktopPourX - 6} 298 ${desktopPourX - 1} 308 M ${desktopPourX + 15} 308 Q ${desktopPourX + 7} 296 ${desktopPourX + 2} 307`}
                      fill="none"
                      stroke={activeDesktopValve.foam}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <circle cx={desktopPourX - 29} cy="293" r="3.8" fill={activeDesktopValve.liquidHighlight} />
                    <circle cx={desktopPourX + 30} cy="289" r="3.2" fill={activeDesktopValve.liquidHighlight} />
                    <circle cx={desktopPourX + 16} cy="279" r="2.6" fill="#FFFFFF" opacity="0.95" />
                    <circle cx={desktopPourX - 15} cy="282" r="2.4" fill="#FFFFFF" opacity="0.9" />
                    <circle cx={desktopPourX + 38} cy="303" r="2.1" fill={activeDesktopValve.foam} />
                    <circle cx={desktopPourX - 36} cy="305" r="2" fill={activeDesktopValve.foam} />

                    {/* Clipped cup contents: deep liquid, chunky crystal ice cubes, fizz foam */}
                    <g clipPath="url(#pg-df-cup-clip)">
                      <rect x={desktopPourX - 56} y="308" width="112" height="122" fill="url(#pg-df-liquid)" />
                      {/* Frothy carbonation collar */}
                      <ellipse cx={desktopPourX} cy="311" rx="46" ry="9" fill={activeDesktopValve.foam} opacity="0.88" />
                      {/* Chunky translucent ice cubes */}
                      <rect
                        x={desktopPourX - 37}
                        y="304"
                        width="25"
                        height="23"
                        rx="4"
                        transform={`rotate(-14 ${desktopPourX - 24} 315)`}
                        fill="#FFFFFF"
                        fillOpacity="0.72"
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                      <rect
                        x={desktopPourX - 9}
                        y="306"
                        width="27"
                        height="24"
                        rx="4"
                        transform={`rotate(11 ${desktopPourX + 4} 318)`}
                        fill="#E8F5FF"
                        fillOpacity="0.68"
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                      <rect
                        x={desktopPourX + 16}
                        y="301"
                        width="23"
                        height="22"
                        rx="4"
                        transform={`rotate(22 ${desktopPourX + 27} 312)`}
                        fill="#FFFFFF"
                        fillOpacity="0.76"
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                      <rect
                        x={desktopPourX - 24}
                        y="334"
                        width="24"
                        height="22"
                        rx="4"
                        transform={`rotate(-20 ${desktopPourX - 12} 345)`}
                        fill="#EDF7FF"
                        fillOpacity="0.34"
                        stroke="#FFFFFF"
                        strokeOpacity="0.55"
                        strokeWidth="1.2"
                      />
                      <rect
                        x={desktopPourX + 5}
                        y="340"
                        width="23"
                        height="21"
                        rx="4"
                        transform={`rotate(16 ${desktopPourX + 16} 350)`}
                        fill="#EDF7FF"
                        fillOpacity="0.28"
                        stroke="#FFFFFF"
                        strokeOpacity="0.45"
                        strokeWidth="1.1"
                      />

                      {/* Rising carbonation bubbles */}
                      <circle className="pg-bubble" cx={desktopPourX - 18} cy="396" r="2.2" fill="#FFFFFF" opacity="0.82" />
                      <circle className="pg-bubble" cx={desktopPourX + 7} cy="404" r="2.6" fill="#FFFFFF" opacity="0.78" />
                      <circle className="pg-bubble" cx={desktopPourX + 22} cy="388" r="1.9" fill="#FFFFFF" opacity="0.85" />
                      <circle className="pg-bubble" cx={desktopPourX - 4} cy="376" r="2" fill="#FFFFFF" opacity="0.72" />
                      <circle className="pg-bubble" cx={desktopPourX + 14} cy="364" r="1.7" fill="#FFFFFF" opacity="0.7" />
                    </g>

                    {/* Heavy clear fountain glass body with thick solid glass base seated on grate */}
                    <path
                      d={`M ${desktopPourX - 42} 404 L ${desktopPourX + 42} 404 L ${desktopPourX + 40} 418 Q ${desktopPourX} 427 ${desktopPourX - 40} 418 Z`}
                      fill="#EAF3FC"
                      fillOpacity="0.92"
                    />
                    <path
                      d={`M ${desktopPourX - 53} 280 L ${desktopPourX + 53} 280 L ${desktopPourX + 40} 418 Q ${desktopPourX} 428 ${desktopPourX - 40} 418 Z`}
                      fill="url(#pg-df-cup-glass)"
                      stroke="#7D96B8"
                      strokeOpacity="0.78"
                      strokeWidth="1.9"
                    />
                    {/* Crisp glass rim */}
                    <ellipse
                      cx={desktopPourX}
                      cy="280"
                      rx="53.5"
                      ry="7"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="2.6"
                    />
                    <ellipse
                      cx={desktopPourX}
                      cy="280"
                      rx="53.5"
                      ry="7"
                      fill="none"
                      stroke="#8EA4C2"
                      strokeOpacity="0.55"
                      strokeWidth="1"
                    />
                    {/* Bold vertical glass specular highlights */}
                    <path
                      d={`M ${desktopPourX - 38} 290 L ${desktopPourX - 28} 410`}
                      stroke="#FFFFFF"
                      strokeOpacity="0.74"
                      strokeWidth="5.5"
                      strokeLinecap="round"
                    />
                    <path
                      d={`M ${desktopPourX + 35} 294 L ${desktopPourX + 28} 404`}
                      stroke="#FFFFFF"
                      strokeOpacity="0.4"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    {/* Cold glass condensation beads */}
                    <circle cx={desktopPourX - 18} cy="358" r="2.2" fill="#FFFFFF" opacity="0.75" />
                    <circle cx={desktopPourX + 21} cy="370" r="2.5" fill="#FFFFFF" opacity="0.68" />
                    <circle cx={desktopPourX + 14} cy="348" r="1.8" fill="#FFFFFF" opacity="0.62" />
                    <circle cx={desktopPourX - 24} cy="382" r="1.9" fill="#FFFFFF" opacity="0.66" />
                    {/* Stray water droplets on steel grate beside cup */}
                    <circle cx={desktopPourX - 66} cy="422" r="2.8" fill="#FFFFFF" opacity="0.88" />
                    <circle cx={desktopPourX + 64} cy="426" r="2.2" fill="#FFFFFF" opacity="0.78" />
                  </g>
                </svg>

                {/* Real accessible HTML buttons (>=44px) aligned 1-to-1 over every nozzle */}
                <div className="pg-hit-layer" role="group" aria-label="Choose a fountain nozzle to pour">
                  {COUNTER_VALVES.map((valve, idx) => {
                    const cx = DESKTOP_X[idx]!;
                    const isSelected = valve.id === activeDesktopValve.id;
                    return (
                      <button
                        key={valve.id}
                        type="button"
                        className="pg-nozzle-hit"
                        aria-pressed={isSelected}
                        aria-label={`Pour ${valve.name} (${valve.pack})`}
                        style={{
                          left: `${((cx - 72) / 1440) * 100}%`,
                          top: `${(30 / 490) * 100}%`,
                          width: `${(144 / 1440) * 100}%`,
                          height: `${(202 / 490) * 100}%`,
                        }}
                        onClick={() => onSelect(valve.id)}
                      />
                    );
                  })}
                </div>

                {/* Quiet inline counter-lip readout right under the pouring cup (no box, no card) */}
                <div className="pg-front-lip-note" aria-live="polite">
                  <span className="pg-lip-drink">{activeDesktopValve.name}</span>
                  <span className="pg-lip-sep" aria-hidden="true">·</span>
                  <span>
                    {activeDesktopValve.pack}
                    {activeDesktopValve.guamNote ? ` — ${activeDesktopValve.guamNote}` : ""}
                  </span>
                </div>
              </div>
            </div>

            {/* -------- PHONE FRONT (SEPARATE COMPOSITION: 3 HUGE TOUCHABLE NOZZLES + BIG CUP) -------- */}
            <div className="pg-counter-phone">
              <div className="pg-phone-canvas">
                <svg
                  className="pg-counter-svg"
                  viewBox="0 0 390 420"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="pg-pf-splash" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#C8D4E3" />
                      <stop offset="18%" stopColor="#E7EEF6" />
                      <stop offset="60%" stopColor="#F4F8FC" />
                      <stop offset="100%" stopColor="#C5D2E2" />
                    </linearGradient>
                    <linearGradient id="pg-pf-canopy" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="35%" stopColor="#DDE6F1" />
                      <stop offset="100%" stopColor="#899AB2" />
                    </linearGradient>
                    <linearGradient id="pg-pf-housing" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#232E42" />
                      <stop offset="25%" stopColor="#455674" />
                      <stop offset="55%" stopColor="#29354B" />
                      <stop offset="100%" stopColor="#1B2333" />
                    </linearGradient>
                    <linearGradient id="pg-pf-chrome" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#5D6B7E" />
                      <stop offset="20%" stopColor="#E6EFF8" />
                      <stop offset="38%" stopColor="#FFFFFF" />
                      <stop offset="65%" stopColor="#8998B0" />
                      <stop offset="100%" stopColor="#465265" />
                    </linearGradient>
                    <linearGradient id="pg-pf-liquid" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor={activePhoneValve.liquid} />
                      <stop offset="34%" stopColor={activePhoneValve.liquidHighlight} />
                      <stop offset="68%" stopColor={activePhoneValve.liquidMid} />
                      <stop offset="100%" stopColor={activePhoneValve.liquid} />
                    </linearGradient>
                    <linearGradient id="pg-pf-cup" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
                      <stop offset="20%" stopColor="#E6F3FF" stopOpacity="0.16" />
                      <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.06" />
                      <stop offset="82%" stopColor="#DCEEFF" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.7" />
                    </linearGradient>
                    <radialGradient id="pg-pf-wash" cx="50%" cy="32%" r="60%">
                      <stop offset="0%" stopColor={activePhoneValve.accent} stopOpacity="0.26" />
                      <stop offset="100%" stopColor={activePhoneValve.accent} stopOpacity="0" />
                    </radialGradient>
                    <clipPath id="pg-pf-cup-clip">
                      <path
                        d={`M ${phonePourX - 44} 254 L ${phonePourX + 44} 254 L ${phonePourX + 34} 366 Q ${phonePourX} 374 ${phonePourX - 34} 366 Z`}
                      />
                    </clipPath>
                  </defs>

                  <rect x="0" y="0" width="390" height="360" fill="url(#pg-pf-splash)" />
                  <polygon points="36,20 132,20 72,356 0,356" fill="#FFFFFF" opacity="0.28" />
                  <polygon points="248,20 330,20 278,356 205,356" fill="#FFFFFF" opacity="0.18" />
                  <ellipse cx={phonePourX} cy="195" rx="96" ry="118" fill="url(#pg-pf-wash)" />

                  <rect x="0" y="0" width="390" height="18" fill="url(#pg-pf-canopy)" />
                  <rect x="0" y="18" width="390" height="8" fill="#17243D" opacity="0.14" />

                  {/* Three huge, touchable phone nozzles */}
                  {PHONE_VALVES.map((valve, idx) => {
                    const cx = PHONE_X[idx]!;
                    const isSelected = valve.id === activePhoneValve.id;
                    return (
                      <g key={valve.id}>
                        {isSelected && (
                          <rect x={cx - 46} y="16" width="92" height="5" rx="2.5" fill={valve.accent} />
                        )}
                        <rect
                          x={cx - 52}
                          y="26"
                          width="104"
                          height="108"
                          rx="7"
                          fill="url(#pg-pf-housing)"
                          stroke={isSelected ? valve.accent : "#8C9DB5"}
                          strokeWidth={isSelected ? 2.6 : 1.3}
                        />
                        <rect x={cx - 45} y="33" width="90" height="78" rx="4.5" fill={valve.accent} />
                        <rect x={cx - 45} y="88" width="90" height="23" rx="4" fill={valve.accentDark} opacity="0.52" />
                        <path
                          d={`M ${cx - 44} 34 L ${cx + 44} 34 L ${cx + 44} 66 Q ${cx} 56 ${cx - 44} 66 Z`}
                          fill="#FFFFFF"
                          opacity={isSelected ? 0.28 : 0.16}
                        />
                        <text
                          x={cx}
                          y="77"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontFamily="Barlow Condensed, Arial Narrow, sans-serif"
                          fontWeight="800"
                          fontSize={valve.shortLabel.length > 7 ? "20" : valve.shortLabel.length > 5 ? "22" : "27"}
                          letterSpacing="0.4"
                        >
                          {valve.shortLabel}
                        </text>
                        {valve.guamNote && (
                          <text
                            x={cx}
                            y="102"
                            textAnchor="middle"
                            fill="#FFE8A3"
                            fontFamily="IBM Plex Sans, sans-serif"
                            fontWeight="700"
                            fontSize="9.5"
                          >
                            ON GUAM
                          </text>
                        )}
                        <rect x={cx - 28} y="119" width="56" height="7" rx="2" fill="#121A2A" />
                        <circle cx={cx + 38} cy="122.5" r="2.6" fill={isSelected ? "#34D399" : "#4E607A"} />

                        {/* Chrome diffuser & actuator */}
                        <rect x={cx - 20} y="134" width="40" height="14" rx="2.5" fill="url(#pg-pf-chrome)" stroke="#536175" strokeWidth="1" />
                        <path
                          d={`M ${cx - 17} 148 L ${cx + 17} 148 L ${cx + 12} 180 L ${cx - 12} 180 Z`}
                          fill="url(#pg-pf-chrome)"
                          stroke="#4C5A6E"
                          strokeWidth="1"
                        />
                        <rect x={cx - 9.5} y="180" width="19" height="10" rx="2" fill="#1F293B" />
                        <path
                          d={
                            isSelected
                              ? `M ${cx - 14} 152 L ${cx + 14} 152 L ${cx + 16} 248 Q ${cx} 256 ${cx - 16} 248 Z`
                              : `M ${cx - 16} 152 L ${cx + 16} 152 L ${cx + 19} 262 Q ${cx} 270 ${cx - 19} 262 Z`
                          }
                          fill="#202B3F"
                          stroke="#5D6F8A"
                          strokeWidth="1.1"
                          opacity={isSelected ? 0.55 : 0.9}
                        />
                        <rect x={cx - 3} y="180" width="6" height={isSelected ? 54 : 66} rx="2.5" fill="url(#pg-pf-chrome)" opacity="0.8" />
                      </g>
                    );
                  })}

                  {/* Drip tray & counter lip */}
                  <rect x="0" y="352" width="390" height="34" fill="#CBD6E4" />
                  <line x1="0" y1="352" x2="390" y2="352" stroke="#8597B0" strokeWidth="1.5" />
                  <rect x="14" y="358" width="362" height="20" rx="2.5" fill="#2A364B" />
                  {Array.from({ length: 14 }).map((_, i) => (
                    <rect key={i} x={22 + i * 25} y="361" width="16" height="14" rx="1.8" fill="#D4DFEC" opacity="0.88" />
                  ))}
                  <rect x="0" y="386" width="390" height="34" fill="#EEF3F8" />
                  <line x1="0" y1="386" x2="390" y2="386" stroke="#FFFFFF" strokeWidth="2" />

                  {/* Big foreground pouring cup */}
                  <g>
                    <ellipse cx={phonePourX} cy="370" rx="45" ry="9" fill="#111C30" opacity="0.34" />
                    <path
                      d={`M ${phonePourX - 5.5} 190 L ${phonePourX + 5.5} 190 L ${phonePourX + 3.2} 274 L ${phonePourX - 3.2} 274 Z`}
                      fill="url(#pg-pf-liquid)"
                    />
                    <path
                      d={`M ${phonePourX - 1.8} 192 L ${phonePourX - 1} 272`}
                      stroke="#FFFFFF"
                      strokeWidth="1.9"
                      strokeOpacity="0.82"
                      strokeLinecap="round"
                    />
                    {/* Splash crown & droplets */}
                    <path
                      d={`M ${phonePourX - 15} 272 Q ${phonePourX - 7} 260 ${phonePourX - 2} 270 M ${phonePourX + 16} 271 Q ${phonePourX + 8} 258 ${phonePourX + 3} 269`}
                      fill="none"
                      stroke={activePhoneValve.liquidHighlight}
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                    <circle cx={phonePourX - 20} cy="259" r="2.8" fill={activePhoneValve.liquidHighlight} />
                    <circle cx={phonePourX + 21} cy="256" r="2.4" fill={activePhoneValve.liquidHighlight} />
                    <circle cx={phonePourX + 12} cy="249" r="1.8" fill="#FFFFFF" opacity="0.9" />

                    <g clipPath="url(#pg-pf-cup-clip)">
                      <rect x={phonePourX - 48} y="272" width="96" height="104" fill="url(#pg-pf-liquid)" />
                      <ellipse cx={phonePourX} cy="274" rx="40" ry="7.5" fill={activePhoneValve.foam} opacity="0.88" />
                      <rect x={phonePourX - 32} y="268" width="22" height="20" rx="3.5" transform={`rotate(-14 ${phonePourX - 21} 278)`} fill="#FFFFFF" fillOpacity="0.72" stroke="#FFFFFF" strokeWidth="1.3" />
                      <rect x={phonePourX - 7} y="270" width="23" height="21" rx="3.5" transform={`rotate(10 ${phonePourX + 4} 280)`} fill="#E8F5FF" fillOpacity="0.68" stroke="#FFFFFF" strokeWidth="1.3" />
                      <rect x={phonePourX + 14} y="266" width="20" height="19" rx="3.5" transform={`rotate(22 ${phonePourX + 24} 275)`} fill="#FFFFFF" fillOpacity="0.74" stroke="#FFFFFF" strokeWidth="1.3" />
                      <rect x={phonePourX - 19} y="294" width="20" height="19" rx="3.5" transform={`rotate(-18 ${phonePourX - 9} 303)`} fill="#EDF7FF" fillOpacity="0.32" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1" />
                      <circle className="pg-bubble" cx={phonePourX - 15} cy="348" r="2" fill="#FFFFFF" opacity="0.8" />
                      <circle className="pg-bubble" cx={phonePourX + 8} cy="354" r="2.3" fill="#FFFFFF" opacity="0.76" />
                      <circle className="pg-bubble" cx={phonePourX + 18} cy="340" r="1.7" fill="#FFFFFF" opacity="0.84" />
                    </g>

                    <path
                      d={`M ${phonePourX - 38} 354 L ${phonePourX + 38} 354 L ${phonePourX + 36} 366 Q ${phonePourX} 374 ${phonePourX - 36} 366 Z`}
                      fill="#EAF3FC"
                      fillOpacity="0.92"
                    />
                    <path
                      d={`M ${phonePourX - 47} 248 L ${phonePourX + 47} 248 L ${phonePourX + 36} 366 Q ${phonePourX} 375 ${phonePourX - 36} 366 Z`}
                      fill="url(#pg-pf-cup)"
                      stroke="#7D96B8"
                      strokeOpacity="0.78"
                      strokeWidth="1.7"
                    />
                    <ellipse cx={phonePourX} cy="248" rx="47.5" ry="6" fill="none" stroke="#FFFFFF" strokeWidth="2.3" />
                    <path d={`M ${phonePourX - 33} 256 L ${phonePourX - 24} 358`} stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="4.6" strokeLinecap="round" />
                    <path d={`M ${phonePourX + 30} 260 L ${phonePourX + 24} 354`} stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="2.2" strokeLinecap="round" />
                  </g>
                </svg>

                {/* Real accessible HTML buttons (>=88px wide!) over all 3 phone nozzles */}
                <div className="pg-hit-layer" role="group" aria-label="Choose a fountain nozzle to pour">
                  {PHONE_VALVES.map((valve, idx) => {
                    const cx = PHONE_X[idx]!;
                    const isSelected = valve.id === activePhoneValve.id;
                    return (
                      <button
                        key={valve.id}
                        type="button"
                        className="pg-nozzle-hit"
                        aria-pressed={isSelected}
                        aria-label={`Pour ${valve.name} (${valve.pack})`}
                        style={{
                          left: `${((cx - 56) / 390) * 100}%`,
                          top: `${(20 / 420) * 100}%`,
                          width: `${(112 / 390) * 100}%`,
                          height: `${(182 / 420) * 100}%`,
                        }}
                        onClick={() => onSelect(valve.id)}
                      />
                    );
                  })}
                </div>

                {/* Quiet inline counter-lip readout on phone front */}
                <div className="pg-front-lip-note" aria-live="polite">
                  <span className="pg-lip-drink">{activePhoneValve.name}</span>
                  <span className="pg-lip-sep" aria-hidden="true">·</span>
                  <span>{activePhoneValve.pack}</span>
                </div>
              </div>
            </div>
          </div>

          {/* ==================== BEHIND FACE: WARM BACKROOM CARDBOARD, HOSES & CO2 ==================== */}
          <div
            className="pg-face pg-face-behind"
            aria-hidden={!isBehind}
            {...(!isBehind ? { inert: true } : {})}
          >
            {/* -------- DESKTOP BEHIND (6 ALIGNED KRAFT BIB BOXES + STRAIGHT HOSES + CO2 TANK) -------- */}
            <div className="pg-counter-desktop">
              <div className="pg-desktop-canvas">
                <svg
                  className="pg-counter-svg"
                  viewBox="0 0 1440 490"
                  aria-hidden="true"
                >
                  <defs>
                    {/* Warm cinderblock utility wall (zero navy!) */}
                    <pattern id="pg-db-blocks" width="96" height="48" patternUnits="userSpaceOnUse">
                      <rect width="96" height="48" fill="#2A221C" />
                      <path d="M0 24 H96 M48 0 V24 M0 24 V48 M96 24 V48 M0 48 H96" stroke="#392F27" strokeWidth="1.5" />
                      <rect x="2" y="2" width="44" height="20" fill="#312821" opacity="0.7" />
                      <rect x="50" y="26" width="44" height="20" fill="#2E251F" opacity="0.65" />
                    </pattern>

                    {/* Warm overhead tungsten cage-lamp wash */}
                    <radialGradient id="pg-db-tungsten" cx="46%" cy="-4%" r="72%">
                      <stop offset="0%" stopColor="#FFE1A3" stopOpacity="0.34" />
                      <stop offset="48%" stopColor="#D69E58" stopOpacity="0.14" />
                      <stop offset="100%" stopColor="#1D1713" stopOpacity="0" />
                    </radialGradient>

                    <linearGradient id="pg-db-galv" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#6E7782" />
                      <stop offset="22%" stopColor="#B8C0C9" />
                      <stop offset="48%" stopColor="#89929D" />
                      <stop offset="78%" stopColor="#C8CFD7" />
                      <stop offset="100%" stopColor="#5A636E" />
                    </linearGradient>

                    <linearGradient id="pg-db-kraft-front" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#DFB67F" />
                      <stop offset="52%" stopColor="#C79658" />
                      <stop offset="100%" stopColor="#A5733A" />
                    </linearGradient>

                    <linearGradient id="pg-db-kraft-top" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#EED0A2" />
                      <stop offset="100%" stopColor="#CFA164" />
                    </linearGradient>

                    <linearGradient id="pg-db-kraft-side" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#946532" />
                      <stop offset="100%" stopColor="#69451F" />
                    </linearGradient>

                    <linearGradient id="pg-db-co2" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#5D6673" />
                      <stop offset="18%" stopColor="#B8C2CE" />
                      <stop offset="32%" stopColor="#F4F7FB" />
                      <stop offset="54%" stopColor="#9EA9B7" />
                      <stop offset="82%" stopColor="#727C8A" />
                      <stop offset="100%" stopColor="#414954" />
                    </linearGradient>

                    <linearGradient id="pg-db-brass" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#FCE7A8" />
                      <stop offset="44%" stopColor="#D7A742" />
                      <stop offset="100%" stopColor="#7B5712" />
                    </linearGradient>

                    <linearGradient id="pg-db-floor" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#3B332C" />
                      <stop offset="100%" stopColor="#231D19" />
                    </linearGradient>

                    <filter id="pg-db-shadow" x="-12%" y="-12%" width="124%" height="130%">
                      <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#110C09" floodOpacity="0.56" />
                    </filter>
                  </defs>

                  <rect x="0" y="0" width="1440" height="432" fill="url(#pg-db-blocks)" />
                  <rect x="0" y="0" width="1440" height="432" fill="url(#pg-db-tungsten)" />

                  {/* Concrete utility floor */}
                  <rect x="0" y="426" width="1440" height="64" fill="url(#pg-db-floor)" />
                  <rect x="0" y="422" width="1440" height="5" fill="#52473D" />

                  {/* Overhead through-wall stainless manifold bar (aligned straight behind front canopy) */}
                  <rect x="34" y="14" width="1158" height="36" rx="4" fill="url(#pg-db-galv)" stroke="#495059" strokeWidth="1.4" />
                  <rect x="44" y="21" width="1138" height="22" rx="2" fill="#231D18" />

                  {/* Pneumatic pump rail directly beneath manifold */}
                  <rect x="48" y="84" width="1130" height="46" rx="3" fill="#342B24" stroke="#6E6053" strokeWidth="1.2" />

                  {/* Vertical braided discharge hoses: pumps straight up into wall manifold */}
                  {COUNTER_VALVES.map((valve, idx) => {
                    const cx = DESKTOP_X[idx]!;
                    const isSelected = selectedId === valve.id;
                    return (
                      <g key={`pump-${valve.id}`}>
                        {/* Wall port block */}
                        <rect
                          x={cx - 24}
                          y="26"
                          width="48"
                          height="28"
                          rx="3"
                          fill={isSelected ? valve.accent : "#383029"}
                          stroke={isSelected ? "#FFE2A6" : "#7E7164"}
                          strokeWidth={isSelected ? 2 : 1.1}
                        />
                        {/* Discharge hose up into nozzle wall */}
                        <line x1={cx} y1="88" x2={cx} y2="54" stroke="#18120E" strokeWidth={isSelected ? 11 : 8} strokeLinecap="round" />
                        <line x1={cx} y1="88" x2={cx} y2="54" stroke={valve.hoseColor} strokeWidth={isSelected ? 7.5 : 5.2} strokeLinecap="round" />
                        <line
                          x1={cx}
                          y1="88"
                          x2={cx}
                          y2="54"
                          stroke="#FFFFFF"
                          strokeWidth="1.6"
                          strokeOpacity={isSelected ? 0.9 : 0.35}
                          className={isSelected ? "pg-flow-dash" : undefined}
                        />

                        {/* Pneumatic diaphragm pump */}
                        <rect
                          x={cx - 34}
                          y="88"
                          width="68"
                          height="38"
                          rx="5"
                          fill={isSelected ? "#4A3F36" : "#2D251F"}
                          stroke={isSelected ? "#FFE2A6" : "#7D7267"}
                          strokeWidth={isSelected ? 2 : 1.2}
                        />
                        <circle cx={cx} cy="107" r="10.5" fill="#1D1713" stroke={valve.hoseColor} strokeWidth="2.6" />
                        <circle cx={cx} cy="107" r="3.4" fill={isSelected ? "#FFE2A6" : "#C5BDB4"} />
                      </g>
                    );
                  })}

                  {/* Galvanized slotted-steel BIB rack */}
                  <g filter="url(#pg-db-shadow)">
                    {/* Slotted uprights */}
                    <rect x="38" y="156" width="16" height="280" rx="1" fill="url(#pg-db-galv)" stroke="#434A52" strokeWidth="1.2" />
                    <rect x="1180" y="156" width="16" height="280" rx="1" fill="url(#pg-db-galv)" stroke="#434A52" strokeWidth="1.2" />
                    {/* Heavy angled shelf deck */}
                    <polygon points="48,404 1186,404 1200,392 62,392" fill="#8C95A0" stroke="#4D545D" strokeWidth="1.1" />
                    <rect x="48" y="404" width="1138" height="14" fill="url(#pg-db-galv)" stroke="#424952" strokeWidth="1.2" />
                    {/* Rubber rack feet */}
                    <rect x="34" y="432" width="24" height="8" rx="2" fill="#17120E" />
                    <rect x="1176" y="432" width="24" height="8" rx="2" fill="#17120E" />

                    {/* Six large 3D corrugated kraft BIB cartons aligned directly under their 6 nozzles */}
                    {COUNTER_VALVES.map((valve, idx) => {
                      const cx = DESKTOP_X[idx]!;
                      const bx = cx - 72;
                      const by = 204;
                      const bw = 144;
                      const bh = 196;
                      const isSelected = selectedId === valve.id;
                      const spoutX = bx + bw - 26;
                      const spoutY = by + bh - 28;
                      const hoseRiseX = bx + bw + 14;
                      const hosePath = `M ${spoutX} ${spoutY} C ${spoutX + 26} ${spoutY}, ${hoseRiseX} ${spoutY - 12}, ${hoseRiseX} ${spoutY - 40} L ${hoseRiseX} 166 Q ${hoseRiseX} 148 ${cx + 12} 148 L ${cx + 6} 148 Q ${cx} 148 ${cx} 138 L ${cx} 126`;

                      return (
                        <g key={valve.id}>
                          {/* Perspective top flap + kraft shipping tape */}
                          <polygon
                            points={`${bx},${by} ${bx + 14},${by - 14} ${bx + bw + 14},${by - 14} ${bx + bw},${by}`}
                            fill="url(#pg-db-kraft-top)"
                            stroke="#704B23"
                            strokeWidth="1.1"
                          />
                          <polygon
                            points={`${bx + 58},${by} ${bx + 72},${by - 14} ${bx + 92},${by - 14} ${bx + 78},${by}`}
                            fill="#F4E2C4"
                            opacity="0.72"
                          />
                          {/* Right shaded side */}
                          <polygon
                            points={`${bx + bw},${by} ${bx + bw + 14},${by - 14} ${bx + bw + 14},${by + bh - 14} ${bx + bw},${by + bh}`}
                            fill="url(#pg-db-kraft-side)"
                            stroke="#5C3B1A"
                            strokeWidth="1.1"
                          />

                          {/* Front corrugated panel */}
                          <rect
                            x={bx}
                            y={by}
                            width={bw}
                            height={bh}
                            rx="3"
                            fill="url(#pg-db-kraft-front)"
                            stroke={isSelected ? "#FFE2A6" : "#704B23"}
                            strokeWidth={isSelected ? 3.2 : 1.3}
                          />
                          {/* Subtle cardboard flute texture */}
                          {[24, 52, 80, 108, 130].map((fx) => (
                            <line
                              key={fx}
                              x1={bx + fx}
                              y1={by + 3}
                              x2={bx + fx}
                              y2={by + bh - 3}
                              stroke="#7D5224"
                              strokeOpacity="0.16"
                              strokeWidth="1"
                            />
                          ))}

                          {/* Clean printed flavor shipping band */}
                          <rect x={bx + 8} y={by + 14} width={bw - 16} height="58" rx="2.5" fill={valve.accent} />
                          <text
                            x={cx}
                            y={by + 51}
                            textAnchor="middle"
                            fill="#FFFFFF"
                            fontFamily="Barlow Condensed, Arial Narrow, sans-serif"
                            fontWeight="800"
                            fontSize={valve.shortLabel.length > 8 ? "22" : valve.shortLabel.length > 6 ? "26" : "30"}
                            letterSpacing="0.5"
                          >
                            {valve.shortLabel}
                          </text>

                          {/* Die-cut carry handle slot */}
                          <rect x={bx + 18} y={by + 92} width="54" height="10" rx="5" fill="#6F4920" opacity="0.62" />

                          {/* Printed shipping volume mark (only for verified 5 gal BIBs) */}
                          <text
                            x={bx + 18}
                            y={by + 132}
                            fill="#452A0E"
                            fontFamily="Barlow Condensed, sans-serif"
                            fontWeight="700"
                            fontSize="19"
                            letterSpacing="0.4"
                          >
                            {valve.isFiveGalBib ? "5 GAL BIB" : "SYRUP BASE"}
                          </text>
                          <text
                            x={bx + 18}
                            y={by + 152}
                            fill="#5A3916"
                            fontFamily="IBM Plex Sans, sans-serif"
                            fontWeight="600"
                            fontSize="12"
                          >
                            {valve.brand}
                          </text>

                          {/* Quick-connect spout (QCD) on lower right */}
                          <circle cx={spoutX} cy={spoutY} r="17" fill="#543515" stroke="#855827" strokeWidth="1.4" />
                          <circle cx={spoutX} cy={spoutY} r="12" fill="#232830" stroke="#75808E" strokeWidth="1.2" />
                          <rect x={spoutX - 7} y={spoutY - 5} width="14" height="10" rx="2.5" fill="#12151B" stroke="#9AA5B4" strokeWidth="1" />
                          <circle cx={spoutX} cy={spoutY} r="3.5" fill={valve.hoseColor} />

                          {/* Braided syrup hose looping cleanly up the inter-box gap straight to its matching pump */}
                          <path d={hosePath} fill="none" stroke="#18120E" strokeWidth={isSelected ? 10 : 7} strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
                          <path d={hosePath} fill="none" stroke={valve.hoseColor} strokeWidth={isSelected ? 6.5 : 4.2} strokeLinecap="round" strokeLinejoin="round" />
                          <path
                            d={hosePath}
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="1.5"
                            strokeOpacity={isSelected ? 0.92 : 0.32}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className={isSelected ? "pg-flow-dash" : undefined}
                          />
                        </g>
                      );
                    })}
                  </g>

                  {/* ================= RIGHT BAY: COMMERCIAL CO2 CYLINDER & BRASS REGULATOR ================= */}
                  <g filter="url(#pg-db-shadow)">
                    {/* High-pressure red gas feed to carbonator & pump board */}
                    <path
                      d={`M ${DESKTOP_CO2_X - 42} 138 C 1228 138, 1226 107, 1178 107`}
                      fill="none"
                      stroke="#D11F26"
                      strokeWidth={isCo2Selected ? 7.5 : 5.5}
                      strokeLinecap="round"
                    />
                    <path
                      d={`M ${DESKTOP_CO2_X - 42} 138 C 1228 138, 1226 107, 1178 107`}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                      strokeOpacity="0.6"
                      className={isCo2Selected ? "pg-flow-dash" : undefined}
                    />

                    {/* Floor shadow */}
                    <ellipse cx={DESKTOP_CO2_X} cy="436" rx="68" ry="12" fill="#100C09" opacity="0.75" />

                    {/* Brushed aluminum cylinder body */}
                    <path
                      d={`M ${DESKTOP_CO2_X - 56} 214 Q ${DESKTOP_CO2_X - 56} 166 ${DESKTOP_CO2_X - 24} 156 L ${DESKTOP_CO2_X - 24} 142 L ${DESKTOP_CO2_X + 24} 142 L ${DESKTOP_CO2_X + 24} 156 Q ${DESKTOP_CO2_X + 56} 166 ${DESKTOP_CO2_X + 56} 214 L ${DESKTOP_CO2_X + 56} 426 Q ${DESKTOP_CO2_X + 56} 436 ${DESKTOP_CO2_X} 436 Q ${DESKTOP_CO2_X - 56} 436 ${DESKTOP_CO2_X - 56} 426 Z`}
                      fill="url(#pg-db-co2)"
                      stroke={isCo2Selected ? "#FFE2A6" : "#4E5763"}
                      strokeWidth={isCo2Selected ? 3.2 : 1.5}
                    />
                    <rect x={DESKTOP_CO2_X - 36} y="218" width="14" height="202" rx="7" fill="#FFFFFF" opacity="0.26" />

                    {/* Brass neck, crimson shutoff wheel & machined brass dual regulator */}
                    <rect x={DESKTOP_CO2_X - 26} y="132" width="52" height="12" rx="2" fill="url(#pg-db-brass)" stroke="#5E410E" strokeWidth="1.1" />
                    <rect x={DESKTOP_CO2_X - 10} y="106" width="20" height="28" rx="2" fill="url(#pg-db-brass)" stroke="#5E410E" strokeWidth="1.1" />
                    <rect x={DESKTOP_CO2_X - 32} y="92" width="64" height="15" rx="6" fill="#D11F26" stroke="#7A0F13" strokeWidth="1.2" />

                    {/* Brass regulator & pressure gauges */}
                    <rect x={DESKTOP_CO2_X - 52} y="124" width="44" height="18" rx="3" fill="url(#pg-db-brass)" stroke="#5E410E" strokeWidth="1.1" />
                    <circle cx={DESKTOP_CO2_X - 66} cy="132" r="20" fill="url(#pg-db-brass)" stroke="#5E410E" strokeWidth="1.3" />
                    <circle cx={DESKTOP_CO2_X - 66} cy="132" r="15" fill="#FDFCF8" stroke="#363B42" strokeWidth="1" />
                    <path d={`M ${DESKTOP_CO2_X - 60} 121 A 11 11 0 0 1 ${DESKTOP_CO2_X - 54} 135`} fill="none" stroke="#D11F26" strokeWidth="2.8" />
                    <line x1={DESKTOP_CO2_X - 66} y1="132" x2={DESKTOP_CO2_X - 59} y2="124" stroke="#1A1D24" strokeWidth="2" strokeLinecap="round" />
                    <circle cx={DESKTOP_CO2_X - 66} cy="132" r="2.5" fill="#D11F26" />

                    <circle cx={DESKTOP_CO2_X - 34} cy="102" r="17" fill="url(#pg-db-brass)" stroke="#5E410E" strokeWidth="1.2" />
                    <circle cx={DESKTOP_CO2_X - 34} cy="102" r="12.5" fill="#FDFCF8" stroke="#363B42" strokeWidth="0.9" />
                    <line x1={DESKTOP_CO2_X - 34} y1="102" x2={DESKTOP_CO2_X - 27} y2="97" stroke="#1A1D24" strokeWidth="1.8" strokeLinecap="round" />

                    {/* Heavy steel restraining chain */}
                    <path d={`M ${DESKTOP_CO2_X - 60} 288 Q ${DESKTOP_CO2_X} 304 ${DESKTOP_CO2_X + 60} 288`} fill="none" stroke="#1C1814" strokeWidth="8" strokeLinecap="round" />
                    <path d={`M ${DESKTOP_CO2_X - 60} 288 Q ${DESKTOP_CO2_X} 304 ${DESKTOP_CO2_X + 60} 288`} fill="none" stroke="#C4CDD8" strokeWidth="4.2" strokeDasharray="6 4" strokeLinecap="round" />

                    {/* Bold CO2 cylinder stencil */}
                    <rect
                      x={DESKTOP_CO2_X - 42}
                      y="322"
                      width="84"
                      height="68"
                      rx="4"
                      fill="#1F242C"
                      fillOpacity="0.88"
                      stroke={isCo2Selected ? "#FFE2A6" : "#646E7D"}
                      strokeWidth="1.5"
                    />
                    <text
                      x={DESKTOP_CO2_X}
                      y="362"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontFamily="Barlow Condensed, sans-serif"
                      fontWeight="800"
                      fontSize="38"
                      letterSpacing="1"
                    >
                      CO2
                    </text>
                    <text
                      x={DESKTOP_CO2_X}
                      y="381"
                      textAnchor="middle"
                      fill="#FFE2A6"
                      fontFamily="IBM Plex Sans, sans-serif"
                      fontWeight="600"
                      fontSize="11.5"
                    >
                      Fountain gas
                    </text>
                  </g>
                </svg>

                {/* Real accessible HTML buttons over all 6 BIB boxes + CO2 tank */}
                <div className="pg-hit-layer" role="group" aria-label="Select a syrup box or CO2 tank behind the counter">
                  {COUNTER_VALVES.map((valve, idx) => {
                    const cx = DESKTOP_X[idx]!;
                    const isSelected = selectedId === valve.id;
                    return (
                      <button
                        key={valve.id}
                        type="button"
                        className="pg-box-hit"
                        aria-pressed={isSelected}
                        aria-label={`Inspect ${valve.name}, ${valve.pack}`}
                        style={{
                          left: `${((cx - 74) / 1440) * 100}%`,
                          top: `${(190 / 490) * 100}%`,
                          width: `${(162 / 1440) * 100}%`,
                          height: `${(216 / 490) * 100}%`,
                        }}
                        onClick={() => onSelect(valve.id)}
                      />
                    );
                  })}
                  <button
                    type="button"
                    className="pg-box-hit"
                    aria-pressed={isCo2Selected}
                    aria-label={`Inspect ${CO2_UNIT.name}, ${CO2_UNIT.pack}`}
                    style={{
                      left: `${((DESKTOP_CO2_X - 78) / 1440) * 100}%`,
                      top: `${(92 / 490) * 100}%`,
                      width: `${(144 / 1440) * 100}%`,
                      height: `${(346 / 490) * 100}%`,
                    }}
                    onClick={() => onSelect("co2")}
                  />
                </div>

                {/* Near-box tag popover anchored directly close to the selected box / CO2 tank */}
                <div
                  className="pg-box-callout pg-box-callout-desktop"
                  style={{
                    left: `${desktopPopoverLeftPct}%`,
                    ["--pg-arrow-shift" as string]: `${Math.max(-96, Math.min(96, desktopArrowOffsetPx))}px`,
                  }}
                  aria-live="polite"
                >
                  <div className="pg-box-callout-text">
                    <p className="pg-box-callout-name">
                      {isCo2Selected ? CO2_UNIT.name : selectedValveDesktop.name}
                    </p>
                    <p className="pg-box-callout-pack">
                      {isCo2Selected ? CO2_UNIT.pack : selectedValveDesktop.pack}
                    </p>
                  </div>
                  {desktopBehindProduct && (
                    <button
                      type="button"
                      className="pg-btn pg-btn-red pg-box-ask-btn"
                      onClick={() => onAskProduct(desktopBehindProduct)}
                    >
                      Ask
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* -------- PHONE BEHIND (3 ALIGNED LARGE BIB BOXES + NEAR-BOX TAG + CO2 CYLINDER) -------- */}
            <div className="pg-counter-phone">
              <div className="pg-phone-canvas">
                <svg
                  className="pg-counter-svg"
                  viewBox="0 0 390 286"
                  aria-hidden="true"
                >
                  <defs>
                    <pattern id="pg-pb-blocks" width="64" height="32" patternUnits="userSpaceOnUse">
                      <rect width="64" height="32" fill="#2A221C" />
                      <path d="M0 16 H64 M32 0 V16 M0 16 V32 M64 16 V32 M0 32 H64" stroke="#3A3028" strokeWidth="1.2" />
                    </pattern>
                    <radialGradient id="pg-pb-lamp" cx="50%" cy="0%" r="85%">
                      <stop offset="0%" stopColor="#FFE1A3" stopOpacity="0.32" />
                      <stop offset="60%" stopColor="#C9924D" stopOpacity="0.1" />
                      <stop offset="100%" stopColor="#1D1713" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id="pg-pb-galv" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#6D7681" />
                      <stop offset="30%" stopColor="#BDC5CE" />
                      <stop offset="70%" stopColor="#8A939E" />
                      <stop offset="100%" stopColor="#58616B" />
                    </linearGradient>
                    <linearGradient id="pg-pb-kraft" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#DFB67F" />
                      <stop offset="55%" stopColor="#C79658" />
                      <stop offset="100%" stopColor="#A27038" />
                    </linearGradient>
                  </defs>

                  <rect x="0" y="0" width="390" height="286" fill="url(#pg-pb-blocks)" />
                  <rect x="0" y="0" width="390" height="286" fill="url(#pg-pb-lamp)" />

                  {/* Overhead manifold chase bar */}
                  <rect x="8" y="8" width="374" height="22" rx="3" fill="url(#pg-pb-galv)" stroke="#444C56" strokeWidth="1" />
                  <rect x="14" y="13" width="362" height="12" rx="2" fill="#231D18" />

                  {/* Galvanized shelf */}
                  <rect x="6" y="88" width="10" height="192" fill="url(#pg-pb-galv)" />
                  <rect x="374" y="88" width="10" height="192" fill="url(#pg-pb-galv)" />
                  <rect x="12" y="268" width="366" height="12" fill="url(#pg-pb-galv)" stroke="#424952" strokeWidth="1" />

                  {/* 3 BIG aligned corrugated kraft BIB boxes */}
                  {PHONE_VALVES.map((valve, idx) => {
                    const cx = PHONE_X[idx]!;
                    const bx = cx - 50;
                    const by = 112;
                    const bw = 100;
                    const bh = 156;
                    const isSelected = phoneBehindSelection === valve.id;
                    const spoutX = bx + bw - 18;
                    const spoutY = by + bh - 22;
                    const riseX = bx + bw + 9;
                    const hoseD = `M ${spoutX} ${spoutY} Q ${riseX} ${spoutY} ${riseX} ${spoutY - 18} L ${riseX} 74 Q ${riseX} 61 ${cx} 61 L ${cx} 30`;

                    return (
                      <g key={valve.id}>
                        {/* Manifold port + pump */}
                        <rect x={cx - 18} y="14" width="36" height="18" rx="2" fill={isSelected ? valve.accent : "#3B322A"} stroke={isSelected ? "#FFE2A6" : "#7E7164"} strokeWidth="1.2" />
                        <rect x={cx - 22} y="48" width="44" height="25" rx="4" fill="#2E2620" stroke={isSelected ? "#FFE2A6" : "#786D62"} strokeWidth={isSelected ? 1.8 : 1} />
                        <circle cx={cx} cy="60.5" r="6.8" fill="#1C1612" stroke={valve.hoseColor} strokeWidth="2.2" />

                        {/* Box perspective top */}
                        <polygon points={`${bx},${by} ${bx + 8},${by - 9} ${bx + bw + 8},${by - 9} ${bx + bw},${by}`} fill="#E6C392" stroke="#6E4922" strokeWidth="0.9" />
                        <polygon points={`${bx + bw},${by} ${bx + bw + 8},${by - 9} ${bx + bw + 8},${by + bh - 9} ${bx + bw},${by + bh}`} fill="#875B2B" stroke="#5A3A19" strokeWidth="0.9" />

                        {/* Front cardboard face */}
                        <rect
                          x={bx}
                          y={by}
                          width={bw}
                          height={bh}
                          rx="2.5"
                          fill="url(#pg-pb-kraft)"
                          stroke={isSelected ? "#FFE2A6" : "#6F4A22"}
                          strokeWidth={isSelected ? 2.8 : 1.1}
                        />
                        <rect x={bx + 6} y={by + 10} width={bw - 12} height="46" rx="2" fill={valve.accent} />
                        <text
                          x={cx}
                          y={by + 40}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontFamily="Barlow Condensed, Arial Narrow, sans-serif"
                          fontWeight="800"
                          fontSize={valve.shortLabel.length > 7 ? "18.5" : valve.shortLabel.length > 5 ? "20.5" : "24"}
                          letterSpacing="0.3"
                        >
                          {valve.shortLabel}
                        </text>
                        <rect x={bx + 14} y={by + 70} width="38" height="7" rx="3.5" fill="#6E4820" opacity="0.58" />
                        <text x={bx + 14} y={by + 99} fill="#462B0E" fontFamily="Barlow Condensed, sans-serif" fontWeight="700" fontSize="16">
                          5 GAL BIB
                        </text>
                        <text x={bx + 14} y={by + 117} fill="#5C3A16" fontFamily="IBM Plex Sans, sans-serif" fontWeight="600" fontSize="11">
                          {valve.brand}
                        </text>

                        {/* Spout */}
                        <circle cx={spoutX} cy={spoutY} r="12" fill="#523314" stroke="#855827" strokeWidth="1" />
                        <circle cx={spoutX} cy={spoutY} r="8" fill="#1F242C" />
                        <circle cx={spoutX} cy={spoutY} r="2.8" fill={valve.hoseColor} />

                        {/* Clean braided hose up to manifold */}
                        <path d={hoseD} fill="none" stroke="#18120E" strokeWidth={isSelected ? 7.5 : 5} strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
                        <path d={hoseD} fill="none" stroke={valve.hoseColor} strokeWidth={isSelected ? 4.8 : 3.2} strokeLinecap="round" strokeLinejoin="round" />
                        <path d={hoseD} fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity={isSelected ? 0.88 : 0.3} className={isSelected ? "pg-flow-dash" : undefined} />
                      </g>
                    );
                  })}
                </svg>

                {/* Real accessible HTML buttons (>=88px wide!) for all 3 phone boxes */}
                <div className="pg-hit-layer" role="group" aria-label="Select a 5-gallon syrup box behind the counter">
                  {PHONE_VALVES.map((valve, idx) => {
                    const cx = PHONE_X[idx]!;
                    const isSelected = phoneBehindSelection === valve.id;
                    return (
                      <button
                        key={valve.id}
                        type="button"
                        className="pg-box-hit"
                        aria-pressed={isSelected}
                        aria-label={`Inspect ${valve.name}, ${valve.pack}`}
                        style={{
                          left: `${((cx - 54) / 390) * 100}%`,
                          top: `${(104 / 286) * 100}%`,
                          width: `${(108 / 390) * 100}%`,
                          height: `${(168 / 286) * 100}%`,
                        }}
                        onClick={() => onSelect(valve.id)}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Near-box tag IMMEDIATELY beneath the boxes, pointing straight up to the tapped box! */}
              <div
                className="pg-box-callout pg-box-callout-phone"
                data-align={phonePopoverAlign}
                aria-live="polite"
              >
                <div className="pg-box-callout-text">
                  <p className="pg-box-callout-name">
                    {isCo2Selected ? CO2_UNIT.name : selectedValvePhone.name}
                  </p>
                  <p className="pg-box-callout-pack">
                    {isCo2Selected ? CO2_UNIT.pack : selectedValvePhone.pack}
                  </p>
                </div>
                {phoneBehindProduct && (
                  <button
                    type="button"
                    className="pg-btn pg-btn-red pg-box-ask-btn"
                    onClick={() => onAskProduct(phoneBehindProduct)}
                  >
                    Ask
                  </button>
                )}
              </div>

              {/* Dedicated phone CO2 cylinder strip directly beneath */}
              <div className="pg-phone-co2-strip">
                <button
                  type="button"
                  className="pg-phone-co2-btn pg-box-hit"
                  aria-pressed={isCo2Selected}
                  aria-label={`Inspect ${CO2_UNIT.name}, ${CO2_UNIT.pack}`}
                  onClick={() => onSelect("co2")}
                >
                  <svg viewBox="0 0 358 68" className="pg-phone-co2-svg" aria-hidden="true">
                    <defs>
                      <linearGradient id="pg-pb-co2-h" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#6B7582" />
                        <stop offset="28%" stopColor="#F2F6FA" />
                        <stop offset="60%" stopColor="#9FAAB8" />
                        <stop offset="100%" stopColor="#464E59" />
                      </linearGradient>
                      <linearGradient id="pg-pb-brass" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#FCE7A8" />
                        <stop offset="50%" stopColor="#D7A742" />
                        <stop offset="100%" stopColor="#7A5612" />
                      </linearGradient>
                    </defs>
                    <path d="M 52 34 L 10 34" fill="none" stroke="#D11F26" strokeWidth="4.5" strokeLinecap="round" />
                    <rect x="46" y="24" width="32" height="20" rx="3" fill="url(#pg-pb-brass)" stroke="#5E410E" strokeWidth="1" />
                    <circle cx="42" cy="20" r="14" fill="url(#pg-pb-brass)" stroke="#5E410E" strokeWidth="1" />
                    <circle cx="42" cy="20" r="10.2" fill="#FDFCF8" />
                    <line x1="42" y1="20" x2="47" y2="15" stroke="#1A1D24" strokeWidth="1.6" strokeLinecap="round" />
                    <rect x="76" y="16" width="12" height="36" rx="4" fill="#D11F26" stroke="#7A0F13" strokeWidth="1" />
                    <path
                      d="M 106 8 L 330 8 Q 348 8 348 34 Q 348 60 330 60 L 106 60 Q 90 60 90 34 Q 90 8 106 8 Z"
                      fill="url(#pg-pb-co2-h)"
                      stroke={isCo2Selected ? "#FFE2A6" : "#4E5763"}
                      strokeWidth={isCo2Selected ? 2.6 : 1.3}
                    />
                    <rect x="128" y="17" width="184" height="34" rx="3" fill="#1F242C" fillOpacity="0.9" />
                    <text
                      x="220"
                      y="41"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontFamily="Barlow Condensed, sans-serif"
                      fontWeight="800"
                      fontSize="21"
                      letterSpacing="1"
                    >
                      CO2 FOUNTAIN GAS
                    </text>
                  </svg>
                </button>
              </div>

              <div className="pg-phone-behind-more">
                <Link to="/pepsi-guam/fountain">
                  All 8 fountain syrups, bases &amp; CO2 →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
