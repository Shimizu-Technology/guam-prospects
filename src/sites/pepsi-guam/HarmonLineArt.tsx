import { useState } from "react";
import type { AskRequest } from "./Layout";
import { BUSINESS, HARMON_ITEMS, PRODUCTS, type HarmonItem, type ProductLine } from "./data";

interface HarmonBottlingSceneProps {
  onAskProduct: (product: ProductLine) => void;
  onAsk: (req: AskRequest) => void;
  headingTag?: "h2" | "h3";
}

function PlainVesselSvg({ kind, active }: { kind: HarmonItem["id"]; active: boolean }) {
  if (kind === "chamorro-punch") {
    return (
      <svg className="pg-vessel-svg" viewBox="0 0 110 215" aria-hidden="true">
        <defs>
          <linearGradient id="pg-v-punch" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#82101D" />
            <stop offset="28%" stopColor="#E43444" />
            <stop offset="62%" stopColor="#B81928" />
            <stop offset="100%" stopColor="#610A14" />
          </linearGradient>
          <linearGradient id="pg-v-punch-glass" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.44" />
            <stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.06" />
            <stop offset="80%" stopColor="#FFFFFF" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.34" />
          </linearGradient>
        </defs>
        <ellipse cx="55" cy="208" rx="34" ry="6" fill="#16233B" opacity="0.22" />
        {/* Knurled white cap + tamper ring */}
        <rect x="40" y="16" width="30" height="17" rx="3.5" fill="#F8FAFC" stroke="#9AA9BE" strokeWidth="1.2" />
        {[45, 50, 55, 60, 65].map((rx) => (
          <line key={rx} x1={rx} y1="18" x2={rx} y2="31" stroke="#CBD5E3" strokeWidth="1" />
        ))}
        <rect x="38" y="33" width="34" height="5" rx="1.5" fill="#E3EAF3" stroke="#9AA9BE" strokeWidth="0.9" />
        {/* Plain contoured PET bottle — zero made-up label */}
        <path
          d="M 43 38 L 67 38 C 70 52, 86 64, 88 84 L 88 124 Q 84 134 88 144 L 88 196 Q 88 206 55 206 Q 22 206 22 196 L 22 144 Q 26 134 22 124 L 22 84 C 24 64, 40 52, 43 38 Z"
          fill="url(#pg-v-punch)"
          stroke={active ? "#143382" : "#7D101B"}
          strokeWidth={active ? 2.4 : 1.1}
        />
        {/* Translucent PET air gap & liquid meniscus */}
        <path d="M 43 39 L 67 39 C 69 47, 74 53, 77 58 L 33 58 C 36 53, 41 47, 43 39 Z" fill="#FFFFFF" opacity="0.28" />
        <ellipse cx="55" cy="59" rx="22" ry="3.2" fill="#FF9CA5" opacity="0.45" />
        {/* Subtle structural bottle ribs */}
        <path d="M 24 94 Q 55 98 86 94" fill="none" stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="1.2" />
        <path d="M 24 166 Q 55 170 86 166" fill="none" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.2" />
        <path
          d="M 43 38 L 67 38 C 70 52, 86 64, 88 84 L 88 196 Q 88 206 55 206 Q 22 206 22 196 L 22 84 C 24 64, 40 52, 43 38 Z"
          fill="url(#pg-v-punch-glass)"
        />
        {/* Crisp vertical studio specular reflection */}
        <path d="M 33 82 L 33 190" stroke="#FFFFFF" strokeOpacity="0.62" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M 76 92 L 76 184" stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="44" cy="116" r="1.8" fill="#FFFFFF" opacity="0.55" />
        <circle cx="66" cy="138" r="2.1" fill="#FFFFFF" opacity="0.45" />
      </svg>
    );
  }

  if (kind === "chamorro-cha") {
    return (
      <svg className="pg-vessel-svg" viewBox="0 0 110 215" aria-hidden="true">
        <defs>
          <linearGradient id="pg-v-tea" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6E330B" />
            <stop offset="28%" stopColor="#DA8428" />
            <stop offset="60%" stopColor="#A65514" />
            <stop offset="100%" stopColor="#542507" />
          </linearGradient>
          <linearGradient id="pg-v-tea-sheen" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
            <stop offset="22%" stopColor="#FFF5D6" stopOpacity="0.1" />
            <stop offset="80%" stopColor="#FFFFFF" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.32" />
          </linearGradient>
        </defs>
        <ellipse cx="55" cy="208" rx="34" ry="6" fill="#16233B" opacity="0.22" />
        <rect x="40" y="16" width="30" height="17" rx="3.5" fill="#F8FAFC" stroke="#9AA9BE" strokeWidth="1.2" />
        {[45, 50, 55, 60, 65].map((rx) => (
          <line key={rx} x1={rx} y1="18" x2={rx} y2="31" stroke="#CBD5E3" strokeWidth="1" />
        ))}
        <rect x="38" y="33" width="34" height="5" rx="1.5" fill="#E3EAF3" stroke="#9AA9BE" strokeWidth="0.9" />
        {/* Plain translucent honey-amber iced tea bottle */}
        <path
          d="M 43 38 L 67 38 C 71 54, 87 68, 87 88 L 87 196 Q 87 206 55 206 Q 23 206 23 196 L 23 88 C 23 68, 39 54, 43 38 Z"
          fill="url(#pg-v-tea)"
          stroke={active ? "#143382" : "#6D360C"}
          strokeWidth={active ? 2.4 : 1.1}
        />
        <path d="M 43 39 L 67 39 C 69 47, 74 53, 77 58 L 33 58 C 36 53, 41 47, 43 39 Z" fill="#FFFFFF" opacity="0.3" />
        <ellipse cx="55" cy="59" rx="22" ry="3.2" fill="#FFE5A8" opacity="0.52" />
        <path d="M 25 100 Q 55 104 85 100" fill="none" stroke="#FFF2CC" strokeOpacity="0.26" strokeWidth="1.2" />
        <path d="M 25 162 Q 55 166 85 162" fill="none" stroke="#FFF2CC" strokeOpacity="0.22" strokeWidth="1.2" />
        <path
          d="M 43 38 L 67 38 C 71 54, 87 68, 87 88 L 87 196 Q 87 206 55 206 Q 23 206 23 196 L 23 88 C 23 68, 39 54, 43 38 Z"
          fill="url(#pg-v-tea-sheen)"
        />
        <path d="M 34 84 L 34 190" stroke="#FFFFFF" strokeOpacity="0.62" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M 75 94 L 75 184" stroke="#FFF4D1" strokeOpacity="0.28" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "hanom-water") {
    return (
      <svg className="pg-vessel-svg" viewBox="0 0 110 215" aria-hidden="true">
        <defs>
          <linearGradient id="pg-v-water" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#94C5EC" stopOpacity="0.72" />
            <stop offset="28%" stopColor="#F5FAFF" stopOpacity="0.95" />
            <stop offset="62%" stopColor="#B8DCFA" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#72AFDF" stopOpacity="0.78" />
          </linearGradient>
        </defs>
        <ellipse cx="55" cy="208" rx="34" ry="6" fill="#16233B" opacity="0.18" />
        <rect x="40" y="16" width="30" height="17" rx="3.5" fill="#CFE7FA" stroke="#6B9EC8" strokeWidth="1.2" />
        <rect x="38" y="33" width="34" height="5" rx="1.5" fill="#B6D8F5" stroke="#6B9EC8" strokeWidth="0.9" />
        {/* Plain crystal-clear ribbed drinking water bottle */}
        <path
          d="M 43 38 L 67 38 C 71 54, 86 68, 86 86 L 86 196 Q 86 206 55 206 Q 24 206 24 196 L 24 86 C 24 68, 39 54, 43 38 Z"
          fill="url(#pg-v-water)"
          stroke={active ? "#143382" : "#6D9FC7"}
          strokeWidth={active ? 2.4 : 1.3}
        />
        <ellipse cx="55" cy="57" rx="21" ry="3" fill="#FFFFFF" opacity="0.82" />
        {[92, 110, 128, 146, 164, 182].map((ry) => (
          <path key={ry} d={`M 26 ${ry} Q 55 ${ry + 4} 84 ${ry}`} fill="none" stroke="#FFFFFF" strokeOpacity="0.78" strokeWidth="1.5" />
        ))}
        <path d="M 34 82 L 34 192" stroke="#FFFFFF" strokeOpacity="0.88" strokeWidth="6" strokeLinecap="round" />
        <path d="M 75 94 L 75 186" stroke="#FFFFFF" strokeOpacity="0.52" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    );
  }

  // Packaged Ice — clear frosty poly bag filled with faceted crystal cubes, no made-up printed label
  return (
    <svg className="pg-vessel-svg pg-vessel-ice" viewBox="0 0 132 215" aria-hidden="true">
      <defs>
        <linearGradient id="pg-v-icebag" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="48%" stopColor="#D8ECFC" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#9BC7E8" stopOpacity="0.86" />
        </linearGradient>
      </defs>
      <ellipse cx="66" cy="208" rx="48" ry="6.5" fill="#16233B" opacity="0.2" />
      {/* Gathered poly bag top fan & blue tie */}
      <path d="M 46 22 L 86 22 L 75 46 L 57 46 Z" fill="#E6F3FF" stroke="#85B3D9" strokeWidth="1.2" />
      <line x1="58" y1="24" x2="62" y2="44" stroke="#A6CCE8" strokeWidth="1.2" />
      <line x1="74" y1="24" x2="70" y2="44" stroke="#A6CCE8" strokeWidth="1.2" />
      <rect x="54" y="42" width="24" height="7" rx="3" fill="#143382" />
      {/* Clear poly bag body */}
      <path
        d="M 56 49 C 24 62, 16 116, 16 164 C 16 196, 26 206, 42 206 L 90 206 C 106 206, 116 196, 116 164 C 116 116, 108 62, 76 49 Z"
        fill="url(#pg-v-icebag)"
        stroke={active ? "#143382" : "#7AAAD1"}
        strokeWidth={active ? 2.4 : 1.4}
      />
      {/* Faceted crystal ice cubes gleaming inside */}
      <g opacity="0.9">
        <rect x="36" y="76" width="24" height="22" rx="4" transform="rotate(-14 48 87)" fill="#FFFFFF" stroke="#8EBCE0" strokeWidth="1.2" />
        <rect x="64" y="70" width="25" height="23" rx="4" transform="rotate(12 76 81)" fill="#EFF8FF" stroke="#8EBCE0" strokeWidth="1.2" />
        <rect x="84" y="94" width="22" height="21" rx="4" transform="rotate(-18 95 104)" fill="#FFFFFF" stroke="#8EBCE0" strokeWidth="1.2" />
        <rect x="28" y="106" width="25" height="23" rx="4" transform="rotate(8 40 117)" fill="#E6F4FF" stroke="#83B4DA" strokeWidth="1.2" />
        <rect x="55" y="104" width="26" height="24" rx="4" transform="rotate(-7 68 116)" fill="#FFFFFF" stroke="#83B4DA" strokeWidth="1.2" />
        <rect x="78" y="126" width="25" height="23" rx="4" transform="rotate(15 90 137)" fill="#EEF8FF" stroke="#83B4DA" strokeWidth="1.2" />
        <rect x="30" y="138" width="26" height="24" rx="4" transform="rotate(-11 43 150)" fill="#FFFFFF" stroke="#7BAED6" strokeWidth="1.2" />
        <rect x="58" y="140" width="25" height="24" rx="4" transform="rotate(6 70 152)" fill="#E2F2FF" stroke="#7BAED6" strokeWidth="1.2" />
        <rect x="36" y="169" width="26" height="22" rx="4" transform="rotate(-5 49 180)" fill="#FFFFFF" stroke="#7BAED6" strokeWidth="1.2" />
        <rect x="68" y="167" width="26" height="22" rx="4" transform="rotate(9 81 178)" fill="#EFF8FF" stroke="#7BAED6" strokeWidth="1.2" />
      </g>
      {/* Bag specular crease highlight */}
      <path d="M 32 76 C 24 114, 24 156, 30 190" fill="none" stroke="#FFFFFF" strokeOpacity="0.82" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M 98 84 C 104 116, 105 154, 100 186" fill="none" stroke="#FFFFFF" strokeOpacity="0.48" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function HarmonBottlingScene({ onAskProduct, onAsk, headingTag = "h2" }: HarmonBottlingSceneProps) {
  const [selectedId, setSelectedId] = useState<HarmonItem["id"] | null>(null);
  const selectedItem = HARMON_ITEMS.find((item) => item.id === selectedId);
  const selectedProduct = selectedItem
    ? PRODUCTS.find((p) => p.id === selectedItem.productId)
    : undefined;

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

      {/* Full-width stainless steel bottling bay & moving conveyor line — NOT four cards */}
      <div className="pg-conveyor-bay">
        <div className="pg-conveyor-gantry" aria-hidden="true" />

        <div className="pg-conveyor-track">
          <div className="pg-conveyor-stations">
            {HARMON_ITEMS.map((item) => {
              const active = selectedId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="pg-station"
                  aria-pressed={active}
                  onClick={() => setSelectedId((cur) => (cur === item.id ? null : item.id))}
                >
                  <span className="pg-station-vessel">
                    <span
                      className={item.id === "packaged-ice" ? "pg-fill-nozzle pg-fill-chute" : "pg-fill-nozzle"}
                      aria-hidden="true"
                    />
                    <PlainVesselSvg kind={item.id} active={active} />
                  </span>
                  <span className="pg-station-copy">
                    <span className="pg-station-name">{item.name}</span>
                    <span className="pg-station-sentence">{item.sentence}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Continuous full-width brushed stainless steel conveyor belt & moving rollers */}
          <div className="pg-belt-deck" aria-hidden="true">
            <div className="pg-belt-rollers" />
          </div>
        </div>

        {/* One single Ask bar for the whole Harmon line */}
        <div className="pg-wrap pg-harmon-action-bar">
          <p className="pg-harmon-note">
            Pack sizes and ice bag weights are confirmed by the Harmon office.
            {selectedItem ? ` Selected: ${selectedItem.name}.` : " Tap any bottle or the ice bag to select one."}
          </p>
          <button type="button" className="pg-btn pg-btn-red" onClick={handleAskHarmon}>
            {selectedItem ? `Ask about ${selectedItem.name}` : "Ask about Harmon lines"}
          </button>
        </div>
      </div>
    </section>
  );
}
