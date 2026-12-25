import { Link } from "react-router";
import { CONTACT } from "../data";
import { QualityLayout } from "../Layout";
import { useAskState } from "../useAskState";

export function ContactPage() {
  const { ask, openAsk, closeAsk } = useAskState();

  return (
    <QualityLayout title="Contact" ask={ask} onCloseAsk={closeAsk}>
      <section className="qd-band qd-band-paper">
        <div className="qd-wrap qd-two-col">
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <h1 className="qd-h1">Call or email Harmon.</h1>
            <p className="qd-prose qd-muted">
              Ask Quality Distributors sales what’s available in frozen, chilled, dry, or paper supplies this week, or ask about setting up a
              wholesale account for your Guam or Saipan kitchen, hotel, or store.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", paddingTop: "8px" }}>
              <a href={CONTACT.phoneHref} className="qd-btn qd-btn-primary">
                Call {CONTACT.phone}
              </a>
              <button
                type="button"
                className="qd-btn qd-btn-outline"
                onClick={() =>
                  openAsk({
                    title: "Message Quality Distributors sales",
                    about: [["Sales desk", CONTACT.email]],
                    question: "We’d like to ask about this week’s availability and wholesale ordering.",
                  })
                }
              >
                Write a question
              </button>
            </div>
          </div>

          <dl className="qd-contact-list">
            <div className="qd-contact-row">
              <dt className="qd-contact-term">Main phone</dt>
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
              <dt className="qd-contact-term">Mailing address</dt>
              <dd className="qd-contact-val">{CONTACT.mailingAddress}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="qd-band qd-band-ice">
        <div className="qd-wrap" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "20px" }}>
          <div style={{ maxWidth: "52ch" }}>
            <h2 className="qd-h2" style={{ fontSize: "clamp(1.65rem, 1.3rem + 1.4vw, 2.25rem)", marginBottom: "8px" }}>
              Not sure which hold to ask about?
            </h2>
            <p className="qd-prose qd-muted">
              Browse frozen, chilled, dry, and paper categories from past supply and send a single question straight to sales.
            </p>
          </div>
          <Link to="/quality-distributors/holds" className="qd-btn qd-btn-navy">
            Browse four holds
          </Link>
        </div>
      </section>
    </QualityLayout>
  );
}
