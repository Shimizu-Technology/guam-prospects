import type { ReactNode } from "react";
import { Link } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { Coke, CowArt, PatchOutlines, Spot, type SpotShape } from "../art/art";
import { GUAM, mapUrl, SLUG } from "../data";

const STORY: { year: string; text: ReactNode; spot?: { shape: SpotShape; flip?: boolean; turn?: number } }[] = [
  { year: "1949", text: "A dairy plant opens at Marbo, near Andersen Air Force Base. It makes milk and ice cream for the military under the Blue Seal label.", spot: { shape: "cheek" } },
  { year: "1950", text: "Governor Carlton Skinner asks that the people of Guam be able to buy it too." },
  { year: "1961", text: "The company takes on the Foremost F." },
  { year: "1976", text: <>Foremost Foods becomes a <Coke /> distributor.</> },
  { year: "1979", text: "Chamoorita arrives, to make drinking milk enticing to children.", spot: { shape: "cheek", flip: true, turn: 180 } },
  { year: "1984", text: "An islandwide elementary school contest gives her a name." },
  { year: "1988", text: <>Foremost wins the <Coke /> franchise for Guam and sets up <Coke /> Beverage Co. (Guam), Inc.</>, spot: { shape: "cheek" } },
  { year: "1991", text: "Foremost UHT milk goes on sale." },
  { year: "2013", text: "The company moves to Barrigada Heights. Production ends at the Tamuning plant, and partner plants in the U.S. mainland and Asia take over certain products.", spot: { shape: "cheek", flip: true, turn: 180 } },
  { year: "2023", text: "Solar panels go up on the warehouse roof." },
];

export function ChamooritaPage() {
  return (
    <div className="story">
      <section className="meet">
        <div className="meet-photo">
          <SitePhoto slug={SLUG} name="statue" alt="Chamoorita on the grass outside the Foremost office in Barrigada Heights" priority sizes="100vw" fallback={<CowArt className="meet-art" label="Drawing of Chamoorita, the Foremost cow" />} />
          <PatchOutlines className="meet-lines" />
        </div>
        <div className="meet-text">
          <h1>Chamoorita</h1>
          <p>She’s been the Foremost cow since 1979, and kids in Guam’s elementary schools named her in 1984. Today she greets everyone who comes to our office in Barrigada Heights.</p>
          <p>The black spots across this site are her five patches, traced from a photo of her.</p>
        </div>
      </section>

      <section className="years">
        <h2>From one dairy to ten islands</h2>
        <ol>
          {STORY.map((s) => (
            <li key={s.year} className={s.spot ? "years-big on-dark" : undefined}>
              {s.spot && <Spot {...s.spot} />}
              <strong>{s.year}</strong>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="visit">
        <div>
          <h2>Find her in Barrigada Heights</h2>
          <address>
            {GUAM.address[0]}
            <br />
            {GUAM.address[1]}
          </address>
          <p className="btns">
            <Link className="btn-red" to={`/${SLUG}/products`}>
              Find a product
            </Link>
            <a className="btn-line" href={mapUrl(GUAM.address)} target="_blank" rel="noopener noreferrer">
              Open in Maps
            </a>
          </p>
        </div>
        <CowArt className="visit-cow" />
      </section>
    </div>
  );
}
