import { Spot } from "../art/art";
import { useAsk } from "../useAsk";
import { GUAM, ISLANDS, mapUrl, SAIPAN, tel } from "../data";

export function ContactPage() {
  const ask = useAsk();
  return (
    <div className="contact">
      <section className="offices">
        <div className="office office-guam on-dark">
          <Spot shape="shoulder" />
          <div>
            <h1>Call Guam</h1>
            <a className="phone" href={tel(GUAM.phone)}>
              {GUAM.phone}
            </a>
            <address>
              {GUAM.address.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </address>
            <p>Fax {GUAM.fax}</p>
            <a className="more" href={mapUrl(GUAM.address)} target="_blank" rel="noopener noreferrer">
              Open in Maps
            </a>
          </div>
        </div>
        <div className="office office-saipan on-dark">
          <Spot shape="cheek" />
          <div>
            <h2>Call Saipan</h2>
            <a className="phone" href={tel(SAIPAN.phone)}>
              {SAIPAN.phone}
            </a>
            <address>
              {SAIPAN.address.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </address>
            <a className="more" href={mapUrl(SAIPAN.address)} target="_blank" rel="noopener noreferrer">
              Open in Maps
            </a>
          </div>
        </div>
      </section>

      <section className="where">
        <div>
          <h2>Or write to us</h2>
          <p>Ask about one product from the list, or start here.</p>
          <p className="btns">
            <button type="button" className="btn-red" onClick={() => ask("general")}>
              Ask a question
            </button>
          </p>
        </div>
        <div>
          <h3>Ordering on another island? Pick yours.</h3>
          <ul>
            {ISLANDS.filter((i) => i.id !== "guam").map((i) => (
              <li key={i.id}>
                <button type="button" onClick={() => ask(`island:${i.id}`)}>
                  {i.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
