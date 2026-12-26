import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { Art } from "../art";
import { useAsk } from "../ask";
import { CANS, GROUPS, ITEMS, SLUG, SOURCE } from "../data";
import { Page } from "../parts";
import { Tray } from "../Tray";

function LookUp() {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const go = (e: FormEvent) => {
    e.preventDefault();
    navigate(`/${SLUG}/list${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`);
  };
  return (
    <section className="lookup" aria-labelledby="lookup">
      <div className="lookup-text">
        <h2 id="lookup">Need something else on the menu?</h2>
        <p>{SOURCE}</p>
      </div>
      <div>
        <form role="search" onSubmit={go}>
          <label htmlFor="home-search">Search the {ITEMS.length} foods</label>
          <div className="search">
            <input id="home-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Bacon, romaine" autoComplete="off" maxLength={160} />
            <button type="submit" className="button">
              Search
            </button>
          </div>
        </form>
        <ul className="shelf-links">
          {GROUPS.map((g) => (
            <li key={g.id}>
              <Link to={`/${SLUG}/list?group=${g.id}`}>
                {g.name}
                <span className="shelf-count">
                  {ITEMS.filter((it) => it.group === g.id).length}
                  <ArrowRight size={20} strokeWidth={2.4} aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Cans() {
  const ask = useAsk();
  return (
    <ul className="cans">
      {CANS.map(({ art, short, item }) => (
        <li key={item.id}>
          <button type="button" onClick={() => ask(item)}>
            <Art desktop={`can-${art}`} sizes="(min-width: 1000px) 19vw, (min-width: 760px) 30vw, 34vw" />
            <span>
              <span className="sr-only">Ask about </span>
              {short}
            </span>
            <span className="can-ask" aria-hidden="true">
              Ask
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <Page name="home">
      <div className="counter">
        <Tray />
      </div>
      <LookUp />
      <section className="by-can" aria-labelledby="by-can">
        <div className="by-can-text">
          <h2 id="by-can">Cans by the case.</h2>
          <p>These three come six to a case, in 10 lb. size cans.</p>
          <Link to={`/${SLUG}/list?group=canned`} className="text-link">
            See all {ITEMS.filter((it) => it.group === "canned").length} canned goods
          </Link>
        </div>
        <Cans />
      </section>
      <section className="cold" aria-labelledby="cold">
        <Art phone="store-tall" desktop="store-wide" sizes="100vw" className="racks" alt="Drawing of a cold store: wrapped pallets and cartons on steel racks, an insulated door, and cooling fans above it." />
        <p className="drawn">A drawing, not a photo of their building.</p>
        <div className="cold-text">
          <h2 id="cold">Cold storage in Harmon.</h2>
          <div>
            <p>
              Containers arrive regularly from around the world. With a large cold storage facility in Harmon Industrial Park, Pacific Produce supplies hotels, restaurants, grocery stores and government agencies. It has served Guam for more than 55 years.
            </p>
            <Link to={`/${SLUG}/origins`} className="text-link">
              See where the food comes from
            </Link>
          </div>
        </div>
      </section>
    </Page>
  );
}
