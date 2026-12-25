import { HARMON_STATIONS, type HarmonStation } from "./data";

interface HarmonLineArtProps {
  selectedId: HarmonStation["id"];
  onSelect: (id: HarmonStation["id"]) => void;
}

const STATION_X: Record<HarmonStation["id"], number> = {
  "chamorro-punch": 145,
  "chamorro-cha": 355,
  "hanom-water": 565,
  "packaged-ice": 775,
};

export function HarmonLineArt({ selectedId, onSelect }: HarmonLineArtProps) {
  const spotX = STATION_X[selectedId] ?? 145;

  return (
    <svg
      className="pg-stage-svg"
      viewBox="0 0 920 310"
      role="img"
      aria-label="Illustrated Harmon Industrial Park local bottling and packaging line: Chamorro Punch, Chamorro Cha Lemon Tea, Hanom / Tropicool locally bottled water, and locally packaged ice under the 2026 Guam Product Seal"
    >
      <defs>
        <linearGradient id="pg-h-wall" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#101936" />
          <stop offset="68%" stopColor="#172448" />
          <stop offset="100%" stopColor="#0E152B" />
        </linearGradient>

        {/* Overhead fill-station spotlight cone for selected station (replaces wireframe box!) */}
        <linearGradient id="pg-h-spot" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E8C56B" stopOpacity="0.28" />
          <stop offset="65%" stopColor="#5C86E6" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#5C86E6" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="pg-h-deck" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#EEF4FB" />
          <stop offset="28%" stopColor="#B8C5D8" />
          <stop offset="68%" stopColor="#7C8CA4" />
          <stop offset="100%" stopColor="#46546A" />
        </linearGradient>

        <linearGradient id="pg-h-punch" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#8A1220" />
          <stop offset="30%" stopColor="#E33947" />
          <stop offset="66%" stopColor="#A61827" />
          <stop offset="100%" stopColor="#650C16" />
        </linearGradient>

        <linearGradient id="pg-h-tea" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#57290B" />
          <stop offset="30%" stopColor="#BA6620" />
          <stop offset="68%" stopColor="#753910" />
          <stop offset="100%" stopColor="#401E07" />
        </linearGradient>

        <linearGradient id="pg-h-water" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#74B0E6" stopOpacity="0.68" />
          <stop offset="30%" stopColor="#EDF7FF" stopOpacity="0.92" />
          <stop offset="65%" stopColor="#8EC5F2" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#4A88C2" stopOpacity="0.76" />
        </linearGradient>

        <linearGradient id="pg-h-icebag" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F6FAFF" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#CCE3FA" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#82B2DE" stopOpacity="0.88" />
        </linearGradient>

        <filter id="pg-h-shadow" x="-15%" y="-15%" width="130%" height="135%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#040814" floodOpacity="0.5" />
        </filter>
      </defs>

      {/* Plant bay wall */}
      <rect width="920" height="310" fill="url(#pg-h-wall)" />

      {/* Subtle architectural steel panels */}
      {Array.from({ length: 18 }).map((_, i) => (
        <line key={i} x1={32 + i * 52} y1="0" x2={32 + i * 52} y2="240" stroke="#FFFFFF" strokeOpacity="0.035" strokeWidth="1" />
      ))}

      {/* Soft overhead inspection light cone on the active station */}
      <polygon points={`${spotX - 30},72 ${spotX + 30},72 ${spotX + 94},246 ${spotX - 94},246`} fill="url(#pg-h-spot)" />

      {/* Overhead plant inspection bar */}
      <rect x="28" y="16" width="864" height="34" rx="3" fill="#0A1124" stroke="#2D4273" strokeWidth="1" />
      <text x="44" y="37" fill="#E8C56B" fontFamily="IBM Plex Mono, monospace" fontSize="10.5" letterSpacing="1.3">
        2026 GUAM PRODUCT SEAL · HARMON INDUSTRIAL PARK BOTTLING &amp; ICE LINE
      </text>
      <text x="876" y="37" textAnchor="end" fill="#9BB3DC" fontFamily="IBM Plex Mono, monospace" fontSize="10" letterSpacing="1">
        210 ROJAS ST. · TAMUNING
      </text>

      {/* Overhead stainless fill-head gantry */}
      <rect x="0" y="62" width="920" height="8" fill="#32446B" />
      {[145, 355, 565].map((gx) => (
        <g key={gx}>
          <rect x={gx - 14} y="62" width="28" height="24" rx="2" fill="url(#pg-h-deck)" stroke="#2A3752" strokeWidth="1" />
          <rect x={gx - 6} y="86" width="12" height="10" fill="#7D91B2" />
        </g>
      ))}
      <path d="M742 62 L808 62 L795 94 L755 94 Z" fill="url(#pg-h-deck)" stroke="#2A3752" strokeWidth="1" />

      {/* Stainless Conveyor Belt & Guide Rails */}
      <rect x="0" y="236" width="920" height="16" fill="#1D2B48" />
      <rect x="0" y="246" width="920" height="30" fill="url(#pg-h-deck)" stroke="#2C3A54" strokeWidth="1.2" />
      <line x1="0" y1="248" x2="920" y2="248" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.76" />
      {Array.from({ length: 15 }).map((_, i) => (
        <circle key={i} cx={44 + i * 60} cy="261" r="4.8" fill="#2A3852" stroke="#CBD7E8" strokeWidth="1.2" />
      ))}
      <rect x="0" y="276" width="920" height="34" fill="#0A1022" />
      {/* Solid active station bar on lower apron */}
      <rect x={spotX - 58} y="276" width="116" height="3" fill="#E8C56B" />
      {/* Guide rail behind bottles */}
      <rect x="0" y="206" width="920" height="4" fill="#90A4C4" opacity="0.52" />

      {/* ================= STATION 1: CHAMORRO PUNCH (x=145) ================= */}
      <g
        role="button"
        tabIndex={0}
        style={{ cursor: "pointer" }}
        onClick={() => onSelect("chamorro-punch")}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect("chamorro-punch");
          }
        }}
        aria-label="Inspect Chamorro Punch"
        filter="url(#pg-h-shadow)"
      >
        <ellipse cx="145" cy="244" rx="34" ry="6" fill="#060A16" opacity="0.62" />
        {/* Knurled cap */}
        <rect x="131" y="108" width="28" height="14" rx="2.5" fill="#F4F7FC" stroke="#7A8AA6" strokeWidth="1" />
        <rect x="130" y="122" width="30" height="4" rx="1" fill="#DCE4F0" />
        {/* Contoured PET bottle */}
        <path
          d="M134 126 L156 126 L174 156 L174 238 Q174 245 145 245 Q116 245 116 238 L116 156 Z"
          fill="url(#pg-h-punch)"
          stroke={selectedId === "chamorro-punch" ? "#FFE4A3" : "#F7D0D5"}
          strokeOpacity={selectedId === "chamorro-punch" ? 0.85 : 0.45}
          strokeWidth={selectedId === "chamorro-punch" ? 1.8 : 1.2}
        />
        {/* Meniscus line */}
        <ellipse cx="145" cy="144" rx="22" ry="3" fill="#FFFFFF" opacity="0.22" />
        {/* Crisp label band (wider, centered, zero edge clipping!) */}
        <rect x="116" y="164" width="58" height="54" fill="#B51B29" stroke="#F8E2E4" strokeOpacity="0.55" strokeWidth="0.9" />
        <rect x="116" y="164" width="58" height="13" fill="#121B38" />
        <text x="145" y="173.5" textAnchor="middle" fill="#E8C56B" fontFamily="IBM Plex Mono, monospace" fontSize="6.6" letterSpacing="0.5">
          GUAM SEAL
        </text>
        <text x="145" y="194" textAnchor="middle" fill="#FFFFFF" fontFamily="Barlow Condensed, sans-serif" fontWeight="800" fontSize="13.5" letterSpacing="0.4">
          CHAMORRO
        </text>
        <text x="145" y="210" textAnchor="middle" fill="#FFE8A8" fontFamily="Barlow Condensed, sans-serif" fontWeight="800" fontSize="16" letterSpacing="0.8">
          PUNCH
        </text>
        <path d="M125 156 L125 234" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="4" strokeLinecap="round" />
        <text x="145" y="298" textAnchor="middle" fill={selectedId === "chamorro-punch" ? "#E8C56B" : "#B9CBE8"} fontFamily="IBM Plex Mono, monospace" fontSize="10" letterSpacing="0.8">
          01 · CHAMORRO PUNCH
        </text>
      </g>

      {/* ================= STATION 2: CHAMORRO CHA LEMON TEA (x=355) ================= */}
      <g
        role="button"
        tabIndex={0}
        style={{ cursor: "pointer" }}
        onClick={() => onSelect("chamorro-cha")}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect("chamorro-cha");
          }
        }}
        aria-label="Inspect Chamorro Cha Lemon Tea"
        filter="url(#pg-h-shadow)"
      >
        <ellipse cx="355" cy="244" rx="34" ry="6" fill="#060A16" opacity="0.62" />
        <rect x="341" y="108" width="28" height="14" rx="2.5" fill="#F8FAFC" stroke="#7A8AA6" strokeWidth="1" />
        <rect x="340" y="122" width="30" height="4" rx="1" fill="#DCE4F0" />
        <path
          d="M344 126 L366 126 L384 156 L384 238 Q384 245 355 245 Q326 245 326 238 L326 156 Z"
          fill="url(#pg-h-tea)"
          stroke={selectedId === "chamorro-cha" ? "#FFE4A3" : "#F5DAB0"}
          strokeOpacity={selectedId === "chamorro-cha" ? 0.85 : 0.45}
          strokeWidth={selectedId === "chamorro-cha" ? 1.8 : 1.2}
        />
        <ellipse cx="355" cy="144" rx="22" ry="3" fill="#FFFFFF" opacity="0.22" />
        <rect x="326" y="164" width="58" height="54" fill="#D04038" stroke="#F8E2A8" strokeOpacity="0.65" strokeWidth="0.9" />
        <rect x="326" y="205" width="58" height="13" fill="#F0D88A" />
        <text x="355" y="180" textAnchor="middle" fill="#FCE59B" fontFamily="Barlow Condensed, sans-serif" fontWeight="800" fontSize="12" letterSpacing="0.4">
          CHAMORRO
        </text>
        <text x="355" y="199" textAnchor="middle" fill="#FFFFFF" fontFamily="Barlow Condensed, sans-serif" fontWeight="800" fontSize="20" letterSpacing="1">
          CHA
        </text>
        <text x="355" y="214.5" textAnchor="middle" fill="#47230B" fontFamily="IBM Plex Mono, monospace" fontSize="7.2" fontWeight="600" letterSpacing="0.3">
          LEMON TEA
        </text>
        <path d="M335 156 L335 234" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="4" strokeLinecap="round" />
        <text x="355" y="298" textAnchor="middle" fill={selectedId === "chamorro-cha" ? "#E8C56B" : "#B9CBE8"} fontFamily="IBM Plex Mono, monospace" fontSize="10" letterSpacing="0.8">
          02 · CHAMORRO CHA
        </text>
      </g>

      {/* ================= STATION 3: LOCALLY BOTTLED WATER (x=565) ================= */}
      <g
        role="button"
        tabIndex={0}
        style={{ cursor: "pointer" }}
        onClick={() => onSelect("hanom-water")}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect("hanom-water");
          }
        }}
        aria-label="Inspect Locally Bottled Drinking Water"
        filter="url(#pg-h-shadow)"
      >
        <ellipse cx="565" cy="244" rx="34" ry="6" fill="#060A16" opacity="0.62" />
        <rect x="551" y="108" width="28" height="14" rx="2.5" fill="#D4EBFF" stroke="#6294C9" strokeWidth="1" />
        <rect x="550" y="122" width="30" height="4" rx="1" fill="#A9D2F5" />
        <path
          d="M554 126 L576 126 L594 156 L594 238 Q594 245 565 245 Q536 245 536 238 L536 156 Z"
          fill="url(#pg-h-water)"
          stroke={selectedId === "hanom-water" ? "#FFE4A3" : "#FFFFFF"}
          strokeOpacity={selectedId === "hanom-water" ? 0.9 : 0.72}
          strokeWidth={selectedId === "hanom-water" ? 1.8 : 1.3}
        />
        <line x1="539" y1="158" x2="591" y2="158" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1" />
        <line x1="539" y1="224" x2="591" y2="224" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1" />
        <rect x="536" y="166" width="58" height="48" fill="#1A4796" fillOpacity="0.94" stroke="#A6D4FF" strokeWidth="0.9" />
        <text x="565" y="182" textAnchor="middle" fill="#B8DCFF" fontFamily="IBM Plex Mono, monospace" fontSize="6.6" letterSpacing="0.5">
          GUAM WATER
        </text>
        <text x="565" y="203" textAnchor="middle" fill="#FFFFFF" fontFamily="Barlow Condensed, sans-serif" fontWeight="800" fontSize="17" letterSpacing="0.8">
          HANOM
        </text>
        <path d="M545 154 L545 234" stroke="#FFFFFF" strokeOpacity="0.68" strokeWidth="4.2" strokeLinecap="round" />
        <text x="565" y="298" textAnchor="middle" fill={selectedId === "hanom-water" ? "#E8C56B" : "#B9CBE8"} fontFamily="IBM Plex Mono, monospace" fontSize="10" letterSpacing="0.8">
          03 · DRINKING WATER
        </text>
      </g>

      {/* ================= STATION 4: LOCALLY PACKAGED ICE (x=775) ================= */}
      <g
        role="button"
        tabIndex={0}
        style={{ cursor: "pointer" }}
        onClick={() => onSelect("packaged-ice")}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect("packaged-ice");
          }
        }}
        aria-label="Inspect Locally Packaged Ice"
        filter="url(#pg-h-shadow)"
      >
        <ellipse cx="775" cy="244" rx="48" ry="7" fill="#060A16" opacity="0.62" />
        <path d="M757 108 L793 108 L783 126 L767 126 Z" fill="#D8ECFF" fillOpacity="0.88" stroke="#FFFFFF" strokeWidth="1" />
        <rect x="765" y="123" width="20" height="6" rx="2" fill="#26458E" stroke="#FFFFFF" strokeWidth="0.8" />
        <path
          d="M767 129 Q730 142 726 196 Q724 242 746 244 L804 244 Q826 242 824 196 Q820 142 783 129 Z"
          fill="url(#pg-h-icebag)"
          stroke={selectedId === "packaged-ice" ? "#FFE4A3" : "#FFFFFF"}
          strokeOpacity="0.9"
          strokeWidth={selectedId === "packaged-ice" ? 2 : 1.4}
        />
        <g opacity="0.78">
          <rect x="742" y="158" width="20" height="18" rx="3" transform="rotate(-12 752 167)" fill="#FFFFFF" stroke="#85B6E2" strokeWidth="1" />
          <rect x="766" y="152" width="22" height="19" rx="3" transform="rotate(14 777 161)" fill="#E4F3FF" stroke="#85B6E2" strokeWidth="1" />
          <rect x="786" y="168" width="20" height="18" rx="3" transform="rotate(-18 796 177)" fill="#FFFFFF" stroke="#85B6E2" strokeWidth="1" />
          <rect x="740" y="184" width="22" height="20" rx="3" transform="rotate(9 751 194)" fill="#DCEFFF" stroke="#7BAFD9" strokeWidth="1" />
          <rect x="764" y="182" width="21" height="20" rx="3" transform="rotate(-8 774 192)" fill="#FFFFFF" stroke="#7BAFD9" strokeWidth="1" />
          <rect x="786" y="196" width="21" height="19" rx="3" transform="rotate(16 796 205)" fill="#E4F3FF" stroke="#7BAFD9" strokeWidth="1" />
          <rect x="748" y="210" width="22" height="18" rx="3" transform="rotate(-6 759 219)" fill="#FFFFFF" stroke="#7BAFD9" strokeWidth="1" />
          <rect x="774" y="212" width="21" height="18" rx="3" transform="rotate(8 784 221)" fill="#DCEFFF" stroke="#7BAFD9" strokeWidth="1" />
        </g>
        <rect x="734" y="182" width="82" height="32" rx="2" fill="#101933" fillOpacity="0.92" />
        <text x="775" y="195" textAnchor="middle" fill="#E8C56B" fontFamily="IBM Plex Mono, monospace" fontSize="6.8" letterSpacing="0.8">
          HARMON PLANT
        </text>
        <text x="775" y="209" textAnchor="middle" fill="#FFFFFF" fontFamily="Barlow Condensed, sans-serif" fontWeight="800" fontSize="13.5" letterSpacing="0.8">
          PACKAGED ICE
        </text>
        <text x="775" y="298" textAnchor="middle" fill={selectedId === "packaged-ice" ? "#E8C56B" : "#B9CBE8"} fontFamily="IBM Plex Mono, monospace" fontSize="10" letterSpacing="0.8">
          04 · PACKAGED ICE
        </text>
      </g>

      <title>{HARMON_STATIONS.map((s) => s.name).join(", ")} — 2026 Guam Product Seal</title>
    </svg>
  );
}
