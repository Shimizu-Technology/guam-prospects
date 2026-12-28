import { useRef, useState, useSyncExternalStore } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { useAsk } from "../ask";
import { MachineDrawing } from "../art/Machine";
import { PrintedSet } from "../art/Printed";
import { BUSINESS, MACHINE_BRANDS, PRODUCTS } from "../data";
import { Drink } from "../Drink";
import { SearchBox } from "../SearchBox";
import { SyrupShelf } from "../SyrupShelf";
import site from "../site.json";

function FindItem() {
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { find?: string } | null };
  const [typed, setTyped] = useState(state?.find ?? "");
  const box = useRef<HTMLTextAreaElement>(null);
  return (
    <form
      className="tbs-find"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const q = typed.trim();
        // Kept with this page's history entry, so Back finds the box as they left it.
        window.history.replaceState({ ...window.history.state, usr: { ...state, find: q } }, "");
        navigate(`/archway/range${q ? `?q=${encodeURIComponent(q)}` : ""}`);
      }}
    >
      <label htmlFor="tbs-find">Looking for one thing? Search all&nbsp;{PRODUCTS.length}.</label>
      <div>
        <SearchBox id="tbs-find" name="q" box={box} value={typed} placeholder="Matcha, decaf…" onChange={setTyped} onEnter={(el) => el.form?.requestSubmit()} />
        <button type="submit">Search</button>
      </div>
    </form>
  );
}

/** Where the search sits beside the cup, and so comes before it. Below that it sits underneath. */
const BESIDE = "(min-width: 1024px)";
/** The photo is a close look at one machine's back panel, which says little at the width of a phone. The drawing shows the whole machine. */
const PHOTO = "(min-width: 768px)";
const watch = (wide: string) => (change: () => void) => {
  const query = window.matchMedia(wide);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};
const [besideChanges, photoChanges] = [watch(BESIDE), watch(PHOTO)];

export function HomePage() {
  const ask = useAsk();
  const beside = useSyncExternalStore(besideChanges, () => window.matchMedia(BESIDE).matches);
  const photo = useSyncExternalStore(photoChanges, () => window.matchMedia(PHOTO).matches);
  const drink = <Drink key="drink" />;
  const more = (
    <div key="more" className="tbs-hero-more">
      <p>We sell what goes in the drink, print the cup, and service the machine, for cafés, restaurants and hotels. <span className="tbs-pick-cue">Pick a layer to see what’s in it.</span></p>
      <FindItem />
    </div>
  );
  return (
    <>
      <section className="tbs-hero">
        <div className="tbs-wrap tbs-hero-grid">
          <div className="tbs-hero-copy">
            <h1>
              Everything <span>in the cup.</span>
            </h1>
            <p className="tbs-hero-lede">Café supplies for Guam since 1996.</p>
            <p className="tbs-tap-cue">Tap a layer to see products.</p>
          </div>
          {beside ? [more, drink] : [drink, more]}
        </div>
      </section>

      <section className="tbs-shelf" aria-labelledby="shelf-title">
        <div className="tbs-wrap tbs-shelf-head">
          <h2 id="shelf-title">Thirty-one from Torani.</h2>
          <p>
            15 original, 6 Puremade, 3 Puremade Zero Sugar and 4 Sugar Free syrups, plus 3 sauces. Pick a bottle to ask about it.
          </p>
            <button
              type="button"
              className="tbs-go"
              onClick={() =>
                ask({
                  title: "Ask for another flavor",
                  about: [["About", "A flavor that isn’t listed"], ["Kind", "Syrup, frappe powder or tea"]],
                  fields: [{ label: "Flavor", required: true }],
                  question: "Can you source this flavor for us?",
                })
              }
            >
              Ask us to source another flavor
            </button>
        </div>
        <SyrupShelf />
      </section>

      <section className="tbs-print" aria-labelledby="print-title">
        <div className="tbs-wrap tbs-print-grid">
          <div>
            <h2 id="print-title">Your name on every cup that leaves.</h2>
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
          {photo ? (
            <SitePhoto
              slug={site.slug}
              name={site.imagery.machine.image}
              alt={site.imagery.machine.alt}
              sizes="(min-width: 2045px) 896px, max(44vw, 560px)"
              fallback={<MachineDrawing className="tbs-machine-drawing" />}
            />
          ) : (
            <MachineDrawing className="tbs-machine-drawing" />
          )}
        </div>
        <div className="tbs-machine-copy">
          <h2 id="machine-title">And the machine that makes it.</h2>
          <p>We sell and install them, and factory-trained technicians service them.</p>
          <Link className="tbs-button" data-tone="gold" to="/archway/machines">
            Ask about a machine
          </Link>
          <ul className="tbs-machine-makers">
            {MACHINE_BRANDS.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="tbs-deliver" aria-labelledby="deliver-title">
        <div className="tbs-wrap tbs-deliver-grid">
          <h2 id="deliver-title">
            Spend over <strong>$50</strong> and delivery on Guam is free.
          </h2>
          <div>
            <p>
              On Guam since 1996. We also distribute to the CNMI, Palau and the Federated States of Micronesia.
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
