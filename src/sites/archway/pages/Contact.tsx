import { PrintedOne } from "../art/Printed";
import { useSearchParams } from "react-router";
import { askThis, useAsk } from "../ask";
import { BUSINESS } from "../data";

const HOURS = ["8am", "9", "10", "11", "12pm", "1pm", "2", "3", "4pm"];

export function ContactPage() {
  const ask = useAsk();
  // A search that came here for the hours or the delivery line keeps its words.
  const [params] = useSearchParams();
  return (
    <>
      <section className="tbs-contact">
        <div className="tbs-wrap tbs-contact-grid">
          <div>
            <h1>
              Call or write.
              <br />
              We’re in Tamuning.
            </h1>
            <a className="tbs-contact-phone" href={BUSINESS.tel}>
              {BUSINESS.phone}
            </a>
            <a className="tbs-contact-mail" href={`mailto:${BUSINESS.email}`}>
              {BUSINESS.email}
            </a>
            <button
              type="button"
              className="tbs-button"
              onClick={() => ask(askThis(params.get("for") ?? ""))}
            >
              Write a question
            </button>
          </div>
          <div className="tbs-visit">
            <PrintedOne item="cups" name="Since 1996" />
            <address>
              {BUSINESS.street}
              <br />
              {BUSINESS.town}
            </address>
            <a className="tbs-go" href={BUSINESS.map} target="_blank" rel="noopener noreferrer">
              Open in Maps
            </a>
          </div>
        </div>
      </section>

      <section className="tbs-hours" aria-labelledby="hours-title">
        <div className="tbs-wrap">
          <h2 id="hours-title">Open 8am to 4pm on weekdays, except lunch.</h2>
          <div className="tbs-day" role="img" aria-label="Open 8am to 12pm, closed 12pm to 1pm, open 1pm to 4pm">
            <div className="tbs-day-bar">
              <span style={{ flexGrow: 4 }}>Open</span>
              <span style={{ flexGrow: 1 }} data-lunch="">
                <b>Lunch</b>
              </span>
              <span style={{ flexGrow: 3 }}>Open</span>
            </div>
            <div className="tbs-day-ticks">
              {HOURS.map((h) => (
                <span key={h}>{h}</span>
              ))}
            </div>
          </div>
          <p>Closed for lunch from 12pm to 1pm, and on Saturday and Sunday.</p>
        </div>
      </section>

      <section className="tbs-about" aria-labelledby="about-title">
        <div className="tbs-wrap tbs-about-grid">
          <h2 id="about-title">Part of Archway, Inc., on Guam.</h2>
          <dl>
            <div>
              <dt>The Beverage Source</dt>
              <dd>Distributor of specialty drinks and equipment since 1996.</dd>
            </div>
            <div>
              <dt>Infusion Coffee &amp; Tea</dt>
              <dd>Local cafés, serving Guam since 2009.</dd>
            </div>
            <div>
              <dt>I Love Guam</dt>
              <dd>Souvenirs and gifts.</dd>
            </div>
          </dl>
          <ul>
            <li>
              <strong>2018</strong> Small Business Excellence Award, Guam Chamber of Commerce
              <a href="https://www.pacificislandtimes.com/post/2018/08/30/small-business-excellence-award-goes-to-archway" target="_blank" rel="noopener noreferrer">
                Pacific Island Times, 2018
              </a>
            </li>
            <li>
              <strong>2019</strong> Archway’s two owners named Small Business Persons of the Year, SBA Guam
              <a href="https://www.uog.edu/news-announcements/2018-2019/2019-in-the-news-uog-alumna-named-small-business-person-of-the-year" target="_blank" rel="noopener noreferrer">
                University of Guam, 2019
              </a>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}
