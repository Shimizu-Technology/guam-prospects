import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Art } from "../art";
import { useAsk } from "../ask";
import { CANS, GROUPS, ITEMS, SLUG } from "../data";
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
      <h2 id="lookup">Need something else on the menu?</h2>
      <div>
        <form role="search" onSubmit={go}>
          <label htmlFor="home-search">Search {ITEMS.length} foods you can ask about</label>
          <div className="search">
            <input id="home-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Bacon, romaine, mayonnaise" autoComplete="off" />
            <button type="submit" className="button">
              Search
            </button>
          </div>
        </form>
        <ul className="shelf-links">
          {GROUPS.map((g) => (
            <li key={g.id}>
              <Link to={`/${SLUG}/list?group=${g.id}`}>{g.name}</Link>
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
      {CANS.map(({ art, item }) => (
        <li key={item.id}>
          <button type="button" onClick={() => ask(item)}>
            <Art desktop={`can-${art}`} sizes="(min-width: 1000px) 16vw, 46vw" />
            <span>
              <span className="sr-only">Ask about </span>
              {item.name}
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
          <h2 id="by-can">Six cans to the case.</h2>
          <p>Each of these comes in a 10 lb. size can. Tap one to ask about it.</p>
        </div>
        <Cans />
      </section>
      <section className="cold" aria-labelledby="cold">
        <Art phone="racks-tall" desktop="racks-wide" sizes="100vw" className="racks" alt="Drawing of cold store racks stacked with cartons, sacks, cans and crates of fruit." />
        <div className="cold-text">
          <h2 id="cold">Kept cold in Harmon.</h2>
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
