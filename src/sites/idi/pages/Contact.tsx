import { SitePhoto } from "../../../kit/SitePhoto";
import { Desks, Holidays, RightNow } from "../Hours";
import { useAsk } from "../ask";
import { askAnything } from "../asks";
import { ACCOUNTING, ADDRESS, INFO_EMAIL, MAP, SALES, SLUG } from "../data";
import { Page } from "../parts";

export function ContactPage() {
  const ask = useAsk();
  return (
    <Page title="Hours and contact">
      <div className="yard">
        <div className="id-wrap yard-words">
          <h1>Hours and contact</h1>
          <a href={MAP} target="_blank" rel="noopener noreferrer">
            {ADDRESS[0]}
            <br />
            {ADDRESS[1]}
          </a>
          <div className="yard-now">
            <RightNow />
            <a href="#hours" onClick={() => requestAnimationFrame(() => document.getElementById("hours")?.focus({ preventScroll: true }))}>
              All hours
            </a>
            <a href={SALES.tel} aria-label={`Call Sales, ${SALES.phone}`}>
              Call Sales
            </a>
            <button type="button" onClick={() => ask(askAnything(""))}>
              Ask Sales
            </button>
          </div>
        </div>
        <SitePhoto slug={SLUG} name="yard" alt="The corner of IDI’s blue and white warehouse, with 151 painted on it, under a blue sky." className="yard-photo" sizes="(min-width: 700px) min(51vw, 660px), 100vw" priority />
      </div>
      <div className="id-wrap reach">
        {[SALES, ACCOUNTING].map((c) => (
          <section key={c.label}>
            <h2>{c.label}</h2>
            <a className="reach-phone" href={c.tel}>
              {c.phone}
            </a>
            <a href={`mailto:${c.email}`}>{c.email}</a>
            <p>Fax {c.fax}</p>
          </section>
        ))}
        <section>
          <h2>Anything else</h2>
          <a href={`mailto:${INFO_EMAIL}`}>{INFO_EMAIL}</a>
        </section>
      </div>
      <section className="pickup">
        <div className="id-wrap">
          <div className="slip visit-page">
            <div>
              <h2 id="hours" tabIndex={-1}>
                Office and pick-up hours
              </h2>
              <p>Call Sales to confirm where to collect your order.</p>
            </div>
            <Desks />
            <Holidays />
          </div>
        </div>
      </section>
    </Page>
  );
}
