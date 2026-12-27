import { Fragment, type CSSProperties } from "react";
import { Link } from "react-router";
import { AskButton, type Ask } from "./AskButton";
import { Counter } from "./Counter";
import { IceBag } from "./art/IceBag";
import { LIQUIDS } from "./art/liquids";
import { Bay } from "./art/Packs";
import { Vessel } from "./art/Vessel";
import { askIfIn, BUSINESS, packOf, product } from "./data";
import { LABELS } from "./art/labels";
import { useWide } from "./useWide";

/** What stands on the shelf, left to right. */
const BAYS: { id: string; kind: "bottle" | "can" }[] = [
  { id: "pepsi-20oz", kind: "bottle" },
  { id: "dr-pepper-20oz", kind: "bottle" },
  { id: "aw-root-beer-20oz", kind: "bottle" },
  { id: "diet-dr-pepper-cans", kind: "can" },
  { id: "brisk-lemon-cans", kind: "can" },
  { id: "hawaiian-punch-cans", kind: "can" },
];

const UNPACKED = ["gatorade", "baja-blast", "brisk-raspberry", "tropicana-punch"];

/** One lit shelf of a store cooler, with a tag in the strip under each drink. */
function CoolerShelf({ onAsk }: { onAsk: Ask }) {
  const across = useWide() ? 2 : 3;
  return (
    <section className="pg-cooler" aria-labelledby="pg-cooler-title">
      <div className="pg-wrap pg-cooler-words">
        <h2 id="pg-cooler-title" className="pg-title">
          And for the cooler.
        </h2>
        <p>This shelf comes from past orders, so ask what&rsquo;s in now. Pepsi, Dr&nbsp;Pepper, A&amp;W, Mountain Dew, 7UP, and Orange and Strawberry Crush have come in cans too.</p>
      </div>
      <ul className="pg-shelfrow">
        <li className="pg-bay-more" aria-hidden="true">
          <Bay kind="bottle" label="pepsi" seed={6} across={2} />
          <div className="pg-edge" />
        </li>
        {BAYS.map(({ id, kind }, i) => {
          const item = product(id);
          const { size, count } = packOf(item);
          return (
            <li key={id}>
              <Bay kind={kind} label={item.label!} seed={5 + i * 3} across={across} />
              <div className="pg-edge">
                <div className="pg-tag" style={{ "--c": LABELS[item.label!].color } as CSSProperties}>
                  <strong>{item.name}</strong>
                  <p>
                    <span>{size},</span> <span>
                      {/* Safari breaks "12-packs" at its hyphen */}
                      {count?.split(" ").map((word, n) => (
                        <Fragment key={word}>
                          {n > 0 && " "}
                          <span className="pg-whole">{word}</span>
                        </Fragment>
                      ))}
                    </span>
                    {item.older && <small>{askIfIn(item)}</small>}
                  </p>
                  <AskButton item={item} onAsk={onAsk} />
                </div>
              </div>
            </li>
          );
        })}
        <li className="pg-bay-more" aria-hidden="true">
          <Bay kind="can" label="hawaiianPunch" seed={17} across={2} />
          <div className="pg-edge" />
        </li>
      </ul>
      <div className="pg-wrap pg-cooler-more">
        <div>
          <h3>Sizes on request</h3>
          <ul>
            {UNPACKED.map(product).map((item) => (
              <li key={item.id}>
                <Vessel shape={item.vessel} liquid={LIQUIDS[item.liquid!]} from={52} lite />
                <p>
                  <strong>{item.name}</strong>
                  {item.id === "gatorade" && <span>Six flavors, plus Zero</span>}
                </p>
                <AskButton item={item} onAsk={onAsk} line />
              </li>
            ))}
          </ul>
        </div>
        <Link className="pg-btn pg-btn-line" to="/pepsi-guam/range">
          See all drinks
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
            <h2 className="pg-title">Local drinks.</h2>
            <p>Soft drinks, Chamorro Punch, tea and water, bottled or packaged on Guam. They&rsquo;re on our March 2026 Guam Product Seal listing.</p>
          </div>
          <ul className="pg-glasses">
            <OnShelf id="chamorro-punch" seed={3} say="Sizes on request." onAsk={onAsk} />
            <OnShelf id="chamorro-cha" seed={11} say="Launched in March 2015. Ask if it’s in." onAsk={onAsk} />
          </ul>
        </div>
        <div>
          <div className="pg-harmon-words">
            <h2 className="pg-title">Water and ice.</h2>
            <p>Packaged ice and locally bottled water, both on our January 2026 Guam Product Seal listing. We&rsquo;ve supplied Hanom water too.</p>
          </div>
          <ul className="pg-glasses">
            <OnShelf id="drinking-water" seed={21} say="Brands and sizes on request." onAsk={onAsk} />
            <OnShelf id="ice" say="Bag sizes on request." onAsk={onAsk} />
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
