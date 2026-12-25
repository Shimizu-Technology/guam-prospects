import { useEffect, useState } from "react";
import { SitePhoto } from "../../kit/SitePhoto";
import { hoursNow, OFFICE, SLUG } from "./data";
import { DrawnRack, DrawnSign, DrawnTrucks } from "./Drawn";
import { useAsk } from "./hooks";
import { Scene } from "./Scene";

const SERVES = ["Hotels and resorts", "Restaurants and cafes", "Grocery and retail stores", "Food trucks and caterers", "Institutions", "Export partners"];

export function ContactPage() {
  const ask = useAsk();
  const [hours, setHours] = useState(() => hoursNow());
  useEffect(() => {
    const timer = setInterval(() => setHours(hoursNow()), 60_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <div className="cream">
        <Scene
          image="truck"
          width={2048}
          height={1365}
          focus={[0.5, 0.6]}
          phoneFocus={[0.5, 0.6]}
          className="scene-truck"
          priority
          sizes="100vw"
          alt="A white refrigerated truck with PDC Wholesale lettered across its side"
          drawn={<DrawnTrucks />}
        />
      </div>
      <section className="cream">
        <div className="wrap contact">
          <h1>Call or write to the office</h1>
          <div className="contact-ways">
            <p className="big-links">
              <a href={OFFICE.tel}>{OFFICE.phone}</a>
              <a href={`mailto:${OFFICE.email}`}>{OFFICE.email}</a>
            </p>
            <dl>
              <div>
                <dt>Hours</dt>
                <dd>
                  Monday to Friday, 8:00&nbsp;am to 5:00&nbsp;pm. Closed Saturday and Sunday.
                  <strong className="now" data-open={hours.open || undefined}>
                    {hours.text}
                  </strong>
                </dd>
              </div>
              <div>
                <dt>Building</dt>
                <dd>
                  {OFFICE.street}, {OFFICE.town}
                  <span className="line">Contact us to order.</span>
                  <a href={OFFICE.map} target="_blank" rel="noopener noreferrer">
                    Open in Maps
                  </a>
                </dd>
              </div>
              <div>
                <dt>Have an account?</dt>
                <dd>
                  <a href={OFFICE.portal} target="_blank" rel="noopener noreferrer">
                    Sign in to PDC’s customer portal
                  </a>
                </dd>
              </div>
            </dl>
          </div>
          <button type="button" className="btn" onClick={() => ask({ title: "Write to the office", about: [["About", "A general question"]] })}>
            Write a message
          </button>
        </div>
      </section>

      <section className="pale">
        <div className="wrap serve">
          <div>
            <h2>More than 500 businesses buy from us</h2>
            <p>They’re on Guam and across Micronesia:</p>
            <ul className="serves">
              {SERVES.map((who) => (
                <li key={who}>{who}</li>
              ))}
            </ul>
          </div>
          <SitePhoto
            slug={SLUG}
            name="clipboard"
            alt="Hands holding a pen and clipboard over cases in the cold room"
            sizes="(max-width: 899px) 100vw, 40vw"
            className="square"
            fallback={<DrawnRack clipboard label="A clipboard in front of cold-room racks" />}
          />
        </div>
      </section>

      <section className="floor export">
        <div className="wrap split">
          <h2>Shipping past Guam</h2>
          <div>
            <p>We ship to the CNMI, the Federated States of Micronesia and the Marshall Islands. We handle compliance in-house, including the Buy American Act.</p>
            <button
              type="button"
              className="btn"
              onClick={() =>
                ask({
                  title: "Ask about export",
                  about: [["About", "Shipping to the CNMI, FSM or Marshall Islands"]],
                  question: "We’re in ",
                })
              }
            >
              Ask about export
            </button>
          </div>
        </div>
      </section>

      <section className="about">
        <SitePhoto
          slug={SLUG}
          name="sign"
          alt="The PDC Wholesale sign on Mendioka Street, with latte stones and palms on either side and the warehouse behind"
          sizes="(max-width: 699px) 200vw, 100vw"
          className="about-photo"
          fallback={<DrawnSign />}
        />
        <div className="wrap split">
          <h2>
            Part of <span className="nowrap">Pay-Less</span> Markets
          </h2>
          <div>
            <p>PDC Wholesale opened in 2016 as the wholesale division of Pay-Less Markets, which has sold groceries on Guam since 1950 and runs eight stores. The Dededo building is 50,000 square feet, with another 15,000 in Tamuning. A 70,000 square foot facility in Tiyan is planned for 2028 to 2029.</p>
          </div>
        </div>
      </section>
    </>
  );
}
