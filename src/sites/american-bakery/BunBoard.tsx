import type { CSSProperties } from "react";
import { SitePhoto } from "../../kit/SitePhoto";
import { getPrivateImage } from "../../lib/privateAssets";
import { Still } from "./art/Still";
import { askAbout, useAsk } from "./ask";
import { bread } from "./data";
import site from "./site.json";

/** Each bun's picture, and how wide the bread in it is, so its edge can sit over its name. */
const BUNS = [
  { image: "bun-plain", wide: 1, bread: bread("Hamburger Buns") },
  { image: "bun-seeded", wide: 1, bread: bread("Hamburger Buns with Seeds") },
  { image: "bun-king", wide: 1.25, bread: bread("King Hamburger Buns") },
  { image: "bun-dogs", wide: 1.62, bread: bread("Hot Dog Buns") },
];
const LABEL = "Four kinds of bun on a wooden board: a plain hamburger bun, a seeded hamburger bun, a larger seeded King bun and three hot dog buns side by side.";

/** The four buns on the same board, each named under where it sits. */
export function BunBoard() {
  const ask = useAsk();
  const band = getPrivateImage(site.slug, "bun-board");
  return (
    <div className="ab-bun-board" style={band ? ({ "--band": `url("${band.src}")` } as CSSProperties) : undefined}>
      <Still className="ab-buns-art" image="buns-tall" flat="board" label={LABEL} sizes="100vw" />
      <ul className="ab-buns">
        {BUNS.map(({ image, wide, bread: b }) => (
          <li key={b.name} style={{ "--wide": wide } as CSSProperties}>
            <div className="ab-bun">
              <SitePhoto slug={site.slug} name={image} alt="" sizes="28vw" />
            </div>
            <h3>{b.name}</h3>
            <p>{b.pack}</p>
            <button type="button" className="ab-ask" onClick={() => ask(askAbout(b))}>
              Ask<span className="ab-hidden"> about {b.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
