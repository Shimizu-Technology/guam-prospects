import { Link } from "react-router";
import { AskButton, type Ask } from "./AskButton";
import { Counter } from "./Counter";
import { Glass } from "./art/Glass";
import { LIQUIDS } from "./art/liquids";
import { Bay } from "./art/Packs";
import { BUSINESS, product } from "./data";

const BAYS = [
  ["pepsi-20oz", <Bay key="a" kind="bottle" liquid={LIQUIDS.cola} cap="pepsi" seed={5} />],
  ["aw-root-beer-20oz", <Bay key="b" kind="bottle" liquid={LIQUIDS.rootBeer} cap="rootBeer" seed={9} />],
  ["diet-dr-pepper-cans", <Bay key="c" kind="can" metal="diet" seed={12} />],
  ["hawaiian-punch-cans", <Bay key="d" kind="can" metal="punch" seed={15} />],
] as const;

/** One lit shelf of a store cooler, with the names where the shelf tags go. */
function CoolerShelf({ onAsk }: { onAsk: Ask }) {
  return (
    <section className="pg-cooler" aria-labelledby="pg-cooler-title">
      <div className="pg-wrap pg-cooler-words">
        <h2 id="pg-cooler-title" className="pg-title">
          And for the cooler.
        </h2>
        <p>
          Bottles and cans by the box. Gatorade in seven flavors, Mountain Dew Baja Blast, Lipton Brisk Raspberry Tea and
          Tropicana Fruit Punch too.
        </p>
      </div>
      <ul className="pg-shelfrow">
        <li className="pg-bay-more" aria-hidden="true">
          <Bay kind="bottle" liquid={LIQUIDS.cola} cap="pepsi" seed={6} />
        </li>
        {BAYS.map(([id, art]) => {
          const item = product(id);
          return (
            <li key={id}>
              {art}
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
          <Bay kind="can" metal="punch" seed={17} />
        </li>
      </ul>
      <div className="pg-wrap pg-cooler-more">
        <Link className="pg-more" to="/pepsi-guam/range">
          Look up a drink
        </Link>
      </div>
    </section>
  );
}

const HARMON = [
  { id: "chamorro-punch", art: <Glass liquid={LIQUIDS.punch} dark from={52} seed={3} />, say: "Our own punch, bottled here." },
  { id: "chamorro-cha", art: <Glass liquid={LIQUIDS.tea} dark from={52} seed={11} />, say: "We brought it out in March 2015, in time for Mes Chamorro." },
  { id: "hanom-water", art: <Glass liquid={LIQUIDS.water} dark from={52} seed={21} />, say: "Drinking water, bottled here." },
  { id: "ice", art: <Glass liquid={LIQUIDS.water} fill="ice" dark from={52} seed={31} />, say: "We bag ice too." },
] as const;

function FilledInHarmon({ onAsk }: { onAsk: Ask }) {
  return (
    <section className="pg-harmon" aria-labelledby="pg-harmon-title">
      <div className="pg-wrap pg-harmon-words">
        <h2 id="pg-harmon-title" className="pg-title">
          Filled in Harmon.
        </h2>
        <p>We hold the 2026 Guam Product Seal for our locally bottled soft drinks, Chamorro Punch, tea and water.</p>
      </div>
      <ul className="pg-wrap pg-glasses">
        {HARMON.map(({ id, art, say }) => {
          const item = product(id);
          return (
            <li key={id}>
              {art}
              <div>
                <h3>{item.name}</h3>
                <p>{say}</p>
                <AskButton item={item} onAsk={onAsk} line />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function HomePage({ onAsk }: { onAsk: Ask }) {
  return (
    <>
      <Counter onAsk={onAsk} />
      <CoolerShelf onAsk={onAsk} />
      <FilledInHarmon onAsk={onAsk} />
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
