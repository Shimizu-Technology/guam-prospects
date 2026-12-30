import { Link } from "react-router";
import { useGuamNow } from "../../kit/guam-clock";
import { SitePhoto } from "../../kit/SitePhoto";
import { ADDRESS, BASE, EMAILS, HOURS, MAP, PLACES, PHONE, TEL, openNow } from "./facts";
import { SIZES } from "./photos";
import { SAID } from "./said";
import meta from "./catalog-meta.json";

export function HomeBelow() {
  return (
    <>
      <section className="lf-part-of lf-free" aria-labelledby="lf-free-title">
        <div className="lf-wrap lf-pair">
          <div className="lf-photo">
            <SitePhoto
              slug="luen-fung"
              name="truck"
              mobileName="truck-phone"
              alt="A white Luen Fung truck by a pink wall. Its side lists seafood, beef, poultry, pork, produce, dry food and ice cream, household, personal care and non-food, and says to call for free delivery."
              sizes={SIZES.truck}
              priority
            />
          </div>
          <div className="lf-say">
            <h2 id="lf-free-title">Free delivery</h2>
            <p>For Guam restaurants and hotels.</p>
            <a className="lf-button" href={TEL}>
              Call 646-7072
            </a>
          </div>
        </div>
      </section>

      <section className="lf-part-of lf-said" aria-labelledby="lf-said-title">
        <div className="lf-wrap">
          <h2 id="lf-said-title">Say it the way your kitchen says it</h2>
          <ul role="list">
            {SAID.map(([says, item]) => (
              <li key={says}>
                <Link to={`${BASE}/list?q=${encodeURIComponent(says)}`}>
                  <span className="lf-said-word">{says}</span>
                  <span className="lf-said-item">{item}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="lf-part-of lf-place" aria-labelledby="lf-place-title">
        <div className="lf-wrap lf-pair">
          <div className="lf-photo">
            <SitePhoto
              slug="luen-fung"
              name="building"
              alt="Luen Fung’s main office: pink walls below, a blue metal upper floor with the company sign, and a yellow stairway to the door."
              sizes="(min-width: 1000px) 480px, 100vw"
            />
          </div>
          <div className="lf-say">
            <h2 id="lf-place-title">Look for the pink building with the blue top</h2>
            <p>Walk-ins are welcome at our main office in Tamuning.</p>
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
      <section className="lf-part-of lf-since">
        <div className="lf-wrap lf-pair">
          <div className="lf-say">
            <h1>Since 1972</h1>
            <p className="lf-lead">
              We started in Tamuning in 1972 as a wholesaler and distributor of general merchandise. We serve hotels,
              restaurants, supermarkets and other stores throughout Guam and the Micronesian Islands.
            </p>
          </div>
          <div className="lf-photo">
            <SitePhoto
              slug="luen-fung"
              name="forklift"
              alt="A worker drives a red forklift beside a blue pallet of boxes, under the blue beams of the warehouse."
              sizes={SIZES.forklift}
              priority
            />
          </div>
        </div>
      </section>
      <section className="lf-part-of lf-stock" aria-label="Our warehouse">
        <div className="lf-wrap lf-pair">
          <div className="lf-photo">
            <SitePhoto
              slug="luen-fung"
              name="warehouse"
              alt="An aisle in the warehouse. Cartons are stacked on orange racks several levels high, and a loaded blue pallet waits on the floor."
              sizes="(min-width: 1000px) 480px, 100vw"
            />
          </div>
          <div className="lf-say">
            <h2>What we bring in</h2>
            <p>
              Dry canned goods, frozen meat and seafood, chilled fruits and vegetables. They come from the mainland
              U.S., Australia and Southeast Asia.
            </p>
            <h2>Over 140 people</h2>
            <p>
              That’s all of us on Guam and Saipan: drivers, dispatchers, pullers, mechanics, purchasing, sales and the
              office.
            </p>
          </div>
        </div>
      </section>
      <section className="lf-part-of lf-place" aria-labelledby="lf-three-title">
        <div className="lf-wrap lf-three">
          <div>
            <h2 id="lf-three-title">Two locations on Guam, one on Saipan</h2>
            <p>
              Our Guam locations include a <span className="lf-whole">USDA-approved</span> facility.
            </p>
          </div>
          <ul role="list">
            {PLACES.map((p) => (
              <li key={p.name}>
                <h3>{p.name}</h3>
                <p>{p.what}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

export function ContactPage() {
  const now = openNow(useGuamNow());
  return (
    <>
      <section className="lf-part-of lf-reach">
        <div className="lf-wrap lf-pair">
          <div className="lf-say">
            <h1>Call for price, stock or free delivery</h1>
            <p>Free delivery is for Guam restaurants and hotels.</p>
            <a className="lf-big-number" href={TEL}>
              646-7072
            </a>
            <p>
              Off island, dial <a href={TEL}>{PHONE}</a>.
            </p>
          </div>
          <div className="lf-today">
            <h2>{now.says[0]}</h2>
            <p>{now.says[1] ?? now.day}</p>
            <dl className="lf-hours">
              {HOURS.map((h) => (
                <div key={h.days} data-today={h.time === now.hours || undefined}>
                  <dt>{h.days}</dt>
                  <dd>{h.time}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
      <section className="lf-part-of lf-place" aria-labelledby="lf-find-us-title">
        <div className="lf-wrap lf-pair">
          <div className="lf-photo">
            <SitePhoto
              slug="luen-fung"
              name="sign"
              alt="The Luen Fung Enterprises corporate office sign on a blue metal wall, above white windows."
              sizes={SIZES.sign}
              priority
            />
          </div>
          <div className="lf-say">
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
        </div>
      </section>
      <section className="lf-part-of lf-mail" aria-labelledby="lf-mail-title">
        <div className="lf-wrap">
          <h2 id="lf-mail-title">Email</h2>
          <dl>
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
      </section>
    </>
  );
}

export function MissingPage() {
  return (
    <section className="lf-part-of lf-reach">
      <div className="lf-wrap lf-say">
        <h1>That page isn’t on the truck</h1>
        <p>Our list is, with {meta.total.toLocaleString("en-US")} items.</p>
        <Link className="lf-button" to={`${BASE}/list`}>
          Open the list
        </Link>
      </div>
    </section>
  );
}
