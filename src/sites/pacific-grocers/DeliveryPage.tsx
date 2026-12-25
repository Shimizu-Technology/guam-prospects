import { Link } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { CONTACT, EXPORT_ISLANDS, SUPPORT_SERVICES, formatList, telHref } from "./data";
import { type AskDraft } from "./ask";
import { WarehouseFallback } from "./WarehouseFallback";

const BASE = "/pacific-grocers";

export function DeliveryPage({ onAsk }: { onAsk: (draft: AskDraft) => void }) {
  return (
    <>
      <section className="pg-page-head" aria-labelledby="pg-delivery-title">
        <div className="pg-wrap pg-page-head-grid">
          <h1 id="pg-delivery-title" className="pg-display pg-h1">
            Delivery, pickup, and island freight.
          </h1>
          <div className="pg-page-head-aside">
            <p className="pg-page-head-copy">
              Over 5,000 wholesale food and non-food products move out of the Barrigada warehouse across Guam, backed
              by free local delivery and a branch in Saipan.
            </p>
            <a href={telHref(CONTACT.primaryPhone)} className="pg-head-phone">
              Call Barrigada: <span className="pg-nowrap">{CONTACT.primaryPhone}</span>
            </a>
          </div>
        </div>
      </section>

      <section className="pg-delivery-photo-band pg-dark" aria-label="Pacific Grocers delivery trucks at Barrigada warehouse">
        <div className="pg-delivery-media">
          <SitePhoto
            slug="pacific-grocers"
            name="delivery-trucks"
            mobileName="delivery-trucks-phone"
            sizes="100vw"
            priority
            alt="Two white Isuzu delivery trucks parked on the yellow-curbed concrete ramp outside the Pacific Grocers Barrigada warehouse."
            fallback={<WarehouseFallback />}
          />
        </div>
      </section>

      <section className="pg-section-paper" aria-labelledby="pg-guam-service-heading">
        <div className="pg-wrap pg-two-col">
          <div>
            <h2 id="pg-guam-service-heading" className="pg-display pg-h2">
              On Guam, from warehouse to shelf.
            </h2>
            <p className="pg-prose">
              Local Guam orders carry no delivery fee out of the Barrigada warehouse, including emergency runs. Walk-in
              pickup is in Barrigada during open hours, and sales reps take orders in person, by phone, or by text.
            </p>
            <div style={{ marginTop: 28 }}>
              <button
                type="button"
                className="pg-btn"
                onClick={() =>
                  onAsk({
                    title: "Ask about Guam delivery or pickup",
                    about: [["Service", "Guam local delivery or Barrigada walk-in pickup"]],
                    question: "Checking delivery schedule or Barrigada warehouse pickup for our business.",
                  })
                }
              >
                Ask about Guam delivery
              </button>
            </div>
          </div>

          <ul className="pg-support-list">
            {SUPPORT_SERVICES.map((service) => (
              <li key={service.title}>
                <h3 className="pg-support-title">{service.title}</h3>
                <p className="pg-support-body">{service.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Steel shelf deck + extruded price rail with yellow stencil tag between Guam & islands sections */}
      <div className="pg-contact-deck" aria-hidden="true" />
      <div className="pg-contact-rail">
        <div className="pg-wrap pg-contact-rail-inner">
          <div className="pg-status-tag pg-freight-tag">
            <span className="pg-status-tag-state">Air cargo &amp; ocean freight</span>
            <span className="pg-status-tag-detail">From Guam to {formatList(EXPORT_ISLANDS)}</span>
          </div>
        </div>
      </div>

      <section className="pg-section-navy pg-dark" aria-labelledby="pg-islands-heading">
        <div className="pg-wrap pg-two-col">
          <div>
            <h2 id="pg-islands-heading" className="pg-display pg-h2">
              Saipan branch and island exports.
            </h2>
            <p className="pg-lead" style={{ marginTop: 16 }}>
              Pacific Grocers operates a branch in As Lito, Saipan. From Guam, they export goods by air cargo and ocean
              freight to {formatList(EXPORT_ISLANDS)}.
            </p>
            <div style={{ marginTop: 28 }}>
              <button
                type="button"
                className="pg-btn pg-btn-yellow"
                onClick={() =>
                  onAsk({
                    title: "Ask about island exports",
                    about: [["Destinations", formatList(EXPORT_ISLANDS)]],
                    question: "Looking for wholesale supply and air cargo or ocean freight details for our island.",
                  })
                }
              >
                Ask about outer-island shipping
              </button>
            </div>
          </div>

          <div className="pg-import-col">
            <h3 className="pg-h3">Where goods are imported from</h3>
            <p className="pg-lead" style={{ marginTop: 12 }}>
              Pacific Grocers supplies over 5,000 food and non-food products in bulk. They import from manufacturers
              and distributors in the United States, Japan, Korea, the Philippines, and other markets.
            </p>
            <dl className="pg-dispatch-dl">
              <div>
                <dt>Guam warehouse</dt>
                <dd>
                  <a href={telHref(CONTACT.primaryPhone)}>{CONTACT.primaryPhone}</a>
                </dd>
              </div>
              <div>
                <dt>Saipan branch</dt>
                <dd>
                  <a href={telHref(CONTACT.saipanPhone)}>{CONTACT.saipanPhone}</a>
                </dd>
              </div>
              <div>
                <dt>Monday – Friday</dt>
                <dd>8:00 am – 5:00 pm</dd>
              </div>
              <div>
                <dt>Saturday</dt>
                <dd>8:00 am – 12:00 pm</dd>
              </div>
            </dl>
            <p className="pg-dispatch-note">Usual hours. Call ahead on holidays.</p>
          </div>
        </div>
      </section>

      <section className="pg-section-close">
        <div className="pg-wrap pg-close-grid">
          <div>
            <h2 className="pg-display pg-h3">Need Barrigada or Saipan hours and phone lines?</h2>
            <div className="pg-close-contacts">
              <a href={telHref(CONTACT.primaryPhone)}>{CONTACT.primaryPhone}</a>
              <Link to={`${BASE}/contact`} className="pg-text-link">
                See both locations and hours →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
