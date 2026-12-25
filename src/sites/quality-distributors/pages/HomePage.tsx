import { Chart } from "../art/Chart";
import { Pitch, Shirt } from "../art/Club";
import { MeatTin, RiceSack, Tin } from "../art/Dry";
import { RED } from "../art/ink";
import { Cutaway } from "../Cutaway";

const TEAMS = [
  ["Men", "white"],
  ["Women", "red"],
  ["Masters", "navy"],
  ["Youth", "white"],
] as const;

/** One for each season: luncheon meat, rice, and a plain tin or two between. */
const GIVEN = ["meat", "sack", "tin", "red", "meat", "tin", "sack"] as const;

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
              Guam’s restaurants, hotels and shops buy from us.
            </h2>
            <p>
              So do supermarkets and other wholesalers. By 2011, our 23rd year on Guam, we were one of the largest food wholesalers on Guam and
              Saipan.
            </p>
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
              We stocked the Navy’s ships here.
            </h2>
            <p>We were the military’s prime vendor for food on Guam until early 2014.</p>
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
                <p>For our military food service, ahead of vendors from Hawaii, Alaska, Singapore, Japan and Korea.</p>
              </div>
            </li>
            <li>
              <b>2002</b>
              <div>
                <h3 className="qd-h3">New Contractor of the Year</h3>
                <p>For our military food service, a year earlier.</p>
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
            Twenty-one holiday seasons in a row.
          </h2>
          <p>
            Every holiday season through November 2022, we gave food to the Salvation Army’s Guam pantry, including luncheon meat and rice.
            We’ve also supported <span className="qd-nowrap">Make-A-Wish</span> and the American Red Cross.
          </p>
        </div>
        <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
          <symbol id="qd-meat" viewBox="-50 -128 100 132">
            <MeatTin />
          </symbol>
          <symbol id="qd-red" viewBox="-50 -128 100 132">
            <MeatTin c={RED} />
          </symbol>
          <symbol id="qd-tin" viewBox="-50 -128 100 132">
            <Tin x={0} y={-59} label="plain" />
          </symbol>
          <symbol id="qd-sack" viewBox="-54 -128 108 132">
            <RiceSack />
          </symbol>
        </svg>
        <div className="qd-tin-row" aria-hidden="true">
          {Array.from({ length: 21 }, (_, i) => (
            <svg key={i} viewBox="0 0 100 132">
              <use href={`#qd-${GIVEN[(i + Math.floor(i / 7) * 3) % GIVEN.length]}`} />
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
            <p>Quality Distributors FC plays in the Guam Football Association, in white, red and navy blue.</p>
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
