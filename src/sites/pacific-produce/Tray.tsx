import { Fragment, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Serving, Steel } from "./art";
import { useAsk } from "./ask";
import { ITEMS, packOf, shownCooked, SLUG, SOURCE, WELLS, type WellId } from "./data";
import { place } from "./layout";

interface Served {
  now: number;
  last?: number;
}

/** Kept while the visitor looks around, so Back brings back the same tray. The first food is picked to start with, so the card is never empty. */
let kept: { served: Record<WellId, Served>; picked: WellId } = {
  served: { protein: { now: 0 }, vegetable: { now: 0 }, fruit: { now: 0 }, starch: { now: 0 } },
  picked: "protein",
};

/** On a phone held sideways the card can be off the screen. It's only brought in when none of it shows, and never so far that the food they tapped leaves. */
function showCard(card: HTMLElement | null) {
  const food = card?.previousElementSibling?.getBoundingClientRect();
  if (!card || !food) return;
  const { top, bottom } = card.getBoundingClientRect();
  const height = window.innerHeight;
  if (top < height - 8 && bottom > 8) return;
  const by = top > 0 ? Math.min(bottom - height + 12, Math.max(0, food.top - 8)) : Math.max(top - 12, Math.min(0, food.bottom - height + 8));
  window.scrollBy({ top: by, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

export function Tray() {
  const [state, setState] = useState(kept);
  const [warm, setWarm] = useState(false);
  const [touched, setTouched] = useState(false);
  const ask = useAsk();
  const card = useRef<HTMLDivElement>(null);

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

  const serve = (id: WellId, index: number) => {
    setTouched(true);
    setState((s) =>
      s.served[id].now === index ? { ...s, picked: id } : { served: { ...s.served, [id]: { now: index, last: s.served[id].now } }, picked: id },
    );
    requestAnimationFrame(() => showCard(card.current));
  };

  const picked = WELLS.find((w) => w.id === state.picked)!;
  const now = state.served[picked.id].now;
  const item = picked.servings[now]!.item;
  const other = (now + 1) % picked.servings.length;
  const text = place(["phone", "text"], ["desktop", "text"]);

  return (
    <div className="service">
      <Steel phone="phone" desktop="desktop" className="tray" sizes="100vw" priority turns="early">
        <div className="tray-text on-steel" style={text}>
          <h1>
            One tray, <br />
            one supplier.
          </h1>
          <p>Meats, produce and canned goods for Guam’s kitchens and stores.</p>
        </div>
        <p className="cue" style={text}>
          Pick a food to ask about
        </p>

        {WELLS.map((w, i) => {
          const { now: shown, last } = state.served[w.id];
          return (
            <Fragment key={w.id}>
              <button
                type="button"
                className="well"
                style={{ ...place(["phone", w.id], ["desktop", w.id], [6, 11]), zIndex: WELLS.length - i }}
                aria-pressed={picked === w}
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
              {/* Right after its food, so Ask is the next stop on a keyboard. It always sits in the same place. */}
              {picked === w && (
                <div ref={card} className="slip" style={text}>
                  <p className="slip-name">
                    <strong>{item.name}</strong>
                    <span>
                      {packOf(item)}
                      {shownCooked(item) && (
                        <i>
                          <u> · </u>
                          {shownCooked(item)}
                        </i>
                      )}
                    </span>
                  </p>
                  <button type="button" className="button" onClick={() => ask({ item })}>
                    Ask
                  </button>
                  <button type="button" className="swap" onClick={() => serve(w.id, other)}>
                    {/* Both names hold the space, so the button is the same size either way. */}
                    {w.servings.map((s, n) => (
                      <span key={s.art} aria-hidden={n !== other || undefined} className={n === other ? undefined : "is-other"}>
                        Show {s.short.toLowerCase()}
                      </span>
                    ))}
                  </button>
                </div>
              )}
            </Fragment>
          );
        })}
      </Steel>
      <p className="sr-only" role="status">
        {touched && `${item.name}. ${packOf(item)}`}
      </p>
      {/* Pressed into the steel, and said here on the smallest phones. */}
      <p className="stamped">
        Harmon Industrial Park, Guam. <br />
        More than 55 years.
      </p>
      <p className="see-all">
        <span>{SOURCE}</span>
        <Link to={`/${SLUG}/list`}>See all {ITEMS.length} foods</Link>
      </p>
    </div>
  );
}
