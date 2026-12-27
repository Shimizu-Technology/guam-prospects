import { Steel } from "../art";
import { CONTACT, SLUG, tel } from "../data";
import { Link } from "react-router";
import { place } from "../layout";
import { Page } from "../parts";

const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${CONTACT.street}, ${CONTACT.town}`)}`;

export default function Contact() {
  const at = (id: string) => place(["contactPhone", id], ["contactDesktop", id]);
  return (
    <Page name="contact" title="Contact">
      <div className="counter">
        <Steel phone="contactPhone" desktop="contactDesktop" className="contact-tray" sizes="100vw" priority>
          <section className="slot on-steel slot-call" style={at("call")}>
            <h1>Call and ask</h1>
            <p className="phones">
              <a href={tel(CONTACT.phone)}>{CONTACT.phone}</a>
              <a href={tel(CONTACT.phone2)}>{CONTACT.phone2}</a>
            </p>
            <p>Have the item and quantity ready.</p>
          </section>
          <section className="slot on-steel" style={at("email")}>
            <h2>Email</h2>
            <a href={`mailto:${CONTACT.email}`} className="one-line">{CONTACT.email}</a>
          </section>
          <section className="slot on-steel" style={at("visit")}>
            <h2>Visit</h2>
            <a href={map} target="_blank" rel="noopener noreferrer">
              {CONTACT.street}
              <br />
              {CONTACT.town}
            </a>
          </section>
          <section className="slot on-steel slot-post" style={at("post")}>
            <h2>Mail and fax</h2>
            <p>
              {CONTACT.mail}, <br className="only-wide" />
              {CONTACT.mailTown}
              <br />
              Fax {CONTACT.fax}
            </p>
          </section>
        </Steel>
        <p className="contact-next">
          Not sure what to ask for? <Link to={`/${SLUG}/list`}>Start with the food list</Link>, or see <Link to={`/${SLUG}/origins`}>where it comes from</Link>.
        </p>
      </div>
    </Page>
  );
}
