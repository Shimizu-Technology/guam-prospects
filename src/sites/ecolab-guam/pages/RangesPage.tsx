import { useState } from "react";
import { StripReader, type AskPayload } from "../components/StripReader";
import {
  BRANCH,
  LABEL_AUTHORITY_LINE,
  OASIS_146_BROAD_PATHOGENS,
  SANITIZER_SPECS,
  type SanitizerMode,
} from "../data";

export function RangesPage({ onAsk }: { onAsk: (payload: AskPayload) => void }) {
  const [mode, setMode] = useState<SanitizerMode>("chlorine");
  const [readingIndex, setReadingIndex] = useState(SANITIZER_SPECS.chlorine.defaultReadingIndex);

  function switchMode(next: SanitizerMode) {
    setMode(next);
    setReadingIndex(SANITIZER_SPECS[next].defaultReadingIndex);
  }

  return (
    <>
      <section style={{ background: "var(--eg-white)", borderBottom: "1px solid var(--eg-line)", paddingBlock: "clamp(28px, 4vw, 52px)" }}>
        <div className="eg-wrap">
          <h1 className="eg-h1" style={{ maxWidth: "22ch" }}>
            EPA label ranges for kitchen sanitizers.
          </h1>
          <p className="eg-hero-lede" style={{ maxWidth: "62ch" }}>
            Concentrations, water-hardness dilutions, contact times, and restrictions taken directly from Ecolab&rsquo;s
            registered EPA product labels and sell sheets. {LABEL_AUTHORITY_LINE}
          </p>
        </div>
      </section>

      {/* Detailed Label Cards in clean editorial two-column ledger */}
      <section style={{ background: "var(--eg-ice)", borderBottom: "1px solid var(--eg-line)", paddingBlock: "clamp(32px, 5vw, 60px)" }}>
        <div className="eg-wrap">
          <div className="eg-two-col">
            {/* Chlorine Label Spec */}
            <article
              style={{
                background: "var(--eg-white)",
                border: "1px solid var(--eg-line-strong)",
                borderTop: "4px solid #006BD3",
                borderRadius: "4px",
                padding: "24px",
              }}
            >
              <p className="eg-mono" style={{ margin: 0, fontSize: "0.78rem", color: "var(--eg-blue-dark)" }}>
                DISH MACHINE · LOW-TEMP CHLORINE · EPA REG. NO. 1677-52-541
              </p>
              <h2 className="eg-display" style={{ margin: "8px 0 0", fontSize: "1.6rem" }}>
                Low Temp Dishmachine Sanitizer
              </h2>
              <dl className="eg-ledger" style={{ marginTop: "16px" }}>
                <div>
                  <dt>Active</dt>
                  <dd>8.4% sodium hypochlorite</dd>
                </div>
                <div>
                  <dt>Target</dt>
                  <dd className="eg-mono">
                    <strong>100 ppm available chlorine</strong> (final rinse injection)
                  </dd>
                </div>
                <div>
                  <dt>Minimum</dt>
                  <dd className="eg-mono">Must not fall below 50 ppm (test periodically with a suitable test kit)</dd>
                </div>
                <div>
                  <dt>Maximum</dt>
                  <dd className="eg-mono">Do not exceed 200 ppm</dd>
                </div>
                <div>
                  <dt>Dispensing</dt>
                  <dd>Formulated for use with automatic dispensing systems</dd>
                </div>
                <div>
                  <dt>Restrictions</dt>
                  <dd>Do not use on silver or silverplate</dd>
                </div>
                <div>
                  <dt>Product No.</dt>
                  <dd className="eg-mono">8000016 · 5 US gal (18.9 L)</dd>
                </div>
              </dl>
              <div style={{ marginTop: "18px", display: "flex", flexWrap: "wrap", gap: "10px" }}>
                <button
                  type="button"
                  className="eg-btn eg-btn-primary"
                  onClick={() =>
                    onAsk({
                      title: "Ask about Low Temp Dishmachine Sanitizer",
                      about: [
                        ["Product", "Low Temp Dishmachine Sanitizer"],
                        ["EPA Reg. No.", "EPA Reg. No. 1677-52-541"],
                        ["Product No.", "8000016 · 5 US gal (18.9 L)"],
                      ],
                      question: "Is Low Temp Dishmachine Sanitizer (Product No. 8000016) stocked at the Harmon branch?",
                    })
                  }
                >
                  Ask Harmon about this sanitizer
                </button>
              </div>
            </article>

            {/* Quat Label Spec */}
            <article
              style={{
                background: "var(--eg-white)",
                border: "1px solid var(--eg-line-strong)",
                borderTop: "4px solid #C81E2B",
                borderRadius: "4px",
                padding: "24px",
              }}
            >
              <p className="eg-mono" style={{ margin: 0, fontSize: "0.78rem", color: "#9E1420" }}>
                3RD SINK &amp; SURFACES · NO-RINSE QUAT · EPA REG. NO. 1677-198
              </p>
              <h2 className="eg-display" style={{ margin: "8px 0 0", fontSize: "1.6rem" }}>
                Oasis™ 146 Multi-Quat Sanitizer
              </h2>
              <dl className="eg-ledger" style={{ marginTop: "16px" }}>
                <div>
                  <dt>Type</dt>
                  <dd>Concentrated no-rinse quaternary ammonium sanitizer (3rd sink, spray-and-wipe, mop buckets)</dd>
                </div>
                <div>
                  <dt>150–400 ppm</dt>
                  <dd>
                    <span className="eg-mono">0.26–0.68 oz / 1 gal</span> in 400 ppm hard water — effective against{" "}
                    <em>E. coli</em> and <em>S. aureus</em> on food-contact surfaces
                  </dd>
                </div>
                <div>
                  <dt>200–400 ppm</dt>
                  <dd>
                    <span className="eg-mono">0.35–0.68 oz / 1 gal</span> in 500 ppm hard water — broader foodborne
                    pathogens listed below
                  </dd>
                </div>
                <div>
                  <dt>Contact time</dt>
                  <dd>
                    <strong>At least 1 minute</strong>
                  </dd>
                </div>
                <div>
                  <dt>Pick codes</dt>
                  <dd className="eg-mono">
                    6117781 (4×1 gal / 1 gal) · 6100536 (1×2.5 gal) · 6117718 (15 gal) · 6102194 (6×64 oz / 2×64 oz)
                  </dd>
                </div>
              </dl>
              <div style={{ marginTop: "18px", display: "flex", flexWrap: "wrap", gap: "10px" }}>
                <button
                  type="button"
                  className="eg-btn eg-btn-primary"
                  onClick={() =>
                    onAsk({
                      title: "Ask about Oasis™ 146 Multi-Quat Sanitizer",
                      about: [
                        ["Product", "Oasis™ 146 Multi-Quat Sanitizer"],
                        ["EPA Reg. No.", "EPA Reg. No. 1677-198"],
                        ["Pick codes", "6117781 / 6100536 / 6117718 / 6102194"],
                      ],
                      question: "Which Oasis 146 pack sizes are stocked locally at the Harmon branch?",
                    })
                  }
                >
                  Ask Harmon about Oasis 146
                </button>
              </div>
            </article>
          </div>

          {/* Broad spectrum pathogen list + 2-in-1 EPA 1677-260 note */}
          <div className="eg-two-col" style={{ marginTop: "24px" }}>
            <div style={{ background: "var(--eg-white)", border: "1px solid var(--eg-line)", borderRadius: "4px", padding: "20px 24px" }}>
              <h3 className="eg-display" style={{ margin: 0, fontSize: "1.2rem" }}>
                Oasis™ 146 broad-spectrum pathogens (200–400 ppm)
              </h3>
              <p style={{ margin: "8px 0 0", fontSize: "0.9rem", color: "var(--eg-muted)" }}>
                Organisms named on the Ecolab Oasis™ 146 page for 0.35–0.68 oz/gal in 500 ppm hard water (200–400 ppm
                active quat, minimum 1-minute contact time):
              </p>
              <p style={{ margin: "10px 0 0", fontSize: "0.9rem", lineHeight: 1.65 }}>
                {OASIS_146_BROAD_PATHOGENS.join(" · ")}
              </p>
            </div>

            <div style={{ background: "var(--eg-white)", border: "1px solid var(--eg-line)", borderRadius: "4px", padding: "20px 24px" }}>
              <h3 className="eg-display" style={{ margin: 0, fontSize: "1.2rem" }}>
                Sink &amp; Surface Cleaner Sanitizer
              </h3>
              <p className="eg-mono" style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--eg-blue-dark)" }}>
                EPA Reg. No. 1677-260 · 2-in-1 food-contact surface cleaner &amp; sanitizer
              </p>
              <p style={{ margin: "10px 0 0", fontSize: "0.9rem", color: "var(--eg-ink)" }}>
                Documented in Ecolab&rsquo;s Manual Warewashing and Manual Bar programs. Pick codes:{" "}
                <span className="eg-mono">6102048</span> (2×2 L), <span className="eg-mono">6102047</span> (4×1 gal),{" "}
                <span className="eg-mono">6102046</span> (1×2.5 gal). Refer to the printed product label for
                concentration and contact instructions.
              </p>
              <button
                type="button"
                className="eg-btn eg-btn-outline"
                style={{ marginTop: "14px" }}
                onClick={() =>
                  onAsk({
                    title: "Ask about Sink & Surface Cleaner Sanitizer",
                    about: [
                      ["Product", "Sink & Surface Cleaner Sanitizer"],
                      ["EPA Reg. No.", "EPA Reg. No. 1677-260"],
                      ["Pick codes", "6102048 (2×2 L) · 6102047 (4×1 gal) · 6102046 (1×2.5 gal)"],
                    ],
                    question: "Is Sink & Surface Cleaner Sanitizer (EPA Reg. No. 1677-260) stocked at Harmon?",
                  })
                }
              >
                Ask Harmon about this product
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive cross-check on the Ranges page too */}
      <section style={{ background: "var(--eg-white)", paddingBlock: "clamp(36px, 5vw, 64px)" }}>
        <div className="eg-wrap">
          <div className="eg-crosscheck-grid">
            <div>
              <h2 className="eg-h2">Check a strip reading here.</h2>
              <p style={{ margin: "12px 0 0", color: "var(--eg-muted)", maxWidth: "44ch" }}>
                If a reading sits outside the label range, this page does not tell you how to adjust chemical feed. Read
                the container label and call Harmon at{" "}
                <a href={BRANCH.phoneHref} className="eg-mono" style={{ color: "var(--eg-blue-dark)", fontWeight: 600 }}>
                  {BRANCH.phoneDisplay}
                </a>
                .
              </p>
              <div className="eg-mode-switch" role="group" aria-label="Choose sanitizer station for cross-check">
                <button
                  type="button"
                  className="eg-mode-btn"
                  aria-pressed={mode === "chlorine"}
                  onClick={() => switchMode("chlorine")}
                >
                  <strong>Dish machine</strong>
                  <span>Chlorine · 50–200 ppm</span>
                </button>
                <button
                  type="button"
                  className="eg-mode-btn"
                  aria-pressed={mode === "quat"}
                  onClick={() => switchMode("quat")}
                >
                  <strong>Third sink</strong>
                  <span>Quat · 150–400 ppm</span>
                </button>
              </div>
            </div>

            <StripReader
              mode={mode}
              readingIndex={readingIndex}
              onReadingChange={setReadingIndex}
              onAsk={onAsk}
            />
          </div>
        </div>
      </section>
    </>
  );
}
