import type { ReactNode } from "react";
import { Link } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { Coke, Cow, CowArt, Patch, PatchOutlines, type PatchName } from "../art/art";
import { GUAM, mapUrl, SLUG } from "../places";
import site from "../site.json";
import { useKeep } from "../useAsk";

const STORY: { year: string; text: ReactNode; patch?: PatchName }[] = [
  { year: "1949", text: "International Dairy Supply Co. is awarded a contract for milk and ice cream for the military on Guam, under the Blue Seal label.", patch: "y1949" },
  { year: "1950", text: "Governor Carlton Skinner asks that the people of Guam be able to buy it too." },
  { year: "1961", text: "The Foremost F replaces the Blue Seal label." },
  { year: "1976", text: <>Foremost Foods becomes a non-exclusive distributor for <Coke />.</>, patch: "y1976" },
  { year: "1979", text: "A cow with no name starts appearing in Foremost’s print ads, to make drinking milk enticing to children." },
  { year: "1984", text: "An islandwide contest among public elementary schools gives her one: Chamoorita.", patch: "y1984" },
  { year: "1988", text: <>Foremost wins the franchise rights, and <Coke /> Beverage Co. (Guam), Inc. is formed.</>, patch: "y1988" },
  { year: "1991", text: "Foremost UHT milk is launched." },
  { year: "2013", text: "The company moves to Barrigada Heights, where Chamoorita stands outside." },
  { year: "2023", text: "Solar panels go up on the warehouse roof." },
];

export function ChamooritaPage() {
  const keep = useKeep();
  return (
    <div className="story">
      <section className="meet">
        <div className="meet-photo">
          <SitePhoto slug={SLUG} name="statue" alt="Chamoorita, a black and white cow statue, on the grass outside the Foremost office in Barrigada Heights" priority sizes="(max-width: 639px) 512px, 760px" fallback={<CowArt className="meet-art" label="Drawing of Chamoorita, the Foremost cow" />} />
          <PatchOutlines className="meet-lines" />
        </div>
        <div className="meet-text">
          <h1>Chamoorita</h1>
          <p className="meet-joke">That’s “chamorrita,” the local word for a little Chamorro girl, with a “moo” in the middle.</p>
          <p>In 1984, public elementary schools across Guam entered a contest to name our cow. A five-year-old won a red BMX bike and treats for “Chamoorita.” Today her statue greets people at our office in Barrigada Heights.</p>
          <p>The black spots across this site are five of her patches, traced from a photo of her.</p>
        </div>
      </section>

      <section className="years">
        <h2>From Blue Seal to ten places across Micronesia</h2>
        <ol>
          {STORY.map((s) => {
            const body = (
              <>
                <strong>{s.year}</strong>
                <p>{s.text}</p>
              </>
            );
            return (
              <li key={s.year} className={s.patch ? "years-big on-dark" : undefined}>
                {s.patch ? <Patch name={s.patch}>{body}</Patch> : body}
              </li>
            );
          })}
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
            <Link className="btn-red" to={keep(`/${SLUG}/products`)}>
              Find a product
            </Link>
            <a className="btn-line" href={mapUrl(GUAM.address)} target="_blank" rel="noopener noreferrer">
              Open in Maps
            </a>
          </p>
        </div>
        <Cow now={false} className="visit-cow" alt="" sizes={site.imagery.hero.sizes} />
      </section>
    </div>
  );
}
