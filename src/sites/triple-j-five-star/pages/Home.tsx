import { useState } from "react";
import { Link } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { getPrivateImage } from "../../../lib/privateAssets";
import { Art, Spread } from "../Art";
import { askAbout, useAsk } from "../ask";
import { BrandName } from "../BrandName";
import { CutStage, StageText, Way } from "../CutStage";
import { BASE, BRANDS, CAB, cutById, SLUG } from "../data";
import site from "../site.json";
import { Star } from "../Star";

const { hero } = site.imagery;
const TWO_BONE = cutById("tomahawk").dishes.find((d) => d.name.startsWith("Two"))?.watch;

function Opening() {
  const [at, setAt] = useState(0);
  const turned = at > 0.5;
  return (
    <section className="fs-opening" aria-label="Tenderloin">
      <CutStage
        at={at}
        onAt={setAt}
        label="Tenderloin, from the dish to the raw cut"
        says={["The carved dish, and the start of the raw cut", "Half dish, half raw cut", "The raw tenderloin", "raw cut"]}
        way={<Way phone="up" wide="right" />}
        dish={
          <>
            <SitePhoto
              slug={SLUG}
              name={hero.image}
              mobileName={hero.mobileImage}
              alt={hero.alt}
              sizes={hero.sizes}
              priority
              className="fs-photo"
              fallback={<Spread lazy={false} />}
            />
            <p className="fs-credit">Hyatt Regency Guam chefs, Meat Minutes</p>
          </>
        }
        under={<Art name="tenderloin" className="fs-fixed" lazy={false} />}
      >
        <StageText
          className="fs-text"
          turned={turned}
          cut={cutById("tenderloin")}
          see="See it raw"
          back={getPrivateImage(SLUG, hero.image) ? "See the chefs" : "See the dishes"}
          onTurn={() => setAt(turned ? 0 : 1)}
          before={
            <>
              <h1>
                Meat and <br className="fs-br" />
                groceries, <br className="fs-br" />
                wholesale, for <br className="fs-br" />
                Guam and Saipan.
              </h1>
              <p>Ask about price and pack sizes.</p>
            </>
          }
          after={
            <>
              <h2>Tenderloin</h2>
              <p>{CAB}</p>
            </>
          }
        />
      </CutStage>
    </section>
  );
}

function Brisket() {
  const [at, setAt] = useState(0);
  const turned = at > 0.5;
  return (
    <section className="fs-brisket" aria-label="Brisket">
      <CutStage
        side="right"
        at={at}
        onAt={setAt}
        label="Brisket, from smoked to raw"
        says={["Smoked and sliced", "Half smoked, half raw", "Raw", "raw"]}
        way={<Way phone="up" wide="left" />}
        dish={<Art name="brisket-smoked" className="fs-fixed" />}
        under={<Art name="brisket" className="fs-fixed" />}
      >
        <StageText
          className="fs-text"
          turned={turned}
          cut={cutById("brisket")}
          see="See it raw"
          back="See it smoked"
          onTurn={() => setAt(turned ? 0 : 1)}
          before={
            <>
              <h2>Smoked brisket</h2>
              <p>{CAB}, seasoned, slow-smoked and sliced.</p>
            </>
          }
          after={
            <>
              <h2>Brisket</h2>
              <p>{CAB}. Meat Minutes also cooks it as Tinala’ katne.</p>
            </>
          }
        />
      </CutStage>
    </section>
  );
}

function Tomahawk() {
  const [at, setAt] = useState(0);
  const turned = at > 0.5;
  return (
    <section className="fs-half fs-tomahawk" aria-label="Tomahawk">
      <CutStage
        both
        at={at}
        onAt={setAt}
        label="Tomahawk, from raw to seared"
        says={["Raw", "Half raw, half seared", "Seared", "seared"]}
        way="right"
        dish={<Art name="tomahawk-raw" className="fs-fixed" />}
        under={<Art name="tomahawk-seared" className="fs-fixed" />}
      />
      <StageText
        className="fs-half-text"
        turned={turned}
        cut={cutById("tomahawk")}
        see="See it seared"
        back="See it raw"
        onTurn={() => setAt(turned ? -1 : 1)}
        before={
          <>
            <h2>Tomahawk</h2>
            <p>{CAB}, on its long rib bone.</p>
          </>
        }
        after={
          <>
            <h2>Tomahawk</h2>
            <p>
              {CAB}, off the grill.{" "}
              <a href={TWO_BONE} target="_blank" rel="noopener noreferrer">
                Watch the two-bone tomahawk
              </a>
            </p>
          </>
        }
      />
    </section>
  );
}

function LocoMoco() {
  const [at, setAt] = useState(0);
  const turned = at > 0.5;
  return (
    <section className="fs-half fs-loco" aria-label="Loco moco">
      <CutStage
        side="right"
        at={at}
        onAt={setAt}
        label="Loco moco, from the plate to the raw patties"
        says={["The plate", "Half plate, half raw patties", "The raw patties", "raw patties"]}
        way="up"
        dish={<Art name="loco-moco" className="fs-fixed" />}
        under={<Art name="loco-raw" className="fs-fixed" />}
      />
      <StageText
        className="fs-half-text"
        turned={turned}
        cut={cutById("patties")}
        thing="patties"
        see="See the patties"
        back="See the plate"
        onTurn={() => setAt(turned ? 0 : 1)}
        before={
          <>
            <h2>Loco moco</h2>
            <p>{CAB} patties under gravy and a fried egg, with rice.</p>
          </>
        }
        after={
          <>
            <h2>Beef patties</h2>
            <p>{CAB}, before the gravy goes on.</p>
          </>
        }
      />
    </section>
  );
}

function Names() {
  const ask = useAsk();
  return (
    <section className="fs-names" aria-labelledby="names">
      <div className="fs-wrap">
        <h2 id="names">Thirteen brands from our portfolio. Pick one to ask about price, pack size and availability.</h2>
        <Link className="fs-link" to={`${BASE}/cuts`}>
          Search every cut and brand
        </Link>
        <ul>
          {BRANDS.map((b) => (
            <li key={b.id}>
              <Star />
              <button type="button" onClick={() => ask(askAbout(b))}>
                <BrandName name={b.name} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Who() {
  return (
    <section className="fs-who" aria-labelledby="who">
      <div className="fs-wrap">
        <h2 id="who">Several of Guam’s and Saipan’s top hotels, restaurants and retail grocery stores buy from us.</h2>
        <div>
          <p>Triple J’s Institutional Food Services division is an approved supplier for military food service.</p>
          <Link className="fs-link" to={`${BASE}/who-we-supply`}>
            Who we supply
          </Link>
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  return (
    <>
      <Opening />
      <Brisket />
      <div className="fs-pair">
        <Tomahawk />
        <LocoMoco />
      </div>
      <Names />
      <Who />
    </>
  );
}
