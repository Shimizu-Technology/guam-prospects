import { useState } from "react";
import { Link } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { Art, Spread } from "../Art";
import { askAbout, useAsk } from "../ask";
import { BrandName } from "../BrandName";
import { CutStage, StageText, Way } from "../CutStage";
import { BASE, BRANDS, CAB, cutById, SLUG } from "../data";
import site from "../site.json";
import { Star } from "../Star";

const { hero } = site.imagery;

function Opening() {
  const [at, setAt] = useState(0);
  const turned = at > 0.5;
  const way = <Way phone="up" wide="right" />;
  return (
    <section className="fs-opening" aria-label="Tenderloin">
      <CutStage
        at={at}
        onAt={setAt}
        label="Tenderloin, from the dish to the raw cut"
        says={["The carved dish", "Part dish, part raw cut", "The raw tenderloin"]}
        way={way}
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
          back="See the dish"
          onTurn={() => setAt(turned ? 0 : 1)}
          before={
            <>
              <h1>
                Meat and <br className="fs-br" />
                groceries, <br className="fs-br" />
                wholesale, for <br className="fs-br" />
                Guam and Saipan.
              </h1>
              <p>Drag the star {way} for the raw cut.</p>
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
  const way = <Way phone="up" wide="left" />;
  return (
    <section className="fs-brisket" aria-label="Brisket">
      <CutStage
        side="right"
        at={at}
        onAt={setAt}
        label="Brisket, from smoked to raw"
        says={["Smoked and sliced", "Part smoked, part raw", "Raw"]}
        way={way}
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
              <p>Seasoned, slow-smoked and sliced. Drag the star {way} to see it raw.</p>
            </>
          }
          after={
            <>
              <h2>Brisket</h2>
              <p>{CAB}. Drag the star back to see it smoked.</p>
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
        says={["Raw", "Half raw, half seared", "Seared"]}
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
            <p>{CAB}. Drag the star right to sear it.</p>
          </>
        }
        after={
          <>
            <h2>Tomahawk</h2>
            <p>{CAB}. Drag the star left to see it raw.</p>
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
        says={["The plate", "Part plate, part raw patties", "The raw patties"]}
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
            <p>It starts with {CAB} patties. Drag the star up to see them.</p>
          </>
        }
        after={
          <>
            <h2>Beef patties</h2>
            <p>{CAB}. Drag the star down for the plate.</p>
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
        <Link className="fs-link" to={`${BASE}/cuts`}>
          Search every cut and brand
        </Link>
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
