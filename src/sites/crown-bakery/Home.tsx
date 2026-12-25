import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { Link } from "react-router";
import { ShopArt } from "./Awning";
import { BreadArt } from "./BreadArt";
import { WeekStrip } from "./DonutWeek";
import { BASE, CALL, Photo } from "./Frame";
import { artisanShelf, everydayShelf, kitchenBreads, pages } from "./menu";
import { CakeTop } from "./Pages";
import { opening, sliderDay, sliderStart, tryAt } from "./opening";
import { clockTime, CLOSES, CUTOFF, doors, holidayOn, longDate, OPENS, orderClockAt, shortDate, weekday } from "./order-clock";
import site from "./site.json";
import { useShop } from "./state";

const place = (minutes: number) => ((Math.min(CLOSES, Math.max(OPENS, minutes)) - OPENS) / (CLOSES - OPENS)) * 100;
const LAST = CLOSES - 5;

/**
 * One shop day from 6 to 8, cut at 2 pm. It covers only times still to come: the rest of today,
 * or all of tomorrow once 2 pm has gone. Moving it changes the light, the sentence and the shelves.
 */
function DayRail() {
  const { now, shown, trial, setTrial } = useShop();
  const day = sliderDay(now);
  const start = sliderStart(now);
  const tomorrow = day > now.today;
  const value = trial ?? start;
  const knob = trial ?? (tomorrow ? OPENS : Math.max(OPENS, now.minutes));
  const late = value >= CUTOFF;
  const holiday = holidayOn(shown.breadDay);
  const days = [orderClockAt(day, OPENS).breadDay, orderClockAt(day, CUTOFF).breadDay];
  const promise = holidayOn(day) ? "if the shop is open, for pickup on" : days.some(holidayOn) ? "for pickup on" : "and it’s guaranteed for";
  return (
    <div className="cb-rail" style={{ "--cb-at": `${place(knob)}%`, "--cb-from": `${place(start)}%` } as CSSProperties} data-late={late || undefined}>
      <p className="cb-rail-title">Order {tomorrow ? "tomorrow" : "today"}{holidayOn(day) ? " " : ", "}{promise}</p>
      <div className="cb-rail-days" aria-hidden="true">
        {days.map((d) => (
          <span key={d}>{holidayOn(d) ?? weekday(d)}</span>
        ))}
      </div>
      <div className="cb-rail-track">
        <span className="cb-rail-early" />
        <span className="cb-rail-late" />
        <span className="cb-rail-gone" />
        <span className="cb-rail-two" />
        <input
          type="range"
          min={start}
          max={LAST}
          step={1}
          value={Math.min(LAST, value)}
          aria-label={tomorrow ? "Time you order tomorrow" : "Time you order today"}
          aria-valuetext={`${clockTime(value)}: ${holiday ? `for ${longDate(shown.breadDay)}, which is ${holiday}. Call first` : holidayOn(day) ? `on ${holidayOn(day)}, for ${longDate(shown.breadDay)}. Call first` : `guaranteed for ${longDate(shown.breadDay)}`}`}
          onChange={(e) => {
            // It moves in fives, except that it can always rest on this very minute.
            const raw = Number(e.target.value);
            const next = Math.max(start, (raw < value ? Math.floor(raw / 5) : Math.ceil(raw / 5)) * 5);
            // All the way back on today's rail is simply now.
            setTrial(!tomorrow && next <= start ? null : next);
          }}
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
          "Ordering later? Slide the time."
        ) : (
          <button type="button" className="cb-textlink" onClick={() => setTrial(null)}>
            Back to {clockTime(now.minutes)} now
          </button>
        )}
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

function Shelf({ rows, day, says }: { rows: typeof everydayShelf; day: number; says: string }) {
  const { ask } = useShop();
  const holiday = holidayOn(day);
  const ticket = holiday ? "Call first" : `${says} ${shortDate(day)}`;
  return (
    <ul className="cb-shelf">
      {rows.map(({ item, short, art }) => (
        <li key={item.id}>
          <button type="button" onClick={() => ask({ kind: "item", item })}>
            <BreadArt name={art} className="cb-bread" />
            <span className="cb-ledge">
              <span className="cb-ticket">
                <span className="cb-ticket-name">{short}</span>{" "}
                <span className="cb-ticket-day" key={ticket}>
                  {ticket}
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
  const lead = says.sentence.slice(0, says.sentence.length - says.day.length);
  const shut = doors(now) === "closed" && now.minutes >= CLOSES;
  return (
    <>
      <div ref={zone}>
        <section className="cb-hero" aria-label="Bread today and tomorrow">
          <div className="cb-wrap cb-hero-grid">
            <div className="cb-counter">
              <Photo name="challah" alt="Braided challah with sesame on a baking tray" sizes="(max-width: 999px) 49vw, 280px" priority fallback={<BreadArt name="pandesal" eager />} />
              <Photo name="slices" alt="Slices of dark pumpernickel fanned out beside a lighter loaf on a wooden board" sizes="(max-width: 999px) 49vw, 280px" priority fallback={<BreadArt name="pullman" eager />} />
            </div>
            <div className="cb-hero-text">
              <h1 className="cb-sentence">
                {lead}
                <strong>{says.day}</strong>
              </h1>
              <p className="cb-terms">
                {says.hours && <span className="cb-terms-hours">{says.hours} </span>}
                {says.terms}
              </p>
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
                <span>
                  If you order at {clockTime(shown.minutes)}
                  {shown.today > now.today && " tomorrow"}
                </span>
                <button type="button" className="cb-textlink" onClick={() => setTrial(null)}>
                  Back to now
                </button>
              </div>
            </div>
          )}
          <div className="cb-wrap">
            <div className="cb-shelf-row">
              <div className="cb-shelf-head">
                <h2 id="cb-loaves">In the shop every day</h2>
                <p>That’s most breads. Some are baked in small numbers, so order by 2 pm to be sure of yours the next day.</p>
              </div>
              <Shelf rows={everydayShelf} day={shown.breadDay} says="Order for" />
            </div>
            <div className="cb-shelf-row">
              <div className="cb-shelf-head">
                <h2>Two days ahead</h2>
                <p>These four ferment and proof longer, so they have to be ordered.</p>
              </div>
              <Shelf rows={artisanShelf} day={shown.artisanDay} says="Ready" />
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
          <Photo later name="donuts" alt="A dozen assorted donuts in Crown Bakery’s green and white striped box" sizes="(max-width: 699px) 100vw, 560px" fallback={<BreadArt name="donut" />} />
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
            <p>Crown Bakery is a wholesale bakery as well as a shop. The bread has no added preservatives, so use it within 2 to 3 days, or freeze it.</p>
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
          <Photo later name="shop" alt="Crown Bakery in Barrigada: a cream two-story building with a green and cream striped awning" sizes="(max-width: 699px) 100vw, 560px" fallback={<ShopArt />} />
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
