import { useCallback, useLayoutEffect, useRef, type CSSProperties, type Ref } from "react";
import { Link } from "react-router";
import { useArrived } from "../arrived";
import { useAsk } from "../ask";
import { SitePhoto } from "../../../kit/SitePhoto";
import { getPrivateImage } from "../../../lib/privateAssets";
import { countFor, hourAt, HOURS, productById, PRODUCTS, type Hour } from "../hours";
import { Painting } from "../Painting";
import { askAbout, askAboutBoth } from "../message";
import { Table, type Shown } from "../Table";

/** What the list shows from each. `wide` makes the six logos weigh about the same beside one another. */
const BRANDS: { name: string; what: string; logo: string; wide: number }[] = [
  { name: "Heinz", what: "Tomato ketchup and BBQ sauce", logo: "heinz", wide: 124 },
  { name: "Ox & Palm", what: "Corned beef", logo: "oxpalm", wide: 156 },
  { name: "Fonterra", what: "Anchor Food Professionals butter sheets and cream cheese", logo: "fonterra", wide: 100 },
  { name: "Nestlé", what: "Ice cream", logo: "nestle", wide: 78 },
  { name: "Colgate-Palmolive", what: "Toothpaste, dish liquid and hand wash", logo: "colgate", wide: 168 },
  { name: "Abbott Nutrition", what: "Infant formula and nutrition shakes", logo: "abbott", wide: 138 },
];

const TITLE = "From first bake to last mop.";
const INTRO = "Wholesale food and cleaning supplies for hotels, restaurants and stores on Guam and in the Northern Marianas.";

/** A real pack, or its brand in type where the pack would stand, for as long as there's no photo to show. */
function Pack({ name, brand, tall }: { name: string; brand: string; tall: number }) {
  const photo = getPrivateImage("mbi", name);
  const [box, here] = useArrived<HTMLSpanElement>();
  return (
    <>
      {photo && (
        <span ref={box} className="mbi-pack" data-here={here || undefined} style={{ "--tall": tall / 100, aspectRatio: `${photo.width} / ${photo.height}` } as CSSProperties}>
          <SitePhoto slug="mbi" name={name} alt="" sizes={`${Math.round((photo.width / photo.height) * 1.36 * tall)}px`} priority />
        </span>
      )}
      {!here && (
        <b className="mbi-brand-type" aria-hidden="true" data-late={photo ? "" : undefined}>
          {brand}
        </b>
      )}
    </>
  );
}

/** A company's own logo, or its name in type for as long as there's no logo to show. */
function Logo({ name, logo, wide }: { name: string; logo: string; wide: number }) {
  const image = getPrivateImage("mbi", `brand-${logo}`);
  const [box, here] = useArrived<HTMLSpanElement>();
  return (
    <span ref={box} className="mbi-brand-logo" data-here={here || undefined} style={{ "--wide": wide } as CSSProperties}>
      {image && <SitePhoto slug="mbi" name={`brand-${logo}`} alt={here ? name : ""} sizes={`(max-width: 599px) ${wide}px, ${Math.round(wide * 1.45)}px`} />}
      {!here && <strong data-late={image ? "" : undefined}>{name}</strong>}
    </span>
  );
}

/** The hour's three products in their real packs. */
function Packs({ hour, ref }: { hour: Hour; ref: Ref<HTMLUListElement> }) {
  const ask = useAsk();
  return (
    <ul ref={ref} aria-label={hour.name} style={hour.columns ? ({ "--columns": hour.columns } as CSSProperties) : undefined}>
      {hour.on.map(({ id, label, pack, tall, by, also, kind }) => {
        const p = productById(id);
        const second = also && productById(also);
        return (
          p && (
            <li key={id}>
              <button type="button" onClick={() => ask(second ? askAboutBoth(label, p, second) : askAbout(p, undefined, kind))}>
                <Pack name={`pack-${pack}`} brand={by ?? p.brand} tall={tall} />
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

  // The old packs are gone just as the new ones come, so one row shows at a time. The one that can be pressed is the one
  // that can be seen: the old row until it has gone, and the new one once it's half there.
  const rows = useRef<(HTMLUListElement | null)[]>([]);
  const parts = useRef<readonly number[]>(HOURS.map((_, i) => Number(i === scene.shown)));
  const live = useRef(scene.shown);
  const turn = useCallback((now: readonly number[]) => {
    parts.current = now;
    rows.current.forEach((row, i) => {
      if (!row) return;
      const seen = Math.max(0, 2 * (now[i] ?? 0) - 1);
      const can = seen > 0 && (live.current === i || seen >= 0.5);
      if (can) live.current = i;
      row.style.opacity = String(seen);
      row.inert = !can;
      row.toggleAttribute("data-on", can);
    });
  }, []);
  useLayoutEffect(() => turn(parts.current));

  return (
    <>
      <section className="mbi-hero" data-dark={showing.dark || undefined} aria-label="The table, hour by hour">
        <Table hour={hour} {...scene} onHour={onHour} onScene={onScene} onTurn={turn} />
        <div className="mbi-wall">
          <h1 data-pale={TITLE}>{TITLE}</h1>
          <p data-pale={INTRO}>{INTRO}</p>
          <div className="mbi-hours" role="group" aria-label="Pick an hour">
            {HOURS.map((h, i) => (
              <button key={h.id} type="button" aria-pressed={i === scene.shown} data-coming={(i === hour && i !== scene.shown) || undefined} aria-busy={(i === hour && i !== scene.shown) || undefined} onClick={() => onHour(i)}>
                <b>{h.time}</b> <span>{h.name}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="mbi-apron">
          {/* All six rows stand in the same place and take turns, so the packs change with the painting and nothing below moves. */}
          <div className="mbi-rows">
            {HOURS.map((h, i) => (scene.painted || i === scene.shown) && <Packs key={h.id} hour={h} ref={(row) => void (rows.current[i] = row)} />)}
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
            <Painting name="plate" alt="A browned steak on a white plate, on a yellow cloth with a knife and fork either side" width={1200} height={1000} sizes="(max-width: 1199px) 100vw, 63vw" lazy />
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
          {BRANDS.map(({ name, what, logo, wide }) => (
            <li key={name}>
              <Link to={`/mbi/range?q=${encodeURIComponent(name)}`}>
                <Logo name={name} logo={logo} wide={wide} />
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
