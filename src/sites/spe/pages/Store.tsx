import { CONTACT, store as copy } from "../copy";
import { useSite } from "../lang";
import { ConceptPhoto, Masthead, Prose } from "../parts";
import { Goods } from "../art/Goods";
import { Storefront } from "../art/Places";

export function Store() {
  const { t, plain, ask } = useSite();
  return (
    <>
      <Masthead
        title={t(copy.title)}
        lead={t(copy.lead)}
        action={
          <a className="spe-link" href={CONTACT.martPhoneHref}>
            {t(copy.callStore)}
          </a>
        }
        art={<ConceptPhoto first name="storefront" alt={plain(copy.frontAlt)} caption={t(copy.frontCap)} sizes="(max-width: 899px) 100vw, 45vw" className="spe-front" fallback={<Storefront />} />}
      />

      <section className="spe-walk" data-place="walk">
        <Prose title={t(copy.cooksTitle)}>
          <p>{t(copy.cooksBody)}</p>
          <button type="button" className="spe-button" onClick={() => ask({ topic: "general" })}>
            {t(copy.askWholesale)}
          </button>
        </Prose>
        <div className="spe-walk-photos">
          <ConceptPhoto name="shelf" alt={plain(copy.shelfAlt)} caption={t(copy.shelfCap)} sizes="318px" fallback={<Goods id="seasonings" />} />
          <ConceptPhoto name="fresh" alt={plain(copy.freshAlt)} caption={t(copy.freshCap)} sizes="318px" fallback={<Goods id="produce" />} />
        </div>
      </section>

      <section className="spe-sign-story" data-place="sign">
        <ConceptPhoto name="sign" alt={plain(copy.signAlt)} sizes="440px" className="spe-sign-photo" fallback={<p className="spe-sign-type">SPE TOKYO MART</p>} />
        <Prose title={t(copy.signTitle)}>
          <p>{t(copy.signBody)}</p>
          <p className="spe-early">{t(copy.past)}</p>
        </Prose>
      </section>

      <section className="spe-visit" data-place="visit">
        <h2>{t(copy.visit)}</h2>
        <p className="spe-visit-address">{CONTACT.mart}</p>
        <p>{t(copy.hours)}</p>
        <p>
          <a className="spe-button" href={CONTACT.martPhoneHref}>
            {t(copy.callStore)}
          </a>
          <span className="spe-visit-phone">{CONTACT.martPhone}</span>
        </p>
      </section>
    </>
  );
}
