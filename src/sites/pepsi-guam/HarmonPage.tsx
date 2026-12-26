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
  title: "Off-island shipping",
  about: [["About", "Shipping off Guam"]],
  question: "Do you ship off Guam, and how would we order?",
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
          <div className="pg-where">
            <h2 className="pg-title">Where we are.</h2>
            <address>
              210 Rojas Street
              <br />
              <span>Harmon</span> <span>Industrial Park</span>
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
            <p>
              We&rsquo;ve supplied the military on Guam. Restaurants, grocery and convenience stores here have taken part in our promotions. Want to buy
              for yours? Ask about an account.
            </p>
          </div>
          <div className="pg-off">
            <h2 className="pg-title">Off island.</h2>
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
