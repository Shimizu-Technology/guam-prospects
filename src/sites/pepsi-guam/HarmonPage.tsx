import { Phone } from "lucide-react";
import { HarmonBottlingScene } from "./HarmonLineArt";
import type { AskRequest } from "./Layout";
import { BUSINESS, type ProductLine } from "./data";

interface HarmonPageProps {
  onAskProduct: (product: ProductLine) => void;
  onAsk: (req: AskRequest) => void;
}

export function HarmonPage({ onAskProduct, onAsk }: HarmonPageProps) {
  return (
    <>
      <section className="pg-page-head" aria-labelledby="pg-plant-heading">
        <div className="pg-wrap">
          <div className="pg-section-head">
            <h1 id="pg-plant-heading" className="pg-h1-sub">
              210 Rojas Street, Harmon.
            </h1>
            <p className="pg-section-lede">
              Purchased by the Calvo family from {BUSINESS.priorOwner} in the {BUSINESS.calvoEra},{" "}
              {BUSINESS.legalName} bottles and distributes from Harmon Industrial Park as part of{" "}
              {BUSINESS.parentGroup}, operating a ten-truck delivery fleet across Guam.
            </p>
          </div>
        </div>
      </section>

      <section className="pg-band-white" aria-labelledby="pg-contact-heading">
        <div className="pg-wrap pg-harmon-two-col">
          <div>
            <h2 id="pg-contact-heading" className="pg-h3">
              Reach the Harmon office.
            </h2>
            <p className="pg-body-copy">
              Office hours, delivery days, and dock pickup details are confirmed by phone. Call directly or preview
              an inquiry for your restaurant, store, or hotel.
            </p>

            <dl className="pg-contact-dl">
              <div>
                <dt>Phone</dt>
                <dd>
                  <a href={BUSINESS.phoneHref}>{BUSINESS.phone}</a>
                </dd>
              </div>
              <div>
                <dt>Address</dt>
                <dd>{BUSINESS.address}</dd>
              </div>
              <div>
                <dt>Hours</dt>
                <dd>Confirm office and dock hours by phone</dd>
              </div>
            </dl>

            <div className="pg-inline-actions">
              <a className="pg-btn pg-btn-ink" href={BUSINESS.phoneHref}>
                <Phone size={16} aria-hidden="true" />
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
                Ask about an account
              </button>
            </div>
          </div>

          <div>
            <h2 className="pg-h3">Marianas &amp; Pacific exports.</h2>
            <p className="pg-body-copy">
              Under {BUSINESS.parentGroup}, Pepsi and Gatorade distribution extends beyond Guam across the Marianas
              and into {BUSINESS.exportMarkets.slice(0, -1).join(", ")}, and{" "}
              {BUSINESS.exportMarkets[BUSINESS.exportMarkets.length - 1]}.
            </p>
            <p className="pg-body-copy">
              In the Northern Mariana Islands, sister company {BUSINESS.sisterCompany}, a subsidiary of Mid Pacific
              Distributors, Inc., distributes Pepsi alongside its other brands.
            </p>

            <div className="pg-inline-actions">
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
      </section>

      <HarmonBottlingScene onAskProduct={onAskProduct} onAsk={onAsk} headingTag="h2" />

      <section className="pg-band-white pg-served-band" aria-labelledby="pg-served-heading">
        <div className="pg-wrap">
          <h2 id="pg-served-heading" className="pg-h3">
            Across Guam.
          </h2>
          <p className="pg-served-copy">
            Pepsi Guam Bottling supplies supermarkets, convenience stores, military installations, and dining rooms
            across the island, including {BUSINESS.participatingRetail.join(", ")}, and restaurants such as{" "}
            {BUSINESS.participatingDining.join(", ")}.
          </p>
        </div>
      </section>
    </>
  );
}
