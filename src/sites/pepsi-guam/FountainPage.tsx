import { useState } from "react";
import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { CounterWall, type CounterSelection, type CounterSide } from "./CounterWall";
import type { AskRequest } from "./Layout";
import { BUSINESS, PRODUCTS, type ProductLine } from "./data";

interface FountainPageProps {
  onAskProduct: (product: ProductLine) => void;
  onAsk: (req: AskRequest) => void;
}

export function FountainPage({ onAskProduct, onAsk }: FountainPageProps) {
  // Opens directly behind the counter so both sides of the wall work as complete stills
  const [side, setSide] = useState<CounterSide>("behind");
  const [selectedId, setSelectedId] = useState<CounterSelection>("v3");

  const fountainProducts = PRODUCTS.filter((p) => p.group === "fountain");

  return (
    <>
      <CounterWall
        side={side}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onToggleSide={setSide}
        onAskProduct={onAskProduct}
        headingBehind={{
          line1: "Behind the counter.",
          line2: "The rack, hoses & gas.",
          sub: "Tap any 5-gallon bag-in-box carton or the CO2 cylinder to ask Pepsi Guam Bottling about that line.",
        }}
        headingFront={{
          line1: "Front of the counter.",
          line2: "Every valve on the wall.",
          sub: "Each nozzle connects straight through the wall to its syrup box and CO2 supply behind the counter.",
        }}
      />

      <section className="pg-band-white" aria-labelledby="pg-fountain-list-heading">
        <div className="pg-wrap">
          <div className="pg-section-head">
            <h2 id="pg-fountain-list-heading" className="pg-h2">
              Syrups, bases &amp; CO2.
            </h2>
            <p className="pg-section-lede">
              Commercial fountain lines supplied on Guam—including four 5-gallon bag-in-box syrups, three beverage
              bases, and CO2 gas. Ask the Harmon office for current availability, unlisted base pack sizes, and
              dispenser service terms.
            </p>
          </div>

          <ul className="pg-ledger">
            {fountainProducts.map((item) => (
              <li key={item.id} className="pg-ledger-row">
                <div className="pg-ledger-main">
                  <p className="pg-row-name">{item.name}</p>
                  <p className="pg-row-meta">
                    {item.brand}
                    {item.pack ? ` · ${item.pack}` : ` · ${item.category}`}
                  </p>
                  {item.guamNote && <p className="pg-row-note">{item.guamNote}</p>}
                </div>
                <button type="button" className="pg-row-ask" onClick={() => onAskProduct(item)}>
                  Ask
                </button>
              </li>
            ))}
          </ul>

          <div className="pg-callout-strip">
            <p>
              Setting up a new fountain head or scheduling CO2 swaps? Equipment and delivery terms are confirmed
              directly by the Harmon office at{" "}
              <a href={BUSINESS.phoneHref}>{BUSINESS.phone}</a>.
            </p>
            <div className="pg-inline-actions">
              <button
                type="button"
                className="pg-btn pg-btn-red"
                onClick={() =>
                  onAsk({
                    title: "Ask about fountain setup & CO2",
                    about: [
                      ["Plant", BUSINESS.shortAddress],
                      ["Topic", "Fountain equipment, BIB refills & CO2 swaps"],
                    ],
                    question:
                      "We're setting up or servicing a commercial soda fountain on Guam. Can you share equipment options, CO2 cylinder swaps, and delivery terms?",
                  })
                }
              >
                Ask about fountain setup
              </button>
              <Link to="/pepsi-guam/range" className="pg-btn pg-btn-outline">
                <span>Full 26-line lineup</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
