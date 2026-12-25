import { Painting } from "../Painting";

const YEARS = [
  { year: "1974", text: "Kenneth Jones founds Micronesian Brokers." },
  { year: "2015", text: "We become Guam’s official Heinz distributor." },
  { year: "2016", text: "The warehouse moves to Maite, into the former Pay-Less Supermarkets warehouse." },
  { year: "2024", text: "We turn 50. With Anchor, we give chef uniforms to the culinary arts program at Guam Community College." },
  { year: "2025", text: "By June we have 15 trucks on Guam." },
];

export function AboutPage() {
  return (
    <>
      <div className="mbi-band" data-shows="since">
        <Painting name="since" width={1600} height={267} priority="high" />
      </div>
      <h1 className="mbi-title">
        <span className="mbi-wrap">Since 1974</span>
      </h1>
      <div className="mbi-about mbi-wrap">
        <div>
          <p className="mbi-lead">Micronesian Brokers is a full service wholesaler with its own sales, delivery and marketing teams.</p>
          <p>
            We sell to stores, hotels, restaurants, franchises and caterers on Guam, in the Northern Marianas and across Micronesia.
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
