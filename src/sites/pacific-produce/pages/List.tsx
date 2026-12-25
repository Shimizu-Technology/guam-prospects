import { useMemo } from "react";
import { useSearchParams } from "react-router";
import { searchItems } from "../../../kit/search";
import { Art, Steel } from "../art";
import { useAsk } from "../ask";
import { GROUPS, ITEMS, searchText, type Group, type GroupId, type Item } from "../data";
import { place } from "../layout";
import { Page } from "../parts";

/** How many of each group show before a compartment is picked. */
const FIRST = 6;

function Rows({ items }: { items: Item[] }) {
  const ask = useAsk();
  return (
    <ul className="rows">
      {items.map((it) => (
        <li key={it.id}>
          <button type="button" onClick={() => ask(it)}>
            <span className="row-name">
              {it.name}
              {it.pack && <span className="row-pack">{it.pack}</span>}
            </span>
            <span className="row-ask" aria-hidden="true">
              Ask
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function GroupArt({ group }: { group: Group }) {
  const can = group.id === "canned";
  return <Art desktop={can ? `can-${group.art}` : `desktop-${group.art}`} sizes="(min-width: 1000px) 24vw, 30vw" className={can ? "group-art is-can" : "group-art"} />;
}

export default function List() {
  const [params, setParams] = useSearchParams();
  const ask = useAsk();
  const query = params.get("q") ?? "";
  const picked = GROUPS.find((g) => g.id === params.get("group"));
  const found = useMemo(() => {
    const pool = picked ? ITEMS.filter((it) => it.group === picked.id) : ITEMS;
    return query.trim() ? searchItems(pool, query, searchText) : pool;
  }, [picked, query]);
  const elsewhere = useMemo(() => (picked && query.trim() && found.length === 0 ? searchItems(ITEMS, query, searchText) : []), [picked, query, found]);

  const type = (q: string) => {
    const next = new URLSearchParams(params);
    if (q) next.set("q", q);
    else next.delete("q");
    setParams(next, { replace: true, preventScrollReset: true });
  };
  const pick = (id: GroupId | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set("group", id);
    else next.delete("group");
    setParams(next, { preventScrollReset: true });
    // Land on the first row, not halfway down the list that was just replaced.
    const results = document.getElementById("results");
    if (results && results.getBoundingClientRect().top < 0) results.scrollIntoView();
  };

  const searching = query.trim() !== "";
  const shown = searching && found.length === 0 ? elsewhere : found;

  return (
    <Page name="list" title="Food list">
      <div className="counter list-top">
        <h1>What can go on your tray</h1>
        <p>{ITEMS.length} foods you can ask Pacific Produce for. Pick a compartment or search.</p>
        <Steel phone="listPhone" desktop="listDesktop" className="picker" sizes="100vw" priority>
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              className="pick"
              style={place(["listPhone", g.id], ["listDesktop", g.id])}
              aria-pressed={picked?.id === g.id}
              onClick={() => pick(picked?.id === g.id ? null : g.id)}
            >
              {g.short}
            </button>
          ))}
        </Steel>
      </div>

      <div className="finder">
        <form role="search" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="list-search" className="sr-only">
            Search the food list
          </label>
          <input
            id="list-search"
            type="search"
            value={query}
            onChange={(e) => type(e.target.value)}
            placeholder={picked ? `Search ${picked.short.toLowerCase()}` : "Search all foods"}
            autoComplete="off"
            enterKeyHint="search"
          />
          {(query || picked) && (
            <button type="button" className="clear" onClick={() => setParams({}, { preventScrollReset: true })}>
              Show all
            </button>
          )}
        </form>
      </div>

      <div className="results" id="results">
        <p className="sr-only" role="status">
          {searching || picked ? `${shown.length} ${shown.length === 1 ? "food" : "foods"} shown` : ""}
        </p>
        {searching ? (
          found.length > 0 ? (
            <Rows items={found} />
          ) : elsewhere.length > 0 && picked ? (
            <>
              <p className="results-note">
                Nothing in {picked.short.toLowerCase()} matches “{query.trim()}”. Found elsewhere on the list:
              </p>
              <Rows items={elsewhere} />
            </>
          ) : (
            <div className="none">
              <h2>“{query.trim()}” isn’t on this list.</h2>
              <p>Pacific Produce may still be able to help. Send the question with the name filled in.</p>
              <button type="button" className="button" onClick={() => ask({ name: query.trim() })}>
                Ask about “{query.trim()}”
              </button>
            </div>
          )
        ) : (
          GROUPS.filter((g) => !picked || g.id === picked.id).map((g) => {
            const all = ITEMS.filter((it) => it.group === g.id);
            return (
              <section key={g.id} className="group" aria-labelledby={`group-${g.id}`}>
                <div className="group-head">
                  <GroupArt group={g} />
                  <h2 id={`group-${g.id}`}>{g.name}</h2>
                </div>
                <div>
                  <Rows items={picked ? all : all.slice(0, FIRST)} />
                  {!picked && all.length > FIRST && (
                    <button type="button" className="text-link" onClick={() => pick(g.id)}>
                      See all {all.length} {g.noun}
                    </button>
                  )}
                </div>
              </section>
            );
          })
        )}
      </div>
    </Page>
  );
}
