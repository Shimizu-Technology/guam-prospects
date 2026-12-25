import { useState } from "react";
import { Link } from "react-router";
import { ArrowRight, FlipHorizontal2, Phone } from "lucide-react";
import { CounterWall, type CounterSelection, type CounterSide } from "./CounterWall";
import type { AskRequest } from "./Layout";
import { BUSINESS, CO2_UNIT, COUNTER_VALVES, PRODUCTS, type ProductLine } from "./data";

interface FountainPageProps {
  onAskProduct: (product: ProductLine) => void;
  onAsk: (req: AskRequest) => void;
}

export function FountainPage({ onAskProduct, onAsk }: FountainPageProps) {
  // Opens straight to the Behind-the-counter rack & CO2 view!
  const [side, setSide] = useState<CounterSide>("behind");
  const [selectedId, setSelectedId] = useState<CounterSelection>("co2");

  const fountainProducts = PRODUCTS.filter((p) => p.group === "fountain");
  const activeValve = COUNTER_VALVES.find((v) => v.id === selectedId);
  const activeProduct = PRODUCTS.find(
    (p) => p.id === (selectedId === "co2" ? CO2_UNIT.productId : activeValve?.productId),
  );

  const specAccent = selectedId === "co2" ? CO2_UNIT.accent : (activeValve?.accent ?? "#26458E");
  const specSlot = selectedId === "co2" ? "CO2 GAS" : `LINE ${activeValve?.slot ?? "01"}`;
  const specPack = selectedId === "co2" ? CO2_UNIT.pack : (activeValve?.pack ?? "");
  const specName = selectedId === "co2" ? CO2_UNIT.name : (activeValve?.name ?? "");
  const specSummary = selectedId === "co2" ? CO2_UNIT.summary : (activeValve?.summary ?? "");
  const specGuamNote = selectedId === "co2" ? undefined : activeValve?.guamNote;

  return (
    <>
      <section className="pg-hero" aria-labelledby="pg-fountain-heading">
        <div className="pg-wrap pg-hero-grid">
          <div className="pg-hero-head">
            <p className="pg-kicker" style={{ margin: "0 0 6px", color: "var(--pg-lemon)" }}>
              Behind the counter · Post-mix syrups &amp; CO2
            </p>
            <h1 id="pg-fountain-heading" className="pg-hero-title">
              The rack, the hoses,
              <br />
              <em>and the gas.</em>
            </h1>
            <p className="pg-hero-lede">
              Tap any 5-gallon bag-in-box carton or the CO2 cylinder to trace its line up to the counter wall and
              ask Pepsi Guam Bottling about availability, pack sizes, or commercial fountain accounts.
            </p>

            <div className="pg-wall-switch" role="group" aria-label="Counter wall side">
              <button
                type="button"
                aria-pressed={side === "front"}
                onClick={() => setSide("front")}
              >
                <FlipHorizontal2 size={15} aria-hidden="true" />
                <span>Front of counter</span>
              </button>
              <button
                type="button"
                aria-pressed={side === "behind"}
                onClick={() => setSide("behind")}
              >
                <FlipHorizontal2 size={15} aria-hidden="true" />
                <span>Behind the counter</span>
              </button>
            </div>
          </div>

          <div className="pg-hero-stage">
            <CounterWall
              side={side}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onToggleSide={setSide}
            />
          </div>

          <div className="pg-hero-spec">
            <div
              className="pg-spec-panel"
              style={{ ["--pg-spec-accent" as string]: specAccent }}
              aria-live="polite"
            >
              <div className="pg-spec-meta">
                <span>
                  {side === "behind" ? "BACK RACK" : "FRONT VALVE"} · {specSlot}
                </span>
                <span>{specPack}</span>
              </div>
              <p className="pg-spec-name">{specName}</p>
              <p className="pg-spec-summary">{specSummary}</p>
              {specGuamNote && <p className="pg-spec-guam">{specGuamNote}</p>}
              <div className="pg-spec-actions">
                {activeProduct && (
                  <button
                    type="button"
                    className="pg-btn pg-btn-red"
                    onClick={() => onAskProduct(activeProduct)}
                  >
                    Ask about this line
                  </button>
                )}
                <a className="pg-btn pg-btn-ghost-dark pg-mono" href={BUSINESS.phoneHref}>
                  <Phone size={15} aria-hidden="true" />
                  <span>{BUSINESS.phone}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="pg-band-light" aria-labelledby="pg-bib-list-heading">
        <div className="pg-wrap">
          <div className="pg-section-head">
            <div>
              <p className="pg-kicker" style={{ margin: "0 0 8px", color: "var(--pg-red-ink)" }}>
                8 fountain &amp; gas lines supplied on Guam
              </p>
              <h2 id="pg-bib-list-heading" className="pg-h2">
                BIB syrups, bases &amp; CO2.
              </h2>
            </div>
            <p className="pg-section-lede">
              Verified commercial fountain lines supplied by Pepsi Guam Bottling—including 5-gallon BIB syrups
              (Pepsi-Cola, Dr Pepper, Mountain Dew, Mug Root Beer), three fountain beverage bases, and CO2 gas.
              Ask directly for current availability and commercial dispenser terms.
            </p>
          </div>

          <ul className="pg-ledger" style={{ marginTop: "8px" }}>
            {fountainProducts.map((item) => (
              <li key={item.id} className="pg-ledger-row">
                <span className="pg-row-code">{item.code}</span>
                <div>
                  <p className="pg-row-name">{item.name}</p>
                  <p className="pg-row-sub">
                    {item.brand} · {item.sourceLabel}
                  </p>
                  {item.guamCallout && <span className="pg-row-guam-note">{item.guamCallout}</span>}
                </div>
                <span className="pg-row-pack">{item.pack}</span>
                <button type="button" className="pg-row-ask" onClick={() => onAskProduct(item)}>
                  Ask about line
                </button>
              </li>
            ))}
          </ul>

          <div
            style={{
              marginTop: "32px",
              padding: "22px 24px",
              background: "var(--pg-steel)",
              borderLeft: "4px solid var(--pg-cobalt)",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "18px",
              alignItems: "center",
            }}
          >
            <div>
              <p className="pg-kicker" style={{ margin: "0 0 6px", color: "var(--pg-cobalt)" }}>
                What to ask before installing or switching a counter
              </p>
              <p style={{ margin: 0, color: "var(--pg-ink)", fontSize: "0.95rem" }}>
                Dispenser hardware terms, preventive maintenance, CO2 swap schedules, and minimum deliveries are not
                published online. Ask the Harmon office directly with your outlet name and valve count.
              </p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
              <button
                type="button"
                className="pg-btn pg-btn-ink"
                onClick={() =>
                  onAsk({
                    title: "Ask about fountain equipment & CO2 service",
                    about: [
                      ["Location", BUSINESS.shortAddress],
                      ["Inquiry", "Fountain dispenser setup, BIB refills & CO2 supply"],
                    ],
                    question:
                      "We're setting up or servicing a commercial soda fountain on Guam. Can you share equipment options, CO2 cylinder swaps, and BIB delivery terms?",
                  })
                }
              >
                Ask about fountain setup
              </button>
              <Link to="/pepsi-guam/range" className="pg-btn pg-btn-outline">
                <span>All 26 lines</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
