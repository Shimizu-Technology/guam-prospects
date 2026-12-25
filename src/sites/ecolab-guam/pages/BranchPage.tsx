import type { AskPayload } from "../components/StripReader";
import { BRANCH, CONFIRM_WITH_HARMON, PUBLIC_GUAM_RECORDS } from "../data";

export function BranchPage({ onAsk }: { onAsk: (payload: AskPayload) => void }) {
  return (
    <>
      <section style={{ background: "var(--eg-white)", borderBottom: "1px solid var(--eg-line)", paddingBlock: "clamp(24px, 3.5vw, 44px)" }}>
        <div className="eg-wrap">
          <div className="eg-branch-top">
            <div>
              <h1 className="eg-h1" style={{ maxWidth: "18ch" }}>
                193 Rojas Street, Harmon Industrial Park.
              </h1>
              <p className="eg-hero-lede" style={{ maxWidth: "56ch" }}>
                Published contact details for {BRANCH.legalName}, paired with Ecolab&rsquo;s 24/7/365 U.S. customer
                service line and what to confirm before placing a local order or pickup.
              </p>
            </div>

            {/* Technical Routing Plate SVG — strictly sourced from f2 and f3 */}
            <svg
              viewBox="0 0 460 154"
              role="img"
              aria-label="Contact routing diagram showing local Harmon branch telephone 671-648-5221 and fax 671-648-5220 at 193 Rojas Street, Harmon Industrial Park alongside the 24/7/365 U.S. customer service line 1-800-352-5326."
              style={{
                width: "100%",
                height: "auto",
                display: "block",
                background: "#071930",
                border: "1px solid #1E3A5F",
                borderRadius: "4px",
              }}
            >
              <line x1="230" y1="14" x2="230" y2="140" stroke="rgba(124,196,255,0.28)" strokeWidth="1" strokeDasharray="3 3" />
              <text x="18" y="30" fill="#7CC4FF" fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace" letterSpacing="0.06em">
                LOCAL · HARMON BRANCH
              </text>
              <text x="18" y="58" fill="#FFFFFF" fontSize="18" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                (671) 648-5221
              </text>
              <text x="18" y="78" fill="#9EC0E6" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
                FAX (671) 648-5220
              </text>
              <text x="18" y="106" fill="#D3E1F1" fontSize="10.5" fontFamily="IBM Plex Sans, sans-serif">
                193 Rojas St., Harmon Industrial Park
              </text>
              <text x="18" y="124" fill="#9EC0E6" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                P.O. Box 9183 · Tamuning, GU 96931
              </text>

              <text x="248" y="30" fill="#FCA5A5" fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace" letterSpacing="0.06em">
                NATIONAL · 24/7/365 U.S.
              </text>
              <text x="248" y="58" fill="#FFFFFF" fontSize="18" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                1-800-352-5326
              </text>
              <text x="248" y="78" fill="#C2D4E8" fontSize="10.5" fontFamily="IBM Plex Sans, sans-serif">
                Ecolab U.S. customer service
              </text>
              <text x="248" y="106" fill="#9EC0E6" fontSize="10" fontFamily="IBM Plex Sans, sans-serif">
                Confirm Guam after-hours
              </text>
              <text x="248" y="122" fill="#9EC0E6" fontSize="10" fontFamily="IBM Plex Sans, sans-serif">
                dispatch directly with Harmon.
              </text>
            </svg>
          </div>
        </div>
      </section>

      <section style={{ background: "var(--eg-ice)", borderBottom: "1px solid var(--eg-line)", paddingBlock: "clamp(32px, 5vw, 60px)" }}>
        <div className="eg-wrap">
          <div className="eg-two-col">
            <div
              style={{
                background: "var(--eg-white)",
                border: "1px solid var(--eg-line-strong)",
                borderRadius: "4px",
                padding: "24px",
              }}
            >
              <h2 className="eg-display" style={{ margin: 0, fontSize: "1.55rem" }}>
                Guam branch contact
              </h2>
              <dl className="eg-ledger" style={{ marginTop: "16px" }}>
                <div>
                  <dt>Legal name</dt>
                  <dd>
                    <strong>{BRANCH.legalName}</strong>
                  </dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>{BRANCH.streetAddress}</dd>
                </div>
                <div>
                  <dt>Mailing</dt>
                  <dd>{BRANCH.mailingAddress}</dd>
                </div>
                <div>
                  <dt>Telephone</dt>
                  <dd className="eg-mono">
                    <a href={BRANCH.phoneHref} style={{ color: "var(--eg-blue-dark)", fontWeight: 600 }}>
                      {BRANCH.phoneIntl}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>Fax</dt>
                  <dd className="eg-mono">+1 671-648-5220</dd>
                </div>
                <div>
                  <dt>Branch hours</dt>
                  <dd style={{ color: "var(--eg-muted)" }}>Not published on ecolab.com — call {BRANCH.phoneDisplay} to confirm.</dd>
                </div>
              </dl>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "20px" }}>
                <a className="eg-btn eg-btn-navy" href={BRANCH.phoneHref}>
                  Call {BRANCH.phoneDisplay}
                </a>
                <button
                  type="button"
                  className="eg-btn eg-btn-primary"
                  onClick={() =>
                    onAsk({
                      title: "Message Ecolab Guam (Harmon branch)",
                      about: [
                        ["Branch", `${BRANCH.legalName} · ${BRANCH.streetAddress}`],
                        ["Telephone", BRANCH.phoneDisplay],
                        ["Fax", BRANCH.faxDisplay],
                      ],
                      question: "Please confirm your Harmon branch hours and whether you stock the item we need locally.",
                    })
                  }
                >
                  Preview an inquiry
                </button>
              </div>
            </div>

            <div
              style={{
                background: "var(--eg-navy)",
                color: "#FFFFFF",
                borderRadius: "4px",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "20px",
              }}
            >
              <div>
                <h2 className="eg-display" style={{ margin: 0, fontSize: "1.55rem", color: "#FFFFFF" }}>
                  24/7/365 U.S. customer service
                </h2>
                <p style={{ margin: "12px 0 0", color: "#C2D4E8" }}>
                  Ecolab&rsquo;s U.S. warewashing, dishmachine leasing, and On-Premise Laundry pages publish a 24/7/365
                  national customer service number alongside the local Harmon office line.
                </p>
                <p className="eg-mono" style={{ margin: "18px 0 0", fontSize: "1.65rem", fontWeight: 500 }}>
                  <a href={BRANCH.hotlineHref} style={{ color: "#FFFFFF", textDecoration: "none" }}>
                    {BRANCH.hotlineDisplay}
                  </a>
                </p>
                <p style={{ margin: "8px 0 0", fontSize: "0.875rem", color: "#9EC0E6" }}>
                  Ask Harmon at {BRANCH.phoneDisplay} how on-island after-hours dishmachine dispatch is handled on Guam.
                </p>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                <a className="eg-btn eg-btn-on-dark" href={BRANCH.hotlineHref}>
                  Call {BRANCH.hotlineDisplay}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section style={{ background: "var(--eg-white)", paddingBlock: "clamp(36px, 5vw, 64px)" }}>
        <div className="eg-wrap">
          <div className="eg-two-col">
            <div>
              <h2 className="eg-display" style={{ margin: 0, fontSize: "1.55rem" }}>
                What to confirm with Harmon
              </h2>
              <p style={{ margin: "10px 0 0", color: "var(--eg-muted)" }}>
                Ecolab&rsquo;s official Guam branch page lists only the Harmon address, P.O. Box, phone, and fax. Ask
                directly about:
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: "16px 0 0", borderTop: "1px solid var(--eg-line-strong)" }}>
                {CONFIRM_WITH_HARMON.map((item, idx) => (
                  <li
                    key={item}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "32px 1fr",
                      gap: "10px",
                      padding: "13px 0",
                      borderBottom: "1px solid var(--eg-line)",
                    }}
                  >
                    <span className="eg-mono" style={{ color: "var(--eg-blue-dark)", fontSize: "0.8rem" }}>
                      0{idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="eg-display" style={{ margin: 0, fontSize: "1.55rem" }}>
                Documented Guam public records
              </h2>
              <p style={{ margin: "10px 0 0", color: "var(--eg-muted)" }}>
                Public filings and records verifying {BRANCH.legalName}&rsquo;s presence on Guam:
              </p>
              <dl className="eg-ledger" style={{ marginTop: "16px" }}>
                {PUBLIC_GUAM_RECORDS.map((rec) => (
                  <div key={rec.factId}>
                    <dt>{rec.label}</dt>
                    <dd>{rec.detail}</dd>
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
