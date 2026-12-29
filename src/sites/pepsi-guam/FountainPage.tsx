import { useRef, type CSSProperties } from "react";
import { BoxLine, Tank } from "./art/BackRoom";
import { Glass } from "./art/Glass";
import { LIQUIDS } from "./art/liquids";
import { Valve } from "./art/Valve";
import { AskButton, type Ask } from "./AskButton";
import { Blocks } from "./Blocks";
import { DRINKS, EQUIPMENT, product } from "./data";
import { requestFor } from "./ask";
import type { AskRequest } from "./index";
import { Plate } from "./Plate";
import { useArrowKeys } from "./useArrowKeys";
import { useCounter } from "./useCounter";

/** No order says 7UP came for a fountain, so that is the question. */
const SEVEN_UP = "Do you supply 7UP for a fountain? If so, what pack sizes and prices do you offer?";

/** The counter cut in half, so the glass and what feeds it are in one picture. */
export function FountainPage({ onAsk, onAskAbout }: { onAsk: Ask; onAskAbout: (r: AskRequest) => void }) {
  const { drink, slot, choose } = useCounter();
  const item = product(drink.productId);
  const here = DRINKS.indexOf(drink);
  const picture = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLUListElement>(null);
  useArrowKeys(picture, (by) => {
    // From a name that has the focus, the next one along. Otherwise from the drink in the picture.
    const plates = [...(names.current?.querySelectorAll("button") ?? [])];
    const from = plates.findIndex((plate) => plate === document.activeElement);
    if (from < 0) return choose(slot + by);
    const to = (from + by + DRINKS.length) % DRINKS.length;
    plates[to]!.focus({ preventScroll: true });
    choose(slot + to - here);
  });

  return (
    <>
      <div ref={picture} className="pg-run" style={{ "--c": drink.color, "--cd": drink.dark, "--hose": drink.hose } as CSSProperties}>
        <h1 className="pg-cut-title">
          <span>The glass out front.</span> <span>The {drink.bagInBox ? "syrup" : "base"} behind it.</span>
        </h1>

        <div className="pg-lines">
          <div className="pg-wrap pg-lines-in">
            <p>Follow a drink through the wall.</p>
            <ul ref={names} aria-label="Pick a drink">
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
        </div>

        <div className="pg-cut" aria-hidden="true">
          <div className="pg-cut-front">
            <div className="pg-steel" />
            <div className="pg-head" />
            <div className="pg-grate" />
            <div className="pg-cut-valve">
              <Valve className="pg-valve" />
              <span className="pg-cut-label">
                <Plate drink={drink} />
              </span>
            </div>
            <div className="pg-pour">
              <Glass key={drink.id} liquid={LIQUIDS[drink.liquid]} pour from={52} />
            </div>
          </div>
          <div className="pg-cut-behind">
            <Blocks />
            <div className="pg-shelf" />
            <div className="pg-cut-gasline" />
            <div className="pg-cut-riser" />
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
          <svg className="pg-cut-wall">
            <defs>
              <pattern id="pg-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="12" height="12" fill="#e9dcc8" />
                <rect width="4" height="12" fill="#a98e6c" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#pg-hatch)" />
          </svg>
        </div>

        <div className="pg-chosen pg-chosen-wide">
          <div className="pg-wrap">
            <p aria-live="polite">
              <strong>{drink.name}</strong>
              <span>{drink.bagInBox ? "Syrup, 5-gallon bag-in-box" : "Drawing. Ask how this base is packed."}</span>
            </p>
            <AskButton item={item} onAsk={onAsk} />
          </div>
        </div>
        <div className="pg-run-note">
          <p className="pg-wrap pg-drawn">
            These come from past orders, so ask what&rsquo;s in now.
          </p>
        </div>
      </div>

      <section className="pg-need">
        <Blocks />
        <div className="pg-wrap pg-need-in">
          <Tank className="pg-need-tank" />
          <div className="pg-need-gas">
            <h2 className="pg-title">CO2 for the fountain.</h2>
            <AskButton item={product("co2")} onAsk={onAsk} words="Ask about CO2" />
          </div>
          <div className="pg-need-too">
            <h2 className="pg-title">Ask about these too.</h2>
            <ul className="pg-need-more">
              {["orange-lemon-lime-base", "7up-loose"].map(product).map((more) => (
                <li key={more.id}>
                  <p>
                    <strong>{more.name}</strong>
                    {more.id === "7up-loose" && <small>Ask whether it comes for the fountain.</small>}
                  </p>
                  <AskButton item={more} about={more.id === "7up-loose" ? "7UP for a fountain" : undefined} onAsk={more.id === "7up-loose" ? () => onAskAbout({ ...requestFor(more), question: SEVEN_UP, suggest: SEVEN_UP }) : onAsk} line />
                </li>
              ))}
            </ul>
          </div>
          <div className="pg-need-machine">
            <h2 className="pg-title">Putting in a machine?</h2>
            <div>
              <p>Tell us what you have in mind and what you&rsquo;d like to pour.</p>
              <button type="button" className="pg-btn pg-btn-line" onClick={() => onAskAbout(EQUIPMENT)}>
                Ask about a fountain
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
