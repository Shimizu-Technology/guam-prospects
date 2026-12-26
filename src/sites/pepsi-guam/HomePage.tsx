import { Link } from "react-router";
import { AskButton, type Ask } from "./AskButton";
import { Counter } from "./Counter";
import { IceBag } from "./art/IceBag";
import { LIQUIDS } from "./art/liquids";
import { Bay, type Spot } from "./art/Packs";
import { Vessel } from "./art/Vessel";
import { BUSINESS, product } from "./data";

const FULL: Spot[] = [{ x: 6 }, { x: 164 }, { x: 322 }];
/** A full row, a gap where one was bought, a short second layer, and two left on top. */
const BAYS: { id: string; kind: "bottle" | "can"; seed: number; spots: Spot[]; back?: number[] }[] = [
  { id: "pepsi-20oz", kind: "bottle", seed: 5, spots: [{ x: 4 }, { x: 160 }, { x: 318, turned: true }] },
  { id: "aw-root-beer-20oz", kind: "bottle", seed: 9, spots: [{ x: 14 }, { x: 310 }], back: [90, 168, 246] },
  { id: "diet-dr-pepper-cans", kind: "can", seed: 12, spots: [...FULL, { x: 8, up: true }, { x: 166, up: true }], back: [94, 252, 330] },
  { id: "hawaiian-punch-cans", kind: "can", seed: 15, spots: [{ x: 6, turned: true }, { x: 162 }, { x: 320 }, { x: 242, up: true }], back: [40, 188, 300] },
];

const UNPACKED = ["gatorade", "baja-blast", "brisk-raspberry", "tropicana-punch"];

/** One lit shelf of a store cooler, with the names where the shelf tags go. */
function CoolerShelf({ onAsk }: { onAsk: Ask }) {
  return (
    <section className="pg-cooler" aria-labelledby="pg-cooler-title">
      <div className="pg-wrap pg-cooler-words">
        <h2 id="pg-cooler-title" className="pg-title">
          And for the cooler.
        </h2>
        <p>Pepsi, Dr&nbsp;Pepper and A&amp;W come in bottles and cans. Mountain Dew, 7UP, Orange and Strawberry Crush and Brisk Lemon come in cans. Ask what&rsquo;s in now.</p>
      </div>
      <ul className="pg-shelfrow">
        <li className="pg-bay-more" aria-hidden="true">
          <Bay kind="bottle" label="pepsi" seed={6} spots={FULL} />
        </li>
        {BAYS.map(({ id, kind, seed, spots, back }) => {
          const item = product(id);
          return (
            <li key={id}>
              <Bay kind={kind} label={item.label!} seed={seed} spots={spots} back={back} />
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
          <Bay kind="can" label="hawaiianPunch" seed={17} spots={[...FULL, { x: 6, up: true }, { x: 164, up: true }]} />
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
                {item.id === "gatorade" && <span>eight flavors, plus Zero</span>}
              </li>
            ))}
          </ul>
        </div>
        <Link className="pg-btn pg-btn-line" to="/pepsi-guam/range">
          Find a drink
        </Link>
      </div>
    </section>
  );
}

function OnShelf({ id, seed, say, onAsk }: { id: string; seed?: number; say: string; onAsk: Ask }) {
  const item = product(id);
  return (
    <li>
      {item.liquid ? <Vessel shape={item.vessel} liquid={LIQUIDS[item.liquid]} dark from={52} seed={seed} /> : <IceBag />}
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
            <h2 className="pg-title">Bottled or packaged on Guam.</h2>
            <p>We hold the 2026 Guam Product Seal for locally bottled and packaged soft drinks, Chamorro Punch, tea and water.</p>
          </div>
          <ul className="pg-glasses">
            <OnShelf id="chamorro-punch" seed={3} say="On our Guam Product Seal. Ask how it comes." onAsk={onAsk} />
            <OnShelf id="chamorro-cha" seed={11} say="Launched in March 2015. Ask if it’s available." onAsk={onAsk} />
          </ul>
        </div>
        <div>
          <div className="pg-harmon-words">
            <h2 className="pg-title">Water and ice.</h2>
            <p>The seal lists locally bottled water and packaged ice too. Hanom is our drinking water.</p>
          </div>
          <ul className="pg-glasses">
            <OnShelf id="hanom-water" seed={21} say="Drinking water. Ask if it’s in, and in which sizes." onAsk={onAsk} />
            <OnShelf id="ice" say="Ask for bag sizes and delivery." onAsk={onAsk} />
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
