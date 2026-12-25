import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Pencil, X } from "lucide-react";
import { SitePhoto } from "../../kit/SitePhoto";
import {
  BRANCHES,
  BRAND_GROUPS,
  CONTACT,
  EXPORT_ISLANDS,
  HOURS_LIST,
  formatList,
  searchFeaturedItems,
  telHref,
} from "./data";
import { useWarehouseStatus } from "./hours";
import { ShelfDesktop } from "./ShelfDesktop";
import { ShelfMobile } from "./ShelfMobile";
import { makeGapAsk, makeItemAsk, type AskDraft } from "./ask";
import { WarehouseFallback } from "./WarehouseFallback";

const BASE = "/pacific-grocers";

export function HomePage({ onAsk }: { onAsk: (draft: AskDraft) => void }) {
  const [missingItem, setMissingItem] = useState("");
  const [tagFocused, setTagFocused] = useState(false);
  const status = useWarehouseStatus();

  const trimmed = missingItem.trim();
  const hasTyped = trimmed.length > 0;
  const isActive = tagFocused || hasTyped;

  const matches = useMemo(() => (hasTyped ? searchFeaturedItems(trimmed) : []), [hasTyped, trimmed]);
  const topMatch = matches[0] ?? null;
  const showQuestionCarton = hasTyped && matches.length === 0;

  function handleShelfSubmit(e: FormEvent) {
    e.preventDefault();
    if (topMatch) {
      onAsk(makeItemAsk(topMatch));
      return;
    }
    onAsk(makeGapAsk(missingItem));
  }

  return (
    <>
      {/* 1. First screen: sunlit shop wall, monumental headline, stocked wholesale shelf with one gap */}
      <section className="pg-hero" aria-labelledby="pg-hero-title">
        <div className="pg-wrap pg-hero-head">
          <h1 id="pg-hero-title" className="pg-display pg-h1">
            What ran out on your shelf?
          </h1>
          <p className="pg-hero-sub">
            Over 30 years supplying Guam with over 5,000 wholesale food and non-food products.
          </p>
        </div>

        <div className="pg-shelf-stage">
          <div className="pg-shelf-svg-wrap pg-shelf-desktop-only">
            <ShelfDesktop active={isActive} typedItem={missingItem} showQuestionCarton={showQuestionCarton} />
          </div>
          <div className="pg-shelf-svg-wrap pg-shelf-mobile-only">
            <ShelfMobile active={isActive} typedItem={missingItem} showQuestionCarton={showQuestionCarton} />
          </div>

          <form className="pg-tag-form" onSubmit={handleShelfSubmit}>
            <div className="pg-rail">
              <div className="pg-tag-slot" data-idle={!isActive}>
                <div className="pg-tag-paper">
                  <Pencil className="pg-tag-pencil" size={17} strokeWidth={2.2} aria-hidden="true" />
                  <div className="pg-tag-input-wrap">
                    {!isActive && <span className="pg-tag-caret" aria-hidden="true" />}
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
                  </div>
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
            </div>

            {topMatch ? (
              <div className="pg-shelf-action pg-shelf-matched" role="status" aria-live="polite">
                <div className="pg-match-card">
                  <div className="pg-match-meta">
                    <span className="pg-match-kicker">Featured item</span>
                    <strong className="pg-match-title">
                      {topMatch.brand} {topMatch.name}
                    </strong>
                    <div className="pg-match-subrow">
                      <span className="pg-match-unit pg-num">{topMatch.unitShown}</span>
                      {matches.length > 1 && (
                        <Link
                          to={`${BASE}/lines?q=${encodeURIComponent(trimmed)}`}
                          className="pg-match-more"
                        >
                          See all {matches.length} matches →
                        </Link>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="pg-btn pg-match-ask"
                    onClick={() => onAsk(makeItemAsk(topMatch))}
                  >
                    Ask
                  </button>
                </div>

                <button
                  type="button"
                  className="pg-brand-ask pg-general-ask"
                  onClick={() => onAsk(makeGapAsk(missingItem))}
                >
                  Or ask about another line for “{trimmed}”
                </button>
              </div>
            ) : (
              <div className="pg-shelf-action">
                {showQuestionCarton && (
                  <p className="pg-unlisted-note" role="status">
                    “{trimmed}” isn’t among these 11 featured items.
                  </p>
                )}
                <button type="submit" className="pg-btn">
                  {hasTyped ? "Ask if Pacific Grocers carries it" : "Ask Pacific Grocers"}
                </button>
              </div>
            )}
          </form>
        </div>
      </section>

      {/* 2. Second screen: full-width Barrigada warehouse photo + the one big delivery moment */}
      <section className="pg-warehouse-band pg-warehouse-captioned pg-dark" aria-label="Barrigada warehouse and Guam delivery">
        <div className="pg-warehouse-media">
          <SitePhoto
            slug="pacific-grocers"
            name="warehouse"
            mobileName="warehouse-phone"
            sizes="100vw"
            priority
            alt="Pacific Grocers Barrigada warehouse under Guam sky with two white Isuzu delivery trucks parked on the yellow-curbed concrete ramp."
            fallback={<WarehouseFallback />}
          />
        </div>
        <div className="pg-warehouse-caption">
          <div className="pg-wrap">
            <p className="pg-warehouse-quote">
              From the northern end of Guam to the south, emergency runs included, local delivery carries no fee.
            </p>
            <div className="pg-warehouse-sub">
              <span>196 Juan C. Fejeran St., Barrigada</span>
              <Link to={`${BASE}/delivery`} className="pg-text-link">
                Delivery, pickup, and outer islands →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Familiar lines in monumental type, inviting buyers to ask about the rest */}
      <section className="pg-section-paper" aria-labelledby="pg-published-heading">
        <div className="pg-wrap">
          <div className="pg-section-intro">
            <h2 id="pg-published-heading" className="pg-display pg-h2">
              A few lines you’ll recognize. Ask about the rest.
            </h2>
            <p className="pg-lead">
              Pacific Grocers supplies over 5,000 food and non-food products in bulk. They import from manufacturers
              and distributors in the United States, Japan, Korea, the Philippines, and other markets.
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
              These 11 items come from 2024 and 2025 promotions. Buying something else? The rest is a question away.
            </p>
            <Link to={`${BASE}/lines`} className="pg-text-link">
              See these 11 featured items and search →
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Who they supply: one large running Fraunces sentence + one service sentence & link to Delivery */}
      <section className="pg-section-stucco" aria-labelledby="pg-supply-heading">
        <div className="pg-wrap">
          <div className="pg-supply-head">
            <h2 id="pg-supply-heading" className="pg-display pg-h2">
              From small hot&nbsp;dog stands to large chain supermarkets.
            </h2>
            <div className="pg-supply-link-col">
              <p className="pg-lead">
                Pacific Grocers backs local orders with free Guam delivery, Barrigada walk-in pickup, supermarket shelf
                merchandising, and in-store food sampling.
              </p>
              <Link to={`${BASE}/delivery`} className="pg-text-link">
                Delivery, pickup, and store support →
              </Link>
            </div>
          </div>

          <p className="pg-customers-sentence">
            For over 30 years, they have supplied grocery stores, supermarkets, gas stations, bakeries, cafes,
            restaurants, hotels, catering businesses, and military base food retailers across Guam.
          </p>
        </div>
      </section>

      {/* 5. Guam and Saipan: two shelves with primary phone, hours, and usual-hours status */}
      <section className="pg-section-navy pg-dark" aria-labelledby="pg-branches-heading">
        <div className="pg-wrap">
          <div className="pg-section-intro">
            <h2 id="pg-branches-heading" className="pg-display pg-h2">
              Guam and Saipan, open Saturday mornings too.
            </h2>
            <p className="pg-clock-line pg-num">
              Local time on Guam and Saipan right now: <strong>{status.timeLabel}</strong>. {status.holidayNote}
            </p>
          </div>

          <div className="pg-branch-shelves">
            {BRANCHES.map((branch) => (
              <div key={branch.id} className="pg-branch-shelf">
                <div>
                  <h3 className="pg-branch-island">{branch.island}</h3>
                  <p className="pg-branch-area">{branch.area}</p>
                  <div className="pg-status-line" data-open={status.open}>
                    <strong className="pg-status-state">{status.stateLabel}</strong>
                    <span className="pg-status-sub">
                      {status.detail} · {status.holidayNote}
                    </span>
                  </div>
                </div>

                <div>
                  <p className="pg-branch-meta">{branch.street}</p>
                  {branch.mailing && <p className="pg-branch-meta">Mailing: {branch.mailing}</p>}
                  <div className="pg-phone-primary-wrap">
                    <a href={telHref(branch.primaryPhone)} className="pg-phone-primary">
                      {branch.primaryPhone}
                    </a>
                  </div>
                </div>

                <dl className="pg-hours-dl">
                  {HOURS_LIST.map((row) => (
                    <div key={row.days}>
                      <dt>{row.fullDays}</dt>
                      <dd>{row.hours}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>

          <div className="pg-export-strip">
            <p>
              From Guam, Pacific Grocers exports by air cargo and ocean freight to {formatList(EXPORT_ISLANDS)}.
            </p>
            <Link to={`${BASE}/contact`} className="pg-text-link">
              All phone lines and addresses →
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Quiet closing contact section */}
      <section className="pg-section-close" aria-labelledby="pg-close-heading">
        <div className="pg-wrap pg-close-grid">
          <div>
            <h2 id="pg-close-heading" className="pg-display pg-h2">
              Need a case price or an urgent run?
            </h2>
            <p className="pg-prose">
              Call Barrigada or Saipan during hours, write to {CONTACT.email} with questions, or preview a message
              right here.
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
