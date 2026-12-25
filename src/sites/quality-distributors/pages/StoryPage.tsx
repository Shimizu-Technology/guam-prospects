import { Link } from "react-router";
import { AWARDS, CONTACT } from "../data";
import { QualityLayout } from "../Layout";
import { useAskState } from "../useAskState";

export function StoryPage() {
  const { ask, openAsk, closeAsk } = useAskState();

  return (
    <QualityLayout title="History" ask={ask} onCloseAsk={closeAsk}>
      <section className="qd-band qd-band-paper">
        <div className="qd-wrap" style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <h1 className="qd-h1">Serving Guam and Saipan since the late 1980s.</h1>
          <p className="qd-prose qd-muted">
            Founded around 1988–1989, Quality Distributors grew into one of the largest food wholesalers and distributors on Guam and Saipan, working
            out of Harmon Industrial Park to supply island restaurants, hotels, wholesalers, retailers, and supermarkets.
          </p>
        </div>
      </section>

      <section className="qd-band qd-band-navy" aria-labelledby="story-awards-heading">
        <div className="qd-wrap qd-two-col">
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h2 id="story-awards-heading" className="qd-h2">
              Military ship provisioning, 2002 to 2016.
            </h2>
            <p className="qd-prose qd-muted-on-dark">
              Quality Distributors formerly served as a U.S. military prime vendor on Guam, supplying U.S. Navy and Air Force bases and homeported
              ships and submarines under contracts spanning into 2016.
            </p>
            <p className="qd-prose qd-muted-on-dark">
              Back-to-back Pacific awards from Defense Supply Center Philadelphia marked that track record against regional competitors across the
              Pacific Rim.
            </p>
          </div>

          <ul className="qd-award-list">
            {AWARDS.map((award) => (
              <li key={award.year} className="qd-award-row">
                <span className="qd-award-year">{award.year}</span>
                <div>
                  <h3 className="qd-award-title">“{award.title}”</h3>
                  <p className="qd-prose qd-muted-on-dark" style={{ marginBottom: "4px" }}>
                    {award.issuer}
                  </p>
                  <p className="qd-prose qd-muted-on-dark">{award.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="qd-club-band" aria-labelledby="story-club-heading">
        <div className="qd-club-stripes" aria-hidden="true">
          <div className="qd-club-stripe-red" />
          <div />
          <div className="qd-club-stripe-navy" />
        </div>
        <div className="qd-wrap qd-club-inner">
          <div className="qd-club-year-col">
            <span className="qd-club-year" aria-label="1986">
              1986
            </span>
            <div className="qd-club-rule" aria-hidden="true" />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <h2 id="story-club-heading" className="qd-h2">
              Quality Distributors Football Club.
            </h2>
            <p className="qd-prose qd-muted">
              Quality Distributors sponsors Quality Distributors Football Club, which joined the Guam Football Association in 1986. Wearing white,
              red, and navy blue, the club fields men’s, women’s, masters, and youth teams.
            </p>
          </div>
        </div>
      </section>

      <section className="qd-band qd-band-ice" aria-labelledby="story-holiday-heading">
        <div className="qd-wrap qd-two-col">
          <div>
            <div className="qd-holiday-rule" aria-hidden="true" />
            <h2 id="story-holiday-heading" className="qd-h2">
              21 consecutive holiday seasons, through 2022.
            </h2>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <p className="qd-prose">
              Through November 2022, Quality Distributors marked 21 consecutive years of holiday food donations to the Salvation Army Guam’s food
              pantry program.
            </p>
            <p className="qd-prose qd-muted">
              The company has also supported Make-A-Wish Foundation and the American Red Cross.
            </p>
          </div>
        </div>
      </section>

      <section className="qd-band qd-band-paper">
        <div className="qd-wrap" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "20px" }}>
          <div>
            <h2 className="qd-h2" style={{ fontSize: "clamp(1.7rem, 1.3rem + 1.5vw, 2.4rem)", marginBottom: "8px" }}>
              Ready to ask about this week’s lines?
            </h2>
            <p className="qd-prose qd-muted">
              Reach Harmon sales at{" "}
              <a href={CONTACT.phoneHref} style={{ fontWeight: 600, textDecoration: "underline", textUnderlineOffset: "4px" }}>
                {CONTACT.phone}
              </a>{" "}
              or{" "}
              <a href={CONTACT.emailHref} style={{ fontWeight: 600, textDecoration: "underline", textUnderlineOffset: "4px" }}>
                {CONTACT.email}
              </a>
              .
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "18px" }}>
            <button
              type="button"
              className="qd-btn qd-btn-primary"
              onClick={() =>
                openAsk({
                  title: "Ask Quality Distributors sales",
                  about: [["Warehouse", CONTACT.streetShort]],
                  question: "We’d like to check current availability and wholesale account details.",
                })
              }
            >
              Ask sales
            </button>
            <Link to="/quality-distributors/holds" className="qd-text-link">
              Browse all four holds →
            </Link>
          </div>
        </div>
      </section>
    </QualityLayout>
  );
}
