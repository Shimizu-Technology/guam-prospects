import type { CSSProperties } from "react";
import { Link } from "react-router";
import { useAsk } from "../ask";
import { countFor, hourAt, HOURS, productById, PRODUCTS } from "../hours";
import { Painting } from "../Painting";
import { askAbout, askAboutBoth } from "../message";
import { StillTable, Table, type Shown } from "../Table";

/** What the list shows from each. */
const BRANDS: { name: string; what: string }[] = [
  { name: "Heinz", what: "Tomato ketchup and BBQ sauce" },
  { name: "Ox & Palm", what: "Corned beef" },
  { name: "Fonterra", what: "Anchor butter, cream and milk, and Kāpiti cheese" },
  { name: "Nestlé", what: "Ice cream" },
  { name: "Colgate-Palmolive", what: "Toothpaste, dish liquid and hand wash" },
  { name: "Abbott Nutrition", what: "Infant formula and nutrition shakes" },
];

interface HomeProps {
  /** The hour asked for, and what the picture is showing. They differ only while a painting is on its way. */
  hour: number;
  /** The hour it is on Guam. */
  now: number;
  onHour: (hour: number) => void;
  scene: Shown;
  onScene: (scene: Shown) => void;
}

export function HomePage({ hour, now, onHour, scene, onScene }: HomeProps) {
  const ask = useAsk();
  // The names are for the hour they asked for, at once. The light takes its own time.
  const showing = hourAt(hour);

  return (
    <>
      <section className="mbi-hero" data-dark={scene.dark || undefined} aria-label="The table, hour by hour">
        <Table hour={hour} onHour={onHour} onScene={onScene} />
        <div className="mbi-wall">
          <h1>From first bake to last mop.</h1>
          <p>Wholesale food and cleaning supplies for hotels, restaurants and stores on Guam and in the Northern Marianas.</p>
          <div className="mbi-hours" role="group" aria-label="Pick an hour">
            {HOURS.map((h, i) => (
              <button key={h.id} type="button" aria-pressed={i === hour} onClick={() => onHour(i)}>
                <b>{h.time}</b> <span>{h.name}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="mbi-apron">
          <h2>
            {showing.name}
            {hour === now && <small> Now on Guam</small>}
          </h2>
          <ul key={showing.id}>
            {showing.on.map(({ id, label, x, by, also, kind }, i, all) => {
              const p = productById(id);
              const second = also && productById(also);
              return (
                p && (
                  <li key={id} style={{ "--x": x, "--w": 2 * Math.min(x, 1 - x, (x - (all[i - 1]?.x ?? -1)) / 2, ((all[i + 1]?.x ?? 2) - x) / 2) } as CSSProperties}>
                    <button type="button" onClick={() => ask(second ? askAboutBoth(label, p, second) : askAbout(p, undefined, kind))}>
                      <strong>{label}</strong>
                      <span>{by ?? p.brand}</span>
                      <em>
                        Ask<span className="mbi-visually-hidden"> about {label}</span>
                      </em>
                    </button>
                  </li>
                )
              );
            })}
          </ul>
          <p>
            <span>Pick a name to ask if it’s in. </span>
            <Link to={`/mbi/range?hour=${showing.id}`}>
              See all {countFor(showing.id)}
              <span> for {showing.name.toLowerCase()}</span>
            </Link>
            <Link to="/mbi/range" state={{ search: true }}>
              Search all {PRODUCTS.length}
            </Link>
          </p>
        </div>
      </section>

      <section className="mbi-plate">
        <div className="mbi-plate-picture">
          {scene.painted && (
            <Painting name="plate" alt="A browned steak on a white plate, on a yellow cloth with a knife and fork either side" width={1200} height={1000} sizes="(max-width: 759px) 100vw, 52vw" lazy />
          )}
        </div>
        <div className="mbi-plate-words">
          <h2>Fish, poultry, US beef.</h2>
          <p>Chilled and frozen fish, poultry and US beef. Tell us what’s going on the plate, and we’ll talk cuts and case weights.</p>
          <p className="mbi-plate-ask" id="mbi-plate-ask">
            Ask about
          </p>
          <ul aria-labelledby="mbi-plate-ask">
            {["fish", "poultry", "us-beef"].map((id) => {
              const p = productById(id);
              return (
                p && (
                  <li key={id}>
                    <button type="button" className="mbi-button" onClick={() => ask(askAbout(p))}>
                      <span className="mbi-visually-hidden">Ask about </span>
                      {p.name}
                    </button>
                  </li>
                )
              );
            })}
          </ul>
        </div>
      </section>

      <section className="mbi-day" aria-labelledby="mbi-day">
        <div className="mbi-wrap">
          <h2 id="mbi-day">What we carry, by the hour you need it</h2>
          <Link to="/mbi/range" state={{ search: true }}>
            Search the full list
          </Link>
        </div>
        <ol>
          {HOURS.map((h, i) => (
            <li key={h.id} data-dark={h.dark || undefined}>
              <Link to={`/mbi/range?hour=${h.id}`}>
                <StillTable hour={i} picture="phone" painted={scene.painted} sizes="(max-width: 759px) 50vw, (max-width: 1099px) 33vw, 17vw" />
                <span>
                  <strong>{h.name}</strong>
                  <span>{h.gist}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="mbi-brands">
        <h2>Brands we represent</h2>
        <ul>
          {BRANDS.map(({ name, what }) => (
            <li key={name}>
              <Link to={`/mbi/range?q=${encodeURIComponent(name)}`}>
                <strong>{name}</strong>
                <span>{what}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p>
          We distribute Frito-Lay in the Marianas. <Link to="/mbi/range?q=Frito-Lay">See the chips</Link>
        </p>
      </section>
    </>
  );
}
