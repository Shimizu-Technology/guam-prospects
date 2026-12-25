import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { Link } from "react-router";
import { BreadArt } from "./BreadArt";
import { WeekStrip } from "./DonutWeek";
import { BASE, CALL, Photo } from "./Frame";
import { artisanShelf, everydayShelf, kitchenBreads, pages } from "./menu";
import { CakeTop } from "./Pages";
import { artisan, breadTicket, dayName, opening, sliderDay, sliderSides, sliderStart, tryAt, type Ticket } from "./opening";
import { clockTime, CLOSES, CUTOFF, doors, OPENS } from "./order-clock";
import site from "./site.json";
import { useShop } from "./state";

/** How far along the day a time is, 0 at 6 am and 1 at 8 pm. */
const along = (minutes: number) => (Math.min(CLOSES, Math.max(OPENS, minutes)) - OPENS) / (CLOSES - OPENS);

/**
 * One shop day from 6 to 8, cut at 2 pm. It opens on today with the thumb at the real time, and
 * covers only times still to come. Moving it changes the light, the sentence and the shelves.
 */
function DayRail() {
  const { now, shown, trial, setTrial } = useShop();
  const day = trial?.day ?? sliderDay(now);
  const start = sliderStart(now, day);
  const value = trial?.minutes ?? start;
  const today = day === now.today;
  const late = value > CUTOFF;
  const [before, after] = sliderSides(day);
  const [says, when] = late ? after : before;

  function slide(raw: number) {
    // It moves in fives, except that it can always rest on this very minute.
    const next = Math.min(CLOSES - 5, Math.max(start, (raw < value ? Math.floor(raw / 5) : Math.ceil(raw / 5)) * 5));
    if (today && next <= start) setTrial(null);
    else setTrial({ day, minutes: next });
  }

  return (
    <div className="cb-rail" style={{ "--cb-at": along(value), "--cb-from": along(start) } as CSSProperties} data-late={late || undefined}>
      <div className="cb-rail-top">
        <p>{today ? "Order today, with a deposit" : `Order ${dayName(day, now.today)}, with a deposit`}</p>
        {trial ? (
          <button type="button" className="cb-textlink" onClick={() => setTrial(null)}>
            Back to now
          </button>
        ) : (
          today && (
            <button type="button" className="cb-textlink" onClick={() => setTrial({ day: now.today + 1, minutes: 10 * 60 })}>
              See tomorrow
            </button>
          )
        )}
      </div>
      <div className="cb-rail-days" aria-hidden="true">
        {[before, after].map(([label, answer]) => (
          <p key={label}>
            {label} <strong>{answer}</strong>
          </p>
        ))}
      </div>
      <div className="cb-rail-track">
        <span className="cb-rail-bar" />
        <span className="cb-rail-thumb" aria-hidden="true">
          {clockTime(value)}
        </span>
        <span className="cb-rail-two" />
        <input
          type="range"
          min={start}
          max={CLOSES}
          step={1}
          value={value}
          aria-label={`Time you order ${dayName(day, now.today)}`}
          aria-valuetext={`${clockTime(value)}. ${says} ${when}`}
          onChange={(e) => slide(Number(e.target.value))}
        />
      </div>
      <div className="cb-rail-hours" aria-hidden="true">
        <span>6 am</span>
        <span>2 pm cutoff</span>
        <span>8 pm</span>
      </div>
      <p className="cb-sr" role="status">
        {trial && shown !== now ? `${says} ${when}` : ""}
      </p>
    </div>
  );
}

/** The chosen time holds from the slider to the end of the shelves; past that, everything is live again. */
function useTrialZone(zone: RefObject<HTMLDivElement | null>) {
  const { trial, setTrial } = useShop();
  const trying = trial !== null;
  useEffect(() => {
    if (!trying || !zone.current) return;
    const seen = new IntersectionObserver(([entry]) => {
      if (entry && !entry.isIntersecting) setTrial(null);
    });
    seen.observe(zone.current);
    return () => seen.disconnect();
  }, [trying, setTrial, zone]);
}

function Shelf({ rows, ticket: [day, condition] }: { rows: typeof everydayShelf; ticket: Ticket }) {
  const { ask } = useShop();
  return (
    <ul className="cb-shelf">
      {rows.map(({ item, short, art }) => (
        <li key={item.id}>
          <button type="button" onClick={() => ask({ kind: "item", item })}>
            <BreadArt name={art} className="cb-bread" />
            <span className="cb-ledge">
              <span className="cb-ticket">
                <span className="cb-ticket-name">{short}</span>{" "}
                <span className="cb-ticket-day" key={day + condition}>
                  {day} <small>{condition}</small>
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
  const { shown, trial, setTrial, ask, now } = useShop();
  const zone = useRef<HTMLDivElement>(null);
  useTrialZone(zone);
  const says = trial === null ? opening(now) : tryAt(now, shown);
  const shut = doors(now) === "closed" && now.minutes >= CLOSES;
  return (
    <>
      <div ref={zone}>
        <section className="cb-hero" aria-label="Bread today and tomorrow">
          <div className="cb-wrap cb-hero-grid">
            <div className="cb-counter">
              <Photo name="challah" alt="Braided challah with sesame on a baking tray" sizes="(max-width: 999px) 49vw, 440px" priority fallback={<BreadArt name="pullman" eager />} />
              <Photo name="slices" alt="Slices of dark pumpernickel fanned out beside a lighter loaf on a wooden board" sizes="(max-width: 999px) 49vw, 440px" priority fallback={<BreadArt name="buns" eager />} />
            </div>
            <div className="cb-hero-text">
              <h1 className="cb-sentence">
                <span className="cb-kicker">{says.kicker}</span> {says.headline}
              </h1>
              <p className="cb-terms">{says.line}</p>
              {says.action === "call" ? (
                <a className="cb-button cb-call" href={`tel:${CALL.tel}`}>
                  Call {CALL.label}
                </a>
              ) : (
                <Link className="cb-button cb-call" to={`${BASE}/breads`}>
                  See the breads
                </Link>
              )}
            </div>
            <DayRail />
          </div>
        </section>

        <section className="cb-window on-dark" aria-labelledby="cb-loaves" data-trial={trial !== null || undefined}>
          {trial !== null && (
            <div className="cb-trying">
              <div className="cb-wrap">
                <span>{says.kicker}</span>
                <button type="button" className="cb-textlink" onClick={() => setTrial(null)}>
                  Back to now
                </button>
              </div>
            </div>
          )}
          <div className="cb-wrap">
            <div className="cb-shelf-row">
              <div className="cb-shelf-head">
                <h2 id="cb-loaves">Order by 2 for the next day</h2>
                <p>Most breads are in the shop too, but some are baked in small numbers. An order with a deposit guarantees your bread.</p>
              </div>
              <Shelf rows={everydayShelf} ticket={breadTicket(now, shown)} />
            </div>
            <div className="cb-shelf-row">
              <div className="cb-shelf-head">
                <h2>Artisan takes two days</h2>
                <p>These four ferment and proof longer. {artisan(now, shown).line}</p>
              </div>
              <Shelf rows={artisanShelf} ticket={artisan(now, shown).ticket} />
            </div>
            <p className="cb-window-foot">
              The sourdough is naturally leavened with the bakery’s own starter, adopted from San Francisco.{" "}
              <Link to={`${BASE}/breads`}>See all {pages.breads.items.length} breads</Link>
            </p>
          </div>
        </section>
      </div>

      <section className="cb-box">
        <div className="cb-wrap cb-box-grid">
          <Photo later name="donuts" alt="Donuts in Crown Bakery’s green and white striped box" sizes="(max-width: 699px) 100vw, 600px" fallback={<BreadArt name="donut" />} />
          <div>
            <h2>Two donuts have their own days.</h2>
            <p>Maple bacon is made on Sunday and Wednesday, ube on Tuesday and Thursday.</p>
            <Link className="cb-textlink" to={`${BASE}/donuts`}>
              See all {pages.donuts.items.length} donuts
            </Link>
          </div>
        </div>
        <WeekStrip now={now} />
      </section>

      <section className="cb-cake-today">
        <div className="cb-wrap cb-cake-grid">
          <div>
            <h2>Need a cake {shut ? "tomorrow" : "today"}?</h2>
            <p>Most flavors are in the shop as 9-inch rounds, enough for 8 to 12 people. Pick one out and they can write on it.</p>
            <Link className="cb-button" to={`${BASE}/cakes`}>
              See the cakes
            </Link>
          </div>
          <Photo later name="haupia" alt="Haupia Sunrise cake covered in coconut, with its name piped on top, surrounded by coconuts, mangoes and guava" sizes="(max-width: 699px) 100vw, 460px" fallback={<CakeTop w={9} h={9} round />} />
        </div>
      </section>

      <section className="cb-kitchen">
        <div className="cb-wrap cb-kitchen-grid">
          <div>
            <h2>Bread for a kitchen</h2>
            <p>Crown Bakery is a wholesale bakery as well as a shop. The bread has no added preservatives, so use it within 2 to 3 days, or refrigerate or freeze it to keep it longer.</p>
            <button type="button" className="cb-button" onClick={() => ask({ kind: "supply" })}>
              Ask about regular orders
            </button>
          </div>
          <ul>
            {kitchenBreads.map(({ item, label }) => (
              <li key={item.id}>
                <button type="button" onClick={() => ask({ kind: "item", item })}>
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="cb-shop">
        <div className="cb-wrap cb-shop-grid">
          <h2>In Barrigada since 1972.</h2>
          <div>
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
