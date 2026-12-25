import { useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { askAbout, useAsk } from "../ask";
import { currentTable } from "../guamTime";
import { countFor, hourAt, HOURS, productById } from "../hours";
import { art, useSettled } from "../light";
import { StillTable, Table } from "../Table";

const EXCLUSIVES = [
  { name: "Heinz", what: "Tomato ketchup and BBQ sauce", q: "Heinz" },
  { name: "Ox & Palm", what: "Corned beef", q: "Ox & Palm" },
  { name: "Abbott Nutrition", what: "Nutrition shakes", q: "Abbott" },
  { name: "Frito-Lay", what: "Exclusively distributed in the Marianas by MBI", q: "Frito-Lay" },
];

export function HomePage({ hour, onHour, dark, onDark }: { hour: number; onHour: (hour: number) => void; dark: boolean; onDark: (dark: boolean) => void }) {
  const ask = useAsk();
  const [startedAt] = useState(currentTable);
  const now = hourAt(hour);
  const settled = useSettled();

  return (
    <>
      <section className="mbi-hero" data-dark={dark || undefined} aria-label="The table, hour by hour">
        <Table hour={hour} onHour={onHour} onDark={onDark} />
        <div className="mbi-wall">
          <h1>From first bake to last mop.</h1>
          <p>Wholesale food and supplies for Guam’s hotels, restaurants and stores.</p>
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
            {now.name}
            {hour === startedAt && <small> It’s about this time on Guam.</small>}
          </h2>
          <ul key={now.id}>
            {now.on.map(({ id, label, x }) => {
              const p = productById(id);
              return (
                p && (
                  <li key={id} style={{ "--x": x } as CSSProperties}>
                    <button type="button" onClick={() => ask(askAbout(p))}>
                      <strong>{label}</strong>
                      <span>{p.brand}</span>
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
            <Link to={`/mbi/range?hour=${now.id}`}>
              See all {countFor(now.id)} for {now.name.toLowerCase()}
            </Link>
          </p>
        </div>
      </section>

      <section className="mbi-plate">
        <img src={settled ? art("plate") : undefined} alt="An empty white plate on a linen cloth, with a knife and fork either side" width={1200} height={1000} loading="lazy" decoding="async" />
        <div>
          <h2>Fish, poultry, US beef.</h2>
          <p>We carry all three chilled and frozen. Tell us what’s going on the plate, and we’ll talk cuts and case weights.</p>
          <ul>
            {["fish", "poultry", "us-beef"].map((id) => {
              const p = productById(id);
              return (
                p && (
                  <li key={id}>
                    <button type="button" className="mbi-button" onClick={() => ask(askAbout(p))}>
                      Ask about {id === "us-beef" ? "US beef" : id}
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
          <Link to="/mbi/range">Search the full list</Link>
        </div>
        <ol>
          {HOURS.map((h, i) => (
            <li key={h.id} data-dark={h.dark || undefined}>
              <Link to={`/mbi/range?hour=${h.id}`}>
                <StillTable hour={i} picture="phone" />
                <span>
                  <strong>{h.name}</strong>
                  <span>{countFor(h.id)} products</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="mbi-only">
        <div className="mbi-only-picture">
          <StillTable hour={2} picture="phone" />
        </div>
        <h2>Exclusively represented by MBI</h2>
        <ul>
          {EXCLUSIVES.map((e) => (
            <li key={e.name}>
              <Link to={`/mbi/range?q=${encodeURIComponent(e.q)}`}>
                <strong>{e.name}</strong>
                <span>{e.what}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
