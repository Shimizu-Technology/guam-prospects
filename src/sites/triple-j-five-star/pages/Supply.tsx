import { SitePhoto } from "../../../kit/SitePhoto";
import { Art } from "../Art";
import { cutById, DIVISIONS, SERIES, SLUG } from "../data";
import site from "../site.json";

const { series } = site.imagery;
/** One episode for each of the first four cuts. */
const EPISODES = [["tenderloin", 1], ["brisket", 0], ["tomahawk", 1], ["patties", 0]].flatMap(([id, n]) => cutById(id as string).dishes[n as number] ?? []);

export function SupplyPage() {
  return (
    <>
      <section className="fs-supply">
        <div className="fs-wrap">
          <h1>Who we supply</h1>
          <ul className="fs-trade">
            <li>Hotels</li>
            <li>Restaurants</li>
            <li>Retail grocery stores</li>
          </ul>
          <p className="fs-lead">Several of the top names on Guam and Saipan are trade customers. We distribute wholesale food in various parts of Micronesia.</p>
        </div>
      </section>
      <section className="fs-military">
        <div className="fs-wrap">
          <h2>Military food service, through Triple J</h2>
          <div>
            <p>
              Triple J’s Institutional Food Services division is an approved supplier for military and military-related food service and retail operations in Guam, the Northern Mariana Islands, and Kwajalein in the Marshall
              Islands.
            </p>
            <p>Its meal services also cater to clients that include FEMA, various CNMI government agencies and first responders.</p>
          </div>
        </div>
      </section>
      <section className="fs-series">
        <div className="fs-series-pic">
          <SitePhoto slug={SLUG} name={series.image} alt={series.alt} sizes={series.sizes} className="fs-series-photo" fallback={<Art name="brisket-smoked" className="fs-series-art" />} />
        </div>
        <div className="fs-series-text">
          <h2>Meat Minutes</h2>
          <p>Our video series follows Guam chefs as they cook with Certified Angus Beef®.</p>
          <ul>
            {EPISODES.map((d) => (
              <li key={d.watch}>
                <a href={d.watch} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${d.name} on YouTube`}>
                  {d.name}
                </a>
              </li>
            ))}
          </ul>
          <a className="fs-link" href={SERIES} target="_blank" rel="noopener noreferrer">
            Every episode on YouTube
          </a>
        </div>
      </section>
      <section className="fs-parent">
        <div className="fs-wrap">
          <p>
            Five Star is part of{" "}
            <a href={DIVISIONS} target="_blank" rel="noopener noreferrer">
              Triple J Enterprises
            </a>
            , founded in 1984.
          </p>
        </div>
      </section>
    </>
  );
}
