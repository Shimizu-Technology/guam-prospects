import { Link } from "react-router";
import { Drawing } from "../art/Drawing";
import { paintSheet } from "../art/scenes";
import { askAbout, askWholesale, useAsk, WHOLESALE_QUESTIONS } from "../ask";
import { bread, BUSINESS } from "../data";
import { SitePhoto } from "../../../kit/SitePhoto";
import site from "../site.json";
import { useBreadAt } from "../useBreadAt";

const TELL = [
  ["Which bread", "The name from our list, or what you’re serving it with."],
  ["How much, how often", "Packs or loaves, and the days you need them."],
  ["Where it’s going", "We deliver to most stores, restaurants and hotels. Ask about your address and our delivery days."],
  ["Anything special", "Regular, Texas Toast or uncut, the smallest order, how it’s packed. Ask, and we’ll tell you."],
];

export function KitchensPage() {
  const breadAt = useBreadAt();
  const ask = useAsk();
  const focaccia = bread("Focaccia");
  return (
    <>
      <section className="ab-k-open">
        <div className="ab-wrap ab-k-open-grid">
          <h1>Bread for your kitchen, from ours</h1>
          <div>
            <p>We welcome wholesale orders from stores and restaurants. Our bread is used by restaurants, schools and hotels, in the local community and on military bases.</p>
            <div className="ab-k-actions">
              <button type="button" className="ab-button" onClick={() => ask(askWholesale())}>
                Ask about wholesale
              </button>
              <a className="ab-phone" href={BUSINESS.tel}>
                {BUSINESS.phone}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="ab-section ab-sheet">
        <div className="ab-wrap ab-sheet-grid">
          <figure>
            <Drawing className="ab-sheet-art" paint={paintSheet} label="A drawing of a whole sheet of focaccia in its pan, with a round focaccia on the counter beside it." />
            <figcaption>Our drawing. Ask us about sheet size and thickness.</figcaption>
          </figure>
          <div className="ab-sheet-text">
            <h2>Focaccia by the sheet</h2>
            <p>Sold by the piece, or by the sheet wholesale. Take the sheet and cut it to your own size.</p>
            <button type="button" className="ab-button" onClick={() => ask(askAbout(focaccia))}>
              Ask about focaccia
            </button>
          </div>
        </div>
      </section>

      <section className="ab-section ab-tell-section">
        <div className="ab-wrap ab-tell">
          <h2>What to tell us</h2>
          <dl>
            {TELL.map(([what, why]) => (
              <div key={what}>
                <dt>{what}</dt>
                <dd>{why}</dd>
              </div>
            ))}
          </dl>
          <div className="ab-samples">
            <h3>Or start with a question</h3>
            <ul>
              {WHOLESALE_QUESTIONS.map((q) => (
                <li key={q}>
                  <button type="button" onClick={() => ask(askWholesale(q))}>
                    {q}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <figure className="ab-tell-photo">
            <div className="ab-tell-frame">
              <SitePhoto slug={site.slug} name="pullman" alt="A Pullman loaf with three slices in front of it" sizes="(max-width: 899px) 70vw, 30vw" />
            </div>
            <figcaption className="ab-photo-note">Pullman, 28 oz loaf.</figcaption>
          </figure>
        </div>
      </section>

      <section className="ab-section ab-account">
        <div className="ab-wrap ab-account-grid">
          <div>
            <h2>New to buying wholesale?</h2>
            <p>Have your company or store name, a contact name, phone, email and address ready. You’ll choose a username and password.</p>
            <p>
              <a href={BUSINESS.signup}>Sign up for an account</a>
            </p>
            <p className="ab-have-login">
              Already have a login? <a href={BUSINESS.login}>Log in to your wholesale account</a>
            </p>
          </div>
          <div>
            <h2>Local, with the seal</h2>
            <p>Six of our breads are on the Guam Product Seal list: hot dog buns, Pullman enriched white bread, wheat bread, hamburger buns, pan de leche and Spanish rolls.</p>
            <p>
              <Link to={breadAt()}>See the whole list of bread</Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
