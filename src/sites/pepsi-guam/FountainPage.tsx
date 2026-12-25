import type { CSSProperties } from "react";
import { BoxLine, Tank } from "./art/BackRoom";
import { Glass } from "./art/Glass";
import { LIQUIDS } from "./art/liquids";
import { Valve } from "./art/Valve";
import { AskButton, type Ask } from "./AskButton";
import { Blocks } from "./Blocks";
import { DRINKS, product, type Drink } from "./data";
import type { AskRequest } from "./index";
import { Plate } from "./Plate";
import { useCounter } from "./useCounter";

const EQUIPMENT: AskRequest = {
  title: "Ask about a fountain",
  about: [["About", "Fountain equipment"]],
  question: "We're putting in a soda fountain. Can you help with the machine, and what would we need from you?",
};

function DrinkRow({ drink, on, choose, onAsk }: { drink: Drink; on: boolean; choose: () => void; onAsk: Ask }) {
  const item = product(drink.productId);
  return (
    <li className="pg-line" style={{ "--c": drink.hose } as CSSProperties} data-on={on || undefined}>
      <button type="button" className="pg-line-name" aria-pressed={on} onClick={choose}>
        <span className="sr-only">Show </span>
        {drink.name}
      </button>
      <AskButton item={item} onAsk={onAsk} line />
    </li>
  );
}

/** The counter cut in half, so the glass and what feeds it are in one picture. */
export function FountainPage({ onAsk, onAskAbout }: { onAsk: Ask; onAskAbout: (r: AskRequest) => void }) {
  const { drink, slot, choose } = useCounter();
  const item = product(drink.productId);
  const here = DRINKS.indexOf(drink);
  const rows = (list: Drink[]) =>
    list.map((d) => <DrinkRow key={d.id} drink={d} on={d === drink} choose={() => choose(slot + DRINKS.indexOf(d) - here)} onAsk={onAsk} />);

  return (
    <>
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
          <span>The glass out front.</span> <span>The syrup behind it.</span>
        </h1>
      </section>

      <section className="pg-lines" aria-labelledby="pg-lines-title">
        <div className="pg-chosen pg-chosen-wide" aria-live="polite">
          <div className="pg-wrap">
            <p>
              <strong>{drink.name}</strong>
              <span>{item.detail}</span>
            </p>
            <AskButton item={item} onAsk={onAsk} />
          </div>
        </div>
        <div className="pg-wrap pg-lines-in">
          <div className="pg-lines-words">
            <h2 id="pg-lines-title" className="pg-title">
              Run a line.
            </h2>
            <p>Choose a drink and follow it from the box, through the wall, to the glass.</p>
          </div>
          <div>
            <h3>5-gallon bag-in-box</h3>
            <ul>{rows(DRINKS.filter((d) => d.bagInBox))}</ul>
          </div>
          <div>
            <h3>Beverage bases</h3>
            <ul>{rows(DRINKS.filter((d) => !d.bagInBox))}</ul>
            <p className="pg-lines-note">Ask us how the bases are packed.</p>
          </div>
        </div>
      </section>

      <section className="pg-need">
        <Blocks />
        <div className="pg-wrap pg-need-in">
          <Tank className="pg-need-tank" />
          <div>
            <h2 className="pg-title">CO2 for the fountain.</h2>
            <p>The same call that gets you syrup gets you CO2.</p>
            <AskButton item={product("co2")} onAsk={onAsk} />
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
