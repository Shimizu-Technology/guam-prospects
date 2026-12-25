import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { X } from "lucide-react";
import { SitePhoto } from "../../kit/SitePhoto";
import {
  BRANCHES,
  BRAND_GROUPS,
  CONTACT,
  CUSTOMERS_SUPPLIED,
  HOURS_LIST,
  SUPPORT_SERVICES,
  telHref,
} from "./data";
import { useWarehouseStatus } from "./hours";
import { ShelfDesktop } from "./ShelfDesktop";
import { ShelfMobile } from "./ShelfMobile";
import { makeGapAsk, type AskDraft } from "./ask";
import { WarehouseFallback } from "./WarehouseFallback";

const BASE = "/pacific-grocers";

export function HomePage({ onAsk }: { onAsk: (draft: AskDraft) => void }) {
  const [missingItem, setMissingItem] = useState("");
  const [tagFocused, setTagFocused] = useState(false);
  const status = useWarehouseStatus();
  const isActive = tagFocused || missingItem.trim().length > 0;

  function handleShelfSubmit(e: FormEvent) {
    e.preventDefault();
    onAsk(makeGapAsk(missingItem));
  }

  return (
    <>
      {/* 1. First screen: sunlit shop wall, large headline in clear space, edge-to-edge stocked shelf with one gap */}
      <section className="pg-hero" aria-labelledby="pg-hero-title">
        <div className="pg-wrap pg-hero-head">
          <h1 id="pg-hero-title" className="pg-display pg-h1">
            What ran out on your shelf?
          </h1>
          <p className="pg-hero-sub">
            Guam&rsquo;s wholesale food and non-food supplier. Over 5,000 products, with free local delivery,
            emergencies included.
          </p>
        </div>

        <div className="pg-shelf-stage">
          <div className="pg-shelf-svg-wrap pg-shelf-desktop-only">
            <ShelfDesktop active={isActive} />
          </div>
          <div className="pg-shelf-svg-wrap pg-shelf-mobile-only">
            <ShelfMobile active={isActive} />
          </div>

          <form className="pg-tag-form" onSubmit={handleShelfSubmit}>
            <div className="pg-rail">
              <div className="pg-tag-slot">
                <input
                  id="pg-shelf-tag"
                  type="text"
                  className="pg-tag-input"
                  value={missingItem}
                  onChange={(e) => setMissingItem(e.target.value)}
                  onFocus={() => setTagFocused(true)}
                  onBlur={() => setTagFocused(false)}
                  placeholder="Type what ran out…"
                  aria-label="What ran out on your shelf?"
                  autoComplete="off"
                />
                {missingItem.length > 0 && (
                  <button
                    type="button"
                    className="pg-tag-clear"
                    onClick={() => setMissingItem("")}
                    aria-label="Clear shelf tag"
                  >
                    <X size={20} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <div className="pg-shelf-action">
              <button type="submit" className="pg-btn">
                {missingItem.trim() ? "Ask if Pacific Grocers carries it" : "Ask Pacific Grocers"}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* 2. Second screen: real Barrigada warehouse photo at full width + free local & emergency delivery sentence */}
      <section className="pg-warehouse-band pg-warehouse-captioned pg-dark" aria-label="Barrigada warehouse and Guam delivery">
        <div className="pg-warehouse-media">
          <SitePhoto
            slug="pacific-grocers"
            name="warehouse"
            mobileName="warehouse-phone"
            sizes="100vw"
            priority
            alt="Pacific Grocers Barrigada warehouse with Matson containers at the docks, two white Isuzu delivery trucks on the ramp, and the Pacific Grocers entrance sign."
            fallback={<WarehouseFallback />}
          />
        </div>
        <div className="pg-warehouse-caption">
          <div className="pg-wrap">
            <p className="pg-warehouse-quote">
              Whether your business is at the most northern or southern end of Guam—or you need an emergency
              delivery—we charge no delivery fees for local orders.
            </p>
            <div className="pg-warehouse-sub">
              <span>196 Juan C. Fejeran St., Barrigada</span>
              <Link to={`${BASE}/delivery`} className="pg-text-link">
                Delivery, pickup &amp; outer islands →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. What they publish they carry: monumental large type, not a grid of cards */}
      <section className="pg-section-paper" aria-labelledby="pg-published-heading">
        <div className="pg-wrap">
          <div className="pg-section-intro">
            <h2 id="pg-published-heading" className="pg-display pg-h2">
              Three brands shown online, out of more than 5,000 products.
            </h2>
            <p className="pg-lead">
              Pacific Grocers imports bulk food and non-food goods from the United States, Japan, Korea, the
              Philippines, and other markets. Ask about case sizes and current availability on any line.
            </p>
          </div>

          <ul className="pg-brand-list">
            {BRAND_GROUPS.map((group) => (
              <li key={group.brand} className="pg-brand-row">
                <h3 className="pg-brand-name">{group.brand}</h3>
                <p className="pg-brand-items">{group.summary}</p>
                <button
                  type="button"
                  className="pg-brand-ask"
                  onClick={() =>
                    onAsk({
                      title: `Ask about ${group.brand}`,
                      about: [
                        ["Brand", group.brand],
                        ["Category", group.category],
                      ],
                      question: `Looking for current availability and wholesale case details for ${group.brand} lines.`,
                    })
                  }
                >
                  Ask about {group.brand}
                </button>
              </li>
            ))}
          </ul>

          <div className="pg-brand-foot">
            <p>
              Don&apos;t see what you buy here? Most of the 5,000+ lines are quoted directly through Barrigada or
              Saipan.
            </p>
            <Link to={`${BASE}/lines`} className="pg-text-link">
              See all 11 listed items &amp; search →
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Who they supply & support */}
      <section className="pg-section-stucco" aria-labelledby="pg-supply-heading">
        <div className="pg-wrap pg-supply-grid">
          <div>
            <h2 id="pg-supply-heading" className="pg-display pg-h2">
              From small hot&nbsp;dog stands to large chain supermarkets.
            </h2>
            <p className="pg-prose">
              With over 30 years supplying wholesale food and non-food products on Guam, Pacific Grocers serves nearly
              every kind of food business across the island.
            </p>
            <ul className="pg-customers-flow" aria-label="Types of businesses supplied">
              {CUSTOMERS_SUPPLIED.map((kind) => (
                <li key={kind}>{kind}</li>
              ))}
            </ul>
          </div>

          <div>
            <ul className="pg-support-list">
              {SUPPORT_SERVICES.map((service) => (
                <li key={service.title}>
                  <h3 className="pg-support-title">{service.title}</h3>
                  <p className="pg-support-body">{service.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 5. Guam and Saipan: two shelves with hours and live UTC+10 open/closed status */}
      <section className="pg-section-navy pg-dark" aria-labelledby="pg-branches-heading">
        <div className="pg-wrap">
          <div className="pg-section-intro">
            <h2 id="pg-branches-heading" className="pg-display pg-h2">
              Guam and Saipan, open Saturday mornings too.
            </h2>
            <p className="pg-clock-line pg-num">
              Local time on Guam &amp; Saipan right now: <strong>{status.timeLabel}</strong>
            </p>
          </div>

          <div className="pg-branch-shelves">
            {BRANCHES.map((branch) => (
              <div key={branch.id} className="pg-branch-shelf">
                <div>
                  <h3 className="pg-branch-island">{branch.island}</h3>
                  <p className="pg-branch-area">{branch.area}</p>
                  <div className="pg-status-line">
                    <span className="pg-status-dot" data-open={status.open} aria-hidden="true" />
                    <span className="pg-status-text">
                      <strong>{status.label}</strong>
                      <span className="pg-status-sub">{status.detail}</span>
                    </span>
                  </div>
                </div>

                <div>
                  <p className="pg-branch-meta">{branch.street}</p>
                  {branch.mailing && <p className="pg-branch-meta">Mailing: {branch.mailing}</p>}
                  <div className="pg-phone-links">
                    {branch.phones.map((phone) => (
                      <a key={phone} href={telHref(phone)}>
                        {phone}
                      </a>
                    ))}
                  </div>
                </div>

                <dl className="pg-hours-dl">
                  {HOURS_LIST.map((row) => (
                    <div key={row.days}>
                      <dt>{row.days}</dt>
                      <dd>{row.hours}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>

          <div className="pg-export-strip">
            <p>
              From Barrigada and As Lito, Pacific Grocers also serves Rota and Tinian and exports by air cargo and
              ocean freight to Chuuk, Kosrae, and Pohnpei.
            </p>
            <Link to={`${BASE}/contact`} className="pg-text-link">
              All phone lines &amp; addresses →
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Quiet closing contact section */}
      <section className="pg-section-close" aria-labelledby="pg-close-heading">
        <div className="pg-wrap pg-close-grid">
          <div>
            <h2 id="pg-close-heading" className="pg-display pg-h2">
              Need a case price or an emergency run?
            </h2>
            <p className="pg-prose">
              Call Barrigada or Saipan during hours, write to {CONTACT.email}, or preview a message right here.
            </p>
            <div className="pg-close-contacts">
              <a href={telHref(CONTACT.primaryPhone)}>{CONTACT.primaryPhone}</a>
              <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            </div>
          </div>

          <div>
            <button type="button" className="pg-btn" onClick={() => onAsk(makeGapAsk(missingItem))}>
              Ask Pacific Grocers
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
