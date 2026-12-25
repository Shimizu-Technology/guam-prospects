import type { ReactNode } from "react";
import { Link } from "react-router";
import { AskButton, type Ask } from "./AskButton";
import { Counter } from "./Counter";
import { Glass } from "./art/Glass";
import { IceBag } from "./art/IceBag";
import { LIQUIDS } from "./art/liquids";
import { Bay } from "./art/Packs";
import { BUSINESS, product } from "./data";

const BAYS = [
  { id: "pepsi-20oz", kind: "bottle", seed: 5 },
  { id: "aw-root-beer-20oz", kind: "bottle", seed: 9 },
  { id: "diet-dr-pepper-cans", kind: "can", seed: 12 },
  { id: "hawaiian-punch-cans", kind: "can", seed: 15 },
] as const;

const UNPACKED = ["gatorade", "baja-blast", "brisk-raspberry", "tropicana-punch"];

/** One lit shelf of a store cooler, with the names where the shelf tags go. */
function CoolerShelf({ onAsk }: { onAsk: Ask }) {
  return (
    <section className="pg-cooler" aria-labelledby="pg-cooler-title">
      <div className="pg-wrap pg-cooler-words">
        <h2 id="pg-cooler-title" className="pg-title">
          And for the cooler.
        </h2>
        <p>Bottles and cans by the box. Pepsi, Mountain Dew, Dr&nbsp;Pepper, 7UP, Crush and Brisk Lemon come in cans too.</p>
      </div>
      <ul className="pg-shelfrow">
        <li className="pg-bay-more" aria-hidden="true">
          <Bay kind="bottle" label="pepsi" seed={6} />
        </li>
        {BAYS.map(({ id, kind, seed }) => {
          const item = product(id);
          return (
            <li key={id}>
              <Bay kind={kind} label={item.label!} seed={seed} />
              <div className="pg-tag">
                <p>
                  <strong>{item.name}</strong>
                  <span>{item.detail}</span>
                </p>
                <AskButton item={item} onAsk={onAsk} line />
              </div>
            </li>
          );
        })}
        <li className="pg-bay-more" aria-hidden="true">
          <Bay kind="can" label="hawaiianPunch" seed={17} />
        </li>
      </ul>
      <div className="pg-wrap pg-cooler-more">
        <div>
          <h3>Ask how it&rsquo;s packed</h3>
          <ul>
            {UNPACKED.map(product).map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => onAsk(item)}>
                  {item.name}
                </button>
                {item.id === "gatorade" && <span>six flavors, plus Zero</span>}
              </li>
            ))}
          </ul>
        </div>
        <Link className="pg-more" to="/pepsi-guam/range">
          Look up a drink
        </Link>
      </div>
    </section>
  );
}

function OnShelf({ id, art, say, onAsk }: { id: string; art: ReactNode; say: string; onAsk: Ask }) {
  const item = product(id);
  return (
    <li>
      {art}
      <div>
        <h3>{item.name}</h3>
        <p>{say}</p>
        <AskButton item={item} onAsk={onAsk} line />
      </div>
    </li>
  );
}

/** What the seal covers stands on one side; the water by name and the ice stand apart from it. */
function BottledOnGuam({ onAsk }: { onAsk: Ask }) {
  return (
    <section className="pg-harmon">
      <div className="pg-wrap pg-harmon-in">
        <div>
          <div className="pg-harmon-words">
            <h2 className="pg-title">Bottled on Guam.</h2>
            <p>We hold the 2026 Guam Product Seal for locally bottled and packaged soft drinks, Chamorro Punch, tea and water.</p>
          </div>
          <ul className="pg-glasses">
            <OnShelf id="chamorro-punch" art={<Glass liquid={LIQUIDS.punch} dark from={52} seed={3} />} say="Our own punch." onAsk={onAsk} />
            <OnShelf id="chamorro-cha" art={<Glass liquid={LIQUIDS.tea} dark from={52} seed={11} />} say="Launched in March 2015. Ask if it’s available." onAsk={onAsk} />
          </ul>
        </div>
        <div>
          <div className="pg-harmon-words">
            <h2 className="pg-title">Water and ice.</h2>
            <p>Hanom is our drinking water. We package ice too.</p>
          </div>
          <ul className="pg-glasses">
            <OnShelf id="hanom-water" art={<Glass liquid={LIQUIDS.water} dark from={52} seed={21} />} say="Ask which sizes it comes in." onAsk={onAsk} />
            <OnShelf id="ice" art={<IceBag />} say="Ask which sizes it comes in." onAsk={onAsk} />
          </ul>
        </div>
      </div>
    </section>
  );
}

export function HomePage({ onAsk }: { onAsk: Ask }) {
  return (
    <>
      <Counter onAsk={onAsk} />
      <CoolerShelf onAsk={onAsk} />
      <BottledOnGuam onAsk={onAsk} />
      <section className="pg-call" aria-labelledby="pg-call-title">
        <div className="pg-wrap">
          <h2 id="pg-call-title">Or just call us.</h2>
          <a className="pg-call-number" href={BUSINESS.phoneHref}>
            {BUSINESS.phone}
          </a>
          <p>
            {BUSINESS.street}, {BUSINESS.city}. <Link to="/pepsi-guam/harmon">More about us</Link>
          </p>
        </div>
      </section>
    </>
  );
}
