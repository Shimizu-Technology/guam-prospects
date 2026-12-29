import { Chart } from "../art/Chart";
import { Pitch, Shirt } from "../art/Club";
import { MeatTin, RiceSack, Tin } from "../art/Dry";
import { RED } from "../art/ink";
import { Cutaway } from "../Cutaway";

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
              By 2011, one of the largest food wholesalers on Guam and Saipan
            </h2>
          </div>
          <Chart />
        </div>
      </section>

      <section className="qd-listed" aria-labelledby="qd-listed">
        <div className="qd-wrap">
          <h2 id="qd-listed" className="qd-h2">
            USDA-listed in Harmon
          </h2>
          <dl>
            <div>
              <dt>Food imports</dt>
              <dd>Since October 2017</dd>
            </div>
            <div>
              <dt>Export certification</dt>
              <dd>Since August 2018</dd>
            </div>
          </dl>
          <p>In the USDA’s meat, poultry and egg inspection directory.</p>
        </div>
      </section>

      <section className="qd-marks" aria-labelledby="qd-marks">
        <div className="qd-wrap">
          <h2 id="qd-marks" className="qd-h2">
            We stocked the Navy’s ships here.
          </h2>
          <p>We were the military’s prime vendor for food on Guam until early 2014.</p>
          <ol>
            <li>
              <b>2003</b>
              <h3 className="qd-h3">Prime Vendor of the Year, Pacific Region</h3>
            </li>
            <li>
              <b>2002</b>
              <h3 className="qd-h3">New Contractor of the Year</h3>
            </li>
          </ol>
        </div>
        <svg className="qd-stem" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M400 0H250C232 34 190 74 60 100H400Z" />
          <path className="qd-waves" d="M262 12H352M300 24H400M246 36H318M290 50H392M220 62H300M268 76H400M170 88H262M300 90H372" />
          <path d="M250 0C232 34 190 74 60 100" />
        </svg>
        <svg className="qd-stem" data-phone="" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M400 0H392C388 40 362 82 60 100H400Z" />
          <path className="qd-waves" d="M396 62H400M378 74H400M340 84H400M250 94H380" />
          <path d="M392 0C388 40 362 82 60 100" />
        </svg>
      </section>

      <section className="qd-tins" aria-labelledby="qd-tins">
        <div className="qd-wrap">
          <div>
            <h2 id="qd-tins" className="qd-h2">
              21 holiday seasons of food for the Salvation Army
            </h2>
            <p>We gave to its Guam pantry every season through November 2022, including luncheon meat and rice.</p>
          </div>
          <div className="qd-tin-row" aria-hidden="true">
            {Array.from({ length: 21 }, (_, i) => (
              <svg key={i} viewBox="0 0 100 132">
                <use href={`#qd-${GIVEN[(i + Math.floor(i / 7) * 3) % GIVEN.length]}`} />
              </svg>
            ))}
          </div>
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
      </section>

      <section className="qd-club" aria-labelledby="qd-club">
        <Pitch />
        <div className="qd-wrap">
          <div>
            <h2 id="qd-club" className="qd-h2">
              There’s a football club with our name, too.
            </h2>
            <p>Quality Distributors FC, in the Guam Football Association.</p>
          </div>
          <div className="qd-kit" aria-hidden="true">
            <Shirt color="white" />
            <Shirt color="red" />
            <Shirt color="navy" />
          </div>
        </div>
      </section>
    </>
  );
}
