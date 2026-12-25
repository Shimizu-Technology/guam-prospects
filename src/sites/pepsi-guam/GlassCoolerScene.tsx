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

export function GlassCoolerScene({ onAskProduct }: GlassCoolerSceneProps) {
  const [activeShelf, setActiveShelf] = useState<CoolerShelf | null>(null);

  return (
    <section className="pg-cooler-section" aria-labelledby="pg-cooler-heading">
      <div className="pg-wrap pg-cooler-stage">
        {/* Left: Drawn commercial glass-door reach-in beverage cooler */}
        <div className="pg-cooler-art-wrap">
          <svg
            className="pg-cooler-svg"
            viewBox="0 0 420 530"
            role="img"
            aria-label="Commercial glass-door beverage cooler stocked with bottles, cans, and Gatorade sports drinks"
          >
            <defs>
              <linearGradient id="pg-c-frame" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#1E2736" />
                <stop offset="12%" stopColor="#38455C" />
                <stop offset="50%" stopColor="#263144" />
                <stop offset="88%" stopColor="#3B4961" />
                <stop offset="100%" stopColor="#18202E" />
              </linearGradient>

              <linearGradient id="pg-c-door-rim" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#94A3B8" />
                <stop offset="22%" stopColor="#EEF4FA" />
                <stop offset="55%" stopColor="#BAC7D8" />
                <stop offset="85%" stopColor="#F4F8FC" />
                <stop offset="100%" stopColor="#7C8BA1" />
              </linearGradient>

              <linearGradient id="pg-c-interior" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#F5FAFF" />
                <stop offset="48%" stopColor="#E4F1FD" />
                <stop offset="100%" stopColor="#CEE4F7" />
              </linearGradient>

              <linearGradient id="pg-c-glass-glare" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
                <stop offset="26%" stopColor="#FFFFFF" stopOpacity="0.14" />
                <stop offset="30%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="68%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="82%" stopColor="#FFFFFF" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.24" />
              </linearGradient>

              <linearGradient id="pg-c-chrome" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#65748A" />
                <stop offset="32%" stopColor="#FFFFFF" />
                <stop offset="70%" stopColor="#9EADC2" />
                <stop offset="100%" stopColor="#4F5D72" />
              </linearGradient>

              <radialGradient id="pg-c-frost" cx="50%" cy="100%" r="72%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
                <stop offset="55%" stopColor="#D8ECFC" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </radialGradient>

              <filter id="pg-c-shadow" x="-10%" y="-6%" width="120%" height="116%">
                <feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#142340" floodOpacity="0.2" />
              </filter>
            </defs>

            {/* Ground shadow */}
            <ellipse cx="210" cy="512" rx="176" ry="12" fill="#142340" opacity="0.22" />

            <g filter="url(#pg-c-shadow)">
              {/* Outer matte charcoal cabinet */}
              <rect x="24" y="14" width="372" height="492" rx="12" fill="url(#pg-c-frame)" />

              {/* Top illuminated chiller fascia (plain ice-blue LED glow, no copied trademarks) */}
              <rect x="40" y="26" width="340" height="32" rx="4" fill="#13254C" />
              <rect x="44" y="30" width="332" height="24" rx="2.5" fill="#1B3E8F" />
              <rect x="44" y="30" width="332" height="9" rx="2" fill="#FFFFFF" opacity="0.16" />
              <rect x="58" y="38" width="12" height="8" rx="1" fill="#D11F26" />
              <rect x="74" y="38" width="6" height="8" rx="1" fill="#FFFFFF" />
              <rect x="84" y="38" width="12" height="8" rx="1" fill="#5B8FF2" />
              {/* Tiny digital cold temp indicator */}
              <rect x="320" y="34" width="44" height="16" rx="2" fill="#0B1326" />
              <circle cx="330" cy="42" r="2.6" fill="#52C4FF" />
              <rect x="338" y="39" width="18" height="6" rx="1.5" fill="#9BD8FF" opacity="0.7" />

              {/* Brushed aluminum glass door frame */}
              <rect x="38" y="68" width="344" height="366" rx="6" fill="url(#pg-c-door-rim)" stroke="#607087" strokeWidth="1.2" />

              {/* Cold illuminated cabinet interior */}
              <rect x="52" y="82" width="316" height="338" rx="3" fill="url(#pg-c-interior)" />
              {/* Vertical side LED light strips */}
              <rect x="54" y="86" width="5" height="330" rx="2" fill="#FFFFFF" opacity="0.92" />
              <rect x="361" y="86" width="5" height="330" rx="2" fill="#FFFFFF" opacity="0.92" />

              {/* ===== SHELF 1: 20 OZ BOTTLES (Pepsi cobalt, A&W amber, Baja Blast teal) ===== */}
              <g opacity={activeShelf && activeShelf !== "bottles" ? 0.55 : 1}>
                {activeShelf === "bottles" && (
                  <rect x="54" y="86" width="312" height="92" fill="#FFFFFF" opacity="0.52" />
                )}
                {[
                  { x: 74, c1: "#123482", c2: "#3367D6", cap: "#143382" },
                  { x: 112, c1: "#123482", c2: "#3367D6", cap: "#143382" },
                  { x: 150, c1: "#123482", c2: "#3367D6", cap: "#143382" },
                  { x: 194, c1: "#6A320C", c2: "#B86624", cap: "#F4EFE6" },
                  { x: 232, c1: "#6A320C", c2: "#B86624", cap: "#F4EFE6" },
                  { x: 276, c1: "#0E8577", c2: "#34C9AE", cap: "#184F4A" },
                  { x: 314, c1: "#0E8577", c2: "#34C9AE", cap: "#184F4A" },
                ].map((b, i) => (
                  <g key={i}>
                    <rect x={b.x + 8} y="97" width="12" height="7" rx="1.5" fill={b.cap} />
                    <path
                      d={`M ${b.x + 9} 104 L ${b.x + 19} 104 L ${b.x + 27} 122 L ${b.x + 27} 170 Q ${b.x + 14} 174 ${b.x + 1} 170 L ${b.x + 1} 122 Z`}
                      fill={b.c1}
                    />
                    <path
                      d={`M ${b.x + 10} 106 L ${b.x + 15} 106 L ${b.x + 10} 168 L ${b.x + 4} 168 L ${b.x + 4} 122 Z`}
                      fill={b.c2}
                      opacity="0.72"
                    />
                    <line x1={b.x + 6} y1="122" x2={b.x + 6} y2="164" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="2.2" strokeLinecap="round" />
                  </g>
                ))}
                {/* Wire shelf rail with recessed shadow */}
                <rect x="54" y="179" width="312" height="5" fill="#182A4A" opacity="0.09" />
                <rect x="54" y="172" width="312" height="7" rx="1.5" fill="#8C9DB5" />
                <line x1="54" y1="173.5" x2="366" y2="173.5" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.2" />
              </g>

              {/* ===== SHELF 2: 12 OZ CANS (Diet Dr Pepper burgundy, Hawaiian Punch red, Teas/Juice) ===== */}
              <g opacity={activeShelf && activeShelf !== "cans" ? 0.55 : 1}>
                {activeShelf === "cans" && (
                  <rect x="54" y="182" width="312" height="78" fill="#FFFFFF" opacity="0.52" />
                )}
                {[
                  { x: 74, c: "#8F1830", hi: "#C93654" },
                  { x: 108, c: "#8F1830", hi: "#C93654" },
                  { x: 142, c: "#8F1830", hi: "#C93654" },
                  { x: 180, c: "#D11F26", hi: "#F25056" },
                  { x: 214, c: "#D11F26", hi: "#F25056" },
                  { x: 248, c: "#D11F26", hi: "#F25056" },
                  { x: 286, c: "#9D2B59", hi: "#D15083" },
                  { x: 320, c: "#D96626", hi: "#F2944B" },
                ].map((can, i) => (
                  <g key={i}>
                    {/* Aluminum top rim */}
                    <rect x={can.x + 2} y="198" width="24" height="4" rx="1.5" fill="#DCE5F0" stroke="#8595AB" strokeWidth="0.7" />
                    {/* Plain color-keyed can cylinder */}
                    <rect x={can.x} y="202" width="28" height="50" rx="3" fill={can.c} />
                    <rect x={can.x + 4} y="203" width="7" height="48" fill={can.hi} opacity="0.7" />
                    <line x1={can.x + 6} y1="205" x2={can.x + 6} y2="249" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
                  </g>
                ))}
                <rect x="54" y="259" width="312" height="5" fill="#182A4A" opacity="0.09" />
                <rect x="54" y="252" width="312" height="7" rx="1.5" fill="#8C9DB5" />
                <line x1="54" y1="253.5" x2="366" y2="253.5" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.2" />
              </g>

              {/* ===== SHELF 3: GATORADE WIDE-MOUTH SPORTS BOTTLES (7 vibrant colors) ===== */}
              <g opacity={activeShelf && activeShelf !== "gatorade" ? 0.55 : 1}>
                {activeShelf === "gatorade" && (
                  <rect x="54" y="262" width="312" height="82" fill="#FFFFFF" opacity="0.52" />
                )}
                {[
                  { x: 70, c: "#1482D4", hi: "#4BB4F7" },   // Cool Blue
                  { x: 110, c: "#D12230", hi: "#F25C68" },  // Fruit Punch
                  { x: 150, c: "#A4C914", hi: "#D7F250" },  // Lemon-Lime
                  { x: 190, c: "#E86E14", hi: "#FA9F48" },  // Orange
                  { x: 230, c: "#5BBCE6", hi: "#9BE0FC" },  // Glacier Freeze
                  { x: 270, c: "#D9E4F0", hi: "#FFFFFF" },  // Glacier Cherry
                  { x: 310, c: "#6B82A3", hi: "#A7B9D4" },  // Zero
                ].map((g, i) => (
                  <g key={i}>
                    {/* Wide sports cap */}
                    <rect x={g.x + 6} y="271" width="18" height="8" rx="2" fill="#E86A14" />
                    {/* Tapered grip sports bottle */}
                    <path
                      d={`M ${g.x + 7} 279 L ${g.x + 23} 279 L ${g.x + 30} 296 L ${g.x + 28} 312 L ${g.x + 30} 335 Q ${g.x + 15} 339 ${g.x} 335 L ${g.x + 2} 312 L ${g.x} 296 Z`}
                      fill={g.c}
                      stroke="#60738C"
                      strokeOpacity="0.35"
                      strokeWidth="0.9"
                    />
                    <path
                      d={`M ${g.x + 5} 295 L ${g.x + 12} 295 L ${g.x + 11} 334 L ${g.x + 4} 334 Z`}
                      fill={g.hi}
                      opacity="0.62"
                    />
                    <line x1={g.x + 7} y1="296" x2={g.x + 7} y2="331" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2.2" strokeLinecap="round" />
                  </g>
                ))}
                <rect x="54" y="343" width="312" height="5" fill="#182A4A" opacity="0.09" />
                <rect x="54" y="336" width="312" height="7" rx="1.5" fill="#8C9DB5" />
                <line x1="54" y1="337.5" x2="366" y2="337.5" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.2" />
              </g>

              {/* ===== SHELF 4: HARMON LOCAL CHILLED ROW (Punch, Tea, Water) ===== */}
              <g opacity={activeShelf ? 0.65 : 1}>
                {[
                  { x: 78, c: "#C41B2B", hi: "#EB4F5D" },
                  { x: 118, c: "#C41B2B", hi: "#EB4F5D" },
                  { x: 162, c: "#A85414", hi: "#DB8732" },
                  { x: 202, c: "#A85414", hi: "#DB8732" },
                  { x: 248, c: "#A4D2F4", hi: "#FFFFFF" },
                  { x: 288, c: "#A4D2F4", hi: "#FFFFFF" },
                  { x: 326, c: "#A4D2F4", hi: "#FFFFFF" },
                ].map((h, i) => (
                  <g key={i}>
                    <rect x={h.x + 8} y="352" width="12" height="6" rx="1.5" fill="#F4F7FB" stroke="#9AA9BE" strokeWidth="0.7" />
                    <path
                      d={`M ${h.x + 9} 358 L ${h.x + 19} 358 L ${h.x + 26} 372 L ${h.x + 26} 412 Q ${h.x + 14} 416 ${h.x + 2} 412 L ${h.x + 2} 372 Z`}
                      fill={h.c}
                    />
                    <line x1={h.x + 7} y1="372" x2={h.x + 7} y2="408" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="2.2" strokeLinecap="round" />
                  </g>
                ))}
              </g>

              {/* Clear glass pane specular glare & subtle chilled condensation at bottom corners */}
              <rect x="52" y="82" width="316" height="338" rx="3" fill="url(#pg-c-glass-glare)" />
              <rect x="52" y="320" width="316" height="100" rx="3" fill="url(#pg-c-frost)" />
              <polygon points="52,82 170,82 52,250" fill="#FFFFFF" opacity="0.22" />
              <polygon points="210,82 260,82 110,420 62,420" fill="#FFFFFF" opacity="0.13" />
              {/* Vertical chrome door pull handle */}
              <rect x="42" y="196" width="10" height="114" rx="5" fill="url(#pg-c-chrome)" stroke="#536378" strokeWidth="1" />
              <rect x="44" y="210" width="2.5" height="86" rx="1.2" fill="#FFFFFF" opacity="0.72" />

              {/* Lower compressor vent louver deck */}
              <rect x="40" y="446" width="340" height="46" rx="4" fill="#141C2B" />
              {[454, 463, 472, 481].map((ly) => (
                <line key={ly} x1="54" y1={ly} x2="366" y2={ly} stroke="#36445C" strokeWidth="3" strokeLinecap="round" />
              ))}
            </g>
          </svg>

          {/* Accessible shelf selector buttons right over the 3 main cooler shelves */}
          <div className="pg-cooler-hits" role="group" aria-label="Highlight a cooler shelf">
            {(["bottles", "cans", "gatorade"] as CoolerShelf[]).map((shelf, i) => {
              const tops = [16.5, 34.5, 49.5];
              const heights = [16.5, 14.5, 15.5];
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

        {/* Right: A few names beside the cooler + one clear link to the full searchable list */}
        <div className="pg-cooler-copy">
          <h2 id="pg-cooler-heading" className="pg-h2">
            For the cooler.
          </h2>
          <p className="pg-cooler-lede">
            Pepsi Guam Bottling stocks Guam coolers with PepsiCo cans and 20 oz bottles, Gatorade, and Keurig Dr
            Pepper lines—including Dr Pepper, A&amp;W Root Beer, and Hawaiian Punch.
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
