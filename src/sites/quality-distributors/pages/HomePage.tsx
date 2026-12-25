import { Chart } from "../art/Chart";
import { Pitch, Shirt } from "../art/Club";
import { Tin } from "../art/Dry";
import { Cutaway } from "../Cutaway";

const TEAMS = [
  ["Men", "white"],
  ["Women", "red"],
  ["Masters", "navy"],
  ["Youth", "white"],
] as const;

export function HomePage() {
  return (
    <>
      <div className="qd-wrap qd-hello">
        <h1 className="qd-h1">Wholesale food for Guam’s kitchens, from Harmon</h1>
      </div>
      <Cutaway />

      <section className="qd-isles" aria-labelledby="qd-isles">
        <div className="qd-wrap">
          <div>
            <h2 id="qd-isles" className="qd-h2">
              Kitchens and shops on Guam and Saipan buy from us.
            </h2>
            <p>Restaurants, hotels, supermarkets, retailers and other wholesalers.</p>
          </div>
          <Chart />
          <div>
            <h3 className="qd-h3">Imported meat, and meat for export</h3>
            <p>
              The U.S. Department of Agriculture has listed our Harmon address for imported meat and poultry since October 2017, and for export
              certification since August 2018. If your order needs either, say so when you ask.
            </p>
          </div>
        </div>
        <Chart laid />
      </section>

      <section className="qd-marks" aria-labelledby="qd-marks">
        <div className="qd-marks-dry">
          <div className="qd-wrap">
            <h2 id="qd-marks" className="qd-h2">
              Until 2016, we stocked the Navy’s ships here.
            </h2>
            <p>
              We were the U.S. military’s prime vendor for food on Guam, for Navy and Air Force bases and for the ships and submarines homeported
              here. We haven’t held that contract since 2016.
            </p>
          </div>
          <svg className="qd-stem" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d="M400 0H300C288 30 270 66 250 100H400Z" />
            <path d="M300 0C288 30 270 66 250 100" />
          </svg>
        </div>
        <div className="qd-marks-wet">
          <ol className="qd-wrap">
            <li>
              <b>2003</b>
              <div>
                <h3 className="qd-h3">Prime Vendor of the Year, Pacific Region</h3>
                <p>From the Defense Supply Center Philadelphia, ahead of vendors from Hawaii, Alaska, Singapore, Japan and Korea.</p>
              </div>
            </li>
            <li>
              <b>2002</b>
              <div>
                <h3 className="qd-h3">New Contractor of the Year</h3>
                <p>From the same supply center, a year earlier.</p>
              </div>
            </li>
            <li>
              <b>1988</b>
              <div>
                <h3 className="qd-h3">We started out, in 1988 or 1989</h3>
                <p>By 2011 we were one of the largest food wholesalers on Guam and Saipan.</p>
              </div>
            </li>
          </ol>
          <svg className="qd-stem" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d="M400 0H250C232 34 190 74 60 100H400Z" />
            <path className="qd-waves" d="M262 12H352M300 24H400M246 36H318M290 50H392M220 62H300M268 76H400M170 88H262M300 90H372" />
            <path d="M250 0C232 34 190 74 60 100" />
          </svg>
        </div>
      </section>

      <section className="qd-tins" aria-labelledby="qd-tins">
        <div className="qd-wrap">
          <h2 id="qd-tins" className="qd-h2">
            Twenty-one holiday seasons, one tin for each.
          </h2>
          <p>
            Through November 2022 we’d given food to the Salvation Army’s Guam pantry 21 holiday seasons in a row. We’ve also supported{" "}
            <span className="qd-nowrap">Make-A-Wish</span> and the American Red Cross.
          </p>
        </div>
        <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
          <symbol id="qd-tin" viewBox="-50 -72 100 136">
            <Tin x={0} y={0} />
          </symbol>
        </svg>
        <div className="qd-tin-row" aria-hidden="true">
          {Array.from({ length: 21 }, (_, i) => (
            <svg key={i} viewBox="0 0 100 136">
              <use href="#qd-tin" />
            </svg>
          ))}
        </div>
      </section>

      <section className="qd-club" aria-labelledby="qd-club">
        <Pitch />
        <div className="qd-wrap">
          <div>
            <h2 id="qd-club" className="qd-h2">
              We sponsor a football club, too.
            </h2>
            <p>Quality Distributors FC joined the Guam Football Association in 1986. Its colors are white, red and navy blue.</p>
          </div>
          <ul>
            {TEAMS.map(([team, color]) => (
              <li key={team}>
                <Shirt color={color} />
                {team}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
