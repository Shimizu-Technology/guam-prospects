import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Serving, Steel } from "./art";
import { useAsk } from "./ask";
import { ITEMS, packOf, SLUG, WELLS, type WellId } from "./data";
import { place } from "./layout";

interface Served {
  now: number;
  last?: number;
}

/** Kept while the visitor looks around, so Back brings back the same tray. */
let kept: { served: Record<WellId, Served>; picked: WellId | null } = {
  served: { protein: { now: 0 }, vegetable: { now: 0 }, fruit: { now: 0 }, starch: { now: 0 } },
  picked: null,
};

export function Tray() {
  const [state, setState] = useState(kept);
  const [warm, setWarm] = useState(false);
  const ask = useAsk();

  useEffect(() => {
    kept = state;
  }, [state]);

  // The next food in each compartment loads once the first screen is done.
  useEffect(() => {
    const start = () => setWarm(true);
    if (document.readyState === "complete") {
      const timer = window.setTimeout(start, 600);
      return () => window.clearTimeout(timer);
    }
    window.addEventListener("load", start);
    return () => window.removeEventListener("load", start);
  }, []);

  const serve = (id: WellId, index: number) =>
    setState((s) =>
      s.served[id].now === index ? { ...s, picked: id } : { served: { ...s.served, [id]: { now: index, last: s.served[id].now } }, picked: id },
    );

  const picked = WELLS.find((w) => w.id === state.picked);
  const item = picked?.servings[state.served[picked.id].now]!.item;
  // The first tap picks the food in view. The next one changes it.
  const tap = (id: WellId) => {
    const { now } = state.served[id];
    serve(id, state.picked === id ? (now + 1) % WELLS.find((w) => w.id === id)!.servings.length : now);
  };

  return (
    <div className="service">
      <Steel phone="phone" desktop="desktop" className="tray" sizes="100vw" priority>
        <div className="tray-text on-steel" style={place(["phone", "text"], ["desktop", "text"])}>
          <h1>
            One tray, <br />
            one supplier.
          </h1>
          <p>Frozen meats, fresh produce and canned goods for Guam’s kitchens and stores.</p>
        </div>

        {WELLS.map((w) => {
          const { now, last } = state.served[w.id];
          const next = (now + 1) % w.servings.length;
          const isPicked = state.picked === w.id;
          return (
            <button
              key={w.id}
              type="button"
              className="well"
              style={place(["phone", w.id], ["desktop", w.id], [6, 11])}
              data-picked={isPicked || undefined}
              aria-label={isPicked ? `${w.name}: ${w.servings[now]!.short}. Change to ${w.servings[next]!.short}` : `${w.name}: ${w.servings[now]!.short}. Pick`}
              onClick={() => tap(w.id)}
            >
              <Serving
                key={now}
                well={w.id}
                art={w.servings[now]!.art}
                last={last === undefined ? undefined : w.servings[last]!.art}
                next={warm ? w.servings[next]!.art : undefined}
              />
            </button>
          );
        })}
      </Steel>

      <div className="order" style={place(["phone", "text"], ["desktop", "text"])}>
        {/* A name does the same as its picture. Each keeps room for its longest name, so nothing moves when it changes. */}
        <ul className="choices" aria-label="On the tray now">
          {WELLS.map((w) => {
            const { now } = state.served[w.id];
            return (
              <li key={w.id}>
                <button type="button" aria-pressed={state.picked === w.id} onClick={() => tap(w.id)}>
                  {w.servings.map((s, index) => (
                    <span key={s.art} aria-hidden={index !== now} data-now={index === now || undefined}>
                      {s.short}
                    </span>
                  ))}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="slip">
          <div className="slip-name" role="status">
            <strong>{item ? item.name : "Tap a food to ask"}</strong>
            <span>{item ? packOf(item) : "Tap again to change it"}</span>
          </div>
          {item && (
            <button type="button" className="button" onClick={() => ask(item)}>
              Ask<span className="sr-only"> about {item.name}</span>
            </button>
          )}
        </div>
        <p className="see-all">
          <span>Pack sizes here are examples from public supply records.</span>
          <Link to={`/${SLUG}/list`}>See all {ITEMS.length}</Link>
        </p>
      </div>
    </div>
  );
}
