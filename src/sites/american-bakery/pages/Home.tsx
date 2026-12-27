import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router";
import { LoafStage } from "../art/LoafStage";
import { askAbout, useAsk } from "../ask";
import { Buns } from "../Buns";
import { bread, BUSINESS, CUTS } from "../data";
import { kept } from "../kept";
import { Shelf } from "../Shelf";
import { Flag } from "../Stripes";

/** Sandwich slices: their signature bread, in the middle of the story. */
const OPENS_ON = CUTS.findIndex((c) => c.id === "sliced");

function Opening() {
  const ask = useAsk();
  // The cut they were on is still there when they come back from another page.
  const [stop, setStop] = useState(() => {
    const was = CUTS.findIndex((c) => c.id === kept.get("cut"));
    return was < 0 ? OPENS_ON : was;
  });
  useEffect(() => kept.set("cut", CUTS[stop]!.id), [stop]);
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
        <div className="ab-wrap ab-hero-words">
          <h1>
            From loaf
            <br />
            to crumb.
            {/* Marks the foot of the letters, where the counter begins. */}
            <i aria-hidden="true" />
          </h1>
          <p>
            Guam restaurants, hotels and stores can <Link to="/american-bakery/kitchens">buy our bread wholesale</Link>.
          </p>
        </div>
        <LoafStage stop={stop} onStop={setStop} label={`A drawing of ${cut.art}, on a blue counter.`} />
      </div>
      <div className="ab-wrap ab-cut">
          <div className="ab-cut-tabs" role="tablist" aria-label="How you’d like it" onKeyDown={keys}>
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
              {cut.ask}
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
        <Flag edge="top" />
        <div className="ab-wrap ab-kitchens-grid">
          <h2>We can bake thousands of buns and loaves a day.</h2>
          <div>
            <p>We deliver to most stores, restaurants and hotels.</p>
            <Link className="ab-button" to="/american-bakery/kitchens">
              How to buy for a kitchen
            </Link>
            <p className="ab-login">
              <span>Already a customer? </span>
              <a href={BUSINESS.login}>Log in to your wholesale account</a>
            </p>
          </div>
        </div>
        <Flag edge="bottom" />
      </section>

      <section className="ab-section ab-buns-section">
        <Buns>
          <h2>Buns for the grill</h2>
          <p>
            Hamburger and hot dog buns, plain or wheat. <Link to="/american-bakery/bread?show=buns">See all ten buns</Link>
          </p>
        </Buns>
      </section>

      <section className="ab-section ab-shelf-section">
        <div className="ab-wrap ab-head">
          <h2>Rolls by the pack</h2>
          <div>
            <p>Pan de sal for breakfast service, dinner rolls for the bread basket.</p>
            <Link to="/american-bakery/bread?show=rolls">See all ten rolls</Link>
          </div>
        </div>
        {/* A little deeper in the middle tones. White stays white. */}
        <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
          <filter id="ab-mid" colorInterpolationFilters="sRGB">
            <feComponentTransfer>
              <feFuncR type="gamma" exponent="1.3" />
              <feFuncG type="gamma" exponent="1.3" />
              <feFuncB type="gamma" exponent="1.3" />
            </feComponentTransfer>
            <feColorMatrix type="saturate" values="0.9" />
          </filter>
        </svg>
        <Shelf
          items={[
            { image: "pan-de-sal", bread: bread("Pan de Sal") },
            { image: "dinner-roll", bread: bread("Japanese Dinner Roll") },
            { image: "raisin-roll", bread: bread("Raisin Roll") },
            { image: "spanish-roll", bread: bread("Spanish Roll, 4-pack") },
          ]}
        />
      </section>
    </>
  );
}
