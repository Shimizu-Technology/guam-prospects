import { useEffect, useState } from "react";
import { Serving, Steel } from "./art";
import { useAsk } from "./ask";
import { WELLS, type WellId } from "./data";
import { place } from "./layout";

interface Served {
  now: number;
  last?: number;
}

/** Kept while the visitor looks around, so Back brings back the same tray. */
let kept: { served: Record<WellId, Served>; picked: WellId; touched: boolean } = {
  served: { protein: { now: 0 }, vegetable: { now: 0 }, fruit: { now: 0 }, starch: { now: 0 } },
  picked: "protein",
  touched: false,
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
      s.served[id].now === index
        ? { ...s, picked: id }
        : { served: { ...s.served, [id]: { now: index, last: s.served[id].now } }, picked: id, touched: true },
    );

  const well = WELLS.find((w) => w.id === state.picked)!;
  const { item } = well.servings[state.served[well.id].now]!;

  return (
    <Steel phone="phone" desktop="desktop" className="tray" sizes="100vw" priority>
      <div className="tray-text on-steel" style={place(["phone", "text"], ["desktop", "text"])}>
        <h1>
          One tray,
          <br />
          one supplier.
        </h1>
        <p>Frozen meats, fresh produce and canned goods for Guam’s hotels, restaurants and stores.</p>
      </div>

      {WELLS.map((w) => {
        const { now, last } = state.served[w.id];
        const count = w.servings.length;
        const next = (now + 1) % count;
        return (
          <button
            key={w.id}
            type="button"
            className="well"
            style={place(["phone", w.id], ["desktop", w.id], [6, 11])}
            data-picked={state.picked === w.id || undefined}
            aria-label={`${w.name}: ${w.servings[now]!.item.name}. Change to ${w.servings[next]!.item.name}`}
            onClick={() => serve(w.id, next)}
          >
            <Serving
              key={now}
              art={w.servings[now]!.art}
              last={last === undefined ? undefined : w.servings[last]!.art}
              next={warm ? w.servings[next]!.art : undefined}
            />
          </button>
        );
      })}

      <div className="slip-space" style={place(["phone", "slip"], ["desktop", "text"])}>
        <div className="slip">
          <div className="slip-name" role="status">
            <strong>{item.name}</strong>
            <span>{item.pack ?? (state.touched ? "Ask for case sizes" : "Tap the tray to change it")}</span>
          </div>
          <button type="button" className="button" onClick={() => ask(item)}>
            Ask<span className="sr-only"> about {item.name}</span>
          </button>
        </div>
        <ul className="choices" aria-label={`${well.name}, other choices`}>
          {well.servings.map((s, i) => (
            <li key={s.item.id}>
              <button type="button" aria-pressed={i === state.served[well.id].now} onClick={() => serve(well.id, i)}>
                {s.item.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Steel>
  );
}
