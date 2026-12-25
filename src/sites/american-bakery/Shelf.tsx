import { SitePhoto } from "../../kit/SitePhoto";
import { askAbout, useAsk } from "./ask";
import type { Bread } from "./data";
import site from "./site.json";

/** Their own bagged-bread photos, standing side by side on the wood they were shot on. */
export function Shelf({ items }: { items: { image: string; bread: Bread }[] }) {
  const ask = useAsk();
  return (
    <div className="ab-shelf" tabIndex={0} role="region" aria-label="Rolls, scrolls sideways">
      <ul>
        {items.map(({ image, bread }) => (
          <li key={bread.name}>
            <div className="ab-shelf-photo">
              <SitePhoto slug={site.slug} name={image} alt={`${bread.name} in its bag`} sizes="(max-width: 700px) 62vw, 21vw" />
            </div>
            <h3>{bread.name}</h3>
            <p>{bread.pack}</p>
            <button type="button" className="ab-ask" onClick={() => ask(askAbout(bread))}>
              Ask<span className="ab-hidden"> about {bread.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="ab-wrap ab-photo-note">Bags may look different today.</p>
    </div>
  );
}
