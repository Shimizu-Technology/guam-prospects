import { Painting } from "../Painting";

const YEARS = [
  { year: "1974", text: "Kenneth Jones founds Micronesian Brokers." },
  { year: "2015", text: "We become Guam’s official Heinz distributor." },
  { year: "2016", text: "Five warehouses become one: the former Pay-Less Supermarkets warehouse in Maite." },
  { year: "2024", text: "We turn 50. With Anchor, we give chef uniforms to the culinary arts program at Guam Community College." },
  { year: "2025", text: "In June, our U.S. DOT filing listed 15 trucks." },
];

export function AboutPage() {
  return (
    <>
      <div className="mbi-since">
        <div className="mbi-since-picture">
          <Painting
            name="fifty"
            alt="The same table set for a birthday: a white cake with chocolate running down its sides, cherries and seven lit candles on top, two glasses of orange juice and a cup of coffee in late sun"
            width={1500}
            height={1200}
            sizes="(max-width: 759px) 100vw, 54vw"
            priority="high"
          />
        </div>
        <div className="mbi-since-words">
          <h1>Since 1974</h1>
          <p className="mbi-lead">Micronesian Brokers is a full service wholesaler with its own sales, delivery and marketing teams.</p>
          <p>We sell to stores, hotels, restaurants, franchises and caterers on Guam, in the Northern Marianas and across Micronesia.</p>
          <p>MBI is an affiliate of Jones &amp; Guerrero (J&amp;G).</p>
        </div>
      </div>
      <ol className="mbi-years mbi-wrap">
        {YEARS.map(({ year, text }) => (
          <li key={year}>
            <strong>{year}</strong>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </>
  );
}
