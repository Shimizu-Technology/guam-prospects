import type { ReactNode } from "react";
import { COMPANY, CONTACT, contact as copy, store } from "../copy";
import { useSite } from "../lang";
import { ConceptPhoto, Masthead } from "../parts";
import { Harmon, Storefront } from "../art/Places";

const maps = (query: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

export function Contact() {
  const { t, plain, ask } = useSite();
  const row = (label: ReactNode, value: ReactNode) => (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
  const map = (query: string) => (
    <a className="spe-link" href={maps(query)} target="_blank" rel="noopener noreferrer">
      {t(copy.map)}
    </a>
  );
  return (
    <>
      <Masthead
        title={t(copy.title)}
        lead={t(copy.lead)}
        action={
          <>
            <a className="spe-bigphone" href={CONTACT.phoneHref}>
              {CONTACT.phone}
            </a>
            <button type="button" className="spe-button" onClick={() => ask({ topic: "general" })}>
              {t(copy.write)}
            </button>
          </>
        }
        art={<Harmon />}
      />
      <section className="spe-doors" data-place="doors">
        <div>
          <h2>{t(copy.wholesale)}</h2>
          <p>{t(copy.wholesaleFor)}</p>
          <ConceptPhoto first name="warehouse" alt={plain(copy.photoAlt)} caption={t(copy.photoCap)} sizes="(max-width: 420px) 100vw, 380px" className="spe-door-photo" fallback={<Harmon />} />
          <div className="spe-door-visit">
            <p className="spe-company">{COMPANY}</p>
            <dl>
              {row(
                t(copy.address),
                <>
                  {CONTACT.address} {map(`${CONTACT.address}, Guam`)}
                </>
              )}
            </dl>
          </div>
          <p>{t(copy.before)}</p>
          <dl>
            {row(t(copy.phone), <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>)}
            {row(t(copy.fax), CONTACT.fax)}
            {row(t(copy.mail), CONTACT.mail)}
          </dl>
        </div>
        <div>
          <h2>{t(copy.retail)}</h2>
          <p>{t(copy.retailFor)}</p>
          <ConceptPhoto name="storefront" alt={plain(store.frontAlt)} caption={t(store.frontCap)} sizes="(max-width: 420px) 100vw, 380px" className="spe-door-photo" fallback={<Storefront />} />
          <div className="spe-door-visit">
            <p className="spe-company">{t(store.title)}</p>
            <dl>
              {row(
                t(copy.address),
                <>
                  {CONTACT.mart} {map(`Tokyo Mart, ${CONTACT.mart}, Guam`)}
                </>
              )}
            </dl>
          </div>
          <p>{t(store.hours)}</p>
          <dl>{row(t(copy.phone), <a href={CONTACT.martPhoneHref}>{CONTACT.martPhone}</a>)}</dl>
        </div>
      </section>
    </>
  );
}
