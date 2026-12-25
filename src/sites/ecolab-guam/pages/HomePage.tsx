import { useState } from "react";
import { Link } from "react-router";
import { DishroomSchematic } from "../components/DishroomSchematic";
import { SixPadIndex } from "../components/SixPadIndex";
import { StripReader, type AskPayload } from "../components/StripReader";
import {
  BRANCH,
  CONFIRM_WITH_HARMON,
  LABEL_AUTHORITY_LINE,
  PADS,
  PROGRAMS,
  PUBLIC_GUAM_RECORDS,
  SANITIZER_SPECS,
  type PadId,
  type SanitizerMode,
} from "../data";

export function HomePage({ onAsk }: { onAsk: (payload: AskPayload) => void }) {
  const [mode, setMode] = useState<SanitizerMode>("chlorine");
  const [readingByMode, setReadingByMode] = useState<Record<SanitizerMode, number>>({
    chlorine: SANITIZER_SPECS.chlorine.defaultReadingIndex,
    quat: SANITIZER_SPECS.quat.defaultReadingIndex,
  });
  const [selectedPad, setSelectedPad] = useState<PadId>("dish-machine");

  const activePad = PADS.find((p) => p.id === selectedPad) ?? PADS[0]!;
  const padPrograms = PROGRAMS.filter((item) => item.pad === activePad.id);

  const counts: Record<PadId, number> = {
    "dish-machine": PROGRAMS.filter((p) => p.pad === "dish-machine").length,
    "sinks-surfaces": PROGRAMS.filter((p) => p.pad === "sinks-surfaces").length,
    bar: PROGRAMS.filter((p) => p.pad === "bar").length,
    laundry: PROGRAMS.filter((p) => p.pad === "laundry").length,
    hands: PROGRAMS.filter((p) => p.pad === "hands").length,
    pests: PROGRAMS.filter((p) => p.pad === "pests").length,
  };

  return (
    <>
      {/* Band 1 — Clinical White Opening: Strip Reader */}
      <section className="eg-hero" aria-labelledby="eg-home-h1">
        <div className="eg-wrap">
          <div className="eg-hero-grid">
            {/* Lead column: headline + 2-station toggle right at the top on mobile & desktop */}
            <div className="eg-hero-lead">
              <h1 id="eg-home-h1" className="eg-h1">
                What did your strip read?
              </h1>
              <p className="eg-hero-lede">
                Compare your dishmachine chlorine or third-sink quat strip against the Ecolab label, then call Harmon.
              </p>

              {/* Station selector */}
              <div className="eg-mode-switch" role="group" aria-label="Choose sanitizer station">
                <button
                  type="button"
                  className="eg-mode-btn"
                  aria-pressed={mode === "chlorine"}
                  onClick={() => setMode("chlorine")}
                >
                  <strong>Dish machine</strong>
                  <span>Chlorine · 50–200 ppm</span>
                </button>
                <button
                  type="button"
                  className="eg-mode-btn"
                  aria-pressed={mode === "quat"}
                  onClick={() => setMode("quat")}
                >
                  <strong>Third sink</strong>
                  <span>Quat · 150–400 ppm</span>
                </button>
              </div>
            </div>

            {/* Right column on desktop / second item on mobile so the strip sits above the fold! */}
            <div className="eg-hero-instrument">
              <StripReader
                mode={mode}
                readingIndex={readingByMode[mode]}
                onReadingChange={(nextIndex) =>
                  setReadingByMode((prev) => ({
                    ...prev,
                    [mode]: nextIndex,
                  }))
                }
                onAsk={onAsk}
              />
            </div>

            {/* Contact ledger & quick links: sits neatly in bottom-left on desktop, cleanly below strip on mobile */}
            <div className="eg-hero-aside">
              <dl className="eg-hero-meta">
                <div className="eg-hero-meta-item">
                  <dt>Guam branch</dt>
                  <dd>
                    <a href={BRANCH.phoneHref} className="eg-mono">
                      {BRANCH.phoneDisplay}
                    </a>
                    <span style={{ display: "block", fontSize: "0.8125rem", fontWeight: 400, color: "var(--eg-muted)" }}>
                      193 Rojas St., Harmon Industrial Park
                    </span>
                  </dd>
                </div>
                <div className="eg-hero-meta-item">
                  <dt>24/7/365 U.S. line</dt>
                  <dd>
                    <a href={BRANCH.hotlineHref} className="eg-mono">
                      {BRANCH.hotlineDisplay}
                    </a>
                    <span style={{ display: "block", fontSize: "0.8125rem", fontWeight: 400, color: "var(--eg-muted)" }}>
                      Ecolab U.S. customer service
                    </span>
                  </dd>
                </div>
              </dl>

              <div className="eg-hero-summary">
                <div className="eg-hero-summary-row">
                  <span className="eg-mono" style={{ fontSize: "0.74rem", color: "var(--eg-blue-dark)" }}>
                    CHLORINE · 1677-52-541
                  </span>
                  <span style={{ fontSize: "0.85rem", color: "var(--eg-navy)" }}>
                    100 ppm target · 50–200 ppm · auto dispense
                  </span>
                </div>
                <div className="eg-hero-summary-row">
                  <span className="eg-mono" style={{ fontSize: "0.74rem", color: "#9E1420" }}>
                    QUAT · 1677-198
                  </span>
                  <span style={{ fontSize: "0.85rem", color: "var(--eg-navy)" }}>
                    150–400 / 200–400 ppm · min. 1 min contact
                  </span>
                </div>
              </div>

              <div style={{ marginTop: "14px", display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "center" }}>
                <Link to="/ecolab-guam/ranges" style={{ color: "var(--eg-blue-dark)", fontWeight: 600, fontSize: "0.9375rem" }}>
                  Full EPA label table →
                </Link>
                <Link to="/ecolab-guam/programs" style={{ color: "var(--eg-muted)", fontWeight: 500, fontSize: "0.9375rem" }}>
                  Browse all 17 lines →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 2 — Cool Lab Tint: Six-Pad Strip Index */}
      <section className="eg-pad-band" aria-labelledby="eg-pads-h2">
        <div className="eg-wrap">
          <div className="eg-section-head">
            <div>
              <h2 id="eg-pads-h2" className="eg-h2">
                Six pads across the property.
              </h2>
              <p style={{ margin: "10px 0 0", color: "var(--eg-muted)", maxWidth: "56ch" }}>
                Pick a station pad to see the Ecolab U.S. programs documented for that area and ask Harmon what is
                stocked or serviced locally on Guam.
              </p>
            </div>
            <Link to="/ecolab-guam/programs" className="eg-btn eg-btn-outline">
              Search all 17 programs &amp; codes
            </Link>
          </div>

          <SixPadIndex selectedPad={selectedPad} onSelect={setSelectedPad} counts={counts} />

          <div className="eg-pad-detail" aria-live="polite">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span
                  style={{
                    width: "14px",
                    height: "14px",
                    borderRadius: "2px",
                    background: activePad.color,
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                />
                <span className="eg-mono" style={{ fontSize: "0.8rem", color: "var(--eg-muted)" }}>
                  PAD {activePad.code} · {activePad.label.toUpperCase()}
                </span>
              </div>
              <h3 className="eg-display" style={{ margin: "10px 0 0", fontSize: "clamp(1.4rem, 1.15rem + 1vw, 1.95rem)" }}>
                {activePad.label}
              </h3>
              <p style={{ margin: "12px 0 0", color: "var(--eg-ink)" }}>{activePad.summary}</p>
              <p
                style={{
                  margin: "12px 0 0",
                  padding: "10px 12px",
                  background: activePad.tint,
                  borderLeft: `3px solid ${activePad.color}`,
                  fontSize: "0.875rem",
                  color: "var(--eg-navy)",
                }}
              >
                {activePad.localStatus}
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "18px" }}>
                <button
                  type="button"
                  className="eg-btn eg-btn-primary"
                  onClick={() =>
                    onAsk({
                      title: `Ask Harmon about ${activePad.label}`,
                      about: [
                        ["Station pad", `${activePad.code} · ${activePad.label}`],
                        ["Scope", activePad.featuredPrograms.join("; ")],
                      ],
                      question: `Which Ecolab ${activePad.label.toLowerCase()} products or service programs are available locally through the Harmon branch?`,
                    })
                  }
                >
                  Ask Harmon about {activePad.label.toLowerCase()}
                </button>
                <Link to={`/ecolab-guam/programs?pad=${activePad.id}`} className="eg-btn eg-btn-outline">
                  See {padPrograms.length} {padPrograms.length === 1 ? "line" : "lines"}
                </Link>
              </div>
            </div>

            <div>
              <p className="eg-mono" style={{ margin: 0, fontSize: "0.75rem", color: "var(--eg-muted)", letterSpacing: "0.06em" }}>
                DOCUMENTED LINES IN THIS PAD ({padPrograms.length})
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: "10px 0 0", borderTop: "1px solid var(--eg-line)" }}>
                {padPrograms.map((item) => (
                  <li
                    key={item.id}
                    style={{
                      padding: "11px 0",
                      borderBottom: "1px solid var(--eg-line)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "12px",
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ display: "block", fontSize: "0.9375rem", color: "var(--eg-navy)", lineHeight: 1.3 }}>
                        {item.name}
                      </strong>
                      <span className="eg-mono" style={{ display: "block", fontSize: "0.78rem", color: "var(--eg-muted)", marginTop: "3px" }}>
                        {item.epaRegNo ? `${item.epaRegNo} · ` : ""}
                        {item.packOrScope}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="eg-btn eg-btn-outline"
                      style={{ minHeight: "44px", padding: "6px 14px", fontSize: "0.875rem", flexShrink: 0 }}
                      onClick={() =>
                        onAsk({
                          title: `Ask about ${item.name}`,
                          about: [
                            ["Product / Program", item.name],
                            ...(item.epaRegNo
                              ? ([["EPA Reg. No.", item.epaRegNo.replace(/^EPA Reg\. No\.\s*/i, "")]] as [string, string][])
                              : []),
                            ["Pack / Scope", item.packOrScope],
                          ],
                          question: `Is ${item.name} available locally through Ecolab Guam at Harmon?`,
                        })
                      }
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

      {/* Band 3 — Institutional Navy: Dishroom & 3rd-Sink Technical Schematic */}
      <section className="eg-dark-band" aria-labelledby="eg-schematic-h2">
        <div className="eg-wrap">
          <div className="eg-section-head">
            <div>
              <h2 id="eg-schematic-h2" className="eg-h2">
                Two kitchen stations, two label ranges.
              </h2>
              <p className="eg-dark-muted" style={{ margin: "10px 0 0", maxWidth: "60ch" }}>
                Every range below comes straight from Ecolab&rsquo;s registered product label or sell sheet. Keep the
                physical label on the wall beside the dispenser.
              </p>
            </div>
            <Link to="/ecolab-guam/ranges" className="eg-btn eg-btn-on-dark">
              Open label range sheet
            </Link>
          </div>

          <DishroomSchematic />

          <div className="eg-range-table">
            <div className="eg-range-col" data-tone="chlorine">
              <h3 className="eg-display" style={{ margin: 0, fontSize: "1.4rem", color: "#FFFFFF" }}>
                {SANITIZER_SPECS.chlorine.productName}
              </h3>
              <p className="eg-mono" style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "#7CC4FF" }}>
                {SANITIZER_SPECS.chlorine.epaRegNo} · {SANITIZER_SPECS.chlorine.activeIngredientOrType}
              </p>
              <dl className="eg-spec-dl">
                <div>
                  <dt>Final rinse</dt>
                  <dd>Inject at 100 ppm available chlorine. Do not fall below 50 ppm; do not exceed 200 ppm.</dd>
                </div>
                <div>
                  <dt>Dispensing</dt>
                  <dd>Formulated for use with automatic dispensing systems. Periodically test rinse solution with a suitable test kit.</dd>
                </div>
                <div>
                  <dt>Material note</dt>
                  <dd>Do not use on silver or silverplate.</dd>
                </div>
                <div>
                  <dt>Pack / Code</dt>
                  <dd className="eg-mono">{SANITIZER_SPECS.chlorine.packCode}</dd>
                </div>
              </dl>
            </div>

            <div className="eg-range-col" data-tone="quat">
              <h3 className="eg-display" style={{ margin: 0, fontSize: "1.4rem", color: "#FFFFFF" }}>
                {SANITIZER_SPECS.quat.productName}
              </h3>
              <p className="eg-mono" style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "#FCA5A5" }}>
                {SANITIZER_SPECS.quat.epaRegNo} · No-rinse quat concentrate
              </p>
              <dl className="eg-spec-dl">
                <div>
                  <dt>E. coli / S. aureus</dt>
                  <dd>150–400 ppm active quat (0.26–0.68 oz per 1 gal of 400 ppm hard water).</dd>
                </div>
                <div>
                  <dt>Broad spectrum</dt>
                  <dd>200–400 ppm active quat (0.35–0.68 oz per gal of 500 ppm hard water).</dd>
                </div>
                <div>
                  <dt>Contact time</dt>
                  <dd>At least a 1-minute contact time. For 3rd-sink warewashing, spray-and-wipe, and mop buckets.</dd>
                </div>
                <div>
                  <dt>Pick codes</dt>
                  <dd className="eg-mono">6117781 · 6100536 · 6117718 · 6102194</dd>
                </div>
              </dl>
            </div>
          </div>

          <p className="eg-dark-muted" style={{ margin: "22px 0 0", fontSize: "0.875rem" }}>
            {LABEL_AUTHORITY_LINE}
          </p>
        </div>
      </section>

      {/* Band 4 — Harmon Branch & Local Record */}
      <section className="eg-branch-band" aria-labelledby="eg-harmon-h2">
        <div className="eg-wrap">
          <div className="eg-two-col">
            <div>
              <h2 id="eg-harmon-h2" className="eg-h2">
                Harmon branch, and the 24/7 U.S. line.
              </h2>
              <p style={{ margin: "12px 0 20px", color: "var(--eg-muted)", maxWidth: "50ch" }}>
                Ecolab&rsquo;s Guam branch sits on Rojas Street in Harmon Industrial Park. Local branch hours and exact
                warehouse inventory are not published on ecolab.com, so call or ask before sending a truck.
              </p>

              <dl className="eg-ledger">
                <div>
                  <dt>Entity</dt>
                  <dd>
                    <strong>{BRANCH.legalName}</strong>
                  </dd>
                </div>
                <div>
                  <dt>Street</dt>
                  <dd>{BRANCH.streetAddress}</dd>
                </div>
                <div>
                  <dt>Mailing</dt>
                  <dd>{BRANCH.mailingAddress}</dd>
                </div>
                <div>
                  <dt>Local tel</dt>
                  <dd className="eg-mono">
                    <a href={BRANCH.phoneHref} style={{ color: "var(--eg-blue-dark)", fontWeight: 600 }}>
                      {BRANCH.phoneDisplay}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>Local fax</dt>
                  <dd className="eg-mono">{BRANCH.faxDisplay}</dd>
                </div>
                <div>
                  <dt>24/7/365 U.S.</dt>
                  <dd className="eg-mono">
                    <a href={BRANCH.hotlineHref} style={{ color: "var(--eg-blue-dark)", fontWeight: 600 }}>
                      {BRANCH.hotlineDisplay}
                    </a>
                  </dd>
                </div>
              </dl>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "20px" }}>
                <button
                  type="button"
                  className="eg-btn eg-btn-navy"
                  onClick={() =>
                    onAsk({
                      title: "Ask Ecolab Guam (Harmon branch)",
                      about: [
                        ["Branch", `${BRANCH.legalName} · ${BRANCH.streetAddress}`],
                        ["Telephone", BRANCH.phoneDisplay],
                      ],
                      question: "Can you confirm local Harmon hours, will-call pickup rules, and stocked items for our kitchen?",
                    })
                  }
                >
                  Ask the Harmon office
                </button>
                <Link to="/ecolab-guam/branch" className="eg-btn eg-btn-outline">
                  Branch details &amp; public records
                </Link>
              </div>
            </div>

            <div>
              <h3 className="eg-display" style={{ margin: 0, fontSize: "1.35rem", color: "var(--eg-navy)" }}>
                Confirm directly with Harmon
              </h3>
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: "12px 0 28px",
                  borderTop: "1px solid var(--eg-line-strong)",
                }}
              >
                {CONFIRM_WITH_HARMON.map((line, i) => (
                  <li
                    key={line}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "32px 1fr",
                      gap: "10px",
                      padding: "12px 0",
                      borderBottom: "1px solid var(--eg-line)",
                      fontSize: "0.9375rem",
                    }}
                  >
                    <span className="eg-mono" style={{ color: "var(--eg-blue-dark)", fontSize: "0.8rem" }}>
                      0{i + 1}
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>

              <h3 className="eg-display" style={{ margin: 0, fontSize: "1.35rem", color: "var(--eg-navy)" }}>
                Published Guam record
              </h3>
              <dl className="eg-ledger" style={{ marginTop: "12px" }}>
                {PUBLIC_GUAM_RECORDS.slice(0, 3).map((rec) => (
                  <div key={rec.factId}>
                    <dt>{rec.label}</dt>
                    <dd style={{ fontSize: "0.9rem" }}>{rec.detail}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
