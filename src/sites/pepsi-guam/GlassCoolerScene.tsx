import { useState } from "react";
import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { COOLER_HIGHLIGHTS, PRODUCTS, type ProductLine } from "./data";

interface GlassCoolerSceneProps {
  onAskProduct: (product: ProductLine) => void;
}

type CoolerShelf = "bottles" | "cans" | "gatorade";

const SHELF_META: Record<CoolerShelf, { label: string; rangeQuery: string }> = {
  bottles: { label: "20 oz bottles", rangeQuery: "/pepsi-guam/range?group=cooler" },
  cans: { label: "12 oz cans", rangeQuery: "/pepsi-guam/range?group=cooler" },
  gatorade: { label: "Gatorade", rangeQuery: "/pepsi-guam/range?group=gatorade" },
};

/** Simple, correct 20 oz PET bottle: cap, smooth rounded shoulders, plain label band, cylindrical shading, one highlight. */
function CoolerBottle({
  x,
  shelfY,
  body,
  cap,
  band,
  bandEdge,
  back = false,
}: {
  x: number;
  shelfY: number;
  body: string;
  cap: string;
  band: string;
  bandEdge?: string;
  back?: boolean;
}) {
  const w = 31;
  const h = 92;
  const y = shelfY - h;
  return (
    <g opacity={back ? 0.28 : 1}>
      <rect x={x + 10} y={y} width="11" height="7.5" rx="1.8" fill={cap} />
      <rect x={x + 9} y={y + 7.5} width="13" height="2.4" rx="1" fill={cap} opacity="0.82" />
      <path
        d={`M ${x + 11} ${y + 9.5} L ${x + 20} ${y + 9.5} C ${x + 21} ${y + 18}, ${x + w} ${y + 22}, ${x + w} ${y + 35} L ${x + w} ${shelfY - 4} C ${x + w} ${shelfY}, ${x + w - 4} ${shelfY}, ${x + w * 0.5} ${shelfY} C ${x + 4} ${shelfY}, ${x} ${shelfY}, ${x} ${shelfY - 4} L ${x} ${y + 35} C ${x} ${y + 22}, ${x + 10} ${y + 18}, ${x + 11} ${y + 9.5} Z`}
        fill={body}
      />
      <rect x={x + 0.5} y={y + 44} width={w - 1} height="26" fill={band} />
      {bandEdge && (
        <>
          <rect x={x + 0.5} y={y + 44} width={w - 1} height="2.2" fill={bandEdge} />
          <rect x={x + 0.5} y={y + 67.8} width={w - 1} height="2.2" fill={bandEdge} />
        </>
      )}
      {!back && (
        <>
          {/* Cylindrical side edge shading */}
          <path
            d={`M ${x + 11} ${y + 9.5} L ${x + 20} ${y + 9.5} C ${x + 21} ${y + 18}, ${x + w} ${y + 22}, ${x + w} ${y + 35} L ${x + w} ${shelfY - 4} C ${x + w} ${shelfY}, ${x + w - 4} ${shelfY}, ${x + w * 0.5} ${shelfY} C ${x + 4} ${shelfY}, ${x} ${shelfY}, ${x} ${shelfY - 4} L ${x} ${y + 35} C ${x} ${y + 22}, ${x + 10} ${y + 18}, ${x + 11} ${y + 9.5} Z`}
            fill="url(#pg-c-cyl)"
          />
          {/* One clean vertical highlight */}
          <path
            d={`M ${x + 7.2} ${y + 30} L ${x + 7.2} ${shelfY - 7}`}
            stroke="#FFFFFF"
            strokeOpacity="0.52"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      )}
    </g>
  );
}

/** Simple, correct 12 oz aluminum can: tapered silver rim, cylinder, plain label band, cylindrical shading, one highlight. */
function CoolerCan({
  x,
  shelfY,
  body,
  band,
  back = false,
}: {
  x: number;
  shelfY: number;
  body: string;
  band: string;
  back?: boolean;
}) {
  const w = 28;
  const h = 64;
  const y = shelfY - h;
  return (
    <g opacity={back ? 0.28 : 1}>
      <path
        d={`M ${x + 3.5} ${y + 2.5} L ${x + w - 3.5} ${y + 2.5} L ${x + w} ${y + 8} L ${x} ${y + 8} Z`}
        fill="#DCE4EE"
        stroke="#8899B0"
        strokeWidth="0.7"
      />
      <rect x={x + 3} y={y} width={w - 6} height="3" rx="1.2" fill="#F4F8FC" stroke="#7E8FA6" strokeWidth="0.6" />
      <rect x={x} y={y + 7.5} width={w} height={h - 7.5} rx="2" fill={body} />
      <rect x={x + 0.5} y={y + 22} width={w - 1} height="22" fill={band} />
      {!back && (
        <>
          <rect x={x} y={y + 7.5} width={w} height={h - 7.5} rx="2" fill="url(#pg-c-cyl)" />
          <line
            x1={x + 6.5}
            y1={y + 11}
            x2={x + 6.5}
            y2={shelfY - 5}
            stroke="#FFFFFF"
            strokeOpacity="0.5"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </>
      )}
    </g>
  );
}

/** Wide-mouth sports bottle with smooth rounded shoulders, plain label band, rich saturated color, one highlight. */
function CoolerSportsBottle({
  x,
  shelfY,
  body,
  cap,
  band,
  back = false,
}: {
  x: number;
  shelfY: number;
  body: string;
  cap: string;
  band: string;
  back?: boolean;
}) {
  const w = 31;
  const h = 88;
  const y = shelfY - h;
  return (
    <g opacity={back ? 0.28 : 1}>
      <rect x={x + 7.5} y={y} width="16" height="9" rx="2" fill={cap} />
      <rect x={x + 7} y={y + 9} width="17" height="2.4" rx="1" fill={cap} opacity="0.82" />
      <path
        d={`M ${x + 8.5} ${y + 11} L ${x + 22.5} ${y + 11} C ${x + 24} ${y + 19}, ${x + w} ${y + 23}, ${x + w} ${y + 36} C ${x + w} ${y + 46}, ${x + w - 2} ${y + 52}, ${x + w - 2} ${y + 57} C ${x + w - 2} ${y + 63}, ${x + w} ${y + 68}, ${x + w} ${y + 82} C ${x + w} ${shelfY}, ${x + w - 4} ${shelfY}, ${x + w * 0.5} ${shelfY} C ${x + 4} ${shelfY}, ${x} ${shelfY}, ${x} ${y + 82} C ${x} ${y + 68}, ${x + 2} ${y + 63}, ${x + 2} ${y + 57} C ${x + 2} ${y + 52}, ${x} ${y + 46}, ${x} ${y + 36} C ${x} ${y + 23}, ${x + 7} ${y + 19}, ${x + 8.5} ${y + 11} Z`}
        fill={body}
      />
      <rect x={x + 1.4} y={y + 44} width={w - 2.8} height="22" fill={band} />
      {!back && (
        <>
          <path
            d={`M ${x + 8.5} ${y + 11} L ${x + 22.5} ${y + 11} C ${x + 24} ${y + 19}, ${x + w} ${y + 23}, ${x + w} ${y + 36} C ${x + w} ${y + 46}, ${x + w - 2} ${y + 52}, ${x + w - 2} ${y + 57} C ${x + w - 2} ${y + 63}, ${x + w} ${y + 68}, ${x + w} ${y + 82} C ${x + w} ${shelfY}, ${x + w - 4} ${shelfY}, ${x + w * 0.5} ${shelfY} C ${x + 4} ${shelfY}, ${x} ${shelfY}, ${x} ${y + 82} C ${x} ${y + 68}, ${x + 2} ${y + 63}, ${x + 2} ${y + 57} C ${x + 2} ${y + 52}, ${x} ${y + 46}, ${x} ${y + 36} C ${x} ${y + 23}, ${x + 7} ${y + 19}, ${x + 8.5} ${y + 11} Z`}
            fill="url(#pg-c-cyl)"
          />
          <path
            d={`M ${x + 7.2} ${y + 30} L ${x + 7.2} ${shelfY - 7}`}
            stroke="#FFFFFF"
            strokeOpacity="0.52"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      )}
    </g>
  );
}

const SHELF_1_BOTTLES = [
  { body: "#0F3080", cap: "#0F3080", band: "#1E56CC", bandEdge: "#6EA3F7" },
  { body: "#0F3080", cap: "#0F3080", band: "#1E56CC", bandEdge: "#6EA3F7" },
  { body: "#0F3080", cap: "#0F3080", band: "#1E56CC", bandEdge: "#6EA3F7" },
  { body: "#5E2708", cap: "#EFE4D0", band: "#F3E6CE", bandEdge: "#8C4212" },
  { body: "#5E2708", cap: "#EFE4D0", band: "#F3E6CE", bandEdge: "#8C4212" },
  { body: "#5E2708", cap: "#EFE4D0", band: "#F3E6CE", bandEdge: "#8C4212" },
  { body: "#097D70", cap: "#104A44", band: "#15B39E", bandEdge: "#073E38" },
  { body: "#097D70", cap: "#104A44", band: "#15B39E", bandEdge: "#073E38" },
  { body: "#097D70", cap: "#104A44", band: "#15B39E", bandEdge: "#073E38" },
];

const SHELF_2_CANS = [
  { body: "#7D1027", band: "#EFEFF2" },
  { body: "#7D1027", band: "#EFEFF2" },
  { body: "#7D1027", band: "#EFEFF2" },
  { body: "#C9171F", band: "#940E14" },
  { body: "#C9171F", band: "#940E14" },
  { body: "#C9171F", band: "#940E14" },
  { body: "#821B4D", band: "#D44880" },
  { body: "#821B4D", band: "#D44880" },
  { body: "#CC5314", band: "#F59C3D" },
  { body: "#CC5314", band: "#F59C3D" },
];

const SHELF_3_SPORTS = [
  { body: "#0066CC", cap: "#E6600C", band: "#FFFFFF" }, // Cool Blue
  { body: "#0066CC", cap: "#E6600C", band: "#FFFFFF" }, // Cool Blue
  { body: "#CC1426", cap: "#E6600C", band: "#FFFFFF" }, // Fruit Punch
  { body: "#CC1426", cap: "#E6600C", band: "#FFFFFF" }, // Fruit Punch
  { body: "#7FA800", cap: "#E6600C", band: "#FFFFFF" }, // Lemon-Lime
  { body: "#E35E08", cap: "#E6600C", band: "#FFFFFF" }, // Orange
  { body: "#198BD1", cap: "#E6600C", band: "#E6F6FF" }, // Glacier Freeze
  { body: "#D42A4E", cap: "#E6600C", band: "#FFE8ED" }, // Glacier Cherry
  { body: "#263448", cap: "#18202C", band: "#E6600C" }, // Zero
];

const SHELF_4_HARMON = [
  { body: "#BD1324", cap: "#FFFFFF", band: "#F7ECEE", bandEdge: "#8F0D1B" },
  { body: "#BD1324", cap: "#FFFFFF", band: "#F7ECEE", bandEdge: "#8F0D1B" },
  { body: "#BD1324", cap: "#FFFFFF", band: "#F7ECEE", bandEdge: "#8F0D1B" },
  { body: "#A64F0E", cap: "#C42525", band: "#FAEDCE", bandEdge: "#C42525" },
  { body: "#A64F0E", cap: "#C42525", band: "#FAEDCE", bandEdge: "#C42525" },
  { body: "#A64F0E", cap: "#C42525", band: "#FAEDCE", bandEdge: "#C42525" },
  { body: "#7CB9E8", cap: "#174EA6", band: "#174EA6", bandEdge: "#AED9FA" },
  { body: "#7CB9E8", cap: "#174EA6", band: "#174EA6", bandEdge: "#AED9FA" },
  { body: "#7CB9E8", cap: "#174EA6", band: "#174EA6", bandEdge: "#AED9FA" },
];

export function GlassCoolerScene({ onAskProduct }: GlassCoolerSceneProps) {
  const [activeShelf, setActiveShelf] = useState<CoolerShelf | null>(null);

  return (
    <section className="pg-cooler-section" aria-labelledby="pg-cooler-heading">
      <div className="pg-wrap pg-cooler-stage">
        {/* Left: Tall commercial reach-in glass-door beverage cooler (aligned with heading, taller than text) */}
        <div className="pg-cooler-art-wrap">
          <svg
            className="pg-cooler-svg"
            viewBox="0 0 420 630"
            role="img"
            aria-label="Commercial glass-door beverage cooler stocked full with 20 oz bottles, 12 oz cans, Gatorade, and Harmon-bottled drinks"
          >
            <defs>
              <linearGradient id="pg-c-frame" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#1A2230" />
                <stop offset="14%" stopColor="#323F54" />
                <stop offset="50%" stopColor="#212B3B" />
                <stop offset="86%" stopColor="#354359" />
                <stop offset="100%" stopColor="#141B27" />
              </linearGradient>

              <linearGradient id="pg-c-door-rim" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#8898AE" />
                <stop offset="20%" stopColor="#EBF2FA" />
                <stop offset="54%" stopColor="#B6C4D6" />
                <stop offset="84%" stopColor="#F2F7FC" />
                <stop offset="100%" stopColor="#728299" />
              </linearGradient>

              {/* Cool crisp interior depth so rich bottle & can colors stand out clearly */}
              <linearGradient id="pg-c-interior" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#E6F0FA" />
                <stop offset="50%" stopColor="#D3E4F4" />
                <stop offset="100%" stopColor="#BDD4E9" />
              </linearGradient>

              <linearGradient id="pg-c-chrome" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#5D6D84" />
                <stop offset="34%" stopColor="#FFFFFF" />
                <stop offset="72%" stopColor="#94A4BA" />
                <stop offset="100%" stopColor="#465469" />
              </linearGradient>

              {/* Slight, subtle glass door reflection (does not wash out drinks behind it) */}
              <linearGradient id="pg-c-glass-ref" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
                <stop offset="34%" stopColor="#FFFFFF" stopOpacity="0.06" />
                <stop offset="38%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="74%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.1" />
              </linearGradient>

              {/* Subtle cylindrical volume shading applied over bottles & cans */}
              <linearGradient id="pg-c-cyl" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0E1729" stopOpacity="0.26" />
                <stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.14" />
                <stop offset="68%" stopColor="#0E1729" stopOpacity="0.04" />
                <stop offset="100%" stopColor="#0E1729" stopOpacity="0.34" />
              </linearGradient>

              <filter id="pg-c-shadow" x="-10%" y="-5%" width="120%" height="112%">
                <feDropShadow dx="0" dy="14" stdDeviation="11" floodColor="#101C33" floodOpacity="0.22" />
              </filter>

              <clipPath id="pg-c-pane-clip">
                <rect x="52" y="80" width="316" height="446" rx="2.5" />
              </clipPath>
            </defs>

            {/* Ground shadow */}
            <ellipse cx="210" cy="614" rx="180" ry="11" fill="#101C33" opacity="0.22" />

            <g filter="url(#pg-c-shadow)">
              {/* Outer matte charcoal cabinet */}
              <rect x="20" y="6" width="380" height="602" rx="10" fill="url(#pg-c-frame)" />

              {/* Clean dark chiller header fascia (no 3-stripe mark) */}
              <rect x="36" y="20" width="348" height="34" rx="4" fill="#12213F" />
              <rect x="40" y="24" width="340" height="26" rx="2.5" fill="#1A3673" />
              <rect x="40" y="24" width="340" height="8" rx="2" fill="#FFFFFF" opacity="0.14" />
              {/* Subtle cold temperature readout */}
              <rect x="322" y="29" width="46" height="16" rx="2" fill="#0B1324" />
              <circle cx="332" cy="37" r="2.6" fill="#52C4FF" />
              <rect x="340" y="34" width="20" height="6" rx="1.5" fill="#9FD8FF" opacity="0.78" />

              {/* Brushed aluminum door frame */}
              <rect x="36" y="64" width="348" height="478" rx="5" fill="url(#pg-c-door-rim)" stroke="#5B6B82" strokeWidth="1.2" />

              {/* Illuminated interior */}
              <rect x="52" y="80" width="316" height="446" rx="2.5" fill="url(#pg-c-interior)" />
              {/* Subtle interior recessed side & top depth shadows */}
              <rect x="52" y="80" width="316" height="10" fill="#14233B" opacity="0.14" />
              <rect x="52" y="80" width="12" height="446" fill="#14233B" opacity="0.12" />
              <rect x="356" y="80" width="12" height="446" fill="#14233B" opacity="0.12" />
              {/* Side LED strips */}
              <rect x="53" y="84" width="3.5" height="438" rx="1.5" fill="#FFFFFF" opacity="0.9" />
              <rect x="363.5" y="84" width="3.5" height="438" rx="1.5" fill="#FFFFFF" opacity="0.9" />

              <g clipPath="url(#pg-c-pane-clip)">
                {/* ===== SHELF 1: FULL ROW OF 20 OZ BOTTLES ===== */}
                <g opacity={activeShelf && activeShelf !== "bottles" ? 0.5 : 1}>
                  {activeShelf === "bottles" && (
                    <rect x="52" y="80" width="316" height="114" fill="#FFFFFF" opacity="0.34" />
                  )}
                  {/* Recessed back-row silhouettes for true stocked depth */}
                  {SHELF_1_BOTTLES.map((b, i) => (
                    <CoolerBottle
                      key={`s1b-${i}`}
                      x={47 + i * 33.5}
                      shelfY={184}
                      body={b.body}
                      cap={b.cap}
                      band={b.band}
                      back
                    />
                  ))}
                  {/* Full front row shoulder-to-shoulder */}
                  {SHELF_1_BOTTLES.map((b, i) => (
                    <CoolerBottle
                      key={`s1-${i}`}
                      x={60 + i * 33.2}
                      shelfY={190}
                      body={b.body}
                      cap={b.cap}
                      band={b.band}
                      bandEdge={b.bandEdge}
                    />
                  ))}
                  <rect x="52" y="197" width="316" height="7" fill="#14233B" opacity="0.13" />
                  <rect x="52" y="190" width="316" height="8" fill="#8294AC" />
                  <line x1="52" y1="191.5" x2="368" y2="191.5" stroke="#FFFFFF" strokeOpacity="0.82" strokeWidth="1.4" />
                </g>

                {/* ===== SHELF 2: FULL ROW OF 12 OZ CANS ===== */}
                <g opacity={activeShelf && activeShelf !== "cans" ? 0.5 : 1}>
                  {activeShelf === "cans" && (
                    <rect x="52" y="198" width="316" height="104" fill="#FFFFFF" opacity="0.34" />
                  )}
                  {SHELF_2_CANS.map((c, i) => (
                    <CoolerCan key={`s2b-${i}`} x={50 + i * 30.2} shelfY={290} body={c.body} band={c.band} back />
                  ))}
                  {SHELF_2_CANS.map((c, i) => (
                    <CoolerCan key={`s2-${i}`} x={60 + i * 30} shelfY={296} body={c.body} band={c.band} />
                  ))}
                  <rect x="52" y="303" width="316" height="7" fill="#14233B" opacity="0.13" />
                  <rect x="52" y="296" width="316" height="8" fill="#8294AC" />
                  <line x1="52" y1="297.5" x2="368" y2="297.5" stroke="#FFFFFF" strokeOpacity="0.82" strokeWidth="1.4" />
                </g>

                {/* ===== SHELF 3: FULL ROW OF GATORADE SPORTS BOTTLES ===== */}
                <g opacity={activeShelf && activeShelf !== "gatorade" ? 0.5 : 1}>
                  {activeShelf === "gatorade" && (
                    <rect x="52" y="304" width="316" height="114" fill="#FFFFFF" opacity="0.34" />
                  )}
                  {SHELF_3_SPORTS.map((g, i) => (
                    <CoolerSportsBottle
                      key={`s3b-${i}`}
                      x={47 + i * 33.5}
                      shelfY={406}
                      body={g.body}
                      cap={g.cap}
                      band={g.band}
                      back
                    />
                  ))}
                  {SHELF_3_SPORTS.map((g, i) => (
                    <CoolerSportsBottle
                      key={`s3-${i}`}
                      x={60 + i * 33.2}
                      shelfY={412}
                      body={g.body}
                      cap={g.cap}
                      band={g.band}
                    />
                  ))}
                  <rect x="52" y="419" width="316" height="7" fill="#14233B" opacity="0.13" />
                  <rect x="52" y="412" width="316" height="8" fill="#8294AC" />
                  <line x1="52" y1="413.5" x2="368" y2="413.5" stroke="#FFFFFF" strokeOpacity="0.82" strokeWidth="1.4" />
                </g>

                {/* ===== SHELF 4: FULL ROW OF HARMON LOCAL DRINKS ===== */}
                <g opacity={activeShelf ? 0.62 : 1}>
                  {SHELF_4_HARMON.map((h, i) => (
                    <CoolerBottle
                      key={`s4b-${i}`}
                      x={47 + i * 33.5}
                      shelfY={518}
                      body={h.body}
                      cap={h.cap}
                      band={h.band}
                      back
                    />
                  ))}
                  {SHELF_4_HARMON.map((h, i) => (
                    <CoolerBottle
                      key={`s4-${i}`}
                      x={60 + i * 33.2}
                      shelfY={524}
                      body={h.body}
                      cap={h.cap}
                      band={h.band}
                      bandEdge={h.bandEdge}
                    />
                  ))}
                </g>

                {/* Slight, crisp glass door reflection */}
                <rect x="52" y="80" width="316" height="446" fill="url(#pg-c-glass-ref)" />
                <polygon points="52,80 156,80 52,238" fill="#FFFFFF" opacity="0.14" />
                <polygon points="222,80 254,80 102,526 70,526" fill="#FFFFFF" opacity="0.09" />
              </g>

              {/* Door pane inner trim border */}
              <rect x="52" y="80" width="316" height="446" rx="2.5" fill="none" stroke="#64758D" strokeWidth="1.2" />

              {/* Vertical brushed chrome door pull handle */}
              <rect x="40" y="232" width="10" height="136" rx="5" fill="url(#pg-c-chrome)" stroke="#4C5C73" strokeWidth="1" />
              <rect x="42.5" y="246" width="2.5" height="108" rx="1.2" fill="#FFFFFF" opacity="0.74" />

              {/* Lower compressor louver deck */}
              <rect x="36" y="554" width="348" height="42" rx="4" fill="#131B2A" />
              {[563, 572, 581, 590].map((ly) => (
                <line key={ly} x1="50" y1={ly} x2="370" y2={ly} stroke="#334157" strokeWidth="3" strokeLinecap="round" />
              ))}
            </g>
          </svg>

          {/* Accessible shelf selector buttons right over the 3 main cooler shelves */}
          <div className="pg-cooler-hits" role="group" aria-label="Highlight a cooler shelf">
            {(["bottles", "cans", "gatorade"] as CoolerShelf[]).map((shelf, i) => {
              const tops = [13.5, 31.8, 48.8];
              const heights = [17.2, 16.0, 17.2];
              const isSelected = activeShelf === shelf;
              return (
                <button
                  key={shelf}
                  type="button"
                  className="pg-cooler-shelf-hit"
                  aria-pressed={isSelected}
                  aria-label={`Highlight ${SHELF_META[shelf].label} shelf`}
                  style={{
                    top: `${tops[i]}%`,
                    height: `${heights[i]}%`,
                  }}
                  onClick={() => setActiveShelf((cur) => (cur === shelf ? null : shelf))}
                />
              );
            })}
          </div>
        </div>

        {/* Right: Clean product rows (Name, size, case count, Ask) lined up with top of cooler */}
        <div className="pg-cooler-copy">
          <h2 id="pg-cooler-heading" className="pg-h2">
            For the cooler.
          </h2>
          <p className="pg-cooler-lede">
            Cans, 20 oz bottles, and Gatorade stocked for Guam coolers, from Pepsi and A&amp;W Root Beer to Diet Dr
            Pepper and Hawaiian Punch.
          </p>

          <ul className="pg-cooler-list">
            {COOLER_HIGHLIGHTS.map((item) => {
              const product = PRODUCTS.find((p) => p.id === item.id);
              const highlighted = activeShelf === item.shelf;
              return (
                <li
                  key={item.id}
                  className="pg-cooler-item"
                  data-highlighted={highlighted}
                >
                  <button
                    type="button"
                    className="pg-cooler-item-btn"
                    onClick={() => product && onAskProduct(product)}
                  >
                    <span className="pg-cooler-item-text">
                      <span className="pg-cooler-item-name">{item.name}</span>
                      <span className="pg-cooler-item-detail">{item.detail}</span>
                    </span>
                    <span className="pg-cooler-item-ask" aria-hidden="true">Ask</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <p className="pg-cooler-footnote">
            Mountain Dew Baja Blast, Lipton Brisk Raspberry Tea, and Tropicana Fruit Punch are also supplied. Ask to
            confirm current availability and unlisted case sizes.
          </p>

          <div className="pg-cooler-cta">
            <Link
              to={activeShelf ? SHELF_META[activeShelf].rangeQuery : "/pepsi-guam/range"}
              className="pg-btn pg-btn-ink"
            >
              <span>
                {activeShelf ? `Browse ${SHELF_META[activeShelf].label}` : "Search all 26 lines"}
              </span>
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
