import { BUSINESS, product } from "./data";
import type { AskRequest } from "./index";
import { shotsOf } from "./pictures";
import { Pack } from "./Shots";

/** On the shelf under the number. Each is a drink and a size the list names. */
const SHELF = ["pepsi-20oz", "pepsi-cans", "dr-pepper-20oz", "dew-cans", "aw-root-beer-20oz", "7up-cans"];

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
        <div className="pg-wrap pg-phone-in">
          <div>
            <h1 id="pg-phone-title" className="pg-title">
              Give us a call.
            </h1>
            <a className="pg-phone-number" href={BUSINESS.phoneHref}>
              {BUSINESS.phone}
            </a>
            <p>Call for prices, delivery days and our hours.</p>
            <button type="button" className="pg-btn" onClick={() => onAskAbout(ACCOUNT)}>
              Ask about an account
            </button>
          </div>
          <div className="pg-stand" aria-hidden="true">
            {SHELF.flatMap((id) => shotsOf(product(id))).map((shot) => (
              <Pack key={shot.name} shot={shot} sizes="(min-width: 900px) 110px, 80px" priority />
            ))}
          </div>
        </div>
      </section>

      <section className="pg-about">
        <div className="pg-wrap pg-about-in">
          <div className="pg-where">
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
              We&rsquo;re {BUSINESS.legalName}, part of Calvo Enterprises.
            </p>
            <p>
              We&rsquo;ve supplied military accounts on Guam, and you can ask here about a restaurant or store account.
            </p>
          </div>
          <div>
            <h2 className="pg-title">Off island.</h2>
            <p>
              On another island? Calvo Enterprises reported in 2019 that Pepsi and Gatorade shipped throughout the Marianas
              and to American Samoa, Nauru, Kiribati, the Solomon Islands and Tonga. Ask what ships now.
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
