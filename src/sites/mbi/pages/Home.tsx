import type { CSSProperties } from "react";
import { Link } from "react-router";
import { useAsk } from "../ask";
import { SitePhoto } from "../../../kit/SitePhoto";
import { getPrivateImage } from "../../../lib/privateAssets";
import { countFor, hourAt, HOURS, productById, PRODUCTS, type Hour } from "../hours";
import { Painting } from "../Painting";
import { askAbout, askAboutBoth } from "../message";
import { Table, type Shown } from "../Table";

/** What the list shows from each. */
const BRANDS: { name: string; what: string }[] = [
  { name: "Heinz", what: "Tomato ketchup and BBQ sauce" },
  { name: "Ox & Palm", what: "Corned beef" },
  { name: "Fonterra", what: "Anchor Food Professionals butter sheets and cream cheese" },
  { name: "Nestlé", what: "Ice cream" },
  { name: "Colgate-Palmolive", what: "Toothpaste, dish liquid and hand wash" },
  { name: "Abbott Nutrition", what: "Infant formula and nutrition shakes" },
];

const TITLE = "From first bake to last mop.";
const INTRO = "Wholesale food and cleaning supplies for hotels, restaurants and stores on Guam and in the Northern Marianas.";

/** The hour's three products in their real packs. Without a photo, the brand is lettered where its pack would stand. */
function Packs({ hour, on }: { hour: Hour; on: boolean }) {
  const ask = useAsk();
  return (
    <ul data-on={on || undefined} inert={!on} aria-label={hour.name}>
      {hour.on.map(({ id, label, pack, tall, by, also, kind }) => {
        const p = productById(id);
        const second = also && productById(also);
        const photo = getPrivateImage("mbi", `pack-${pack}`);
        return (
          p && (
            <li key={id}>
              <button type="button" onClick={() => ask(second ? askAboutBoth(label, p, second) : askAbout(p, undefined, kind))}>
                <span className="mbi-pack" style={photo ? ({ "--tall": tall / 100, aspectRatio: `${photo.width} / ${photo.height}` } as CSSProperties) : undefined}>
                  {photo ? <SitePhoto slug="mbi" name={`pack-${pack}`} alt="" sizes={`${Math.round((photo.width / photo.height) * 1.36 * tall)}px`} priority /> : <b aria-hidden="true">{p.brand}</b>}
                </span>
                <span className="mbi-named">
                  <strong>{label}</strong>
                  <span>{by ?? p.brand}</span>
                </span>
                <em>
                  Ask<span className="mbi-visually-hidden"> about {label}</span>
                </em>
              </button>
            </li>
          )
        );
      })}
    </ul>
  );
}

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
  // Everything beside the picture goes by what the picture shows, so no hour's words ever stand by another hour's table.
  const showing = hourAt(scene.shown);

  return (
    <>
      <section className="mbi-hero" data-dark={showing.dark || undefined} aria-label="The table, hour by hour">
        <Table hour={hour} {...scene} onHour={onHour} onScene={onScene} />
        <div className="mbi-wall">
          <h1 data-pale={TITLE}>{TITLE}</h1>
          <p data-pale={INTRO}>{INTRO}</p>
          <div className="mbi-hours" role="group" aria-label="Pick an hour">
            {HOURS.map((h, i) => (
              <button key={h.id} type="button" aria-pressed={i === hour} onClick={() => onHour(i)}>
                <b>{h.time}</b> <span>{h.name}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="mbi-apron">
          {/* All six rows stand in the same place and take turns, so the packs change with the painting and nothing below moves. */}
          <div className="mbi-rows">
            {HOURS.map((h, i) => (scene.painted || i === scene.shown) && <Packs key={h.id} hour={h} on={i === scene.shown} />)}
          </div>
          <p>
            <span>
              {scene.shown === now && <b>Now on Guam. </b>}
              Pick a name to ask if it’s in.
            </span>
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
          <p>Tell us what’s going on the plate, and we’ll talk cuts and case weights.</p>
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
