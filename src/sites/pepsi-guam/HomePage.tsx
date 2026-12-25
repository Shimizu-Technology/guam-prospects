import { useState } from "react";
import { Link } from "react-router";
import { ArrowRight, FlipHorizontal2, Phone } from "lucide-react";
import { CounterWall, type CounterSelection, type CounterSide } from "./CounterWall";
import { HarmonLineArt } from "./HarmonLineArt";
import type { AskRequest } from "./Layout";
import {
  BUSINESS,
  CO2_UNIT,
  COUNTER_VALVES,
  HARMON_STATIONS,
  PRODUCTS,
  type HarmonStation,
  type ProductLine,
} from "./data";

interface HomePageProps {
  onAskProduct: (product: ProductLine) => void;
  onAsk: (req: AskRequest) => void;
}

export function HomePage({ onAskProduct, onAsk }: HomePageProps) {
  const [side, setSide] = useState<CounterSide>("front");
  const [selectedId, setSelectedId] = useState<CounterSelection>("v3"); // Dr Pepper first highlights the Guam-specific story!
  const [harmonId, setHarmonId] = useState<HarmonStation["id"]>("chamorro-punch");

  const activeValve = COUNTER_VALVES.find((v) => v.id === selectedId);
  const activeProduct = PRODUCTS.find(
    (p) => p.id === (selectedId === "co2" ? CO2_UNIT.productId : activeValve?.productId),
  );

  const coolerMain = PRODUCTS.filter((p) => p.group === "cooler");
  const coolerGatorade = PRODUCTS.filter((p) => p.group === "gatorade");

  const specAccent = selectedId === "co2" ? CO2_UNIT.accent : (activeValve?.accent ?? "#26458E");
  const specSlot = selectedId === "co2" ? "CO2 GAS" : `LINE ${activeValve?.slot ?? "01"}`;
  const specPack = selectedId === "co2" ? CO2_UNIT.pack : (activeValve?.pack ?? "");
  const specName = selectedId === "co2" ? CO2_UNIT.name : (activeValve?.name ?? "");
  const specSummary = selectedId === "co2" ? CO2_UNIT.summary : (activeValve?.summary ?? "");
  const specGuamNote = selectedId === "co2" ? undefined : activeValve?.guamNote;

  return (
    <>
      {/* ==================== ACT 1: THE COUNTER WALL (HERO) ==================== */}
      <section className="pg-hero" aria-labelledby="pg-hero-heading">
        <div className="pg-wrap pg-hero-grid">
          <div className="pg-hero-head">
            <h1 id="pg-hero-heading" className="pg-hero-title">
              Six nozzles in front.
              <br />
              <em>Boxes and gas</em> behind.
            </h1>
            <p className="pg-hero-lede">
              Pepsi Guam Bottling keeps Guam restaurants, supermarkets, and stores stocked with 5-gallon fountain
              syrups, CO2, locally bottled Harmon drinks, and cooler cases—including Dr Pepper, A&amp;W, and
              Hawaiian Punch.
            </p>

            {/* The one switch that turns the counter around */}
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

          {/* Live Spec Readout for the selected nozzle / BIB box / CO2 tank */}
          <div className="pg-hero-spec">
            <div
              className="pg-spec-panel"
              style={{ ["--pg-spec-accent" as string]: specAccent }}
              aria-live="polite"
            >
              <div className="pg-spec-meta">
                <span>
                  {side === "front" ? "FRONT VALVE" : "BACK RACK"} · {specSlot}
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

      {/* ==================== ACT 2: FILLED IN HARMON (GUAM PRODUCT SEAL 2026) ==================== */}
      <section className="pg-band-light" aria-labelledby="pg-harmon-heading">
        <div className="pg-wrap">
          <div className="pg-section-head">
            <div>
              <p className="pg-kicker" style={{ margin: "0 0 8px", color: "var(--pg-red-ink)" }}>
                2026 Guam Product Seal · 210 Rojas Street
              </p>
              <h2 id="pg-harmon-heading" className="pg-h2">
                Filled in Harmon.
              </h2>
            </div>
            <p className="pg-section-lede">
              Pepsi Guam Bottling still packages beverages and ice on Guam. GEDA&apos;s January and March 2026
              Guam Product Seal directories cover locally bottled soft drinks, Chamorro Punch, Chamorro Cha Lemon
              Tea, drinking water, and packaged ice.
            </p>
          </div>

          <div className="pg-harmon-frame">
            <HarmonLineArt selectedId={harmonId} onSelect={setHarmonId} />

            <div className="pg-harmon-grid">
              {HARMON_STATIONS.map((station) => {
                const active = station.id === harmonId;
                const product = PRODUCTS.find((p) => p.id === station.productId);
                return (
                  <div
                    key={station.id}
                    className="pg-harmon-cell"
                    data-active={active}
                    style={{ ["--station-accent" as string]: station.accent }}
                    onClick={() => setHarmonId(station.id)}
                  >
                    <div>
                      <div
                        className="pg-mono"
                        style={{
                          fontSize: "0.74rem",
                          color: "var(--pg-muted)",
                          display: "flex",
                          justifyContent: "space-between",
                        }}
                      >
                        <span>{station.code}</span>
                        <span>GUAM SEAL 2026</span>
                      </div>
                      <h3
                        className="pg-display"
                        style={{ margin: "8px 0 6px", fontSize: "1.45rem", color: "var(--pg-ink)" }}
                      >
                        {station.name}
                      </h3>
                      <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--pg-muted)", lineHeight: 1.45 }}>
                        {station.detail}
                      </p>
                    </div>

                    <div style={{ display: "grid", gap: "10px", paddingTop: "6px" }}>
                      <span className="pg-mono" style={{ fontSize: "0.76rem", color: "var(--pg-ink)" }}>
                        {station.pack}
                      </span>
                      {product && (
                        <button
                          type="button"
                          className={active ? "pg-btn pg-btn-ink" : "pg-btn pg-btn-outline"}
                          style={{ width: "100%" }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setHarmonId(station.id);
                            onAskProduct(product);
                          }}
                        >
                          Ask about {product.shortName}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== ACT 3: FOR THE COOLER (CANS, BOTTLES & GATORADE) ==================== */}
      <section className="pg-band-steel" aria-labelledby="pg-cooler-heading">
        <div className="pg-wrap">
          <div className="pg-section-head">
            <div>
              <p className="pg-kicker" style={{ margin: "0 0 8px", color: "var(--pg-cobalt)" }}>
                Lines supplied on Guam · 12 oz cans, 20 oz bottles &amp; sports drinks
              </p>
              <h2 id="pg-cooler-heading" className="pg-h2">
                For the cooler.
              </h2>
            </div>
            <div>
              <p className="pg-section-lede">
                On Guam, Pepsi Guam Bottling supplies Keurig Dr Pepper lines (Dr Pepper, Diet Dr Pepper, A&amp;W
                Root Beer, Hawaiian Punch) alongside PepsiCo packaged drinks and seven Gatorade lines. Ask about
                current stock and case packs.
              </p>
              <p style={{ margin: "12px 0 0" }}>
                <Link
                  to="/pepsi-guam/range"
                  className="pg-btn pg-btn-ink"
                  style={{ minHeight: "44px" }}
                >
                  <span>Search all 26 lines</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </p>
            </div>
          </div>

          <div className="pg-cooler-grid">
            <div>
              <div className="pg-subhead">
                <h3>Cans, 20 oz bottles &amp; teas</h3>
                <span className="pg-mono" style={{ fontSize: "0.78rem", color: "var(--pg-muted)" }}>
                  7 LINES SUPPLIED
                </span>
              </div>
              <ul className="pg-ledger">
                {coolerMain.map((item) => (
                  <li key={item.id} className="pg-ledger-row">
                    <span className="pg-row-code">{item.code}</span>
                    <div>
                      <p className="pg-row-name">{item.name}</p>
                      <p className="pg-row-sub">{item.brand}</p>
                      {item.guamCallout && <span className="pg-row-guam-note">{item.guamCallout}</span>}
                    </div>
                    <span className="pg-row-pack">{item.pack}</span>
                    <button
                      type="button"
                      className="pg-row-ask"
                      onClick={() => onAskProduct(item)}
                    >
                      Ask
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="pg-subhead">
                <h3>Gatorade cooler range</h3>
                <span className="pg-mono" style={{ fontSize: "0.78rem", color: "var(--pg-muted)" }}>
                  7 LINES SUPPLIED
                </span>
              </div>
              <ul className="pg-ledger">
                {coolerGatorade.map((item) => (
                  <li key={item.id} className="pg-ledger-row">
                    <span className="pg-row-code">{item.code}</span>
                    <div>
                      <p className="pg-row-name">{item.name}</p>
                      <p className="pg-row-sub">{item.category}</p>
                    </div>
                    <span className="pg-row-pack">Ask about pack</span>
                    <button
                      type="button"
                      className="pg-row-ask"
                      onClick={() => onAskProduct(item)}
                    >
                      Ask
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== ACT 4: FLEET, REACH & DIRECT CONTACT ==================== */}
      <section className="pg-band-navy" aria-labelledby="pg-reach-heading">
        <div className="pg-wrap">
          <div className="pg-section-head">
            <div>
              <p className="pg-kicker" style={{ margin: "0 0 8px", color: "var(--pg-lemon)" }}>
                Harmon plant · Calvo Enterprises since the 1970s
              </p>
              <h2 id="pg-reach-heading" className="pg-h2">
                Ten trucks on Guam. Exports across the Pacific.
              </h2>
            </div>
            <p className="pg-section-lede">
              Out of 210 Rojas Street in Harmon Industrial Park, Pepsi Guam Bottling delivers across Guam&apos;s
              restaurants, supermarkets, convenience stores, and military installations, and exports Pepsi and
              Gatorade across the Marianas and five Pacific island markets.
            </p>
          </div>

          <div className="pg-fact-strip">
            <div className="pg-fact-cell">
              <div className="pg-fact-num">{BUSINESS.fleetUnits}</div>
              <div className="pg-fact-label">
                Active power units &amp; {BUSINESS.fleetDrivers} drivers ({BUSINESS.usdot})
              </div>
            </div>
            <div className="pg-fact-cell">
              <div className="pg-fact-num">{BUSINESS.fleetMiles2023}</div>
              <div className="pg-fact-label">Commercial miles logged in 2023 (FMCSA filing)</div>
            </div>
            <div className="pg-fact-cell">
              <div className="pg-fact-num">2026</div>
              <div className="pg-fact-label">Guam Product Seal permits for drinks, water &amp; ice</div>
            </div>
            <div className="pg-fact-cell">
              <div className="pg-fact-num">5+</div>
              <div className="pg-fact-label">
                Pacific export markets beyond the Marianas
              </div>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "24px",
              marginTop: "28px",
              paddingTop: "24px",
              borderTop: "1px solid var(--pg-line-dark)",
              alignItems: "center",
            }}
          >
            <div>
              <p className="pg-kicker" style={{ margin: "0 0 6px", color: "#93a9d4" }}>
                Ready to check fountain supply or open an account?
              </p>
              <p style={{ margin: 0, color: "#dce6f8", fontSize: "0.98rem" }}>
                Call the Harmon office at{" "}
                <a href={BUSINESS.phoneHref} style={{ color: "#ffffff", fontWeight: 700 }}>
                  {BUSINESS.phone}
                </a>{" "}
                or preview a message with your business name and what you need.
              </p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", justifyContent: "flex-start" }}>
              <button
                type="button"
                className="pg-btn pg-btn-red"
                onClick={() =>
                  onAsk({
                    title: "Ask about fountain & wholesale supply",
                    about: [
                      ["Location", BUSINESS.shortAddress],
                      ["Topic", "New account, fountain BIBs, CO2, or cooler cases"],
                    ],
                    question:
                      "We're looking to set up beverage supply on Guam. Can you share account requirements, delivery days, and current availability?",
                  })
                }
              >
                Ask Pepsi Guam Bottling
              </button>
              <Link to="/pepsi-guam/fountain" className="pg-btn pg-btn-ghost-dark">
                <span>See behind the counter</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link to="/pepsi-guam/harmon" className="pg-btn pg-btn-ghost-dark">
                <span>Harmon plant &amp; exports</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
