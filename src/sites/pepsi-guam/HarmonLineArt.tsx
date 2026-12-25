import { useState } from "react";
import type { AskRequest } from "./Layout";
import { BUSINESS, HARMON_ITEMS, PRODUCTS, type HarmonItem, type ProductLine } from "./data";

interface HarmonBottlingSceneProps {
  onAskProduct: (product: ProductLine) => void;
  onAsk: (req: AskRequest) => void;
  headingTag?: "h2" | "h3";
}

/**
 * Tall sculpted vessels standing close together on the Harmon conveyor line.
 * Drawn with smooth rounded PET shoulders, caps, liquid depth, crisp specular highlights,
 * and zero invented brand marks.
 */
function TallVesselSvg({
  kind,
  active,
  uid,
}: {
  kind: HarmonItem["id"];
  active: boolean;
  uid: string;
}) {
  if (kind === "chamorro-punch") {
    return (
      <svg className="pg-vessel-svg" viewBox="0 0 120 264" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-punch`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7A0B18" />
            <stop offset="28%" stopColor="#E4283C" />
            <stop offset="62%" stopColor="#B81324" />
            <stop offset="100%" stopColor="#5C0710" />
          </linearGradient>
          <linearGradient id={`${uid}-punch-band`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#99101E" />
            <stop offset="30%" stopColor="#FFFFFF" stopOpacity="0.96" />
            <stop offset="70%" stopColor="#F5E6E8" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#8A0E1B" />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="256" rx="40" ry="6.5" fill="#121D33" opacity="0.24" />
        {/* Knurled cap & tamper neck ring */}
        <rect x="43" y="10" width="34" height="20" rx="3.5" fill="#FFFFFF" stroke="#8597B0" strokeWidth="1.4" />
        {[49, 55, 60, 65, 71].map((rx) => (
          <line key={rx} x1={rx} y1="12" x2={rx} y2="28" stroke="#C5D2E2" strokeWidth="1.2" />
        ))}
        <rect x="41" y="30" width="38" height="6" rx="2" fill="#E3EBF4" stroke="#8597B0" strokeWidth="1" />
        {/* Smooth rounded-shoulder PET bottle */}
        <path
          d="M 45 36 L 75 36 C 77 54, 98 66, 98 96 L 98 242 C 98 252, 86 255, 60 255 C 34 255, 22 252, 22 242 L 22 96 C 22 66, 43 54, 45 36 Z"
          fill={`url(#${uid}-punch)`}
          stroke={active ? "#4D060E" : "#6E0B16"}
          strokeWidth={active ? 2 : 1.3}
        />
        {/* Translucent air headspace & curved liquid meniscus */}
        <path
          d="M 45 37 L 75 37 C 77 48, 84 56, 89 64 L 31 64 C 36 56, 43 48, 45 37 Z"
          fill="#FFFFFF"
          opacity="0.28"
        />
        <ellipse cx="60" cy="65" rx="29" ry="4" fill="#FFA4AE" opacity="0.52" />
        {/* Plain label wrap band (no brand mark) */}
        <rect x="23" y="114" width="74" height="68" fill={`url(#${uid}-punch-band)`} opacity="0.9" />
        <rect x="23" y="114" width="74" height="5" fill="#A61121" />
        <rect x="23" y="177" width="74" height="5" fill="#A61121" />
        {/* Clean vertical studio highlight */}
        <path d="M 35 88 L 35 238" stroke="#FFFFFF" strokeOpacity="0.66" strokeWidth="7" strokeLinecap="round" />
        <path d="M 85 98 L 85 234" stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "chamorro-cha") {
    return (
      <svg className="pg-vessel-svg" viewBox="0 0 120 264" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-tea`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#662B06" />
            <stop offset="28%" stopColor="#DF8220" />
            <stop offset="62%" stopColor="#A64D0E" />
            <stop offset="100%" stopColor="#4F2004" />
          </linearGradient>
          <linearGradient id={`${uid}-tea-band`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8C3F0A" />
            <stop offset="28%" stopColor="#FFF5DB" stopOpacity="0.96" />
            <stop offset="74%" stopColor="#F5DFAB" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#7A3608" />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="256" rx="40" ry="6.5" fill="#121D33" opacity="0.24" />
        <rect x="43" y="10" width="34" height="20" rx="3.5" fill="#C42525" stroke="#7A1313" strokeWidth="1.2" />
        <rect x="41" y="30" width="38" height="6" rx="2" fill="#A31C1C" />
        {/* Smooth rounded-shoulder amber iced tea PET bottle */}
        <path
          d="M 45 36 L 75 36 C 78 54, 98 68, 98 98 L 98 242 C 98 252, 86 255, 60 255 C 34 255, 22 252, 22 242 L 22 98 C 22 68, 42 54, 45 36 Z"
          fill={`url(#${uid}-tea)`}
          stroke={active ? "#4A1E03" : "#612A06"}
          strokeWidth={active ? 2 : 1.3}
        />
        <path
          d="M 45 37 L 75 37 C 77 48, 84 56, 89 64 L 31 64 C 36 56, 43 48, 45 37 Z"
          fill="#FFFFFF"
          opacity="0.3"
        />
        <ellipse cx="60" cy="65" rx="29" ry="4" fill="#FFE6A8" opacity="0.58" />
        {/* Plain lemon-cream wrap band (no brand mark) */}
        <rect x="23" y="114" width="74" height="68" fill={`url(#${uid}-tea-band)`} opacity="0.92" />
        <rect x="23" y="114" width="74" height="6" fill="#C42525" />
        <rect x="23" y="176" width="74" height="6" fill="#C42525" />
        <path d="M 35 88 L 35 238" stroke="#FFFFFF" strokeOpacity="0.66" strokeWidth="7" strokeLinecap="round" />
        <path d="M 85 98 L 85 234" stroke="#FFF4D1" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "hanom-water") {
    return (
      <svg className="pg-vessel-svg" viewBox="0 0 120 264" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-water`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6EAAD8" stopOpacity="0.88" />
            <stop offset="28%" stopColor="#F5FAFF" stopOpacity="0.96" />
            <stop offset="62%" stopColor="#A5D2F5" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#4E8FC4" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id={`${uid}-water-band`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#123E8A" />
            <stop offset="32%" stopColor="#2668C4" />
            <stop offset="72%" stopColor="#1B52A6" />
            <stop offset="100%" stopColor="#0E2E69" />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="256" rx="40" ry="6.5" fill="#121D33" opacity="0.22" />
        <rect x="43" y="10" width="34" height="20" rx="3.5" fill="#1B56B0" stroke="#103670" strokeWidth="1.2" />
        <rect x="41" y="30" width="38" height="6" rx="2" fill="#2A6ED1" />
        {/* Crystal-clear rounded-shoulder drinking water PET bottle */}
        <path
          d="M 45 36 L 75 36 C 78 54, 97 68, 97 96 L 97 242 C 97 252, 85 255, 60 255 C 35 255, 23 252, 23 242 L 23 96 C 23 68, 42 54, 45 36 Z"
          fill={`url(#${uid}-water)`}
          stroke={active ? "#1C4F8A" : "#3E76A8"}
          strokeWidth={active ? 2 : 1.4}
        />
        <ellipse cx="60" cy="64" rx="28" ry="3.8" fill="#FFFFFF" opacity="0.85" />
        {/* Subtle structural bottle ribs */}
        {[94, 198, 214, 230].map((ry) => (
          <path
            key={ry}
            d={`M 25 ${ry} Q 60 ${ry + 5} 95 ${ry}`}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.82"
            strokeWidth="1.8"
          />
        ))}
        {/* Clean cobalt wrap band so the clear bottle holds crisp visual weight */}
        <rect x="24" y="114" width="72" height="64" fill={`url(#${uid}-water-band)`} />
        <rect x="24" y="114" width="72" height="4" fill="#A6D8FF" opacity="0.85" />
        <rect x="24" y="174" width="72" height="4" fill="#A6D8FF" opacity="0.85" />
        <path d="M 35 86 L 35 240" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="7.5" strokeLinecap="round" />
        <path d="M 84 96 L 84 234" stroke="#FFFFFF" strokeOpacity="0.52" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  // Packaged Ice — plump frosted poly bag filled with gleaming crystal ice cubes
  return (
    <svg className="pg-vessel-svg pg-vessel-ice" viewBox="0 0 144 264" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-icebag`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
          <stop offset="46%" stopColor="#CFE6FA" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#7FB4DF" stopOpacity="0.92" />
        </linearGradient>
      </defs>
      <ellipse cx="72" cy="256" rx="54" ry="7" fill="#121D33" opacity="0.24" />
      {/* Gathered poly bag top fan & cobalt tie */}
      <path d="M 48 16 L 96 16 L 83 46 L 61 46 Z" fill="#E3F2FF" stroke="#5D92BE" strokeWidth="1.4" />
      <line x1="62" y1="19" x2="67" y2="44" stroke="#85B5DC" strokeWidth="1.4" />
      <line x1="82" y1="19" x2="77" y2="44" stroke="#85B5DC" strokeWidth="1.4" />
      <rect x="57" y="42" width="30" height="9" rx="3.5" fill="#143382" />
      {/* Clear poly bag body */}
      <path
        d="M 60 51 C 22 68, 12 134, 12 198 C 12 240, 24 255, 44 255 L 100 255 C 120 255, 132 240, 132 198 C 132 134, 122 68, 84 51 Z"
        fill={`url(#${uid}-icebag)`}
        stroke={active ? "#2B608E" : "#4E82AE"}
        strokeWidth={active ? 2.2 : 1.5}
      />
      {/* Gleaming faceted crystal ice cubes */}
      <g opacity="0.95">
        {[
          { x: 38, y: 80, w: 28, h: 26, r: -14, c: "#FFFFFF" },
          { x: 70, y: 74, w: 29, h: 27, r: 12, c: "#EDF7FF" },
          { x: 92, y: 106, w: 26, h: 25, r: -18, c: "#FFFFFF" },
          { x: 26, y: 118, w: 30, h: 27, r: 8, c: "#E2F2FF" },
          { x: 58, y: 114, w: 30, h: 28, r: -7, c: "#FFFFFF" },
          { x: 86, y: 144, w: 29, h: 27, r: 15, c: "#ECF7FF" },
          { x: 24, y: 158, w: 31, h: 28, r: -11, c: "#FFFFFF" },
          { x: 60, y: 158, w: 29, h: 28, r: 6, c: "#DCF0FF" },
          { x: 30, y: 198, w: 31, h: 27, r: -6, c: "#F5FBFF" },
          { x: 66, y: 196, w: 31, h: 27, r: 9, c: "#E5F3FF" },
          { x: 95, y: 190, w: 26, h: 26, r: -14, c: "#FFFFFF" },
          { x: 46, y: 224, w: 28, h: 22, r: 4, c: "#D8ECFC" },
          { x: 80, y: 224, w: 28, h: 22, r: -8, c: "#EBF6FF" },
        ].map((cb, idx) => (
          <g key={idx} transform={`rotate(${cb.r} ${cb.x + cb.w / 2} ${cb.y + cb.h / 2})`}>
            <rect x={cb.x} y={cb.y} width={cb.w} height={cb.h} rx="4.5" fill={cb.c} stroke="#6398C4" strokeWidth="1.3" />
            <rect x={cb.x + 2.5} y={cb.y + 2.5} width={cb.w - 5} height={cb.h * 0.36} rx="2" fill="#FFFFFF" opacity="0.85" />
            <rect x={cb.x + 2.5} y={cb.y + cb.h * 0.62} width={cb.w - 5} height={cb.h * 0.3} rx="2" fill="#8EC0E8" opacity="0.28" />
          </g>
        ))}
      </g>
      <path d="M 32 82 C 20 132, 20 188, 28 236" fill="none" stroke="#FFFFFF" strokeOpacity="0.86" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M 110 92 C 118 136, 120 186, 112 232" fill="none" stroke="#FFFFFF" strokeOpacity="0.48" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

const LEFT_EDGE_VESSELS: HarmonItem["id"][] = ["hanom-water", "chamorro-cha", "chamorro-punch"];
const RIGHT_EDGE_VESSELS: HarmonItem["id"][] = ["hanom-water", "chamorro-punch", "chamorro-cha"];

export function HarmonBottlingScene({ onAskProduct, onAsk, headingTag = "h2" }: HarmonBottlingSceneProps) {
  const [selectedId, setSelectedId] = useState<HarmonItem["id"]>("chamorro-punch");
  const selectedItem = HARMON_ITEMS.find((item) => item.id === selectedId) ?? HARMON_ITEMS[0]!;
  const selectedProduct = PRODUCTS.find((p) => p.id === selectedItem.productId);

  const Heading = headingTag;

  function handleAskHarmon() {
    if (selectedProduct) {
      onAskProduct(selectedProduct);
      return;
    }
    onAsk({
      title: "Ask about Harmon-bottled lines",
      about: [
        ["Plant", BUSINESS.shortAddress],
        ["Lines", "Chamorro Punch, Chamorro Cha Lemon Tea, drinking water, packaged ice"],
      ],
      question:
        "We'd like to ask about pack sizes, bag weights, and wholesale availability for drinks and ice packaged at the Harmon plant.",
    });
  }

  return (
    <section className="pg-harmon-scene" aria-labelledby="pg-harmon-heading">
      <div className="pg-wrap pg-harmon-intro">
        <Heading id="pg-harmon-heading" className="pg-h2">
          Filled in Harmon.
        </Heading>
        <p className="pg-harmon-lede">
          They hold the 2026 Guam Product Seal for locally bottled soft drinks, Chamorro Punch, tea, water, and
          packaged ice.
        </p>
      </div>

      {/* Full-bleed bottling line: tall vessels packed close together, running off both edges */}
      <div className="pg-conveyor-bay">
        <div className="pg-conveyor-gantry" aria-hidden="true" />

        <div className="pg-line-stage">
          <div className="pg-line-parade">
            {/* Left edge cropped bottles continuing the line off screen */}
            <div className="pg-line-wing pg-line-wing-left" aria-hidden="true">
              {LEFT_EDGE_VESSELS.map((kind, idx) => (
                <span key={`left-${idx}`} className="pg-wing-bottle">
                  <TallVesselSvg kind={kind} active={false} uid={`pg-hl-${idx}`} />
                </span>
              ))}
            </div>

            {/* Center 4 tappable tall hero vessels shoulder to shoulder */}
            <div className="pg-line-hero-group" role="group" aria-label="Harmon-bottled lines">
              {HARMON_ITEMS.map((item, idx) => {
                const active = selectedId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="pg-line-bottle-btn"
                    aria-pressed={active}
                    aria-label={`${item.name}: ${item.sentence}`}
                    onClick={() => setSelectedId(item.id)}
                  >
                    <span
                      className={item.id === "packaged-ice" ? "pg-fill-nozzle pg-fill-chute" : "pg-fill-nozzle"}
                      aria-hidden="true"
                    />
                    <TallVesselSvg kind={item.id} active={active} uid={`pg-hm-${idx}`} />
                  </button>
                );
              })}
            </div>

            {/* Right edge cropped bottles continuing the line off screen */}
            <div className="pg-line-wing pg-line-wing-right" aria-hidden="true">
              {RIGHT_EDGE_VESSELS.map((kind, idx) => (
                <span key={`right-${idx}`} className="pg-wing-bottle">
                  <TallVesselSvg kind={kind} active={false} uid={`pg-hr-${idx}`} />
                </span>
              ))}
            </div>
          </div>

          {/* Continuous full-width brushed stainless steel conveyor belt & moving rollers */}
          <div className="pg-belt-deck" aria-hidden="true">
            <div className="pg-belt-rollers" />
          </div>
        </div>

        {/* Name & one sentence aligned right below the 4 vessels on the line (tappable too) */}
        <div className="pg-wrap pg-harmon-captions">
          {HARMON_ITEMS.map((item) => {
            const active = selectedId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className="pg-harmon-caption"
                aria-pressed={active}
                onClick={() => setSelectedId(item.id)}
              >
                <span className="pg-station-name">{item.name}</span>
                <span className="pg-station-sentence">{item.sentence}</span>
              </button>
            );
          })}
        </div>

        {/* Clean single Ask button naming the chosen line (no boilerplate helper sentence) */}
        <div className="pg-wrap pg-harmon-action-bar">
          <button type="button" className="pg-btn pg-btn-red" onClick={handleAskHarmon}>
            Ask about {selectedItem.name}
          </button>
        </div>
      </div>
    </section>
  );
}
