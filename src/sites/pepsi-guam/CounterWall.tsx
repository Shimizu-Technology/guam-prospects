import { CO2_UNIT, COUNTER_VALVES, type CounterValve } from "./data";

export type CounterSide = "front" | "behind";
export type CounterSelection = CounterValve["id"] | "co2";

interface CounterWallProps {
  side: CounterSide;
  selectedId: CounterSelection;
  onSelect: (id: CounterSelection) => void;
  onToggleSide: (side: CounterSide) => void;
}

const VALVE_X = [174, 284, 394, 526, 636, 746] as const;

// 2 tiers x 3 cartons on the galvanized steel BIB rack.
// Every hose exits through the inter-box gap or under-shelf raceway — ZERO hoses cross any carton label!
const BIB_LAYOUT = [
  { id: "v1", x: 100, y: 218, portX: 162 },
  { id: "v2", x: 256, y: 218, portX: 252 },
  { id: "v3", x: 412, y: 218, portX: 342 },
  { id: "v4", x: 100, y: 386, portX: 432 },
  { id: "v5", x: 256, y: 386, portX: 522 },
  { id: "v6", x: 412, y: 386, portX: 612 },
] as const;

function hosePathForBox(idx: number, qcdX: number, qcdY: number, portX: number): string {
  // Upper tier (0, 1, 2): exit horizontally right into the inter-carton gap (x=245, 401, 558),
  // rise cleanly ABOVE the carton tops into the overhead manifold corridor (y=172..184),
  // then enter pumps 01-03 cleanly from underneath! Zero overlap with any carton face.
  if (idx === 0) {
    return `M ${qcdX} ${qcdY} L 236 ${qcdY} Q 245 ${qcdY} 245 ${qcdY - 12} L 245 190 Q 245 182 235 182 L ${portX + 10} 182 Q ${portX} 182 ${portX} 172 L ${portX} 152`;
  }
  if (idx === 1) {
    return `M ${qcdX} ${qcdY} L 392 ${qcdY} Q 401 ${qcdY} 401 ${qcdY - 12} L 401 182 Q 401 174 391 174 L ${portX + 10} 174 Q ${portX} 174 ${portX} 166 L ${portX} 152`;
  }
  if (idx === 2) {
    return `M ${qcdX} ${qcdY} L 548 ${qcdY} Q 558 ${qcdY} 558 ${qcdY - 12} L 558 174 Q 558 166 548 166 L ${portX + 10} 166 Q ${portX} 166 ${portX} 160 L ${portX} 152`;
  }

  // Lower tier (3, 4, 5): drop neatly into the horizontal under-shelf stainless hose raceway (y=360..370),
  // sweep right into the vertical outer chase (x=594..616), then arc cleanly into pumps 04-06.
  const raceY = 360 + (idx - 3) * 5;
  const chaseX = 594 + (idx - 3) * 11;
  return [
    `M ${qcdX} ${qcdY}`,
    `C ${qcdX + 12} ${qcdY - 8}, ${qcdX + 14} ${raceY}, ${qcdX + 26} ${raceY}`,
    `L ${chaseX - 14} ${raceY}`,
    `Q ${chaseX} ${raceY} ${chaseX} ${raceY - 16}`,
    `L ${chaseX} 184`,
    `Q ${chaseX} 170 ${portX} 164`,
    `L ${portX} 152`,
  ].join(" ");
}

export function CounterWall({ side, selectedId, onSelect, onToggleSide }: CounterWallProps) {
  const activeValveIndex = COUNTER_VALVES.findIndex((v) => v.id === selectedId);
  const pourIndex = activeValveIndex >= 0 ? activeValveIndex : 0;
  const activeValve = COUNTER_VALVES[pourIndex] ?? COUNTER_VALVES[0]!;
  const cupCenterX = VALVE_X[pourIndex] ?? VALVE_X[0];

  return (
    <div className="pg-stage-frame">
      <div className="pg-stage-bar">
        <span>
          {side === "front"
            ? "FRONT · 6-VALVE POST-MIX"
            : "REAR · 5-GAL BIB RACK & CO2"}
        </span>
        <button
          type="button"
          className="pg-stage-flip-link"
          onClick={() => onToggleSide(side === "front" ? "behind" : "front")}
        >
          {side === "front" ? "BEHIND WALL →" : "← FRONT COUNTER"}
        </button>
      </div>

      {side === "front" ? (
        <svg
          className="pg-stage-svg"
          viewBox="0 0 920 580"
          role="img"
          aria-label="Illustrated commercial 6-valve stainless steel soda fountain counter for Pepsi Guam Bottling"
        >
          <defs>
            {/* Studio pendant lighting */}
            <radialGradient id="pg-f-overhead" cx="50%" cy="2%" r="74%">
              <stop offset="0%" stopColor="#5880D6" stopOpacity="0.44" />
              <stop offset="48%" stopColor="#1B2B57" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#080E20" stopOpacity="0" />
            </radialGradient>

            {/* Restaurant back-bar glazed tile grid */}
            <pattern id="pg-f-tiles" width="64" height="32" patternUnits="userSpaceOnUse">
              <rect width="64" height="32" fill="#0F1730" />
              <path d="M0 16 H64 M32 0 V16 M0 16 V32 M64 16 V32 M0 32 H64" stroke="#1B284B" strokeWidth="1" />
              <rect x="1.5" y="1.5" width="29" height="13" fill="#152246" opacity="0.55" />
              <rect x="33.5" y="17.5" width="29" height="13" fill="#131F40" opacity="0.45" />
            </pattern>

            {/* Molded dark polymer top ice-hopper shroud */}
            <linearGradient id="pg-f-shroud" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#38455F" />
              <stop offset="30%" stopColor="#1D263A" />
              <stop offset="100%" stopColor="#111726" />
            </linearGradient>

            {/* Vertically brushed 304 stainless steel */}
            <linearGradient id="pg-f-steel-h" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#7C8BA2" />
              <stop offset="6%" stopColor="#C4D0E0" />
              <stop offset="15%" stopColor="#F4F7FC" />
              <stop offset="26%" stopColor="#B2C0D4" />
              <stop offset="44%" stopColor="#E9F0F8" />
              <stop offset="56%" stopColor="#D1DCEB" />
              <stop offset="70%" stopColor="#A0B0C6" />
              <stop offset="85%" stopColor="#EFF5FB" />
              <stop offset="94%" stopColor="#B4C2D6" />
              <stop offset="100%" stopColor="#73829A" />
            </linearGradient>

            <linearGradient id="pg-f-steel-v" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="22%" stopColor="#D6E0EC" />
              <stop offset="70%" stopColor="#9EADC4" />
              <stop offset="100%" stopColor="#5D6C84" />
            </linearGradient>

            <linearGradient id="pg-f-steel-side" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#55637A" />
              <stop offset="45%" stopColor="#8494AC" />
              <stop offset="100%" stopColor="#435066" />
            </linearGradient>

            <linearGradient id="pg-f-splash" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0C1324" />
              <stop offset="18%" stopColor="#17223B" />
              <stop offset="65%" stopColor="#1F2E4D" />
              <stop offset="100%" stopColor="#0F1629" />
            </linearGradient>

            <linearGradient id="pg-f-marquee" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#234087" />
              <stop offset="48%" stopColor="#152757" />
              <stop offset="100%" stopColor="#0D193A" />
            </linearGradient>

            <radialGradient id="pg-f-marquee-glow" cx="42%" cy="46%" r="58%">
              <stop offset="0%" stopColor="#5584EB" stopOpacity="0.36" />
              <stop offset="100%" stopColor="#12214A" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="pg-f-glass-sheen" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.24" />
              <stop offset="34%" stopColor="#FFFFFF" stopOpacity="0.06" />
              <stop offset="38%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="pg-f-chrome" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#424E61" />
              <stop offset="20%" stopColor="#D6E0EE" />
              <stop offset="36%" stopColor="#FFFFFF" />
              <stop offset="62%" stopColor="#7C8CA4" />
              <stop offset="84%" stopColor="#CAD5E6" />
              <stop offset="100%" stopColor="#2E3748" />
            </linearGradient>

            <linearGradient id="pg-f-valve-body" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#151B28" />
              <stop offset="22%" stopColor="#37445C" />
              <stop offset="50%" stopColor="#1F2738" />
              <stop offset="82%" stopColor="#2E394E" />
              <stop offset="100%" stopColor="#0E131E" />
            </linearGradient>

            <linearGradient id="pg-f-counter-top" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#374561" />
              <stop offset="24%" stopColor="#242F47" />
              <stop offset="100%" stopColor="#151E31" />
            </linearGradient>

            <linearGradient id="pg-f-counter-edge" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#65789B" />
              <stop offset="16%" stopColor="#26324B" />
              <stop offset="100%" stopColor="#0C1324" />
            </linearGradient>

            <linearGradient id="pg-f-drip" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#E6EEF7" />
              <stop offset="32%" stopColor="#A6B4C9" />
              <stop offset="76%" stopColor="#73839B" />
              <stop offset="100%" stopColor="#4C5A70" />
            </linearGradient>

            <linearGradient id="pg-f-cup-glass" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
              <stop offset="16%" stopColor="#E6F2FF" stopOpacity="0.16" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.05" />
              <stop offset="82%" stopColor="#D4E8FF" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.52" />
            </linearGradient>

            <linearGradient id="pg-f-liquid" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={activeValve.liquid} />
              <stop offset="30%" stopColor={activeValve.liquidHighlight} />
              <stop offset="68%" stopColor={activeValve.liquid} />
              <stop offset="100%" stopColor="#080607" />
            </linearGradient>

            <radialGradient id="pg-f-active-glow" cx="50%" cy="35%" r="60%">
              <stop offset="0%" stopColor={activeValve.accent} stopOpacity="0.55" />
              <stop offset="55%" stopColor={activeValve.accent} stopOpacity="0.18" />
              <stop offset="100%" stopColor={activeValve.accent} stopOpacity="0" />
            </radialGradient>

            <radialGradient id="pg-f-cup-reflect" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={activeValve.liquidHighlight} stopOpacity="0.4" />
              <stop offset="100%" stopColor={activeValve.liquidHighlight} stopOpacity="0" />
            </radialGradient>

            <filter id="pg-f-shadow" x="-10%" y="-10%" width="120%" height="125%">
              <feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#030712" floodOpacity="0.62" />
            </filter>

            <clipPath id="pg-f-cup-clip">
              <path
                d={`M ${cupCenterX - 31} 376 L ${cupCenterX + 31} 376 L ${cupCenterX + 24} 459 Q ${cupCenterX} 465 ${cupCenterX - 24} 459 Z`}
              />
            </clipPath>
          </defs>

          <rect width="920" height="580" fill="url(#pg-f-tiles)" />
          <rect width="920" height="480" fill="url(#pg-f-overhead)" />

          {/* Stainless backsplash trim rail */}
          <rect x="0" y="446" width="920" height="8" fill="#2A3856" />
          <rect x="0" y="446" width="920" height="1.5" fill="#8498BD" opacity="0.55" />

          {/* Honed dark quartz counter deck */}
          <polygon points="0,454 920,454 920,504 0,504" fill="url(#pg-f-counter-top)" />
          <rect x="0" y="454" width="920" height="2" fill="#9BB0D6" opacity="0.38" />
          <rect x="0" y="504" width="920" height="20" fill="url(#pg-f-counter-edge)" />
          <rect x="0" y="524" width="920" height="56" fill="#090F20" />

          {/* Under-deck chase strip connecting to behind-the-counter */}
          <g>
            <rect x="90" y="531" width="740" height="40" rx="3" fill="#0E1730" stroke="#243660" strokeWidth="1" />
            <text x="108" y="549" fill="#95ACD6" fontFamily="IBM Plex Mono, monospace" fontSize="10" letterSpacing="1.1">
              UNDER-COUNTER CHASE · 6 SYRUP LINES + CO2 GAS
            </text>
            <text x="108" y="563" fill="#E8C56B" fontFamily="IBM Plex Sans, sans-serif" fontSize="11" fontWeight="600">
              Line {activeValve.slot} ({activeValve.shortLabel}) feeds through this deck from the back-room BIB rack
            </text>
            {COUNTER_VALVES.map((v, idx) => (
              <circle
                key={v.id}
                cx={608 + idx * 24}
                cy="551"
                r={v.id === activeValve.id ? 6.5 : 4.8}
                fill={v.hoseColor}
                stroke={v.id === activeValve.id ? "#FFFFFF" : "#0A1022"}
                strokeWidth={v.id === activeValve.id ? 2 : 1.2}
              />
            ))}
            <circle cx="762" cy="551" r="5.5" fill="#D62323" stroke="#E8C56B" strokeWidth="1.4" />
            <g
              role="button"
              tabIndex={0}
              style={{ cursor: "pointer" }}
              onClick={() => onToggleSide("behind")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onToggleSide("behind");
                }
              }}
              aria-label="Switch to behind the counter view"
            >
              <rect x="780" y="539" width="38" height="24" rx="3" fill="#D62323" />
              <path
                d="M792 551 H806 M801 546 L806 551 L801 556"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>

          <ellipse cx="460" cy="482" rx="394" ry="18" fill="#040813" opacity="0.74" />

          {/* ================= MAIN COMMERCIAL 6-VALVE STAINLESS FOUNTAIN ================= */}
          <g filter="url(#pg-f-shadow)">
            {/* Top molded ice-hopper lid shroud */}
            <path d="M126 18 L794 18 L810 38 L110 38 Z" fill="url(#pg-f-shroud)" stroke="#44536E" strokeWidth="1" />
            <line x1="128" y1="20" x2="792" y2="20" stroke="#7B8EB0" strokeOpacity="0.55" strokeWidth="1.2" />

            {/* Side bevel steel wings */}
            <path d="M88 56 L110 38 L110 456 L88 468 Z" fill="url(#pg-f-steel-side)" />
            <path d="M832 56 L810 38 L810 456 L832 468 Z" fill="url(#pg-f-steel-side)" />

            {/* Side ventilation louvers */}
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <g key={i} opacity="0.72">
                <line x1="93" y1={94 + i * 11} x2="105" y2={89 + i * 11} stroke="#1D2638" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="815" y1={89 + i * 11} x2="827" y2={94 + i * 11} stroke="#1D2638" strokeWidth="2.5" strokeLinecap="round" />
              </g>
            ))}

            {/* Upper brushed steel crown */}
            <rect x="110" y="38" width="700" height="118" fill="url(#pg-f-steel-h)" stroke="#48576F" strokeWidth="1.2" />
            <line x1="110" y1="40" x2="810" y2="40" stroke="#FFFFFF" strokeWidth="1.8" opacity="0.82" />

            {/* Backlit Header Marquee Bezel */}
            <rect x="128" y="48" width="664" height="96" rx="5" fill="#0A1124" stroke="#536480" strokeWidth="2" />
            <rect x="132" y="52" width="656" height="88" rx="3.5" fill="url(#pg-f-marquee)" />
            <rect x="132" y="52" width="656" height="88" rx="3.5" fill="url(#pg-f-marquee-glow)" />

            {[64, 80, 96, 112, 128].map((ly) => (
              <line key={ly} x1="134" y1={ly} x2="786" y2={ly} stroke="#FFFFFF" strokeOpacity="0.035" strokeWidth="1" />
            ))}

            {/* Precision 3-bar bottler stripe */}
            <rect x="150" y="68" width="6" height="56" rx="1" fill="#D62323" />
            <rect x="160" y="68" width="3" height="56" rx="1" fill="#FFFFFF" opacity="0.94" />
            <rect x="167" y="68" width="4" height="56" rx="1" fill="#3F6FD9" />

            <text x="186" y="96" fill="#FFFFFF" fontFamily="Barlow Condensed, Arial Narrow, sans-serif" fontWeight="800" fontSize="38" letterSpacing="1.6">
              PEPSI GUAM BOTTLING
            </text>
            <text x="187" y="120" fill="#A6BCE6" fontFamily="IBM Plex Mono, monospace" fontSize="11" letterSpacing="1.6">
              HARMON, GUAM · 6-VALVE POST-MIX
            </text>

            {/* Right illuminated temperature / system plate */}
            <rect x="642" y="66" width="130" height="60" rx="3" fill="#091126" stroke="#365396" strokeWidth="1.1" />
            <text x="654" y="86" fill="#E8C56B" fontFamily="IBM Plex Mono, monospace" fontSize="9.8" letterSpacing="1.1">
              CO2 CARBONATED
            </text>
            <text x="654" y="106" fill="#FFFFFF" fontFamily="Barlow Condensed, sans-serif" fontWeight="700" fontSize="18" letterSpacing="0.8">
              5-GAL BIB LINE
            </text>
            <circle cx="758" cy="82" r="3.6" fill="#46D17D" />

            <rect x="132" y="52" width="656" height="88" rx="3.5" fill="url(#pg-f-glass-sheen)" />

            {/* Cantilevered stainless valve canopy overhang */}
            <rect x="104" y="154" width="712" height="18" rx="2" fill="url(#pg-f-steel-v)" stroke="#48566E" strokeWidth="1.1" />
            <line x1="106" y1="156" x2="814" y2="156" stroke="#FFFFFF" strokeWidth="1.6" opacity="0.88" />
            <rect x="110" y="172" width="700" height="8" fill="#060B18" opacity="0.55" />

            {/* Main brushed stainless lower chassis */}
            <rect x="110" y="172" width="700" height="286" fill="url(#pg-f-steel-h)" stroke="#48576F" strokeWidth="1" />

            {/* Recessed gunmetal splash backplate */}
            <rect x="130" y="186" width="660" height="262" rx="3" fill="url(#pg-f-splash)" stroke="#687996" strokeWidth="1.6" />
            {Array.from({ length: 30 }).map((_, idx) => (
              <line
                key={idx}
                x1={146 + idx * 22}
                y1="188"
                x2={146 + idx * 22}
                y2="446"
                stroke="#FFFFFF"
                strokeOpacity={idx % 3 === 0 ? 0.045 : 0.018}
                strokeWidth="1"
              />
            ))}

            {/* Soft backlit spill from selected flavor onto splash plate */}
            <ellipse cx={cupCenterX} cy="276" rx="88" ry="96" fill="url(#pg-f-active-glow)" />

            {/* Corner screws */}
            {[
              [120, 182],
              [800, 182],
              [120, 444],
              [800, 444],
            ].map(([sx, sy], i) => (
              <g key={i}>
                <circle cx={sx} cy={sy} r="3.2" fill="#92A1B8" stroke="#364256" strokeWidth="0.9" />
                <line x1={(sx ?? 0) - 2} y1={(sy ?? 0) - 1} x2={(sx ?? 0) + 2} y2={(sy ?? 0) + 1} stroke="#283142" strokeWidth="0.9" />
              </g>
            ))}

            {/* Center Stainless Ice Chute & Push Paddle (x=460) */}
            <g>
              <rect x="440" y="178" width="40" height="46" rx="3" fill="url(#pg-f-steel-h)" stroke="#38475E" strokeWidth="1.1" />
              <rect x="446" y="186" width="28" height="17" rx="2" fill="#0C152B" stroke="#6E84A8" strokeWidth="0.9" />
              <text x="460" y="198" textAnchor="middle" fill="#D6E6FF" fontFamily="IBM Plex Mono, monospace" fontSize="8.8" fontWeight="600" letterSpacing="1">
                ICE
              </text>
              <path d="M445 224 L475 224 L470 250 L450 250 Z" fill="url(#pg-f-chrome)" stroke="#2E3A4E" strokeWidth="1" />
              <ellipse cx="460" cy="250" rx="10" ry="2.8" fill="#0B1222" />
              <rect x="447" y="256" width="26" height="86" rx="4" fill="url(#pg-f-steel-h)" stroke="#45546E" strokeWidth="1.1" />
              <rect x="452" y="266" width="16" height="62" rx="2" fill="#17233B" opacity="0.22" />
              <text
                x="460"
                y="302"
                textAnchor="middle"
                fill="#192438"
                fontFamily="IBM Plex Mono, monospace"
                fontSize="7.6"
                fontWeight="700"
                transform="rotate(-90 460 302)"
                letterSpacing="1.6"
              >
                PUSH ICE
              </text>
            </g>

            {/* ================= SIX COMMERCIAL POST-MIX VALVES ================= */}
            {COUNTER_VALVES.map((valve, idx) => {
              const cx = VALVE_X[idx] ?? 174;
              const isSelected = valve.id === activeValve.id;
              return (
                <g
                  key={valve.id}
                  role="button"
                  tabIndex={0}
                  style={{ cursor: "pointer" }}
                  onClick={() => onSelect(valve.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelect(valve.id);
                    }
                  }}
                  aria-label={`Select valve ${valve.slot}: ${valve.name}`}
                >
                  {isSelected && <rect x={cx - 32} y="166" width="64" height="4" rx="2" fill="#E8C56B" />}

                  <rect
                    x={cx - 39}
                    y="176"
                    width="78"
                    height="80"
                    rx="4"
                    fill="url(#pg-f-valve-body)"
                    stroke={isSelected ? "#E8C56B" : "#44536E"}
                    strokeWidth={isSelected ? 2 : 1.1}
                  />

                  <rect
                    x={cx - 34}
                    y="181"
                    width="68"
                    height="58"
                    rx="3"
                    fill={valve.accent}
                    stroke="#FFFFFF"
                    strokeOpacity={isSelected ? 0.95 : 0.34}
                    strokeWidth={isSelected ? 1.4 : 0.9}
                  />
                  <path
                    d={`M ${cx - 33} 182 L ${cx + 33} 182 L ${cx + 33} 205 Q ${cx} 197 ${cx - 33} 205 Z`}
                    fill="#FFFFFF"
                    opacity={isSelected ? 0.24 : 0.14}
                  />
                  <text x={cx} y="194" textAnchor="middle" fill="#FFFFFF" fillOpacity="0.86" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" letterSpacing="0.9">
                    L{valve.slot}
                  </text>
                  <text
                    x={cx}
                    y="214"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontFamily="Barlow Condensed, Arial Narrow, sans-serif"
                    fontWeight="800"
                    fontSize={valve.shortLabel.length > 8 ? "13.5" : "16.5"}
                    letterSpacing="0.5"
                  >
                    {valve.shortLabel}
                  </text>
                  <text x={cx} y="229" textAnchor="middle" fill="#FFFFFF" fillOpacity="0.9" fontFamily="IBM Plex Mono, monospace" fontSize="7.6" letterSpacing="0.7">
                    {valve.placardSub}
                  </text>

                  {/* Manual bar switch + active pilot LED */}
                  <rect x={cx - 26} y="244" width="52" height="7" rx="2" fill="#0C111E" stroke="#536585" strokeWidth="0.8" />
                  <rect x={cx - 11} y="246" width="22" height="3" rx="1" fill={isSelected ? "#E8C56B" : "#7A8FB3"} />
                  <circle cx={cx + 30} cy="247.5" r="2" fill={isSelected ? "#46D17D" : "#3E4C66"} />

                  <rect x={cx - 14.5} y="256" width="29" height="10" rx="2" fill="url(#pg-f-chrome)" stroke="#2A3447" strokeWidth="0.9" />
                  <path d={`M ${cx - 11.5} 266 L ${cx + 11.5} 266 L ${cx + 8.5} 288 L ${cx - 8.5} 288 Z`} fill="url(#pg-f-chrome)" stroke="#242E40" strokeWidth="0.9" />
                  <rect x={cx - 6.8} y="288" width="13.6" height="8" rx="1.5" fill="#131926" stroke="#5D7090" strokeWidth="0.7" />
                  <line x1={cx - 4.5} y1="291.5" x2={cx + 4.5} y2="291.5" stroke="#8599B8" strokeWidth="0.8" />

                  <path
                    d={
                      isSelected
                        ? `M ${cx - 10} 268 L ${cx + 10} 268 L ${cx + 11.5} 342 Q ${cx} 348 ${cx - 11.5} 342 Z`
                        : `M ${cx - 12} 268 L ${cx + 12} 268 L ${cx + 14} 352 Q ${cx} 359 ${cx - 14} 352 Z`
                    }
                    fill="#121A2C"
                    stroke="#485C7E"
                    strokeWidth="1"
                    opacity={isSelected ? 0.62 : 0.94}
                  />
                  <rect x={cx - 2} y="288" width="4" height={isSelected ? 46 : 54} rx="1.5" fill="url(#pg-f-chrome)" opacity="0.76" />
                </g>
              );
            })}

            {/* ================= ACTIVE POUR STREAM & FROSTED FOUNTAIN CUP ================= */}
            <g>
              <ellipse cx={cupCenterX} cy="462" rx="48" ry="9" fill="url(#pg-f-cup-reflect)" />
              <path
                d={`M ${cupCenterX - 3.8} 296 L ${cupCenterX + 3.8} 296 L ${cupCenterX + 2.5} 393 L ${cupCenterX - 2.5} 393 Z`}
                fill="url(#pg-f-liquid)"
                opacity="0.96"
              />
              <line x1={cupCenterX - 1.3} y1="297" x2={cupCenterX - 0.8} y2="390" stroke="#FFFFFF" strokeWidth="1.3" strokeOpacity="0.72" />
              <circle cx={cupCenterX - 8} cy="385" r="1.9" fill={activeValve.liquidHighlight} opacity="0.9" />
              <circle cx={cupCenterX + 9} cy="382" r="1.4" fill="#FFFFFF" opacity="0.8" />
              <circle cx={cupCenterX + 4} cy="378" r="1.1" fill={activeValve.liquidHighlight} opacity="0.7" />
              <ellipse cx={cupCenterX} cy="460" rx="34" ry="7" fill="#040812" opacity="0.68" />

              <g clipPath="url(#pg-f-cup-clip)">
                <rect x={cupCenterX - 36} y="389" width="72" height="78" fill="url(#pg-f-liquid)" />
                <rect x={cupCenterX - 23} y="386" width="16" height="15" rx="2.5" transform={`rotate(-14 ${cupCenterX - 15} 393)`} fill="#EFF7FF" fillOpacity="0.74" stroke="#FFFFFF" strokeWidth="0.95" />
                <rect x={cupCenterX - 5} y="388" width="17" height="15" rx="2.5" transform={`rotate(10 ${cupCenterX + 3} 395)`} fill="#DFF0FF" fillOpacity="0.68" stroke="#FFFFFF" strokeWidth="0.95" />
                <rect x={cupCenterX + 10} y="385" width="14" height="14" rx="2.5" transform={`rotate(24 ${cupCenterX + 17} 392)`} fill="#F5FBFF" fillOpacity="0.72" stroke="#FFFFFF" strokeWidth="0.95" />
                <rect x={cupCenterX - 13} y="406" width="15" height="14" rx="2.5" transform={`rotate(-22 ${cupCenterX - 5} 413)`} fill="#E5F2FF" fillOpacity="0.26" stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="0.8" />
                <ellipse cx={cupCenterX} cy="390" rx="30" ry="4.5" fill="#FFFFFF" opacity="0.46" />
                <circle className="pg-bubble" cx={cupCenterX - 12} cy="444" r="1.4" fill="#FFFFFF" opacity="0.75" />
                <circle className="pg-bubble" cx={cupCenterX + 4} cy="450" r="1.7" fill="#FFFFFF" opacity="0.7" />
                <circle className="pg-bubble" cx={cupCenterX + 14} cy="440" r="1.2" fill="#FFFFFF" opacity="0.8" />
                <circle className="pg-bubble" cx={cupCenterX - 3} cy="430" r="1.3" fill="#FFFFFF" opacity="0.65" />
              </g>

              <path
                d={`M ${cupCenterX - 33} 370 L ${cupCenterX + 33} 370 L ${cupCenterX + 25} 459 Q ${cupCenterX} 466 ${cupCenterX - 25} 459 Z`}
                fill="url(#pg-f-cup-glass)"
                stroke="#DFEEFF"
                strokeOpacity="0.72"
                strokeWidth="1.25"
              />
              <ellipse cx={cupCenterX} cy="370" rx="33.5" ry="4.5" fill="none" stroke="#FFFFFF" strokeOpacity="0.86" strokeWidth="1.9" />
              <path d={`M ${cupCenterX - 24} 376 L ${cupCenterX - 18} 454`} stroke="#FFFFFF" strokeOpacity="0.62" strokeWidth="3.2" strokeLinecap="round" />
              <path d={`M ${cupCenterX + 22} 380 L ${cupCenterX + 18} 450`} stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx={cupCenterX - 12} cy="422" r="1.4" fill="#FFFFFF" opacity="0.58" />
              <circle cx={cupCenterX + 13} cy="430" r="1.6" fill="#FFFFFF" opacity="0.52" />
              <circle cx={cupCenterX + 8} cy="416" r="1.1" fill="#FFFFFF" opacity="0.48" />
            </g>

            {/* ================= SLOTTED STAINLESS DRIP TRAY ================= */}
            <g>
              <polygon points="102,450 818,450 834,470 86,470" fill="url(#pg-f-steel-h)" stroke="#45546B" strokeWidth="1.1" />
              <polygon points="120,454 800,454 810,466 110,466" fill="#101829" />
              {Array.from({ length: 28 }).map((_, i) => (
                <rect key={i} x={130 + i * 24} y="456" width="15.5" height="8" rx="1.5" fill="#B8C6DA" opacity="0.76" />
              ))}
              <rect x="86" y="470" width="748" height="22" rx="2" fill="url(#pg-f-drip)" stroke="#3A485E" strokeWidth="1.2" />
              <line x1="88" y1="472" x2="832" y2="472" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.76" />
              <circle cx={cupCenterX - 46} cy="460" r="2.1" fill="#EAF4FF" opacity="0.82" />
              <circle cx={cupCenterX + 44} cy="462" r="1.6" fill="#EAF4FF" opacity="0.72" />
              <circle cx={cupCenterX + 55} cy="458" r="1.2" fill="#FFFFFF" opacity="0.6" />
            </g>
          </g>
        </svg>
      ) : (
        /* ================= BEHIND THE COUNTER VIEW (100% CLEAN HOSE ROUTING!) ================= */
        <svg
          className="pg-stage-svg"
          viewBox="0 0 920 580"
          role="img"
          aria-label="Behind the soda fountain counter: six 5-gallon bag-in-box syrup cartons on a galvanized steel rack, neatly routed braided syrup hoses, pneumatic pumps, stainless carbonator, and a CO2 gas cylinder with brass pressure regulator"
        >
          <defs>
            <pattern id="pg-b-blocks" width="88" height="44" patternUnits="userSpaceOnUse">
              <rect width="88" height="44" fill="#10182E" />
              <path d="M0 22 H88 M44 0 V22 M0 22 V44 M88 22 V44 M0 44 H88" stroke="#1B2848" strokeWidth="1.2" />
              <rect x="2" y="2" width="40" height="18" fill="#15213E" opacity="0.58" />
              <rect x="46" y="24" width="40" height="18" fill="#131E38" opacity="0.55" />
            </pattern>

            <radialGradient id="pg-b-lamp" cx="46%" cy="2%" r="76%">
              <stop offset="0%" stopColor="#6588D6" stopOpacity="0.34" />
              <stop offset="55%" stopColor="#1B2A52" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#080E1E" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="pg-b-co2-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#D62323" stopOpacity="0.32" />
              <stop offset="65%" stopColor="#E8C56B" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#D62323" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="pg-b-galv" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#56647B" />
              <stop offset="28%" stopColor="#B0BED1" />
              <stop offset="56%" stopColor="#7A89A0" />
              <stop offset="86%" stopColor="#C2CFE2" />
              <stop offset="100%" stopColor="#445064" />
            </linearGradient>

            <linearGradient id="pg-b-kraft-front" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#DAB27E" />
              <stop offset="52%" stopColor="#C2935B" />
              <stop offset="100%" stopColor="#A4743E" />
            </linearGradient>

            <linearGradient id="pg-b-kraft-top" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#E8C798" />
              <stop offset="100%" stopColor="#CB9E65" />
            </linearGradient>

            <linearGradient id="pg-b-kraft-side" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#926432" />
              <stop offset="100%" stopColor="#69451F" />
            </linearGradient>

            <linearGradient id="pg-b-co2-body" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#445166" />
              <stop offset="16%" stopColor="#94A4BD" />
              <stop offset="30%" stopColor="#EFF5FD" />
              <stop offset="46%" stopColor="#B5C4D9" />
              <stop offset="72%" stopColor="#66768F" />
              <stop offset="90%" stopColor="#8C9CB3" />
              <stop offset="100%" stopColor="#323D50" />
            </linearGradient>

            <linearGradient id="pg-b-brass" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F9E3A1" />
              <stop offset="40%" stopColor="#D8AA49" />
              <stop offset="78%" stopColor="#9D721E" />
              <stop offset="100%" stopColor="#6B4B10" />
            </linearGradient>

            <linearGradient id="pg-b-steel" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#EEF3FA" />
              <stop offset="48%" stopColor="#ABB9CE" />
              <stop offset="100%" stopColor="#5E6D86" />
            </linearGradient>

            <linearGradient id="pg-b-floor" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1B263E" />
              <stop offset="100%" stopColor="#0A1020" />
            </linearGradient>

            <filter id="pg-b-shadow" x="-10%" y="-10%" width="125%" height="125%">
              <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#030712" floodOpacity="0.58" />
            </filter>
          </defs>

          <rect width="920" height="520" fill="url(#pg-b-blocks)" />
          <rect width="920" height="520" fill="url(#pg-b-lamp)" />

          {/* Utility floor, baseboard & stainless floor drain grate */}
          <rect x="0" y="514" width="920" height="66" fill="url(#pg-b-floor)" />
          <rect x="0" y="508" width="920" height="7" fill="#2A3856" />
          <line x1="0" y1="508" x2="920" y2="508" stroke="#7589AD" strokeWidth="1" opacity="0.48" />
          {/* Utility floor drain */}
          <rect x="614" y="544" width="66" height="14" rx="2" fill="#0B1120" stroke="#364869" strokeWidth="1" />
          {[622, 632, 642, 652, 662, 672].map((dx) => (
            <line key={dx} x1={dx} y1="546" x2={dx} y2="556" stroke="#53688C" strokeWidth="1.5" />
          ))}

          {/* ================= WALL PASS-THROUGH MANIFOLD ================= */}
          <g>
            <rect x="114" y="18" width="548" height="44" rx="4" fill="url(#pg-b-steel)" stroke="#3B4962" strokeWidth="1.2" />
            <rect x="122" y="24" width="532" height="16" rx="2" fill="#0D162E" />
            <text x="134" y="35.5" fill="#D8E5FC" fontFamily="IBM Plex Mono, monospace" fontSize="9.4" letterSpacing="1.2">
              THROUGH-WALL CHASE TO FRONT NOZZLES 01–06
            </text>
            <text x="642" y="35.5" textAnchor="end" fill="#E8C56B" fontFamily="IBM Plex Mono, monospace" fontSize="9.4" letterSpacing="1">
              CHILLED TRUNK
            </text>

            {BIB_LAYOUT.map((slot, idx) => {
              const valve = COUNTER_VALVES[idx]!;
              const isSelected = selectedId === valve.id;
              return (
                <g key={slot.id}>
                  <rect
                    x={slot.portX - 16}
                    y="44"
                    width="32"
                    height="22"
                    rx="2"
                    fill={isSelected ? valve.accent : "#172340"}
                    stroke={isSelected ? "#E8C56B" : "#5D7094"}
                    strokeWidth={isSelected ? 1.8 : 1}
                  />
                  <text x={slot.portX} y="58.5" textAnchor="middle" fill="#FFFFFF" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="600">
                    {valve.slot}
                  </text>
                </g>
              );
            })}
          </g>

          {/* ================= PNEUMATIC SYRUP PUMP BOARD (DISCHARGE PIPES BEHIND BRIDGE PLATE!) ================= */}
          <g>
            {/* Board backplate */}
            <rect x="114" y="96" width="526" height="60" rx="3" fill="#131E38" stroke="#364A73" strokeWidth="1.2" />

            {/* Discharge hoses behind the header rail */}
            {BIB_LAYOUT.map((slot, idx) => {
              const valve = COUNTER_VALVES[idx]!;
              const px = slot.portX;
              const isSelected = selectedId === valve.id;
              return (
                <g key={`up-${slot.id}`}>
                  <path d={`M ${px} 120 L ${px} 66`} fill="none" stroke="#0A1020" strokeWidth={isSelected ? 8 : 6} strokeOpacity="0.7" strokeLinecap="round" />
                  <path d={`M ${px} 120 L ${px} 66`} fill="none" stroke={valve.hoseColor} strokeWidth={isSelected ? 5.5 : 3.8} strokeOpacity={isSelected ? 1 : 0.78} strokeLinecap="round" />
                  <path d={`M ${px} 120 L ${px} 66`} fill="none" stroke="#FFFFFF" strokeWidth="1.3" strokeOpacity={isSelected ? 0.85 : 0.32} className={isSelected ? "pg-flow-dash" : undefined} />
                </g>
              );
            })}

            {/* Unobstructed mounting bridge rail drawn OVER pipes so text is 100% crisp */}
            <rect x="114" y="96" width="526" height="19" rx="2" fill="#0B1328" stroke="#384E7A" strokeWidth="1" />
            <text x="128" y="109" fill="#B6CAE8" fontFamily="IBM Plex Mono, monospace" fontSize="8.8" letterSpacing="1.3">
              PNEUMATIC BIB SYRUP PUMPS · CO2 DRIVEN
            </text>
            <text x="628" y="109" textAnchor="end" fill="#E8C56B" fontFamily="IBM Plex Mono, monospace" fontSize="8.2" letterSpacing="1">
              6-LINE BOARD
            </text>

            {/* Pump bodies */}
            {BIB_LAYOUT.map((slot, idx) => {
              const valve = COUNTER_VALVES[idx]!;
              const px = slot.portX;
              const isSelected = selectedId === valve.id;
              return (
                <g key={`pump-${slot.id}`}>
                  <rect
                    x={px - 22}
                    y="120"
                    width="44"
                    height="30"
                    rx="4"
                    fill={isSelected ? "#263D70" : "#1C2844"}
                    stroke={isSelected ? "#E8C56B" : "#5A6E94"}
                    strokeWidth={isSelected ? 1.8 : 1}
                  />
                  <circle cx={px} cy="135" r="8" fill="#0D1528" stroke={valve.hoseColor} strokeWidth="2.2" />
                  <circle cx={px} cy="135" r="2.6" fill={isSelected ? "#E8C56B" : "#9FB4D9"} />
                </g>
              );
            })}
          </g>

          {/* ================= GALVANIZED SLOTTED STEEL BIB RACK ================= */}
          <g filter="url(#pg-b-shadow)">
            <ellipse cx="338" cy="528" rx="284" ry="13" fill="#040812" opacity="0.74" />

            {/* Rear steel rack posts */}
            <rect x="90" y="180" width="12" height="336" fill="#39455B" />
            <rect x="594" y="180" width="12" height="336" fill="#39455B" />

            {/* Vertical stainless hose chase bracket on right side */}
            <rect x="590" y="182" width="38" height="206" rx="2" fill="#121C34" stroke="#36486E" strokeWidth="1" opacity="0.82" />

            {/* Upper & lower angled steel shelves */}
            <polygon points="72,348 588,348 604,338 88,338" fill="#5D6B82" stroke="#303C52" strokeWidth="1" />
            <rect x="72" y="348" width="516" height="10" fill="url(#pg-b-galv)" stroke="#303C52" strokeWidth="1" />

            <polygon points="72,508 588,508 604,498 88,498" fill="#5D6B82" stroke="#303C52" strokeWidth="1" />
            <rect x="72" y="508" width="516" height="10" fill="url(#pg-b-galv)" stroke="#303C52" strokeWidth="1" />

            {/* Under-upper-shelf stainless hose raceway tray */}
            <rect x="84" y="358" width="500" height="18" fill="#141F38" stroke="#384B70" strokeWidth="1" />

            {/* Front slotted uprights */}
            <rect x="66" y="182" width="16" height="346" rx="1" fill="url(#pg-b-galv)" stroke="#2C364A" strokeWidth="1.2" />
            <rect x="576" y="182" width="16" height="346" rx="1" fill="url(#pg-b-galv)" stroke="#2C364A" strokeWidth="1.2" />

            {Array.from({ length: 13 }).map((_, i) => (
              <g key={i}>
                <rect x="71" y={196 + i * 24} width="6" height="10" rx="1.5" fill="#1B2437" />
                <rect x="581" y={196 + i * 24} width="6" height="10" rx="1.5" fill="#1B2437" />
              </g>
            ))}

            <rect x="62" y="524" width="24" height="7" rx="1.5" fill="#0B101E" />
            <rect x="572" y="524" width="24" height="7" rx="1.5" fill="#0B101E" />

            {/* ================= SIX 3D CORRUGATED KRAFT 5-GALLON BIB CARTONS ================= */}
            {BIB_LAYOUT.map((box, idx) => {
              const valve = COUNTER_VALVES[idx]!;
              const isSelected = selectedId === valve.id;
              const bx = box.x;
              const by = box.y;
              const bw = 134;
              const bh = 120;
              const qcdX = bx + bw - 22;
              const qcdY = by + bh - 22;

              return (
                <g
                  key={valve.id}
                  role="button"
                  tabIndex={0}
                  style={{ cursor: "pointer" }}
                  onClick={() => onSelect(valve.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelect(valve.id);
                    }
                  }}
                  aria-label={`Select behind-counter carton ${valve.slot}: ${valve.name}`}
                >
                  {/* Perspective top flap */}
                  <polygon
                    points={`${bx},${by} ${bx + 12},${by - 11} ${bx + bw + 12},${by - 11} ${bx + bw},${by}`}
                    fill="url(#pg-b-kraft-top)"
                    stroke="#6F4A23"
                    strokeWidth="1"
                  />
                  <polygon
                    points={`${bx + 54},${by} ${bx + 66},${by - 11} ${bx + 84},${by - 11} ${bx + 72},${by}`}
                    fill="#ECDAC0"
                    opacity="0.7"
                  />
                  {/* Shaded right depth side */}
                  <polygon
                    points={`${bx + bw},${by} ${bx + bw + 12},${by - 11} ${bx + bw + 12},${by + bh - 11} ${bx + bw},${by + bh}`}
                    fill="url(#pg-b-kraft-side)"
                    stroke="#5A3B1B"
                    strokeWidth="1"
                  />
                  {/* Main corrugated front panel */}
                  <rect
                    x={bx}
                    y={by}
                    width={bw}
                    height={bh}
                    rx="2"
                    fill="url(#pg-b-kraft-front)"
                    stroke={isSelected ? "#E8C56B" : "#6E4922"}
                    strokeWidth={isSelected ? 2.6 : 1.1}
                  />
                  {[22, 46, 70, 94, 116].map((rx) => (
                    <line key={rx} x1={bx + rx} y1={by + 2} x2={bx + rx} y2={by + bh - 2} stroke="#7D5427" strokeOpacity="0.16" strokeWidth="1" />
                  ))}

                  {/* Flavor shipping band */}
                  <rect x={bx + 6} y={by + 8} width={bw - 12} height="47" rx="1.5" fill={valve.accent} />
                  <rect x={bx + 6} y={by + 8} width={bw - 12} height="13" fill="#0B1120" fillOpacity="0.3" />
                  <text x={bx + 12} y={by + 17.5} fill="#FFFFFF" fontFamily="IBM Plex Mono, monospace" fontSize="8.4" fontWeight="600" letterSpacing="0.8">
                    LINE {valve.slot}
                  </text>
                  <text x={bx + bw - 12} y={by + 17.5} textAnchor="end" fill="#E8C56B" fontFamily="IBM Plex Mono, monospace" fontSize="7.8">
                    {valve.pack.startsWith("5 gal") ? "5 GAL BIB" : "BASE"}
                  </text>
                  <text
                    x={bx + 12}
                    y={by + 39}
                    fill="#FFFFFF"
                    fontFamily="Barlow Condensed, Arial Narrow, sans-serif"
                    fontWeight="800"
                    fontSize={valve.shortLabel.length > 8 ? "17.5" : "20.5"}
                    letterSpacing="0.5"
                  >
                    {valve.shortLabel}
                  </text>
                  <text x={bx + 12} y={by + 50.5} fill="#FFFFFF" fillOpacity="0.86" fontFamily="IBM Plex Mono, monospace" fontSize="7.4" letterSpacing="0.5">
                    {valve.brand.toUpperCase()}
                  </text>

                  {/* Die-cut handle slot & carton stencil */}
                  <rect x={bx + 10} y={by + 64} width="48" height="8" rx="4" fill="#6F4922" opacity="0.58" />
                  <text x={bx + 10} y={by + 88} fill="#3D250D" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="600">
                    POST-MIX
                  </text>
                  <text x={bx + 10} y={by + 100} fill="#4D3012" fontFamily="IBM Plex Mono, monospace" fontSize="7.4">
                    SYRUP CARTON
                  </text>
                  {valve.guamNote && (
                    <>
                      <rect x={bx + 8} y={by + 104} width="72" height="11" rx="1" fill="#121B38" />
                      <text x={bx + 12} y={by + 112} fill="#E8C56B" fontFamily="IBM Plex Mono, monospace" fontSize="6.8">
                        GUAM KDP LINE
                      </text>
                    </>
                  )}

                  {/* Die-cut port & black molded QCD elbow with stainless clamp collar */}
                  <circle cx={qcdX} cy={qcdY} r="14" fill="#4B2F12" stroke="#7A5024" strokeWidth="1.2" />
                  <circle cx={qcdX} cy={qcdY} r="10" fill="#1A2231" stroke="#576885" strokeWidth="1" />
                  <rect x={qcdX - 6.5} y={qcdY - 4.5} width="13" height="9" rx="2" fill="#0B101C" stroke="#8CA0C4" strokeWidth="1" />
                  <circle cx={qcdX} cy={qcdY} r="3" fill={valve.hoseColor} />
                </g>
              );
            })}

            {/* ================= NEATLY ROUTED BRAIDED SYRUP HOSES (100% CLEAR OF ALL LABELS!) ================= */}
            {BIB_LAYOUT.map((box, idx) => {
              const valve = COUNTER_VALVES[idx]!;
              const isSelected = selectedId === valve.id;
              const qcdX = box.x + 134 - 22;
              const qcdY = box.y + 120 - 22;
              const d = hosePathForBox(idx, qcdX, qcdY, box.portX);
              return (
                <g key={`hose-${valve.id}`} style={{ pointerEvents: "none" }}>
                  <path d={d} fill="none" stroke="#080D1B" strokeWidth={isSelected ? 8 : 5.4} strokeOpacity="0.65" strokeLinecap="round" strokeLinejoin="round" />
                  <path d={d} fill="none" stroke={valve.hoseColor} strokeWidth={isSelected ? 5.2 : 3.2} strokeOpacity={isSelected ? 1 : 0.78} strokeLinecap="round" strokeLinejoin="round" />
                  <path
                    d={d}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.15"
                    strokeOpacity={isSelected ? 0.88 : 0.3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={isSelected ? "pg-flow-dash" : undefined}
                  />
                </g>
              );
            })}
          </g>

          {/* ================= COMMERCIAL CO2 CYLINDER, BRASS REGULATOR & CARBONATOR ================= */}
          <g
            role="button"
            tabIndex={0}
            style={{ cursor: "pointer" }}
            onClick={() => onSelect("co2")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect("co2");
              }
            }}
            aria-label={`Select behind-counter gas supply: ${CO2_UNIT.name}`}
            filter="url(#pg-b-shadow)"
          >
            {selectedId === "co2" && <ellipse cx="786" cy="340" rx="115" ry="200" fill="url(#pg-b-co2-glow)" />}

            {/* Wall-mounted Stainless Carbonator Assembly */}
            <rect x="684" y="96" width="108" height="72" rx="4" fill="url(#pg-b-steel)" stroke="#3B4A62" strokeWidth="1.2" />
            <rect x="692" y="104" width="92" height="24" rx="2" fill="#0D162E" />
            <text x="738" y="119.5" textAnchor="middle" fill="#D8E6FC" fontFamily="IBM Plex Mono, monospace" fontSize="9" letterSpacing="0.9">
              CARBONATOR
            </text>
            <circle cx="710" cy="148" r="7.5" fill="#152038" stroke="#596E92" strokeWidth="1.5" />
            <circle cx="738" cy="148" r="7.5" fill="#152038" stroke="#596E92" strokeWidth="1.5" />
            <circle cx="766" cy="148" r="4.5" fill="#46D17D" />

            {/* Insulated Armaflex cold trunk bundle */}
            <path d="M 738 96 C 738 50, 694 42, 662 42" fill="none" stroke="#090F1E" strokeWidth="16" strokeLinecap="round" />
            <path d="M 738 96 C 738 50, 694 42, 662 42" fill="none" stroke="#42557D" strokeWidth="2.2" strokeDasharray="4 7" />

            {/* High-pressure red CO2 gas supply line */}
            <path d="M 744 214 C 710 214, 710 184, 710 168" fill="none" stroke="#D62323" strokeWidth={selectedId === "co2" ? 6.2 : 4.6} strokeLinecap="round" />
            <path d="M 744 214 C 710 214, 710 184, 710 168" fill="none" stroke="#FFFFFF" strokeWidth="1.3" strokeOpacity="0.65" className={selectedId === "co2" ? "pg-flow-dash" : undefined} />
            <path d="M 710 148 C 670 148, 662 135, 640 135" fill="none" stroke="#D62323" strokeWidth="3.2" strokeOpacity="0.88" strokeLinecap="round" />

            <ellipse cx="786" cy="528" rx="64" ry="12" fill="#030712" opacity="0.76" />

            {/* Heavy Brushed-Aluminum Commercial CO2 Cylinder */}
            <path
              d="M 732 284 Q 732 238 764 230 L 764 216 L 808 216 L 808 230 Q 840 238 840 284 L 840 518 Q 840 528 786 528 Q 732 528 732 518 Z"
              fill="url(#pg-b-co2-body)"
              stroke={selectedId === "co2" ? "#E8C56B" : "#3B4A62"}
              strokeWidth={selectedId === "co2" ? 2.4 : 1.3}
            />
            <ellipse cx="786" cy="278" rx="53" ry="6" fill="none" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="1.4" />
            <rect x="752" y="286" width="12" height="230" rx="6" fill="#FFFFFF" opacity="0.2" />

            {/* Brass collar, hex nut & Crimson Shutoff Handwheel */}
            <rect x="760" y="208" width="52" height="12" rx="2" fill="url(#pg-b-brass)" stroke="#5A3F0E" strokeWidth="1" />
            <rect x="776" y="182" width="20" height="28" rx="2" fill="url(#pg-b-brass)" stroke="#5A3F0E" strokeWidth="1" />
            <rect x="756" y="168" width="60" height="14" rx="5" fill="#D62323" stroke="#761010" strokeWidth="1.2" />
            <line x1="766" y1="169" x2="766" y2="181" stroke="#FF9999" strokeWidth="1.6" opacity="0.65" />
            <line x1="786" y1="169" x2="786" y2="181" stroke="#761010" strokeWidth="2" />
            <line x1="806" y1="169" x2="806" y2="181" stroke="#761010" strokeWidth="2" />

            {/* Machined Brass Dual-Dial Pressure Regulator */}
            <rect x="734" y="198" width="44" height="18" rx="3" fill="url(#pg-b-brass)" stroke="#5A3F0E" strokeWidth="1" />
            {/* Left gauge (Line PSI) */}
            <circle cx="718" cy="204" r="19" fill="url(#pg-b-brass)" stroke="#5A3F0E" strokeWidth="1.2" />
            <circle cx="718" cy="204" r="14.5" fill="#FAFBFD" stroke="#283347" strokeWidth="0.9" />
            <circle cx="718" cy="204" r="11" fill="none" stroke="#8595B0" strokeWidth="1" strokeDasharray="1.5 3.2" />
            <path d="M 723 193 A 11 11 0 0 1 730 206" fill="none" stroke="#D62323" strokeWidth="2.5" />
            <line x1="718" y1="204" x2="725" y2="197" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="718" cy="204" r="2.2" fill="#D62323" />
            {/* Upper gauge (Tank PSI) */}
            <circle cx="748" cy="178" r="17" fill="url(#pg-b-brass)" stroke="#5A3F0E" strokeWidth="1.2" />
            <circle cx="748" cy="178" r="12.5" fill="#FAFBFD" stroke="#283347" strokeWidth="0.9" />
            <circle cx="748" cy="178" r="9.5" fill="none" stroke="#8595B0" strokeWidth="0.9" strokeDasharray="1.4 2.9" />
            <path d="M 753 168 A 9.5 9.5 0 0 1 758 180" fill="none" stroke="#D62323" strokeWidth="2" />
            <line x1="748" y1="178" x2="755" y2="174" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="748" cy="178" r="2" fill="#0F172A" />

            {/* Heavy wall safety bracket & steel restraining chain */}
            <rect x="844" y="338" width="22" height="44" rx="2" fill="#3B4962" stroke="#1E2738" strokeWidth="1" />
            <circle cx="855" cy="348" r="2.5" fill="#9BB0D4" />
            <circle cx="855" cy="372" r="2.5" fill="#9BB0D4" />
            <path d="M 728 360 Q 786 374 848 360" fill="none" stroke="#141C2E" strokeWidth="7" strokeLinecap="round" />
            <path d="M 728 360 Q 786 374 848 360" fill="none" stroke="#B8C7DE" strokeWidth="4" strokeDasharray="6 4" strokeLinecap="round" />

            {/* Cylinder stencil plate */}
            <rect x="744" y="392" width="84" height="86" rx="3" fill="#0E1831" fillOpacity="0.86" stroke={selectedId === "co2" ? "#E8C56B" : "#4E638C"} strokeWidth="1.2" />
            <text x="786" y="424" textAnchor="middle" fill="#FFFFFF" fontFamily="Barlow Condensed, Arial Narrow, sans-serif" fontWeight="800" fontSize="34" letterSpacing="1">
              CO2
            </text>
            <text x="786" y="442" textAnchor="middle" fill="#E8C56B" fontFamily="IBM Plex Mono, monospace" fontSize="8.8" letterSpacing="0.8">
              FOUNTAIN GAS
            </text>
            <line x1="756" y1="451" x2="816" y2="451" stroke="#394E78" strokeWidth="1" />
            <text x="786" y="466" textAnchor="middle" fill="#BDD0EE" fontFamily="IBM Plex Mono, monospace" fontSize="7.8" letterSpacing="0.6">
              PEPSI GUAM
            </text>
          </g>
        </svg>
      )}

      {/* Synced tap strip for phone & keyboard selection */}
      <div className="pg-slot-strip" role="group" aria-label="Choose a fountain line or CO2 tank to inspect">
        {COUNTER_VALVES.map((valve) => {
          const active = selectedId === valve.id;
          return (
            <button
              key={valve.id}
              type="button"
              className="pg-slot-btn"
              aria-pressed={active}
              style={{ ["--slot-color" as string]: valve.accent }}
              onClick={() => onSelect(valve.id)}
            >
              <span className="pg-slot-code">L{valve.slot}</span>
              <span className="pg-slot-name">{valve.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          className="pg-slot-btn pg-slot-co2"
          aria-pressed={selectedId === "co2"}
          style={{ ["--slot-color" as string]: CO2_UNIT.accent }}
          onClick={() => {
            onSelect("co2");
            if (side === "front") onToggleSide("behind");
          }}
        >
          <span className="pg-slot-code">GAS</span>
          <span className="pg-slot-name">CO2 TANK</span>
        </button>
      </div>
    </div>
  );
}
