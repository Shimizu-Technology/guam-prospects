import { WallPhone } from "./art/WallPhone";
import { Blocks } from "./Blocks";
import { BUSINESS } from "./data";
import type { AskRequest } from "./index";

const ACCOUNT: AskRequest = {
  title: "Ask about an account",
  about: [["About", "A new account"]],
  question: "We'd like to start buying from you. What do you need from us, and which days do you deliver?",
};
const EXPORT: AskRequest = {
  title: "Ask about shipping off island",
  about: [["About", "Pepsi and Gatorade, shipped off Guam"]],
  question: "Do you ship to us, and how would we order? We're in:",
};

export function HarmonPage({ onAskAbout }: { onAskAbout: (r: AskRequest) => void }) {
  return (
    <>
      <section className="pg-phone" aria-labelledby="pg-phone-title">
        <Blocks />
        <div className="pg-wrap pg-phone-in">
          <div>
            <h1 id="pg-phone-title" className="pg-title">
              The phone&rsquo;s in the back.
            </h1>
            <a className="pg-phone-number" href={BUSINESS.phoneHref}>
              {BUSINESS.phone}
            </a>
            <p>Call for prices, delivery days and our hours.</p>
            <button type="button" className="pg-btn" onClick={() => onAskAbout(ACCOUNT)}>
              Ask about an account
            </button>
          </div>
          <WallPhone className="pg-wallphone" />
        </div>
      </section>

      <section className="pg-about">
        <div className="pg-wrap pg-about-in">
          <div>
            <h2 className="pg-title">Where we are.</h2>
            <address>
              210 Rojas Street
              <br />
              Harmon Industrial Park
              <br />
              {BUSINESS.city}
            </address>
            <p>Please call before you drive over.</p>
          </div>
          <div>
            <h2 className="pg-title">Who we are.</h2>
            <p>
              We&rsquo;re {BUSINESS.legalName} The Calvo family bought the business from J&amp;G Enterprises in the 1970s, and
              we&rsquo;re still part of Calvo Enterprises.
            </p>
            <p>We supply restaurants, grocery and convenience stores, and the military on Guam.</p>
          </div>
          <div className="pg-about-far">
            <h2 className="pg-title">Past Guam.</h2>
            <p>
              Calvo Enterprises wrote in 2019 that Pepsi and Gatorade had gone out through the Marianas and on to American
              Samoa, Nauru, Kiribati, the Solomon Islands and Tonga.
            </p>
            <button type="button" className="pg-btn pg-btn-line" onClick={() => onAskAbout(EXPORT)}>
              Ask about shipping
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
