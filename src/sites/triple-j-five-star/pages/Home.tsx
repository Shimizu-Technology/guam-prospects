import { useState } from "react";
import { Link } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { Art } from "../Art";
import { askAbout, useAsk } from "../ask";
import { BrandName } from "../BrandName";
import { CutStage, StageText } from "../CutStage";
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
          cut={at === 1}
          dishText={
            <>
              <h1>
                Meat and <br className="fs-br" />
                groceries, <br className="fs-br" />
                wholesale, for <br className="fs-br" />
                Guam and Saipan.
              </h1>
              <button type="button" className="fs-btn" data-next="" onClick={() => setAt(1)}>
                See the cut
              </button>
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
          cut={at === 1}
          dishText={
            <>
              <h2>Smoked brisket</h2>
              <p>Seasoned, slow-smoked and sliced.</p>
              <button type="button" className="fs-btn" data-next="" onClick={() => setAt(1)}>
                See the cut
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
  const raw = at > 0.5;
  return (
    <section className="fs-half fs-tomahawk" aria-labelledby="tomahawk">
      <CutStage both at={at} onAt={setAt} dish={<Art name="tomahawk-seared" className="fs-fixed" />} under={<Art name="tomahawk-raw" className="fs-fixed" />} />
      <div className="fs-half-text">
        <h2 id="tomahawk">Tomahawk</h2>
        <p>{CAB}. Drag the star to sear it.</p>
        <div className="fs-go">
          <button type="button" className="fs-btn" onClick={() => ask(askAbout(cutById("tomahawk")))}>
            Ask about tomahawk
          </button>
          <button type="button" className="fs-quiet" onClick={() => setAt(raw ? -1 : 1)}>
            {raw ? "Show it seared" : "Show it raw"}
          </button>
        </div>
      </div>
    </section>
  );
}

function LocoMoco() {
  const [at, setAt] = useState(0);
  const ask = useAsk();
  const cut = at === 1;
  return (
    <section className="fs-half fs-loco" aria-labelledby="loco-moco">
      <CutStage side="right" at={at} onAt={setAt} dish={<Art name="loco-moco" className="fs-plate" />} over={<Art name="patties" />} />
      <div className="fs-half-text">
        <h2 id="loco-moco">Loco moco</h2>
        <p>It starts with {CAB} patties.</p>
        <div className="fs-go">
          <button type="button" className="fs-btn" onClick={() => ask(askAbout(cutById("patties")))}>
            Ask about patties
          </button>
          <button type="button" className="fs-quiet" onClick={() => setAt(cut ? 0 : 1)}>
            {cut ? "Back to the plate" : "Show the patties"}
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
            <li key={b.id} data-long={b.name.length > 20 || undefined}>
              <button type="button" onClick={() => ask(askAbout(b))}>
                <BrandName name={b.name} />
              </button>
              <Star />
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
          <p>We’re also an approved supplier for military food service.</p>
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
