import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { Art, GroupArt } from "../art";
import { useAsk } from "../ask";
import { CANS, GROUPS, ITEMS, searchPlace, SLUG } from "../data";
import { Page } from "../parts";
import { SearchBox } from "../SearchBox";
import { Tray } from "../Tray";

/** What they typed here, kept so Back brings it back. */
let kept = "";

function LookUp() {
  const [query, setQuery] = useState(kept);
  const navigate = useNavigate();
  const go = (e: FormEvent) => {
    e.preventDefault();
    const { search, state } = searchPlace(query, null);
    navigate({ pathname: `/${SLUG}/list`, search }, { state });
  };
  return (
    <section className="lookup" aria-labelledby="lookup">
      <div className="lookup-text">
        <h2 id="lookup">Need something else on the menu?</h2>
        <p>Type one food or your whole order. You can ask about all of it at once.</p>
      </div>
      <form role="search" onSubmit={go}>
        <label htmlFor="home-search">Search the {ITEMS.length} foods</label>
        <div className="search">
          <SearchBox
            id="home-search"
            value={query}
            onChange={(text) => {
              kept = text;
              setQuery(text);
            }}
            placeholder="Bacon, romaine"
          />
          <button type="submit" className="button">
            Search
          </button>
        </div>
      </form>
      <ul className="shelf-links">
        {GROUPS.map((g) => (
          <li key={g.id}>
            <Link to={`/${SLUG}/list?group=${g.id}`}>
              <GroupArt group={g} sizes="(min-width: 760px) 30vw, 45vw" />
              <span className="shelf-name">{g.name}</span>
              <span className="shelf-count">
                {ITEMS.filter((it) => it.group === g.id).length}
                <ArrowRight size={20} strokeWidth={2.4} aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Cans() {
  const ask = useAsk();
  return (
    <ul className="cans">
      {CANS.map(({ art, short, item }) => (
        <li key={item.id}>
          <button type="button" onClick={() => ask({ item })}>
            <Art desktop={`can-${art}`} sizes="(min-width: 1000px) 19vw, (min-width: 760px) 30vw, 34vw" />
            <span>{short}</span>
            <span className="can-ask">Ask</span>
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
          <p>Public supply records list these three in cases of six 10 lb. cans.</p>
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
          <Art desktop="desktop-bacon" sizes="(min-width: 1000px) 50vw, 100vw" className="cold-food" />
        </div>
      </section>
    </Page>
  );
}
