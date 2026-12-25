import { useMemo } from "react";
import { SitePhoto } from "../../../kit/SitePhoto";
import { mixedBuns } from "../art/groupScenes";
import { Still } from "../art/Still";
import { BUSINESS, STORES } from "../data";
import site from "../site.json";

/** Stands in when the build has no photos. */
function DrawnBuns() {
  const picture = useMemo(mixedBuns, []);
  return <Still scene={picture.scene} camera={picture.camera} label="Drawing of hamburger buns and hot dog buns on a wooden board." />;
}

export function StoresPage() {
  return (
    <section className="ab-stores">
      <div className="ab-wrap ab-stores-grid">
        <div className="ab-stores-words">
          <h1>Two stores, <span>open every day</span></h1>
          <ul>
            {STORES.map((s) => (
              <li key={s.name}>
                <h2>{s.name}</h2>
                <p>{s.what}</p>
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
            <h2>Call or visit the office</h2>
            <a className="ab-phone" href={BUSINESS.tel}>
              {BUSINESS.phone}
            </a>
            <address>
              {BUSINESS.office[0]}
              <br />
              {BUSINESS.office[1]}
            </address>
          </div>
        </div>
        <div className="ab-stores-photo">
          <SitePhoto slug={site.slug} name="cinnamon" alt="Iced cinnamon rolls on a baking tray" sizes="(max-width: 900px) 100vw, 42vw" priority fallback={<DrawnBuns />} />
        </div>
      </div>
    </section>
  );
}
