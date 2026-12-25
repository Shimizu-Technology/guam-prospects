import { Link } from "react-router";
import { BreadArt, BreadDefs } from "./BreadArt";
import { ShopArt } from "./Awning";
import { Donut, WeekStrip } from "./DonutWeek";
import { Finder } from "./Finder";
import { BASE, CALL, Photo } from "./Frame";
import { breadGroups, type Item } from "./menu";
import { CLOSES, CUTOFF, longDate, OPENS, shortDate, weekday, weekdayIndex } from "./order-clock";
import site from "./site.json";
import { useShop } from "./state";

export function Breads() {
  const { now } = useShop();
  const day = (item: Item) => (item.lead === "next" ? shortDate(now.breadDay) : item.lead === "artisan" ? shortDate(now.artisanDay) : null);
  return (
    <>
      <BreadDefs />
      <section className="cb-wrap cb-intro cb-intro-breads">
        <div>
          <h1>
            Order by 2&nbsp;pm {now.minutes < CUTOFF ? "today" : "tomorrow"}. Pick&nbsp;up {weekday(now.breadDay)}.
          </h1>
          <p>
            Artisan breads would be {weekday(now.artisanDay)}. The day beside each bread is the earliest you could pick it up. Orders need a deposit, and the bakery confirms the date.
          </p>
        </div>
        <div className="cb-board" aria-hidden="true">
          <BreadArt name="boule" />
          <BreadArt name="challah" />
          <BreadArt name="baguette" />
        </div>
      </section>
      <div className="cb-wrap">
        <Finder
          page="breads"
          aside={day}
          art={(title) => {
            const art = breadGroups.find((g) => g.title === title)?.art;
            return art ? <BreadArt name={art} className="cb-group-art" /> : null;
          }}
        />
      </div>
    </>
  );
}

export function Donuts() {
  const { now } = useShop();
  const today = weekdayIndex(now.today);
  const next = [0, 1, 2, 3, 4, 5, 6].map((n) => (today + n) % 7).find((d) => [0, 2, 3, 4].includes(d))!;
  const what = next === 0 || next === 3 ? "Maple bacon" : "Ube";
  const ahead = (next - today + 7) % 7;
  const heading = ahead === 0 ? `${what} is made today.` : `${what} is next, ${ahead === 1 ? "tomorrow" : `on ${weekday(now.today + ahead)}`}.`;
  const days = (item: Item) => (item.days ? (item.days[0] === 0 ? "Sun, Wed" : "Tue, Thu") : null);
  return (
    <>
      <section className="cb-wrap cb-intro cb-intro-donuts">
        <div>
          <h1>{heading}</h1>
          <p>Maple bacon donuts are made on Sunday and Wednesday, ube on Tuesday and Thursday.</p>
          <p>Crown Bakery says its donuts have been voted Best Donuts in PDN Pika’s Best of Guam for 10 years running.</p>
        </div>
        <div className="cb-pair">
          <Photo name="ube" alt="Ube cream being piped onto purple-glazed donuts, with a row topped in toasted coconut" sizes="(max-width: 699px) 45vw, 300px" fallback={<Donut kind="ube" />} />
          <Photo name="donuts" alt="A dozen assorted donuts in Crown Bakery’s green and white striped box" sizes="(max-width: 699px) 55vw, 360px" fallback={<Donut kind="maple" />} />
        </div>
      </section>
      <WeekStrip today={now.today} />
      <div className="cb-wrap cb-after-week">
        <Finder page="donuts" aside={days} />
      </div>
    </>
  );
}

const SIZES = [
  { name: "9 in round", w: 9, h: 9, round: true, serves: "8–12" },
  { name: "8 × 12 in", w: 12, h: 8, round: false, serves: "16–20" },
  { name: "12 × 16 in", w: 16, h: 12, round: false, serves: "30–40" },
  { name: "18 × 24 in", w: 24, h: 18, round: false, serves: "60–80" },
];

/** A cake from above at 10 units to the inch, piped the way their Haupia cake is finished: a plain top and a shell border. */
function CakeTop({ w, h, round }: { w: number; h: number; round: boolean }) {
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
  const { ask } = useShop();
  return (
    <>
      <section className="cb-wrap cb-intro cb-intro-cakes">
        <div>
          <h1>How many are you feeding?</h1>
          <p>Four sizes, drawn to the same scale, with the servings on top. Pick one to ask about flavors and price. A 50% deposit goes down when you order.</p>
        </div>
        <Photo name="haupia" alt="Haupia Sunrise cake covered in coconut, with its name piped on top, surrounded by coconuts, mangoes and guava" sizes="(max-width: 699px) 100vw, 340px" fallback={<CakeTop w={9} h={9} round />} />
      </section>
      <section className="cb-sizes" aria-label="Cake sizes">
        <ul className="cb-wrap">
          {SIZES.map((s) => (
            <li key={s.name} style={{ "--cb-in": s.w } as React.CSSProperties}>
              <button type="button" onClick={() => ask({ kind: "size", size: s.name, servings: `${s.serves.replace("–", " to ")} people` })}>
                <span className="cb-cake">
                  <CakeTop {...s} />
                  <span className="cb-cake-serves">
                    <span className="cb-sr">Serves </span>
                    {s.serves}
                  </span>
                </span>
                <span className="cb-size-name">{s.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section className="cb-wrap cb-cake-notes">
        <Photo name="guamcake" alt="Round cake printed with the Guam flag, edged in red piping" sizes="(max-width: 699px) 60vw, 300px" fallback={<CakeTop w={9} h={9} round />} />
        <div>
          <h2>Your picture on top</h2>
          <p>For an edible image cake, send your image with the order at least 24 hours ahead.</p>
        </div>
        <div>
          <h2>Delivered</h2>
          <p>Cakes can be delivered for a fee based on distance. Give advance notice.</p>
          <p>
            <a className="cb-textlink" href={`mailto:${site.contact.cakeEmail}`}>
              {site.contact.cakeEmail}
            </a>
          </p>
        </div>
      </section>
      <div className="cb-wrap">
        <Finder
          page="cakes"
          art={(title) =>
            title === "Pastries" ? (
              <Photo name="horns" className="cb-group-photo" alt="Cream horns in paper sleeves, dipped in chocolate with sprinkles and nuts" sizes="240px" fallback={<CakeTop w={9} h={9} round />} />
            ) : null
          }
        />
      </div>
    </>
  );
}

const MAP = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Crown Bakery, 121 Route 10, Barrigada, Guam")}`;

export function Visit() {
  const { now } = useShop();
  const open = now.minutes >= OPENS && now.minutes < CLOSES;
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
            <h2>{open ? "Open now, until 8 pm" : "Closed now, opens at 6 am"}</h2>
            <p>6 am to 8 pm, every day, including most holidays. If it’s a holiday, call first.</p>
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
        <h2>Ordering bread</h2>
        <ol>
          <li>
            <strong>Call by 2 pm</strong> Bread ordered by then can be picked up the next day. Right now, the earliest is {longDate(now.breadDay)}.
          </li>
          <li>
            <strong>Two days for artisan</strong> Baguettes, sourdough boules, plain bagels and ciabatta take longer. Right now, the earliest is {longDate(now.artisanDay)}.
          </li>
          <li>
            <strong>Leave a deposit</strong> Bread orders are taken with one. The bakery confirms the date when it takes your order.
          </li>
        </ol>
        <Link className="cb-textlink" to={`${BASE}/breads`}>
          Choose a bread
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
