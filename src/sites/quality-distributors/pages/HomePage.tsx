import { useState } from "react";
import { Link } from "react-router";
import { AWARDS, CONTACT, HOLDS, type HoldDefinition, type HoldId } from "../data";
import { QualityLayout } from "../Layout";
import { useAskState } from "../useAskState";
import { ShipCutaway } from "../ship/ShipCutaway";

export function HomePage() {
  const [activeHold, setActiveHold] = useState<HoldId>("frozen");
  const { ask, openAsk, closeAsk } = useAskState();

  function handleAskHold(hold: HoldDefinition) {
    openAsk({
      title: hold.askLabel,
      about: [["Hold", hold.name]],
      question: hold.defaultQuestion,
    });
  }

  return (
    <QualityLayout ask={ask} onCloseAsk={closeAsk}>
      {/* Screen 1: Naval cutaway supply ship & interactive hold selector */}
      <ShipCutaway activeHold={activeHold} onSelectHold={setActiveHold} onAskHold={handleAskHold} />

      {/* Screen 2: The ship story, dated (Deep navy band) */}
      <section className="qd-band qd-band-navy" aria-labelledby="ship-story-heading">
        <div className="qd-wrap qd-two-col">
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <h2 id="ship-story-heading" className="qd-h2">
              Provisioning ships on Guam.
            </h2>
            <p className="qd-prose qd-muted-on-dark">
              Founded around 1988–1989, Quality Distributors grew into one of the largest food wholesalers and distributors on Guam and Saipan.
              As a former U.S. military prime vendor on Guam, the company supplied U.S. Navy and Air Force bases as well as homeported ships and
              submarines through contracts running into 2016.
            </p>
            <p className="qd-prose qd-muted-on-dark">
              The cutaway above borrows a supply vessel’s layout to show how wholesale stores split four ways—Quality Distributors supplies Guam and
              Saipan on land out of Harmon.
            </p>
            <div>
              <Link to="/quality-distributors/story" className="qd-text-link" style={{ color: "#ffffff" }}>
                Read the full history
              </Link>
            </div>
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

      {/* Screen 3: Who they supply (f8) & unboxed four-hold index */}
      <section className="qd-band qd-band-paper" aria-labelledby="customers-heading">
        <div className="qd-wrap">
          <h2 id="customers-heading" className="qd-statement">
            Quality Distributors supplies Guam and Saipan restaurants, hotels, wholesalers, retailers, and supermarkets.
          </h2>
          <p className="qd-prose qd-muted" style={{ marginTop: "16px" }}>
            Past wholesale categories, hold by hold—pick one to ask sales what’s available this week.
          </p>

          <ul className="qd-hold-index">
            {HOLDS.map((hold) => (
              <li key={hold.id} className="qd-hold-index-row">
                <Link to={`/quality-distributors/holds?hold=${hold.id}`} className="qd-hold-index-link">
                  <span className="qd-hold-index-name">{hold.name}</span>
                  <p className="qd-hold-index-desc">{hold.categoryList}</p>
                  <span className="qd-hold-index-go">Explore hold →</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Screen 4: Quality Distributors Football Club — warm moment in white, red, and navy (no crest) */}
      <section className="qd-club-band" aria-labelledby="club-heading">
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
            <h2 id="club-heading" className="qd-h2">
              Quality Distributors Football Club.
            </h2>
            <p className="qd-prose qd-muted">
              Quality Distributors sponsors Quality Distributors Football Club, which joined the Guam Football Association in 1986. Wearing white,
              red, and navy blue, the club fields men’s, women’s, masters, and youth teams across the island.
            </p>
          </div>
        </div>
      </section>

      {/* Screen 5: Holiday food donations, dated through 2022 */}
      <section className="qd-band qd-band-ice" aria-labelledby="holiday-heading">
        <div className="qd-wrap qd-two-col">
          <div>
            <div className="qd-holiday-rule" aria-hidden="true" />
            <h2 id="holiday-heading" className="qd-h2">
              21 consecutive holiday seasons, through 2022.
            </h2>
          </div>
          <p className="qd-prose" style={{ alignSelf: "center" }}>
            Through November 2022, Quality Distributors marked 21 consecutive years of holiday food donations to the Salvation Army Guam’s food pantry
            program, alongside support for Make-A-Wish Foundation and the American Red Cross.
          </p>
        </div>
      </section>

      {/* Screen 6: Closing contact */}
      <section className="qd-band qd-band-paper" aria-labelledby="closing-contact-heading">
        <div className="qd-wrap qd-two-col">
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h2 id="closing-contact-heading" className="qd-h2">
              Ask what’s in Harmon this week.
            </h2>
            <p className="qd-prose qd-muted">
              Call or email the sales desk about current frozen, chilled, dry, or paper lines, or to open a wholesale account for your kitchen or store.
            </p>
            <div style={{ paddingTop: "6px" }}>
              <button
                type="button"
                className="qd-btn qd-btn-primary"
                onClick={() =>
                  openAsk({
                    title: "Ask Quality Distributors sales",
                    about: [["Warehouse", CONTACT.streetShort]],
                    question: "What items are available this week, and how do we check current pricing?",
                  })
                }
              >
                Ask sales a question
              </button>
            </div>
          </div>

          <dl className="qd-contact-list">
            <div className="qd-contact-row">
              <dt className="qd-contact-term">Phone</dt>
              <dd className="qd-contact-val">
                <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
              </dd>
            </div>
            <div className="qd-contact-row">
              <dt className="qd-contact-term">Sales email</dt>
              <dd className="qd-contact-val">
                <a href={CONTACT.emailHref}>{CONTACT.email}</a>
              </dd>
            </div>
            <div className="qd-contact-row">
              <dt className="qd-contact-term">Warehouse</dt>
              <dd className="qd-contact-val">{CONTACT.streetAddress}</dd>
            </div>
            <div className="qd-contact-row">
              <dt className="qd-contact-term">Mailing</dt>
              <dd className="qd-contact-val">{CONTACT.mailingAddress}</dd>
            </div>
          </dl>
        </div>
      </section>
    </QualityLayout>
  );
}
