import { useEffect, useRef, useState } from "react";
import { SitePhoto } from "../../kit/SitePhoto";
import { warmPhotos } from "../../kit/warmPhotos";
import { AskButton, type Ask } from "./AskButton";
import { Machine } from "./Counter";
import { DRINKS, EQUIPMENT, product } from "./data";
import { requestFor } from "./ask";
import type { AskRequest } from "./index";
import { ALL_POURS, LENS_SIZES, PICTURES, pourOf, shotsOf, SLUG } from "./pictures";
import { Plate } from "./Plate";
import { Nozzle, PourGlass } from "./Pour";
import { Pack } from "./Shots";
import { useArrowKeys } from "./useArrowKeys";
import { useCounter } from "./useCounter";

/** No order says 7UP came for a fountain, so that is the question. */
const SEVEN_UP = "Do you supply 7UP for a fountain? If so, what pack sizes and prices do you offer?";

/** The glass out front beside the box, pump and CO2 that feed it. */
export function FountainPage({ onAsk, onAskAbout }: { onAsk: Ask; onAskAbout: (r: AskRequest) => void }) {
  const { drink, slot, choose } = useCounter();
  const [moved, setMoved] = useState(false);
  const item = product(drink.productId);
  const here = DRINKS.indexOf(drink);
  const picture = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLUListElement>(null);
  const pick = (to: number) => {
    setMoved(true);
    if (to !== slot) choose(to);
  };
  useArrowKeys(picture, (by) => {
    // From a name that has the focus, the next one along. Otherwise from the drink in the picture.
    const plates = [...(names.current?.querySelectorAll("button") ?? [])];
    const from = plates.findIndex((plate) => plate === document.activeElement);
    if (from < 0) return pick(slot + by);
    const to = (from + by + DRINKS.length) % DRINKS.length;
    plates[to]!.focus({ preventScroll: true });
    pick(slot + to - here);
  });
  useEffect(() => warmPhotos(SLUG, ALL_POURS), []);

  return (
    <>
      <div ref={picture} className="pg-run">
        <div className="pg-panel">
          <div className="pg-wrap">
            <h1 className="pg-title">
              <span>The glass out front.</span> <span>The {drink.bagInBox ? "syrup" : "base"} behind it.</span>
            </h1>
          </div>
        </div>
        <div className="pg-lines">
          <ul ref={names} className="pg-wrap" aria-label="Pick a drink">
            {DRINKS.map((d, i) => {
              const { lens } = pourOf(d);
              return (
                <li key={d.id} data-drink={d.id}>
                  <button type="button" aria-pressed={d === drink} aria-label={d.name} onClick={() => pick(slot + i - here)}>
                    {lens && PICTURES ? <SitePhoto slug={SLUG} name={lens} alt="" sizes={LENS_SIZES} priority /> : <Plate drink={d} />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="pg-cut" data-drawn={PICTURES ? undefined : ""} aria-hidden="true">
          <div className="pg-cut-front">
            <Machine priority />
            {/* All seven stand in the same place, so the one before stays up until the next is ready. */}
            {DRINKS.map((d) => (
              <div key={d.id} className="pg-station" data-on={d === drink || undefined}>
                <span>
                  <Nozzle drink={d} priority={d === drink} />
                </span>
                <PourGlass drink={d} on={d === drink} wait={moved ? 120 : 250} priority={d === drink} />
              </div>
            ))}
          </div>
          <SitePhoto slug={SLUG} name="back-wide" mobileName="back" alt="" sizes="58vw" priority className="pg-cut-back" />
        </div>

        <div className="pg-lip">
          <div className="pg-wrap">
            <div className="pg-chosen">
              <p aria-live="polite">
                <strong>{drink.name}</strong>
                <span>{drink.bagInBox ? "Syrup, 5-gallon bag-in-box" : "Ask how this base is packed."}</span>
              </p>
              <AskButton item={item} onAsk={onAsk} />
            </div>
            <p className="pg-drawn">These come from past orders, so ask what&rsquo;s in now.{PICTURES && " The box, pump and tank are an illustration."}</p>
          </div>
        </div>
      </div>

      <section className="pg-need">
        <div className="pg-wrap pg-need-in">
          <div className="pg-need-gas">
            <div>
              <h2 className="pg-title">CO2 for the fountain.</h2>
              <AskButton item={product("co2")} onAsk={onAsk} words="Ask about CO2" />
            </div>
            {shotsOf(product("co2")).map((shot) => (
              <Pack key={shot.name} shot={shot} sizes="150px" />
            ))}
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
