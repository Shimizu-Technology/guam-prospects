import { useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { LoafStage } from "../art/LoafStage";
import { askAbout, useAsk } from "../ask";
import { BunBoard } from "../BunBoard";
import { bread, BUSINESS, CUTS } from "../data";
import { Shelf } from "../Shelf";
import site from "../site.json";

function Opening() {
  const ask = useAsk();
  const [stop, setStop] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const cut = CUTS[stop] ?? CUTS[0]!;

  function keys(e: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const next = e.key === "Home" ? 0 : e.key === "End" ? CUTS.length - 1 : step ? (stop + step + CUTS.length) % CUTS.length : -1;
    if (next < 0) return;
    e.preventDefault();
    setStop(next);
    tabs.current[next]?.focus();
  }

  return (
    <section className="ab-hero">
      <div className="ab-picture">
        <LoafStage stop={stop} onStop={setStop} label={`Drawing of a long Pullman loaf on a wooden board: ${cut.art}.`} />
        <div className="ab-wrap ab-hero-words">
          <h1>
            One loaf,
            <br />
            every cut.
          </h1>
          <p>
            Restaurants, hotels and stores can <Link to="/american-bakery/kitchens">buy our bread wholesale</Link>.
          </p>
        </div>
      </div>
      <div className="ab-wrap ab-cut">
          <div className="ab-cut-tabs" role="tablist" aria-label="How the loaf is cut" onKeyDown={keys}>
            {CUTS.map((c, i) => (
              <button
                key={c.id}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`cut-${c.id}`}
                aria-selected={i === stop}
                aria-controls="cut-panel"
                tabIndex={i === stop ? 0 : -1}
                onClick={() => setStop(i)}
              >
                {c.tab}
              </button>
            ))}
          </div>
          <div className="ab-cut-panel" role="tabpanel" id="cut-panel" aria-labelledby={`cut-${cut.id}`}>
            <div>
              <h2>
                {cut.main.name} {cut.size && <span>{cut.size}</span>}
              </h2>
              <p>{cut.note}</p>
            </div>
            <button type="button" className="ab-button" onClick={() => ask(askAbout(cut.main))}>
              Ask about this bread
            </button>
          </div>
      </div>
    </section>
  );
}

export function HomePage() {
  return (
    <>
      <Opening />

      <section className="ab-kitchens">
        <div className="ab-plant">
          <SitePhoto slug={site.slug} name="plant" mobileName="plant-m" alt="The American Bakery store and factory on Army Drive" />
        </div>
        <div className="ab-wrap ab-kitchens-grid">
          <h2>“We welcome wholesale orders for your stores or restaurants.”</h2>
          <div>
            <p>We can bake thousands of buns and loaves a day, and deliver to most stores, restaurants and hotels.</p>
            <Link className="ab-button" to="/american-bakery/kitchens">
              How to buy for a kitchen
            </Link>
            <p className="ab-login">
              Already have an account? <a href={BUSINESS.login}>Log in to order</a>
            </p>
          </div>
        </div>
      </section>

      <section className="ab-section ab-buns-section">
        <div className="ab-wrap ab-head">
          <h2>Buns for the grill</h2>
          <p>
            The hamburger and hot dog buns come in wheat too. <Link to="/american-bakery/bread?show=buns">See all ten buns</Link>
          </p>
        </div>
        <BunBoard />
      </section>

      <section className="ab-section ab-shelf-section">
        <div className="ab-wrap ab-head">
          <h2>Rolls by the pack</h2>
          <p>
            Pan de sal for breakfast service, dinner rolls for the bread basket, something sweet for after. <Link to="/american-bakery/bread?show=rolls">See all ten rolls</Link>
          </p>
        </div>
        <Shelf
          items={[
            { image: "pan-de-sal", bread: bread("Pan de Sal") },
            { image: "dinner-roll", bread: bread("Japanese Dinner Roll") },
            { image: "cinnamon-pack", bread: bread("Cinnamon Rolls") },
            { image: "raisin-roll", bread: bread("Raisin Roll") },
            { image: "spanish-roll", bread: bread("Spanish Roll") },
          ]}
        />
      </section>
    </>
  );
}
