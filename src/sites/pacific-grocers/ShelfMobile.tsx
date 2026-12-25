/**
 * Dedicated two-shelf phone drawing: larger, chunkier unbranded goods that stay
 * tactile and unmistakable at 390px and 320px wide. Top shelf is fully stocked
 * edge to edge; lower shelf holds the obvious empty gap directly above the
 * thumb-reachable yellow shelf tag.
 */
export function ShelfMobile({ active }: { active: boolean }) {
  return (
    <svg
      className="pg-shelf-svg pg-shelf-svg-mobile"
      viewBox="0 0 420 278"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label="Two sunlit store shelves stocked with plain unbranded cans, bottles, cartons, and a rice bag, with one wide empty gap on the lower shelf."
    >
      <defs>
        <pattern id="pgm-peg" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="9" cy="9" r="1.1" fill="#9f998a" opacity="0.24" />
        </pattern>

        <linearGradient id="pgm-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#cfc8b9" />
          <stop offset="16%" stopColor="#eae5d9" />
          <stop offset="76%" stopColor="#e2ddd0" />
          <stop offset="100%" stopColor="#c5bfb0" />
        </linearGradient>

        <radialGradient id="pgm-gap-light" cx="50%" cy="54%" r="48%">
          <stop offset="0%" stopColor="#fffef5" stopOpacity="0.96" />
          <stop offset="56%" stopColor="#faf5e2" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#faf5e2" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="pgm-valance" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f8f6ef" />
          <stop offset="70%" stopColor="#e5e0d4" />
          <stop offset="100%" stopColor="#beb7a7" />
        </linearGradient>

        <linearGradient id="pgm-deck" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c5bfb0" />
          <stop offset="20%" stopColor="#ede9df" />
          <stop offset="82%" stopColor="#faf8f3" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>

        <linearGradient id="pgm-upper-rail" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fbfaf6" />
          <stop offset="70%" stopColor="#e6e1d5" />
          <stop offset="100%" stopColor="#b8b1a0" />
        </linearGradient>

        <linearGradient id="pgm-metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#b7bdc5" />
          <stop offset="24%" stopColor="#f6f8fa" />
          <stop offset="62%" stopColor="#d2d8e0" />
          <stop offset="100%" stopColor="#88919c" />
        </linearGradient>

        <linearGradient id="pgm-wrap" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ddd5c2" />
          <stop offset="26%" stopColor="#fffdf7" />
          <stop offset="68%" stopColor="#f4edde" />
          <stop offset="100%" stopColor="#d2c8b2" />
        </linearGradient>

        <linearGradient id="pgm-oil" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#a8620d" />
          <stop offset="24%" stopColor="#f6c758" />
          <stop offset="56%" stopColor="#dc9621" />
          <stop offset="100%" stopColor="#844807" />
        </linearGradient>

        <linearGradient id="pgm-can-terra" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#943828" />
          <stop offset="26%" stopColor="#d76954" />
          <stop offset="60%" stopColor="#b94a38" />
          <stop offset="100%" stopColor="#772619" />
        </linearGradient>

        <linearGradient id="pgm-can-cream" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d1c5ac" />
          <stop offset="26%" stopColor="#fffdf5" />
          <stop offset="64%" stopColor="#eee6d3" />
          <stop offset="100%" stopColor="#b8ac92" />
        </linearGradient>

        <linearGradient id="pgm-can-olive" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#465a3a" />
          <stop offset="28%" stopColor="#829b70" />
          <stop offset="64%" stopColor="#617852" />
          <stop offset="100%" stopColor="#35462b" />
        </linearGradient>

        <linearGradient id="pgm-glass-green" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2c4e36" />
          <stop offset="26%" stopColor="#76aa82" />
          <stop offset="60%" stopColor="#4b7756" />
          <stop offset="100%" stopColor="#1e3825" />
        </linearGradient>

        <linearGradient id="pgm-glass-amber" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#83420e" />
          <stop offset="26%" stopColor="#e8a14b" />
          <stop offset="60%" stopColor="#c47422" />
          <stop offset="100%" stopColor="#653108" />
        </linearGradient>

        <linearGradient id="pgm-jug-white" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c8d1dc" />
          <stop offset="26%" stopColor="#ffffff" />
          <stop offset="66%" stopColor="#ebf0f5" />
          <stop offset="100%" stopColor="#aebac8" />
        </linearGradient>

        <linearGradient id="pgm-kraft" x1="0" y1="0" x2="1" y2="0.18">
          <stop offset="0%" stopColor="#e3cca4" />
          <stop offset="52%" stopColor="#cca976" />
          <stop offset="100%" stopColor="#a17b4b" />
        </linearGradient>

        <linearGradient id="pgm-box-blue" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2f5a91" />
          <stop offset="80%" stopColor="#224574" />
          <stop offset="100%" stopColor="#162e50" />
        </linearGradient>

        <linearGradient id="pgm-box-butter" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f7efda" />
          <stop offset="80%" stopColor="#e7dab5" />
          <stop offset="100%" stopColor="#c8b688" />
        </linearGradient>
      </defs>

      {/* ================================================================
          UPPER SHELF (y = 0 .. 134) — FULLY STOCKED EDGE TO EDGE
         ================================================================ */}
      <rect x="0" y="7" width="420" height="104" fill="url(#pgm-wall)" />
      <rect x="0" y="12" width="420" height="98" fill="url(#pgm-peg)" />
      <rect x="0" y="0" width="420" height="7" fill="url(#pgm-valance)" />
      <rect x="0" y="7" width="420" height="9" fill="#17202b" opacity="0.1" />

      <rect x="92" y="7" width="9" height="104" fill="#c3bdb0" opacity="0.58" />
      <rect x="319" y="7" width="9" height="104" fill="#c3bdb0" opacity="0.58" />

      {/* Upper steel deck & front rail */}
      <polygon points="0,106 420,106 420,123 0,123" fill="url(#pgm-deck)" />
      <rect x="0" y="123" width="420" height="11" fill="url(#pgm-upper-rail)" />
      <line x1="0" y1="106" x2="420" y2="106" stroke="#b6b0a0" strokeWidth="1" />
      <line x1="0" y1="134" x2="420" y2="134" stroke="#9e9788" strokeWidth="1.5" />

      {/* 1. Amber oil jug bleeding left (-12..54) */}
      <g>
        <ellipse cx="22" cy="115" rx="34" ry="4.5" fill="#17202b" opacity="0.2" />
        <path
          d="M-8 38 Q-8 23 12 18 V10 H30 V18 Q52 24 52 40 V108 Q52 114 44 114 H0 Q-8 114 -8 108 Z"
          fill="url(#pgm-oil)"
        />
        <rect x="9" y="3" width="24" height="8" rx="2" fill="#c6432d" />
        <rect x="-7" y="54" width="42" height="34" fill="url(#pgm-wrap)" />
        <rect x="0" y="28" width="5.5" height="78" rx="2.5" fill="#ffffff" opacity="0.36" />
      </g>

      {/* 2. Big pantry tin (62..126) */}
      <g>
        <ellipse cx="94" cy="115" rx="34" ry="4.5" fill="#17202b" opacity="0.2" />
        <rect x="64" y="38" width="60" height="75" rx="3" fill="url(#pgm-can-terra)" />
        <rect x="62" y="36" width="64" height="5" rx="2" fill="url(#pgm-metal)" />
        <rect x="62" y="109" width="64" height="5" rx="2" fill="url(#pgm-metal)" />
        <rect x="64" y="57" width="60" height="34" fill="url(#pgm-wrap)" />
        <rect x="64" y="65" width="60" height="4" fill="#b94a38" opacity="0.8" />
        <rect x="72" y="42" width="5" height="66" fill="#ffffff" opacity="0.22" />
      </g>

      {/* 3. Plump kraft rice sack (134..216) */}
      <g>
        <ellipse cx="175" cy="116" rx="42" ry="5" fill="#17202b" opacity="0.22" />
        <path
          d="M144 21 L206 20 L203 35 Q218 62 216 105 Q216 114 202 114 H148 Q134 114 134 105 Q132 62 147 35 Z"
          fill="url(#pgm-kraft)"
        />
        <path d="M144 21 L206 20 L204 31 L146 32 Z" fill="#b69060" />
        <line x1="147" y1="27" x2="203" y2="26" stroke="#75552d" strokeWidth="1.2" strokeDasharray="3 3" />
        <rect x="142" y="65" width="66" height="25" rx="2" fill="url(#pgm-wrap)" />
        <rect x="142" y="65" width="66" height="7" fill="#0a3e87" opacity="0.88" />
      </g>

      {/* 4. Two tall beverage bottles (224..294) */}
      <g>
        <ellipse cx="259" cy="115" rx="36" ry="4.5" fill="#17202b" opacity="0.2" />
        <path
          d="M226 42 L234 19 V10 H248 V19 L256 42 V108 Q256 114 248 114 H234 Q226 114 226 108 Z"
          fill="url(#pgm-glass-green)"
        />
        <rect x="232" y="4" width="18" height="7" rx="1.5" fill="url(#pgm-metal)" />
        <rect x="227" y="59" width="28" height="35" fill="url(#pgm-wrap)" />
        <rect x="232" y="41" width="4" height="67" rx="2" fill="#ffffff" opacity="0.36" />

        <path
          d="M262 46 L270 23 V14 H284 V23 L292 46 V108 Q292 114 284 114 H270 Q262 114 262 108 Z"
          fill="url(#pgm-glass-amber)"
        />
        <rect x="268" y="8" width="18" height="7" rx="1.5" fill="url(#pgm-metal)" />
        <rect x="263" y="61" width="28" height="33" fill="url(#pgm-wrap)" />
        <rect x="268" y="45" width="4" height="64" rx="2" fill="#ffffff" opacity="0.34" />
      </g>

      {/* 5. Tall navy & butter cartons bleeding right (302..434) */}
      <g>
        <ellipse cx="364" cy="115" rx="64" ry="5" fill="#17202b" opacity="0.2" />
        <rect x="302" y="16" width="56" height="98" rx="2" fill="url(#pgm-box-blue)" />
        <polygon points="358,16 368,22 368,111 358,114" fill="#142b4c" />
        <rect x="302" y="45" width="56" height="31" fill="url(#pgm-wrap)" />
        <rect x="302" y="76" width="56" height="6" fill="#c9b48a" />

        <rect x="374" y="34" width="58" height="80" rx="2" fill="url(#pgm-box-butter)" />
        <rect x="374" y="57" width="58" height="16" fill="#b94a38" opacity="0.9" />
      </g>

      {/* ================================================================
          LOWER SHELF (y = 134 .. 278) — BIG, OBVIOUS EMPTY GAP IN CENTER
         ================================================================ */}
      <rect x="0" y="134" width="420" height="118" fill="url(#pgm-wall)" />
      <rect x="0" y="140" width="420" height="110" fill="url(#pgm-peg)" />

      {/* Strong realistic shadow cast under the upper shelf + warm light strip */}
      <rect x="0" y="134" width="420" height="14" fill="#17202b" opacity="0.14" />
      <rect x="0" y="134" width="420" height="4" fill="#17202b" opacity="0.16" />
      <rect x="112" y="134" width="196" height="2.5" rx="1" fill="#fffdf0" opacity={active ? 0.95 : 0.58} />

      <rect x="70" y="134" width="9" height="118" fill="#c3bdb0" opacity="0.56" />
      <rect x="341" y="134" width="9" height="118" fill="#c3bdb0" opacity="0.56" />

      {/* Overhead shop light pooling onto the empty center bay */}
      <rect
        className="pg-gap-glow"
        x="72"
        y="134"
        width="276"
        height="120"
        fill="url(#pgm-gap-light)"
        opacity={active ? 1 : 0.62}
      />

      {/* Lower steel shelf deck */}
      <polygon points="0,248 420,248 420,278 0,278" fill="url(#pgm-deck)" />
      <line x1="0" y1="248" x2="420" y2="248" stroke="#b6b0a0" strokeWidth="1.5" />
      <line x1="0" y1="276" x2="420" y2="276" stroke="#ffffff" strokeWidth="2" />

      {/* LEFT EDGE GOODS on lower shelf (-22..72) — framing the wider 276-unit center gap */}
      <g>
        <ellipse cx="32" cy="261" rx="52" ry="6" fill="#17202b" opacity="0.22" />
        {/* Subtle cast shadow spilling into the left lip of the gap */}
        <polygon points="70,258 90,261 84,248 70,248" fill="#17202b" opacity="0.1" />
        <rect x="-24" y="170" width="44" height="88" rx="3" fill="url(#pgm-can-olive)" />
        <rect x="-26" y="168" width="48" height="5" rx="2" fill="url(#pgm-metal)" />
        <rect x="-26" y="254" width="48" height="5" rx="2" fill="url(#pgm-metal)" />
        <rect x="-24" y="192" width="44" height="35" fill="url(#pgm-wrap)" />

        <rect x="22" y="209" width="50" height="49" rx="3" fill="url(#pgm-can-cream)" />
        <rect x="20" y="207" width="54" height="4.5" rx="2" fill="url(#pgm-metal)" />
        <rect x="20" y="254" width="54" height="4.5" rx="2" fill="url(#pgm-metal)" />
        <rect x="22" y="225" width="50" height="13" fill="#0a3e87" opacity="0.9" />

        <rect x="24" y="164" width="48" height="43" rx="3" fill="url(#pgm-can-cream)" />
        <ellipse cx="48" cy="163" rx="25" ry="2.2" fill="#e5eaf0" />
        <rect x="22" y="162" width="52" height="4.5" rx="2" fill="url(#pgm-metal)" />
        <rect x="22" y="203" width="52" height="4" rx="2" fill="url(#pgm-metal)" />
        <rect x="24" y="178" width="48" height="11" fill="#0a3e87" opacity="0.9" />
      </g>

      {/* OBVIOUS EMPTY GAP IN THE CENTER (x = 74 .. 346 = 272 units wide, matching the yellow tag!) */}
      <g>
        <ellipse cx="148" cy="259" rx="26" ry="4.2" fill="#cfc9ba" opacity="0.72" />
        <ellipse cx="272" cy="259" rx="26" ry="4.2" fill="#cfc9ba" opacity="0.7" />
        <ellipse
          cx="210"
          cy="260"
          rx="30"
          ry="4.4"
          fill="#cbc5b6"
          opacity={active ? 0.88 : 0.56}
        />
      </g>

      {/* RIGHT EDGE GOODS on lower shelf (348..444) */}
      <g>
        <ellipse cx="388" cy="261" rx="52" ry="6" fill="#17202b" opacity="0.22" />
        <polygon points="350,258 332,261 338,248 350,248" fill="#17202b" opacity="0.08" />
        <path
          d="M348 176 Q348 159 366 154 V145 H382 V154 Q400 159 400 176 V252 Q400 258 392 258 H356 Q348 258 348 252 Z"
          fill="url(#pgm-jug-white)"
        />
        <rect x="364" y="138" width="20" height="8" rx="2" fill="#0a3e87" />
        <rect x="349" y="198" width="44" height="36" fill="#1b74b0" opacity="0.86" />
        <rect x="349" y="220" width="44" height="8" fill="#e6edf5" opacity="0.92" />
        <rect x="355" y="165" width="5" height="84" rx="2.5" fill="#ffffff" opacity="0.72" />

        <rect x="404" y="158" width="40" height="100" rx="2" fill="url(#pgm-kraft)" />
        <rect x="404" y="192" width="40" height="25" fill="url(#pgm-wrap)" />
      </g>
    </svg>
  );
}
