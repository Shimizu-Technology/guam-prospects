import { Fragment } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import { AskButton, type Ask } from "./AskButton";
import { Counter } from "./Counter";
import { IceBag } from "./art/IceBag";
import { LIQUIDS } from "./art/liquids";
import { Vessel } from "./art/Vessel";
import { askIfIn, BUSINESS, packOf, product } from "./data";
import { shotsOf } from "./pictures";
import { Pack } from "./Shots";

/** What stands on the shelf, left to right: three bottles, then three cans. */
const BAYS = ["pepsi-20oz", "dr-pepper-20oz", "aw-root-beer-20oz", "diet-dr-pepper-cans", "brisk-lemon-cans", "hawaiian-punch-cans"];
const UNPACKED = ["gatorade", "baja-blast", "brisk-raspberry", "tropicana-punch"];

/** One facing of a drink: a row at the front of the shelf, the same drink behind it, and cans two high. */
function Facing({ id }: { id: string }) {
  const shot = shotsOf(product(id))[0];
  if (!shot) return null;
  const row = (back: boolean, up: boolean) => (
    <span key={`${back}${up}`} className="pg-facing-row" data-back={back || undefined} data-up={up || undefined}>
      {(back ? [0, 1] : [0, 1, 2]).map((n) => (
        <Pack key={n} shot={shot} sizes="(min-width: 1024px) 80px, (min-width: 600px) 90px, 17vw" />
      ))}
    </span>
  );
  const levels = shot.form === "can" ? [true, false] : [false];
  return (
    <div className="pg-facing" aria-hidden="true">
      {[true, false].flatMap((back) => levels.map((up) => row(back, up)))}
    </div>
  );
}

/** One lit cooler, with a tag in the strip under each drink. */
function CoolerShelf({ onAsk }: { onAsk: Ask }) {
  return (
    <section className="pg-cooler" aria-labelledby="pg-cooler-title">
      <div className="pg-wrap pg-cooler-words">
        <h2 id="pg-cooler-title" className="pg-title">
          And for the cooler.
        </h2>
        <p>This shelf comes from past orders, so ask what&rsquo;s in now. Pepsi, Dr&nbsp;Pepper, A&amp;W, Mountain Dew, 7UP, and Orange and Strawberry Crush have come in cans too.</p>
      </div>
      <ul className="pg-shelfrow">
        {BAYS.map(product).map((item) => {
          const { size, count } = packOf(item);
          return (
            <li key={item.id}>
              <Facing id={item.id} />
              <div className="pg-edge">
                <div className="pg-tag">
                  <strong>{item.name}</strong>
                  <p>
                    <span>{size},</span>{" "}
                    <span>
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
                  <AskButton item={item} onAsk={onAsk} line />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="pg-wrap pg-cooler-more">
        <h3>Sizes on request</h3>
        <ul>
          {UNPACKED.map(product).map((item) => (
            <li key={item.id}>
              <div className="pg-stand" aria-hidden="true">
                {(item.id === "gatorade" ? shotsOf(item).filter((_, i) => [1, 0, 3].includes(i)) : shotsOf(item)).map((shot) => (
                  <Pack key={shot.name} shot={shot} />
                ))}
              </div>
              <p>
                <strong>{item.name}</strong>
                {item.id === "gatorade" && <span>Eight flavors, plus Zero</span>}
              </p>
              <AskButton item={item} onAsk={onAsk} line />
            </li>
          ))}
        </ul>
        <Link className="pg-btn pg-btn-line" to="/pepsi-guam/range">
          See all drinks
        </Link>
      </div>
    </section>
  );
}

function OnShelf({ id, seed, say, onAsk }: { id: string; seed?: number; say?: string; onAsk: Ask }) {
  const item = product(id);
  const [shot] = shotsOf(item);
  return (
    <li>
      <div className="pg-stand" aria-hidden="true">
        {shot ? <Pack shot={shot} sizes="(min-width: 700px) 240px, 150px" /> : item.art === "ice" ? <IceBag /> : <Vessel shape={item.vessel} liquid={LIQUIDS[item.liquid!]} from={52} seed={seed} />}
      </div>
      <div>
        <h3>{item.name}</h3>
        {say && <p>{say}</p>}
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
            <p>Chamorro Punch is on our March 2026 Guam Product Seal listing, along with locally bottled or packaged soft drinks, tea and water.</p>
          </div>
          <ul className="pg-glasses">
            <OnShelf id="chamorro-punch" seed={3} onAsk={onAsk} />
            <OnShelf id="chamorro-cha" seed={11} say="Launched in March 2015. Ask if it’s in." onAsk={onAsk} />
          </ul>
        </div>
        <div>
          <div className="pg-harmon-words">
            <h2 className="pg-title">Water and ice.</h2>
            <p>Packaged ice and locally bottled water, both on our January 2026 Guam Product Seal listing. We&rsquo;ve supplied Hanom water too.</p>
          </div>
          <ul className="pg-glasses">
            <OnShelf id="drinking-water" seed={21} onAsk={onAsk} />
            <OnShelf id="ice" onAsk={onAsk} />
          </ul>
        </div>
      </div>
    </section>
  );
}

export function HomePage({ onAsk }: { onAsk: Ask }) {
  // The syrup and CO2 used to be the other side of this counter. A link to that side opens the page that shows them.
  const [params] = useSearchParams();
  if (params.get("side") === "behind") return <Navigate replace to={`/pepsi-guam/fountain${params.has("drink") ? `?drink=${encodeURIComponent(params.get("drink")!)}` : ""}`} />;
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
            <Link to="/pepsi-guam/harmon">More about us</Link>
          </p>
        </div>
      </section>
    </>
  );
}
