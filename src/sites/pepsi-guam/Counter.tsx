import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Link } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { warmPhotos } from "../../kit/warmPhotos";
import { AskButton, type Ask } from "./AskButton";
import { DRINKS, product } from "./data";
import { ALL_POURS, SLUG } from "./pictures";
import { Nozzle, PourGlass } from "./Pour";
import { useArrowKeys } from "./useArrowKeys";
import { at, useCounter } from "./useCounter";

/** The steel the nozzles hang from, what's behind them, and the drip tray. */
export function Machine({ priority = false }: { priority?: boolean }) {
  return (
    <>
      <SitePhoto slug={SLUG} name="splash" alt="" priority={priority} className="pg-splash" />
      <SitePhoto slug={SLUG} name="hood" mobileName="hood-phone" alt="" priority={priority} className="pg-hood" />
      <SitePhoto slug={SLUG} name="tray" mobileName="tray-phone" alt="" priority={priority} className="pg-tray" />
    </>
  );
}

export function Counter({ onAsk }: { onAsk: Ask }) {
  const { slot, drink, choose } = useCounter();
  const [moved, setMoved] = useState(false);
  const item = product(drink.productId);
  // Under a glass, Ask has to be plainly about what fills it, not about a cup of it.
  const comesAs = drink.bagInBox ? "Syrup, 5-gallon bag-in-box" : "Beverage base";
  const slots = [-3, -2, -1, 0, 1, 2, 3].map((d) => slot + d);
  const section = useRef<HTMLElement>(null);
  const place = `${DRINKS.indexOf(drink) + 1} of ${DRINKS.length}`;
  useEffect(() => warmPhotos(SLUG, ALL_POURS), []);

  // A sideways swipe moves one drink along, like the taps do.
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const pick = (to: number) => {
    setMoved(true);
    choose(to);
  };
  const step = (by: 1 | -1) => {
    // Focus on a nozzle goes along with the drink, before the old one slides out of reach.
    const focus = document.activeElement;
    if (focus instanceof HTMLElement && focus.dataset.slot) {
      focus.closest(".pg-rail")?.querySelector<HTMLElement>(`[data-slot="${slot + by}"]`)?.focus({ preventScroll: true });
    }
    pick(slot + by);
  };
  useArrowKeys(section, step);
  const onPointerUp = (e: PointerEvent) => {
    const from = swipe.current;
    swipe.current = null;
    if (!from) return;
    const dx = e.clientX - from.x;
    if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(e.clientY - from.y) * 1.5) return;
    // Holds off the click that ends this swipe, and only that one. A swipe over the glass ends in none.
    swiped.current = true;
    window.setTimeout(() => (swiped.current = false), 0);
    step(dx < 0 ? 1 : -1);
  };
  const tap = (to: number) => {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    if (to !== slot) pick(to);
  };

  return (
    <section ref={section} className="pg-counter" aria-labelledby="pg-counter-title">
      <div className="pg-panel">
        <div className="pg-wrap">
          <h1 id="pg-counter-title" className="pg-poster">
            Guam&rsquo;s Pepsi bottler.
          </h1>
          <p>
            <span className="pg-say-long">Fountain syrup, CO2, cans and bottles, and drinks bottled or packaged on Guam.</span>
            <span className="pg-say-short">Syrup, CO2, cans and bottles.</span>
          </p>
        </div>
      </div>

      <div
        className="pg-scene"
        onPointerDown={(e) => {
          swiped.current = false;
          swipe.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipe.current = null)}
      >
        <Machine priority />
        <div className="pg-rail" role="group" aria-label="Choose a nozzle" style={{ "--at": slot } as CSSProperties}>
          {slots.map((s) => {
            const d = at(s);
            const away = Math.abs(s - slot);
            return (
              <div key={s} className="pg-station" data-near={["here", "next", "far", "far"][away]} style={{ "--slot": s } as CSSProperties}>
                <button type="button" data-slot={s} aria-pressed={s === slot} aria-label={`Pour ${d.name}`} onClick={() => tap(s)}>
                  <Nozzle drink={d} priority={away < 2} />
                </button>
                <PourGlass drink={d} on={s === slot} wait={moved ? 330 : 250} priority={away === 0} />
              </div>
            );
          })}
        </div>
        {([-1, 1] as const).map((by) => (
          <button key={by} type="button" className="pg-step" data-by={by} aria-label={`${by < 0 ? "Previous" : "Next"} drink, ${at(slot + by).name}`} onClick={() => step(by)}>
            {by < 0 ? <ChevronLeft size={30} strokeWidth={2.75} aria-hidden="true" /> : <ChevronRight size={30} strokeWidth={2.75} aria-hidden="true" />}
          </button>
        ))}
      </div>

      <div className="pg-lip">
        <div className="pg-wrap pg-lip-in">
          <div className="pg-chosen" aria-live="polite">
            <p>
              <span>
                <strong>{drink.name}</strong>
                <b aria-hidden="true">{place}</b>
              </span>
              <span className="sr-only">. Drink {place}. </span>
              <span>{comesAs}</span>
            </p>
            <AskButton item={item} onAsk={onAsk} />
          </div>
          <Link className="pg-lip-link" to="/pepsi-guam/range">
            Find a drink <ArrowRight size={22} strokeWidth={2.75} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
