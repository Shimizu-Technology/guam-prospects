import { Link } from "react-router";
import { ShopArt } from "./Awning";
import { BreadArt } from "./BreadArt";
import { WeekStrip } from "./DonutWeek";
import { Finder } from "./Finder";
import { BASE, CALL, Photo } from "./Frame";
import { CLOSES, CUTOFF, doors, holidayOn, longDate, nextDonut, weekday } from "./order-clock";
import site from "./site.json";
import { useShop } from "./state";

export function Breads() {
  const { now } = useShop();
  const holiday = holidayOn(now.breadDay);
  return (
    <>
      <section className="cb-wrap cb-intro cb-intro-breads">
        <div>
          <h1>Most breads are in the shop every day.</h1>
          <p>
            To be sure of yours, order by 2 pm {now.minutes < CUTOFF ? "today" : "tomorrow"} with a deposit and pick it up {weekday(now.breadDay)}
            {holiday ? `. That’s ${holiday}, so call first.` : "."} Only the four artisan breads have to be ordered, two days ahead.
          </p>
        </div>
        <div className="cb-pair">
          <Photo name="slices" alt="Slices of dark pumpernickel fanned out beside a lighter loaf on a wooden board" sizes="(max-width: 699px) 50vw, 300px" priority fallback={<BreadArt name="rye" />} />
          <Photo name="challah" alt="Braided challah with sesame on a baking tray" sizes="(max-width: 699px) 50vw, 300px" priority fallback={<BreadArt name="pandesal" />} />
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
          <h1>{ahead === 0 ? `${next.name} is made today.` : `${next.name} is next, ${ahead === 1 ? "tomorrow" : `on ${weekday(next.day)}`}.`}</h1>
          <p>
            Maple bacon donuts are made on Sunday and Wednesday, ube on Tuesday and Thursday.{holiday && ` ${ahead === 0 ? "Today" : weekday(next.day)} is ${holiday}, so call first.`}
          </p>
          <p>Crown Bakery says its donuts have been voted Best Donuts in PDN Pika’s Best of Guam for 10 years running.</p>
        </div>
        <div className="cb-pair">
          <Photo name="ube" alt="Ube cream being piped onto purple-glazed donuts, with a row topped in toasted coconut" sizes="(max-width: 699px) 45vw, 300px" priority fallback={<BreadArt name="donut" />} />
          <Photo name="donuts" alt="A dozen assorted donuts in Crown Bakery’s green and white striped box" sizes="(max-width: 699px) 55vw, 360px" priority fallback={<BreadArt name="donut" />} />
        </div>
      </section>
      <WeekStrip now={now} />
      <Finder page="donuts" />
    </>
  );
}

const SIZES = [
  { name: "9 in round", w: 9, h: 9, round: true, serves: "8–12", stock: "Most flavors, ready made", ahead: "Most flavors any day. German Chocolate and Ube Cheesecake, 3 days ahead" },
  { name: "8 × 12 in", w: 12, h: 8, round: false, serves: "16–20", stock: "Usually some, in the most popular flavors", ahead: "3 days ahead for the richer cakes, 4 for cheesecake" },
  { name: "12 × 16 in", w: 16, h: 12, round: false, serves: "30–40", stock: "Usually some, in chiffon", ahead: "3 days ahead for the richer cakes, 4 for cheesecake" },
  { name: "18 × 24 in", w: 24, h: 18, round: false, serves: "60–80", stock: "Order ahead", ahead: "3 days ahead for the richer cakes, 4 for cheesecake" },
];

/** A cake from above at 10 units to the inch, piped the way their Haupia cake is finished: a plain top and a shell border. */
export function CakeTop({ w, h, round }: { w: number; h: number; round: boolean }) {
  const W = w * 10;
  const H = h * 10;
  const dots: [number, number][] = [];
  if (round) {
    for (let i = 0; i < 26; i++) dots.push([W / 2 + Math.cos((i / 26) * Math.PI * 2) * (W / 2 - 5), H / 2 + Math.sin((i / 26) * Math.PI * 2) * (H / 2 - 5)]);
  } else {
    const nx = Math.round((W - 10) / 10);
    const ny = Math.round((H - 10) / 10);
    for (let i = 0; i <= nx; i++) dots.push([5 + ((W - 10) * i) / nx, 5], [5 + ((W - 10) * i) / nx, H - 5]);
    for (let i = 1; i < ny; i++) dots.push([5, 5 + ((H - 10) * i) / ny], [W - 5, 5 + ((H - 10) * i) / ny]);
  }
  return (
    <svg viewBox={`-6 -6 ${W + 12} ${H + 14}`} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="cb-shell" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fffdf4" />
          <stop offset="0.6" stopColor="#f3e6c0" />
          <stop offset="1" stopColor="#cdb67c" />
        </radialGradient>
        <linearGradient id="cb-icing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffdf3" />
          <stop offset="1" stopColor="#f1e4bd" />
        </linearGradient>
      </defs>
      {round ? <circle cx={W / 2} cy={H / 2 + 4} r={W / 2 + 4} fill="#0c3b2a" opacity="0.25" /> : <rect x="-3" y="1" width={W + 6} height={H + 6} rx="5" fill="#0c3b2a" opacity="0.25" />}
      {round ? <circle cx={W / 2} cy={H / 2} r={W / 2} fill="url(#cb-icing)" /> : <rect width={W} height={H} rx="4" fill="url(#cb-icing)" />}
      {dots.map(([x, y], i) => (
        <circle key={i} cx={Math.round(x * 10) / 10} cy={Math.round(y * 10) / 10} r="6" fill="url(#cb-shell)" />
      ))}
    </svg>
  );
}

export function Cakes() {
  const { ask, now } = useShop();
  const shut = now.minutes >= CLOSES;
  const day = shut ? now.today + 1 : now.today;
  const holiday = holidayOn(day);
  return (
    <>
      <section className="cb-wrap cb-intro cb-intro-cakes">
        <div>
          <h1>Need a cake {shut ? "tomorrow" : "today"}?</h1>
          <p>
            {holiday ? `${shut ? "Tomorrow" : "Today"} is ${holiday}, so call first. ` : doors(now) === "closed" ? "The shop opens at 6 am. " : ""}
            Most flavors are there ready made, as 9-inch rounds. Pick one out and they can write on it. Cupcakes and jelly rolls are in the shop too.
          </p>
          {doors(now) !== "closed" && (
            <a className="cb-button" href={`tel:${CALL.tel}`}>
              Call {CALL.label}
            </a>
          )}
        </div>
        <Photo name="haupia" alt="Haupia Sunrise cake covered in coconut, with its name piped on top, surrounded by coconuts, mangoes and guava" sizes="(max-width: 699px) 100vw, 420px" priority fallback={<CakeTop w={9} h={9} round />} />
      </section>
      <section className="cb-sizes on-dark" aria-labelledby="cb-feeding">
        <div className="cb-wrap">
          <h2 id="cb-feeding">How many are you feeding?</h2>
          <p>Drawn to the same scale, with the servings on top.</p>
          <ul>
            {SIZES.map((s) => (
              <li key={s.name}>
                <button type="button" onClick={() => ask({ kind: "size", size: s.name, servings: `${s.serves.replace("–", " to ")} people`, stock: s.stock, ahead: s.ahead })}>
                  <span className="cb-cake" style={{ "--cb-in": s.w } as React.CSSProperties}>
                    <CakeTop {...s} />
                    <span className="cb-cake-serves">
                      <span className="cb-sr">Serves </span>
                      {s.serves}
                    </span>
                  </span>
                  <span className="cb-size">
                    <span className="cb-size-name">{s.name}</span> <span className="cb-size-stock">{s.stock}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <Finder page="cakes" more={["ordering", "Ordering a cake"]} />
      <section className="cb-ordering" id="ordering">
        <div className="cb-wrap cb-ordering-grid">
          <Photo name="guamcake" alt="Round cake printed with the Guam flag, edged in red piping" sizes="(max-width: 699px) 60vw, 380px" fallback={<CakeTop w={9} h={9} round />} />
          <div className="cb-ordering-text">
            <h2>Ordering a cake</h2>
            <h3>Have these ready</h3>
            <p>Your name and number, the day and time you’ll pick it up, the size or how many people, the flavor, the words and their color, and any design you have in mind.</p>
            <h3>A picture on top</h3>
            <p>Send the picture and place the order at least 24 hours ahead. Some flavors and sizes need longer. A same-day print may be possible for a rush fee, if there’s staff for it.</p>
            <h3>Deposit and delivery</h3>
            <p>Half the price goes down when you order. Cakes can be delivered for a fee based on distance, with advance notice.</p>
            <a className="cb-textlink" href={`mailto:${site.contact.cakeEmail}`}>
              {site.contact.cakeEmail}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

const MAP = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Crown Bakery, 121 Route 10, Barrigada, Guam")}`;

export function Visit() {
  const { now } = useShop();
  const state = doors(now);
  const bread = holidayOn(now.breadDay);
  const artisan = holidayOn(now.artisanDay);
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
            <h2>{state === "open" ? "Open now, until 8 pm" : state === "holiday" ? `It’s ${holidayOn(now.today)}` : "Closed now, opens at 6 am"}</h2>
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
            <strong>Be sure of it</strong> Order by 2 pm with a deposit, and it’s guaranteed for the next day. An order now is for {longDate(now.breadDay)}
            {bread ? `. That’s ${bread}, so call first.` : ", and the bakery confirms it."}
          </li>
          <li>
            <strong>Allow two days for artisan</strong> Baguettes, sourdough boules, ciabatta and plain bagels have to be ordered. Ordered now, they’re ready {longDate(now.artisanDay)}
            {artisan ? `. That’s ${artisan}, so call first.` : "."}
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
