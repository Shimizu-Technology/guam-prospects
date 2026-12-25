import { ConceptPhoto, Lines, Prose } from "../parts";
import { home as copy, store } from "../copy";
import { useSite } from "../lang";
import { Scene } from "../Scene";
import { SiteLink } from "../SiteLink";
import { Plane, Ship } from "../art/Vehicles";
import { Restaurant, Storefront } from "../art/Places";

export function Home() {
  const { t, plain } = useSite();
  return (
    <>
      <Scene />

      <section className="spe-aisle" data-place="aisle">
        <ConceptPhoto name="shelf" alt={plain(store.shelfAlt)} sizes="(min-width: 900px) 520px, 100vw" className="spe-aisle-photo" fallback={<Storefront />} />
        <Prose title={<Lines text={t(copy.shelfTitle)} />}>
          <p>{t(copy.shelfBody)}</p>
          <p>
            <SiteLink to="tokyo-mart" className="spe-link">
              {t(copy.shelfLink)}
            </SiteLink>
          </p>
        </Prose>
      </section>

      <section className="spe-past" data-place="past">
        <h2>
          <span>{t(copy.pastAir)} </span>
          <span>{t(copy.pastSea)}</span>
        </h2>
        <div className="spe-past-planes">
          <Plane cargo={["produce", "produce", "produce"]} />
          <Plane cargo={["fish", "fish", "fish"]} />
        </div>
        <Ship cargo={["rice", "soy", "noodles", "seaweed"]} className="spe-past-ship" />
        <div className="spe-past-body">
          <p>{t(copy.pastBody)}</p>
          <p>{t(copy.pastNow)}</p>
        </div>
      </section>

      <section className="spe-new" data-place="new">
        <div className="spe-new-text">
          <h2>{t(copy.openTitle)}</h2>
          <p>{t(copy.openBody)}</p>
          <p>
            <SiteLink to="new-restaurant" className="spe-link">
              {t(copy.openLink)}
            </SiteLink>
          </p>
        </div>
        <Restaurant className="spe-new-art" />
      </section>
    </>
  );
}
