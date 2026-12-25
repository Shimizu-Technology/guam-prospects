import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Link } from "react-router";
import { BoxLine, Tank } from "./art/BackRoom";
import { Glass } from "./art/Glass";
import { LIQUIDS } from "./art/liquids";
import { Valve } from "./art/Valve";
import { AskButton, type Ask } from "./AskButton";
import { Blocks } from "./Blocks";
import { Plate } from "./Plate";
import { at, useCounter } from "./useCounter";
import { product, type Drink } from "./data";

const slotStyle = (slot: number, drink: Drink) =>
  ({ "--slot": slot, "--c": drink.color, "--cd": drink.dark }) as CSSProperties;

export function Counter({ onAsk }: { onAsk: Ask }) {
  const { behind, slot, drink, flip, choose } = useCounter();
  const [turned, setTurned] = useState(false);
  const [poured, setPoured] = useState(false);
  const item = product(drink.productId);
  const slots = [-3, -2, -1, 0, 1, 2, 3].map((d) => slot + d);

  // A sideways swipe moves one drink along, like the taps do.
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const onPointerDown = (e: PointerEvent) => {
    swiped.current = false;
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const pick = (to: number) => {
    setPoured(true);
    choose(to);
  };
  const onPointerUp = (e: PointerEvent) => {
    const from = swipe.current;
    swipe.current = null;
    if (!from) return;
    const dx = e.clientX - from.x;
    if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(e.clientY - from.y) * 1.5) return;
    swiped.current = true;
    pick(slot + (dx < 0 ? 1 : -1));
  };
  const tap = (to: number) => {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    if (to !== slot) pick(to);
  };
  const sideOf = (s: number) => (s < slot ? "left" : s > slot ? "right" : undefined);
  const near = (s: number) => {
    const away = Math.abs(s - slot);
    return ["here", "next", "far", "last"][away];
  };

  return (
    <section
      className="pg-counter"
      data-side={behind ? "behind" : "front"}
      data-turned={turned || undefined}
      style={{ "--at": slot, "--c": drink.color, "--cd": drink.dark } as CSSProperties}
      aria-labelledby="pg-counter-title"
    >
      <div className="pg-counter-words">
        <h1 id="pg-counter-title" className="pg-poster">
          {behind ? (
            <>
              <span>Behind</span> <span className="pg-drop">the counter.</span>
            </>
          ) : (
            <>
              <span>Guam&rsquo;s</span> <span>Pepsi</span> <span className="pg-drop">bottler.</span>
            </>
          )}
        </h1>
        <div className="pg-counter-say">
          {behind ? (
            <p>This box and this CO2 feed the nozzle out front. Pick another box to change the drink.</p>
          ) : (
            <>
              <p>Fountain syrup, CO2, cans and bottles, and the drinks we fill in Harmon.</p>
              <p className="pg-too">On Guam, we supply Dr&nbsp;Pepper too.</p>
            </>
          )}
        </div>
      </div>

      <div className="pg-switch">
        <button
          type="button"
          role="switch"
          aria-checked={behind}
          aria-label="Behind the counter"
          onClick={() => {
            setTurned(true);
            flip();
          }}
        >
          <span className="pg-throw" aria-hidden="true" />
          <span>{behind ? "Back out front" : "Go behind the counter"}</span>
        </button>
      </div>

      <div
        className="pg-scene"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipe.current = null)}
      >
        <div className="pg-face pg-front" inert={behind}>
          <div className="pg-steel" />
          <div className="pg-head" />
          <div className="pg-grate" />
          <div className="pg-rail" role="group" aria-label="Choose a nozzle">
            {slots.map((s) => {
              const d = at(s);
              return (
                <div key={s} className="pg-station" data-near={near(s)} data-side={sideOf(s)} style={slotStyle(s, d)}>
                  <Valve className="pg-valve" />
                  <button type="button" className="pg-plate" aria-pressed={s === slot} aria-label={`Pour ${d.name}`} onClick={() => tap(s)}>
                    <Plate drink={d} />
                  </button>
                </div>
              );
            })}
          </div>
          <div className="pg-pour" data-poured={poured || undefined}>
            <Glass key={drink.id} liquid={LIQUIDS[drink.liquid]} pour from={52} />
          </div>
        </div>

        <div className="pg-face pg-behind" inert={!behind}>
          <Blocks />
          <div className="pg-trough" />
          <div className="pg-shelf" />
          <div className="pg-rail" role="group" aria-label="Choose a drink">
            {slots.map((s) => {
              const d = at(s);
              return (
                <button
                  key={s}
                  type="button"
                  className="pg-boxline"
                  data-near={near(s)}
                  data-side={sideOf(s)}
                  aria-pressed={s === slot}
                  aria-label={`${d.name}, ${product(d.productId).detail}`}
                  style={slotStyle(s, d)}
                  onClick={() => tap(s)}
                >
                  <BoxLine color={d.color} dark={d.dark} hose={d.hose} bagInBox={d.bagInBox} chosen={s === slot} />
                  <span className="pg-box-print">
                    <Plate drink={d} />
                  </span>
                  <span className="pg-box-size">
                    {d.bagInBox ? "5-gallon" : "Beverage"} <br />
                    {d.bagInBox ? "bag-in-box" : "base"}
                  </span>
                </button>
              );
            })}
          </div>
          <Tank className="pg-tank" />
        </div>
      </div>

      <div className="pg-lip">
        <div className="pg-wrap pg-lip-in">
          <div className="pg-chosen" aria-live="polite">
            <p>
              <strong>{drink.name}</strong>
              <span>{item.detail}</span>
            </p>
            <AskButton item={item} onAsk={onAsk} />
          </div>
          {behind ? (
            <div className="pg-gas">
              <Tank className="pg-gas-tank" />
              <p>CO2 for fountain systems</p>
              <AskButton item={product("co2")} onAsk={onAsk} line />
            </div>
          ) : (
            <Link className="pg-lip-link" to="/pepsi-guam/range">
              Find a drink
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
