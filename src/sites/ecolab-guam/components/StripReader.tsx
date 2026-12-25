import { useId } from "react";
import {
  BRANCH,
  LABEL_AUTHORITY_LINE,
  SANITIZER_SPECS,
  type SanitizerMode,
  type StripReading,
} from "../data";

export interface AskPayload {
  title: string;
  about: [label: string, value: string][];
  question: string;
}

interface StripReaderProps {
  mode: SanitizerMode;
  readingIndex: number;
  onReadingChange: (index: number) => void;
  onAsk: (payload: AskPayload) => void;
}

export function StripReader({ mode, readingIndex, onReadingChange, onAsk }: StripReaderProps) {
  const sliderId = useId();
  const spec = SANITIZER_SPECS[mode];
  const safeIndex = Math.min(Math.max(readingIndex, 0), spec.readings.length - 1);
  const reading: StripReading = spec.readings[safeIndex] ?? spec.readings[0]!;
  const isOut = reading.status === "out-low" || reading.status === "out-high";

  // SVG coordinate space aligned edge-to-edge with the swatch grid below (0..640)
  const count = spec.readings.length;
  const trackLeft = 8;
  const trackWidth = 624;
  const stepWidth = trackWidth / count;
  const markerX = trackLeft + stepWidth * (safeIndex + 0.5);

  const inRangeStartIdx = 2;
  const inRangeEndIdx = mode === "chlorine" ? 4 : 5;
  const bracketX1 = trackLeft + stepWidth * inRangeStartIdx + 3;
  const bracketX2 = trackLeft + stepWidth * (inRangeEndIdx + 1) - 3;
  const bracketMid = (bracketX1 + bracketX2) / 2;

  // Center the slider endpoints directly beneath the first and last swatch centers
  const sliderInsetPercent = (100 / (count * 2)).toFixed(3);

  function openProductAsk() {
    onAsk({
      title: `Ask Ecolab Guam about ${spec.productName}`,
      about: [
        ["Product", spec.productName],
        ["EPA Reg. No.", spec.epaRegNo.replace(/^EPA Reg\. No\.\s*/i, "")],
        ["Pack / Code", spec.packCode],
        ["Strip reading", `${reading.ppmLabel} (${spec.stationLabel})`],
      ],
      question: isOut
        ? `Our ${spec.stationLabel.toLowerCase()} test strip read ${reading.ppmLabel} (${spec.chemistryLabel}). Is ${spec.productName} stocked at Harmon, and can a Guam technician check our dispensing setup?`
        : `Is ${spec.productName} (${spec.packCode}) stocked locally at the Harmon branch for delivery or pickup on Guam?`,
    });
  }

  return (
    <div className="eg-strip-panel" aria-label="Sanitizer test strip reader">
      <div className="eg-strip-panel-top">
        <div style={{ minWidth: 0 }}>
          <strong style={{ fontSize: "0.95rem", color: "var(--eg-navy)", display: "block", lineHeight: 1.25 }}>
            {spec.productName}
          </strong>
          <span
            className="eg-mono"
            style={{
              display: "block",
              fontSize: "0.75rem",
              color: "var(--eg-muted)",
              marginTop: "2px",
            }}
          >
            {spec.epaRegNo} · {spec.activeIngredientOrType}
          </span>
        </div>
        <span
          className="eg-mono"
          style={{
            fontSize: "0.75rem",
            color: "var(--eg-navy)",
            borderLeft: `3px solid ${mode === "chlorine" ? "#006BD3" : "#C81E2B"}`,
            paddingLeft: "8px",
            lineHeight: 1.3,
          }}
        >
          {mode === "chlorine" ? "50–200 ppm · target 100" : "150–400 / 200–400 ppm · 1 min"}
        </span>
      </div>

      <div className="eg-strip-stage">
        {/* Drawn physical paper test strip + clean non-overlapping calibration rail */}
        <svg
          viewBox="0 0 640 166"
          role="img"
          aria-label={`Drawn ${spec.chemistryLabel} test strip showing pad matched to ${reading.ppmLabel} on the vial color scale`}
          style={{ width: "100%", height: "auto", display: "block", overflow: "visible" }}
        >
          <defs>
            <linearGradient id={`strip-paper-${mode}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="65%" stopColor="#FAF8F2" />
              <stop offset="100%" stopColor="#E9E4D6" />
            </linearGradient>
            <linearGradient id={`pad-wet-${mode}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
              <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.02" />
              <stop offset="100%" stopColor="#0A2240" stopOpacity="0.18" />
            </linearGradient>
            <pattern id={`paper-grain-${mode}`} width="6" height="6" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="0.6" fill="#0A2240" fillOpacity="0.07" />
              <circle cx="4.5" cy="4.5" r="0.6" fill="#FFFFFF" fillOpacity="0.16" />
            </pattern>
            <filter id={`strip-shadow-${mode}`} x="-4%" y="-18%" width="108%" height="158%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#0A2240" floodOpacity="0.15" />
            </filter>
          </defs>

          {/* Calibrated lab bench background */}
          <rect x="0" y="0" width="640" height="104" rx="3" fill="#FFFFFF" stroke="#D3DCE6" strokeWidth="1" />
          {[64, 128, 192, 256, 320, 384, 448, 512, 576].map((gx) => (
            <line key={gx} x1={gx} y1="0" x2={gx} y2="104" stroke="#F1F5F9" strokeWidth="1" />
          ))}
          <line x1="0" y1="52" x2="640" y2="52" stroke="#F1F5F9" strokeWidth="1" />

          {/* Physical plastic/cellulose test strip */}
          <g filter={`url(#strip-shadow-${mode})`}>
            <path
              d="M 22 18 L 602 18 Q 618 18 618 34 L 618 70 Q 618 86 602 86 L 22 86 Q 16 86 16 80 L 16 24 Q 16 18 22 18 Z"
              fill={`url(#strip-paper-${mode})`}
              stroke="#AEBCCE"
              strokeWidth="1.3"
            />
            {/* Top specular rim highlight */}
            <line x1="22" y1="20" x2="602" y2="20" stroke="#FFFFFF" strokeWidth="1.6" strokeOpacity="0.9" />

            {/* Tactile grip ribs on the left handle */}
            {[36, 44, 52, 60, 68].map((x) => (
              <line key={x} x1={x} y1="29" x2={x} y2="75" stroke="#CBD5E1" strokeWidth="1.5" strokeLinecap="round" />
            ))}

            {/* Printed specification stamp on strip handle */}
            <text
              x="88"
              y="44"
              fill="#42546A"
              fontSize="12"
              fontFamily="IBM Plex Mono, monospace"
              letterSpacing="0.06em"
            >
              {mode === "chlorine" ? "LOW-TEMP RINSE · CHLORINE" : "3RD SINK / SURFACE · QUAT"}
            </text>
            <text
              x="88"
              y="64"
              fill="#0A2240"
              fontSize="14"
              fontWeight="600"
              fontFamily="IBM Plex Mono, monospace"
            >
              {spec.epaRegNo}
            </text>

            {/* Calibrated millimeter graduation marks along lower edge */}
            {Array.from({ length: 28 }).map((_, i) => {
              const tx = 88 + i * 14;
              const tall = i % 5 === 0;
              return (
                <line
                  key={tx}
                  x1={tx}
                  y1={tall ? 76 : 80}
                  x2={tx}
                  y2="85"
                  stroke="#9FB0C4"
                  strokeWidth="1.1"
                />
              );
            })}

            {/* Dip line dashed indicator */}
            <line x1="484" y1="22" x2="484" y2="82" stroke="#9FB0C4" strokeWidth="1.1" strokeDasharray="3 2.5" />

            {/* Dipped cellulose reagent pad */}
            <rect
              x="496"
              y="24"
              width="110"
              height="56"
              rx="3"
              fill={reading.padHex}
              stroke="#0A2240"
              strokeOpacity="0.28"
              strokeWidth="1.1"
            />
            <rect x="496" y="24" width="110" height="56" rx="3" fill={`url(#paper-grain-${mode})`} />
            <rect x="496" y="24" width="110" height="56" rx="3" fill={`url(#pad-wet-${mode})`} />
            <rect
              x="501"
              y="29"
              width="100"
              height="46"
              rx="2"
              fill="none"
              stroke={reading.padTextDark ? "#0A2240" : "#FFFFFF"}
              strokeOpacity="0.24"
              strokeWidth="1"
            />

            {/* Crisp reading printed over reagent pad */}
            <text
              x="551"
              y="55"
              textAnchor="middle"
              fill={reading.padTextDark ? "#0A2240" : "#FFFFFF"}
              fontSize="18"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
            >
              {reading.shortLabel}
            </text>
            <text
              x="551"
              y="69"
              textAnchor="middle"
              fill={reading.padTextDark ? "#42546A" : "#E2EEFA"}
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
              letterSpacing="0.1em"
            >
              PPM
            </text>
          </g>

          {/* Clean range caption ABOVE the rail — razor sharp on phone */}
          <text
            x={trackLeft + stepWidth}
            y="122"
            textAnchor="middle"
            fill="#9E1420"
            fontSize="10.5"
            fontWeight="600"
            fontFamily="IBM Plex Mono, monospace"
          >
            LOW
          </text>
          <text
            x={bracketMid}
            y="122"
            textAnchor="middle"
            fill="#0054A8"
            fontSize="11.5"
            fontWeight="600"
            fontFamily="IBM Plex Mono, monospace"
          >
            {mode === "chlorine"
              ? "LABEL RANGE · 50–200 PPM (TARGET 100)"
              : "LABEL RANGE · 150–400 PPM (BROAD 200–400)"}
          </text>
          <text
            x={trackLeft + trackWidth - stepWidth / 2}
            y="122"
            textAnchor="middle"
            fill="#9E1420"
            fontSize="10.5"
            fontWeight="600"
            fontFamily="IBM Plex Mono, monospace"
          >
            HIGH
          </text>

          {/* Calibration rail */}
          <line x1={trackLeft} y1="136" x2={trackLeft + trackWidth} y2="136" stroke="#C6D2E0" strokeWidth="2" />

          {/* Highlighted label-range bracket along the rail */}
          <rect
            x={bracketX1}
            y="131"
            width={bracketX2 - bracketX1}
            height="10"
            rx="2"
            fill="#006BD3"
            fillOpacity="0.18"
            stroke="#006BD3"
            strokeWidth="1.3"
          />

          {/* Active position marker pointing cleanly down to selected swatch */}
          <g key={mode} style={{ transform: `translateX(${markerX}px)`, transition: "transform 100ms ease-out" }}>
            <circle cx="0" cy="136" r="6" fill={reading.padHex} stroke={isOut ? "#C81E2B" : "#0A2240"} strokeWidth="2" />
            <polygon points="-7,162 7,162 0,151" fill={isOut ? "#C81E2B" : "#0A2240"} />
          </g>
        </svg>

        {/* Tappable vial color swatches */}
        <div
          className="eg-swatches"
          style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
          role="group"
          aria-label={`Select ${spec.chemistryLabel} strip color reading`}
        >
          {spec.readings.map((item, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={item.id}
                type="button"
                className="eg-swatch-btn"
                aria-pressed={active}
                onClick={() => onReadingChange(idx)}
              >
                <span className="eg-swatch-color" style={{ background: item.swatchHex }} aria-hidden="true" />
                <span className="eg-swatch-ppm">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Synchronized slider geometrically aligned to swatch centers */}
        <div
          className="eg-range-slider-wrap"
          style={{ paddingInline: `calc(${sliderInsetPercent}% - 8px)` }}
        >
          <label htmlFor={sliderId} className="eg-sr-only">
            Slide {spec.chemistryLabel} reading across ppm scale
          </label>
          <input
            id={sliderId}
            type="range"
            className="eg-range-slider"
            min={0}
            max={count - 1}
            step={1}
            value={safeIndex}
            aria-valuetext={`${reading.ppmLabel}, ${reading.statusHeading}`}
            onChange={(e) => onReadingChange(Number(e.target.value))}
          />
        </div>
      </div>

      {/* Live readout & plain label guidance */}
      <div className={`eg-readout ${isOut ? "eg-readout-out" : ""}`} aria-live="polite">
        <div className="eg-readout-head">
          <span className="eg-readout-ppm eg-mono">{reading.ppmLabel}</span>
          <span className="eg-readout-status">{reading.statusHeading}</span>
        </div>

        <p className="eg-readout-body">{reading.labelVerdict}</p>
        <p className="eg-readout-action">{reading.actionLine}</p>

        <div className="eg-readout-cta">
          {isOut ? (
            <>
              <a className="eg-btn eg-btn-navy" href={BRANCH.phoneHref}>
                Call Guam office {BRANCH.phoneDisplay}
              </a>
              <button type="button" className="eg-btn eg-btn-outline" onClick={openProductAsk}>
                Ask Harmon branch
              </button>
            </>
          ) : (
            <>
              <button type="button" className="eg-btn eg-btn-primary" onClick={openProductAsk}>
                Ask Guam branch about this product
              </button>
              <a className="eg-btn eg-btn-outline" href={BRANCH.phoneHref}>
                Call {BRANCH.phoneDisplay}
              </a>
            </>
          )}
        </div>

        <p className="eg-authority-note">{LABEL_AUTHORITY_LINE}</p>
      </div>
    </div>
  );
}
