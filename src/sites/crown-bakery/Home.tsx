import { ChevronRight } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";
import { Link } from "react-router";
import { BreadArt } from "./BreadArt";
import { CakeTop } from "./CakeTop";
import { WeekStrip } from "./DonutWeek";
import { BASE, CALL, Jump, Photo } from "./Frame";
import { artisanShelf, everydayShelf, kitchenBreads, pages } from "./menu";
import { artisan, breadHoliday, breadTicket, cakeHoliday, callDay, dayName, holidayNote, opening, sliderDays, sliderRest, sliderSides, switchTo, tryAt, type Ticket } from "./opening";
import { clockTime, CLOSES, CUTOFF, doors, holidayOn, LAST, nextShopDay, OPENS, weekday } from "./order-clock";
import site from "./site.json";
import { useShop } from "./state";

/** The knob's width. The track runs from its middle at one end to its middle at the other. */
const KNOB = 22;

/** How far along the day a time is, 0 at 6 am and 1 at 8 pm. */
const along = (minutes: number) => (minutes - OPENS) / (CLOSES - OPENS);

/**
 * One whole shop day, 6 to 8, cut at 2 pm. It rests on the real time, or on tomorrow's opening once
 * the shop has closed. The switch and the knob set the same one time, and the light, the sentence
 * and every ticket read it, so the page always describes a single order.
 */
function DayRail() {
  const { now, shown, trial, setTrial } = useShop();
  const days = sliderDays(now);
  const day = trial?.day ?? days[0];
  const live = day === now.today;
  const value = trial?.minutes ?? sliderRest(now, day);
  const late = value > CUTOFF;
  const [before, after] = sliderSides(day);
  const [says, when] = late ? after : before;
  const track = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  /** Where a finger went down, until it moves sideways and becomes a drag. */
  const press = useRef<{ x: number; dragging: boolean } | null>(null);

  const name = dayName(day, now.today);
  const flag = trial === null && live && now.minutes >= OPENS && now.minutes < CLOSES ? "Now" : name[0]!.toUpperCase() + name.slice(1);

  function choose(to: number) {
    const minutes = live && to === now.minutes ? to : Math.min(LAST, to);
    if (live && minutes === now.minutes) setTrial(null);
    else setTrial({ day, minutes });
  }
  /** Keys move it in fives, and it can always come to rest on this very minute. */
  function step(raw: number) {
    if (raw === value) return;
    // Home, End and the page keys go where they say. Only single steps stop at this minute.
    if (Math.abs(raw - value) > 1) return choose(Math.round(raw / 5) * 5);
    const next = Math.min(LAST, Math.max(OPENS, (raw < value ? Math.floor(raw / 5) : Math.ceil(raw / 5)) * 5));
    if (raw > value && next <= value) return;
    const crossed = live && (next - now.minutes) * (value - now.minutes) < 0;
    choose(crossed ? now.minutes : next);
  }
  function point(x: number) {
    const box = track.current!.getBoundingClientRect();
    const at = Math.min(1, Math.max(0, (x - box.left - KNOB / 2) / (box.width - KNOB)));
    const minutes = OPENS + Math.round((at * (CLOSES - OPENS)) / 5) * 5;
    choose(live && Math.abs(minutes - now.minutes) < 5 ? now.minutes : minutes);
  }

  return (
    <div className="cb-rail" style={{ "--cb-at": along(value) } as CSSProperties} data-late={late || undefined}>
      <div className="cb-rail-top">
        <div className="cb-switch" role="group" aria-label="Which day you order">
          {days.map((d) => (
            <button key={d} type="button" aria-pressed={d === day} onClick={() => d !== day && setTrial(switchTo(now, d, value))}>
              <span>Order {d > now.today + 1 ? weekday(d).slice(0, 3) : dayName(d, now.today)}</span>
            </button>
          ))}
        </div>
        {trial ? (
          <button type="button" className="cb-textlink" onClick={() => setTrial(null)}>
            Back to now
          </button>
        ) : (
          <span>{before[1] === "Call first" && after[1] === "Call first" ? "" : "with a deposit"}</span>
        )}
      </div>
      <div className="cb-rail-days" aria-hidden="true">
        {[before, after].map(([label, answer]) => (
          <p key={label}>
            {label} <strong>{answer}</strong>
          </p>
        ))}
      </div>
      <div className="cb-rail-flag" data-long={flag.length > 5 || undefined} aria-hidden="true">
        <span>
          {flag} <b>{clockTime(value)}</b>
        </span>
      </div>
      <div
        ref={track}
        className="cb-rail-track"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          press.current = { x: e.clientX, dragging: e.pointerType === "mouse" };
          if (press.current.dragging) point(e.clientX);
        }}
        onPointerMove={(e) => {
          const down = press.current;
          if (!down) return;
          if (Math.abs(e.clientX - down.x) > 3) down.dragging = true;
          if (down.dragging) point(e.clientX);
        }}
        onPointerUp={(e) => {
          if (!press.current) return;
          press.current = null;
          point(e.clientX);
          input.current?.focus({ preventScroll: true });
        }}
        onPointerCancel={() => {
          press.current = null;
        }}
      >
        <span className="cb-rail-bar" />
        <span className="cb-rail-knob" />
        <span className="cb-rail-two" />
        <input
          ref={input}
          type="range"
          min={OPENS}
          max={Math.max(LAST, value)}
          step={1}
          value={value}
          aria-label={`Time you order ${name}`}
          aria-valuetext={`${clockTime(value)}. ${says} ${when}`}
          onChange={(e) => step(Number(e.target.value))}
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

/** A shorter sentence would pull the slider up from under the finger, so the text keeps the most height it has had. */
function useSteady(trying: boolean) {
  const text = useRef<HTMLDivElement>(null);
  const held = useRef(0);
  useLayoutEffect(() => {
    const box = text.current;
    if (!box) return;
    if (!trying) box.style.minHeight = "";
    held.current = trying ? Math.max(held.current, box.offsetHeight) : box.offsetHeight;
    if (trying) box.style.minHeight = `${held.current}px`;
  });
  return text;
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
  const text = useSteady(trial !== null);
  const says = trial === null ? opening(now) : tryAt(now, shown);
  const shut = doors(now) === "closed" && now.minutes >= CLOSES;
  const holiday = breadHoliday(shown);
  const firm = artisan(now, shown);
  const call = callDay(shown) !== null;
  const cakeDay = nextShopDay(now);
  const cakeNear = cakeHoliday(now);
  return (
    <>
      <div ref={zone}>
        <section className="cb-hero" aria-label="Bread today and tomorrow">
          <div className="cb-wrap cb-hero-grid">
            <div className="cb-counter">
              <Photo name="challah" alt="Braided challah with sesame on a baking tray" sizes="(max-width: 999px) 100vw, 620px" priority fallback={<BreadArt name="pullman" eager />} />
            </div>
            <div className="cb-hero-text" ref={text}>
              <h1 className="cb-sentence">
                <span className="cb-kicker">{says.kicker}</span> {says.headline}
              </h1>
              <p className="cb-terms">{says.line}</p>
              <div className="cb-act">
                {says.action === "call" ? (
                  <a className="cb-button cb-call" href={`tel:${CALL.tel}`}>
                    Call {CALL.label}
                  </a>
                ) : (
                  <Link className="cb-button cb-call" to={`${BASE}/breads`}>
                    See the breads
                  </Link>
                )}
                <Jump className="cb-textlink" to="kitchen">
                  Buying for a kitchen?
                </Jump>
              </div>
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
                <h2 id="cb-loaves">{call ? "Call first for bread" : "On the shelves"}</h2>
                <p>
                  {!call && "Most breads are in the shop daily. "}
                  {holiday === null ? "With a deposit by 2 pm, yours is guaranteed for the next day." : `${holidayNote(holiday, now.today)}, so call to check pickup days.`}
                </p>
              </div>
              <Shelf rows={everydayShelf} ticket={breadTicket(now, shown)} />
            </div>
            <div className="cb-shelf-row">
              <div className="cb-shelf-head">
                <h2>{firm.holiday === null ? "Artisan takes two days" : "Call first for artisan"}</h2>
                <p>These four ferment and proof longer. {firm.line}</p>
              </div>
              <Shelf rows={artisanShelf} ticket={firm.ticket} />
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
            <p>
              {holidayOn(cakeDay) ? `${holidayNote(cakeDay, now.today)}, so call first. ` : cakeNear !== null && `${holidayNote(cakeNear, now.today)}, so call to check pickup days. `}
              Most flavors are in the shop as <span className="cb-nowrap">9-inch</span> rounds, enough for about 8 to 12 people. Pick one out and they can write on it.
            </p>
            <Link className="cb-button" to={`${BASE}/cakes`}>
              See the cakes
            </Link>
          </div>
          <Photo later name="guamcake" alt="Round cake printed with the Guam flag, edged in red piping" sizes="(max-width: 699px) 100vw, 460px" fallback={<CakeTop w={9} h={9} round />} />
        </div>
      </section>

      <section className="cb-kitchen" id="kitchen">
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
                <button type="button" onClick={() => ask({ kind: "item", item, kitchen: true })}>
                  {label}
                  <ChevronRight size={20} aria-hidden="true" />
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
