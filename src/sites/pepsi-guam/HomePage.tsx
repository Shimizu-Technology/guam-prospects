import { useState } from "react";
import { Link } from "react-router";
import { CounterWall, type CounterSelection, type CounterSide } from "./CounterWall";
import { GlassCoolerScene } from "./GlassCoolerScene";
import { HarmonBottlingScene } from "./HarmonLineArt";
import type { AskRequest } from "./Layout";
import { BUSINESS, type ProductLine } from "./data";

interface HomePageProps {
  onAskProduct: (product: ProductLine) => void;
  onAsk: (req: AskRequest) => void;
}

export function HomePage({ onAskProduct, onAsk }: HomePageProps) {
  const [side, setSide] = useState<CounterSide>("front");
  // Start on Dr Pepper so the Guam-specific Keurig Dr Pepper story is unmistakable on first load
  const [selectedId, setSelectedId] = useState<CounterSelection>("v3");

  return (
    <>
      {/* ==================== 1. FULL-BLEED COUNTER WALL (FRONT ↔ BEHIND) ==================== */}
      <CounterWall
        side={side}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onToggleSide={setSide}
        onAskProduct={onAskProduct}
      />

      {/* ==================== 2. FILLED IN HARMON (WIDE MOVING BOTTLING LINE) ==================== */}
      <HarmonBottlingScene onAskProduct={onAskProduct} onAsk={onAsk} />

      {/* ==================== 3. FOR THE COOLER (GLASS-DOOR COOLER + HIGHLIGHTS) ==================== */}
      <GlassCoolerScene onAskProduct={onAskProduct} />

      {/* ==================== 4. QUIET CLOSING SECTION (STORY, EXPORTS & CONTACT) ==================== */}
      <section className="pg-closing" aria-labelledby="pg-closing-heading">
        <div className="pg-wrap pg-closing-grid">
          <div className="pg-closing-story">
            <h2 id="pg-closing-heading" className="pg-h2">
              Harmon to the Pacific.
            </h2>
            <p>
              Purchased by the Calvo family from {BUSINESS.priorOwner} in the {BUSINESS.calvoEra},{" "}
              {BUSINESS.legalName} operates from Harmon Industrial Park as part of {BUSINESS.parentGroup}
            </p>
            <p>
              Alongside Guam&apos;s restaurants, supermarkets, convenience stores, and military installations, they
              distribute Pepsi and Gatorade throughout the Marianas and export to American Samoa, Nauru, Kiribati,
              the Solomon Islands, and Tonga.
            </p>
            <p className="pg-closing-more">
              <Link to="/pepsi-guam/harmon">Plant details &amp; export reach →</Link>
            </p>
          </div>

          <div className="pg-closing-contact">
            <p className="pg-closing-address">{BUSINESS.address}</p>
            <p className="pg-closing-phone">
              <a href={BUSINESS.phoneHref}>{BUSINESS.phone}</a>
            </p>
            <p className="pg-closing-hours">
              Call the Harmon office to confirm hours, delivery schedules, or fountain setup.
            </p>
            <button
              type="button"
              className="pg-btn pg-btn-red"
              onClick={() =>
                onAsk({
                  title: "Ask Pepsi Guam Bottling",
                  about: [
                    ["Address", BUSINESS.shortAddress],
                    ["Phone", BUSINESS.phone],
                  ],
                  question:
                    "We'd like to set up beverage supply on Guam. Can you share delivery schedules, fountain options, and current availability?",
                })
              }
            >
              Ask Pepsi Guam Bottling
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
