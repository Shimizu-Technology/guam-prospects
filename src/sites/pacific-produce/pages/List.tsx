import { useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Art, Steel } from "../art";
import { useAsk } from "../ask";
import { closest, CONTACT, findItems, GROUPS, ITEMS, onlyFlavor, packOf, SLUG, tel, type Group, type GroupId, type Item } from "../data";
import { place } from "../layout";
import { Page } from "../parts";

/** How many of each group a phone shows before "Show all". A wide screen shows every row. */
const FIRST = 6;

/** Groups opened on a phone, kept so Back brings back the same page. */
const opened = new Set<GroupId>();

function Rows({ items, short = false }: { items: Item[]; short?: boolean }) {
  const ask = useAsk();
  return (
    <ul className={short ? "rows is-short" : "rows"}>
      {items.map((it) => (
        <li key={it.id}>
          <button type="button" onClick={() => ask(it)}>
            <span className="row-name">
              {it.name}
              <span className="row-pack">{packOf(it)}</span>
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

function GroupRows({ group, whole }: { group: Group; whole: boolean }) {
  const [open, setOpen] = useState(() => opened.has(group.id));
  const box = useRef<HTMLDivElement>(null);
  const all = ITEMS.filter((it) => it.group === group.id);
  const short = !whole && !open && all.length > FIRST;
  const show = () => {
    opened.add(group.id);
    setOpen(true);
    // Carry on from the first new row.
    requestAnimationFrame(() => box.current?.querySelectorAll<HTMLElement>(".rows button")[FIRST]?.focus({ preventScroll: true }));
  };
  return (
    <div ref={box}>
      <Rows items={all} short={short} />
      {short && (
        <button type="button" className="text-link show-all" onClick={show}>
          Show all {all.length} {group.noun}
        </button>
      )}
    </div>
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
    return query.trim() ? findItems(pool, query) : pool;
  }, [picked, query]);
  const elsewhere = useMemo(() => (picked && query.trim() && found.length === 0 ? findItems(ITEMS, query) : []), [picked, query, found]);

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
  // Nothing real by that name: show what's nearest, under the offer to ask.
  const missed = searching && (shown.length === 0 || onlyFlavor(shown, query));
  const near = useMemo(() => (missed ? closest(query) : []), [missed, query]);

  return (
    <Page name="list" title="Food list">
      <div className="counter list-top">
        <h1>What can go on your tray</h1>
        <p>{ITEMS.length} foods to start from. Pick a compartment or search, then ask about the one you need.</p>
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
        <p className="finder-note">A sample from public supply records, not everything they carry. Confirm pack sizes when you ask.</p>
      </div>

      <div className="results" id="results">
        <p className="sr-only" role="status">
          {missed ? `Not on this list. ${near.length} close.` : searching || picked ? `${shown.length} ${shown.length === 1 ? "food" : "foods"} found` : ""}
        </p>
        {searching ? (
          <>
            {found.length === 0 && elsewhere.length > 0 && picked && (
              <p className="results-note">
                Nothing in {picked.short.toLowerCase()} matches “{query.trim()}”. Found elsewhere on the list:
              </p>
            )}
            {missed ? (
              <>
                <div className="none">
                  <h2>“{query.trim()}” isn’t on this list.</h2>
                  <p>Pacific Produce may still be able to help. Ask, or call with the item and quantity.</p>
                  <div className="none-ask">
                    <button type="button" className="button" onClick={() => ask({ name: query.trim() })}>
                      Ask about “{query.trim()}”
                    </button>
                    <a href={tel(CONTACT.phone)} className="text-link">
                      {CONTACT.phone}
                    </a>
                  </div>
                </div>
                {near.length > 0 && (
                  <section aria-labelledby="near">
                    <h3 id="near">Closest on this list</h3>
                    <Rows items={near} />
                  </section>
                )}
                {shown.length > 0 && (
                  <section aria-labelledby="flavor">
                    <h3 id="flavor">Only as a flavor</h3>
                    <Rows items={shown} />
                  </section>
                )}
              </>
            ) : (
              <>
                <Rows items={shown} />
                <p className="not-it">
                  Not it?{" "}
                  <button type="button" className="text-link" onClick={() => ask({ name: query.trim() })}>
                    Ask about “{query.trim()}”
                  </button>
                </p>
              </>
            )}
          </>
        ) : (
          GROUPS.filter((g) => !picked || g.id === picked.id).map((g) => {
            return (
              <section key={g.id} className="group" aria-labelledby={`group-${g.id}`}>
                <div className="group-head">
                  <GroupArt group={g} />
                  <h2 id={`group-${g.id}`}>{g.name}</h2>
                </div>
                <GroupRows group={g} whole={Boolean(picked)} />
              </section>
            );
          })
        )}
        <p className="list-next">
          <Link to={`/${SLUG}/origins`} className="text-link">
            Where it comes from
          </Link>
        </p>
      </div>
    </Page>
  );
}
