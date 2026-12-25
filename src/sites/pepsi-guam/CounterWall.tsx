import { useEffect, useRef, useState, type PointerEvent } from "react";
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
  showPhoneFountainLink?: boolean;
  headingFront?: { line1: string; line2: string; sub: string };
  headingBehind?: { line1: string; line2: string; sub: string };
}

/* Backroom coordinate system: viewBox 0 0 1440 490 (6 aligned BIB cartons + CO2 bay) */
const DESKTOP_X = [145, 335, 525, 715, 905, 1095] as const;
const DESKTOP_CO2_X = 1300;
const PHONE_BEHIND_X = [72, 195, 318] as const;

/* Front close-up sliding nozzle bank pitch (cropped neighbors on both edges) */
const DESKTOP_FRONT_PITCH = 590;
const DESKTOP_FRONT_CENTER = 720;
const PHONE_FRONT_PITCH = 200;
const PHONE_FRONT_CENTER = 195;

const VALVE_COUNT = COUNTER_VALVES.length;

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

function findProductFor(selection: CounterSelection): ProductLine | undefined {
  if (selection === "co2") {
    return PRODUCTS.find((p) => p.id === CO2_UNIT.productId);
  }
  const valve = COUNTER_VALVES.find((v) => v.id === selection);
  return valve ? PRODUCTS.find((p) => p.id === valve.productId) : undefined;
}

function renderValveName(
  valve: CounterValve,
  cx: number,
  yCenter: number,
  scale: "desktop-front" | "phone-front" | "desktop-behind" | "phone-behind",
) {
  if (valve.labelLines) {
    const sizes = {
      "desktop-front": { fs: 28, dy: 14 },
      "phone-front": { fs: 21, dy: 10 },
      "desktop-behind": { fs: 20, dy: 10 },
      "phone-behind": { fs: 16, dy: 8 },
    }[scale];
    return (
      <>
        <text
          x={cx}
          y={yCenter - sizes.dy + 4}
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="Barlow Condensed, Arial Narrow, sans-serif"
          fontWeight="800"
          fontSize={sizes.fs}
          letterSpacing="0.5"
        >
          {valve.labelLines[0]}
        </text>
        <text
          x={cx}
          y={yCenter + sizes.dy + 6}
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="Barlow Condensed, Arial Narrow, sans-serif"
          fontWeight="800"
          fontSize={sizes.fs}
          letterSpacing="0.5"
        >
          {valve.labelLines[1]}
        </text>
      </>
    );
  }

  const len = valve.shortLabel.length;
  const fs =
    scale === "desktop-front"
      ? len > 8
        ? 36
        : len > 6
          ? 42
          : 48
      : scale === "phone-front"
        ? len > 8
          ? 24
          : len > 6
            ? 28
            : 32
        : scale === "desktop-behind"
          ? len > 8
            ? 22
            : len > 6
              ? 26
              : 30
          : len > 7
            ? 18.5
            : len > 5
              ? 20.5
              : 24;

  return (
    <text
      x={cx}
      y={yCenter + fs * 0.34}
      textAnchor="middle"
      fill="#FFFFFF"
      fontFamily="Barlow Condensed, Arial Narrow, sans-serif"
      fontWeight="800"
      fontSize={fs}
      letterSpacing="0.6"
    >
      {valve.shortLabel}
    </text>
  );
}

/**
 * Reusable detailed cold fountain glass rendered at true close-up scale.
 * Drawn with rim thickness, darker refractive glass walls, perspective liquid meniscus,
 * submerged 3D crystal ice cubes, carbonation bubbles, splash crown, and exterior condensation.
 */
function HeroFountainGlass({
  cx,
  rimY,
  baseY,
  rimRx,
  baseRx,
  nozzleTipY,
  valve,
  idPrefix,
}: {
  cx: number;
  rimY: number;
  baseY: number;
  rimRx: number;
  baseRx: number;
  nozzleTipY: number;
  valve: CounterValve;
  idPrefix: string;
}) {
  const height = baseY - rimY;
  const rimRy = Math.round(rimRx * 0.165);
  const baseRy = Math.round(baseRx * 0.16);
  const wall = Math.max(5.5, Math.round(rimRx * 0.068));
  const innerRimRx = rimRx - wall;
  const innerRimRy = Math.max(8, rimRy - Math.round(wall * 0.45));
  const heelTopY = baseY - Math.round(height * 0.115);
  const heelRx = baseRx + Math.round((rimRx - baseRx) * 0.12);

  // Perspective liquid line sits ~16% below the glass rim
  const liquidY = rimY + Math.round(height * 0.165);
  const liquidRatio = (liquidY - rimY) / height;
  const liquidRx = innerRimRx - (innerRimRx - (baseRx - wall)) * liquidRatio;
  const liquidRy = Math.round(liquidRx * 0.15);

  const outerLeftTop = cx - rimRx;
  const outerRightTop = cx + rimRx;
  const outerLeftBot = cx - baseRx;
  const outerRightBot = cx + baseRx;

  const innerLeftTop = cx - innerRimRx;
  const innerRightTop = cx + innerRimRx;
  const innerLeftHeel = cx - (heelRx - wall);
  const innerRightHeel = cx + (heelRx - wall);

  const s = rimRx / 126; // Scale factor (~1.0 desktop, ~0.67 phone)

  // Deterministic bubble & condensation coordinates scaled to the glass
  const bubbles = [
    { dx: -48, dy: 0.34, r: 2.3 },
    { dx: -32, dy: 0.46, r: 3.1 },
    { dx: -16, dy: 0.28, r: 2.6 },
    { dx: -6, dy: 0.38, r: 3.6 },
    { dx: 12, dy: 0.31, r: 2.8 },
    { dx: 29, dy: 0.42, r: 3.3 },
    { dx: 46, dy: 0.35, r: 2.2 },
    { dx: -56, dy: 0.56, r: 2.4 },
    { dx: -38, dy: 0.64, r: 3.0 },
    { dx: -20, dy: 0.54, r: 2.1 },
    { dx: -8, dy: 0.68, r: 3.4 },
    { dx: 8, dy: 0.58, r: 2.5 },
    { dx: 24, dy: 0.66, r: 3.1 },
    { dx: 42, dy: 0.57, r: 2.4 },
    { dx: 54, dy: 0.69, r: 1.9 },
    { dx: -46, dy: 0.78, r: 2.6 },
    { dx: -26, dy: 0.82, r: 3.2 },
    { dx: -4, dy: 0.79, r: 2.2 },
    { dx: 18, dy: 0.83, r: 2.9 },
    { dx: 36, dy: 0.76, r: 2.1 },
    { dx: -14, dy: 0.72, r: 1.8 },
    { dx: 15, dy: 0.48, r: 2.0 },
    { dx: -52, dy: 0.42, r: 1.8 },
    { dx: 52, dy: 0.48, r: 2.2 },
    { dx: 0, dy: 0.44, r: 2.4 },
    { dx: -30, dy: 0.32, r: 1.9 },
    { dx: 34, dy: 0.29, r: 2.1 },
    { dx: -12, dy: 0.86, r: 2.5 },
    { dx: 28, dy: 0.86, r: 2.0 },
    { dx: -40, dy: 0.85, r: 1.7 },
  ];

  const droplets = [
    { dx: -78, dy: 0.30, rx: 3.6, ry: 5.2 },
    { dx: -60, dy: 0.43, rx: 2.8, ry: 3.9 },
    { dx: -84, dy: 0.56, rx: 3.4, ry: 4.8 },
    { dx: -50, dy: 0.62, rx: 4.2, ry: 6.1 },
    { dx: -68, dy: 0.74, rx: 3.0, ry: 4.3 },
    { dx: -34, dy: 0.49, rx: 3.1, ry: 4.4 },
    { dx: -22, dy: 0.70, rx: 3.5, ry: 5.0 },
    { dx: -6, dy: 0.57, rx: 2.7, ry: 3.8 },
    { dx: 18, dy: 0.44, rx: 3.3, ry: 4.7 },
    { dx: 36, dy: 0.59, rx: 4.0, ry: 5.8 },
    { dx: 60, dy: 0.37, rx: 3.5, ry: 5.1 },
    { dx: 76, dy: 0.50, rx: 3.0, ry: 4.2 },
    { dx: 64, dy: 0.67, rx: 3.9, ry: 5.6 },
    { dx: 44, dy: 0.77, rx: 2.9, ry: 4.0 },
    { dx: 80, dy: 0.32, rx: 2.7, ry: 3.9 },
    { dx: 22, dy: 0.78, rx: 2.6, ry: 3.7 },
    { dx: -44, dy: 0.36, rx: 2.6, ry: 3.6 },
    { dx: 6, dy: 0.80, rx: 3.1, ry: 4.4 },
    { dx: -16, dy: 0.38, rx: 2.4, ry: 3.3 },
    { dx: 48, dy: 0.46, rx: 2.5, ry: 3.6 },
  ];

  // 3D faceted ice cubes bobbing at and below the perspective liquid line
  const renderIceCube = (
    ix: number,
    iy: number,
    size: number,
    rot: number,
    submerged: boolean,
  ) => {
    const r = size * s;
    const h = r * 0.86;
    return (
      <g
        key={`${ix}-${iy}`}
        transform={`translate(${cx + ix * s}, ${liquidY + iy * s}) rotate(${rot})`}
        opacity={submerged ? 0.52 : 0.9}
      >
        {/* Main translucent cube body */}
        <rect
          x={-r * 0.5}
          y={-h * 0.5}
          width={r}
          height={h}
          rx={r * 0.16}
          fill={submerged ? valve.liquidHighlight : "#EAF5FF"}
          fillOpacity={submerged ? 0.36 : 0.66}
          stroke="#FFFFFF"
          strokeOpacity={submerged ? 0.45 : 0.88}
          strokeWidth={1.6 * s}
        />
        {/* Top bright icy bevel facet */}
        <polygon
          points={`${-r * 0.42},${-h * 0.42} ${r * 0.38},${-h * 0.42} ${r * 0.24},${-h * 0.08} ${-r * 0.42},${-h * 0.08}`}
          fill="#FFFFFF"
          fillOpacity={submerged ? 0.26 : 0.68}
        />
        {/* Lower shaded facet absorbing soda tint */}
        <polygon
          points={`${-r * 0.42},${h * 0.06} ${r * 0.42},${h * 0.06} ${r * 0.42},${h * 0.42} ${-r * 0.42},${h * 0.42}`}
          fill={valve.liquidMid}
          fillOpacity={submerged ? 0.38 : 0.32}
        />
        {/* Specular corner glint */}
        <line
          x1={-r * 0.34}
          y1={-h * 0.34}
          x2={r * 0.18}
          y2={-h * 0.34}
          stroke="#FFFFFF"
          strokeWidth={2 * s}
          strokeLinecap="round"
          opacity={submerged ? 0.45 : 0.92}
        />
      </g>
    );
  };

  return (
    <g>
      <defs>
        {/* Rich backlit translucent soda liquid gradient (deep dark edges, jewel-lit core) */}
        <linearGradient id={`${idPrefix}-liq-h`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={valve.liquid} />
          <stop offset="16%" stopColor={valve.liquidMid} />
          <stop offset="42%" stopColor={valve.liquidHighlight} />
          <stop offset="68%" stopColor={valve.liquidMid} />
          <stop offset="100%" stopColor={valve.liquid} />
        </linearGradient>

        {/* Vertical liquid depth: crisp lit upper liquid, rich dark saturated lower body */}
        <linearGradient id={`${idPrefix}-liq-v`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={valve.liquidHighlight} stopOpacity="0.18" />
          <stop offset="38%" stopColor={valve.liquidMid} stopOpacity="0.14" />
          <stop offset="100%" stopColor={valve.liquid} stopOpacity="0.72" />
        </linearGradient>

        {/* Falling stream gradient */}
        <linearGradient id={`${idPrefix}-stream`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={valve.liquid} />
          <stop offset="35%" stopColor={valve.liquidHighlight} />
          <stop offset="72%" stopColor={valve.liquidMid} />
          <stop offset="100%" stopColor={valve.liquid} />
        </linearGradient>

        {/* Glass wall darker grazing-edge refraction */}
        <linearGradient id={`${idPrefix}-wall-l`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#121E33" stopOpacity="0.68" />
          <stop offset="44%" stopColor="#E6F1FC" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#1E304A" stopOpacity="0.38" />
        </linearGradient>
        <linearGradient id={`${idPrefix}-wall-r`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#1E304A" stopOpacity="0.38" />
          <stop offset="56%" stopColor="#E6F1FC" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#121E33" stopOpacity="0.7" />
        </linearGradient>

        {/* Front glass sheen — crystal clear across center so soda stays deep and jewel-rich */}
        <linearGradient id={`${idPrefix}-glass-face`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#152238" stopOpacity="0.34" />
          <stop offset="11%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.03" />
          <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="84%" stopColor="#E6F2FF" stopOpacity="0.08" />
          <stop offset="93%" stopColor="#FFFFFF" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#121E33" stopOpacity="0.4" />
        </linearGradient>

        {/* Subtle cold rim-only condensation edge glow (never milky across the soda) */}
        <linearGradient id={`${idPrefix}-chill`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#EAF5FF" stopOpacity="0.16" />
          <stop offset="16%" stopColor="#EAF5FF" stopOpacity="0" />
          <stop offset="84%" stopColor="#EAF5FF" stopOpacity="0" />
          <stop offset="100%" stopColor="#EAF5FF" stopOpacity="0.14" />
        </linearGradient>

        {/* Heavy solid glass heel base */}
        <linearGradient id={`${idPrefix}-heel`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4F6482" stopOpacity="0.88" />
          <stop offset="18%" stopColor="#EDF5FD" stopOpacity="0.95" />
          <stop offset="48%" stopColor="#CBE0F5" stopOpacity="0.82" />
          <stop offset="82%" stopColor="#F2F8FE" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#3B4E6B" stopOpacity="0.9" />
        </linearGradient>

        {/* Caustic soda light cast onto brushed steel drip grate */}
        <radialGradient id={`${idPrefix}-caustic`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={valve.liquidHighlight} stopOpacity="0.52" />
          <stop offset="55%" stopColor={valve.liquidMid} stopOpacity="0.18" />
          <stop offset="100%" stopColor={valve.liquidMid} stopOpacity="0" />
        </radialGradient>

        {/* Inner liquid cavity clip path */}
        <clipPath id={`${idPrefix}-cavity`}>
          <path
            d={`M ${innerLeftTop} ${rimY} L ${innerRightTop} ${rimY} L ${innerRightHeel} ${heelTopY} Q ${cx} ${heelTopY + baseRy + 4} ${innerLeftHeel} ${heelTopY} Z`}
          />
        </clipPath>
      </defs>

      {/* Colored caustic glow & firm contact shadow seated on the stainless grate */}
      <ellipse cx={cx} cy={baseY + 4 * s} rx={baseRx * 1.65} ry={baseRy * 1.45} fill={`url(#${idPrefix}-caustic)`} />
      <ellipse cx={cx} cy={baseY + 2 * s} rx={baseRx * 1.08} ry={baseRy * 1.05} fill="#0E1729" opacity="0.44" />

      {/* Back outer & inner glass rim half (behind the falling stream and ice) */}
      <path
        d={`M ${outerLeftTop} ${rimY} A ${rimRx} ${rimRy} 0 0 1 ${outerRightTop} ${rimY}`}
        fill="#E8F2FC"
        fillOpacity="0.34"
        stroke="#465C7B"
        strokeOpacity="0.65"
        strokeWidth={2 * s}
      />
      <path
        d={`M ${innerLeftTop} ${rimY} A ${innerRimRx} ${innerRimRy} 0 0 1 ${innerRightTop} ${rimY}`}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.72"
        strokeWidth={1.6 * s}
      />

      {/* Clipped glass interior: translucent soda, perspective liquid plane, 3D ice, bubbles */}
      <g clipPath={`url(#${idPrefix}-cavity)`}>
        {/* Main cold soda body */}
        <rect
          x={outerLeftTop - 4}
          y={liquidY}
          width={rimRx * 2 + 8}
          height={baseY - liquidY + 24}
          fill={`url(#${idPrefix}-liq-h)`}
        />
        <rect
          x={outerLeftTop - 4}
          y={liquidY}
          width={rimRx * 2 + 8}
          height={baseY - liquidY + 24}
          fill={`url(#${idPrefix}-liq-v)`}
        />

        {/* Deep glowing center refraction column inside soda */}
        <ellipse
          cx={cx - rimRx * 0.08}
          cy={liquidY + (heelTopY - liquidY) * 0.48}
          rx={liquidRx * 0.42}
          ry={(heelTopY - liquidY) * 0.42}
          fill={valve.liquidHighlight}
          opacity="0.3"
        />

        {/* Deeper submerged ice cubes organically tumbled inside the cold drink */}
        {renderIceCube(-42, 60, 44, -24, true)}
        {renderIceCube(34, 70, 42, 19, true)}
        {renderIceCube(-16, 114, 41, 14, true)}
        {renderIceCube(22, 128, 36, -18, true)}

        {/* Perspective liquid top surface ellipse */}
        <ellipse
          cx={cx}
          cy={liquidY}
          rx={liquidRx + 1}
          ry={liquidRy}
          fill={valve.liquidMid}
          stroke={valve.foam}
          strokeOpacity="0.88"
          strokeWidth={2.4 * s}
        />
        {/* Sunlit crescent reflection across the top liquid plane */}
        <ellipse
          cx={cx - liquidRx * 0.14}
          cy={liquidY - liquidRy * 0.15}
          rx={liquidRx * 0.64}
          ry={liquidRy * 0.56}
          fill={valve.liquidHighlight}
          opacity="0.48"
        />

        {/* Upper bobbing ice cubes breaking the perspective liquid surface */}
        {renderIceCube(-56, 4, 48, -17, false)}
        {renderIceCube(54, 6, 46, 22, false)}
        {renderIceCube(-10, 14, 50, 9, false)}
        {renderIceCube(26, -8, 43, -13, false)}

        {/* Frothy carbonation collar hugging the curved front liquid line in perspective */}
        <path
          d={`M ${cx - liquidRx} ${liquidY} A ${liquidRx} ${liquidRy} 0 0 0 ${cx + liquidRx} ${liquidY}`}
          fill="none"
          stroke={valve.foam}
          strokeWidth={6.5 * s}
          strokeOpacity="0.92"
        />
        {/* Micro-foam fizz beads along meniscus */}
        {[-88, -68, -42, -18, 12, 38, 64, 84].map((dx, i) => (
          <circle
            key={i}
            cx={cx + dx * s}
            cy={liquidY + Math.cos((dx / 100) * 1.4) * liquidRy * 0.85}
            r={(2.6 + (i % 3) * 1.2) * s}
            fill={valve.foam}
            opacity="0.9"
          />
        ))}

        {/* Rising carbonation bubbles with crisp catchlights */}
        {bubbles.map((b, i) => {
          const by = liquidY + (heelTopY - liquidY) * b.dy;
          const bx = cx + b.dx * s;
          return (
            <g key={i} className="pg-bubble">
              <circle
                cx={bx}
                cy={by}
                r={b.r * s}
                fill="#FFFFFF"
                fillOpacity="0.72"
                stroke={valve.foam}
                strokeOpacity="0.65"
                strokeWidth={0.7 * s}
              />
              {b.r > 2.4 && (
                <circle
                  cx={bx - b.r * 0.3 * s}
                  cy={by - b.r * 0.3 * s}
                  r={b.r * 0.32 * s}
                  fill="#FFFFFF"
                  opacity="0.95"
                />
              )}
            </g>
          );
        })}
      </g>

      {/* Dynamic falling soda stream from nozzle right into the perspective liquid plane */}
      <g>
        <path
          d={`M ${cx - 10 * s} ${nozzleTipY} C ${cx - 8.5 * s} ${nozzleTipY + 34 * s}, ${cx - 6.8 * s} ${liquidY - 22 * s}, ${cx - 6 * s} ${liquidY + 2 * s} L ${cx + 6 * s} ${liquidY + 2 * s} C ${cx + 6.8 * s} ${liquidY - 22 * s}, ${cx + 8.5 * s} ${nozzleTipY + 34 * s}, ${cx + 10 * s} ${nozzleTipY} Z`}
          fill={`url(#${idPrefix}-stream)`}
        />
        <path
          d={`M ${cx - 3.2 * s} ${nozzleTipY + 2 * s} L ${cx - 2 * s} ${liquidY - 2 * s}`}
          stroke="#FFFFFF"
          strokeWidth={3.2 * s}
          strokeOpacity="0.86"
          strokeLinecap="round"
        />
        {/* Frothy splash crown & airborne droplets at pour impact */}
        <path
          d={`M ${cx - 34 * s} ${liquidY} Q ${cx - 16 * s} ${liquidY - 28 * s} ${cx - 4 * s} ${liquidY - 4 * s} M ${cx + 34 * s} ${liquidY - 1 * s} Q ${cx + 16 * s} ${liquidY - 30 * s} ${cx + 4 * s} ${liquidY - 4 * s}`}
          fill="none"
          stroke={valve.liquidHighlight}
          strokeWidth={4.5 * s}
          strokeLinecap="round"
        />
        <path
          d={`M ${cx - 22 * s} ${liquidY - 2 * s} Q ${cx - 10 * s} ${liquidY - 18 * s} ${cx - 2 * s} ${liquidY - 3 * s} M ${cx + 22 * s} ${liquidY - 2 * s} Q ${cx + 10 * s} ${liquidY - 20 * s} ${cx + 2 * s} ${liquidY - 3 * s}`}
          fill="none"
          stroke={valve.foam}
          strokeWidth={2.8 * s}
          strokeLinecap="round"
        />
        <circle cx={cx - 42 * s} cy={liquidY - 24 * s} r={4.2 * s} fill={valve.liquidHighlight} />
        <circle cx={cx + 44 * s} cy={liquidY - 28 * s} r={3.6 * s} fill={valve.liquidHighlight} />
        <circle cx={cx - 22 * s} cy={liquidY - 36 * s} r={2.8 * s} fill="#FFFFFF" opacity="0.92" />
        <circle cx={cx + 24 * s} cy={liquidY - 40 * s} r={3.0 * s} fill="#FFFFFF" opacity="0.95" />
        <circle cx={cx + 56 * s} cy={liquidY - 10 * s} r={2.4 * s} fill={valve.foam} />
        <circle cx={cx - 54 * s} cy={liquidY - 8 * s} r={2.3 * s} fill={valve.foam} />
      </g>

      {/* Heavy solid glass weighted base seated on the drip grate */}
      <path
        d={`M ${cx - heelRx} ${heelTopY} Q ${cx} ${heelTopY + baseRy + 8 * s} ${cx + heelRx} ${heelTopY} L ${outerRightBot} ${baseY - 4 * s} Q ${cx} ${baseY + baseRy + 2 * s} ${outerLeftBot} ${baseY - 4 * s} Z`}
        fill={`url(#${idPrefix}-heel)`}
        stroke="#364B6B"
        strokeOpacity="0.6"
        strokeWidth={1.6 * s}
      />
      {/* Internal drink color refracting cleanly through the thick glass heel */}
      <path
        d={`M ${cx - heelRx * 0.72} ${heelTopY + 8 * s} Q ${cx} ${heelTopY + baseRy + 12 * s} ${cx + heelRx * 0.72} ${heelTopY + 8 * s}`}
        fill="none"
        stroke={valve.liquidMid}
        strokeOpacity="0.5"
        strokeWidth={7 * s}
        strokeLinecap="round"
      />
      <path
        d={`M ${cx - baseRx * 0.76} ${baseY - 3 * s} Q ${cx} ${baseY + baseRy * 0.75} ${cx + baseRx * 0.76} ${baseY - 3 * s}`}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.86"
        strokeWidth={2.5 * s}
        strokeLinecap="round"
      />

      {/* Left and right glass wall thickness bands (darker grazing-angle refraction) */}
      <polygon
        points={`${outerLeftTop},${rimY} ${innerLeftTop},${rimY} ${innerLeftHeel},${heelTopY} ${cx - heelRx},${heelTopY}`}
        fill={`url(#${idPrefix}-wall-l)`}
      />
      <polygon
        points={`${innerRightTop},${rimY} ${outerRightTop},${rimY} ${cx + heelRx},${heelTopY} ${innerRightHeel},${heelTopY}`}
        fill={`url(#${idPrefix}-wall-r)`}
      />

      {/* Front exterior glass body sheen, subtle chill mist, and crisp dark outer contour */}
      <path
        d={`M ${outerLeftTop} ${rimY} L ${outerLeftBot} ${baseY - 4 * s} Q ${cx} ${baseY + baseRy + 2 * s} ${outerRightBot} ${baseY - 4 * s} L ${outerRightTop} ${rimY}`}
        fill={`url(#${idPrefix}-glass-face)`}
        stroke="#273954"
        strokeOpacity="0.72"
        strokeWidth={2.2 * s}
      />
      <path
        d={`M ${outerLeftTop + 3 * s} ${liquidY - 6 * s} L ${cx - heelRx + 2 * s} ${heelTopY} Q ${cx} ${heelTopY + baseRy + 4 * s} ${cx + heelRx - 2 * s} ${heelTopY} L ${outerRightTop - 3 * s} ${liquidY - 6 * s} Z`}
        fill={`url(#${idPrefix}-chill)`}
      />

      {/* Bold curved specular studio highlight on left + crisp kicker on right */}
      <path
        d={`M ${cx - rimRx * 0.71} ${rimY + 18 * s} L ${cx - baseRx * 0.72} ${heelTopY - 6 * s}`}
        stroke="#FFFFFF"
        strokeOpacity="0.78"
        strokeWidth={11 * s}
        strokeLinecap="round"
      />
      <path
        d={`M ${cx - rimRx * 0.56} ${rimY + 24 * s} L ${cx - baseRx * 0.57} ${heelTopY - 14 * s}`}
        stroke="#FFFFFF"
        strokeOpacity="0.34"
        strokeWidth={3.5 * s}
        strokeLinecap="round"
      />
      <path
        d={`M ${cx + rimRx * 0.72} ${rimY + 22 * s} L ${cx + baseRx * 0.72} ${heelTopY - 10 * s}`}
        stroke="#FFFFFF"
        strokeOpacity="0.46"
        strokeWidth={4.8 * s}
        strokeLinecap="round"
      />

      {/* Thick rounded glass rim in perspective (front lip) */}
      <path
        d={`M ${outerLeftTop} ${rimY} A ${rimRx} ${rimRy} 0 0 0 ${outerRightTop} ${rimY}`}
        fill="none"
        stroke="#364B6B"
        strokeOpacity="0.75"
        strokeWidth={6.5 * s}
      />
      <path
        d={`M ${outerLeftTop + 1 * s} ${rimY} A ${rimRx - 1 * s} ${rimRy - 0.5 * s} 0 0 0 ${outerRightTop - 1 * s} ${rimY}`}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.94"
        strokeWidth={3.8 * s}
      />
      <path
        d={`M ${innerLeftTop} ${rimY} A ${innerRimRx} ${innerRimRy} 0 0 0 ${innerRightTop} ${rimY}`}
        fill="none"
        stroke="#22324A"
        strokeOpacity="0.46"
        strokeWidth={1.5 * s}
      />

      {/* Cold exterior condensation beads & slow drip trails */}
      <g>
        {/* Two subtle running drip trails */}
        <path
          d={`M ${cx - 52 * s} ${rimY + height * 0.42} Q ${cx - 50 * s} ${rimY + height * 0.54} ${cx - 52 * s} ${rimY + height * 0.64}`}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.42"
          strokeWidth={2.2 * s}
          strokeLinecap="round"
        />
        <path
          d={`M ${cx + 62 * s} ${rimY + height * 0.46} Q ${cx + 64 * s} ${rimY + height * 0.58} ${cx + 64 * s} ${rimY + height * 0.69}`}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.38"
          strokeWidth={2 * s}
          strokeLinecap="round"
        />
        {droplets.map((d, i) => {
          const dx = cx + d.dx * s;
          const dy = rimY + height * d.dy;
          const drx = d.rx * s;
          const dry = d.ry * s;
          return (
            <g key={i}>
              {/* Underside droplet shadow for real 3D bead volume */}
              <ellipse cx={dx + 0.6 * s} cy={dy + 1.9 * s} rx={drx * 1.05} ry={dry * 0.96} fill="#080F1E" opacity="0.5" />
              {/* Clear water bead with cool sky refraction */}
              <ellipse
                cx={dx}
                cy={dy}
                rx={drx}
                ry={dry}
                fill="#FFFFFF"
                fillOpacity="0.34"
                stroke="#FFFFFF"
                strokeOpacity="0.82"
                strokeWidth={0.9 * s}
              />
              {/* Bright top-left highlight glint + lower crescent catchlight */}
              <circle cx={dx - drx * 0.32} cy={dy - dry * 0.34} r={Math.max(1, drx * 0.38)} fill="#FFFFFF" opacity="0.98" />
              <ellipse cx={dx + drx * 0.14} cy={dy + dry * 0.45} rx={drx * 0.42} ry={dry * 0.16} fill="#D6ECFF" opacity="0.72" />
            </g>
          );
        })}
      </g>

      {/* Stray cold droplets splashed onto the stainless drip grate beside the glass */}
      <circle cx={cx - baseRx * 1.32} cy={baseY - 4 * s} r={3.4 * s} fill="#FFFFFF" opacity="0.88" />
      <circle cx={cx + baseRx * 1.28} cy={baseY + 1 * s} r={2.8 * s} fill="#FFFFFF" opacity="0.8" />
      <circle cx={cx - baseRx * 1.54} cy={baseY + 5 * s} r={2.2 * s} fill="#FFFFFF" opacity="0.72" />
    </g>
  );
}

export function CounterWall({
  side,
  selectedId,
  onSelect,
  onToggleSide,
  onAskProduct,
  showPhoneFountainLink = true,
  headingFront = {
    line1: "Guam's Pepsi bottler.",
    line2: "Fountains, coolers & stores.",
    sub: "Syrup boxes, CO2, packaged cases, and local drinks from Harmon. On Guam, they supply Dr Pepper too.",
  },
  headingBehind = {
    line1: "Behind the counter.",
    line2: "Syrup, hoses & CO2.",
    sub: "Every 5-gallon bag-in-box lines up with its nozzle in front. Tap a box or the CO2 tank to ask.",
  },
}: CounterWallProps) {
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const [dragTilt, setDragTilt] = useState(0);

  // Track continuous horizontal rail offset so clicking left/right cropped neighbors slides smoothly
  const initialIdx = Math.max(0, COUNTER_VALVES.findIndex((v) => v.id === selectedId));
  const [railOffset, setRailOffset] = useState(initialIdx);

  // Keep railOffset synced if selection changed from the back room (e.g. clicking a box behind the counter)
  useEffect(() => {
    if (selectedId === "co2") return;
    const targetIdx = COUNTER_VALVES.findIndex((v) => v.id === selectedId);
    if (targetIdx < 0) return;
    setRailOffset((cur) => {
      const curIdx = mod(cur, VALVE_COUNT);
      if (curIdx === targetIdx) return cur;
      let diff = targetIdx - curIdx;
      if (diff > VALVE_COUNT / 2) diff -= VALVE_COUNT;
      if (diff < -VALVE_COUNT / 2) diff += VALVE_COUNT;
      return cur + diff;
    });
  }, [selectedId]);

  const activeIdx = mod(railOffset, VALVE_COUNT);
  const activeFrontValve = COUNTER_VALVES[activeIdx]!;
  const leftNeighborValve = COUNTER_VALVES[mod(railOffset - 1, VALVE_COUNT)]!;
  const rightNeighborValve = COUNTER_VALVES[mod(railOffset + 1, VALVE_COUNT)]!;

  function stepFront(delta: -1 | 1) {
    const nextOffset = railOffset + delta;
    const nextValve = COUNTER_VALVES[mod(nextOffset, VALVE_COUNT)]!;
    setRailOffset(nextOffset);
    onSelect(nextValve.id);
  }

  // Backroom active selection state
  const isCo2Selected = selectedId === "co2";
  const desktopBehindIdx = COUNTER_VALVES.findIndex((v) => v.id === selectedId);
  const selectedValveDesktop = COUNTER_VALVES[desktopBehindIdx >= 0 ? desktopBehindIdx : 1]!;

  const phoneValveIdx = PHONE_VALVES.findIndex((v) => v.id === selectedId);
  const selectedValvePhone = PHONE_VALVES[phoneValveIdx >= 0 ? phoneValveIdx : 1]!;

  const desktopBehindProduct = findProductFor(selectedId);
  const phoneBehindSelection: CounterSelection =
    isCo2Selected || PHONE_VALVES.some((v) => v.id === selectedId) ? selectedId : PHONE_VALVES[1]!.id;
  const phoneBehindProduct = findProductFor(phoneBehindSelection);

  const rawTargetPct = isCo2Selected
    ? (DESKTOP_CO2_X / 1440) * 100
    : ((DESKTOP_X[desktopBehindIdx >= 0 ? desktopBehindIdx : 1]!) / 1440) * 100;
  const desktopPopoverLeftPct = Math.min(84, Math.max(16, rawTargetPct));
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
  const visibleSlots = [railOffset - 2, railOffset - 1, railOffset, railOffset + 1, railOffset + 2];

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
      {/* Upper clear space in the room: clear headline + riveted physical wall switch */}
      <div className="pg-room-top">
        <div className="pg-room-top-inner">
          <div className="pg-room-headline">
            <h1 id="pg-counter-heading" className="pg-room-h1">
              <span>{activeHeading.line1}</span>
              <span className="pg-room-h1-accent">{activeHeading.line2}</span>
            </h1>
            <p className="pg-room-sub">{activeHeading.sub}</p>
          </div>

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
          {/* ==================== FRONT FACE: CLOSE-UP HERO NOZZLE & BIG GLASS ==================== */}
          <div
            className="pg-face pg-face-front"
            aria-hidden={isBehind}
            {...(isBehind ? { inert: true } : {})}
          >
            {/* -------- DESKTOP FRONT CLOSE-UP (1 HERO NOZZLE + HUGE GLASS + CROPPED NEIGHBORS) -------- */}
            <div className="pg-counter-desktop">
              <div className="pg-desktop-canvas pg-front-fullbleed">
                <svg
                  className="pg-counter-svg"
                  viewBox="0 0 1440 556"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="pg-df-splash" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#C1CEDF" />
                      <stop offset="16%" stopColor="#E1EAF4" />
                      <stop offset="56%" stopColor="#EFF4FA" />
                      <stop offset="88%" stopColor="#D6E1EE" />
                      <stop offset="100%" stopColor="#B1C0D4" />
                    </linearGradient>

                    <linearGradient id="pg-df-head" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#F5F8FC" />
                      <stop offset="8%" stopColor="#DCE5F0" />
                      <stop offset="52%" stopColor="#C8D4E4" />
                      <stop offset="92%" stopColor="#A6B6CA" />
                      <stop offset="100%" stopColor="#7C8EA6" />
                    </linearGradient>

                    <linearGradient id="pg-df-head-sheen" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.1" />
                      <stop offset="18%" stopColor="#FFFFFF" stopOpacity="0.45" />
                      <stop offset="36%" stopColor="#FFFFFF" stopOpacity="0.06" />
                      <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.52" />
                      <stop offset="68%" stopColor="#FFFFFF" stopOpacity="0.08" />
                      <stop offset="88%" stopColor="#FFFFFF" stopOpacity="0.38" />
                      <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.08" />
                    </linearGradient>

                    <linearGradient id="pg-df-chrome" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#4F5E73" />
                      <stop offset="18%" stopColor="#DCE6F2" />
                      <stop offset="34%" stopColor="#FFFFFF" />
                      <stop offset="58%" stopColor="#8595AC" />
                      <stop offset="82%" stopColor="#D3DFEE" />
                      <stop offset="100%" stopColor="#3B4759" />
                    </linearGradient>

                    <linearGradient id="pg-df-paddle" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#1E293B" />
                      <stop offset="28%" stopColor="#394962" />
                      <stop offset="56%" stopColor="#222E42" />
                      <stop offset="100%" stopColor="#141C2B" />
                    </linearGradient>

                    <linearGradient id="pg-df-drip" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#B3C1D4" />
                      <stop offset="24%" stopColor="#EDF4FA" />
                      <stop offset="50%" stopColor="#CBD6E5" />
                      <stop offset="78%" stopColor="#F4F8FC" />
                      <stop offset="100%" stopColor="#A6B5C9" />
                    </linearGradient>

                    <linearGradient id="pg-df-counter" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="20%" stopColor="#EBF1F8" />
                      <stop offset="100%" stopColor="#CEDAE8" />
                    </linearGradient>

                    <radialGradient id="pg-df-wash" cx="50%" cy="42%" r="48%">
                      <stop offset="0%" stopColor={activeFrontValve.accent} stopOpacity="0.22" />
                      <stop offset="60%" stopColor={activeFrontValve.accent} stopOpacity="0.05" />
                      <stop offset="100%" stopColor={activeFrontValve.accent} stopOpacity="0" />
                    </radialGradient>

                    <filter id="pg-df-shadow" x="-12%" y="-12%" width="124%" height="132%">
                      <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#152238" floodOpacity="0.22" />
                    </filter>
                  </defs>

                  {/* Full-bleed sunlit brushed stainless backsplash */}
                  <rect x="0" y="0" width="1440" height="500" fill="url(#pg-df-splash)" />
                  {Array.from({ length: 48 }).map((_, i) => (
                    <line
                      key={i}
                      x1={15 + i * 30}
                      y1="136"
                      x2={15 + i * 30}
                      y2="496"
                      stroke="#FFFFFF"
                      strokeOpacity={i % 4 === 0 ? 0.62 : 0.22}
                      strokeWidth="1.2"
                    />
                  ))}
                  {/* Soft diagonal window light across brushed stainless */}
                  <polygon points="160,136 470,136 280,496 -20,496" fill="#FFFFFF" opacity="0.32" />
                  <polygon points="510,136 585,136 395,496 330,496" fill="#FFFFFF" opacity="0.18" />
                  <polygon points="960,136 1180,136 1010,496 810,496" fill="#FFFFFF" opacity="0.22" />

                  {/* Subtle colored flavor light wash behind the center glass */}
                  <ellipse cx={DESKTOP_FRONT_CENTER} cy="340" rx="260" ry="200" fill="url(#pg-df-wash)" />

                  {/* Continuous heavy stainless dispenser machine overhang */}
                  <rect x="0" y="0" width="1440" height="106" fill="url(#pg-df-head)" />
                  <rect x="0" y="0" width="1440" height="106" fill="url(#pg-df-head-sheen)" />
                  <line x1="0" y1="2" x2="1440" y2="2" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.95" />
                  <rect x="0" y="106" width="1440" height="12" fill="#17253B" opacity="0.18" />

                  {/* Sliding commercial valve bank (center hero + cropped neighbors on both edges) */}
                  <g
                    className="pg-valve-rail"
                    style={{
                      transform: `translateX(${-railOffset * DESKTOP_FRONT_PITCH}px)`,
                    }}
                  >
                    {visibleSlots.map((slot) => {
                      const valve = COUNTER_VALVES[mod(slot, VALVE_COUNT)]!;
                      const cx = DESKTOP_FRONT_CENTER + slot * DESKTOP_FRONT_PITCH;
                      const isCenter = slot === railOffset;

                      return (
                        <g key={slot} opacity={isCenter ? 1 : 0.86}>
                          {/* Recessed stainless bay seam lines */}
                          <line x1={cx - 172} y1="6" x2={cx - 172} y2="103" stroke="#7A8CA5" strokeWidth="1.5" opacity="0.55" />
                          <line x1={cx - 170} y1="6" x2={cx - 170} y2="103" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.7" />
                          <line x1={cx + 170} y1="6" x2={cx + 170} y2="103" stroke="#7A8CA5" strokeWidth="1.5" opacity="0.55" />
                          <line x1={cx + 172} y1="6" x2={cx + 172} y2="103" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.7" />

                          {/* Stainless cup-push actuator paddle mounted on backsplash behind nozzle */}
                          <path
                            d={
                              isCenter
                                ? `M ${cx - 24} 142 L ${cx + 24} 142 L ${cx + 28} 326 Q ${cx} 336 ${cx - 28} 326 Z`
                                : `M ${cx - 28} 142 L ${cx + 28} 142 L ${cx + 34} 352 Q ${cx} 364 ${cx - 34} 352 Z`
                            }
                            fill="url(#pg-df-paddle)"
                            stroke="#566984"
                            strokeWidth="1.6"
                            opacity={isCenter ? 0.52 : 0.92}
                          />
                          <rect
                            x={cx - 4.5}
                            y="168"
                            width="9"
                            height={isCenter ? 124 : 148}
                            rx="3"
                            fill="url(#pg-df-chrome)"
                            opacity="0.78"
                          />

                          {/* Recessed machined gunmetal collar & commercial enamel nameplate (not an app icon) */}
                          <g filter="url(#pg-df-shadow)">
                            <rect
                              x={cx - 148}
                              y="12"
                              width="296"
                              height="82"
                              rx="2.5"
                              fill="#1D2738"
                              stroke={isCenter ? "#425470" : "#6F819B"}
                              strokeWidth="1.8"
                            />
                            {/* Satin enamel flavor plate */}
                            <rect
                              x={cx - 140}
                              y="18"
                              width="280"
                              height="70"
                              rx="1.5"
                              fill={valve.accent}
                            />
                            <rect
                              x={cx - 140}
                              y="67"
                              width="280"
                              height="21"
                              fill={valve.accentDark}
                              opacity="0.48"
                            />
                            <rect
                              x={cx - 140}
                              y="18"
                              width="280"
                              height="2"
                              fill="#FFFFFF"
                              opacity="0.32"
                            />

                            {/* Crisp bold flavor lettering */}
                            {renderValveName(valve, cx, 53, "desktop-front")}

                            {/* Tiny stainless mounting fasteners in outer metal bezel */}
                            <circle cx={cx - 157} cy="24" r="2.5" fill="#7D8FA7" stroke="#FFFFFF" strokeWidth="0.7" />
                            <circle cx={cx + 157} cy="24" r="2.5" fill="#7D8FA7" stroke="#FFFFFF" strokeWidth="0.7" />
                            <circle cx={cx - 157} cy="84" r="2.5" fill="#7D8FA7" stroke="#FFFFFF" strokeWidth="0.7" />
                            <circle cx={cx + 157} cy="84" r="2.5" fill="#7D8FA7" stroke="#FFFFFF" strokeWidth="0.7" />

                            {/* Machined chrome & matte-black diffuser nozzle (ends cleanly above the glass rim) */}
                            <rect
                              x={cx - 38}
                              y="102"
                              width="76"
                              height="17"
                              rx="2"
                              fill="url(#pg-df-chrome)"
                              stroke="#4C5B70"
                              strokeWidth="1.4"
                            />
                            <path
                              d={`M ${cx - 32} 119 L ${cx + 32} 119 L ${cx + 22} 152 L ${cx - 22} 152 Z`}
                              fill="url(#pg-df-chrome)"
                              stroke="#47556A"
                              strokeWidth="1.4"
                            />
                            <line x1={cx - 29} y1="129" x2={cx + 29} y2="129" stroke="#536378" strokeWidth="1.4" />
                            <line x1={cx - 28} y1="131" x2={cx + 28} y2="131" stroke="#FFFFFF" strokeWidth="1.1" opacity="0.8" />
                            <rect
                              x={cx - 18}
                              y="152"
                              width="36"
                              height="14"
                              rx="2"
                              fill="#1A2334"
                              stroke="#5E708B"
                              strokeWidth="1.2"
                            />
                            {[-10, -3, 3, 10].map((fx) => (
                              <line
                                key={fx}
                                x1={cx + fx}
                                y1="154"
                                x2={cx + fx}
                                y2="164"
                                stroke="#6F829E"
                                strokeWidth="1.2"
                                opacity="0.6"
                              />
                            ))}
                          </g>
                        </g>
                      );
                    })}
                  </g>

                  {/* Slotted brushed-stainless drip grate & clean counter edge */}
                  <g>
                    <rect x="0" y="472" width="1440" height="54" fill="url(#pg-df-drip)" />
                    <line x1="0" y1="472" x2="1440" y2="472" stroke="#7E91AB" strokeWidth="1.8" />
                    <rect x="28" y="481" width="1384" height="34" rx="3" fill="#212C40" />
                    {Array.from({ length: 44 }).map((_, i) => (
                      <rect
                        key={i}
                        x={40 + i * 31}
                        y="486"
                        width="20"
                        height="24"
                        rx="2"
                        fill="#CEDAE8"
                        opacity="0.9"
                      />
                    ))}
                    <rect x="0" y="526" width="1440" height="30" fill="url(#pg-df-counter)" />
                    <line x1="0" y1="526" x2="1440" y2="526" stroke="#FFFFFF" strokeWidth="2.4" />
                    <line x1="0" y1="528.5" x2="1440" y2="528.5" stroke="#96A8C0" strokeWidth="1" />
                  </g>

                  {/* HERO COLD FOUNTAIN GLASS (326 SVG units tall, clean air gap below chrome nozzle tip!) */}
                  <HeroFountainGlass
                    cx={DESKTOP_FRONT_CENTER}
                    rimY={196}
                    baseY={522}
                    rimRx={130}
                    baseRx={95}
                    nozzleTipY={166}
                    valve={activeFrontValve}
                    idPrefix="pg-dfg"
                  />
                </svg>

                {/* Accessible hit targets over the cropped left and right neighbor nozzles */}
                <div className="pg-hit-layer" role="group" aria-label="Choose a fountain nozzle">
                  <button
                    type="button"
                    className="pg-nozzle-hit pg-neighbor-hit"
                    aria-label={`Switch to ${leftNeighborValve.name}`}
                    style={{
                      left: "0%",
                      top: "2%",
                      width: "21%",
                      height: "52%",
                    }}
                    onClick={() => stepFront(-1)}
                  />
                  <button
                    type="button"
                    className="pg-nozzle-hit pg-neighbor-hit"
                    aria-label={`Switch to ${rightNeighborValve.name}`}
                    style={{
                      right: "0%",
                      top: "2%",
                      width: "21%",
                      height: "52%",
                    }}
                    onClick={() => stepFront(1)}
                  />
                </div>
                <span className="sr-only" aria-live="polite">
                  Pouring {activeFrontValve.name}.
                </span>
              </div>
            </div>

            {/* -------- PHONE FRONT CLOSE-UP (SEPARATE COMPOSITION: HERO NOZZLE + HUGE GLASS + CROPPED EDGES) -------- */}
            <div className="pg-counter-phone">
              <div className="pg-phone-canvas">
                <svg
                  className="pg-counter-svg"
                  viewBox="0 0 390 426"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="pg-pf-splash" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#C1CEDF" />
                      <stop offset="18%" stopColor="#E3ECF5" />
                      <stop offset="60%" stopColor="#F1F6FB" />
                      <stop offset="100%" stopColor="#BCCAD9" />
                    </linearGradient>
                    <linearGradient id="pg-pf-head" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#F6F9FD" />
                      <stop offset="12%" stopColor="#DAE3EF" />
                      <stop offset="86%" stopColor="#A9B8CD" />
                      <stop offset="100%" stopColor="#7C8EA6" />
                    </linearGradient>
                    <linearGradient id="pg-pf-chrome" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#4F5E73" />
                      <stop offset="20%" stopColor="#E1EAF5" />
                      <stop offset="38%" stopColor="#FFFFFF" />
                      <stop offset="64%" stopColor="#8595AC" />
                      <stop offset="100%" stopColor="#3B4759" />
                    </linearGradient>
                    <linearGradient id="pg-pf-paddle" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#1E293B" />
                      <stop offset="32%" stopColor="#3A4B64" />
                      <stop offset="100%" stopColor="#141C2B" />
                    </linearGradient>
                    <radialGradient id="pg-pf-wash" cx="50%" cy="46%" r="54%">
                      <stop offset="0%" stopColor={activeFrontValve.accent} stopOpacity="0.22" />
                      <stop offset="100%" stopColor={activeFrontValve.accent} stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  <rect x="0" y="0" width="390" height="404" fill="url(#pg-pf-splash)" />
                  <polygon points="34,104 148,104 82,400 0,400" fill="#FFFFFF" opacity="0.28" />
                  <polygon points="244,104 332,104 278,400 206,400" fill="#FFFFFF" opacity="0.18" />
                  <ellipse cx={PHONE_FRONT_CENTER} cy="272" rx="140" ry="140" fill="url(#pg-pf-wash)" />

                  {/* Continuous stainless head overhang */}
                  <rect x="0" y="0" width="390" height="84" fill="url(#pg-pf-head)" />
                  <line x1="0" y1="1.5" x2="390" y2="1.5" stroke="#FFFFFF" strokeWidth="2" />
                  <rect x="0" y="84" width="390" height="9" fill="#17253B" opacity="0.16" />

                  {/* Sliding valve rail (center hero + cropped neighbors running off left & right edges) */}
                  <g
                    className="pg-valve-rail"
                    style={{
                      transform: `translateX(${-railOffset * PHONE_FRONT_PITCH}px)`,
                    }}
                  >
                    {visibleSlots.map((slot) => {
                      const valve = COUNTER_VALVES[mod(slot, VALVE_COUNT)]!;
                      const cx = PHONE_FRONT_CENTER + slot * PHONE_FRONT_PITCH;
                      const isCenter = slot === railOffset;

                      return (
                        <g key={slot} opacity={isCenter ? 1 : 0.88}>
                          <line x1={cx - 94} y1="4" x2={cx - 94} y2="81" stroke="#7A8CA5" strokeWidth="1.2" opacity="0.55" />
                          <line x1={cx + 94} y1="4" x2={cx + 94} y2="81" stroke="#7A8CA5" strokeWidth="1.2" opacity="0.55" />

                          {/* Cup actuator paddle behind nozzle */}
                          <path
                            d={
                              isCenter
                                ? `M ${cx - 18} 108 L ${cx + 18} 108 L ${cx + 21} 248 Q ${cx} 256 ${cx - 21} 248 Z`
                                : `M ${cx - 20} 108 L ${cx + 20} 108 L ${cx + 24} 274 Q ${cx} 284 ${cx - 24} 274 Z`
                            }
                            fill="url(#pg-pf-paddle)"
                            stroke="#566984"
                            strokeWidth="1.2"
                            opacity={isCenter ? 0.5 : 0.92}
                          />

                          {/* Recessed bezel & satin enamel plate */}
                          <rect
                            x={cx - 84}
                            y="10"
                            width="168"
                            height="64"
                            rx="2"
                            fill="#1D2738"
                            stroke={isCenter ? "#425470" : "#6F819B"}
                            strokeWidth="1.4"
                          />
                          <rect x={cx - 78} y="15" width="156" height="54" rx="1.5" fill={valve.accent} />
                          <rect x={cx - 78} y="53" width="156" height="16" fill={valve.accentDark} opacity="0.46" />
                          <rect x={cx - 78} y="15" width="156" height="1.5" fill="#FFFFFF" opacity="0.3" />

                          {renderValveName(valve, cx, 42, "phone-front")}

                          {/* Chrome diffuser nozzle (ends cleanly at y=126 above the glass rim) */}
                          <rect x={cx - 26} y="80" width="52" height="13" rx="2" fill="url(#pg-pf-chrome)" stroke="#4C5B70" strokeWidth="1.1" />
                          <path
                            d={`M ${cx - 22} 93 L ${cx + 22} 93 L ${cx + 15} 116 L ${cx - 15} 116 Z`}
                            fill="url(#pg-pf-chrome)"
                            stroke="#47556A"
                            strokeWidth="1.1"
                          />
                          <rect x={cx - 12} y="116" width="24" height="10" rx="1.5" fill="#1A2334" stroke="#5E708B" strokeWidth="1" />
                        </g>
                      );
                    })}
                  </g>

                  {/* Slotted drip grate & clean stainless counter lip */}
                  <rect x="0" y="362" width="390" height="42" fill="#C7D3E2" />
                  <line x1="0" y1="362" x2="390" y2="362" stroke="#7E91AB" strokeWidth="1.5" />
                  <rect x="10" y="369" width="370" height="26" rx="2.5" fill="#212C40" />
                  {Array.from({ length: 15 }).map((_, i) => (
                    <rect key={i} x={18 + i * 24} y="373" width="16" height="18" rx="1.8" fill="#D2DDEC" opacity="0.9" />
                  ))}
                  <rect x="0" y="404" width="390" height="22" fill="#EBF1F8" />
                  <line x1="0" y1="404" x2="390" y2="404" stroke="#FFFFFF" strokeWidth="2" />

                  {/* Massive close-up cold soda glass on phone (clean air gap below chrome nozzle tip!) */}
                  <HeroFountainGlass
                    cx={PHONE_FRONT_CENTER}
                    rimY={152}
                    baseY={398}
                    rimRx={84}
                    baseRx={60}
                    nozzleTipY={126}
                    valve={activeFrontValve}
                    idPrefix="pg-pfg"
                  />
                </svg>

                {/* Accessible hit targets over cropped left and right neighbor nozzles */}
                <div className="pg-hit-layer" role="group" aria-label="Choose a fountain nozzle">
                  <button
                    type="button"
                    className="pg-nozzle-hit pg-neighbor-hit"
                    aria-label={`Switch to ${leftNeighborValve.name}`}
                    style={{
                      left: "0%",
                      top: "2%",
                      width: "24%",
                      height: "58%",
                    }}
                    onClick={() => stepFront(-1)}
                  />
                  <button
                    type="button"
                    className="pg-nozzle-hit pg-neighbor-hit"
                    aria-label={`Switch to ${rightNeighborValve.name}`}
                    style={{
                      right: "0%",
                      top: "2%",
                      width: "24%",
                      height: "58%",
                    }}
                    onClick={() => stepFront(1)}
                  />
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
                    <pattern id="pg-db-blocks" width="96" height="48" patternUnits="userSpaceOnUse">
                      <rect width="96" height="48" fill="#2A221C" />
                      <path d="M0 24 H96 M48 0 V24 M0 24 V48 M96 24 V48 M0 48 H96" stroke="#392F27" strokeWidth="1.5" />
                      <rect x="2" y="2" width="44" height="20" fill="#312821" opacity="0.7" />
                      <rect x="50" y="26" width="44" height="20" fill="#2E251F" opacity="0.65" />
                    </pattern>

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

                  <rect x="0" y="426" width="1440" height="64" fill="url(#pg-db-floor)" />
                  <rect x="0" y="422" width="1440" height="5" fill="#52473D" />

                  <rect x="34" y="14" width="1158" height="36" rx="4" fill="url(#pg-db-galv)" stroke="#495059" strokeWidth="1.4" />
                  <rect x="44" y="21" width="1138" height="22" rx="2" fill="#231D18" />

                  <rect x="48" y="84" width="1130" height="46" rx="3" fill="#342B24" stroke="#6E6053" strokeWidth="1.2" />

                  {COUNTER_VALVES.map((valve, idx) => {
                    const cx = DESKTOP_X[idx]!;
                    const isSelected = selectedId === valve.id;
                    return (
                      <g key={`pump-${valve.id}`}>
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

                  <g filter="url(#pg-db-shadow)">
                    <rect x="38" y="156" width="16" height="280" rx="1" fill="url(#pg-db-galv)" stroke="#434A52" strokeWidth="1.2" />
                    <rect x="1180" y="156" width="16" height="280" rx="1" fill="url(#pg-db-galv)" stroke="#434A52" strokeWidth="1.2" />
                    <polygon points="48,404 1186,404 1200,392 62,392" fill="#8C95A0" stroke="#4D545D" strokeWidth="1.1" />
                    <rect x="48" y="404" width="1138" height="14" fill="url(#pg-db-galv)" stroke="#424952" strokeWidth="1.2" />
                    <rect x="34" y="432" width="24" height="8" rx="2" fill="#17120E" />
                    <rect x="1176" y="432" width="24" height="8" rx="2" fill="#17120E" />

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
                          <polygon
                            points={`${bx + bw},${by} ${bx + bw + 14},${by - 14} ${bx + bw + 14},${by + bh - 14} ${bx + bw},${by + bh}`}
                            fill="url(#pg-db-kraft-side)"
                            stroke="#5C3B1A"
                            strokeWidth="1.1"
                          />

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

                          <rect x={bx + 8} y={by + 14} width={bw - 16} height="58" rx="2.5" fill={valve.accent} />
                          {renderValveName(valve, cx, by + 44, "desktop-behind")}

                          <rect x={bx + 18} y={by + 92} width="54" height="10" rx="5" fill="#6F4920" opacity="0.62" />

                          {/* Plain English format printed once on the box; no repeated drink name */}
                          {valve.isFiveGalBib ? (
                            <>
                              <text
                                x={bx + 16}
                                y={by + 130}
                                fill="#3D240B"
                                fontFamily="IBM Plex Sans, sans-serif"
                                fontWeight="700"
                                fontSize="14.5"
                              >
                                5-gallon
                              </text>
                              <text
                                x={bx + 16}
                                y={by + 148}
                                fill="#3D240B"
                                fontFamily="IBM Plex Sans, sans-serif"
                                fontWeight="700"
                                fontSize="14.5"
                              >
                                bag-in-box
                              </text>
                            </>
                          ) : (
                            <>
                              <text
                                x={bx + 16}
                                y={by + 130}
                                fill="#3D240B"
                                fontFamily="IBM Plex Sans, sans-serif"
                                fontWeight="700"
                                fontSize="14.5"
                              >
                                Fountain
                              </text>
                              <text
                                x={bx + 16}
                                y={by + 148}
                                fill="#3D240B"
                                fontFamily="IBM Plex Sans, sans-serif"
                                fontWeight="700"
                                fontSize="14.5"
                              >
                                beverage base
                              </text>
                            </>
                          )}

                          <circle cx={spoutX} cy={spoutY} r="17" fill="#543515" stroke="#855827" strokeWidth="1.4" />
                          <circle cx={spoutX} cy={spoutY} r="12" fill="#232830" stroke="#75808E" strokeWidth="1.2" />
                          <rect x={spoutX - 7} y={spoutY - 5} width="14" height="10" rx="2.5" fill="#12151B" stroke="#9AA5B4" strokeWidth="1" />
                          <circle cx={spoutX} cy={spoutY} r="3.5" fill={valve.hoseColor} />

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

                  {/* COMMERCIAL CO2 CYLINDER & BRASS REGULATOR */}
                  <g filter="url(#pg-db-shadow)">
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

                    <ellipse cx={DESKTOP_CO2_X} cy="436" rx="68" ry="12" fill="#100C09" opacity="0.75" />

                    <path
                      d={`M ${DESKTOP_CO2_X - 56} 214 Q ${DESKTOP_CO2_X - 56} 166 ${DESKTOP_CO2_X - 24} 156 L ${DESKTOP_CO2_X - 24} 142 L ${DESKTOP_CO2_X + 24} 142 L ${DESKTOP_CO2_X + 24} 156 Q ${DESKTOP_CO2_X + 56} 166 ${DESKTOP_CO2_X + 56} 214 L ${DESKTOP_CO2_X + 56} 426 Q ${DESKTOP_CO2_X + 56} 436 ${DESKTOP_CO2_X} 436 Q ${DESKTOP_CO2_X - 56} 436 ${DESKTOP_CO2_X - 56} 426 Z`}
                      fill="url(#pg-db-co2)"
                      stroke={isCo2Selected ? "#FFE2A6" : "#4E5763"}
                      strokeWidth={isCo2Selected ? 3.2 : 1.5}
                    />
                    <rect x={DESKTOP_CO2_X - 36} y="218" width="14" height="202" rx="7" fill="#FFFFFF" opacity="0.26" />

                    <rect x={DESKTOP_CO2_X - 26} y="132" width="52" height="12" rx="2" fill="url(#pg-db-brass)" stroke="#5E410E" strokeWidth="1.1" />
                    <rect x={DESKTOP_CO2_X - 10} y="106" width="20" height="28" rx="2" fill="url(#pg-db-brass)" stroke="#5E410E" strokeWidth="1.1" />
                    <rect x={DESKTOP_CO2_X - 32} y="92" width="64" height="15" rx="6" fill="#D11F26" stroke="#7A0F13" strokeWidth="1.2" />

                    <rect x={DESKTOP_CO2_X - 52} y="124" width="44" height="18" rx="3" fill="url(#pg-db-brass)" stroke="#5E410E" strokeWidth="1.1" />
                    <circle cx={DESKTOP_CO2_X - 66} cy="132" r="20" fill="url(#pg-db-brass)" stroke="#5E410E" strokeWidth="1.3" />
                    <circle cx={DESKTOP_CO2_X - 66} cy="132" r="15" fill="#FDFCF8" stroke="#363B42" strokeWidth="1" />
                    <path d={`M ${DESKTOP_CO2_X - 60} 121 A 11 11 0 0 1 ${DESKTOP_CO2_X - 54} 135`} fill="none" stroke="#D11F26" strokeWidth="2.8" />
                    <line x1={DESKTOP_CO2_X - 66} y1="132" x2={DESKTOP_CO2_X - 59} y2="124" stroke="#1A1D24" strokeWidth="2" strokeLinecap="round" />
                    <circle cx={DESKTOP_CO2_X - 66} cy="132" r="2.5" fill="#D11F26" />

                    <circle cx={DESKTOP_CO2_X - 34} cy="102" r="17" fill="url(#pg-db-brass)" stroke="#5E410E" strokeWidth="1.2" />
                    <circle cx={DESKTOP_CO2_X - 34} cy="102" r="12.5" fill="#FDFCF8" stroke="#363B42" strokeWidth="0.9" />
                    <line x1={DESKTOP_CO2_X - 34} y1="102" x2={DESKTOP_CO2_X - 27} y2="97" stroke="#1A1D24" strokeWidth="1.8" strokeLinecap="round" />

                    <path d={`M ${DESKTOP_CO2_X - 60} 288 Q ${DESKTOP_CO2_X} 304 ${DESKTOP_CO2_X + 60} 288`} fill="none" stroke="#1C1814" strokeWidth="8" strokeLinecap="round" />
                    <path d={`M ${DESKTOP_CO2_X - 60} 288 Q ${DESKTOP_CO2_X} 304 ${DESKTOP_CO2_X + 60} 288`} fill="none" stroke="#C4CDD8" strokeWidth="4.2" strokeDasharray="6 4" strokeLinecap="round" />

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
                      y="360"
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
                      fontSize="13.5"
                    >
                      Fountain gas
                    </text>
                  </g>
                </svg>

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

                  <rect x="8" y="8" width="374" height="22" rx="3" fill="url(#pg-pb-galv)" stroke="#444C56" strokeWidth="1" />
                  <rect x="14" y="13" width="362" height="12" rx="2" fill="#231D18" />

                  <rect x="6" y="88" width="10" height="192" fill="url(#pg-pb-galv)" />
                  <rect x="374" y="88" width="10" height="192" fill="url(#pg-pb-galv)" />
                  <rect x="12" y="268" width="366" height="12" fill="url(#pg-pb-galv)" stroke="#424952" strokeWidth="1" />

                  {PHONE_VALVES.map((valve, idx) => {
                    const cx = PHONE_BEHIND_X[idx]!;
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
                        <rect x={cx - 18} y="14" width="36" height="18" rx="2" fill={isSelected ? valve.accent : "#3B322A"} stroke={isSelected ? "#FFE2A6" : "#7E7164"} strokeWidth="1.2" />
                        <rect x={cx - 22} y="48" width="44" height="25" rx="4" fill="#2E2620" stroke={isSelected ? "#FFE2A6" : "#786D62"} strokeWidth={isSelected ? 1.8 : 1} />
                        <circle cx={cx} cy="60.5" r="6.8" fill="#1C1612" stroke={valve.hoseColor} strokeWidth="2.2" />

                        <polygon points={`${bx},${by} ${bx + 8},${by - 9} ${bx + bw + 8},${by - 9} ${bx + bw},${by}`} fill="#E6C392" stroke="#6E4922" strokeWidth="0.9" />
                        <polygon points={`${bx + bw},${by} ${bx + bw + 8},${by - 9} ${bx + bw + 8},${by + bh - 9} ${bx + bw},${by + bh}`} fill="#875B2B" stroke="#5A3A19" strokeWidth="0.9" />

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
                        {renderValveName(valve, cx, by + 34, "phone-behind")}
                        <rect x={bx + 14} y={by + 68} width="38" height="7" rx="3.5" fill="#6E4820" opacity="0.58" />

                        {/* Plain English format printed once; no repeated drink name */}
                        <text
                          x={bx + 12}
                          y={by + 97}
                          fill="#3D240B"
                          fontFamily="IBM Plex Sans, sans-serif"
                          fontWeight="700"
                          fontSize="12"
                        >
                          5-gallon
                        </text>
                        <text
                          x={bx + 12}
                          y={by + 112}
                          fill="#3D240B"
                          fontFamily="IBM Plex Sans, sans-serif"
                          fontWeight="700"
                          fontSize="12"
                        >
                          bag-in-box
                        </text>

                        <circle cx={spoutX} cy={spoutY} r="12" fill="#523314" stroke="#855827" strokeWidth="1" />
                        <circle cx={spoutX} cy={spoutY} r="8" fill="#1F242C" />
                        <circle cx={spoutX} cy={spoutY} r="2.8" fill={valve.hoseColor} />

                        <path d={hoseD} fill="none" stroke="#18120E" strokeWidth={isSelected ? 7.5 : 5} strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
                        <path d={hoseD} fill="none" stroke={valve.hoseColor} strokeWidth={isSelected ? 4.8 : 3.2} strokeLinecap="round" strokeLinejoin="round" />
                        <path d={hoseD} fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity={isSelected ? 0.88 : 0.3} className={isSelected ? "pg-flow-dash" : undefined} />
                      </g>
                    );
                  })}
                </svg>

                <div className="pg-hit-layer" role="group" aria-label="Select a 5-gallon syrup box behind the counter">
                  {PHONE_VALVES.map((valve, idx) => {
                    const cx = PHONE_BEHIND_X[idx]!;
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

              {showPhoneFountainLink && (
                <div className="pg-phone-behind-more">
                  <Link to="/pepsi-guam/fountain">
                    All 8 fountain syrups, bases &amp; CO2 →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
