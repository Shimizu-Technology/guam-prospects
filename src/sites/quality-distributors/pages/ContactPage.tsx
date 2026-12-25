import { WholeShip } from "../art/Ship";
import { askAnything, useAsk } from "../ask";
import { CONTACT } from "../data";

export function ContactPage() {
  const ask = useAsk();
  return (
    <div className="qd-contact">
      <div className="qd-wrap">
        <div>
          <h1 className="qd-h1">Call or email us in Harmon</h1>
          <div className="qd-contact-big">
            <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
            <a href={CONTACT.emailHref}>{CONTACT.email}</a>
          </div>
        </div>
        <div>
          <p>Tell us what your kitchen needs and we’ll tell you what’s in this week.</p>
          <button type="button" className="qd-btn" onClick={() => ask(askAnything)}>
            Write a question
          </button>
          <address>
            {CONTACT.street}
            <br />
            {CONTACT.area}
            <br />
            <a href={CONTACT.map} target="_blank" rel="noopener noreferrer">
              Open in Maps
            </a>
          </address>
          <p>Mail: {CONTACT.mailing}</p>
        </div>
      </div>
      <WholeShip />
    </div>
  );
}
