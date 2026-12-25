import { Link } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { ADDRESS, BASE, EMAILS, HOURS, MAP, PHONE, PLACES_THEY_ARE, TEL, openNow } from "./facts";
import { Painted } from "./Painted";
import meta from "./catalog-meta.json";

/** What a kitchen says, and the line on the list it finds. Copied from the list as printed. */
const SAID: [says: string, item: string, pack: string][] = [
  ["calamari", "SQUID RING CLEANED IQF", "10/2.2 LB"],
  ["oxtail", "BEEF NZ TAILS IW 90945", "1/50 LB"],
  ["boba", "TAPIOCA PEARL LARGE", "50/16 OZ"],
  ["tater tots", "POTATO TATER PUFFS", "6/5 LB"],
  ["toilet paper", "BATHROOM TISSUE 96 CT", "1/96 CT"],
];

export function HomeBelow() {
  return (
    <>
      <section className="lf-free" aria-labelledby="lf-free-title">
        <div className="lf-free-say">
          <h2 id="lf-free-title">
            <Painted word="free" />
            <Painted word="delivery" />
            <span className="lf-sr">Free delivery</span>
          </h2>
          <p>Our drivers deliver to restaurants and hotels all over Guam.</p>
          <a className="lf-button" href={TEL}>
            Call 646-7072
          </a>
        </div>
        <div className="lf-free-truck">
          <SitePhoto
            slug="luen-fung"
            name="truck"
            mobileName="truck-phone"
            alt="A white Luen Fung truck by a pink wall. Its side lists seafood, beef, poultry, pork, produce, dry food and ice cream, house hold, personal care and non-food, and says to call for free delivery."
            sizes="(min-width: 1000px) 66vw, 100vw"
          />
        </div>
      </section>

      <section className="lf-said" aria-labelledby="lf-said-title">
        <div className="lf-wrap">
          <div className="lf-said-head">
            <h2 id="lf-said-title">Say it the way your kitchen says it</h2>
            <p>The list is written in warehouse shorthand. The search knows both.</p>
          </div>
          <ul className="lf-said-list">
            {SAID.map(([says, item, pack]) => (
              <li key={says}>
                <Link to={`${BASE}/list?q=${encodeURIComponent(says)}`}>
                  <span className="lf-said-word">{says}</span>
                  <span className="lf-said-item">
                    {item} <b>{pack}</b>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="lf-home-place" aria-labelledby="lf-place-title">
        <div className="lf-wrap lf-home-place-grid">
          <div className="lf-photo">
            <SitePhoto
              slug="luen-fung"
              name="building"
              alt="The cab of a Luen Fung truck beside the company’s pink building, with its yellow stairway and blue metal upper floor."
              sizes="(min-width: 1000px) 50vw, 100vw"
            />
          </div>
          <div className="lf-home-place-say">
            <h2 id="lf-place-title">Look for the pink building with the blue top</h2>
            <p>Walk-ins are welcome at our main office in Tamuning. Over 140 of us work on Guam and Saipan.</p>
            <Link className="lf-button" to={`${BASE}/contact`}>
              Hours and directions
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

export function AboutPage() {
  return (
    <>
      <section className="lf-since">
        <div className="lf-wrap lf-since-grid">
          <h1>
            <Painted word="since" />
            <span className="lf-sr">Since 1972</span>
          </h1>
          <p className="lf-lead">
            We started in Tamuning in 1972 as a wholesaler and distributor of general merchandise. We serve hotels,
            restaurants, supermarkets and other stores throughout Guam and the Micronesian Islands.
          </p>
        </div>
        <div className="lf-photo lf-since-photo">
          <SitePhoto
            slug="luen-fung"
            name="forklift"
            alt="A worker drives a red forklift beside a blue pallet of boxes, under the blue beams of the warehouse."
            sizes="(min-width: 1000px) 53vw, 100vw"
          />
        </div>
      </section>
      <section className="lf-racks" aria-label="Our warehouse">
        <div className="lf-photo lf-racks-photo">
          <SitePhoto
            slug="luen-fung"
            name="warehouse"
            alt="An aisle in the warehouse. Cartons are stacked on orange racks several levels high, and a loaded blue pallet waits on the floor."
            sizes="(min-width: 1000px) 50vw, 100vw"
          />
        </div>
        <div className="lf-shelves">
          <div>
            <h2>What we bring in</h2>
            <p>
              Dry canned goods, frozen meat and seafood, chilled fruits and vegetables. They come from the mainland
              U.S., Australia and Southeast Asia.
            </p>
          </div>
          <div>
            <h2>Over 140 people</h2>
            <p>
              That’s all of us on Guam and Saipan: drivers, dispatchers, pullers, mechanics, purchasing, sales and the
              office.
            </p>
          </div>
          <div>
            <h2>USDA approved</h2>
            <p>Our Guam locations include a USDA-approved facility.</p>
          </div>
        </div>
      </section>
      <section className="lf-three" aria-labelledby="lf-three-title">
        <div className="lf-wrap">
          <h2 id="lf-three-title">Three locations</h2>
          <ul>
            {PLACES_THEY_ARE.map((p) => (
              <li key={p.name}>
                <h3>{p.name}</h3>
                {p.what && <p>{p.what}</p>}
              </li>
            ))}
          </ul>
          <Link className="lf-button" to={`${BASE}/list`}>
            See the list
          </Link>
        </div>
      </section>
    </>
  );
}

export function ContactPage() {
  const now = openNow();
  return (
    <>
      <section className="lf-reach">
        <div className="lf-wrap">
          <div>
            <h1>Call for price, stock or free delivery</h1>
            <a className="lf-big-number" href={TEL}>
              <Painted word="number" />
              <span className="lf-sr">Call 646-7072</span>
            </a>
            <p className="lf-lead">
              Off island, dial <a href={TEL}>{PHONE}</a>.
            </p>
          </div>
          <div className="lf-today">
            <h2>{now.day}</h2>
            <p className="lf-today-time">{now.hours}</p>
            <p>
              {now.says.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </p>
            <address>
              {ADDRESS[0]}
              <br />
              {ADDRESS[1]}
            </address>
          </div>
        </div>
      </section>
      <section className="lf-details">
        <div className="lf-wrap lf-details-grid">
          <div>
            <h2>Email</h2>
            <dl className="lf-emails">
              {EMAILS.map((e) => (
                <div key={e.address}>
                  <dt>{e.label}</dt>
                  <dd>
                    <a href={`mailto:${e.address}`}>{e.address}</a>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h2>Hours</h2>
            <dl className="lf-hours">
              {HOURS.map((h) => (
                <div key={h.days}>
                  <dt>{h.days}</dt>
                  <dd>{h.time}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
      <section className="lf-find-us" aria-labelledby="lf-find-us-title">
        <div className="lf-photo">
          <SitePhoto
            slug="luen-fung"
            name="sign"
            alt="The Luen Fung Enterprises corporate office sign on a blue metal wall, above white windows."
            sizes="(min-width: 1000px) 62vw, 100vw"
          />
        </div>
        <div className="lf-find-us-say">
          <h2 id="lf-find-us-title">Come to the main office</h2>
          <address>
            {ADDRESS[0]}
            <br />
            {ADDRESS[1]}
          </address>
          <p>We sell directly to customers here.</p>
          <a className="lf-button" href={MAP} target="_blank" rel="noopener noreferrer">
            Open the map
          </a>
        </div>
      </section>
    </>
  );
}

export function MissingPage() {
  return (
    <section className="lf-reach lf-missing">
      <div className="lf-wrap">
        <h1>That page isn’t on the truck</h1>
        <p className="lf-lead">The list is: {meta.total.toLocaleString("en-US")} items.</p>
        <Link className="lf-button" to={`${BASE}/list`}>
          Open the list
        </Link>
      </div>
    </section>
  );
}
