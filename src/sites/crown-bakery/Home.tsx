import { Link } from "react-router";
import { ShopArt } from "./Awning";
import { BreadArt } from "./BreadArt";
import { CakeArt } from "./CakeTop";
import { WeekStrip } from "./DonutWeek";
import { BASE, CALL, Photo } from "./Frame";
import { artisanShelf, everydayShelf, kitchenBreads, pages } from "./menu";
import { ShopWindow } from "./ShopWindow";
import { breadHoliday, cakeHoliday, callDay, doorsNote, holidayNote, nextPickup, opening } from "./opening";
import { CLOSES, doors, holidayOn, monthDay, nextShopDay, weekday } from "./order-clock";
import site from "./site.json";
import { useShop } from "./state";

/** The kitchen breads named here. All of them are on Breads, and in its search. */
const BY_THE_BAG = new Set(["Hamburger buns", "Hot dog buns", "Slider buns", "Hoagies", "Dinner rolls", "Texas toast"]);

/** When bread ordered next is ready, on three scallops: the order, most breads, and the four that take longer. */
function Pickup() {
  const { now } = useShop();
  const says = opening(now);
  const { by, day, artisan } = nextPickup(now);
  const days: [what: string, day: number | null][] = [
    ["Order by 2\u00a0pm", by],
    ["Most breads", day],
    ["Artisan pickup", artisan],
  ];
  return (
    <section className="cb-pickup" aria-labelledby="cb-pickup">
      <div className="cb-wrap cb-pickup-grid">
        <div>
          <h2 id="cb-pickup">{says.rule}</h2>
          <p>{says.line}</p>
          {says.action === "call" ? (
            <a className="cb-button" href={`tel:${CALL.tel}`}>
              Call {CALL.label}
            </a>
          ) : (
            <p className="cb-shut">
              {doorsNote(now)}.{" "}
              <a className="cb-textlink" href={`tel:${CALL.tel}`}>
                {CALL.label}
              </a>
            </p>
          )}
        </div>
        <div>
          {breadHoliday(now) !== null && <h3>After the holiday</h3>}
          <ol>
            {days.map(([what, on]) => (
              <li key={what}>
                <span>{what}</span> <b data-long={on === null || undefined}>{on === null ? "Call first" : on === now.today ? "Today" : weekday(on).slice(0, 3)}</b>{" "}
                {on !== null && <span>{monthDay(on).replace(/^(\w{3})\w*/, "$1")}</span>}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** Four breads by name. Each opens its own slip. */
function Names({ rows }: { rows: typeof everydayShelf }) {
  const { ask } = useShop();
  return (
    <ul className="cb-names">
      {rows.map(({ item, short }) => (
        <li key={item.id}>
          <button type="button" onClick={() => ask({ kind: "item", item })}>
            {short}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Home() {
  const { ask, now } = useShop();
  const shut = doors(now) === "closed" && now.minutes >= CLOSES;
  const doorsDay = callDay(now);
  const cakeDay = nextShopDay(now);
  const cakeNear = cakeHoliday(now);
  return (
    <>
      <ShopWindow />

      <Pickup />

      <section className="cb-window cb-loaves on-dark" aria-labelledby="cb-loaves">
        <Photo later name="slices" alt="Slices of dark pumpernickel and a lighter bread, fanned out on a wooden board" sizes="(max-width: 699px) 100vw, 50vw" fallback={<BreadArt name="rye" />} />
        <div className="cb-loaves-text">
          <div>
            <h2 id="cb-loaves">Baked fresh daily</h2>
            {/* On a big holiday, and the night before it, what's on the shelves isn't something to promise. */}
            <p>{doorsDay === null ? "Most varieties are in the shop." : `${holidayNote(doorsDay, now.today)}, so call before you come.`}</p>
            <Names rows={everydayShelf} />
          </div>
          <div>
            <h2>Artisan takes two days</h2>
            <p>These four ferment and proof longer. The sourdough is naturally leavened with the bakery’s own starter.</p>
            <Names rows={artisanShelf} />
          </div>
          <Link className="cb-textlink" to={`${BASE}/breads`}>
            See all {pages.breads.items.length} breads and savory items
          </Link>
        </div>
      </section>

      <section className="cb-box">
        <div className="cb-wrap cb-box-grid">
          <Photo later name="ube" alt="Ube cream being piped onto purple-glazed donuts, with a row topped in toasted coconut" sizes="(max-width: 699px) 100vw, 50vw" fallback={<BreadArt name="donut" />} />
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
          <Photo later name="haupia" alt="Haupia Sunrise cake covered in coconut, with its name piped on top, surrounded by coconuts, mangoes and guava" sizes="(max-width: 699px) 100vw, 640px" fallback={<CakeArt />} />
        </div>
      </section>

      <section className="cb-kitchen on-dark" id="kitchen">
        <div className="cb-wrap cb-kitchen-grid">
          <div>
            <h2>Bread for a kitchen</h2>
            <p>Crown Bakery is a wholesale bakery as well as a shop. The bread has no added preservatives, so use it within 2 to 3 days, or refrigerate or freeze it to keep it longer.</p>
            <button type="button" className="cb-button" onClick={() => ask({ kind: "supply" })}>
              Ask about regular orders
            </button>
          </div>
          <ul>
            {kitchenBreads.filter(({ label }) => BY_THE_BAG.has(label)).map(({ item, label }) => (
              <li key={item.id}>
                <button type="button" onClick={() => ask({ kind: "item", item, kitchen: true })}>
                  {label}
                </button>
              </li>
            ))}
          </ul>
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
