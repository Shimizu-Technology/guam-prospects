import { BRANCHES, CONTACT, HOURS_LIST, telHref } from "./data";
import { useWarehouseStatus } from "./hours";
import { makeGapAsk, type AskDraft } from "./ask";

export function ContactPage({ onAsk }: { onAsk: (draft: AskDraft) => void }) {
  const status = useWarehouseStatus();

  return (
    <>
      <section className="pg-page-head" aria-labelledby="pg-contact-title">
        <div className="pg-wrap pg-page-head-grid">
          <h1 id="pg-contact-title" className="pg-display pg-h1">
            Guam and Saipan.
          </h1>
          <div className="pg-page-head-aside">
            <p className="pg-page-head-copy">
              Sales reps take orders in person, by phone, or by text. Walk-in pickup is in Barrigada. Email{" "}
              <a href={`mailto:${CONTACT.email}`} className="pg-inline-link">
                {CONTACT.email}
              </a>{" "}
              with questions.
            </p>
            <p className="pg-head-time pg-num">
              Local time right now: <strong>{status.timeLabel}</strong>. {status.holidayNote}
            </p>
          </div>
        </div>
      </section>

      {/* Two physical shelves — Guam and Saipan — each resting on its own metal price rail with a usual-hours tag */}
      <section className="pg-contact-shelves" aria-label="Guam and Saipan locations">
        {BRANCHES.map((branch, idx) => (
          <article
            key={branch.id}
            className={`pg-contact-bay${idx === 1 ? " pg-contact-bay-alt" : ""}`}
            aria-labelledby={`pg-branch-${branch.id}`}
          >
            <div className="pg-wrap pg-contact-shelf-body">
              <div className="pg-contact-identity">
                <h2 id={`pg-branch-${branch.id}`} className="pg-display pg-contact-island">
                  {branch.island}
                </h2>
                <p className="pg-contact-area">{branch.area}</p>
                <p className="pg-contact-street">{branch.street}</p>
                {branch.mailing && <p className="pg-contact-detail">Mailing: {branch.mailing}</p>}
                <p className="pg-contact-detail">{branch.note}</p>
              </div>

              <div className="pg-contact-lines">
                <a href={telHref(branch.primaryPhone)} className="pg-contact-primary-phone">
                  {branch.primaryPhone}
                </a>
                {branch.email && (
                  <div className="pg-contact-email-wrap">
                    <a href={`mailto:${branch.email}`} className="pg-contact-email">
                      {branch.email}
                    </a>
                    <span className="pg-contact-email-note"> (for questions)</span>
                  </div>
                )}
                <div className="pg-contact-other-block">
                  <div className="pg-contact-other-phones" aria-label={`${branch.island} additional phone lines`}>
                    <span className="pg-contact-other-label">
                      {branch.otherPhones.length > 1 ? "Other lines:" : "Other line:"}
                    </span>
                    {branch.otherPhones.map((phone) => (
                      <a key={phone} href={telHref(phone)} className="pg-contact-other-link">
                        {phone}
                      </a>
                    ))}
                  </div>
                  <p className="pg-contact-fax pg-num">Fax: {branch.fax}</p>
                </div>
              </div>

              <dl className="pg-hours-light">
                {HOURS_LIST.map((row) => (
                  <div key={row.days}>
                    <dt>
                      <span className="pg-days-full">{row.fullDays}</span>
                      <span className="pg-days-short">{row.days}</span>
                    </dt>
                    <dd>{row.hours}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Steel shelf deck lip + extruded metal price channel rail holding the usual-hours tag */}
            <div className="pg-contact-deck" aria-hidden="true" />
            <div className="pg-contact-rail">
              <div className="pg-wrap pg-contact-rail-inner">
                <div className="pg-status-tag" data-open={status.open}>
                  <span className="pg-status-tag-state">{status.stateLabel}</span>
                  <span className="pg-status-tag-detail pg-num">
                    {status.detail} · {status.holidayNote}
                  </span>
                </div>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="pg-section-navy pg-dark" aria-labelledby="pg-contact-ask-heading">
        <div className="pg-wrap pg-close-grid">
          <div>
            <h2 id="pg-contact-ask-heading" className="pg-display pg-h2">
              Prefer to write down what you need?
            </h2>
            <p className="pg-lead" style={{ marginTop: 14 }}>
              Preview a message to {CONTACT.email} with your item or delivery question. Demo only. Nothing is sent from
              this concept preview.
            </p>
          </div>
          <div>
            <button type="button" className="pg-btn pg-btn-yellow" onClick={() => onAsk(makeGapAsk(""))}>
              Ask Pacific Grocers
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
