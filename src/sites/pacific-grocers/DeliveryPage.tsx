import { Link } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { CONTACT, EXPORT_ISLANDS, SOURCING_ORIGINS, SUPPORT_SERVICES, telHref } from "./data";
import { type AskDraft } from "./ask";
import { WarehouseFallback } from "./WarehouseFallback";

const BASE = "/pacific-grocers";

export function DeliveryPage({ onAsk }: { onAsk: (draft: AskDraft) => void }) {
  return (
    <>
      <section className="pg-page-head" aria-labelledby="pg-delivery-title">
        <div className="pg-wrap">
          <h1 id="pg-delivery-title" className="pg-display pg-h1">
            Free Guam delivery, pickup, and island freight.
          </h1>
          <p>
            Whether your business is at the northern or southern end of Guam—or you need an emergency delivery—Pacific
            Grocers charges no delivery fees for local orders.
          </p>
        </div>
      </section>

      <section className="pg-warehouse-band pg-dark" aria-label="Barrigada warehouse dock">
        <div className="pg-warehouse-media">
          <SitePhoto
            slug="pacific-grocers"
            name="warehouse"
            mobileName="warehouse-phone"
            sizes="100vw"
            alt="Pacific Grocers Barrigada warehouse with shipping containers and white Isuzu delivery trucks."
            fallback={<WarehouseFallback />}
          />
        </div>
      </section>

      <section className="pg-section-paper" aria-labelledby="pg-guam-service-heading">
        <div className="pg-wrap pg-two-col">
          <div>
            <h2 id="pg-guam-service-heading" className="pg-display pg-h2">
              On Guam, from dock to shelf.
            </h2>
            <p className="pg-prose">
              Local deliveries cover dry bulk, refrigerated food, fresh produce, beverages, and non-food supplies out
              of Barrigada. Walk-in and pickup customers are assisted at 196 Juan C. Fejeran St., and orders can be
              placed with sales reps in person, by phone, or by text message.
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
            {SUPPORT_SERVICES.filter((s) => s.title !== "Free Guam local delivery").map((service) => (
              <li key={service.title}>
                <h3 className="pg-support-title">{service.title}</h3>
                <p className="pg-support-body">{service.body}</p>
              </li>
            ))}
            <li>
              <h3 className="pg-support-title">Order by visit, call, or text</h3>
              <p className="pg-support-body">
                Sales representatives take customer orders in person, by phone call, and by text message.
              </p>
            </li>
          </ul>
        </div>
      </section>

      <section className="pg-section-navy pg-dark" aria-labelledby="pg-islands-heading">
        <div className="pg-wrap pg-two-col">
          <div>
            <h2 id="pg-islands-heading" className="pg-display pg-h2">
              Saipan, the CNMI, and Micronesia.
            </h2>
            <p className="pg-lead" style={{ marginTop: 16 }}>
              Beyond Guam, Pacific Grocers operates a branch in As Lito, Saipan, servicing{" "}
              {EXPORT_ISLANDS.cnmi.join(", ")}, and exports by air cargo and ocean freight to{" "}
              {EXPORT_ISLANDS.fsm.join(", ")}.
            </p>
            <div style={{ marginTop: 28 }}>
              <button
                type="button"
                className="pg-btn pg-btn-yellow"
                onClick={() =>
                  onAsk({
                    title: "Ask about CNMI or FSM export",
                    about: [["Destinations", "Saipan, Rota, Tinian, Chuuk, Kosrae, Pohnpei"]],
                    question: "Looking for wholesale supply and air cargo or ocean freight details for our island.",
                  })
                }
              >
                Ask about outer-island shipping
              </button>
            </div>
          </div>

          <div>
            <h3 className="pg-h3" style={{ color: "#ffffff" }}>
              Where goods are imported from
            </h3>
            <p className="pg-lead" style={{ marginTop: 12 }}>
              Pacific Grocers imports food and non-food goods from manufacturers and distributors in the United States,
              Japan, Korea, the Philippines, and other markets, then offers them in bulk.
            </p>
            <ul className="pg-origin-list" style={{ borderTopColor: "rgba(255,255,255,0.45)" }}>
              {SOURCING_ORIGINS.map((origin) => (
                <li
                  key={origin}
                  style={{ color: "#ffffff", borderBottomColor: "rgba(255,255,255,0.18)" }}
                >
                  {origin}
                </li>
              ))}
            </ul>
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
                See both locations &amp; hours →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
