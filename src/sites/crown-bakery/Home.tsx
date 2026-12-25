import { useEffect, useRef, type CSSProperties } from "react";
import { Link } from "react-router";
import { ShopArt } from "./Awning";
import { BreadArt, BreadDefs } from "./BreadArt";
import { DonutWeek } from "./DonutWeek";
import { BASE, CALL, Photo } from "./Frame";
import { artisanShelf, breadCount, loafShelf } from "./menu";
import { clockTime, CLOSES, CUTOFF, longDate, OPENS, orderClockAt, relativeDay, shortDate, weekday, type OrderClock } from "./order-clock";
import site from "./site.json";
import { useShop } from "./state";

function Sentence({ clock, trial }: { clock: OrderClock; trial: boolean }) {
  const day = <strong>{relativeDay(clock.breadDay, clock.today)}.</strong>;
  const time = <span className="cb-time">{clockTime(clock.minutes)}</span>;
  if (trial) {
    return (
      <>
        If you call at {time}, your bread can be ready {day}
      </>
    );
  }
  switch (clock.phase) {
    case "before-open":
      return (
        <>
          It’s {time}. We open at 6. Call by&nbsp;2 and your bread can be ready {day}
        </>
      );
    case "before-cutoff":
      return (
        <>
          It’s {time}. Call by&nbsp;2 and your bread can be ready {day}
        </>
      );
    case "after-cutoff":
      return (
        <>
          It’s {time}. Call now and your bread can be ready {day}
        </>
      );
    case "after-close":
      return (
        <>
          It’s {time}. Call by&nbsp;2 tomorrow and your bread can be ready {day}
        </>
      );
  }
}

const place = (minutes: number) => ((Math.min(CLOSES, Math.max(OPENS, minutes)) - OPENS) / (CLOSES - OPENS)) * 100;

/** The shop's day from 6 to 8, cut at 2 pm. Moving the time changes the light, the sentence and the counter. */
function DayRail() {
  const { now, shown, trial, setTrial } = useShop();
  const rail = useRef<HTMLDivElement>(null);

  // Once the rail is out of sight, go back to the real time so nothing further down is hypothetical.
  useEffect(() => {
    if (trial === null || !rail.current) return;
    const seen = new IntersectionObserver(([entry]) => {
      if (entry && !entry.isIntersecting) setTrial(null);
    });
    seen.observe(rail.current);
    return () => seen.disconnect();
  }, [trial, setTrial]);

  const before = orderClockAt(now.today, OPENS);
  const after = orderClockAt(now.today, CUTOFF);
  const value = Math.min(CLOSES - 5, Math.max(OPENS, shown.minutes));
  const isOpen = now.minutes >= OPENS && now.minutes < CLOSES;
  return (
    <div className="cb-rail" ref={rail} style={{ "--cb-at": `${place(value)}%`, "--cb-now": `${place(now.minutes)}%` } as CSSProperties} data-late={value >= CUTOFF || undefined}>
      <div className="cb-rail-days" aria-hidden="true">
        <span>{value >= CUTOFF ? `Too late for ${weekday(before.breadDay)}` : `Pick up ${weekday(before.breadDay)}`}</span>
        <span>Pick up {weekday(after.breadDay)}</span>
      </div>
      <div className="cb-rail-track">
        <span className="cb-rail-early" />
        <span className="cb-rail-late" />
        <span className="cb-rail-two" />
        {trial !== null && isOpen && <span className="cb-rail-now" />}
        <input
          type="range"
          min={OPENS}
          max={CLOSES - 5}
          step={5}
          value={value}
          aria-label="Try calling at another time today"
          aria-valuetext={`${clockTime(value)}: pickup ${longDate(shown.breadDay)}`}
          onChange={(e) => setTrial(Number(e.target.value))}
        />
        <span className="cb-rail-knob" aria-hidden="true" />
      </div>
      <div className="cb-rail-hours" aria-hidden="true">
        <span>6 am</span>
        <span>2 pm</span>
        <span>8 pm</span>
      </div>
      <p className="cb-rail-help">
        {trial === null ? (
          now.phase === "after-close" ? "The shop opens again at 6 am." : now.phase === "before-cutoff" ? "Calling later? Slide the time." : "Slide the time to see how the day works."
        ) : (
          <button type="button" className="cb-textlink" onClick={() => setTrial(null)}>
            Back to {clockTime(now.minutes)} now
          </button>
        )}
      </p>
    </div>
  );
}

function Shelf({ rows, day }: { rows: typeof loafShelf; day: number }) {
  const { ask } = useShop();
  return (
    <ul className="cb-shelf">
      {rows.map(({ item, short, art }) => (
        <li key={item.id}>
          <button type="button" onClick={() => ask({ kind: "item", item })} aria-label={`${short} ${shortDate(day)}. Earliest pickup is ${longDate(day)}. Ask about it.`}>
            <BreadArt name={art} className="cb-bread" />
            <span className="cb-ledge">
              <span className="cb-ticket">
                <span className="cb-ticket-name">{short}</span>{" "}
                <span className="cb-ticket-day" key={day}>
                  {shortDate(day)}
                </span>
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Home() {
  const { shown, trial, ask, now } = useShop();
  return (
    <>
      <BreadDefs />
      <section className="cb-hero" aria-label="Order bread">
        <div className="cb-wrap cb-hero-grid">
          <h1 className="cb-sentence">
            <Sentence clock={shown} trial={trial !== null} />
          </h1>
          <div className="cb-hero-side">
            <p className="cb-terms">
              That’s pickup on {longDate(shown.breadDay)}, at the shop in Barrigada. Bread orders need a deposit, and the bakery confirms the date.
            </p>
            <a className="cb-button cb-call" href={`tel:${CALL.tel}`}>
              Call {CALL.label}
            </a>
          </div>
          <DayRail />
        </div>
      </section>

      <section className="cb-window on-dark" aria-labelledby="cb-loaves" data-trial={trial !== null || undefined}>
        <div className="cb-wrap">
          <div className="cb-shelf-row">
            <div className="cb-shelf-head">
              <h2 id="cb-loaves">Pick up {weekday(shown.breadDay)}</h2>
              <p>Loaves need an order by 2 pm the day before. Tap one to ask about it.</p>
            </div>
            <Shelf rows={loafShelf} day={shown.breadDay} />
          </div>
          <div className="cb-shelf-row">
            <div className="cb-shelf-head">
              <h2>Pick up {weekday(shown.artisanDay)}</h2>
              <p>Artisan breads ferment and proof longer, so they take two days.</p>
            </div>
            <Shelf rows={artisanShelf} day={shown.artisanDay} />
          </div>
          <p className="cb-window-foot">
            Also on the bread list: burger, hot dog and slider buns, hoagies, French rolls, dinner rolls, pan de sal and ensaymada.{" "}
            <Link to={`${BASE}/breads`}>See all {breadCount} breads</Link>
          </p>
        </div>
      </section>

      <section className="cb-fresh">
        <div className="cb-wrap cb-fresh-grid">
          <Photo name="slices" className="cb-fresh-a" alt="Slices of dark pumpernickel fanned out beside a lighter loaf on a wooden board" sizes="(max-width: 699px) 49vw, 340px" fallback={<BreadArt name="pumpernickel" />} />
          <Photo name="challah" className="cb-fresh-b" alt="Braided challah with sesame on a baking tray" sizes="(max-width: 699px) 38vw, 256px" fallback={<BreadArt name="challah" />} />
          <div className="cb-fresh-text">
            <h2>Order what you’ll serve in two or three days.</h2>
            <p>The bread is baked daily with simple ingredients and no added preservatives. Keep it somewhere cool and dry, and use it within 2 to 3 days.</p>
            <p>The sourdough is naturally leavened with the bakery’s own starter, adopted from San Francisco.</p>
          </div>
        </div>
      </section>

      <DonutWeek today={now.today} />

      <section className="cb-supply">
        <div className="cb-wrap cb-supply-grid">
          <h2>Buying for a restaurant, hotel or store?</h2>
          <div className="cb-supply-text">
            <p>Crown Bakery is a retail and wholesale bakery. Ask how buns and rolls are packed and what a regular order would cost.</p>
            <button type="button" className="cb-button" onClick={() => ask({ kind: "supply" })}>
              Ask about regular orders
            </button>
          </div>
          <div className="cb-supply-art" aria-hidden="true">
            <BreadArt name="pandesal" />
            <BreadArt name="buns" />
          </div>
        </div>
      </section>

      <section className="cb-shop">
        <div className="cb-wrap cb-shop-grid">
          <Photo name="shop" alt="Crown Bakery in Barrigada: a cream two-story building with a green and cream striped awning" sizes="(max-width: 699px) 100vw, 560px" fallback={<ShopArt />} />
          <div>
            <h2>In Barrigada since 1972.</h2>
            <p>
              {site.contact.street}, at the Barrigada <span className="cb-nowrap">Tri-Intersection</span>. {site.contact.landmarks}.
            </p>
            <p>{site.contact.hours}.</p>
            <Link className="cb-textlink" to={`${BASE}/visit`}>
              Phone numbers and directions
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
