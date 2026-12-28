import { Link } from "react-router";
import { ShopArt } from "./Awning";
import { BreadArt } from "./BreadArt";
import { CakeTop } from "./CakeTop";
import { WeekStrip } from "./DonutWeek";
import { Finder } from "./Finder";
import { BASE, CakeToday, CALL, FindLink, Photo } from "./Frame";
import { artisan, BREAD, callDay, dayName, DONUT_DAYS, donutHeadline, doorsNote, holidayNote, promiseTerms } from "./opening";
import { rule } from "./rules";
import site from "./site.json";
import { useRestriction } from "./restriction";
import { aboutSize, SIZES } from "./sizes";
import { useShop } from "./state";

/** A picture stays in its place and out of sight while their search says no to what it shows. */
const unseen = (hidden: boolean) => (hidden ? "cb-unseen" : "");

export function Breads() {
  const { now } = useShop();
  const { hidden } = useRestriction();
  const { holiday } = rule({ item: BREAD, at: now });
  // On the day itself, and the night before it, what's on the shelves isn't something to promise.
  const shutDay = callDay(now);
  const call = shutDay === null ? null : dayName(shutDay, now.today);
  return (
    <>
      <section className="cb-wrap cb-intro cb-intro-breads">
        <div>
          <h1>{call ? `Call first ${call}.` : "Baked fresh daily."}</h1>
          <p>
            {!call && "Most varieties are in the shop. Some are baked in small numbers. "}
            {shutDay !== null
              ? `${holidayNote(shutDay, now.today)}, so check what’s on the shelves and which days you can pick up.`
              : holiday !== null
                ? `${holidayNote(holiday, now.today)}, so call to check pickup days.`
                : promiseTerms(now)}{" "}
            Order the four artisan breads two days ahead.
          </p>
        </div>
        <div className="cb-lead cb-loaves-out">
          <BreadArt name="pullman" eager className={unseen(hidden.includes("pullman"))} />
          <BreadArt name="pandesal" eager className={unseen(hidden.includes("pandesal"))} />
          <BreadArt name="buns" className={unseen(hidden.includes("buns"))} />
          <BreadArt name="rye" className={unseen(hidden.includes("rye"))} />
        </div>
      </section>
      <Finder page="breads" />
    </>
  );
}

export function Donuts() {
  const { now } = useShop();
  const { hidden } = useRestriction();
  return (
    <>
      <section className="cb-wrap cb-intro cb-intro-donuts">
        <div>
          <h1>{donutHeadline(now, hidden)}</h1>
          <p>{DONUT_DAYS}</p>
          <FindLink />
        </div>
        <Photo name="donuts" className={`cb-rows-of-donuts ${unseen(hidden.includes("donuts"))}`} alt="Sprinkled, chocolate, purple and orange glazed donuts packed in rows" sizes="(max-width: 699px) 100vw, 600px" priority fallback={<BreadArt name="donut" />} />
      </section>
      <WeekStrip now={now} hidden={hidden} />
      <Finder page="donuts" />
      <p className="cb-wrap cb-award">Crown Bakery says its donuts have been voted Best Donuts in PDN Pika’s Best of Guam for 10 years running.</p>
    </>
  );
}

export function Cakes() {
  const { ask } = useShop();
  const { hidden } = useRestriction();
  return (
    <>
      <section className="cb-wrap cb-intro cb-intro-cakes">
        <div>
          <CakeToday />
        </div>
        <Photo name="haupia" className={`cb-lead cb-cake-out ${unseen(hidden.includes("haupia"))}`} alt="Round Haupia Sunrise cake covered in coconut, with its name piped on top" sizes="(max-width: 699px) 100vw, 460px" priority fallback={<CakeTop w={9} h={9} round />} />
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
            <div className="cb-printed">
              <Photo later name="guamcake" alt="Round cake with the Guam flag printed on top, edged in red piping" sizes="(max-width: 699px) 100vw, 400px" fallback={<CakeTop w={9} h={9} round />} />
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
  const { holiday: bread } = rule({ item: BREAD, at: now });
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
            <strong>Come in</strong> The bread is baked fresh daily, with most varieties in the shop. Some are baked in small numbers, so call if you’re coming for one in particular.
          </li>
          <li>
            <strong>Be sure of it</strong>{" "}
            {bread !== null ? `${holidayNote(bread, now.today)}, so call to check pickup days.` : promiseTerms(now)}
          </li>
          <li>
            <strong>Artisan takes two days</strong> Baguettes, sourdough boules, ciabatta and plain bagels ferment and proof longer. {artisan(now).line}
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
