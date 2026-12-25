import { usePicture } from "../light";
import { StillTable } from "../Table";

const YEARS = [
  { year: "1974", text: "Kenneth Jones founds Micronesian Brokers." },
  { year: "2015", text: "We become Guam’s official Heinz distributor." },
  { year: "2016", text: "The warehouse moves to Maite, into the former Pay-Less Supermarkets warehouse." },
  { year: "2024", text: "We turn 50. With Anchor, we give chef uniforms to the culinary arts program at Guam Community College." },
];

export function AboutPage() {
  const picture = usePicture();
  return (
    <>
      <div className="mbi-band">
        <StillTable hour={0} picture={picture} eager />
      </div>
      <h1 className="mbi-title">
        <span className="mbi-wrap">Since 1974</span>
      </h1>
      <div className="mbi-about mbi-wrap">
        <div>
          <p className="mbi-lead">Micronesian Brokers is a full service wholesaler with its own sales, delivery and marketing teams.</p>
          <p>
            We sell to stores, hotels, restaurants, franchises and caterers on Guam, in the Northern Marianas and across Micronesia. In June 2025 we had 15 trucks.
          </p>
          <p>MBI is an affiliate of Jones &amp; Guerrero (J&amp;G).</p>
        </div>
        <ol>
          {YEARS.map(({ year, text }) => (
            <li key={year}>
              <strong>{year}</strong>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
