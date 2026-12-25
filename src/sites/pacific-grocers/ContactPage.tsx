import { BRANCHES, CONTACT, HOURS_LIST, telHref } from "./data";
import { useWarehouseStatus } from "./hours";
import { makeGapAsk, type AskDraft } from "./ask";

export function ContactPage({ onAsk }: { onAsk: (draft: AskDraft) => void }) {
  const status = useWarehouseStatus();

  return (
    <>
      <section className="pg-page-head" aria-labelledby="pg-contact-title">
        <div className="pg-wrap">
          <h1 id="pg-contact-title" className="pg-display pg-h1">
            Contact &amp; warehouse hours.
          </h1>
          <p>
            Both Barrigada and Saipan follow the same Monday through Saturday hours (local time right now:{" "}
            <strong className="pg-num">{status.timeLabel}</strong>). Orders are taken by phone, email, text, or in
            person at the warehouse.
          </p>
        </div>
      </section>

      <section className="pg-section-paper" aria-label="Guam and Saipan branch details">
        <div className="pg-wrap pg-two-col">
          {BRANCHES.map((branch) => (
            <div key={branch.id} className="pg-contact-block">
              <h2 className="pg-display pg-h2">
                {branch.island} · {branch.area}
              </h2>
              <div className="pg-status-light">
                <span className="pg-status-dot" data-open={status.open} aria-hidden="true" />
                <span>
                  {status.label} <span className="pg-status-sub">· {status.detail}</span>
                </span>
              </div>

              <p style={{ color: "var(--pg-ink)", fontWeight: 600, marginTop: 18 }}>{branch.street}</p>
              {branch.mailing && <p>Mailing address: {branch.mailing}</p>}
              <p>{branch.note}</p>

              <div className="pg-contact-links" aria-label={`${branch.island} phone lines`}>
                {branch.phones.map((phone) => (
                  <a key={phone} href={telHref(phone)}>
                    {phone}
                  </a>
                ))}
              </div>
              <p className="pg-num">Fax: {branch.fax}</p>
              {branch.email && (
                <div className="pg-contact-links">
                  <a href={`mailto:${branch.email}`}>{branch.email}</a>
                </div>
              )}

              <dl className="pg-hours-light">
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
      </section>

      <section className="pg-section-stucco" aria-labelledby="pg-contact-ask-heading">
        <div className="pg-wrap pg-close-grid">
          <div>
            <h2 id="pg-contact-ask-heading" className="pg-display pg-h2">
              Prefer to write down what you need?
            </h2>
            <p className="pg-prose">
              Preview a message to {CONTACT.email} with your item or delivery question. Demo only—nothing is sent from
              this concept preview.
            </p>
          </div>
          <div>
            <button type="button" className="pg-btn" onClick={() => onAsk(makeGapAsk(""))}>
              Ask Pacific Grocers
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
