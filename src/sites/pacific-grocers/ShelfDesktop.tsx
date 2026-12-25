/**
 * Desktop store shelf illustration: one sunlit panoramic supermarket shelf running past
 * both edges of the viewport, lit from above like a real grocery aisle, stocked wall to wall
 * with plain unbranded pantry goods (front + recessed back row) and one unmistakable empty gap
 * centered directly above the yellow shelf-rail tag.
 */
export function ShelfDesktop({ active }: { active: boolean }) {
  return (
    <svg
      className="pg-shelf-svg pg-shelf-svg-desktop"
      viewBox="0 0 1600 328"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label="A sunlit store shelf stocked with unbranded cans, bottles, cartons, and rice sacks, with one empty gap in the center."
    >
      <defs>
        {/* Subtle perforated gondola pegboard texture */}
        <pattern id="pgd-peg" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="11" cy="11" r="1.25" fill="#9f998a" opacity="0.24" />
        </pattern>

        {/* Overhead shop lighting on the recessed gondola backwall */}
        <linearGradient id="pgd-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#cfc8b9" />
          <stop offset="10%" stopColor="#e5dfd2" />
          <stop offset="32%" stopColor="#f2eee4" />
          <stop offset="76%" stopColor="#e6e0d2" />
          <stop offset="100%" stopColor="#cbc4b4" />
        </linearGradient>

        {/* Warm overhead shop fluorescent cone lighting the open bay */}
        <radialGradient id="pgd-gap-light" cx="50%" cy="6%" r="58%">
          <stop offset="0%" stopColor="#fffef5" stopOpacity="0.95" />
          <stop offset="48%" stopColor="#fdf9e8" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#fdf9e8" stopOpacity="0" />
        </radialGradient>

        {/* Upper shelf underside / warm valance light strip */}
        <linearGradient id="pgd-valance" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f8f6ef" />
          <stop offset="68%" stopColor="#e4dfd2" />
          <stop offset="100%" stopColor="#bdb6a6" />
        </linearGradient>

        {/* Enameled white metal shelf deck */}
        <linearGradient id="pgd-deck" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c7c0b0" />
          <stop offset="15%" stopColor="#eae5da" />
          <stop offset="72%" stopColor="#faf8f3" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>

        {/* Metallic tin rim & screw cap */}
        <linearGradient id="pgd-metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#b8bec6" />
          <stop offset="22%" stopColor="#f7f9fb" />
          <stop offset="56%" stopColor="#d7dce3" />
          <stop offset="88%" stopColor="#9aa3ae" />
          <stop offset="100%" stopColor="#818a96" />
        </linearGradient>

        {/* Cylindrical unbranded wraps with warm daylight specular roll-off */}
        <linearGradient id="pgd-can-terra" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#953829" />
          <stop offset="22%" stopColor="#d76853" />
          <stop offset="42%" stopColor="#c95642" />
          <stop offset="76%" stopColor="#a73e2d" />
          <stop offset="100%" stopColor="#772619" />
        </linearGradient>
        <linearGradient id="pgd-can-cream" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d2c6ad" />
          <stop offset="24%" stopColor="#fffdf6" />
          <stop offset="54%" stopColor="#f1e9d6" />
          <stop offset="86%" stopColor="#d5cab2" />
          <stop offset="100%" stopColor="#b9ad94" />
        </linearGradient>
        <linearGradient id="pgd-can-olive" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#465a3a" />
          <stop offset="24%" stopColor="#829b70" />
          <stop offset="56%" stopColor="#627852" />
          <stop offset="88%" stopColor="#485c3b" />
          <stop offset="100%" stopColor="#35462b" />
        </linearGradient>
        <linearGradient id="pgd-can-navy" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#19365e" />
          <stop offset="26%" stopColor="#4976ae" />
          <stop offset="58%" stopColor="#2b5286" />
          <stop offset="88%" stopColor="#1b3a66" />
          <stop offset="100%" stopColor="#122748" />
        </linearGradient>
        <linearGradient id="pgd-can-ochre" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#a87018" />
          <stop offset="24%" stopColor="#ecc061" />
          <stop offset="56%" stopColor="#d0942e" />
          <stop offset="88%" stopColor="#a87018" />
          <stop offset="100%" stopColor="#82530d" />
        </linearGradient>

        {/* Translucent amber cooking oil */}
        <linearGradient id="pgd-oil" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#a9630d" />
          <stop offset="22%" stopColor="#f6c758" />
          <stop offset="50%" stopColor="#de9720" />
          <stop offset="82%" stopColor="#b56c10" />
          <stop offset="100%" stopColor="#814607" />
        </linearGradient>

        {/* Glass bottles */}
        <linearGradient id="pgd-glass-green" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2c4e36" />
          <stop offset="24%" stopColor="#77aa83" />
          <stop offset="52%" stopColor="#4c7857" />
          <stop offset="84%" stopColor="#2e5138" />
          <stop offset="100%" stopColor="#1d3624" />
        </linearGradient>
        <linearGradient id="pgd-glass-amber" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#83420e" />
          <stop offset="24%" stopColor="#e8a14b" />
          <stop offset="54%" stopColor="#c57420" />
          <stop offset="86%" stopColor="#8f4a12" />
          <stop offset="100%" stopColor="#632f07" />
        </linearGradient>
        <linearGradient id="pgd-glass-berry" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#721e20" />
          <stop offset="26%" stopColor="#d45c58" />
          <stop offset="54%" stopColor="#ae3937" />
          <stop offset="86%" stopColor="#7e2425" />
          <stop offset="100%" stopColor="#551416" />
        </linearGradient>

        {/* Frosted household jug */}
        <linearGradient id="pgd-jug-white" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c8d1dc" />
          <stop offset="24%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#edf1f6" />
          <stop offset="88%" stopColor="#cad3de" />
          <stop offset="100%" stopColor="#aebac8" />
        </linearGradient>

        {/* Kraft paper & dry cartons */}
        <linearGradient id="pgd-kraft" x1="0" y1="0" x2="1" y2="0.15">
          <stop offset="0%" stopColor="#e3cca4" />
          <stop offset="48%" stopColor="#cca976" />
          <stop offset="85%" stopColor="#b58f5c" />
          <stop offset="100%" stopColor="#9c7747" />
        </linearGradient>
        <linearGradient id="pgd-box-blue" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2f5a91" />
          <stop offset="78%" stopColor="#224574" />
          <stop offset="100%" stopColor="#173156" />
        </linearGradient>
        <linearGradient id="pgd-box-butter" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f7efda" />
          <stop offset="78%" stopColor="#e8dbb6" />
          <stop offset="100%" stopColor="#cbb98a" />
        </linearGradient>
        <linearGradient id="pgd-box-sage" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#7b967a" />
          <stop offset="78%" stopColor="#5e775d" />
          <stop offset="100%" stopColor="#465c46" />
        </linearGradient>
        <linearGradient id="pgd-wrap-paper" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#dfd7c4" />
          <stop offset="24%" stopColor="#fffdf7" />
          <stop offset="64%" stopColor="#f5eedf" />
          <stop offset="100%" stopColor="#d4cab4" />
        </linearGradient>
      </defs>

      {/* Recessed gondola backwall + pegboard perforations */}
      <rect x="0" y="10" width="1600" height="278" fill="url(#pgd-wall)" />
      <rect x="0" y="18" width="1600" height="264" fill="url(#pgd-peg)" />

      {/* Upper shelf overhang valance & subtle warm light bar */}
      <rect x="0" y="0" width="1600" height="11" fill="url(#pgd-valance)" />
      <rect x="0" y="11" width="1600" height="14" fill="#17202b" opacity="0.11" />
      <rect x="595" y="10" width="410" height="3" rx="1.5" fill="#fffdf0" opacity={active ? 0.95 : 0.6} />

      {/* Gondola metal upright channels */}
      {[184, 562, 1038, 1416].map((x) => (
        <g key={x} opacity="0.62">
          <rect x={x} y="11" width="14" height="274" fill="#c5bfb0" />
          <rect x={x + 4} y="16" width="6" height="266" fill="#b3ac9b" />
          {[32, 62, 92, 122, 152, 182, 212, 242, 270].map((y) => (
            <rect key={y} x={x + 5.5} y={y} width="3" height="13" rx="1" fill="#857f71" />
          ))}
        </g>
      ))}

      {/* Subtle architectural shelf-bay seam */}
      <line x1="0" y1="152" x2="1600" y2="152" stroke="#bdb7a8" strokeWidth="1" opacity="0.5" />

      {/* Overhead shop light pooling gently onto the empty gap */}
      <rect
        className="pg-gap-glow"
        x="570"
        y="11"
        width="460"
        height="282"
        fill="url(#pgd-gap-light)"
        opacity={active ? 1 : 0.62}
      />

      {/* Steel shelf deck surface */}
      <polygon points="0,285 1600,285 1600,328 0,328" fill="url(#pgd-deck)" />
      <line x1="0" y1="285" x2="1600" y2="285" stroke="#b2ac9c" strokeWidth="1.5" />
      <line x1="0" y1="326" x2="1600" y2="326" stroke="#ffffff" strokeWidth="2" />

      {/* ================================================================
          LEFT OF THE GAP (bleeding cleanly past x = 0 up to x = 612)
         ================================================================ */}

      {/* Recessed second-row bottles & cans (shaded naturally behind front row) */}
      <g opacity="0.58">
        <rect x="176" y="100" width="70" height="186" rx="4" fill="#7c3024" />
        <path d="M270 124 L278 82 V64 H292 V82 L300 124 V286 H270 Z" fill="#294731" />
        <rect x="454" y="68" width="68" height="218" rx="2" fill="#1b3559" />
        <rect x="546" y="160" width="66" height="126" rx="4" fill="#b4aa96" />
      </g>

      {/* 1. Corrugated shipping tray bleeding past far left edge (-28..56) */}
      <g>
        <ellipse cx="14" cy="297" rx="54" ry="8" fill="#17202b" opacity="0.16" />
        <rect x="-28" y="122" width="76" height="170" rx="3" fill="url(#pgd-kraft)" />
        <rect x="38" y="122" width="11" height="170" fill="#9a7748" />
        <path d="M-28 218 H49 V292 H-28 Z" fill="#bd9866" />
        <path d="M-12 218 Q10 236 30 218" fill="#dfc79e" />
        <line x1="-28" y1="218" x2="49" y2="218" stroke="#856339" strokeWidth="1.5" />
      </g>

      {/* 2. Tall translucent amber cooking-oil jug (64..152) */}
      <g>
        <ellipse cx="110" cy="299" rx="46" ry="7.5" fill="#17202b" opacity="0.22" />
        <path
          d="M72 132 Q72 106 96 98 V82 H120 V98 Q148 106 148 134 V286 Q148 296 138 296 H82 Q72 296 72 286 Z"
          fill="url(#pgd-oil)"
        />
        <path
          d="M126 126 H135 Q140 126 140 134 V178 Q140 186 134 186 H126 Z"
          fill="#e2ddd0"
          stroke="#99580c"
          strokeWidth="1.5"
        />
        {/* Meniscus & shoulder light */}
        <path d="M84 106 Q108 98 132 106 L136 122 H80 Z" fill="#fbe8b5" opacity="0.56" />
        <line x1="80" y1="122" x2="136" y2="122" stroke="#b56a0e" strokeWidth="1.2" opacity="0.5" />
        <rect x="92" y="70" width="32" height="14" rx="2.5" fill="#c6432d" />
        <rect x="96" y="72" width="7" height="10" fill="#ef7e69" opacity="0.55" />
        <rect x="73" y="176" width="54" height="64" rx="2" fill="url(#pgd-wrap-paper)" />
        <rect x="73" y="186" width="54" height="7" fill="#0a3e87" opacity="0.86" />
        <rect x="81" y="114" width="7" height="170" rx="3.5" fill="#ffffff" opacity="0.38" />
      </g>

      {/* 3. Stacked ribbed pantry cans (162..246) */}
      <g>
        <ellipse cx="206" cy="300" rx="45" ry="7.5" fill="#17202b" opacity="0.22" />
        <rect x="166" y="198" width="78" height="98" rx="4" fill="url(#pgd-can-terra)" />
        {/* Subtle horizontal tin ribs & top rim perspective */}
        <ellipse cx="205" cy="197" rx="40" ry="3.2" fill="#d9dfe6" />
        <line x1="168" y1="208" x2="242" y2="208" stroke="#6f2216" strokeWidth="1" opacity="0.35" />
        <line x1="168" y1="284" x2="242" y2="284" stroke="#6f2216" strokeWidth="1" opacity="0.35" />
        <rect x="164" y="196" width="82" height="7" rx="3" fill="url(#pgd-metal)" />
        <rect x="164" y="291" width="82" height="7" rx="3" fill="url(#pgd-metal)" />
        <rect x="166" y="220" width="78" height="46" fill="url(#pgd-wrap-paper)" />
        <rect x="166" y="230" width="78" height="5" fill="#ba4b39" opacity="0.8" />
        <rect x="176" y="203" width="6" height="86" fill="#ffffff" opacity="0.22" />

        <rect x="168" y="110" width="74" height="86" rx="4" fill="url(#pgd-can-terra)" />
        <ellipse cx="205" cy="109" rx="38" ry="3" fill="#e5eaf0" />
        <rect x="166" y="108" width="78" height="7" rx="3" fill="url(#pgd-metal)" />
        <rect x="166" y="190" width="78" height="6" rx="2.5" fill="url(#pgd-metal)" />
        <rect x="168" y="130" width="74" height="40" fill="url(#pgd-wrap-paper)" />
        <rect x="168" y="139" width="74" height="4" fill="#ba4b39" opacity="0.8" />
        <rect x="177" y="115" width="5.5" height="74" fill="#ffffff" opacity="0.22" />
      </g>

      {/* 4. Tall glass beverage bottles pair (258..334) */}
      <g>
        <ellipse cx="296" cy="301" rx="41" ry="7" fill="#17202b" opacity="0.22" />
        <path
          d="M294 140 L302 96 V76 H318 V96 L326 140 V288 Q326 296 318 296 H302 Q294 296 294 288 Z"
          fill="url(#pgd-glass-amber)"
        />
        <rect x="300" y="68" width="20" height="10" rx="2" fill="url(#pgd-metal)" />
        <rect x="295" y="176" width="30" height="58" fill="url(#pgd-wrap-paper)" />
        <rect x="295" y="186" width="30" height="5" fill="#c57420" opacity="0.85" />
        <path d="M300 140 L305 100" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.45" />
        <rect x="300" y="144" width="4" height="142" rx="2" fill="#ffffff" opacity="0.34" />

        <path
          d="M258 134 L268 88 V66 H286 V88 L296 134 V289 Q296 298 287 298 H267 Q258 298 258 289 Z"
          fill="url(#pgd-glass-green)"
        />
        <rect x="266" y="58" width="22" height="10" rx="2" fill="url(#pgd-metal)" />
        <rect x="259" y="170" width="36" height="64" fill="url(#pgd-wrap-paper)" />
        <rect x="259" y="182" width="36" height="6" fill="#4b7756" opacity="0.88" />
        <path d="M265 134 L271 92" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.48" />
        <rect x="265" y="140" width="5" height="148" rx="2.5" fill="#ffffff" opacity="0.36" />
      </g>

      {/* 5. Slumped kraft rice / dry-grain sack (342..434) */}
      <g>
        <ellipse cx="388" cy="302" rx="49" ry="8" fill="#17202b" opacity="0.24" />
        <path
          d="M354 114 L420 112 L416 136 Q436 184 434 285 Q434 299 416 299 H360 Q342 299 342 285 Q340 186 358 136 Z"
          fill="url(#pgd-kraft)"
        />
        <path d="M354 114 L420 112 L418 128 L356 129 Z" fill="#b79160" />
        <line x1="358" y1="122" x2="416" y2="121" stroke="#75552d" strokeWidth="1.5" strokeDasharray="4 4" />
        <path d="M354 170 Q388 184 422 170" fill="none" stroke="#a07b4c" strokeWidth="2" opacity="0.5" />
        <path d="M348 258 Q388 268 428 258" fill="none" stroke="#997345" strokeWidth="1.5" opacity="0.4" />
        <rect x="352" y="210" width="72" height="36" rx="2" fill="url(#pgd-wrap-paper)" />
        <rect x="352" y="210" width="72" height="9" fill="#0a3e87" opacity="0.88" />
      </g>

      {/* 6. Tall marine-blue dry-goods carton (442..526) */}
      <g>
        <ellipse cx="484" cy="301" rx="45" ry="7.5" fill="#17202b" opacity="0.22" />
        <rect x="444" y="76" width="70" height="222" rx="2" fill="url(#pgd-box-blue)" />
        <polygon points="514,76 528,84 528,294 514,298" fill="#142b4c" />
        <line x1="444" y1="88" x2="514" y2="88" stroke="#4875ad" strokeWidth="1" opacity="0.55" />
        {/* Subtle warm wrap accent band (muted sand/cream so shelf-tag yellow stays exclusive to the tag!) */}
        <rect x="444" y="132" width="70" height="58" fill="url(#pgd-wrap-paper)" />
        <rect x="444" y="190" width="70" height="9" fill="#c9b48a" />
      </g>

      {/* 7. Stacked pantry tins framing the LEFT edge of the gap (534..612) */}
      <g>
        <ellipse cx="574" cy="301" rx="42" ry="7.5" fill="#17202b" opacity="0.24" />
        {/* Soft cast shadow falling into the left edge of the empty gap */}
        <polygon points="608,297 640,300 632,285 608,285" fill="#17202b" opacity="0.11" />
        {/* Bottom tin */}
        <rect x="536" y="232" width="74" height="65" rx="4" fill="url(#pgd-can-cream)" />
        <rect x="534" y="230" width="78" height="6" rx="2.5" fill="url(#pgd-metal)" />
        <rect x="534" y="293" width="78" height="6" rx="2.5" fill="url(#pgd-metal)" />
        <rect x="536" y="253" width="74" height="17" fill="#0a3e87" opacity="0.88" />
        {/* Middle tin */}
        <rect x="538" y="172" width="70" height="58" rx="4" fill="url(#pgd-can-cream)" />
        <rect x="536" y="170" width="74" height="6" rx="2.5" fill="url(#pgd-metal)" />
        <rect x="536" y="225" width="74" height="5" rx="2" fill="url(#pgd-metal)" />
        <rect x="538" y="190" width="70" height="15" fill="#0a3e87" opacity="0.88" />
        {/* Top ochre tin with 3/4 rim ellipse */}
        <rect x="535" y="122" width="66" height="48" rx="4" fill="url(#pgd-can-ochre)" />
        <ellipse cx="568" cy="121" rx="34" ry="2.8" fill="#e5eaf0" />
        <rect x="533" y="120" width="70" height="5.5" rx="2" fill="url(#pgd-metal)" />
        <rect x="533" y="166" width="70" height="5" rx="2" fill="url(#pgd-metal)" />
        <rect x="542" y="126" width="5" height="39" fill="#ffffff" opacity="0.26" />
      </g>

      {/* ================================================================
          THE OBVIOUS EMPTY GAP (x = 612 .. 988 — 376 units wide, dead center)
          Pure real shelf emptiness: sunlit deck, subtle resting marks where
          stock used to sit, zero fake wireframe boxes!
         ================================================================ */}
      <g>
        <ellipse cx="708" cy="297" rx="34" ry="5.5" fill="#cfc9ba" opacity="0.72" />
        <ellipse cx="800" cy="298" rx="38" ry="6" fill="#cbc5b6" opacity="0.78" />
        <ellipse cx="892" cy="297" rx="34" ry="5.5" fill="#cfc9ba" opacity="0.68" />
        {/* Faint inner shadow ring of the last tin lifted off */}
        <ellipse
          cx="800"
          cy="298"
          rx="32"
          ry="4.2"
          fill="none"
          stroke="#b6b0a0"
          strokeWidth="1"
          opacity={active ? 0.85 : 0.45}
        />
      </g>

      {/* ================================================================
          RIGHT OF THE GAP (x = 992 bleeding cleanly past x = 1600)
         ================================================================ */}

      {/* Recessed second-row bottles & boxes on the right */}
      <g opacity="0.58">
        <path d="M1018 124 Q1018 104 1038 98 V82 H1054 V98 Q1074 104 1074 124 V286 H1018 Z" fill="#9fb0c2" />
        <path d="M1110 124 L1118 82 V64 H1132 V82 L1140 124 V286 H1110 Z" fill="#632222" />
        <rect x="1316" y="102" width="72" height="184" rx="4" fill="#3a4c32" />
      </g>

      {/* 8. Frosted white household jug framing the RIGHT edge of the gap (994..1076) */}
      <g>
        <ellipse cx="1036" cy="301" rx="45" ry="7.5" fill="#17202b" opacity="0.22" />
        {/* Soft cast shadow on the right lip of the gap */}
        <polygon points="1002,298 978,300 984,285 1002,285" fill="#17202b" opacity="0.08" />
        <path
          d="M1000 132 Q1000 104 1026 96 V76 H1050 V96 Q1074 104 1074 134 V288 Q1074 298 1062 298 H1012 Q1000 298 1000 288 Z"
          fill="url(#pgd-jug-white)"
        />
        <path
          d="M1050 124 H1061 Q1066 124 1066 132 V176 Q1066 184 1060 184 H1050 Z"
          fill="#e2ddd0"
          stroke="#b3bfcd"
          strokeWidth="1.5"
        />
        <rect x="1022" y="64" width="32" height="14" rx="2.5" fill="#0a3e87" />
        <rect x="1026" y="66" width="6" height="10" fill="#3c7bd1" opacity="0.5" />
        <rect x="1001" y="182" width="54" height="58" rx="2" fill="#1b74b0" opacity="0.86" />
        <rect x="1001" y="216" width="54" height="13" fill="#e6edf5" opacity="0.92" />
        <rect x="1009" y="114" width="8" height="170" rx="4" fill="#ffffff" opacity="0.7" />
      </g>

      {/* 9. Tall fruit-red & amber beverage bottles (1090..1176) */}
      <g>
        <ellipse cx="1132" cy="301" rx="45" ry="7.5" fill="#17202b" opacity="0.22" />
        <path
          d="M1092 134 L1102 88 V66 H1120 V88 L1130 134 V289 Q1130 298 1121 298 H1101 Q1092 298 1092 289 Z"
          fill="url(#pgd-glass-berry)"
        />
        <rect x="1100" y="58" width="22" height="10" rx="2" fill="url(#pgd-metal)" />
        <rect x="1093" y="172" width="36" height="62" fill="url(#pgd-wrap-paper)" />
        <rect x="1093" y="182" width="36" height="6" fill="#ac3937" opacity="0.88" />
        <path d="M1099 134 L1105 92" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" opacity="0.45" />
        <rect x="1099" y="140" width="5" height="148" rx="2.5" fill="#ffffff" opacity="0.34" />

        <path
          d="M1136 142 L1145 96 V74 H1163 V96 L1172 142 V288 Q1172 297 1163 297 H1145 Q1136 297 1136 288 Z"
          fill="url(#pgd-glass-amber)"
        />
        <rect x="1143" y="66" width="22" height="10" rx="2" fill="url(#pgd-metal)" />
        <rect x="1137" y="176" width="34" height="58" fill="url(#pgd-wrap-paper)" />
        <rect x="1137" y="188" width="34" height="6" fill="#0b93d3" opacity="0.82" />
        <rect x="1142" y="142" width="4.5" height="144" rx="2" fill="#ffffff" opacity="0.34" />
      </g>

      {/* 10. Butter-cream & sage dry cartons stacked (1186..1292) */}
      <g>
        <ellipse cx="1236" cy="301" rx="52" ry="7.5" fill="#17202b" opacity="0.22" />
        <rect x="1220" y="92" width="60" height="206" rx="2" fill="url(#pgd-box-sage)" />
        <polygon points="1280,92 1292,100 1292,294 1280,298" fill="#3d513d" />
        <rect x="1220" y="142" width="60" height="52" fill="url(#pgd-wrap-paper)" />

        <rect x="1186" y="148" width="66" height="150" rx="2" fill="url(#pgd-box-butter)" />
        <polygon points="1252,148 1264,156 1264,294 1252,298" fill="#baa779" />
        <rect x="1186" y="186" width="66" height="24" fill="#ba4b39" opacity="0.9" />
      </g>

      {/* 11. Two tall olive & navy pantry tins (1302..1388) */}
      <g>
        <ellipse cx="1346" cy="301" rx="45" ry="7.5" fill="#17202b" opacity="0.22" />
        <rect x="1306" y="196" width="76" height="101" rx="4" fill="url(#pgd-can-olive)" />
        <rect x="1304" y="194" width="80" height="6.5" rx="2.5" fill="url(#pgd-metal)" />
        <rect x="1304" y="292" width="80" height="6.5" rx="2.5" fill="url(#pgd-metal)" />
        <rect x="1306" y="220" width="76" height="42" fill="url(#pgd-wrap-paper)" />

        <rect x="1308" y="108" width="72" height="86" rx="4" fill="url(#pgd-can-navy)" />
        <rect x="1306" y="106" width="76" height="6.5" rx="2.5" fill="url(#pgd-metal)" />
        <rect x="1306" y="189" width="76" height="5.5" rx="2" fill="url(#pgd-metal)" />
        <rect x="1308" y="128" width="72" height="38" fill="url(#pgd-wrap-paper)" />
      </g>

      {/* 12. Glass jar with metal lid (1382..1444) */}
      <g>
        <ellipse cx="1413" cy="301" rx="34" ry="7" fill="#17202b" opacity="0.22" />
        <rect x="1382" y="162" width="62" height="135" rx="14" fill="url(#pgd-can-ochre)" />
        <rect x="1390" y="148" width="46" height="16" rx="3" fill="url(#pgd-metal)" />
        <rect x="1383" y="200" width="60" height="52" fill="url(#pgd-wrap-paper)" />
        <rect x="1390" y="170" width="7" height="114" rx="3.5" fill="#ffffff" opacity="0.38" />
      </g>

      {/* 13. Heavy kraft sack, tall bottle & carton bleeding cleanly past right edge at 1280, 1536, and 1920px */}
      <g>
        <ellipse cx="1502" cy="301" rx="52" ry="8" fill="#17202b" opacity="0.22" />
        <path
          d="M1466 116 L1536 114 L1532 138 Q1552 186 1550 286 Q1550 299 1532 299 H1470 Q1452 299 1452 286 Q1450 188 1468 138 Z"
          fill="url(#pgd-kraft)"
        />
        <path d="M1466 116 L1536 114 L1534 130 L1468 131 Z" fill="#b79160" />
        <rect x="1462" y="206" width="76" height="38" fill="url(#pgd-wrap-paper)" />
        <rect x="1462" y="206" width="76" height="8" fill="#ba4b39" opacity="0.86" />

        <rect x="1558" y="128" width="66" height="170" rx="2" fill="url(#pgd-box-blue)" />
        <rect x="1558" y="174" width="66" height="44" fill="url(#pgd-wrap-paper)" />
      </g>
    </svg>
  );
}
