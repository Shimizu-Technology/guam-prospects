import { useState } from "react";
import { MapPin, Phone } from "lucide-react";
import { HarmonLineArt } from "./HarmonLineArt";
import type { AskRequest } from "./Layout";
import { BUSINESS, HARMON_STATIONS, PRODUCTS, type HarmonStation, type ProductLine } from "./data";

interface HarmonPageProps {
  onAskProduct: (product: ProductLine) => void;
  onAsk: (req: AskRequest) => void;
}

export function HarmonPage({ onAskProduct, onAsk }: HarmonPageProps) {
  const [stationId, setStationId] = useState<HarmonStation["id"]>("chamorro-cha");
  const activeStation = HARMON_STATIONS.find((s) => s.id === stationId) ?? HARMON_STATIONS[0]!;
  const activeProduct = PRODUCTS.find((p) => p.id === activeStation.productId);

  return (
    <>
      <section className="pg-band-navy" style={{ paddingBlock: "clamp(32px, 5vw, 60px)" }} aria-labelledby="pg-plant-heading">
        <div className="pg-wrap">
          <div className="pg-section-head">
            <div>
              <p className="pg-kicker" style={{ margin: "0 0 8px", color: "var(--pg-lemon)" }}>
                {BUSINESS.legalName}
              </p>
              <h1 id="pg-plant-heading" className="pg-h2">
                210 Rojas Street, Harmon Industrial Park.
              </h1>
            </div>
            <p className="pg-section-lede">
              Purchased by the Calvo family from {BUSINESS.priorOwner} in the {BUSINESS.calvoEra} and operating
              today as part of {BUSINESS.parentGroup}, {BUSINESS.tradeName} manufactures and distributes out of
              Harmon Industrial Park in Tamuning.
            </p>
          </div>

          <div className="pg-fact-strip">
            <div className="pg-fact-cell">
              <div className="pg-fact-num">
                <a href={BUSINESS.phoneHref} style={{ color: "inherit", textDecoration: "none" }}>
                  646-6941
                </a>
              </div>
              <div className="pg-fact-label">Main office · {BUSINESS.phone}</div>
            </div>
            <div className="pg-fact-cell">
              <div className="pg-fact-num">
                {BUSINESS.fleetUnits} / {BUSINESS.fleetDrivers}
              </div>
              <div className="pg-fact-label">
                Power units &amp; commercial drivers ({BUSINESS.usdot})
              </div>
            </div>
            <div className="pg-fact-cell">
              <div className="pg-fact-num">{BUSINESS.fleetMiles2023}</div>
              <div className="pg-fact-label">Miles logged in 2023 (FMCSA MCS-150, {BUSINESS.fleetFilingDate})</div>
            </div>
            <div className="pg-fact-cell">
              <div className="pg-fact-num">1970s</div>
              <div className="pg-fact-label">Calvo Enterprises family ownership on Guam</div>
            </div>
          </div>
        </div>
      </section>

      <section className="pg-band-light" aria-labelledby="pg-contact-heading">
        <div className="pg-wrap">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
              gap: "36px",
              alignItems: "start",
            }}
          >
            <div>
              <p className="pg-kicker" style={{ margin: "0 0 8px", color: "var(--pg-red-ink)" }}>
                Direct contact
              </p>
              <h2 id="pg-contact-heading" className="pg-h2">
                Reach the Harmon office.
              </h2>
              <p style={{ margin: "14px 0 0", color: "var(--pg-muted)", maxWidth: "48ch" }}>
                Operating hours, foodservice extensions, delivery schedules, and whether walk-in cash-and-carry
                pickup is available are not published online. Call the main number or preview a wholesale inquiry
                below.
              </p>

              <dl
                style={{
                  margin: "22px 0 0",
                  borderTop: "1px solid var(--pg-line-strong)",
                }}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "110px 1fr",
                    gap: "12px",
                    padding: "13px 0",
                    borderBottom: "1px solid var(--pg-line)",
                  }}
                >
                  <dt className="pg-mono" style={{ fontSize: "0.78rem", color: "var(--pg-muted)" }}>
                    PHONE
                  </dt>
                  <dd style={{ margin: 0, fontWeight: 700 }}>
                    <a
                      href={BUSINESS.phoneHref}
                      className="pg-mono"
                      style={{ color: "var(--pg-ink)", textDecoration: "underline", textUnderlineOffset: "4px" }}
                    >
                      {BUSINESS.phone}
                    </a>
                  </dd>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "110px 1fr",
                    gap: "12px",
                    padding: "13px 0",
                    borderBottom: "1px solid var(--pg-line)",
                  }}
                >
                  <dt className="pg-mono" style={{ fontSize: "0.78rem", color: "var(--pg-muted)" }}>
                    ADDRESS
                  </dt>
                  <dd style={{ margin: 0, fontWeight: 600 }}>{BUSINESS.address}</dd>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "110px 1fr",
                    gap: "12px",
                    padding: "13px 0",
                    borderBottom: "1px solid var(--pg-line)",
                  }}
                >
                  <dt className="pg-mono" style={{ fontSize: "0.78rem", color: "var(--pg-muted)" }}>
                    CARRIER ID
                  </dt>
                  <dd className="pg-mono" style={{ margin: 0, fontSize: "0.9rem" }}>
                    {BUSINESS.usdot} (Active private fleet)
                  </dd>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "110px 1fr",
                    gap: "12px",
                    padding: "13px 0",
                    borderBottom: "1px solid var(--pg-line)",
                  }}
                >
                  <dt className="pg-mono" style={{ fontSize: "0.78rem", color: "var(--pg-muted)" }}>
                    HOURS
                  </dt>
                  <dd style={{ margin: 0, color: "var(--pg-muted)" }}>Confirm office &amp; dock hours by phone</dd>
                </div>
              </dl>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "20px" }}>
                <a className="pg-btn pg-btn-ink pg-mono" href={BUSINESS.phoneHref}>
                  <Phone size={15} aria-hidden="true" />
                  <span>Call {BUSINESS.phone}</span>
                </a>
                <button
                  type="button"
                  className="pg-btn pg-btn-red"
                  onClick={() =>
                    onAsk({
                      title: "Message Pepsi Guam Bottling",
                      about: [
                        ["Plant", BUSINESS.shortAddress],
                        ["Phone", BUSINESS.phone],
                      ],
                      question:
                        "We'd like to ask about setting up a Guam wholesale beverage account, office hours, and delivery schedule.",
                    })
                  }
                >
                  Preview wholesale message
                </button>
              </div>
            </div>

            <div>
              <p className="pg-kicker" style={{ margin: "0 0 8px", color: "var(--pg-cobalt)" }}>
                Marianas &amp; Pacific island exports
              </p>
              <h2 className="pg-h2">Beyond Guam.</h2>
              <p style={{ margin: "14px 0 0", color: "var(--pg-muted)" }}>
                Under {BUSINESS.parentGroup}, Pepsi and Gatorade distribution extends beyond Guam throughout the
                Marianas and across five Pacific island markets. In the Northern Mariana Islands, sister company{" "}
                <strong>{BUSINESS.sisterCompany}</strong> (a subsidiary of Mid Pacific Distributors, Inc.) distributes
                Pepsi alongside its other brands.
              </p>

              <div
                style={{
                  marginTop: "20px",
                  padding: "18px 20px",
                  background: "var(--pg-steel)",
                  border: "1px solid var(--pg-line)",
                  borderRadius: "3px",
                }}
              >
                <p className="pg-kicker" style={{ margin: "0 0 10px", color: "var(--pg-ink)" }}>
                  <MapPin size={13} style={{ display: "inline", verticalAlign: "-2px", marginRight: "6px" }} aria-hidden="true" />
                  Published export markets
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {["Guam", "Northern Mariana Islands (via PTC)", ...BUSINESS.exportMarkets].map((island) => (
                    <span
                      key={island}
                      className="pg-mono"
                      style={{
                        padding: "5px 10px",
                        background: "#ffffff",
                        border: "1px solid var(--pg-line-strong)",
                        borderRadius: "2px",
                        fontSize: "0.8rem",
                        color: "var(--pg-ink)",
                      }}
                    >
                      {island}
                    </span>
                  ))}
                </div>
                <div style={{ marginTop: "16px" }}>
                  <button
                    type="button"
                    className="pg-btn pg-btn-outline"
                    onClick={() =>
                      onAsk({
                        title: "Ask about Pacific island export",
                        about: [
                          ["Export lines", "Pepsi & Gatorade"],
                          ["Markets", `Marianas & ${BUSINESS.exportMarkets.join(", ")}`],
                        ],
                        question:
                          "We're inquiring about export availability and shipping arrangements for Pepsi and Gatorade.",
                      })
                    }
                  >
                    Ask about export orders
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="pg-band-steel" aria-labelledby="pg-seal-heading">
        <div className="pg-wrap">
          <div className="pg-section-head">
            <div>
              <p className="pg-kicker" style={{ margin: "0 0 8px", color: "var(--pg-red-ink)" }}>
                GEDA Guam Product Seal · Jan &amp; Mar 2026
              </p>
              <h2 id="pg-seal-heading" className="pg-h2">
                Packaged on Guam.
              </h2>
            </div>
            <p className="pg-section-lede">
              Tap a station on the Harmon bottling line to inspect the 2026 Guam Product Seal lines or ask about
              bottle sizes, bag weights, and case counts.
            </p>
          </div>

          <div className="pg-harmon-frame">
            <HarmonLineArt selectedId={stationId} onSelect={setStationId} />
            <div
              style={{
                padding: "20px 24px",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "16px",
                background: "#ffffff",
              }}
            >
              <div>
                <p className="pg-mono" style={{ margin: 0, fontSize: "0.76rem", color: "var(--pg-muted)" }}>
                  {activeStation.code} · {activeStation.permitNote}
                </p>
                <p className="pg-display" style={{ margin: "4px 0 4px", fontSize: "1.65rem" }}>
                  {activeStation.name}
                </p>
                <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--pg-muted)" }}>
                  {activeStation.detail} ({activeStation.pack})
                </p>
              </div>
              {activeProduct && (
                <button type="button" className="pg-btn pg-btn-red" onClick={() => onAskProduct(activeProduct)}>
                  Ask about {activeProduct.shortName}
                </button>
              )}
            </div>
          </div>

          {/* Participating Guam restaurants & stores from f12 */}
          <div
            style={{
              marginTop: "32px",
              paddingTop: "24px",
              borderTop: "1px solid var(--pg-line-strong)",
            }}
          >
            <p className="pg-kicker" style={{ margin: "0 0 8px", color: "var(--pg-muted)" }}>
              Across Guam — participating stores &amp; dining rooms from pepsi-guam.com
            </p>
            <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--pg-ink)", lineHeight: 1.65 }}>
              <strong>Retail:</strong> {BUSINESS.participatingRetail.join(" · ")}.{" "}
              <strong>Restaurants:</strong> {BUSINESS.participatingDining.join(" · ")}. Also an active commercial
              supplier to U.S. military installations on Guam (DLA).
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
