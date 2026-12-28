import type { ReactNode } from "react";
import { SitePhoto } from "../../kit/SitePhoto";
import { askAbout, useAsk } from "./ask";
import { bread, packLine } from "./data";
import site from "./site.json";

const BUNS = ["Hot Dog Buns", "Hamburger Buns", "Hamburger Buns with Seeds", "King Hamburger Buns", "Wheat Hot Dog Buns", "Wheat Hamburger Buns"].map(bread);

/** Their own photo of the hot dog buns, beside six buns to ask about. The others have no photo of their own, so none is shown. */
export function Buns({ children }: { children: ReactNode }) {
  const ask = useAsk();
  return (
    <div className="ab-buns">
      <figure>
        <SitePhoto slug={site.slug} name="hot-dog-buns" alt="Hot dog buns in their bag, on a round of wood" sizes="(max-width: 899px) 100vw, 55vw" />
        <figcaption className="ab-photo-note">Hot dog buns, 6 to a pack. Bags in our photos may look different today.</figcaption>
      </figure>
      <div className="ab-buns-list">
        <div className="ab-buns-head">{children}</div>
      <ul>
        {BUNS.map((b) => (
          <li key={b.name}>
            <h3>{b.name}</h3>
            <p>{packLine(b)}</p>
            <button type="button" className="ab-ask" onClick={() => ask(askAbout(b))}>
              Ask<span className="ab-hidden"> about {b.name}</span>
            </button>
          </li>
        ))}
      </ul>
      </div>
    </div>
  );
}
