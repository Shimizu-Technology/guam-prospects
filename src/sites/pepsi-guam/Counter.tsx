import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { BoxLine, Tank } from "./art/BackRoom";
import { Glass } from "./art/Glass";
import { LIQUIDS } from "./art/liquids";
import { Valve } from "./art/Valve";
import { AskButton, type Ask } from "./AskButton";
import { Blocks } from "./Blocks";
import { Plate } from "./Plate";
import { DRINKS, product, type Drink } from "./data";
import { useArrowKeys } from "./useArrowKeys";
import { at, useCounter } from "./useCounter";
import { useWide } from "./useWide";

const slotStyle = (slot: number, drink: Drink) =>
  ({ "--slot": slot, "--c": drink.color, "--cd": drink.dark }) as CSSProperties;

/**
 * The words for both sides, one over the other, with the other side's out of sight. They keep the taller one's
 * room, so nothing under them moves when the counter turns.
 */
function Sides({ behind, front, back }: { behind: boolean; front: ReactNode; back: ReactNode }) {
  return (
    <span className="pg-sides">
      <span aria-hidden={behind || undefined}>{front}</span>
      <span aria-hidden={!behind || undefined}>{back}</span>
    </span>
  );
}

export function Counter({ onAsk }: { onAsk: Ask }) {
  const { behind, slot, drink, flip, choose } = useCounter();
  const wide = useWide();
  const [turned, setTurned] = useState(false);
  const [poured, setPoured] = useState(false);
  const item = product(drink.productId);
  // Under a glass, Ask has to be plainly about what fills it, not about a cup of it.
  const comesAs = drink.bagInBox ? "Syrup, 5-gallon bag-in-box" : "Beverage base";
  const slots = [-3, -2, -1, 0, 1, 2, 3].map((d) => slot + d);

  const section = useRef<HTMLElement>(null);
  const place = `${DRINKS.indexOf(drink) + 1} of ${DRINKS.length}`;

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
  const step = (by: 1 | -1) => {
    // Focus on a nozzle or a box goes along with the drink, before the old one slides out of reach.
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
  const sideOf = (s: number) => (s < slot ? "left" : s > slot ? "right" : undefined);
  const near = (s: number) => {
    const away = Math.abs(s - slot);
    return ["here", "next", "far", "last"][away];
  };

  const another = <span className="pg-another"> Pick another drink.</span>;
  const turn = (
    <div className="pg-switch">
      <span id="pg-side" className="sr-only">
        {behind ? "You’re behind the counter." : "You’re out front."}
      </span>
      <button
        type="button"
        aria-describedby="pg-side"
        onClick={() => {
          setTurned(true);
          flip();
        }}
      >
        <span className="pg-throw" aria-hidden="true" />
        <Sides behind={behind} front="See the syrup and CO2" back="Back to the glass" />
      </button>
    </div>
  );

  return (
    <section
      ref={section}
      className="pg-counter"
      data-side={behind ? "behind" : "front"}
      data-turned={turned || undefined}
      style={{ "--at": slot, "--c": drink.color, "--cd": drink.dark } as CSSProperties}
      aria-labelledby="pg-counter-title"
    >
      <div className="pg-counter-words">
        <h1 id="pg-counter-title" className="pg-poster">
          <Sides
            behind={behind}
            front={
              <>
                <span>Guam&rsquo;s</span> <span>Pepsi</span> <span className="pg-drop">bottler.</span>
              </>
            }
            back={
              <>
                <span>Behind</span> <span className="pg-drop">the counter.</span>
              </>
            }
          />
        </h1>
        <div className="pg-counter-say">
          <Sides
            behind={behind}
            front={
              <>
                <span className="pg-front-line">Fountain syrup, CO2, cans and bottles, and drinks bottled or packaged on Guam.</span>
                <span className="pg-front-short">Syrup, CO2, cans and bottles.</span>
                <span className="pg-too">Dr&nbsp;Pepper too.</span>
              </>
            }
            back={
              <>
                <Sides behind={!drink.bagInBox} front={<>This box and this CO2 feed the nozzle<span className="pg-another"> out front</span>.{another}</>} back={<>Ask how this base is packed.{another}</>} />
                <small className="pg-drawings">The boxes, hoses and tank are drawings.</small>
              </>
            }
          />
        </div>
      </div>

      {!wide && turn}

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
                  <button type="button" className="pg-plate" data-slot={s} aria-pressed={s === slot} aria-label={`Pour ${d.name}`} onClick={() => tap(s)}>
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
                  data-slot={s}
                  data-near={near(s)}
                  data-side={sideOf(s)}
                  aria-pressed={s === slot}
                  aria-label={`${d.name}, ${d.bagInBox ? "5-gallon bag-in-box" : "beverage base"}`}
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
          <span className="pg-tank-pipe" />
          {/* The CO2 Ask below is the same one, so the keyboard meets it once, after the drink's own */}
          <button
            type="button"
            className="pg-tank"
            tabIndex={-1}
            aria-label="CO2 tank. Ask about CO2"
            onClick={() => {
              if (swiped.current) swiped.current = false;
              else onAsk(product("co2"));
            }}
          >
            <Tank />
          </button>
        </div>

        {([-1, 1] as const).map((by) => (
          <button key={by} type="button" className="pg-step" data-by={by} aria-label={`${by < 0 ? "Previous" : "Next"} drink, ${at(slot + by).name}`} onClick={() => step(by)}>
            {by < 0 ? <ChevronLeft size={30} strokeWidth={3} aria-hidden="true" /> : <ChevronRight size={30} strokeWidth={3} aria-hidden="true" />}
          </button>
        ))}
      </div>

      <div className="pg-lip">
        <div className="pg-wrap pg-lip-in">
          {wide && turn}
          <p className="sr-only" role="status">
            {turned ? (behind ? "Behind the counter" : "Out front") : ""}
          </p>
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
          {behind ? (
            <div className="pg-gas">
              <p>CO2 for fountain systems</p>
              <AskButton item={product("co2")} onAsk={onAsk} line />
            </div>
          ) : (
            <Link className="pg-lip-link" to="/pepsi-guam/range">
              Find a drink <ArrowRight size={22} strokeWidth={2.75} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
