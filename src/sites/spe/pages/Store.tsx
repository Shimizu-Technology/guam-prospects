import { CONTACT, store as copy } from "../copy";
import { useSite } from "../lang";
import { ConceptPhoto, Masthead, Prose } from "../parts";
import { Goods } from "../art/Goods";
import { Storefront } from "../art/Places";

export function Store() {
  const { t, plain, ask } = useSite();
  return (
    <>
      <Masthead title={t(copy.title)} lead={t(copy.lead)} art={<Storefront />} />

      <section className="spe-walk" data-place="walk">
        <Prose title={t(copy.cooksTitle)}>
          <p>{t(copy.cooksBody)}</p>
          <button type="button" className="spe-button" onClick={() => ask({ topic: "general" })}>
            {t(copy.askWholesale)}
          </button>
        </Prose>
        <ConceptPhoto name="udon" alt={plain(copy.udonAlt)} caption={t(copy.udonCap)} sizes="(min-width: 900px) 420px, 100vw" className="spe-walk-a" fallback={<Goods id="noodles" />} />
        <ConceptPhoto name="hands" alt={plain(copy.handsAlt)} caption={t(copy.handsCap)} sizes="(min-width: 900px) 420px, 60vw" className="spe-walk-b" fallback={<Goods id="fish" />} />
      </section>

      <ConceptPhoto name="bento" alt={plain(copy.bentoAlt)} className="spe-band" fallback={<Goods id="foodpack" />} />

      <section className="spe-sign-story" data-place="sign">
        <ConceptPhoto name="sign" alt={plain(copy.signAlt)} sizes="(min-width: 900px) 620px, 100vw" className="spe-sign-photo" fallback={<p className="spe-sign-type">SPE TOKYO MART</p>} />
        <Prose title={t(copy.signTitle)}>
          <p>{t(copy.signBody)}</p>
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
