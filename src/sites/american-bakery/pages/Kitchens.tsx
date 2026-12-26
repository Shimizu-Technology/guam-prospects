import { useSyncExternalStore } from "react";
import { Link } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { Still } from "../art/Still";
import { askAbout, ASK_WHOLESALE, useAsk } from "../ask";
import { bread, BUSINESS } from "../data";
import site from "../site.json";

const TELL = [
  ["Which bread", "The name from our list, or what you’re serving it with."],
  ["How much, how often", "Packs or loaves, and the days you need them."],
  ["Where it’s going", "We deliver to most stores, restaurants and hotels. Ask about your address and our delivery days."],
  ["Anything special", "Regular, thick or uncut, the smallest order, how it’s packed. Ask, and we’ll tell you."],
];

const desktop = window.matchMedia("(min-width: 900px)");
/** The long board needs a wide window. Below that, the sheet and the squares sit closer together. */
const useLongBoard = () =>
  useSyncExternalStore(
    (changed) => {
      desktop.addEventListener("change", changed);
      return () => desktop.removeEventListener("change", changed);
    },
    () => desktop.matches,
  );

export function KitchensPage() {
  const ask = useAsk();
  const long = useLongBoard();
  const focaccia = bread("Focaccia");
  return (
    <>
      <section className="ab-k-open">
        <div className="ab-wrap ab-k-open-grid">
          <h1>Bread for your kitchen, from ours</h1>
          <div>
            <p>We welcome wholesale orders from stores and restaurants. Our bread is already used by restaurants, schools and hotels, in the local community and on military bases.</p>
            <div className="ab-k-actions">
              <button type="button" className="ab-button" onClick={() => ask(ASK_WHOLESALE)}>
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
        <Still className="ab-sheet-art" image={long ? "focaccia-sheet" : "focaccia-tall"} flat="focaccia" label="A long wooden board with a large piece of focaccia at one end and two cut squares at the other." sizes="100vw" priority />
        <div className="ab-wrap ab-sheet-grid">
          <p className="ab-sheet-note">This is another baker’s focaccia. Ask us how ours is topped.</p>
          <div className="ab-sheet-text">
            <h2>Focaccia by the sheet</h2>
            <div>
              <p>In our stores it’s sold by the piece. Wholesale, it comes by the sheet, so you can cut it to your own size.</p>
              <button type="button" className="ab-button" onClick={() => ask(askAbout(focaccia))}>
                Ask about focaccia
              </button>
            </div>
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
          <figure className="ab-plant">
            <SitePhoto slug={site.slug} name="plant" mobileName="plant-phone" alt="The front of the American Bakery building, with its sign over two floors of windows" sizes="(max-width: 899px) 95vw, 880px" />
            <figcaption>Our main store and factory on Army Drive</figcaption>
          </figure>
        </div>
      </section>

      <section className="ab-section ab-account">
        <div className="ab-wrap ab-account-grid">
          <div>
            <h2>Already have a login?</h2>
            <p>
              <a href={BUSINESS.login}>Log in to your wholesale account</a>
            </p>
          </div>
          <div>
            <h2>New to buying wholesale?</h2>
            <p>Have your company or store name, a contact name, phone, email and address ready. You’ll choose a username and password.</p>
            <p>
              <a href={BUSINESS.signup}>Sign up for an account</a>
            </p>
          </div>
          <div>
            <h2>Local, with the seal</h2>
            <p>Six of our breads are on the Guam Product Seal list: hot dog buns, Pullman enriched white bread, wheat bread, hamburger buns, pan de leche and Spanish rolls.</p>
            <p>
              <Link to="/american-bakery/bread">See the whole list of bread</Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
