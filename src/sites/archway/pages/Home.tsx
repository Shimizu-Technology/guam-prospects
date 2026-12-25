import { Link, useNavigate } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { useAsk } from "../ask";
import { MachineDrawing } from "../art/Machine";
import { PrintedSet } from "../art/Printed";
import { BUSINESS, MACHINE_BRANDS, PRODUCTS } from "../data";
import { Drink } from "../Drink";
import { SyrupShelf } from "../SyrupShelf";
import site from "../site.json";

function FindItem() {
  const navigate = useNavigate();
  return (
    <form
      className="tbs-find"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
        navigate(`/archway/range${q ? `?q=${encodeURIComponent(q)}` : ""}`);
      }}
    >
      <label htmlFor="tbs-find">Looking for one thing? Search all {PRODUCTS.length}.</label>
      <div>
        <input id="tbs-find" name="q" type="search" enterKeyHint="search" autoComplete="off" placeholder="Matcha, decaf, vanilla…" />
        <button type="submit">Search</button>
      </div>
    </form>
  );
}

export function HomePage() {
  const ask = useAsk();
  return (
    <>
      <section className="tbs-hero">
        <div className="tbs-wrap tbs-hero-grid">
          <div className="tbs-hero-copy">
            <h1>
              Everything <span>in the cup.</span>
            </h1>
            <p className="tbs-hero-lede">Café supplies for Guam since 1996.</p>
          </div>
          <Drink />
          <div className="tbs-hero-more">
            <p>We sell what goes in the drink, print the cup, and service the machine, for cafés, restaurants and hotels. Pick a layer to see what’s in it.</p>
            <FindItem />
          </div>
        </div>
      </section>

      <section className="tbs-shelf" aria-labelledby="shelf-title">
        <div className="tbs-wrap tbs-shelf-head">
          <h2 id="shelf-title">The whole Torani shelf</h2>
          <p>
            Fifteen original flavors, sixteen Puremade and sugar free. Pick one to ask about it. If your flavor isn’t here,{" "}
            <button
              type="button"
              className="tbs-inline"
              onClick={() =>
                ask({
                  title: "Ask for another flavor",
                  about: [["About", "A flavor that isn’t listed"], ["Kind", "Syrup, frappe powder or tea"]],
                  question: "Can you source this flavor for us? ",
                })
              }
            >
              ask and we’ll source it
            </button>
            .
          </p>
        </div>
        <SyrupShelf />
      </section>

      <section className="tbs-print" aria-labelledby="print-title">
        <div className="tbs-wrap tbs-print-grid">
          <div>
            <h2 id="print-title">Your name on every one that leaves.</h2>
            <p>Custom printing on disposable cups, tumblers, napkins, java jackets and other packaging.</p>
            <Link className="tbs-button" to="/archway/printing">
              Try your café’s name
            </Link>
          </div>
          <PrintedSet name="Your café" />
        </div>
      </section>

      <section className="tbs-machine" aria-labelledby="machine-title">
        <div className="tbs-machine-art">
          <SitePhoto
            slug={site.slug}
            name={site.imagery.machine.image}
            mobileName={site.imagery.machine.mobileImage}
            alt={site.imagery.machine.alt}
            fallback={<MachineDrawing className="tbs-machine-drawing" />}
          />
        </div>
        <div className="tbs-wrap tbs-machine-copy">
          <h2 id="machine-title">And the machine that makes it.</h2>
          <p>Sold, installed and serviced by factory-trained technicians.</p>
          <ul>
            {MACHINE_BRANDS.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
          <Link className="tbs-button" data-tone="gold" to="/archway/machines">
            Ask about a machine
          </Link>
        </div>
      </section>

      <section className="tbs-deliver" aria-labelledby="deliver-title">
        <div className="tbs-wrap tbs-deliver-grid">
          <h2 id="deliver-title">
            Spend over <strong>$50</strong> and delivery on Guam is free.
          </h2>
          <div>
            <p>
              We’ve supplied the islands since 1996, and we also distribute to the CNMI, Palau and the Federated States of Micronesia.
            </p>
            <a className="tbs-button" href={BUSINESS.tel}>
              Call {BUSINESS.phone}
            </a>
            <Link className="tbs-go" to="/archway/contact">
              Hours and address
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
