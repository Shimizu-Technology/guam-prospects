import { formatCartonLines } from "./shelfText";

/**
 * Dedicated two-shelf phone drawing: chunky, sculptural unbranded pantry goods
 * lit consistently from the upper-left with shaded back row, curved cylinder labels,
 * directional cast shadows, and a turned carton. Top shelf is fully stocked; lower
 * shelf holds the empty gap directly above the yellow stencil shelf tag, filling with
 * a plain question-marked carton as soon as the buyer types.
 */
export function ShelfMobile({ active, typedItem }: { active: boolean; typedItem: string }) {
  const trimmed = typedItem.trim();
  const hasTyped = trimmed.length > 0;
  const cartonLines = formatCartonLines(trimmed, 13);

  const wrapPath = (x: number, y: number, w: number, h: number, curve: number) =>
    `M ${x} ${y} Q ${x + w / 2} ${y + curve} ${x + w} ${y} L ${x + w} ${y + h} Q ${x + w / 2} ${y + h + curve} ${x} ${y + h} Z`;

  return (
    <svg
      className="pg-shelf-svg pg-shelf-svg-mobile"
      viewBox="0 0 420 306"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label={
        hasTyped
          ? `Two sunlit store shelves stocked with plain unbranded goods, with a plain question-marked carton asking about ${trimmed} in the lower shelf gap.`
          : "Two sunlit store shelves stocked with plain unbranded cans, bottles, cartons, and a rice bag, with one wide empty gap on the lower shelf."
      }
    >
      <defs>
        <pattern id="pgm-peg" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="9" cy="9" r="1.15" fill="#918a7b" opacity="0.28" />
        </pattern>

        <linearGradient id="pgm-wall" x1="0" y1="0" x2="1" y2="0.16">
          <stop offset="0%" stopColor="#efeade" />
          <stop offset="50%" stopColor="#e7e1d4" />
          <stop offset="100%" stopColor="#d6cfbf" />
        </linearGradient>

        <radialGradient id="pgm-gap-light" cx="47%" cy="54%" r="50%">
          <stop offset="0%" stopColor="#fffef5" stopOpacity="0.96" />
          <stop offset="56%" stopColor="#faf5e2" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#faf5e2" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="pgm-valance" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#faf8f2" />
          <stop offset="70%" stopColor="#e5e0d4" />
          <stop offset="100%" stopColor="#b8b1a0" />
        </linearGradient>

        <linearGradient id="pgm-deck" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c0b9a9" />
          <stop offset="18%" stopColor="#ebe7dc" />
          <stop offset="80%" stopColor="#faf8f3" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>

        <linearGradient id="pgm-upper-rail" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fbfaf6" />
          <stop offset="68%" stopColor="#e5e0d4" />
          <stop offset="100%" stopColor="#afa896" />
        </linearGradient>

        {/* Left-lit materials matching desktop */}
        <linearGradient id="pgm-metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d2d8e0" />
          <stop offset="18%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#d0d6df" />
          <stop offset="84%" stopColor="#7f8996" />
          <stop offset="100%" stopColor="#9aa3af" />
        </linearGradient>

        <linearGradient id="pgm-lid" x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0%" stopColor="#f4f7fb" />
          <stop offset="52%" stopColor="#cdd4de" />
          <stop offset="100%" stopColor="#929ba8" />
        </linearGradient>

        <linearGradient id="pgm-wrap" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f5efe1" />
          <stop offset="20%" stopColor="#fffef9" />
          <stop offset="56%" stopColor="#f1ead8" />
          <stop offset="88%" stopColor="#cbbda4" />
          <stop offset="100%" stopColor="#d7cbb4" />
        </linearGradient>

        <linearGradient id="pgm-oil" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d48918" />
          <stop offset="18%" stopColor="#fbe07e" />
          <stop offset="44%" stopColor="#e2a024" />
          <stop offset="84%" stopColor="#9c5409" />
          <stop offset="100%" stopColor="#b06914" />
        </linearGradient>

        <linearGradient id="pgm-terra" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#be4f3c" />
          <stop offset="20%" stopColor="#e27a64" />
          <stop offset="50%" stopColor="#c24d39" />
          <stop offset="86%" stopColor="#82291c" />
          <stop offset="100%" stopColor="#96392a" />
        </linearGradient>

        <linearGradient id="pgm-cream" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ece4d2" />
          <stop offset="20%" stopColor="#fffef8" />
          <stop offset="56%" stopColor="#eae0cb" />
          <stop offset="88%" stopColor="#beb194" />
          <stop offset="100%" stopColor="#cbc0a6" />
        </linearGradient>

        <linearGradient id="pgm-olive" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#617852" />
          <stop offset="20%" stopColor="#92ad7e" />
          <stop offset="52%" stopColor="#5d744e" />
          <stop offset="86%" stopColor="#384a2d" />
          <stop offset="100%" stopColor="#485d3b" />
        </linearGradient>

        <linearGradient id="pgm-glass-green" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3c6747" />
          <stop offset="18%" stopColor="#8cc197" />
          <stop offset="44%" stopColor="#497654" />
          <stop offset="84%" stopColor="#203c28" />
          <stop offset="100%" stopColor="#365c40" />
        </linearGradient>

        <linearGradient id="pgm-glass-amber" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ab5b16" />
          <stop offset="18%" stopColor="#f4ba66" />
          <stop offset="44%" stopColor="#c87520" />
          <stop offset="84%" stopColor="#723709" />
          <stop offset="100%" stopColor="#924a12" />
        </linearGradient>

        <linearGradient id="pgm-jug-white" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#eef2f6" />
          <stop offset="18%" stopColor="#ffffff" />
          <stop offset="58%" stopColor="#e6ecf3" />
          <stop offset="88%" stopColor="#b5c1d0" />
          <stop offset="100%" stopColor="#c6d0dc" />
        </linearGradient>

        <linearGradient id="pgm-jug-label" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2186c7" />
          <stop offset="22%" stopColor="#329fe3" />
          <stop offset="60%" stopColor="#1471b0" />
          <stop offset="92%" stopColor="#0c4d7e" />
          <stop offset="100%" stopColor="#14629a" />
        </linearGradient>

        <linearGradient id="pgm-kraft" x1="0" y1="0" x2="1" y2="0.16">
          <stop offset="0%" stopColor="#ead6b2" />
          <stop offset="24%" stopColor="#f3e2c2" />
          <stop offset="60%" stopColor="#cda772" />
          <stop offset="92%" stopColor="#9e7745" />
          <stop offset="100%" stopColor="#8d693c" />
        </linearGradient>

        <linearGradient id="pgm-box-blue-lit" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#4675b2" />
          <stop offset="100%" stopColor="#2e5890" />
        </linearGradient>
        <linearGradient id="pgm-box-blue-front" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#254c82" />
          <stop offset="100%" stopColor="#17345e" />
        </linearGradient>

        <linearGradient id="pgm-box-butter" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#faf3df" />
          <stop offset="80%" stopColor="#e7dab5" />
          <stop offset="100%" stopColor="#c8b688" />
        </linearGradient>

        <linearGradient id="pgm-qbox-front" x1="0" y1="0" x2="1" y2="0.1">
          <stop offset="0%" stopColor="#ede0c7" />
          <stop offset="65%" stopColor="#e0cfa9" />
          <stop offset="100%" stopColor="#cfb98f" />
        </linearGradient>

        <linearGradient id="pgm-cast" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#141e2b" stopOpacity="0.26" />
          <stop offset="65%" stopColor="#141e2b" stopOpacity="0.11" />
          <stop offset="100%" stopColor="#141e2b" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* ================================================================
          UPPER SHELF (y = 0 .. 144) — FULLY STOCKED EDGE TO EDGE
         ================================================================ */}
      <rect x="0" y="7" width="420" height="108" fill="url(#pgm-wall)" />
      <rect x="0" y="12" width="420" height="102" fill="url(#pgm-peg)" />
      <rect x="0" y="0" width="420" height="7" fill="url(#pgm-valance)" />
      <rect x="0" y="7" width="420" height="10" fill="#141e2b" opacity="0.12" />

      <rect x="92" y="7" width="9" height="108" fill="#c3bdb0" opacity="0.6" />
      <rect x="319" y="7" width="9" height="108" fill="#c3bdb0" opacity="0.6" />

      {/* Upper steel deck & front rail */}
      <polygon points="0,111 420,111 420,131 0,131" fill="url(#pgm-deck)" />
      <rect x="0" y="131" width="420" height="13" fill="url(#pgm-upper-rail)" />
      <line x1="0" y1="111" x2="420" y2="111" stroke="#b3ad9d" strokeWidth="1" />
      <line x1="0" y1="144" x2="420" y2="144" stroke="#999282" strokeWidth="1.5" />

      {/* Shaded back row on upper shelf (rounded bottle/can forms rather than flat rectangles) */}
      <g>
        <path d="M40 46 V114 H82 V46 Z" fill="#6b2a20" opacity="0.54" />
        <ellipse cx="61" cy="46" rx="21" ry="3.6" fill="#8e4f44" opacity="0.54" />
        <path d="M210 46 Q210 30 216 20 V11 H228 V20 Q234 30 234 46 V114 H210 Z" fill="#23402b" opacity="0.58" />
        <rect x="215" y="6" width="14" height="6" rx="1.5" fill="#7c8692" opacity="0.55" />
        <path d="M284 44 V114 H322 V44 Z" fill="#182f4e" opacity="0.52" />
        <ellipse cx="303" cy="44" rx="19" ry="3.2" fill="#324e73" opacity="0.5" />
        <rect x="0" y="106" width="420" height="8" fill="#141e2b" opacity="0.12" />
      </g>

      {/* 1. Amber oil jug bleeding left (-10..54) */}
      <g>
        <polygon points="48,123 74,123 64,111 44,111" fill="url(#pgm-cast)" />
        <ellipse cx="22" cy="124" rx="34" ry="4" fill="#141e2b" opacity="0.36" />
        <path
          d="M-8 42 Q-8 26 12 20 V11 H30 V20 Q52 26 52 44 V116 Q52 123 44 123 H0 Q-8 123 -8 116 Z"
          fill="url(#pgm-oil)"
        />
        <rect x="9" y="3" width="24" height="9" rx="2" fill="#bd3d28" />
        <path d={wrapPath(-7, 62, 42, 36, 4.5)} fill="url(#pgm-wrap)" />
        <path d={wrapPath(-7, 70, 42, 5, 4.5)} fill="#0a3e87" opacity="0.88" />
        <rect x="0" y="30" width="5.5" height="84" rx="2.5" fill="#ffffff" opacity="0.4" />
      </g>

      {/* 2. Terracotta pantry tin with curved wrap & stamped lid (60..124) */}
      <g>
        <polygon points="118,123 144,123 136,111 116,111" fill="url(#pgm-cast)" />
        <ellipse cx="92" cy="124" rx="33" ry="4" fill="#141e2b" opacity="0.38" />
        <path d="M62 40 V118 Q92 126 122 118 V40 Z" fill="url(#pgm-terra)" />
        <ellipse cx="92" cy="40" rx="30" ry="5" fill="url(#pgm-lid)" stroke="#8b95a3" strokeWidth="1.1" />
        <ellipse cx="92" cy="40" rx="19" ry="3" fill="none" stroke="#a0a9b6" strokeWidth="0.9" />
        <path d={wrapPath(62, 62, 60, 36, 5.5)} fill="url(#pgm-wrap)" />
        <path d={wrapPath(62, 70, 60, 4.5, 5.5)} fill="#bc4c3a" opacity="0.88" />
        <path d="M60 118 Q92 127 124 118" fill="none" stroke="url(#pgm-metal)" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M60 41 Q92 49 124 41" fill="none" stroke="url(#pgm-metal)" strokeWidth="4.5" strokeLinecap="round" />
        <rect x="70" y="48" width="5" height="66" rx="2" fill="#ffffff" opacity="0.22" />
      </g>

      {/* 3. Plump stitched kraft rice sack (132..214) */}
      <g>
        <polygon points="206,123 234,123 224,111 202,111" fill="url(#pgm-cast)" />
        <ellipse cx="174" cy="124" rx="42" ry="4.5" fill="#141e2b" opacity="0.38" />
        <path
          d="M144 22 L204 20 L201 36 Q216 64 214 114 Q214 123 200 123 H148 Q134 123 134 114 Q132 64 147 36 Z"
          fill="url(#pgm-kraft)"
        />
        <path d="M144 22 L204 20 L202 32 L146 33 Z" fill="#b48d59" />
        <line x1="147" y1="28" x2="201" y2="27" stroke="#6c4d26" strokeWidth="1.2" strokeDasharray="3.5 3" />
        <path d={wrapPath(142, 70, 64, 28, 5)} fill="url(#pgm-wrap)" />
        <path d={wrapPath(142, 70, 64, 7, 5)} fill="#0a3e87" opacity="0.9" />
      </g>

      {/* 4. Staggered green & amber glass bottles (224..294) */}
      <g>
        <polygon points="286,122 310,122 302,111 282,111" fill="url(#pgm-cast)" />
        {/* Back amber bottle */}
        <ellipse cx="276" cy="120" rx="16" ry="3.2" fill="#141e2b" opacity="0.32" />
        <path
          d="M262 50 Q262 34 270 22 V13 H284 V22 Q292 34 292 50 V114 Q292 120 284 120 H270 Q262 120 262 114 Z"
          fill="url(#pgm-glass-amber)"
        />
        <rect x="268" y="7" width="18" height="7" rx="1.5" fill="url(#pgm-metal)" />
        <path d={wrapPath(263, 66, 28, 34, 3.8)} fill="url(#pgm-wrap)" />
        <rect x="267" y="50" width="3.8" height="64" rx="1.8" fill="#ffffff" opacity="0.36" />

        {/* Front green bottle */}
        <ellipse cx="242" cy="124" rx="17" ry="3.6" fill="#141e2b" opacity="0.4" />
        <path
          d="M226 44 Q226 28 234 18 V9 H250 V18 Q258 28 258 44 V117 Q258 123 250 123 H234 Q226 123 226 117 Z"
          fill="url(#pgm-glass-green)"
        />
        <rect x="233" y="3" width="18" height="7" rx="1.5" fill="url(#pgm-metal)" />
        <path d={wrapPath(227, 62, 30, 37, 4)} fill="url(#pgm-wrap)" />
        <path d={wrapPath(227, 70, 30, 5, 4)} fill="#3f6b4b" opacity="0.9" />
        <rect x="232" y="44" width="4.2" height="72" rx="2" fill="#ffffff" opacity="0.4" />
      </g>

      {/* 5. TURNED navy carton + butter carton bleeding right (300..434) */}
      <g>
        <polygon points="354,122 378,122 370,111 350,111" fill="url(#pgm-cast)" />
        <polygon points="300,121 320,124 366,118 348,114" fill="#141e2b" opacity="0.34" />
        {/* Sunlit left face */}
        <polygon points="302,16 320,22 320,123 302,118" fill="url(#pgm-box-blue-lit)" />
        {/* Turned front face */}
        <polygon points="320,22 362,14 362,116 320,123" fill="url(#pgm-box-blue-front)" />
        <polygon points="302,16 344,9 362,14 320,22" fill="#5e8cc4" />
        <polygon points="302,48 320,54 320,82 302,76" fill="#fcf8ed" />
        <polygon points="320,54 362,46 362,74 320,82" fill="#e2d9c4" />

        {/* Butter carton bleeding right */}
        <rect x="374" y="36" width="58" height="86" rx="2" fill="url(#pgm-box-butter)" />
        <rect x="374" y="60" width="58" height="18" fill="#b94836" opacity="0.9" />
      </g>

      {/* ================================================================
          LOWER SHELF (y = 144 .. 306) — WIDE EMPTY GAP IN CENTER
         ================================================================ */}
      <rect x="0" y="144" width="420" height="128" fill="url(#pgm-wall)" />
      <rect x="0" y="150" width="420" height="120" fill="url(#pgm-peg)" />

      {/* Strong overhang shadow under upper shelf + bay light strip */}
      <rect x="0" y="144" width="420" height="16" fill="#141e2b" opacity="0.16" />
      <rect x="0" y="144" width="420" height="5" fill="#141e2b" opacity="0.18" />
      <rect x="108" y="144" width="204" height="3" rx="1.5" fill="#fffdf2" opacity={active ? 0.96 : 0.6} />

      <rect x="70" y="144" width="9" height="128" fill="#c3bdb0" opacity="0.58" />
      <rect x="341" y="144" width="9" height="128" fill="#c3bdb0" opacity="0.58" />

      {/* Overhead shop light pooling onto center gap */}
      <rect
        className="pg-gap-glow"
        x="72"
        y="144"
        width="276"
        height="132"
        fill="url(#pgm-gap-light)"
        opacity={active ? 1 : 0.64}
      />

      {/* Lower steel shelf deck */}
      <polygon points="0,270 420,270 420,306 0,306" fill="url(#pgm-deck)" />
      <line x1="0" y1="270" x2="420" y2="270" stroke="#b0a999" strokeWidth="1.5" />
      <line x1="0" y1="304" x2="420" y2="304" stroke="#ffffff" strokeWidth="2" />

      {/* Shaded back row peeking behind lower left & right goods */}
      <g>
        <rect x="4" y="182" width="48" height="92" rx="3" fill="#8b8271" opacity="0.52" />
        <path d="M364 184 Q364 170 382 164 V154 H396 V164 Q414 170 414 184 V274 H364 Z" fill="#8f9eae" opacity="0.52" />
      </g>

      {/* LEFT EDGE GOODS on lower shelf (-20..76) */}
      <g>
        {/* Dramatic rightward cast shadow spilling into the empty gap */}
        <polygon points="72,286 116,284 96,270 68,270" fill="url(#pgm-cast)" />
        <ellipse cx="48" cy="288" rx="30" ry="4.5" fill="#141e2b" opacity="0.4" />

        {/* Tall olive tin bleeding left */}
        <path d="M-24 182 V284 Q-2 292 20 284 V182 Z" fill="url(#pgm-olive)" />
        <path d={wrapPath(-24, 208, 44, 42, 5)} fill="url(#pgm-wrap)" />
        <path d="M-26 284 Q-2 292 22 284" fill="none" stroke="url(#pgm-metal)" strokeWidth="4.5" />
        <path d="M-26 183 Q-2 191 22 183" fill="none" stroke="url(#pgm-metal)" strokeWidth="4.5" />

        {/* Bottom cream tin */}
        <path d="M22 230 V284 Q48 292 74 284 V230 Z" fill="url(#pgm-cream)" />
        <path d={wrapPath(22, 248, 52, 16, 4.8)} fill="#0a3e87" opacity="0.92" />
        <path d="M20 284 Q48 293 76 284" fill="none" stroke="url(#pgm-metal)" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M20 231 Q48 239 76 231" fill="none" stroke="url(#pgm-metal)" strokeWidth="4.5" strokeLinecap="round" />

        {/* Top cream tin slightly askew */}
        <g transform="translate(-2, 0) rotate(-2 48 228)">
          <ellipse cx="48" cy="230" rx="25" ry="3.5" fill="#141e2b" opacity="0.24" />
          <path d="M24 176 V226 Q48 234 72 226 V176 Z" fill="url(#pgm-cream)" />
          <ellipse cx="48" cy="176" rx="24" ry="4.5" fill="url(#pgm-lid)" stroke="#8b95a3" strokeWidth="1.1" />
          <path d={wrapPath(24, 192, 48, 14, 4.5)} fill="#0a3e87" opacity="0.92" />
          <path d="M22 226 Q48 235 74 226" fill="none" stroke="url(#pgm-metal)" strokeWidth="4" strokeLinecap="round" />
          <path d="M22 177 Q48 185 74 177" fill="none" stroke="url(#pgm-metal)" strokeWidth="4.5" strokeLinecap="round" />
        </g>
      </g>

      {/* EMPTY GAP IN THE CENTER (x = 76 .. 344) + PLAIN QUESTION CARTON WHEN TYPING */}
      <g>
        <ellipse cx="150" cy="285" rx="26" ry="4.2" fill="#cbc4b4" opacity="0.72" />
        <ellipse cx="270" cy="285" rx="26" ry="4.2" fill="#cbc4b4" opacity="0.7" />
        <ellipse cx="210" cy="286" rx="30" ry="4.5" fill="#c6bfb0" opacity={active ? 0.88 : 0.56} />

        <g
          className={`pg-qcarton${hasTyped ? " pg-qcarton-visible" : ""}`}
          aria-hidden={!hasTyped}
        >
          <polygon points="274,286 306,286 296,270 270,270" fill="url(#pgm-cast)" opacity="0.82" />
          <ellipse cx="210" cy="287" rx="68" ry="4.5" fill="#141e2b" opacity="0.28" />
          <polygon points="276,166 286,174 286,282 276,286" fill="#bea67c" fillOpacity="0.9" />
          <rect x="144" y="166" width="132" height="120" rx="2" fill="url(#pgm-qbox-front)" fillOpacity="0.92" />
          <polygon points="144,166 154,154 208,154 208,166" fill="#f0e2c6" stroke="#b69d73" strokeWidth="1" />
          <polygon points="212,166 212,154 266,154 276,166" fill="#e1cfa9" stroke="#a68d64" strokeWidth="1" />
          <line x1="276" y1="166" x2="276" y2="286" stroke="#997f56" strokeWidth="1" opacity="0.65" />
          <path
            d="M 144 166 L 144 286 L 276 286 L 286 282 L 286 174 L 276 166 Z"
            fill="none"
            stroke="#0a3e87"
            strokeWidth="1.8"
            strokeDasharray="6 4.5"
          />

          <text x="210" y="218" textAnchor="middle" className="pg-qcarton-mark-mobile">
            ?
          </text>
          {cartonLines.map((line, i) => (
            <text
              key={`${line}-${i}`}
              x="210"
              y={cartonLines.length === 1 ? 256 : 246 + i * 22}
              textAnchor="middle"
              className="pg-qcarton-word-mobile"
            >
              {line.toUpperCase()}
            </text>
          ))}
        </g>
      </g>

      {/* RIGHT EDGE GOODS on lower shelf (344..444) */}
      <g>
        <ellipse cx="376" cy="288" rx="30" ry="4.5" fill="#141e2b" opacity="0.38" />
        <path
          d="M346 196 Q346 176 364 170 V158 H382 V170 Q400 176 400 196 V278 Q400 286 392 286 H354 Q346 286 346 278 Z"
          fill="url(#pgm-jug-white)"
        />
        <rect x="363" y="148" width="20" height="11" rx="2" fill="#0a3e87" />
        <path d={wrapPath(347, 222, 46, 40, 4.8)} fill="url(#pgm-jug-label)" />
        <path d={wrapPath(347, 246, 46, 9, 4.8)} fill="url(#pgm-wrap)" opacity="0.94" />
        <rect x="353" y="180" width="5.5" height="96" rx="2.75" fill="#ffffff" opacity="0.8" />

        <rect x="404" y="172" width="40" height="114" rx="2" fill="url(#pgm-kraft)" />
        <rect x="404" y="212" width="40" height="28" fill="url(#pgm-wrap)" />
      </g>
    </svg>
  );
}
