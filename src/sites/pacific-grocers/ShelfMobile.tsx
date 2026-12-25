import { formatCartonLines } from "./shelfText";

/**
 * Dedicated two-shelf phone drawing (viewBox 0 0 740 326, 2.27:1 aspect).
 * Framed so container aspect ratios from 320px to 639px stay strictly narrower
 * than 2.27:1, guaranteeing 100% vertical height visibility (zero cut-off upper-shelf
 * caps!) while wholesale packs continue naturally past both viewport edges.
 *
 * Mirrors the desktop wholesale objects — ribbed 5-gallon oil jug, clear bottles
 * showing pegboard behind, stitched slumped rice sack, taped kraft case with crushed
 * corner, shrink-wrapped can trays with glossy film highlights, and ribbed #10 tins.
 */
export function ShelfMobile({
  active,
  typedItem,
  showQuestionCarton,
}: {
  active: boolean;
  typedItem: string;
  showQuestionCarton: boolean;
}) {
  const trimmed = typedItem.trim();
  const cartonLines = formatCartonLines(trimmed, 10);

  const renderTin = (
    x: number,
    topY: number,
    w: number,
    h: number,
    fill: string,
    opts?: { showLid?: boolean; paperBand?: boolean; tiltDeg?: number },
  ) => {
    const cx = x + w / 2;
    const rx = w / 2;
    const botY = topY + h;
    const curve = Math.round(w * 0.11);
    const transform = opts?.tiltDeg ? `rotate(${opts.tiltDeg} ${cx} ${botY})` : undefined;
    return (
      <g transform={transform}>
        <path d={`M ${x} ${topY} V ${botY} Q ${cx} ${botY + curve} ${x + w} ${botY} V ${topY} Z`} fill={fill} />
        {opts?.paperBand && (
          <path
            d={`M ${x + 0.5} ${topY + h * 0.24} Q ${cx} ${topY + h * 0.24 + curve * 0.8} ${x + w - 0.5} ${topY + h * 0.24} V ${topY + h * 0.78} Q ${cx} ${topY + h * 0.78 + curve * 0.8} ${x + 0.5} ${topY + h * 0.78} Z`}
            fill="url(#pgm-paper-plain)"
          />
        )}
        {[0.24, 0.36, 0.68, 0.8].map((t) => {
          const ry = topY + h * t;
          return (
            <g key={t}>
              <path d={`M ${x + 1} ${ry} Q ${cx} ${ry + curve * 0.7} ${x + w - 1} ${ry}`} fill="none" stroke="#1f2731" strokeWidth="1.6" opacity={opts?.paperBand ? 0.22 : 0.46} />
              <path d={`M ${x + 1} ${ry + 1.6} Q ${cx} ${ry + 1.6 + curve * 0.7} ${x + w - 1} ${ry + 1.6}`} fill="none" stroke="#ffffff" strokeWidth="1.2" opacity={opts?.paperBand ? 0.34 : 0.64} />
            </g>
          );
        })}
        {opts?.showLid && (
          <g>
            <ellipse cx={cx} cy={topY} rx={rx} ry={curve * 0.75} fill="url(#pgm-lid)" stroke="#7c8795" strokeWidth="1.1" />
            <ellipse cx={cx} cy={topY} rx={rx * 0.68} ry={curve * 0.45} fill="none" stroke="#96a0ae" strokeWidth="0.9" />
          </g>
        )}
        <path d={`M ${x} ${topY + 4.4} Q ${cx} ${topY + 4.4 + curve} ${x + w} ${topY + 4.4}`} fill="none" stroke="#182230" strokeWidth="2" opacity="0.32" />
        <path d={`M ${x - 1} ${topY + 1} Q ${cx} ${topY + 1 + curve} ${x + w + 1} ${topY + 1}`} fill="none" stroke="url(#pgm-metal)" strokeWidth="4.6" strokeLinecap="round" />
        <path d={`M ${x - 1} ${botY} Q ${cx} ${botY + curve} ${x + w + 1} ${botY}`} fill="none" stroke="url(#pgm-metal)" strokeWidth="4.4" strokeLinecap="round" />
        <rect x={x + w * 0.14} y={topY + 6} width={w * 0.08} height={h - 12} rx="2" fill="#ffffff" opacity={opts?.paperBand ? 0.24 : 0.44} />
      </g>
    );
  };

  const renderMiniShrinkTray = (x: number, baseY: number, w: number, trayH: number, canH: number) => {
    const canW = (w - 12) / 3;
    const canTop = baseY - canH;
    const trayTop = baseY - trayH;
    return (
      <g>
        {[0, 1, 2].map((i) => {
          const cx0 = x + 6 + i * canW;
          const cw = canW - 2;
          return (
            <g key={i}>
              <rect x={cx0} y={canTop} width={cw} height={canH - 4} fill="url(#pgm-tin-body)" />
              <rect x={cx0 + cw - 3} y={canTop + 2} width="3" height={canH - 8} fill="#25303d" opacity="0.28" />
              <ellipse cx={cx0 + cw / 2} cy={canTop} rx={cw / 2} ry="3" fill="url(#pgm-lid)" stroke="#687382" strokeWidth="1" />
              <line x1={cx0 + 1} y1={canTop + canH * 0.28} x2={cx0 + cw - 1} y2={canTop + canH * 0.28} stroke="#36414f" strokeWidth="1" opacity="0.4" />
              <rect x={cx0} y={canTop + canH * 0.32} width={cw} height={canH * 0.3} fill="url(#pgm-can-matte)" opacity="0.94" />
              <path d={`M ${cx0} ${canTop + 1} Q ${cx0 + cw / 2} ${canTop + 3.6} ${cx0 + cw} ${canTop + 1}`} fill="none" stroke="url(#pgm-metal)" strokeWidth="2.8" />
              <rect x={cx0 + 3} y={canTop + 5} width="3.2" height={canH - trayH - 4} rx="1.4" fill="#ffffff" opacity="0.44" />
            </g>
          );
        })}
        <rect x={x + 5} y={trayTop - 2} width={w - 10} height="9" fill="#2c1e0f" opacity="0.24" />
        <path
          d={`M ${x} ${trayTop} L ${x + 11} ${trayTop} L ${x + 17} ${trayTop + 7} H ${x + w - 17} L ${x + w - 11} ${trayTop} L ${x + w} ${trayTop} V ${baseY} H ${x} Z`}
          fill="url(#pgm-kraft-box)"
        />
        <polygon points={`${x + w},${trayTop} ${x + w + 7},${trayTop - 4} ${x + w + 7},${baseY - 4} ${x + w},${baseY}`} fill="#8f6b41" />
        <path
          d={`M ${x} ${trayTop} L ${x + 11} ${trayTop} L ${x + 17} ${trayTop + 7} H ${x + w - 17} L ${x + w - 11} ${trayTop} L ${x + w} ${trayTop}`}
          fill="none"
          stroke="#e8d2ad"
          strokeWidth="1.6"
        />
        {/* Shrink film overlay + diagonal highlights + rounded can-shoulder glints */}
        <path
          d={`M ${x - 1} ${canTop - 4} Q ${x + w / 2} ${canTop - 8} ${x + w + 1} ${canTop - 4} L ${x + w + 7} ${canTop - 7} V ${baseY - 4} L ${x + w} ${baseY} H ${x - 1} Z`}
          fill="url(#pgm-shrink-film)"
        />
        <polygon points={`${x + 7},${canTop - 3} ${x + 26},${canTop - 4} ${x + 13},${baseY - 2} ${x + 1},${baseY - 2}`} fill="#ffffff" opacity="0.44" />
        <polygon points={`${x + w * 0.56},${canTop - 4} ${x + w * 0.68},${canTop - 4} ${x + w * 0.52},${baseY - 4} ${x + w * 0.45},${baseY - 4}`} fill="#ffffff" opacity="0.24" />
        {[0, 1, 2].map((i) => (
          <path
            key={`mg-${i}`}
            d={`M ${x + 9 + i * canW} ${canTop - 1} Q ${x + 16 + i * canW} ${canTop - 4} ${x + 23 + i * canW} ${canTop - 1}`}
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.72"
          />
        ))}
        <path d={`M ${x} ${canTop - 4} Q ${x + w / 2} ${canTop - 7.5} ${x + w} ${canTop - 4}`} fill="none" stroke="#ffffff" strokeWidth="1.2" opacity="0.72" />
      </g>
    );
  };

  return (
    <svg
      className="pg-shelf-svg pg-shelf-svg-mobile"
      viewBox="0 0 740 326"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label={
        showQuestionCarton
          ? `Two sunlit wholesale shelves stocked with unbranded 5-gallon jugs, clear bottles, a stitched rice sack, taped kraft cases, shrink-wrapped can trays, and number-10 tins, with a plain question-marked carton asking about ${trimmed} in the lower shelf gap.`
          : "Two sunlit wholesale shelves stocked with unbranded 5-gallon jugs, clear bottles, a stitched rice sack, taped kraft cases, shrink-wrapped can trays, and number-10 tins, with one wide empty gap on the lower shelf."
      }
    >
      <defs>
        <pattern id="pgm-peg" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="9" cy="9" r="1.2" fill="#8b8374" opacity="0.32" />
        </pattern>

        <linearGradient id="pgm-wall" x1="0" y1="0" x2="1" y2="0.16">
          <stop offset="0%" stopColor="#f1ece1" />
          <stop offset="50%" stopColor="#e8e2d5" />
          <stop offset="100%" stopColor="#d5cebe" />
        </linearGradient>

        <radialGradient id="pgm-gap-light" cx="48%" cy="54%" r="52%">
          <stop offset="0%" stopColor="#fffef5" stopOpacity="0.96" />
          <stop offset="56%" stopColor="#faf5e2" stopOpacity="0.44" />
          <stop offset="100%" stopColor="#faf5e2" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="pgm-valance" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#faf8f2" />
          <stop offset="70%" stopColor="#e5e0d4" />
          <stop offset="100%" stopColor="#b8b1a0" />
        </linearGradient>

        <linearGradient id="pgm-deck" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#beb7a7" />
          <stop offset="18%" stopColor="#ebe7dc" />
          <stop offset="80%" stopColor="#faf8f3" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>

        <linearGradient id="pgm-upper-rail" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fbfaf6" />
          <stop offset="68%" stopColor="#e5e0d4" />
          <stop offset="100%" stopColor="#afa896" />
        </linearGradient>

        <linearGradient id="pgm-metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#cfd6de" />
          <stop offset="18%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#ced5de" />
          <stop offset="84%" stopColor="#7a8492" />
          <stop offset="100%" stopColor="#949da9" />
        </linearGradient>

        <linearGradient id="pgm-tin-body" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c9d0d8" />
          <stop offset="20%" stopColor="#f5f8fc" />
          <stop offset="46%" stopColor="#c8d0d9" />
          <stop offset="82%" stopColor="#798492" />
          <stop offset="100%" stopColor="#909aa7" />
        </linearGradient>

        <linearGradient id="pgm-tin-gold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c7a967" />
          <stop offset="20%" stopColor="#f3dfa6" />
          <stop offset="50%" stopColor="#c5a45c" />
          <stop offset="84%" stopColor="#7c6028" />
          <stop offset="100%" stopColor="#95773a" />
        </linearGradient>

        <linearGradient id="pgm-lid" x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0%" stopColor="#f4f7fb" />
          <stop offset="52%" stopColor="#cdd4de" />
          <stop offset="100%" stopColor="#9099a7" />
        </linearGradient>

        <linearGradient id="pgm-paper-plain" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f2ecdf" />
          <stop offset="22%" stopColor="#fffdf7" />
          <stop offset="58%" stopColor="#ece4d2" />
          <stop offset="88%" stopColor="#c5b99e" />
          <stop offset="100%" stopColor="#d2c6ad" />
        </linearGradient>

        <linearGradient id="pgm-can-matte" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c9d3dc" />
          <stop offset="22%" stopColor="#edf3f8" />
          <stop offset="58%" stopColor="#cad4de" />
          <stop offset="88%" stopColor="#8fa0b2" />
          <stop offset="100%" stopColor="#a4b3c3" />
        </linearGradient>

        <linearGradient id="pgm-oil-5gal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d68c16" />
          <stop offset="18%" stopColor="#fde382" />
          <stop offset="42%" stopColor="#e5a123" />
          <stop offset="82%" stopColor="#9f5607" />
          <stop offset="100%" stopColor="#b06712" />
        </linearGradient>

        <linearGradient id="pgm-hdpe-5gal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#edf2f7" />
          <stop offset="18%" stopColor="#ffffff" />
          <stop offset="56%" stopColor="#e4ecf3" />
          <stop offset="88%" stopColor="#b2bfd0" />
          <stop offset="100%" stopColor="#c4d0dc" />
        </linearGradient>

        <linearGradient id="pgm-clear-glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.46" />
          <stop offset="24%" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="68%" stopColor="#8ba5b8" stopOpacity="0.06" />
          <stop offset="90%" stopColor="#2f495e" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.26" />
        </linearGradient>

        <linearGradient id="pgm-shrink-film" x1="0" y1="0" x2="1" y2="0.25">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.24" />
          <stop offset="35%" stopColor="#eef6fc" stopOpacity="0.08" />
          <stop offset="72%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#cfdce8" stopOpacity="0.22" />
        </linearGradient>

        <linearGradient id="pgm-kraft-box" x1="0" y1="0" x2="1" y2="0.08">
          <stop offset="0%" stopColor="#d5b382" />
          <stop offset="58%" stopColor="#c49d68" />
          <stop offset="100%" stopColor="#a77f4d" />
        </linearGradient>
        <linearGradient id="pgm-kraft-lit" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#e8cea1" />
          <stop offset="100%" stopColor="#d7b684" />
        </linearGradient>
        <linearGradient id="pgm-tape" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f5e3ba" stopOpacity="0.8" />
          <stop offset="55%" stopColor="#dec086" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#c9a567" stopOpacity="0.72" />
        </linearGradient>

        <linearGradient id="pgm-sack-kraft" x1="0" y1="0" x2="1" y2="0.14">
          <stop offset="0%" stopColor="#ebd8b6" />
          <stop offset="24%" stopColor="#f4e5c8" />
          <stop offset="62%" stopColor="#cda875" />
          <stop offset="92%" stopColor="#9c7544" />
          <stop offset="100%" stopColor="#8c6639" />
        </linearGradient>

        <linearGradient id="pgm-qbox-front" x1="0" y1="0" x2="1" y2="0.1">
          <stop offset="0%" stopColor="#efe2ca" />
          <stop offset="65%" stopColor="#e1d0ab" />
          <stop offset="100%" stopColor="#cfb98f" />
        </linearGradient>

        <linearGradient id="pgm-cast" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#141e2b" stopOpacity="0.28" />
          <stop offset="65%" stopColor="#141e2b" stopOpacity="0.11" />
          <stop offset="100%" stopColor="#141e2b" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* ================================================================
          UPPER SHELF (y = 0 .. 152) — FULLY STOCKED EDGE TO EDGE
          Extra top headroom (tallest cap starts at y = 20) so ZERO caps clip!
         ================================================================ */}
      <rect x="0" y="7" width="740" height="114" fill="url(#pgm-wall)" />
      <rect x="0" y="12" width="740" height="108" fill="url(#pgm-peg)" />
      <rect x="0" y="0" width="740" height="7" fill="url(#pgm-valance)" />
      <rect x="0" y="7" width="740" height="10" fill="#141e2b" opacity="0.12" />

      {/* Slotted steel upright posts (x=250 visible right through clear bottle!) */}
      {[250, 492].map((px) => (
        <g key={px} opacity="0.65">
          <rect x={px} y="7" width="9" height="114" fill="#c3bdb0" />
          {[22, 46, 70, 94].map((py) => (
            <rect key={py} x={px + 3} y={py} width="3" height="10" rx="0.8" fill="#777163" />
          ))}
        </g>
      ))}

      {/* Upper steel deck & front rail */}
      <polygon points="0,120 740,120 740,139 0,139" fill="url(#pgm-deck)" />
      <rect x="0" y="139" width="740" height="13" fill="url(#pgm-upper-rail)" />
      <line x1="0" y1="120" x2="740" y2="120" stroke="#b3ad9d" strokeWidth="1" />
      <line x1="0" y1="152" x2="740" y2="152" stroke="#999282" strokeWidth="1.5" />

      {/* Recessed back row on upper shelf */}
      <g opacity="0.46">
        <rect x="74" y="48" width="52" height="72" rx="3" fill="#6f7986" />
        <rect x="370" y="46" width="54" height="74" rx="2" fill="#7c5f3a" />
        <rect x="572" y="52" width="52" height="68" rx="3" fill="#68727e" />
        <rect x="0" y="114" width="740" height="7" fill="#141e2b" opacity="0.22" />
      </g>

      {/* U1. Far-left #10 tins bleeding past left edge (24..104) */}
      <g>
        <ellipse cx="64" cy="133" rx="38" ry="4.5" fill="#141e2b" opacity="0.36" />
        {renderTin(26, 46, 76, 84, "url(#pgm-tin-body)", { showLid: true, paperBand: true })}
      </g>

      {/* U2. Ribbed 5-gallon golden cooking-oil jug (116..204 — visible at 320 & 390!) */}
      <g>
        <polygon points="198,132 226,132 214,120 194,120" fill="url(#pgm-cast)" />
        <ellipse cx="166" cy="134" rx="46" ry="5.5" fill="#f3b228" opacity="0.22" />
        <ellipse cx="160" cy="133" rx="44" ry="4.8" fill="#141e2b" opacity="0.38" />
        <path
          d="M118 52 Q118 36 136 32 H184 Q202 34 202 52 V124 Q202 132 192 132 H128 Q118 132 118 124 Z"
          fill="url(#pgm-oil-5gal)"
        />
        {/* Molded handle arch */}
        <path d="M168 38 H186 Q192 38 192 46 V58 Q192 64 185 64 H168 Q163 64 163 58 V46 Q163 38 168 38 Z" fill="#e5dfd3" stroke="#7a3f04" strokeWidth="1.2" strokeOpacity="0.6" />
        {/* Pour neck & red ribbed cap (starts at y=18 — plenty of headroom!) */}
        <rect x="134" y="25" width="22" height="8" rx="1.5" fill="#f3cd6c" />
        <rect x="131" y="17" width="28" height="10" rx="2" fill="#b83622" />
        <rect x="135" y="18.5" width="5.5" height="7" rx="1" fill="#f28e7b" opacity="0.6" />
        {/* Horizontal structural ribs */}
        {[66, 90, 112].map((ry) => (
          <g key={ry}>
            <rect x="122" y={ry} width="76" height="6" rx="3" fill="#7a3f04" opacity="0.22" />
            <line x1="124" y1={ry + 6} x2="196" y2={ry + 6} stroke="#ffefb0" strokeWidth="1.2" opacity="0.6" />
          </g>
        ))}
        <rect x="124" y="42" width="7" height="82" rx="3.5" fill="#ffffff" opacity="0.44" />
      </g>

      {/* U3. Clear glass/PET bottle pair showing pegboard & upright behind (216..288) */}
      <g>
        {/* Back pale-amber clear bottle */}
        <ellipse cx="268" cy="129" rx="15" ry="3" fill="#141e2b" opacity="0.26" />
        <path d="M254 58 Q268 61 282 58 V124 Q282 128 275 128 H261 Q254 128 254 124 Z" fill="#d9942a" fillOpacity="0.32" />
        <path
          d="M253 54 Q253 42 261 33 V24 H275 V33 Q283 42 283 54 V124 Q283 129 275 129 H261 Q253 129 253 124 Z"
          fill="url(#pgm-clear-glass)"
          stroke="#485c6b"
          strokeOpacity="0.5"
          strokeWidth="1.2"
        />
        <rect x="260" y="18" width="16" height="7" rx="1.5" fill="url(#pgm-metal)" />
        <rect x="257" y="54" width="3.5" height="68" rx="1.5" fill="#ffffff" opacity="0.72" />

        {/* Front crystal-clear bottle over the slotted upright post */}
        <ellipse cx="236" cy="133" rx="17" ry="3.4" fill="#141e2b" opacity="0.32" />
        <path d="M220 58 Q236 62 252 58 V127 Q252 132 244 132 H228 Q220 132 220 127 Z" fill="#c4dfec" fillOpacity="0.22" />
        <path
          d="M219 52 Q219 38 228 28 V19 H244 V28 Q253 38 253 52 V127 Q253 132 244 132 H228 Q219 132 219 127 Z"
          fill="url(#pgm-clear-glass)"
          stroke="#3e5568"
          strokeOpacity="0.54"
          strokeWidth="1.3"
        />
        <ellipse cx="236" cy="58" rx="15" ry="2.4" fill="#ffffff" fillOpacity="0.56" stroke="#537288" strokeOpacity="0.44" strokeWidth="0.9" />
        <rect x="227" y="12" width="18" height="8" rx="1.5" fill="#0a3e87" />
        <rect x="224" y="52" width="4.2" height="74" rx="2" fill="#ffffff" opacity="0.78" />
      </g>

      {/* U4. Heavy stitched kraft rice sack with slump & dangling cotton thread (296..396) */}
      <g transform="rotate(1.4 346 132)">
        <polygon points="392,132 418,132 406,120 386,120" fill="url(#pgm-cast)" />
        <ellipse cx="346" cy="133" rx="50" ry="4.8" fill="#141e2b" opacity="0.38" />
        <path
          d="M312 24 L378 21 L375 38 C389 60 398 92 394 124 Q392 133 376 132 H316 Q298 133 298 123 C294 90 304 60 315 39 Z"
          fill="url(#pgm-sack-kraft)"
        />
        <path d="M311 24 L379 21 L377 35 L313 37 Z" fill="#b0844e" />
        <line x1="314" y1="30" x2="376" y2="28" stroke="#47331b" strokeWidth="1.6" strokeDasharray="4.5 3" />
        {/* Dangling cotton thread tail */}
        <path d="M377 28 Q386 34 383 47" fill="none" stroke="#594123" strokeWidth="1.2" strokeLinecap="round" />
        {/* Gravity slump folds */}
        <path d="M306 90 Q346 102 386 88" fill="none" stroke="#6e4d26" strokeWidth="1.7" opacity="0.36" />
        <path d="M304 114 Q346 123 388 112" fill="none" stroke="#5c3e1d" strokeWidth="1.5" opacity="0.3" />
        <path d="M318 44 Q306 84 312 124" fill="none" stroke="#fffbf0" strokeWidth="5.5" strokeLinecap="round" opacity="0.32" />
      </g>

      {/* U5. Corrugated kraft master case with glossy packing tape, side hand-hold & crushed corner (408..510) */}
      <g>
        <polygon points="498,132 526,132 514,120 494,120" fill="url(#pgm-cast)" />
        <polygon points="410,128 426,133 504,128 488,123" fill="#141e2b" opacity="0.36" />
        <polygon points="410,32 428,38 428,132 410,126" fill="url(#pgm-kraft-lit)" />
        {/* Die-cut hand-hold on sunlit side */}
        <path d="M414 76 L423 79 Q425 80 425 84 Q425 88 423 87 L414 84 Q413 83 413 80 Q413 76 414 76 Z" fill="#5c4223" />
        <path d="M428 38 L492 32 L502 40 L506 54 L506 128 L428 132 Z" fill="url(#pgm-kraft-box)" />
        <polygon points="410,32 484,26 492,32 428,38" fill="#e3cca2" />
        {/* Crushed corner facets + crease line */}
        <polygon points="492,32 502,40 487,51" fill="#9a7445" />
        <polygon points="502,40 506,54 487,51" fill="#7c5b33" />
        <path d="M492 32 L487 51 L506 54 M487 51 L478 58" fill="none" stroke="#573d1e" strokeWidth="1" opacity="0.58" />
        {/* Packing tape over top & down front with glossy sheen */}
        <polygon points="444,29 462,28 476,34 458,36" fill="#f6e3b8" fillOpacity="0.68" />
        <polygon points="458,36 476,34 475,70 457,72" fill="url(#pgm-tape)" stroke="#b69357" strokeWidth="0.8" strokeOpacity="0.6" />
        <polygon points="460,37 466,36 464,71 459,71" fill="#ffffff" opacity="0.4" />
        <line x1="428" y1="38" x2="428" y2="132" stroke="#fff3db" strokeWidth="1.2" opacity="0.6" />
      </g>

      {/* U6. Shrink-wrapped tray of cans with glossy film highlights (520..644) */}
      <g>
        <ellipse cx="582" cy="133" rx="64" ry="4.5" fill="#141e2b" opacity="0.36" />
        {renderMiniShrinkTray(520, 132, 120, 34, 88)}
      </g>

      {/* U7. Far-right #10 tin bleeding past right edge (658..748) */}
      <g>
        <ellipse cx="696" cy="133" rx="38" ry="4.5" fill="#141e2b" opacity="0.36" />
        {renderTin(658, 48, 78, 82, "url(#pgm-tin-gold)", { showLid: true })}
      </g>

      {/* ================================================================
          LOWER SHELF (y = 152 .. 326) — WIDE EMPTY GAP CENTERED AT x = 370
         ================================================================ */}
      <rect x="0" y="152" width="740" height="140" fill="url(#pgm-wall)" />
      <rect x="0" y="158" width="740" height="132" fill="url(#pgm-peg)" />

      {/* Overhang shadow + bay light strip */}
      <rect x="0" y="152" width="740" height="16" fill="#141e2b" opacity="0.16" />
      <rect x="0" y="152" width="740" height="5" fill="#141e2b" opacity="0.18" />
      <rect x="260" y="152" width="220" height="3" rx="1.5" fill="#fffdf2" opacity={active ? 0.96 : 0.6} />

      <rect x="228" y="152" width="9" height="140" fill="#c3bdb0" opacity="0.58" />
      <rect x="503" y="152" width="9" height="140" fill="#c3bdb0" opacity="0.58" />

      {/* Overhead shop light pooling onto center gap */}
      <rect
        className="pg-gap-glow"
        x="230"
        y="152"
        width="280"
        height="144"
        fill="url(#pgm-gap-light)"
        opacity={active ? 1 : 0.64}
      />

      {/* Lower steel shelf deck */}
      <polygon points="0,290 740,290 740,326 0,326" fill="url(#pgm-deck)" />
      <line x1="0" y1="290" x2="740" y2="290" stroke="#b0a999" strokeWidth="1.5" />
      <line x1="0" y1="324" x2="740" y2="324" stroke="#ffffff" strokeWidth="2" />

      {/* Recessed back stock peeking behind lower shelf edges */}
      <g opacity="0.46">
        <rect x="148" y="196" width="60" height="96" rx="3" fill="#6b7582" />
        <rect x="518" y="194" width="62" height="98" rx="3" fill="#7c5f3a" />
      </g>

      {/* LEFT OF GAP on lower shelf (x = 24 .. 244) */}
      <g>
        {/* Rightward cast shadow spilling into the empty gap */}
        <polygon points="236,306 286,304 264,290 232,290" fill="url(#pgm-cast)" />

        {/* Shrink-wrapped tray of cans bleeding past left edge */}
        <ellipse cx="96" cy="308" rx="64" ry="4.5" fill="#141e2b" opacity="0.38" />
        {renderMiniShrinkTray(34, 306, 114, 34, 92)}

        {/* Stacked #10 foodservice tins framing left edge of gap (160..240) */}
        <ellipse cx="200" cy="308" rx="41" ry="4.8" fill="#141e2b" opacity="0.42" />
        {renderTin(162, 238, 76, 66, "url(#pgm-tin-body)", { paperBand: true })}
        <ellipse cx="200" cy="238" rx="37" ry="4" fill="#141e2b" opacity="0.26" />
        {renderTin(164, 178, 72, 58, "url(#pgm-tin-gold)", { showLid: true, tiltDeg: -1.8 })}
      </g>

      {/* CENTER EMPTY GAP (x = 250 .. 490) + PLAIN QUESTION CARTON FOR UNLISTED ITEMS */}
      <g>
        <ellipse cx="312" cy="304" rx="26" ry="4.2" fill="#cbc4b4" opacity="0.72" />
        <ellipse cx="428" cy="304" rx="26" ry="4.2" fill="#cbc4b4" opacity="0.7" />
        <ellipse cx="370" cy="305" rx="30" ry="4.5" fill="#c6bfb0" opacity={active ? 0.88 : 0.56} />

        <g className={`pg-qcarton${showQuestionCarton ? " pg-qcarton-visible" : ""}`} aria-hidden={!showQuestionCarton}>
          <polygon points="444,306 476,306 466,290 440,290" fill="url(#pgm-cast)" opacity="0.82" />
          <ellipse cx="370" cy="307" rx="76" ry="4.8" fill="#141e2b" opacity="0.28" />
          <polygon points="444,178 455,186 455,302 444,306" fill="#bea67c" fillOpacity="0.92" />
          <rect x="296" y="178" width="148" height="128" rx="2" fill="url(#pgm-qbox-front)" fillOpacity="0.94" />
          <polygon points="296,178 306,166 368,166 368,178" fill="#f0e2c6" stroke="#b69d73" strokeWidth="1" />
          <polygon points="372,178 372,166 434,166 444,178" fill="#e1cfa9" stroke="#a68d64" strokeWidth="1" />
          <line x1="444" y1="178" x2="444" y2="306" stroke="#997f56" strokeWidth="1" opacity="0.65" />
          <path
            d="M 296 178 L 296 306 L 444 306 L 455 302 L 455 186 L 444 178 Z"
            fill="none"
            stroke="#0a3e87"
            strokeWidth="1.8"
            strokeDasharray="6 4.5"
          />

          <text x="370" y="232" textAnchor="middle" className="pg-qcarton-mark-mobile">
            ?
          </text>
          {cartonLines.map((line, i) => (
            <text
              key={`${line}-${i}`}
              x="370"
              y={cartonLines.length === 1 ? 274 : 264 + i * 21}
              textAnchor="middle"
              className="pg-qcarton-word-mobile"
            >
              {line.toUpperCase()}
            </text>
          ))}
        </g>
      </g>

      {/* RIGHT OF GAP on lower shelf (x = 496 .. 710) */}
      <g>
        {/* Frosted ribbed 5-gallon HDPE jug right beside the gap (498..582) */}
        <polygon points="576,306 604,306 594,290 572,290" fill="url(#pgm-cast)" />
        <ellipse cx="540" cy="308" rx="42" ry="4.8" fill="#141e2b" opacity="0.38" />
        <path
          d="M498 206 Q498 190 516 186 H564 Q582 188 582 206 V298 Q582 306 572 306 H508 Q498 306 498 298 Z"
          fill="url(#pgm-hdpe-5gal)"
        />
        <path d="M548 193 H566 Q572 193 572 201 V216 Q572 222 565 222 H548 Q543 222 543 216 V201 Q543 193 548 193 Z" fill="#e2dcd0" stroke="#7c8ea2" strokeWidth="1.1" />
        <rect x="514" y="179" width="22" height="8" rx="1.5" fill="#dce5ef" />
        <rect x="511" y="170" width="28" height="10" rx="2" fill="#0a3e87" />
        <rect x="515" y="171.5" width="5.5" height="7" rx="1" fill="#4b92e6" opacity="0.65" />
        {[228, 254, 280].map((ry) => (
          <g key={ry}>
            <rect x="502" y={ry} width="76" height="6.5" rx="3" fill="#77889c" opacity="0.2" />
            <line x1="504" y1={ry + 6.5} x2="576" y2={ry + 6.5} stroke="#ffffff" strokeWidth="1.2" opacity="0.7" />
          </g>
        ))}
        <rect x="504" y="196" width="7" height="100" rx="3.5" fill="#ffffff" opacity="0.76" />

        {/* Taped kraft case continuing past right edge (594..702) */}
        <polygon points="594,190 610,196 610,306 594,300" fill="url(#pgm-kraft-lit)" />
        <path d="M610 196 L690 190 L700 200 L700 302 L610 306 Z" fill="url(#pgm-kraft-box)" />
        <polygon points="642,193 662,191 661,234 641,236" fill="url(#pgm-tape)" stroke="#b69357" strokeWidth="0.8" strokeOpacity="0.6" />
      </g>
    </svg>
  );
}
