import { Link } from "react-router";
import { Coke, Patch, type PatchName } from "../art/art";
import { GUAM, ISLANDS, mapUrl, SAIPAN, SLUG, tel, whole, type Office as Place } from "../places";
import { useAsk, useKeep } from "../useAsk";

function Office({ patch, heading: Heading, office }: { patch: PatchName; heading: "h1" | "h2"; office: Place }) {
  return (
    <Patch name={patch} className={`office office-${office.town.toLowerCase()} on-dark`}>
      <Heading>Call {office.town}</Heading>
      <a className="phone" href={tel(office.phone)}>
        {office.phone}
      </a>
      <p className="letters">{whole(office.letters)}</p>
      <address>
        {office.address.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </address>
      <p className="office-last">
        <span>Fax {office.fax}</span>
        <a className="more" href={mapUrl(office.address)} target="_blank" rel="noopener noreferrer">
          Open in Maps
        </a>
      </p>
    </Patch>
  );
}

export function ContactPage() {
  const ask = useAsk();
  const keep = useKeep();
  return (
    <div className="contact">
      <section className="offices">
        <Office patch="guam" heading="h1" office={GUAM} />
        <Office patch="saipan" heading="h2" office={SAIPAN} />
      </section>

      <section className="where">
        <div>
          <h2>Or write to us</h2>
          <p>
            Foremost Foods and <Coke /> both list these offices.
          </p>
          <p>
            Ask about <Link to={keep(`/${SLUG}/products`)}>one product from the list</Link>, or start here.
          </p>
          <p className="btns">
            <button type="button" className="btn-red" onClick={() => ask("general")}>
              Ask a question
            </button>
          </p>
        </div>
        <div>
          <h3>Where are you ordering from?</h3>
          <ul>
            {ISLANDS.map((i) => (
              <li key={i.id}>
                <button type="button" onClick={() => ask(`island:${i.id}`)}>
                  <span>{i.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
