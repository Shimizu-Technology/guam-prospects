import { Link } from "react-router";
import { BASE, CONTACT, useAsk } from "../lib";
import { HoursScale } from "../parts";

export function Contact() {
  const ask = useAsk();
  return (
    <>
      <section className="reach">
        <div className="wide">
          <h1>Call with the size you need</h1>
          <a className="reach-phone" href={CONTACT.tel}>
            {CONTACT.phone}
          </a>
          <div className="reach-line">
            <dl className="reach-rows">
              <div>
                <dt>Email</dt>
                <dd>
                  <a href={CONTACT.mail}>{CONTACT.email}</a>
                </dd>
              </div>
              <div>
                <dt>Fax</dt>
                <dd>{CONTACT.fax}</dd>
              </div>
              <div>
                <dt>Address</dt>
                <dd>
                  {CONTACT.street}, {CONTACT.city}
                  <a className="reach-map" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${CONTACT.street}, ${CONTACT.city}`)}`} target="_blank" rel="noopener noreferrer">
                    Open in Maps
                  </a>
                </dd>
              </div>
            </dl>
            <button type="button" className="button" onClick={() => ask({ name: "an order or an item", rows: [["To", "Evertrade Hotel & Restaurant Supplies"]], question: "" })}>
              Write a question
            </button>
          </div>
        </div>
      </section>
      <section className="noon">
        <div className="wide">
          <div className="noon-say">
            <h2>Open six days. Noon is the cutoff.</h2>
            <p>Order before 12 PM for same-day delivery. Later orders are delivered the next day. After noon on Saturday, ask which day.</p>
          </div>
          <HoursScale />
        </div>
      </section>
    </>
  );
}

export function NotHere() {
  return (
    <section className="reach nothere">
      <div className="wide">
        <h1>That page doesn't fit</h1>
        <p>There's nothing at this address. These are the pages that are here.</p>
        <p className="nothere-links">
          <Link to={BASE}>Match a lid</Link>
          <Link to={`${BASE}/lids`}>Cup and lid chart</Link>
          <Link to={`${BASE}/items`}>All items</Link>
          <Link to={`${BASE}/contact`}>Contact</Link>
        </p>
      </div>
    </section>
  );
}
