import { useState } from "react";
import { Link } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { Art } from "../Art";
import { ASK_ANYTHING, askAbout, useAsk } from "../ask";
import { BrandName } from "../BrandName";
import { CutStage, StageText, Swap } from "../CutStage";
import { BASE, BRANDS, CAB, cutById, SLUG } from "../data";
import site from "../site.json";
import { Star } from "../Star";

const { hero, brisket: brisketPhoto } = site.imagery;

function Opening() {
  const [at, setAt] = useState(0);
  const ask = useAsk();
  const cut = cutById("tenderloin");
  return (
    <section className="fs-opening" aria-label="Tenderloin">
      <CutStage
        at={at}
        onAt={setAt}
        label="Tenderloin, from the dish to the raw cut"
        says={["The carved dish", "Part dish, part raw cut", "The raw tenderloin"]}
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
              fallback={<Art name="tenderloin-seared" className="fs-drawn-dish" lazy={false} />}
            />
            <p className="fs-credit">Hyatt Regency Guam chefs, Meat Minutes</p>
          </>
        }
        over={<Art name="tenderloin" lazy={false} />}
      >
        <StageText
          cut={at > 0.5}
          dishText={
            <>
              <h1>
                Meat and <br className="fs-br" />
                groceries, <br className="fs-br" />
                wholesale, for <br className="fs-br" />
                Guam and Saipan.
              </h1>
              <div className="fs-first">
                <button type="button" className="fs-btn" data-next="" onClick={() => setAt(1)}>
                  See the raw tenderloin
                </button>
                <button type="button" className="fs-quiet" onClick={() => ask(ASK_ANYTHING)}>
                  Ask sales
                </button>
              </div>
            </>
          }
          cutText={
            <>
              <h2>Tenderloin</h2>
              <div className="fs-back">
                <p>{CAB}</p>
                <button type="button" className="fs-quiet" onClick={() => setAt(0)}>
                  Back to the dish
                </button>
              </div>
              <button type="button" className="fs-btn" data-next="" onClick={() => ask(askAbout(cut))}>
                Ask about tenderloin
              </button>
            </>
          }
        />
      </CutStage>
    </section>
  );
}

function Brisket() {
  const [at, setAt] = useState(0);
  const ask = useAsk();
  const cut = cutById("brisket");
  return (
    <section className="fs-brisket" aria-label="Brisket">
      <CutStage
        side="right"
        at={at}
        onAt={setAt}
        label="Brisket, from the dish to the raw cut"
        says={["The smoked dish", "Part dish, part raw cut", "The raw brisket"]}
        dish={
          <>
            <SitePhoto
              slug={SLUG}
              name={brisketPhoto.image}
              mobileName={brisketPhoto.mobileImage}
              alt={brisketPhoto.alt}
              sizes="1280px"
              className="fs-photo"
              fallback={<Art name="brisket-smoked" className="fs-drawn-dish" />}
            />
            <p className="fs-credit">From Meat Minutes</p>
          </>
        }
        over={<Art name="brisket" />}
      >
        <StageText
          cut={at > 0.5}
          dishText={
            <>
              <h2>Smoked brisket</h2>
              <p>Seasoned, slow-smoked and sliced.</p>
              <button type="button" className="fs-btn" data-next="" onClick={() => setAt(1)}>
                See the raw brisket
              </button>
            </>
          }
          cutText={
            <>
              <h2>Brisket</h2>
              <div className="fs-back">
                <p>{CAB}</p>
                <button type="button" className="fs-quiet" onClick={() => setAt(0)}>
                  Back to the dish
                </button>
              </div>
              <button type="button" className="fs-btn" data-next="" onClick={() => ask(askAbout(cut))}>
                Ask about brisket
              </button>
            </>
          }
        />
      </CutStage>
    </section>
  );
}

function Tomahawk() {
  const [at, setAt] = useState(0);
  const ask = useAsk();
  const seared = at > 0.5;
  return (
    <section className="fs-half fs-tomahawk" aria-labelledby="tomahawk">
      <CutStage
        both
        at={at}
        onAt={setAt}
        label="Tomahawk, from raw to seared"
        says={["Raw", "Half raw, half seared", "Seared"]}
        dish={<Art name="tomahawk-raw" className="fs-fixed" />}
        under={<Art name="tomahawk-seared" className="fs-fixed" />}
      />
      <div className="fs-half-text">
        <h2 id="tomahawk">Tomahawk</h2>
        <p>
          {CAB}. <Swap turned={seared} off="Drag the star right to sear it." on="Seared. Drag it back for raw." />
        </p>
        <div className="fs-go">
          <button type="button" className="fs-btn" onClick={() => ask(askAbout(cutById("tomahawk")))}>
            Ask about tomahawk
          </button>
          <button type="button" className="fs-quiet" onClick={() => setAt(seared ? -1 : 1)}>
            <Swap turned={seared} off="Show it seared" on="Show it raw" />
          </button>
        </div>
      </div>
    </section>
  );
}

function LocoMoco() {
  const [at, setAt] = useState(0);
  const ask = useAsk();
  const cut = at > 0.5;
  return (
    <section className="fs-half fs-loco" aria-labelledby="loco-moco">
      <CutStage
        side="right"
        at={at}
        onAt={setAt}
        label="Loco moco, from the plate to the raw patties"
        says={["The plate", "Part plate, part raw patties", "The raw patties"]}
        dish={<Art name="loco-moco" className="fs-plate" />}
        over={<Art name="patties" />}
      />
      <div className="fs-half-text">
        <h2 id="loco-moco">Loco moco</h2>
        <p>It starts with {CAB} patties.</p>
        <div className="fs-go">
          <button type="button" className="fs-btn" onClick={() => ask(askAbout(cutById("patties")))}>
            Ask about patties
          </button>
          <button type="button" className="fs-quiet" onClick={() => setAt(cut ? 0 : 1)}>
            <Swap turned={cut} off="Show the patties" on="Back to the plate" />
          </button>
        </div>
      </div>
    </section>
  );
}

function Names() {
  const ask = useAsk();
  return (
    <section className="fs-names" aria-labelledby="names">
      <div className="fs-wrap">
        <h2 id="names">Thirteen brands in our portfolio. Tap one to ask about price, pack size and availability.</h2>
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
