import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { getPrivateImage } from "../../../lib/privateAssets";
import { Art, Spread, Still, type StillName } from "../Art";
import { askAbout, askSearch, useAsk } from "../ask";
import { BrandName } from "../BrandName";
import { CutStage, StageText } from "../CutStage";
import { BASE, BRANDS, CAB, cutById, SLUG } from "../data";
import site from "../site.json";
import { Arrow } from "../Star";

const { hero } = site.imagery;
const FILMED = getPrivateImage(SLUG, hero.image) !== null;

function Opening() {
  const [at, setAt] = useState(0);
  const turned = at > 0.5;
  return (
    <section className="fs-opening" aria-label="Tenderloin">
      <CutStage
        at={at}
        onAt={setAt}
        label="Tenderloin, from the dish to the raw cut"
        hint="Drag the star right to see the raw tenderloin"
        says={["Cooked, the carved dish", "Raw, the whole tenderloin"]}
        dish={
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
        }
        under={<SitePhoto slug={SLUG} name={hero.raw} mobileName={hero.mobileRaw} alt={hero.rawAlt} sizes={hero.sizes} className="fs-photo" fallback={<Art name="tenderloin" className="fs-fixed" lazy={false} />} />}
        credit={FILMED && (turned ? "Meat Minutes" : "Hyatt Regency Guam chefs, Meat Minutes")}
      >
        <StageText
          className="fs-text"
          turned={turned}
          cut={cutById("tenderloin")}
          first={{ says: "Ask sales", ask: () => askSearch(false) }}
          see="See it raw"
          back={FILMED ? "See the chefs" : "See the dishes"}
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
              <p>
                {CAB}<span className="fs-cooked">. Watch it cooked:</span>
              </p>
              <p className="fs-watch">
                {cutById("tenderloin").dishes.map((d) => (
                  <a key={d.watch} href={d.watch} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${d.name} on YouTube`}>
                    {d.name}
                  </a>
                ))}
              </p>
            </>
          }
        />
      </CutStage>
    </section>
  );
}

/** A dish from the series on one side of the line, and the same cut raw on the other. */
function Pair({ id, of, name, side, label, says, see, back, before, after }: { id: "tomahawk" | "brisket" | "strip"; of: [dish: StillName, raw: StillName]; name: string; side: "left" | "right"; label: string; says: [string, string]; see: string; back: string; before: ReactNode; after: ReactNode }) {
  const [at, setAt] = useState(0);
  const turned = at > 0.5;
  return (
    <section className={`fs-show fs-${id}`} aria-label={name}>
      <CutStage side={side} at={at} onAt={setAt} label={label} says={says} dish={<Still name={of[0]} />} under={<Still name={of[1]} />} credit={getPrivateImage(SLUG, of[0]) !== null && "Meat Minutes"} />
      <StageText className="fs-show-text" turned={turned} cut={cutById(id)} see={see} back={back} onTurn={() => setAt(turned ? 0 : 1)} before={before} after={after} />
    </section>
  );
}

const Watch = ({ id, dish, children }: { id: string; dish: string; children: ReactNode }) => (
  <a href={cutById(id).dishes.find((d) => d.name === dish)?.watch} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

function Pairs() {
  return (
    <>
      <Pair
        id="tomahawk"
        of={["tomahawk-grilled", "tomahawk-raw"]}
        name="Tomahawk"
        side="right"
        label="Tomahawk, from grilled to raw"
        says={["Cooked, on the grill", "Raw"]}
        see="See it raw"
        back="See it grilled"
        before={
          <>
            <h2>Grilled tomahawk</h2>
            <p>
              {CAB}, over an open flame.{" "}
              <Watch id="tomahawk" dish="Grilled tomahawk">
                Watch the grilled tomahawk
              </Watch>
            </p>
          </>
        }
        after={
          <>
            <h2>Tomahawk</h2>
            <p>{CAB}, on its long rib bone.</p>
          </>
        }
      />
      <div className="fs-two">
        <Pair
          id="brisket"
          of={["brisket-smoked", "brisket-raw"]}
          name="Brisket"
          side="right"
          label="Brisket, from smoked to raw"
          says={["Cooked, smoked", "Raw"]}
          see="See it raw"
          back="See it smoked"
          before={
            <>
              <h2>Smoked brisket</h2>
              <p>
                {CAB}, seasoned and slow-smoked.{" "}
                <Watch id="brisket" dish="Smoked brisket">
                  Watch the smoked brisket
                </Watch>
              </p>
            </>
          }
          after={
            <>
              <h2>Brisket</h2>
              <p>
                {CAB}. Meat Minutes also cooks it as{" "}
                <Watch id="brisket" dish="Tinala’ katne">
                  Tinala’ katne
                </Watch>
              </p>
            </>
          }
        />
        {/* The grilled side has no drawing, so a build without the photos goes without this one. */}
        {getPrivateImage(SLUG, "strip-grilled") && (
          <Pair
            id="strip"
            of={["strip-grilled", "strip-raw"]}
            name="Strip loin"
            side="left"
            label="Strip loin, from the grill to the raw cut"
            says={["Cooked, on the grill", "Raw"]}
            see="See it raw"
            back="See it grilled"
            before={
              <>
                <h2>Grilled strip loin</h2>
                <p>
                  {CAB}, kalbi style.{" "}
                  <Watch id="strip" dish="Strip loin, kalbi style">
                    Watch the grilled strip loin
                  </Watch>
                </p>
              </>
            }
            after={
              <>
                <h2>Strip loin</h2>
                <p>{CAB}, before grilling.</p>
              </>
            }
          />
        )}
      </div>
    </>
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
        <ul className="fs-grid">
          {BRANDS.map((b) => (
            <li key={b.id}>
              <button type="button" onClick={() => ask(askAbout(b))}>
                <span>
                  <BrandName name={b.name} />
                </span>
                <Arrow />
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
        <h2 id="who">We supply hotels, restaurants and grocery stores.</h2>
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
      {/* The brands are four pictures down. */}
      <Link className="fs-jump" to="#names">
        Looking for a brand? See all we list
      </Link>
      <Pairs />
      <Names />
      <Who />
    </>
  );
}
