import { useRef, type CSSProperties } from "react";
import { BoxLine, Tank } from "./art/BackRoom";
import { Glass } from "./art/Glass";
import { LIQUIDS } from "./art/liquids";
import { Valve } from "./art/Valve";
import { AskButton, type Ask } from "./AskButton";
import { Blocks } from "./Blocks";
import { DRINKS, EQUIPMENT, product } from "./data";
import type { AskRequest } from "./index";
import { Plate } from "./Plate";
import { useArrowKeys } from "./useArrowKeys";
import { useCounter } from "./useCounter";
import { useTablet } from "./useWide";

/** The counter cut in half, so the glass and what feeds it are in one picture. */
export function FountainPage({ onAsk, onAskAbout }: { onAsk: Ask; onAskAbout: (r: AskRequest) => void }) {
  const { drink, slot, choose } = useCounter();
  const tablet = useTablet();
  const item = product(drink.productId);
  const here = DRINKS.indexOf(drink);
  const picture = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLUListElement>(null);
  useArrowKeys(picture, (by) => {
    // Focus on a name goes along with the drink.
    if (names.current?.contains(document.activeElement)) {
      names.current.querySelectorAll("button")[(here + by + DRINKS.length) % DRINKS.length]?.focus({ preventScroll: true });
    }
    choose(slot + by);
  });

  const lines = (
    <section className="pg-lines" aria-labelledby="pg-lines-title">
      <div className="pg-wrap pg-lines-in">
        <div className="pg-lines-words">
          <h2 id="pg-lines-title">Run a line.</h2>
          <p>Pick a drink and follow it through the wall to the glass.</p>
        </div>
        <ul ref={names}>
          {DRINKS.map((d, i) => (
            <li key={d.id} data-drink={d.id}>
              <button
                type="button"
                className="pg-plate"
                aria-pressed={d === drink}
                aria-label={d.name}
                style={{ "--c": d.color, "--cd": d.dark } as CSSProperties}
                onClick={() => choose(slot + i - here)}
              >
                <Plate drink={d} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );

  return (
    <>
      <div ref={picture}>
        {tablet && lines}
        <section className="pg-cut" aria-labelledby="pg-cut-title" style={{ "--c": drink.color, "--cd": drink.dark, "--hose": drink.hose } as CSSProperties}>
          <div className="pg-cut-front" aria-hidden="true">
            <div className="pg-steel" />
            <div className="pg-head" />
            <div className="pg-grate" />
            <div className="pg-cut-valve">
              <Valve className="pg-valve" />
              <span className="pg-plate">
                <Plate drink={drink} />
              </span>
            </div>
            <div className="pg-pour">
              <Glass key={drink.id} liquid={LIQUIDS[drink.liquid]} pour from={52} />
            </div>
          </div>
          <div className="pg-cut-behind" aria-hidden="true">
            <Blocks />
            <div className="pg-shelf" />
            <div className="pg-cut-gasline" />
            <div className="pg-cut-line" />
            <div className="pg-boxline">
              <BoxLine color={drink.color} dark={drink.dark} hose={drink.hose} bagInBox={drink.bagInBox} chosen />
              <span className="pg-box-print">
                <Plate drink={drink} />
              </span>
              <span className="pg-box-size">
                {drink.bagInBox ? "5-gallon" : "Beverage"} <br />
                {drink.bagInBox ? "bag-in-box" : "base"}
              </span>
            </div>
            <Tank className="pg-tank" />
          </div>
          <svg className="pg-cut-wall" aria-hidden="true">
            <defs>
              <pattern id="pg-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="12" height="12" fill="#e9dcc8" />
                <rect width="4" height="12" fill="#a98e6c" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#pg-hatch)" />
          </svg>
          <h1 id="pg-cut-title" className="pg-cut-title">
            <span>The glass out front.</span> <span>The {drink.bagInBox ? "syrup" : "base"} behind it.</span>
          </h1>
        </section>

        <div className="pg-chosen pg-chosen-wide" aria-live="polite">
          <div className="pg-wrap">
            <p>
              <strong>{drink.name}</strong>
              <span>{drink.bagInBox ? item.detail : "The box and hose are only a drawing. Ask how this base comes."}</span>
            </p>
            <AskButton item={item} onAsk={onAsk} />
          </div>
        </div>

        {!tablet && lines}
      </div>

      <section className="pg-need">
        <Blocks />
        <div className="pg-wrap pg-need-in">
          <Tank className="pg-need-tank" />
          <div>
            <h2 className="pg-title">CO2 for the fountain.</h2>
            <p>Ask about CO2 for your fountain.</p>
            <AskButton item={product("co2")} onAsk={onAsk} />
          </div>
          <div>
            <h2 className="pg-title">Also for the fountain.</h2>
            <p>Ask us how these come.</p>
            <ul className="pg-need-more">
              {["7up-fountain", "orange-lemon-lime-base"].map(product).map((more) => (
                <li key={more.id}>
                  <button type="button" onClick={() => onAsk(more)}>
                    {more.id === "7up-fountain" ? "7UP" : more.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="pg-title">Putting in a machine?</h2>
            <p>Tell us what you have in mind and what you&rsquo;d like to pour.</p>
            <button type="button" className="pg-btn pg-btn-line" onClick={() => onAskAbout(EQUIPMENT)}>
              Ask about a fountain
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
