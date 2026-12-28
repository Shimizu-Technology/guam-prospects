import { ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { Link } from "react-router";
import { ShopArt } from "./Awning";
import { BreadArt } from "./BreadArt";
import { CakeTop } from "./CakeTop";
import { WeekStrip } from "./DonutWeek";
import { BASE, CALL, Photo } from "./Frame";
import { artisanShelf, everydayShelf, kitchenBreads, pages } from "./menu";
import { artisan, breadHoliday, breadTicket, cakeHoliday, callDay, dayName, holidayNote, isPast, opening, pickupAt, sliderDay, sliderRest, tryAt, tryLine, type Ticket } from "./opening";
import { clockTime, CLOSES, CUTOFF, doors, holidayOn, LAST, nextShopDay, OPENS, orderClockAt } from "./order-clock";
import site from "./site.json";
import { useShop, type Trial } from "./state";

/** The knob's width. The track runs from its middle at one end to its middle at the other. */
const KNOB = 22;

/** How far a finger goes before it can be a drag. A thumb scrolling the page leans 13 to 35 degrees. */
const DRAG = 10;
/** A drag this short that then turns up or down the page was a scroll after all. */
const TURNED = 28;

/** How far along the day a time is, 0 at 6 am and 1 at 8 pm. */
const along = (minutes: number) => (minutes - OPENS) / (CLOSES - OPENS);

/**
 * One whole shop day, 6 to 8, cut at 2 pm. It rests on the real time, or on tomorrow's opening once
 * the shop has closed. The line under it and every ticket on the shelves read the time it shows.
 */
function DayRail() {
  const { now, trial, setTrial } = useShop();
  const day = sliderDay(now);
  const live = day === now.today;
  const value = trial?.minutes ?? sliderRest(now);
  const late = value > CUTOFF;
  const says = pickupAt(orderClockAt(day, value));
  const track = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  /** Where a finger went down and the time before it did. It's a drag once it has gone well sideways, and further that way than up or down. */
  const press = useRef<{ x: number; y: number; far: number; touch: boolean; dragging: boolean; before: Trial | null } | null>(null);

  const name = dayName(day, now.today);
  // Before 6 the slider can only start when they open, so it says so.
  const opens = day === now.today && now.minutes < OPENS && value === OPENS && holidayOn(day) === null;
  // A day further on keeps the flag short: "Sat 6:00 am".
  const soon = day > now.today + 1 ? name.slice(0, 3) : name;
  const flag = opens ? "Opens at" : trial === null && live && now.minutes >= OPENS && now.minutes < CLOSES ? "Now" : soon[0]!.toUpperCase() + soon.slice(1);

  /** A time picked stays picked. Only "Back to now" returns to the clock. */
  const choose = (minutes: number) => setTrial({ day, minutes: Math.min(LAST, minutes) });
  /** Keys move it in fives. */
  function step(raw: number) {
    if (raw === value) return;
    // Home, End and the page keys go where they say. Only single steps stop at this minute.
    if (Math.abs(raw - value) > 1) return choose(Math.round(raw / 5) * 5);
    const next = Math.min(LAST, Math.max(OPENS, (raw < value ? Math.floor(raw / 5) : Math.ceil(raw / 5)) * 5));
    if (raw > value && next <= value) return;
    choose(next);
  }
  /** The red mark is 2:00 exactly, with room for a fingertip. */
  function point(x: number, tapped = false) {
    const box = track.current!.getBoundingClientRect();
    const at = Math.min(1, Math.max(0, (x - box.left - KNOB / 2) / (box.width - KNOB)));
    const mark = Math.abs(at - along(CUTOFF)) * (box.width - KNOB);
    choose(mark <= (tapped ? 10 : 2) ? CUTOFF : OPENS + Math.round((at * (CLOSES - OPENS)) / 5) * 5);
  }

  return (
    <div className="cb-rail" style={{ "--cb-at": along(value) } as CSSProperties} data-late={late || undefined}>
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
          press.current = { x: e.clientX, y: e.clientY, far: 0, touch: e.pointerType !== "mouse", dragging: e.pointerType === "mouse", before: trial };
          if (press.current.dragging) point(e.clientX, true);
        }}
        onPointerMove={(e) => {
          const down = press.current;
          if (!down) return;
          const [across, along] = [Math.abs(e.clientX - down.x), Math.abs(e.clientY - down.y)];
          down.far = Math.max(down.far, across);
          // Up or down first, or right after a small start to the side: they're moving the page, whatever the finger does next.
          if (down.touch && along >= (down.dragging ? TURNED : DRAG) && along > across && down.far < TURNED) {
            if (down.dragging) setTrial(down.before);
            press.current = null;
            return;
          }
          if (across >= DRAG && across > along) down.dragging = true;
          if (down.dragging) point(e.clientX);
        }}
        // After a touch tap the browser sends a mouse press as well, which would take the focus back to the page.
        onMouseDown={(e) => {
          if (e.button !== 0 || e.target === input.current) return;
          e.preventDefault();
          input.current?.focus({ preventScroll: true });
        }}
        onPointerUp={(e) => {
          const down = press.current;
          if (!down) return;
          press.current = null;
          const tapped = Math.hypot(e.clientX - down.x, e.clientY - down.y) < DRAG;
          // A swipe up the page that starts here changes nothing.
          if (!down.dragging && !tapped) return;
          point(e.clientX, tapped);
          input.current?.focus({ preventScroll: true });
        }}
        onPointerCancel={() => {
          // The browser has taken the finger over to scroll the page, so the time goes back to what it was.
          if (press.current?.dragging) setTrial(press.current.before);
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
          aria-valuetext={`${opens ? "Opens at " : ""}${clockTime(value)}. ${says}`}
          onChange={(e) => step(Number(e.target.value))}
        />
      </div>
      <div className="cb-rail-hours" aria-hidden="true">
        <span>6 am</span>
        <span>2 pm cutoff</span>
        <span>8 pm</span>
      </div>
    </div>
  );
}

/** The chosen time holds from the slider to the end of the shelves. Past that, everything is live again. */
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
            <BreadArt name={art} className="cb-bread" now />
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
  const says = opening(now);
  const [allKitchen, setAllKitchen] = useState(false);
  const shut = doors(now) === "closed" && now.minutes >= CLOSES;
  const holiday = breadHoliday(shown);
  const firm = artisan(now, shown);
  const doorsDay = callDay(shown);
  const cakeDay = nextShopDay(now);
  const cakeNear = cakeHoliday(now);
  return (
    <>
      <section className="cb-hero" aria-label="Bread today and tomorrow">
        <div className="cb-wrap cb-hero-grid">
          <div className="cb-counter">
            <Photo name="challah" alt="Braided challah with sesame" sizes="(max-width: 999px) 320px, 480px" priority fallback={<BreadArt name="pullman" eager />} />
          </div>
          <div className="cb-hero-text">
            <h1 className="cb-sentence">
              <span className="cb-kicker">
                <span className="cb-where">Barrigada, </span>
                {says.kicker}
              </span>{" "}
              {says.headline}
            </h1>
            <p className="cb-deadline">{says.rule}</p>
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
        </div>
      </section>

      <div ref={zone}>
        <section className="cb-try" aria-labelledby="cb-try">
          <div className="cb-wrap">
            <div className="cb-try-head">
              <h2 id="cb-try">Try another order time</h2>
              {/* Its room is kept from the start, so the track never moves under a finger. */}
              <button
                type="button"
                className="cb-textlink"
                style={trial === null ? { visibility: "hidden" } : undefined}
                onClick={() => {
                  setTrial(null);
                  zone.current?.querySelector<HTMLElement>(".cb-rail input")?.focus({ preventScroll: true });
                }}
              >
                Back to now
              </button>
            </div>
            <DayRail />
            <p className="cb-try-says" role="status">
              {trial === null ? tryLine(now) : tryAt(now, shown)}
            </p>
          </div>
        </section>

        <section className="cb-window on-dark" aria-labelledby="cb-loaves" data-trial={trial !== null || undefined}>
          <div className="cb-wrap">
            <div className="cb-shelf-row">
              <div className="cb-shelf-head">
                <h2 id="cb-loaves">{doorsDay !== null && holiday !== null ? "Call first for bread" : trial !== null ? `${isPast(now, shown) ? "If you’d ordered" : `If you order${shown.today === now.today ? "" : ` ${dayName(shown.today, now.today)}`}`} at ${clockTime(shown.minutes)}` : "On the shelves"}</h2>
                <p>
                  {doorsDay === null ? holiday !== null && "Most varieties are in the shop. " : holiday === null && `${holidayNote(doorsDay, now.today)}, so call before you come. `}
                  {holiday === null ? "With a deposit, yours is guaranteed for the day on its ticket." : `${holidayNote(holiday, now.today)}, so call to check pickup days.`}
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
              <Link to={`${BASE}/breads`}>See all {pages.breads.items.length} breads and savory items</Link>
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
          <Photo later name="haupia" alt="Haupia Sunrise cake covered in coconut, with its name piped on top, surrounded by coconuts, mangoes and guava" sizes="(max-width: 699px) 100vw, 640px" fallback={<CakeTop w={9} h={9} round />} />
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
          <ul data-short={!allKitchen || undefined}>
            {kitchenBreads.map(({ item, label }) => (
              <li key={item.id}>
                <button type="button" onClick={() => ask({ kind: "item", item, kitchen: true })}>
                  {label}
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          {!allKitchen && (
            <button type="button" className="cb-textlink cb-more" onClick={() => setAllKitchen(true)}>
              {kitchenBreads.length - 6} more
            </button>
          )}
        </div>
      </section>

      <section className="cb-shop">
        <div className="cb-wrap cb-shop-grid">
          <Photo later name="shop" alt="Crown Bakery’s two-story building in Barrigada, with its green and cream striped awning" sizes="(max-width: 699px) 100vw, 600px" fallback={<ShopArt />} />
          <div>
            <h2>Founded in 1972. Over 50 years in Barrigada.</h2>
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
