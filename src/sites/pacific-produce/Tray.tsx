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
  const now = picked ? state.served[picked.id].now : 0;
  const item = picked?.servings[now]!.item;
  const other = picked ? (now + 1) % picked.servings.length : 0;

  return (
    <div className="service">
      <Steel phone="phone" desktop="desktop" className="tray" sizes="100vw" priority early>
        <div className="tray-text on-steel" style={place(["phone", "text"], ["desktop", "text"])}>
          <h1>
            One tray, <br />
            one supplier.
          </h1>
          <p>Frozen meats, fresh produce and canned goods for Guam’s kitchens and stores.</p>
        </div>

        {WELLS.map((w) => {
          const { now: shown, last } = state.served[w.id];
          return (
            <button
              key={w.id}
              type="button"
              className="well"
              style={place(["phone", w.id], ["desktop", w.id], [6, 11])}
              aria-pressed={state.picked === w.id}
              onClick={() => serve(w.id, shown)}
            >
              <span className="well-food">
                <Serving
                  key={shown}
                  well={w.id}
                  art={w.servings[shown]!.art}
                  last={last === undefined ? undefined : w.servings[last]!.art}
                  next={warm ? w.servings[(shown + 1) % w.servings.length]!.art : undefined}
                />
              </span>
              <span className="well-name">{w.servings[shown]!.short}</span>
            </button>
          );
        })}
      </Steel>

      <div className="order" style={place(["phone", "text"], ["desktop", "text"])}>
        <div className="slip">
          <p className="slip-name" role="status">
            <strong>{item ? item.name : "Pick a food to ask"}</strong>
            {item && <span>{packOf(item)}</span>}
          </p>
          {picked && item && (
            <>
              <button type="button" className="button" onClick={() => ask(item)}>
                Ask<span className="sr-only"> about {item.name}</span>
              </button>
              <button type="button" className="swap" onClick={() => serve(picked.id, other)}>
                Show {picked.servings[other]!.short.toLowerCase()} instead
              </button>
            </>
          )}
        </div>
        <p className="see-all">
          <span>Example packs, from public supply records.</span>
          <Link to={`/${SLUG}/list`}>See all {ITEMS.length} foods</Link>
        </p>
      </div>
    </div>
  );
}
