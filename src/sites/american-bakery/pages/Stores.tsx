import { useEffect, useMemo, useState } from "react";
import { getPrivateImage } from "../../../lib/privateAssets";
import { Drawing } from "../art/Drawing";
import { paintStore } from "../art/store";
import { BUSINESS, STORES } from "../data";
import site from "../site.json";

function Storefront() {
  const [mark, setMark] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    const src = getPrivateImage(site.slug, "logo")?.src;
    if (!src) return;
    const image = new Image();
    image.onload = () => setMark(image);
    image.src = src;
  }, []);
  const paint = useMemo(() => paintStore(mark), [mark]);
  return <Drawing paint={paint} label="A drawing of the American Bakery building on Army Drive: a long two-story front with stone at both ends, nine windows over a slatted balcony, and the round sign and name above them." />;
}

export function StoresPage() {
  return (
    <section className="ab-stores">
      <div className="ab-wrap">
        <h1>
          Two stores, <span>open every day</span>
        </h1>
        <div className="ab-stores-grid">
          <figure className="ab-plant">
            <Storefront />
            <figcaption>Our Army Drive store, drawn from a black-and-white photo. The colors are a guess.</figcaption>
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
