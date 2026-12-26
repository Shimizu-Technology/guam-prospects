import { Link } from "react-router";
import { ShopArt } from "./Awning";
import { BreadArt } from "./BreadArt";
import { CakeTop } from "./CakeTop";
import { WeekStrip } from "./DonutWeek";
import { Finder } from "./Finder";
import { BASE, CALL, Photo } from "./Frame";
import { artisan, breadHoliday, cakeHoliday, dayName, doorsNote, holidayNote } from "./opening";
import { CLOSES, doors, holidayOn, longDate, nextDonut, nextShopDay, weekday } from "./order-clock";
import site from "./site.json";
import { aboutSize, SIZES } from "./sizes";
import { custom } from "./menu";
import { useShop } from "./state";

export function Breads() {
  const { now } = useShop();
  const holiday = breadHoliday(now);
  // On the day itself, and the night before it, what's on the shelves isn't something to promise.
  const call = holiday !== null && holiday === nextShopDay(now) ? dayName(holiday, now.today) : null;
  return (
    <>
      <section className="cb-wrap cb-intro cb-intro-breads">
        <div>
          <h1>{call ? `Call first ${call}.` : "Most breads are in the shop daily."}</h1>
          <p>
            {!call && "Some are baked in small numbers. "}
            {holiday !== null
              ? call
                ? `It’s ${holidayOn(holiday)}, so check what’s on the shelves and which days you can pick up.`
                : `${holidayNote(holiday, now.today)}, so call to check pickup days.`
              : `Order by 2 ${dayName(now.orderDay, now.today)}, with a deposit, and your bread is guaranteed for ${weekday(now.breadDay)}.`}{" "}
            Only the four artisan breads have to be ordered.
          </p>
        </div>
        <div className="cb-lead cb-loaves-out">
          <BreadArt name="pullman" eager />
          <BreadArt name="pandesal" eager />
          <BreadArt name="buns" />
          <BreadArt name="rye" />
        </div>
      </section>
      <Finder page="breads" />
    </>
  );
}

export function Donuts() {
  const { now } = useShop();
  const next = nextDonut(now);
  const ahead = next.day - now.today;
  const holiday = holidayOn(next.day);
  return (
    <>
      <section className="cb-wrap cb-intro cb-intro-donuts">
        <div>
          <h1>{ahead === 0 ? `${next.name} is made today.` : ahead === 1 ? `${next.name} is made tomorrow.` : `${next.name} is next, on ${weekday(next.day)}.`}</h1>
          <p>
            Maple bacon donuts are made on Sunday and Wednesday, ube on Tuesday and Thursday.{holiday && ` ${holidayNote(next.day, now.today)}, so call first.`}
          </p>
          <p>Crown Bakery says its donuts have been voted Best Donuts in PDN Pika’s Best of Guam for 10 years running.</p>
        </div>
        <Photo name="donuts" className="cb-rows-of-donuts" alt="Sprinkled, chocolate, purple and orange glazed donuts packed in rows" sizes="(max-width: 699px) 100vw, 600px" priority fallback={<BreadArt name="donut" />} />
      </section>
      <WeekStrip now={now} />
      <Finder page="donuts" />
    </>
  );
}

export function Cakes() {
  const { ask, now } = useShop();
  const shut = now.minutes >= CLOSES;
  const day = shut ? now.today + 1 : now.today;
  const holiday = holidayOn(day);
  const near = cakeHoliday(now);
  return (
    <>
      <section className="cb-wrap cb-intro cb-intro-cakes">
        <div>
          <h1>Need a cake {shut ? "tomorrow" : "today"}?</h1>
          <p>
            {holiday ? `${shut ? "Tomorrow" : "Today"} is ${holiday}, so call first. ` : near !== null ? `${holidayNote(near, now.today)}, so call to check pickup days. ` : doors(now) === "closed" ? "The shop opens at 6 am. " : ""}
            Most flavors are ready made as <span className="cb-nowrap">9-inch</span> rounds. Pick one out and they can write on it.{!holiday && " Cupcakes and jelly rolls are in the shop too."}
          </p>
          {doors(now) !== "closed" ? (
            <a className="cb-button" href={`tel:${CALL.tel}`}>
              Call {CALL.label}
            </a>
          ) : (
            <button type="button" className="cb-button" onClick={() => ask({ kind: "item", item: custom })}>
              Ask about a custom cake
            </button>
          )}
        </div>
        <Photo name="haupia" className="cb-lead cb-topped" alt="Haupia Sunrise cake covered in coconut, with its name piped on top, surrounded by coconuts, mangoes and guava" sizes="(max-width: 999px) 100vw, 330px" priority fallback={<CakeTop w={9} h={9} round />} />
      </section>
      <section className="cb-sizes on-dark" aria-labelledby="cb-feeding">
        <div className="cb-wrap">
          <div className="cb-sizes-head">
            <h2 id="cb-feeding">How many are you feeding?</h2>
            <p>Drawn to the same scale, with about how many each one serves.</p>
          </div>
          <ul>
            {SIZES.map((s) => (
              <li key={s.name}>
                <button type="button" onClick={() => ask(aboutSize(s))}>
                  <span className="cb-cake" style={{ "--cb-in": s.w } as React.CSSProperties}>
                    <CakeTop {...s} />
                    <span className="cb-cake-serves">
                      <span className="cb-sr">Serves about </span>
                      {s.serves}
                    </span>
                  </span>
                  <span className="cb-size">
                    <span className="cb-size-name">{s.name}</span> <span className="cb-size-stock">{s.short}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <Finder page="cakes">
      <section className="cb-ordering" id="ordering">
        <div className="cb-wrap">
          <h2>Ordering a cake</h2>
          <div className="cb-ordering-text">
            <div>
              <h3>Have these ready</h3>
              <p>Your name and number, the day and time you’ll pick it up, the size or how many people, the flavor, the words and their color, and any design you have in mind.</p>
            </div>
            <div>
              <h3>A picture on top</h3>
              <p>Send the picture and place the order at least 24 hours ahead. Some flavors and sizes need longer. A same-day print may be possible for a rush fee, if there’s staff for it.</p>
            </div>
            <div>
              <h3>Deposit and delivery</h3>
              <p>The deposit is 50% when you order, in the shop or online. Cakes can be delivered for a fee based on distance, with advance notice.</p>
            </div>
            <a className="cb-textlink" href={`mailto:${site.contact.cakeEmail}`}>
              {site.contact.cakeEmail}
            </a>
          </div>
        </div>
      </section>
      </Finder>
    </>
  );
}

const MAP = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Crown Bakery, 121 Route 10, Barrigada, Guam")}`;

export function Visit() {
  const { now } = useShop();
  const bread = breadHoliday(now);
  return (
    <>
      <section className="cb-wrap cb-visit">
        <div className="cb-visit-text">
          <h1>Look for the green stripes at the <span className="cb-nowrap">Tri-Intersection.</span></h1>
          <p className="cb-visit-address">
            {site.contact.street}
            <br />
            {site.contact.landmarks}
          </p>
          <a className="cb-button" href={MAP} target="_blank" rel="noopener noreferrer">
            Get directions
          </a>
        </div>
        <Photo name="shop" alt="Crown Bakery in Barrigada: a cream two-story building with a green and cream striped awning" sizes="(max-width: 699px) 100vw, 600px" fallback={<ShopArt />} />
      </section>
      <section className="cb-window cb-numbers on-dark">
        <div className="cb-wrap cb-numbers-grid">
          <div>
            <h2>{doorsNote(now)}</h2>
            <p>6 am to 8 pm, every day, including most holidays. On a big holiday, call before you come.</p>
          </div>
          <div>
            <h2>Call the shop</h2>
            <ul>
              {site.contact.phones.map((phone) => (
                <li key={phone.tel}>
                  <a href={`tel:${phone.tel}`}>{phone.label}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Write</h2>
            <ul>
              <li>
                <a href={`mailto:${site.contact.email}`}>{site.contact.email}</a>
              </li>
              <li>
                <a href={`mailto:${site.contact.cakeEmail}`}>{site.contact.cakeEmail}</a> for cakes
              </li>
            </ul>
          </div>
        </div>
      </section>
      <section className="cb-wrap cb-rule">
        <h2>Getting your bread</h2>
        <ol>
          <li>
            <strong>Come in</strong> Most breads are in the shop daily. Some are baked in small numbers, so call if you’re coming for one in particular.
          </li>
          <li>
            <strong>Be sure of it</strong>{" "}
            {bread !== null ? `${holidayNote(bread, now.today)}, so call to check pickup days.` : `Order by 2 pm with a deposit, and your bread is guaranteed for the next day. Order by 2 ${dayName(now.orderDay, now.today)} for ${longDate(now.breadDay)}.`}
          </li>
          <li>
            <strong>Artisan takes two days</strong> Baguettes, sourdough boules, ciabatta and plain bagels have to be ordered. {artisan(now).line}
          </li>
        </ol>
        <Link className="cb-textlink" to={`${BASE}/breads`}>
          See the breads
        </Link>
      </section>
    </>
  );
}

export function NotFound() {
  return (
    <section className="cb-wrap cb-intro cb-missing">
      <h1>There’s nothing on this shelf.</h1>
      <p>The page may have moved. The breads are one tap away, or call {CALL.label}.</p>
      <Link className="cb-button" to={`${BASE}/breads`}>
        See the breads
      </Link>
    </section>
  );
}
