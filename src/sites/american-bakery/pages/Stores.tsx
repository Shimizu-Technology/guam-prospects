import { SitePhoto } from "../../../kit/SitePhoto";
import { BUSINESS, STORES } from "../data";
import site from "../site.json";

export function StoresPage() {
  return (
    <section className="ab-stores">
      <div className="ab-wrap">
        <h1>
          Two stores, <span>open every day</span>
        </h1>
        <div className="ab-stores-grid">
          <figure className="ab-plant">
            <SitePhoto slug={site.slug} name="plant-store" alt="The upper front of the American Bakery building on Army Drive, with its round sign and name over a row of windows" sizes="(max-width: 639px) 95vw, 440px" priority />
            <figcaption>Our main store and factory on Army Drive</figcaption>
          </figure>
          <ul>
            {STORES.map((s) => (
              <li key={s.name}>
                <h2>{s.name}</h2>
                {s.what && <p>{s.what}</p>}
                <p className="ab-hours">{s.hours}</p>
                <address>
                  {s.address[0]}
                  <br />
                  {s.address[1]}
                </address>
                <a href={s.map} target="_blank" rel="noopener noreferrer">
                  Get directions<span className="ab-hidden"> to the {s.name} store</span>
                </a>
              </li>
            ))}
          </ul>
          <div className="ab-office">
            <h2>Office</h2>
            <address>
              {BUSINESS.office[0]}
              <br />
              {BUSINESS.office[1]}
            </address>
            <a className="ab-phone" href={BUSINESS.tel}>
              {BUSINESS.phone}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
