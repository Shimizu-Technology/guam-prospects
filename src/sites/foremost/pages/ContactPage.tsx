import { Link } from "react-router";
import { Patch, type PatchName } from "../art/art";
import { GUAM, ISLANDS, mapUrl, SAIPAN, SLUG, tel } from "../places";
import { useAsk, useKeep } from "../useAsk";

function Office({ place, patch, heading: Heading, office }: { place: string; patch: PatchName; heading: "h1" | "h2"; office: { phone: string; address: string[]; fax?: string } }) {
  return (
    <Patch name={patch} className={`office office-${place.toLowerCase()} on-dark`}>
      <Heading>Call {place}</Heading>
      <a className="phone" href={tel(office.phone)}>
        {office.phone}
      </a>
      <address>
        {office.address.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </address>
      {office.fax && <p>Fax {office.fax}</p>}
      <a className="more" href={mapUrl(office.address)} target="_blank" rel="noopener noreferrer">
        Open in Maps
      </a>
    </Patch>
  );
}

export function ContactPage() {
  const ask = useAsk();
  const keep = useKeep();
  return (
    <div className="contact">
      <section className="offices">
        <Office place="Guam" patch="guam" heading="h1" office={GUAM} />
        <Office place="Saipan" patch="saipan" heading="h2" office={SAIPAN} />
      </section>

      <section className="where">
        <div>
          <h2>Or write to us</h2>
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
          <h3>Ordering outside Guam and Saipan? Pick your place.</h3>
          <ul>
            {ISLANDS.filter((i) => i.id !== "guam" && i.id !== "saipan").map((i) => (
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
