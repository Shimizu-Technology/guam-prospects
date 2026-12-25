import { formatCartonLines } from "./shelfText";

/**
 * Desktop wholesale shelf illustration (viewBox 0 0 2000 440, 4.55:1 aspect).
 * Framed so container aspect ratios from 640px to 1536px always stay narrower than
 * the viewBox, guaranteeing 100% vertical height visibility (zero cut-off caps or
 * stretched bottles) while stocked wholesale packs continue past both edges.
 *
 * Objects drawn as real wholesale foodservice goods lit from upper left with contact
 * shadows, rightward cast shadows, and subtle irregularities — no brand names or fake labels:
 * - Ribbed 5-gallon oil jug & frosted 5-gallon carboy
 * - Shrink-wrapped trays of cans with glossy film highlights
 * - Stitched bulk rice sacks with gravity slump & dangling thread
 * - Heavy-gauge #10 foodservice tins with rolled double-seamed rims and beading ribs
 * - Corrugated kraft master case with packing tape and a crushed corner
 * - Clear glass/PET bottles showing the pegboard & back row right through them
 */
export function ShelfDesktop({
  active,
  typedItem,
  showQuestionCarton,
}: {
  active: boolean;
  typedItem: string;
  showQuestionCarton: boolean;
}) {
  const trimmed = typedItem.trim();
  const cartonLines = formatCartonLines(trimmed, 14);

  /** Helper for a single #10 foodservice tin with rolled rims, metallic beading ribs, and upper-left specular glare */
  const renderNo10Tin = (
    x: number,
    topY: number,
    w: number,
    h: number,
    bodyFill: string,
    opts?: { showLid?: boolean; paperBand?: boolean; tiltDeg?: number },
  ) => {
    const cx = x + w / 2;
    const rx = w / 2;
    const botY = topY + h;
    const curve = Math.round(w * 0.11);
    const ribYs = [0.22, 0.34, 0.66, 0.78].map((t) => topY + h * t);
    const transform = opts?.tiltDeg ? `rotate(${opts.tiltDeg} ${cx} ${botY})` : undefined;

    return (
      <g transform={transform}>
        {/* Main cylindrical steel body */}
        <path
          d={`M ${x} ${topY} V ${botY} Q ${cx} ${botY + curve} ${x + w} ${botY} V ${topY} Z`}
          fill={bodyFill}
        />

        {/* Optional plain unprinted matte kraft band (zero brand text) */}
        {opts?.paperBand && (
          <path
            d={`M ${x + 0.5} ${topY + h * 0.24} Q ${cx} ${topY + h * 0.24 + curve * 0.85} ${x + w - 0.5} ${topY + h * 0.24} V ${topY + h * 0.78} Q ${cx} ${topY + h * 0.78 + curve * 0.85} ${x + 0.5} ${topY + h * 0.78} Z`}
            fill="url(#pgd-paper-plain)"
          />
        )}

        {/* Horizontal #10 tin strengthening ribs (deeper shadow groove + crisp light catch underneath) */}
        {ribYs.map((ry) => (
          <g key={ry}>
            <path
              d={`M ${x + 1} ${ry} Q ${cx} ${ry + curve * 0.72} ${x + w - 1} ${ry}`}
              fill="none"
              stroke="#1f2731"
              strokeWidth="2.1"
              opacity={opts?.paperBand ? 0.24 : 0.48}
            />
            <path
              d={`M ${x + 1} ${ry + 2.1} Q ${cx} ${ry + 2.1 + curve * 0.72} ${x + w - 1} ${ry + 2.1}`}
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.5"
              opacity={opts?.paperBand ? 0.36 : 0.68}
            />
          </g>
        ))}

        {/* Stamped recessed concentric tin lid */}
        {opts?.showLid && (
          <g>
            <ellipse cx={cx} cy={topY} rx={rx} ry={curve * 0.78} fill="url(#pgd-lid)" stroke="#7c8795" strokeWidth="1.4" />
            <ellipse cx={cx} cy={topY} rx={rx * 0.76} ry={curve * 0.54} fill="none" stroke="#8f9aa8" strokeWidth="1.2" />
            <ellipse cx={cx} cy={topY} rx={rx * 0.52} ry={curve * 0.34} fill="none" stroke="#a6b0bc" strokeWidth="1" />
            <ellipse cx={cx - rx * 0.18} cy={topY - curve * 0.14} rx={rx * 0.24} ry={curve * 0.15} fill="#ffffff" opacity="0.4" />
          </g>
        )}

        {/* Shadow under top double-seamed rolled rim */}
        <path
          d={`M ${x} ${topY + 5.5} Q ${cx} ${topY + 5.5 + curve} ${x + w} ${topY + 5.5}`}
          fill="none"
          stroke="#182230"
          strokeWidth="2.4"
          opacity="0.34"
        />
        {/* Thick double-seamed rolled top & bottom rims */}
        <path
          d={`M ${x - 1.5} ${topY + 1} Q ${cx} ${topY + 1 + curve} ${x + w + 1.5} ${topY + 1}`}
          fill="none"
          stroke="url(#pgd-metal)"
          strokeWidth="5.8"
          strokeLinecap="round"
        />
        <path
          d={`M ${x - 1.5} ${botY} Q ${cx} ${botY + curve} ${x + w + 1.5} ${botY}`}
          fill="none"
          stroke="url(#pgd-metal)"
          strokeWidth="5.6"
          strokeLinecap="round"
        />
        {/* Vertical left specular shine */}
        <rect x={x + w * 0.14} y={topY + 10} width={w * 0.08} height={h - 18} rx="3" fill="#ffffff" opacity={opts?.paperBand ? 0.22 : 0.45} />
      </g>
    );
  };

  /** Helper for a shrink-wrapped wholesale tray of 4 metal cans with glossy polyethylene film */
  const renderShrinkTray = (x: number, baseY: number, w: number, trayH: number, canH: number, offsetX = 0) => {
    const gx = x + offsetX;
    const canW = (w - 18) / 4;
    const canTop = baseY - canH;
    const trayTop = baseY - trayH;

    return (
      <g>
        {/* Subtle back row of cans inside the 2x4 shrink pack */}
        {[0, 1, 2, 3].map((i) => {
          const bx = gx + 12 + i * canW;
          return (
            <g key={`b-${i}`} opacity="0.62">
              <rect x={bx} y={canTop - 9} width={canW - 2} height={canH - trayH + 14} rx="2" fill="#7c8794" />
              <ellipse cx={bx + (canW - 2) / 2} cy={canTop - 9} rx={(canW - 2) / 2} ry="3.2" fill="#b4bec9" />
            </g>
          );
        })}

        {/* Front 4 cans inside the corrugated tray — deeper metallic steel contrast & inter-can shadow */}
        {[0, 1, 2, 3].map((i) => {
          const cx0 = gx + 9 + i * canW;
          const cw = canW - 2;
          return (
            <g key={`f-${i}`}>
              <rect x={cx0} y={canTop} width={cw} height={canH - 6} fill="url(#pgd-tin-body)" />
              {/* Dark crevice shadow along right side of each can separating cylinders */}
              <rect x={cx0 + cw - 3.5} y={canTop + 2} width="3.5" height={canH - 10} fill="#25303d" opacity="0.28" />
              <ellipse cx={cx0 + cw / 2} cy={canTop} rx={cw / 2} ry="3.8" fill="url(#pgd-lid)" stroke="#687382" strokeWidth="1.1" />
              <ellipse cx={cx0 + cw / 2} cy={canTop} rx={cw * 0.34} ry="2" fill="none" stroke="#85909e" strokeWidth="0.9" />
              {/* Subtle horizontal can beading ribs */}
              <line x1={cx0 + 1} y1={canTop + canH * 0.26} x2={cx0 + cw - 1} y2={canTop + canH * 0.26} stroke="#36414f" strokeWidth="1.2" opacity="0.42" />
              <line x1={cx0 + 1} y1={canTop + canH * 0.42} x2={cx0 + cw - 1} y2={canTop + canH * 0.42} stroke="#36414f" strokeWidth="1.2" opacity="0.42" />
              {/* Unprinted muted sage/slate matte band (zero brand text) */}
              <rect x={cx0} y={canTop + canH * 0.3} width={cw} height={canH * 0.32} fill="url(#pgd-can-matte)" opacity="0.95" />
              {/* Rolled top rim */}
              <path d={`M ${cx0 - 0.5} ${canTop + 1} Q ${cx0 + cw / 2} ${canTop + 4.5} ${cx0 + cw + 0.5} ${canTop + 1}`} fill="none" stroke="url(#pgd-metal)" strokeWidth="3.4" />
              <rect x={cx0 + 3.5} y={canTop + 6} width="4" height={canH - trayH - 4} rx="1.8" fill="#ffffff" opacity="0.44" />
            </g>
          );
        })}

        {/* Inner dark tray pocket shadow behind front cardboard lip */}
        <rect x={gx + 8} y={trayTop - 3} width={w - 16} height="12" fill="#2c1e0f" opacity="0.24" />

        {/* Shallow corrugated cardboard shipping tray */}
        <path
          d={`M ${gx} ${trayTop} L ${gx + 16} ${trayTop} L ${gx + 24} ${trayTop + 10} H ${gx + w - 24} L ${gx + w - 16} ${trayTop} L ${gx + w} ${trayTop} V ${baseY} H ${gx} Z`}
          fill="url(#pgd-kraft-box)"
        />
        {/* 3/4 shaded right tray edge */}
        <polygon points={`${gx + w},${trayTop} ${gx + w + 10},${trayTop - 6} ${gx + w + 10},${baseY - 5} ${gx + w},${baseY}`} fill="#8f6b41" />
        {/* Visible corrugated cardboard cut-flute top edge */}
        <path
          d={`M ${gx} ${trayTop} L ${gx + 16} ${trayTop} L ${gx + 24} ${trayTop + 10} H ${gx + w - 24} L ${gx + w - 16} ${trayTop} L ${gx + w} ${trayTop}`}
          fill="none"
          stroke="#e8d2ad"
          strokeWidth="2.2"
        />
        {/* Corner folded flap seams on front of tray */}
        <line x1={gx + 16} y1={trayTop} x2={gx + 16} y2={baseY} stroke="#7f5c35" strokeWidth="1.2" opacity="0.55" />
        <line x1={gx + w - 16} y1={trayTop} x2={gx + w - 16} y2={baseY} stroke="#7f5c35" strokeWidth="1.2" opacity="0.55" />
        <line x1={gx} y1={baseY - 1} x2={gx + w} y2={baseY - 1} stroke="#634522" strokeWidth="1.5" opacity="0.5" />

        {/* Clear polyethylene shrink-wrap film enclosing tray & cans */}
        <path
          d={`M ${gx - 1} ${canTop - 6} Q ${gx + w / 2} ${canTop - 11} ${gx + w + 1} ${canTop - 6} L ${gx + w + 10} ${canTop - 10} V ${baseY - 5} L ${gx + w} ${baseY} H ${gx - 1} Z`}
          fill="url(#pgd-shrink-film)"
        />
        {/* Glossy diagonal light reflections across stretched shrink film */}
        <polygon
          points={`${gx + 8},${canTop - 5} ${gx + 36},${canTop - 6} ${gx + 16},${baseY - 2} ${gx + 1},${baseY - 2}`}
          fill="#ffffff"
          opacity="0.44"
        />
        <polygon
          points={`${gx + 44},${canTop - 6} ${gx + 56},${canTop - 6} ${gx + 36},${baseY - 2} ${gx + 27},${baseY - 2}`}
          fill="#ffffff"
          opacity="0.28"
        />
        <polygon
          points={`${gx + w * 0.6},${canTop - 6} ${gx + w * 0.72},${canTop - 6} ${gx + w * 0.54},${baseY - 6} ${gx + w * 0.46},${baseY - 6}`}
          fill="#ffffff"
          opacity="0.24"
        />
        {/* Sharp taut-film shoulder glints over individual rounded can rims */}
        {[0, 1, 2, 3].map((i) => (
          <path
            key={`glint-${i}`}
            d={`M ${gx + 12 + i * canW} ${canTop - 2} Q ${gx + 20 + i * canW} ${canTop - 5} ${gx + 28 + i * canW} ${canTop - 2}`}
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.72"
          />
        ))}
        {/* Heat-sealed crinkled tension lines at film corners */}
        <path d={`M ${gx + 1} ${canTop - 3} L ${gx + 18} ${canTop + 14} M ${gx + 2} ${canTop + 8} L ${gx + 14} ${canTop + 20}`} stroke="#ffffff" strokeWidth="1.2" opacity="0.55" />
        <path d={`M ${gx + w - 1} ${canTop - 3} L ${gx + w - 18} ${canTop + 13} M ${gx + w} ${canTop + 6} L ${gx + w - 14} ${canTop + 19}`} stroke="#ffffff" strokeWidth="1.2" opacity="0.45" />
        {/* Side shrink-tunnel bullseye vent ring on the right side panel */}
        <ellipse cx={gx + w + 5} cy={canTop + canH * 0.42} rx="3.4" ry="12" fill="none" stroke="#ffffff" strokeWidth="1.1" opacity="0.45" />
        {/* Crisp top taut-film edge highlight */}
        <path d={`M ${gx} ${canTop - 6} Q ${gx + w / 2} ${canTop - 10.5} ${gx + w} ${canTop - 6}`} fill="none" stroke="#ffffff" strokeWidth="1.5" opacity="0.72" />
      </g>
    );
  };

  /** Helper for a heavy stitched bulk rice sack with genuine gravity slump and dangling thread */
  const renderRiceSack = (x: number, baseY: number, w: number, h: number, opts?: { woven?: boolean; tiltDeg?: number }) => {
    const cx = x + w / 2;
    const topY = baseY - h;
    const fill = opts?.woven ? "url(#pgd-sack-woven)" : "url(#pgd-sack-kraft)";
    const transform = opts?.tiltDeg ? `rotate(${opts.tiltDeg} ${cx} ${baseY})` : undefined;

    return (
      <g transform={transform}>
        {/* Heavy pear-shaped slumped silhouette bulging wide onto the shelf deck */}
        <path
          d={`M ${x + w * 0.13} ${topY + 4}
              L ${x + w * 0.86} ${topY}
              L ${x + w * 0.82} ${topY + 26}
              C ${x + w * 0.96} ${topY + h * 0.34}, ${x + w * 1.05} ${topY + h * 0.68}, ${x + w * 0.98} ${baseY - 12}
              Q ${x + w * 0.96} ${baseY + 2} ${x + w * 0.78} ${baseY + 1}
              H ${x + w * 0.18}
              Q ${x - w * 0.01} ${baseY + 2} ${x + w * 0.01} ${baseY - 14}
              C ${x - w * 0.04} ${topY + h * 0.68}, ${x + w * 0.04} ${topY + h * 0.36}, ${x + w * 0.16} ${topY + 28}
              Z`}
          fill={fill}
        />
        {/* Subtle woven poly crosshatch grain if woven */}
        {opts?.woven && (
          <path
            d={`M ${x + w * 0.16} ${topY + 28}
                L ${x + w * 0.82} ${topY + 26}
                C ${x + w * 0.96} ${topY + h * 0.34}, ${x + w * 1.05} ${topY + h * 0.68}, ${x + w * 0.98} ${baseY - 12}
                Q ${x + w * 0.96} ${baseY + 2} ${x + w * 0.78} ${baseY + 1}
                H ${x + w * 0.18}
                Q ${x - w * 0.01} ${baseY + 2} ${x + w * 0.01} ${baseY - 14}
                Z`}
            fill="url(#pgd-weave)"
            opacity="0.38"
          />
        )}

        {/* Folded crepe-paper top closure tape & thick stitched cotton lock-stitch seam */}
        <path
          d={`M ${x + w * 0.12} ${topY + 4} L ${x + w * 0.87} ${topY} L ${x + w * 0.85} ${topY + 23} L ${x + w * 0.14} ${topY + 26} Z`}
          fill={opts?.woven ? "#cfc8b6" : "#a87b46"}
        />
        <line
          x1={x + w * 0.14}
          y1={topY + 14.5}
          x2={x + w * 0.85}
          y2={topY + 11.5}
          stroke="#432d14"
          strokeWidth="2.6"
          strokeDasharray="6 4"
        />
        <line
          x1={x + w * 0.14}
          y1={topY + 13}
          x2={x + w * 0.85}
          y2={topY + 10}
          stroke="#f5e6cc"
          strokeWidth="1.1"
          strokeDasharray="6 4"
          opacity="0.7"
        />
        {/* Dangling stitched cotton thread tail at right ear */}
        <path
          d={`M ${x + w * 0.86} ${topY + 12} Q ${x + w * 0.96} ${topY + 19} ${x + w * 0.91} ${topY + 37}`}
          fill="none"
          stroke="#573d1d"
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {/* Slump weight folds radiating from pinched top ears and sagging belly */}
        <path
          d={`M ${x + w * 0.18} ${topY + 32} Q ${x + w * 0.34} ${topY + h * 0.3} ${x + w * 0.28} ${topY + h * 0.44}`}
          fill="none"
          stroke="#7b582d"
          strokeWidth="2"
          opacity="0.34"
        />
        <path
          d={`M ${x + w * 0.8} ${topY + 30} Q ${x + w * 0.64} ${topY + h * 0.28} ${x + w * 0.72} ${topY + h * 0.45}`}
          fill="none"
          stroke="#6b4a23"
          strokeWidth="2.2"
          opacity="0.36"
        />
        <path
          d={`M ${x + w * 0.08} ${topY + h * 0.66} Q ${cx} ${topY + h * 0.76} ${x + w * 0.92} ${topY + h * 0.62}`}
          fill="none"
          stroke="#6e4d26"
          strokeWidth="2.4"
          opacity="0.32"
        />
        <path
          d={`M ${x + w * 0.06} ${baseY - 26} Q ${cx} ${baseY - 12} ${x + w * 0.94} ${baseY - 28}`}
          fill="none"
          stroke="#5c3e1d"
          strokeWidth="2.2"
          opacity="0.28"
        />
        {/* Sunlit upper-left bulge highlight */}
        <path
          d={`M ${x + w * 0.22} ${topY + 36} Q ${x + w * 0.08} ${topY + h * 0.62} ${x + w * 0.16} ${baseY - 16}`}
          fill="none"
          stroke="#fffbf0"
          strokeWidth="9"
          strokeLinecap="round"
          opacity="0.32"
        />
        {/* Subtle dark under-belly gravity shadow where weight meets steel deck */}
        <path
          d={`M ${x + w * 0.06} ${baseY - 6} Q ${cx} ${baseY + 4} ${x + w * 0.94} ${baseY - 6}`}
          fill="none"
          stroke="#2f2111"
          strokeWidth="3.5"
          opacity="0.3"
        />
      </g>
    );
  };

  /** Helper for a pair of clear PET/glass bottles where the pegboard & back row visibly show right through */
  const renderClearBottlePair = (x: number, baseY: number) => (
    <g>
      {/* Back-right tall pale-amber clear bottle (slightly tucked back) */}
      <ellipse cx={x + 68} cy={baseY - 6} rx="22" ry="4" fill="#141e2b" opacity="0.26" />
      <g>
        {/* Translucent amber liquid inside (shows pegboard behind!) */}
        <path
          d={`M ${x + 48} ${baseY - 224} Q ${x + 68} ${baseY - 219} ${x + 88} ${baseY - 224} V ${baseY - 16} Q ${x + 88} ${baseY - 8} ${x + 78} ${baseY - 8} H ${x + 58} Q ${x + 48} ${baseY - 8} ${x + 48} ${baseY - 16} Z`}
          fill="#d9942a"
          fillOpacity="0.32"
        />
        {/* Clear bottle outer silhouette */}
        <path
          d={`M ${x + 47} ${baseY - 238} Q ${x + 47} ${baseY - 266} ${x + 58} ${baseY - 288} V ${baseY - 314} H ${x + 78} V ${baseY - 288} Q ${x + 89} ${baseY - 266} ${x + 89} ${baseY - 238} V ${baseY - 16} Q ${x + 89} ${baseY - 7} ${x + 78} ${baseY - 7} H ${x + 58} Q ${x + 47} ${baseY - 7} ${x + 47} ${baseY - 16} Z`}
          fill="url(#pgd-clear-glass)"
          stroke="#485c6b"
          strokeOpacity="0.46"
          strokeWidth="1.4"
        />
        {/* Meniscus ellipse */}
        <ellipse cx={x + 68} cy={baseY - 224} rx="20" ry="3.2" fill="#f7cf74" fillOpacity="0.45" stroke="#a66914" strokeOpacity="0.5" strokeWidth="1" />
        {/* Thick glass bottom refraction */}
        <path d={`M ${x + 49} ${baseY - 20} Q ${x + 68} ${baseY - 13} ${x + 87} ${baseY - 20} V ${baseY - 12} Q ${x + 68} ${baseY - 5} ${x + 49} ${baseY - 12} Z`} fill="#8b5d1a" fillOpacity="0.32" />
        {/* Molded neck collar + ribbed screw cap */}
        <rect x={x + 55} y={baseY - 316} width="26" height="4" rx="1.5" fill="#d4dde5" stroke="#7d8a96" strokeWidth="0.8" />
        <rect x={x + 56} y={baseY - 329} width="24" height="14" rx="2.5" fill="url(#pgd-metal)" />
        {/* Bright specular left glass reflection & right rim refraction */}
        <path d={`M ${x + 53} ${baseY - 240} Q ${x + 54} ${baseY - 264} ${x + 61} ${baseY - 288}`} fill="none" stroke="#ffffff" strokeWidth="3.6" strokeLinecap="round" opacity="0.82" />
        <rect x={x + 52} y={baseY - 232} width="5" height="206" rx="2.5" fill="#ffffff" opacity="0.72" />
        <line x1={x + 85} y1={baseY - 234} x2={x + 85} y2={baseY - 22} stroke="#1d2f3f" strokeWidth="1.8" opacity="0.34" />
      </g>

      {/* Front-left crystal clear PET/glass bottle (pegboard & upright clearly visible right through!) */}
      <ellipse cx={x + 26} cy={baseY + 1} rx="25" ry="4.5" fill="#141e2b" opacity="0.32" />
      <g>
        {/* Clear water/vinegar liquid subtle tint */}
        <path
          d={`M ${x + 4} ${baseY - 232} Q ${x + 26} ${baseY - 226} ${x + 48} ${baseY - 232} V ${baseY - 10} Q ${x + 48} ${baseY} ${x + 36} ${baseY} H ${x + 16} Q ${x + 4} ${baseY} ${x + 4} ${baseY - 10} Z`}
          fill="#c4dfec"
          fillOpacity="0.22"
        />
        {/* Clear outer glass/PET shell */}
        <path
          d={`M ${x + 3} ${baseY - 252} Q ${x + 3} ${baseY - 284} ${x + 15} ${baseY - 310} V ${baseY - 338} H ${x + 37} V ${baseY - 310} Q ${x + 49} ${baseY - 284} ${x + 49} ${baseY - 252} V ${baseY - 10} Q ${x + 49} ${baseY} ${x + 37} ${baseY} H ${x + 15} Q ${x + 3} ${baseY} ${x + 3} ${baseY - 10} Z`}
          fill="url(#pgd-clear-glass)"
          stroke="#3e5568"
          strokeOpacity="0.52"
          strokeWidth="1.5"
        />
        {/* Subtle horizontal PET structural bottle waist ribs */}
        <path d={`M ${x + 4} ${baseY - 148} Q ${x + 26} ${baseY - 142} ${x + 48} ${baseY - 148}`} fill="none" stroke="#ffffff" strokeWidth="1.4" opacity="0.6" />
        <path d={`M ${x + 4} ${baseY - 145} Q ${x + 26} ${baseY - 139} ${x + 48} ${baseY - 145}`} fill="none" stroke="#3f5568" strokeWidth="1" opacity="0.26" />
        <path d={`M ${x + 4} ${baseY - 62} Q ${x + 26} ${baseY - 56} ${x + 48} ${baseY - 62}`} fill="none" stroke="#ffffff" strokeWidth="1.4" opacity="0.55" />
        {/* Crisp liquid meniscus catching overhead shop light */}
        <ellipse cx={x + 26} cy={baseY - 232} rx="22" ry="3.6" fill="#ffffff" fillOpacity="0.55" stroke="#537288" strokeOpacity="0.46" strokeWidth="1.1" />
        {/* Thick glass heel at bottom */}
        <path d={`M ${x + 5} ${baseY - 16} Q ${x + 26} ${baseY - 8} ${x + 47} ${baseY - 16} V ${baseY - 6} Q ${x + 26} ${baseY + 2} ${x + 5} ${baseY - 6} Z`} fill="#4d687d" fillOpacity="0.28" />
        {/* Neck collar + white/navy tamper cap */}
        <rect x={x + 12} y={baseY - 340} width="28" height="4.5" rx="1.5" fill="#e5edf4" stroke="#6d7e8d" strokeWidth="0.9" />
        <rect x={x + 13} y={baseY - 355} width="26" height="16" rx="2.5" fill="#0a3e87" />
        <rect x={x + 16} y={baseY - 353} width="6" height="12" rx="1" fill="#4f94e2" opacity="0.65" />
        {/* Bright white left specular highlight + sharp right refractive edge */}
        <path d={`M ${x + 9} ${baseY - 254} Q ${x + 10} ${baseY - 282} ${x + 18} ${baseY - 310}`} fill="none" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" opacity="0.88" />
        <rect x={x + 9} y={baseY - 244} width="6" height="224" rx="3" fill="#ffffff" opacity="0.78" />
        <rect x={x + 18} y={baseY - 220} width="2" height="186" rx="1" fill="#ffffff" opacity="0.4" />
        <line x1={x + 44.5} y1={baseY - 248} x2={x + 44.5} y2={baseY - 16} stroke="#1d3042" strokeWidth="2" opacity="0.34" />
      </g>
    </g>
  );

  /** Helper for a ribbed commercial 5-gallon oil jug or frosted cleaner carboy */
  const renderFiveGallonJug = (x: number, baseY: number, kind: "oil" | "hdpe") => {
    const isOil = kind === "oil";
    const fill = isOil ? "url(#pgd-oil-5gal)" : "url(#pgd-hdpe-5gal)";
    const ribDark = isOil ? "#7a3f04" : "#77889c";
    const ribLight = isOil ? "#ffefb0" : "#ffffff";
    const capFill = isOil ? "#b83622" : "#0a3e87";
    const capHi = isOil ? "#f28e7b" : "#4b92e6";

    return (
      <g>
        {/* Heavy cast shadow rightward + subtle warm caustic oil refraction on white steel deck */}
        <polygon points={`${x + 118},${baseY + 2} ${x + 178},${baseY + 2} ${x + 158},${baseY - 24} ${x + 112},${baseY - 24}`} fill="url(#pgd-cast)" />
        {isOil && <ellipse cx={x + 76} cy={baseY + 5} rx="68" ry="8" fill="#f3b228" opacity="0.24" />}
        <ellipse cx={x + 64} cy={baseY + 3} rx="64" ry="7" fill="#141e2b" opacity="0.4" />

        {/* Main 5-gallon commercial rectangular-rounded carboy silhouette */}
        <path
          d={`M ${x + 4} ${baseY - 238}
              Q ${x + 4} ${baseY - 270} ${x + 28} ${baseY - 282}
              L ${x + 36} ${baseY - 288}
              H ${x + 98}
              Q ${x + 124} ${baseY - 284} ${x + 124} ${baseY - 252}
              V ${baseY - 16}
              Q ${x + 124} ${baseY} ${x + 108} ${baseY}
              H ${x + 20}
              Q ${x + 4} ${baseY} ${x + 4} ${baseY - 16}
              Z`}
          fill={fill}
        />

        {/* Molded top carrying handle arch cutout (right half of shoulder) */}
        <path
          d={`M ${x + 76} ${baseY - 278} H ${x + 104} Q ${x + 112} ${baseY - 278} ${x + 112} ${baseY - 266} V ${baseY - 242} Q ${x + 112} ${baseY - 232} ${x + 102} ${baseY - 232} H ${x + 78} Q ${x + 70} ${baseY - 232} ${x + 70} ${baseY - 242} V ${baseY - 266} Q ${x + 70} ${baseY - 278} ${x + 76} ${baseY - 278} Z`}
          fill="#e2dcd0"
          stroke={ribDark}
          strokeWidth="1.8"
          strokeOpacity="0.6"
        />
        <path
          d={`M ${x + 74} ${baseY - 275} H ${x + 103} Q ${x + 109} ${baseY - 275} ${x + 109} ${baseY - 264} V ${baseY - 244}`}
          fill="none"
          stroke="#1b2633"
          strokeWidth="3"
          opacity="0.22"
        />
        <path
          d={`M ${x + 76} ${baseY - 233} H ${x + 103} Q ${x + 111} ${baseY - 233} ${x + 111} ${baseY - 242}`}
          fill="none"
          stroke={ribLight}
          strokeWidth="2"
          opacity="0.72"
        />

        {/* Off-center threaded pour neck + tamper-evident ribbed cap */}
        <rect x={x + 28} y={baseY - 304} width="32" height="18" rx="2" fill={isOil ? "#f2cc6c" : "#dce5ef"} stroke={ribDark} strokeWidth="1" strokeOpacity="0.4" />
        <rect x={x + 24} y={baseY - 322} width="40" height="20" rx="3" fill={capFill} />
        <rect x={x + 29} y={baseY - 320} width="8" height="16" rx="1.5" fill={capHi} opacity="0.65" />
        {[0, 6, 12, 18, 24, 30].map((dx) => (
          <line key={dx} x1={x + 28 + dx} y1={baseY - 320} x2={x + 28 + dx} y2={baseY - 304} stroke="#000000" strokeWidth="1" opacity="0.16" />
        ))}

        {/* Liquid air-gap meniscus near top shoulder (gives unmistakable translucent oil / liquid volume) */}
        {isOil && (
          <g>
            <path d={`M ${x + 10} ${baseY - 252} Q ${x + 42} ${baseY - 272} ${x + 68} ${baseY - 266} V ${baseY - 236} H ${x + 8} Z`} fill="#fff4c4" opacity="0.54" />
            <path d={`M ${x + 6} ${baseY - 234} Q ${x + 64} ${baseY - 228} ${x + 122} ${baseY - 234}`} fill="none" stroke="#995005" strokeWidth="1.8" opacity="0.55" />
          </g>
        )}

        {/* Deep horizontal structural 5-gallon jug mold ribs (3 recessed horizontal channels) */}
        {[baseY - 196, baseY - 134, baseY - 72].map((ry) => (
          <g key={ry}>
            <rect x={x + 8} y={ry} width="112" height="12" rx="6" fill={ribDark} opacity="0.22" />
            <path d={`M ${x + 12} ${ry + 1.5} Q ${x + 64} ${ry + 4} ${x + 116} ${ry + 1.5}`} fill="none" stroke={ribDark} strokeWidth="1.6" opacity="0.44" />
            <path d={`M ${x + 12} ${ry + 11.5} Q ${x + 64} ${ry + 14} ${x + 116} ${ry + 11.5}`} fill="none" stroke={ribLight} strokeWidth="1.8" opacity="0.68" />
          </g>
        ))}

        {/* Subtle molded volume graduation ticks & structural pinch rib (zero fake label box) */}
        <path d={`M ${x + 12} ${baseY - 165} Q ${x + 64} ${baseY - 162} ${x + 92} ${baseY - 165}`} fill="none" stroke={ribDark} strokeWidth="1.3" opacity="0.3" />
        <path d={`M ${x + 12} ${baseY - 163} Q ${x + 64} ${baseY - 160} ${x + 92} ${baseY - 163}`} fill="none" stroke={ribLight} strokeWidth="1.2" opacity="0.52" />
        {[0, 14, 28, 42, 56].map((dy) => (
          <line key={dy} x1={x + 100} y1={baseY - 180 + dy} x2={x + 114} y2={baseY - 180 + dy} stroke={ribDark} strokeWidth="1.6" opacity="0.4" />
        ))}
        {/* Warm golden bottom liquid glow on oil jug */}
        {isOil && (
          <path d={`M ${x + 14} ${baseY - 26} Q ${x + 64} ${baseY - 10} ${x + 110} ${baseY - 26} V ${baseY - 8} Q ${x + 64} ${baseY + 2} ${x + 14} ${baseY - 8} Z`} fill="#ffd666" opacity="0.24" />
        )}

        {/* Vertical sunlit upper-left bevel highlight & right core shade */}
        <rect x={x + 12} y={baseY - 246} width="10" height="230" rx="5" fill="#ffffff" opacity={isOil ? 0.44 : 0.72} />
        <rect x={x + 112} y={baseY - 244} width="10" height="230" rx="5" fill="#182230" opacity="0.16" />
      </g>
    );
  };

  /** Helper for corrugated kraft master case with glossy packing tape and a crushed upper-right corner */
  const renderKraftCase = (x: number, baseY: number) => (
    <g>
      {/* Cast shadow rightward */}
      <polygon points={`${x + 130},${baseY + 1} ${x + 188},${baseY + 1} ${x + 166},${baseY - 26} ${x + 124},${baseY - 26}`} fill="url(#pgd-cast)" />
      <polygon points={`${x},${baseY - 4} ${x + 28},${baseY + 5} ${x + 146},${baseY - 4} ${x + 122},${baseY - 14}`} fill="#141e2b" opacity="0.38" />

      {/* Sunlit left 3/4 side panel */}
      <polygon points={`${x},${baseY - 244} ${x + 28},${baseY - 234} ${x + 28},${baseY + 2} ${x},${baseY - 8}`} fill="url(#pgd-kraft-lit)" />
      {/* Die-cut oval hand-hold punch on left panel */}
      <path
        d={`M ${x + 7} ${baseY - 134} L ${x + 21} ${baseY - 129} Q ${x + 23} ${baseY - 128} ${x + 23} ${baseY - 121} Q ${x + 23} ${baseY - 115} ${x + 20} ${baseY - 116} L ${x + 7} ${baseY - 121} Q ${x + 5} ${baseY - 122} ${x + 5} ${baseY - 128} Q ${x + 5} ${baseY - 135} ${x + 7} ${baseY - 134} Z`}
        fill="#5c4223"
      />

      {/* Front corrugated panel with a REALISTIC CRUSHED / DENTED UPPER-RIGHT CORNER */}
      <path
        d={`M ${x + 28} ${baseY - 234}
            L ${x + 124} ${baseY - 244}
            L ${x + 139} ${baseY - 232}
            L ${x + 145} ${baseY - 210}
            L ${x + 146} ${baseY - 6}
            L ${x + 28} ${baseY + 2}
            Z`}
        fill="url(#pgd-kraft-box)"
      />

      {/* Top flaps in perspective (meeting down center seam) */}
      <polygon
        points={`${x},${baseY - 244} ${x + 114},${baseY - 254} ${x + 124},${baseY - 244} ${x + 28},${baseY - 234}`}
        fill="#e3cca2"
      />
      {/* Flap gap seam on top */}
      <line x1={x + 58} y1={baseY - 249} x2={x + 84} y2={baseY - 240} stroke="#74532b" strokeWidth="1.6" opacity="0.65" />

      {/* Crushed upper-right corner fold facets + crease shadows */}
      <polygon points={`${x + 124},${baseY - 244} ${x + 139},${baseY - 232} ${x + 118},${baseY - 216}`} fill="#9a7445" />
      <polygon points={`${x + 139},${baseY - 232} ${x + 145},${baseY - 210} ${x + 118},${baseY - 216}`} fill="#7c5b33" />
      <path d={`M ${x + 124} ${baseY - 244} L ${x + 118} ${baseY - 216} L ${x + 145} ${baseY - 210}`} fill="none" stroke="#573d1e" strokeWidth="1.3" opacity="0.65" />
      <path d={`M ${x + 118} ${baseY - 216} L ${x + 105} ${baseY - 202}`} fill="none" stroke="#6f4f28" strokeWidth="1.1" opacity="0.45" />
      <path d={`M ${x + 118} ${baseY - 216} L ${x + 128} ${baseY - 196}`} fill="none" stroke="#6f4f28" strokeWidth="1" opacity="0.4" />

      {/* Glossy slightly crooked acrylic packing tape sealing the top seam and folding down the front */}
      <polygon
        points={`${x + 48},${baseY - 250} ${x + 76},${baseY - 252} ${x + 98},${baseY - 241} ${x + 72},${baseY - 239}`}
        fill="#f6e3b8"
        fillOpacity="0.62"
        stroke="#c9ab72"
        strokeWidth="0.9"
      />
      <polygon
        points={`${x + 72},${baseY - 239} ${x + 98},${baseY - 241} ${x + 97},${baseY - 184} ${x + 70},${baseY - 181}`}
        fill="url(#pgd-tape)"
        stroke="#b69357"
        strokeWidth="0.9"
        strokeOpacity="0.65"
      />
      {/* Crisp tape sheen highlight */}
      <polygon points={`${x + 74},${baseY - 236} ${x + 82},${baseY - 237} ${x + 78},${baseY - 183} ${x + 72},${baseY - 182}`} fill="#ffffff" opacity="0.42" />

      {/* Horizontal corrugated flute shadow lines & lower scuff near base */}
      <line x1={x + 28} y1={baseY - 234} x2={x + 28} y2={baseY + 2} stroke="#fff3db" strokeWidth="1.6" opacity="0.65" />
      <line x1={x + 32} y1={baseY - 82} x2={x + 142} y2={baseY - 88} stroke="#8f6b40" strokeWidth="1.2" opacity="0.24" />
      {/* Tiny corner crease near bottom-left from pallet handling */}
      <path d={`M ${x + 28} ${baseY - 18} L ${x + 42} ${baseY + 1}`} fill="none" stroke="#6e4f2a" strokeWidth="1.4" opacity="0.34" />
    </g>
  );

  return (
    <svg
      className="pg-shelf-svg pg-shelf-svg-desktop"
      viewBox="0 0 2000 440"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label={
        showQuestionCarton
          ? `A sunlit wholesale shelf stocked with unbranded 5-gallon oil jugs, shrink-wrapped can trays, stitched rice sacks, number-10 tins, a taped kraft case, and clear bottles, with a plain question-marked carton asking about ${trimmed} in the center gap.`
          : "A sunlit wholesale shelf stocked with unbranded 5-gallon oil jugs, shrink-wrapped can trays, stitched rice sacks, number-10 tins, a taped kraft case, and clear bottles, with one empty gap in the center."
      }
    >
      <defs>
        {/* Perforated gondola pegboard */}
        <pattern id="pgd-peg" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="11" cy="11" r="1.45" fill="#8b8374" opacity="0.32" />
        </pattern>

        {/* Woven polypropylene rice-sack crosshatch */}
        <pattern id="pgd-weave" width="8" height="8" patternUnits="userSpaceOnUse">
          <path d="M0 4 H8 M4 0 V8" stroke="#968970" strokeWidth="0.7" opacity="0.45" />
        </pattern>

        {/* Left-lit gondola backwall */}
        <linearGradient id="pgd-wall" x1="0" y1="0" x2="1" y2="0.16">
          <stop offset="0%" stopColor="#f1ece1" />
          <stop offset="40%" stopColor="#ebe5d8" />
          <stop offset="76%" stopColor="#e0d9ca" />
          <stop offset="100%" stopColor="#d3cbb9" />
        </linearGradient>

        {/* Vertical recess shading on backwall */}
        <linearGradient id="pgd-wall-v" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#17202d" stopOpacity="0.22" />
          <stop offset="12%" stopColor="#17202d" stopOpacity="0.06" />
          <stop offset="52%" stopColor="#fffef8" stopOpacity="0.14" />
          <stop offset="88%" stopColor="#17202d" stopOpacity="0.07" />
          <stop offset="100%" stopColor="#17202d" stopOpacity="0.2" />
        </linearGradient>

        {/* Overhead shop bay light cone in the empty gap */}
        <radialGradient id="pgd-gap-light" cx="46%" cy="10%" r="60%">
          <stop offset="0%" stopColor="#fffef5" stopOpacity="0.96" />
          <stop offset="50%" stopColor="#fdf9e6" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#fdf9e6" stopOpacity="0" />
        </radialGradient>

        {/* Upper shelf overhang valance */}
        <linearGradient id="pgd-valance" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#faf8f2" />
          <stop offset="68%" stopColor="#e4dfd2" />
          <stop offset="100%" stopColor="#b2ab9b" />
        </linearGradient>

        {/* Enameled steel shelf deck */}
        <linearGradient id="pgd-deck" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#bdb6a6" />
          <stop offset="14%" stopColor="#e5e0d4" />
          <stop offset="66%" stopColor="#f9f7f1" />
          <stop offset="94%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#ece7db" />
        </linearGradient>

        {/* Left-lit metallic steel & tinplate */}
        <linearGradient id="pgd-metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#cfd6de" />
          <stop offset="18%" stopColor="#ffffff" />
          <stop offset="44%" stopColor="#d1d8e0" />
          <stop offset="78%" stopColor="#7f8996" />
          <stop offset="93%" stopColor="#656e7b" />
          <stop offset="100%" stopColor="#929ba7" />
        </linearGradient>

        <linearGradient id="pgd-tin-body" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c9d0d8" />
          <stop offset="19%" stopColor="#f5f8fc" />
          <stop offset="42%" stopColor="#c8d0d9" />
          <stop offset="78%" stopColor="#7c8795" />
          <stop offset="93%" stopColor="#636d7b" />
          <stop offset="100%" stopColor="#8d97a4" />
        </linearGradient>

        <linearGradient id="pgd-tin-gold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c7a967" />
          <stop offset="19%" stopColor="#f3dfa6" />
          <stop offset="46%" stopColor="#c5a45c" />
          <stop offset="80%" stopColor="#82652b" />
          <stop offset="94%" stopColor="#694f1e" />
          <stop offset="100%" stopColor="#947638" />
        </linearGradient>

        <linearGradient id="pgd-lid" x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0%" stopColor="#f3f6fa" />
          <stop offset="48%" stopColor="#ccd3dc" />
          <stop offset="100%" stopColor="#8c96a4" />
        </linearGradient>

        {/* Plain unprinted matte paper wrap */}
        <linearGradient id="pgd-paper-plain" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f2ecdf" />
          <stop offset="22%" stopColor="#fffdf7" />
          <stop offset="56%" stopColor="#ece4d2" />
          <stop offset="86%" stopColor="#c5b99e" />
          <stop offset="100%" stopColor="#d2c6ad" />
        </linearGradient>

        {/* Muted unprinted foodservice can band inside shrink trays */}
        <linearGradient id="pgd-can-matte" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c9d3dc" />
          <stop offset="22%" stopColor="#edf3f8" />
          <stop offset="58%" stopColor="#cad4de" />
          <stop offset="88%" stopColor="#8fa0b2" />
          <stop offset="100%" stopColor="#a4b3c3" />
        </linearGradient>

        {/* Ribbed 5-gallon translucent cooking oil carboy */}
        <linearGradient id="pgd-oil-5gal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d68c16" />
          <stop offset="17%" stopColor="#fde382" />
          <stop offset="38%" stopColor="#e5a123" />
          <stop offset="76%" stopColor="#a65b08" />
          <stop offset="92%" stopColor="#7a3e03" />
          <stop offset="100%" stopColor="#ad6511" />
        </linearGradient>

        {/* Ribbed 5-gallon frosted HDPE commercial jug */}
        <linearGradient id="pgd-hdpe-5gal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#edf2f7" />
          <stop offset="18%" stopColor="#ffffff" />
          <stop offset="52%" stopColor="#e4ecf3" />
          <stop offset="84%" stopColor="#b4c1d0" />
          <stop offset="95%" stopColor="#9aa9bb" />
          <stop offset="100%" stopColor="#becad7" />
        </linearGradient>

        {/* Clear bottle glass/PET sheen (mostly transparent so shelf shows through!) */}
        <linearGradient id="pgd-clear-glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.46" />
          <stop offset="22%" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="68%" stopColor="#8ba5b8" stopOpacity="0.06" />
          <stop offset="90%" stopColor="#2f495e" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.26" />
        </linearGradient>

        {/* Shrink-wrap translucent polyethylene glaze */}
        <linearGradient id="pgd-shrink-film" x1="0" y1="0" x2="1" y2="0.25">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.24" />
          <stop offset="32%" stopColor="#eef6fc" stopOpacity="0.08" />
          <stop offset="68%" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#cfdce8" stopOpacity="0.2" />
        </linearGradient>

        {/* Corrugated kraft master case & trays */}
        <linearGradient id="pgd-kraft-box" x1="0" y1="0" x2="1" y2="0.08">
          <stop offset="0%" stopColor="#d5b382" />
          <stop offset="55%" stopColor="#c49d68" />
          <stop offset="100%" stopColor="#a77f4d" />
        </linearGradient>
        <linearGradient id="pgd-kraft-lit" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#e8cea1" />
          <stop offset="100%" stopColor="#d7b684" />
        </linearGradient>
        <linearGradient id="pgd-tape" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f5e3ba" stopOpacity="0.78" />
          <stop offset="55%" stopColor="#dec086" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#c9a567" stopOpacity="0.72" />
        </linearGradient>

        {/* Heavy rice sacks */}
        <linearGradient id="pgd-sack-kraft" x1="0" y1="0" x2="1" y2="0.12">
          <stop offset="0%" stopColor="#ebd8b6" />
          <stop offset="24%" stopColor="#f4e5c8" />
          <stop offset="60%" stopColor="#cda875" />
          <stop offset="90%" stopColor="#9f7745" />
          <stop offset="100%" stopColor="#8c6639" />
        </linearGradient>
        <linearGradient id="pgd-sack-woven" x1="0" y1="0" x2="1" y2="0.12">
          <stop offset="0%" stopColor="#f2eee4" />
          <stop offset="24%" stopColor="#fdfbf5" />
          <stop offset="62%" stopColor="#dfd8c7" />
          <stop offset="90%" stopColor="#b8af9a" />
          <stop offset="100%" stopColor="#a49b87" />
        </linearGradient>

        {/* Plain question carton kraft */}
        <linearGradient id="pgd-qbox-front" x1="0" y1="0" x2="1" y2="0.1">
          <stop offset="0%" stopColor="#efe2ca" />
          <stop offset="65%" stopColor="#e1d0ab" />
          <stop offset="100%" stopColor="#cfb98f" />
        </linearGradient>
        <linearGradient id="pgd-qbox-side" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c1a87e" />
          <stop offset="100%" stopColor="#a88e64" />
        </linearGradient>

        {/* Rightward cast shadow */}
        <linearGradient id="pgd-cast" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#141e2b" stopOpacity="0.28" />
          <stop offset="62%" stopColor="#141e2b" stopOpacity="0.11" />
          <stop offset="100%" stopColor="#141e2b" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Recessed gondola backwall + pegboard */}
      <rect x="0" y="14" width="2000" height="372" fill="url(#pgd-wall)" />
      <rect x="0" y="20" width="2000" height="362" fill="url(#pgd-peg)" />
      <rect x="0" y="14" width="2000" height="372" fill="url(#pgd-wall-v)" />

      {/* Gondola slotted steel upright posts (one passes right behind the clear bottle pair at x=668!) */}
      {[216, 668, 1318, 1770].map((px) => (
        <g key={px} opacity="0.72">
          <rect x={px} y="14" width="16" height="370" fill="#c4beb0" />
          <rect x={px} y="14" width="3" height="370" fill="#e0dbd0" />
          <rect x={px + 5} y="20" width="6" height="362" fill="#afa898" />
          {[36, 72, 108, 144, 180, 216, 252, 288, 324, 358].map((py) => (
            <rect key={py} x={px + 6.5} y={py} width="3" height="16" rx="1" fill="#777163" />
          ))}
        </g>
      ))}

      {/* Upper shelf overhang valance & bay light tube */}
      <rect x="0" y="0" width="2000" height="14" fill="url(#pgd-valance)" />
      <rect x="0" y="14" width="2000" height="18" fill="#141e2b" opacity="0.14" />
      <rect x="790" y="12" width="420" height="4" rx="2" fill="#fffdf2" opacity={active ? 0.96 : 0.64} />

      {/* Overhead bay light cone pooling into the empty center gap */}
      <rect
        className="pg-gap-glow"
        x="788"
        y="14"
        width="424"
        height="378"
        fill="url(#pgd-gap-light)"
        opacity={active ? 1 : 0.64}
      />

      {/* Steel shelf deck (deep perspective plane) */}
      <polygon points="0,384 2000,384 2000,440 0,440" fill="url(#pgd-deck)" />
      <line x1="0" y1="384" x2="2000" y2="384" stroke="#ada695" strokeWidth="1.5" />
      <line x1="0" y1="438" x2="2000" y2="438" stroke="#ffffff" strokeWidth="2.5" />

      {/* ================================================================
          SHADED SECOND ROW BEHIND (recessed stock visible through gaps & clear bottles)
         ================================================================ */}
      <g>
        {/* Far left recessed cartons & tins */}
        <rect x="112" y="176" width="94" height="210" rx="3" fill="#826a4a" opacity="0.48" />
        <path d="M262 188 V386 H342 V188 Z" fill="#636d79" opacity="0.48" />
        <ellipse cx="302" cy="188" rx="40" ry="6" fill="#88929e" opacity="0.46" />
        {/* Recessed dark jug behind 5-gal oil jug */}
        <rect x="554" y="160" width="88" height="226" rx="10" fill="#8a5612" opacity="0.38" />
        {/* Recessed stock behind #10 tins left of gap */}
        <path d="M770 218 V386 H850 V218 Z" fill="#6d7682" opacity="0.46" />
        <ellipse cx="810" cy="218" rx="40" ry="5.5" fill="#929ba7" opacity="0.44" />

        {/* Right back row */}
        <rect x="1220" y="180" width="96" height="206" rx="2" fill="#7c5d37" opacity="0.44" />
        <path d="M1440 198 V386 H1522 V198 Z" fill="#68727f" opacity="0.44" />
        <rect x="1596" y="182" width="76" height="204" rx="4" fill="#89755a" opacity="0.4" />
        <rect x="1816" y="164" width="92" height="222" rx="10" fill="#7f8ea0" opacity="0.42" />

        {/* Ambient occlusion along rear shelf deck line */}
        <rect x="0" y="376" width="858" height="12" fill="#141e2b" opacity="0.14" />
        <rect x="1144" y="376" width="856" height="12" fill="#141e2b" opacity="0.14" />
      </g>

      {/* ================================================================
          LEFT WING + INNER LEFT (x = 0 .. 862)
         ================================================================ */}

      {/* 1. Far-left slumped woven poly 50lb rice sack (16..162) */}
      <g>
        <polygon points="150,414 202,414 182,386 144,386" fill="url(#pgd-cast)" />
        <ellipse cx="88" cy="414" rx="74" ry="7.5" fill="#141e2b" opacity="0.38" />
        {renderRiceSack(16, 412, 146, 272, { woven: true, tiltDeg: -1.2 })}
      </g>

      {/* 2. Stacked #10 foodservice tins (176..282) */}
      <g>
        <polygon points="276,412 326,412 306,386 270,386" fill="url(#pgd-cast)" />
        <ellipse cx="229" cy="414" rx="54" ry="6.5" fill="#141e2b" opacity="0.4" />
        {renderNo10Tin(178, 274, 102, 132, "url(#pgd-tin-body)")}
        <ellipse cx="231" cy="274" rx="49" ry="6" fill="#141e2b" opacity="0.28" />
        {renderNo10Tin(180, 142, 100, 128, "url(#pgd-tin-gold)", { showLid: true, tiltDeg: 0.8 })}
      </g>

      {/* 3. Double-stacked shrink-wrapped trays of cans (298..472) */}
      <g>
        <polygon points="468,412 518,412 496,386 462,386" fill="url(#pgd-cast)" />
        <ellipse cx="386" cy="414" rx="90" ry="6.5" fill="#141e2b" opacity="0.38" />
        {renderShrinkTray(298, 411, 168, 46, 114, 0)}
        <rect x="302" y="294" width="166" height="8" rx="2" fill="#141e2b" opacity="0.22" />
        {renderShrinkTray(298, 297, 168, 44, 108, 4)}
      </g>

      {/* 4. Ribbed 5-gallon translucent cooking-oil jug (492..624 — visible at ALL desktop widths!) */}
      {renderFiveGallonJug(492, 413, "oil")}

      {/* 5. Clear bottles showing pegboard & upright straight through (636..732) */}
      <g>
        <polygon points="722,410 762,410 748,386 716,386" fill="url(#pgd-cast)" opacity="0.6" />
        {renderClearBottlePair(636, 412)}
      </g>

      {/* 6. Stacked heavy #10 foodservice tins framing LEFT edge of the empty gap (746..860) */}
      <g>
        {/* Crisp rightward cast shadow spilling across the sunlit white steel deck into the gap */}
        <polygon points="852,412 938,410 904,384 848,384" fill="url(#pgd-cast)" />
        <ellipse cx="804" cy="414" rx="56" ry="6.5" fill="#141e2b" opacity="0.44" />

        {/* Bottom #10 tin (brushed tinplate with rolled rims & ribs) */}
        {renderNo10Tin(748, 286, 108, 120, "url(#pgd-tin-body)")}
        {/* Middle #10 tin (matte unprinted kraft band) */}
        <ellipse cx="803" cy="286" rx="52" ry="6" fill="#141e2b" opacity="0.28" />
        {renderNo10Tin(750, 166, 106, 116, "url(#pgd-tin-body)", { paperBand: true })}
        {/* Top shorter squat tin nudged slightly left & tilted as if grazed when the missing item was pulled */}
        <ellipse cx="798" cy="166" rx="46" ry="5.5" fill="#141e2b" opacity="0.26" />
        {renderNo10Tin(752, 92, 96, 72, "url(#pgd-tin-gold)", { showLid: true, tiltDeg: -1.8 })}
      </g>

      {/* ================================================================
          THE EMPTY GAP (x = 868 .. 1132, centered at x = 1000)
          Question carton ONLY renders when query has NO featured match.
         ================================================================ */}
      <g>
        {/* Subtle dusty resting rings left behind on the white enameled deck */}
        <ellipse cx="934" cy="406" rx="34" ry="5.2" fill="#cbc4b4" opacity="0.7" />
        <ellipse cx="1000" cy="408" rx="38" ry="5.8" fill="#c6bfb0" opacity="0.78" />
        <ellipse cx="1066" cy="406" rx="34" ry="5.2" fill="#cbc4b4" opacity="0.68" />
        <ellipse
          cx="1000"
          cy="408"
          rx="31"
          ry="4.4"
          fill="none"
          stroke="#aea796"
          strokeWidth="1.1"
          opacity={active ? 0.85 : 0.48}
        />

        {/* Plain dashed kraft inquiry carton — ONLY for unlisted items */}
        <g className={`pg-qcarton${showQuestionCarton ? " pg-qcarton-visible" : ""}`} aria-hidden={!showQuestionCarton}>
          <polygon points="1096,412 1140,412 1126,386 1090,386" fill="url(#pgd-cast)" opacity="0.82" />
          <ellipse cx="1000" cy="413" rx="98" ry="6.5" fill="#141e2b" opacity="0.26" />

          {/* Corrugated kraft front (186 units wide) + 3/4 right side */}
          <polygon points="1093,174 1111,186 1111,404 1093,410" fill="url(#pgd-qbox-side)" fillOpacity="0.92" />
          <rect x="907" y="174" width="186" height="236" rx="2" fill="url(#pgd-qbox-front)" fillOpacity="0.94" />

          {/* Open top flaps */}
          <polygon points="907,174 923,152 998,152 998,174" fill="#f1e4c9" stroke="#b69d73" strokeWidth="1.2" />
          <polygon points="1002,174 1002,152 1077,152 1093,174" fill="#e2d0aa" stroke="#a68d64" strokeWidth="1.2" />
          <polygon points="1093,174 1077,152 1093,162 1111,186" fill="#c3aa7f" />

          <line x1="909" y1="176" x2="909" y2="408" stroke="#fff8e8" strokeWidth="2" opacity="0.7" />
          <line x1="1093" y1="174" x2="1093" y2="410" stroke="#997f56" strokeWidth="1.2" opacity="0.65" />
          <line x1="1000" y1="174" x2="1000" y2="202" stroke="#ad9268" strokeWidth="2" opacity="0.58" />

          {/* Clean dashed navy outline */}
          <path
            d="M 907 174 L 907 410 L 1093 410 L 1111 404 L 1111 186 L 1093 174 Z"
            fill="none"
            stroke="#0a3e87"
            strokeWidth="2.2"
            strokeDasharray="8 6"
          />

          {/* Interior shipping corner marks (generous margin around text) */}
          <path
            d="M924 206 V190 H940 M1076 206 V190 H1060 M924 378 V394 H940 M1076 378 V394 H1060"
            fill="none"
            stroke="#0a3e87"
            strokeWidth="1.8"
            opacity="0.45"
          />

          <text x="1000" y="284" textAnchor="middle" className="pg-qcarton-mark">
            ?
          </text>

          {cartonLines.map((line, i) => (
            <text
              key={`${line}-${i}`}
              x="1000"
              y={cartonLines.length === 1 ? 344 : 332 + i * 28}
              textAnchor="middle"
              className="pg-qcarton-word"
            >
              {line.toUpperCase()}
            </text>
          ))}
        </g>
      </g>

      {/* ================================================================
          INNER RIGHT + FAR RIGHT WING (x = 1142 .. 2010)
         ================================================================ */}

      {/* 7. Corrugated kraft master case with packing tape & crushed upper-right corner (1142..1292) */}
      {renderKraftCase(1142, 412)}

      {/* 8. Double-stacked shrink-wrapped trays of cans with highlights through film (1308..1478) */}
      <g>
        <polygon points="1474,412 1528,412 1506,386 1468,386" fill="url(#pgd-cast)" />
        <ellipse cx="1392" cy="414" rx="90" ry="6.5" fill="#141e2b" opacity="0.38" />
        {renderShrinkTray(1308, 411, 166, 46, 114, 0)}
        <rect x="1310" y="294" width="164" height="8" rx="2" fill="#141e2b" opacity="0.22" />
        {renderShrinkTray(1308, 297, 166, 44, 110, -5)}
      </g>

      {/* 9. Heavy stitched kraft rice sack with slump & dangling cotton thread (1492..1634) */}
      <g>
        <polygon points="1624,414 1676,414 1656,386 1618,386" fill="url(#pgd-cast)" />
        <ellipse cx="1564" cy="414" rx="74" ry="7.5" fill="#141e2b" opacity="0.4" />
        {renderRiceSack(1492, 412, 142, 264, { woven: false, tiltDeg: 1.5 })}
      </g>

      {/* 10. Clear glass/PET bottle pair showing pegboard behind (1646..1744) */}
      <g>
        <polygon points="1732,410 1770,410 1756,386 1726,386" fill="url(#pgd-cast)" opacity="0.58" />
        {renderClearBottlePair(1646, 412)}
      </g>

      {/* 11. Ribbed 5-gallon frosted HDPE commercial jug (1756..1884) */}
      {renderFiveGallonJug(1756, 413, "hdpe")}

      {/* 12. Stacked #10 tins continuing past far-right edge (1898..2012) */}
      <g>
        <ellipse cx="1952" cy="414" rx="54" ry="6.5" fill="#141e2b" opacity="0.38" />
        {renderNo10Tin(1898, 276, 108, 130, "url(#pgd-tin-body)")}
        <ellipse cx="1952" cy="276" rx="50" ry="6" fill="#141e2b" opacity="0.26" />
        {renderNo10Tin(1900, 146, 104, 126, "url(#pgd-tin-body)", { showLid: true, paperBand: true })}
      </g>
    </svg>
  );
}
