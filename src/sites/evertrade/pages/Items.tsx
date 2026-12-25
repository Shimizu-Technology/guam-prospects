import { useEffect, useMemo, useState } from "react";
import { Link, useNavigationType, useSearchParams } from "react-router";
import { BASE, CONTACT, drawnFor, GROUPS, ITEMS, search, useAsk } from "../lib";
import { ItemRow } from "../parts";

const inside = (name: string) => name.toLowerCase().replace("libbey", "Libbey");

export function Items() {
  const [params, setParams] = useSearchParams();
  const ask = useAsk();
  const asked = params.get("q") ?? "";
  // The field keeps its own text so typing never waits on the address bar. Back and forward set it.
  const [typing, setTyping] = useState(asked);
  const moved = useNavigationType() === "POP";
  useEffect(() => {
    if (moved) setTyping(asked);
  }, [moved, asked]);
  const query = typing.trim();
  const group = GROUPS.find((g) => g.id === params.get("in"));
  const { found, without, say } = useMemo((): ReturnType<typeof search> => (query ? search(query, group?.id) : { found: ITEMS.filter((i) => i.group === group?.id), without: "" }), [query, group?.id]);
  const drawn = useMemo(() => drawnFor(found), [found]);
  const open = !query && !group;

  function set(next: { q?: string; in?: string }, replace = false) {
    if (next.q !== undefined) setTyping(next.q);
    const merged = { q: typing, in: group?.id ?? "", ...next };
    setParams(Object.fromEntries(Object.entries(merged).filter(([, v]) => v)), { replace, preventScrollReset: true });
  }
  /** A kind opens at its top; Back returns to where it was picked. */
  function pick(id: string) {
    set({ in: id });
    window.scrollTo(0, 0);
  }

  return (
    <div className="items" data-open={open ? "" : undefined}>
      <div className="items-head">
        <div className="wide">
          <h1>All {ITEMS.length} items</h1>
          <div className="items-search">
            <label htmlFor="find">Size, name or code</label>
            <input id="find" type="search" value={typing} onChange={(e) => set({ q: e.target.value }, true)} placeholder="16 oz lid, hotel pan, KE-BHC99" autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" />
            {typing && (
              <button type="button" onClick={() => set({ q: "" }, true)}>
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="wide items-grid">
        <ul className="items-rail" aria-label="Kinds of item">
          <li className="items-everything">
            <button type="button" aria-pressed={!group} onClick={() => pick("")}>
              Everything <span>{ITEMS.length}</span>
            </button>
          </li>
          {GROUPS.map((g) => (
            <li key={g.id}>
              <button type="button" aria-pressed={group === g} onClick={() => pick(g.id)}>
                {g.name} <span>{g.count}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="items-list">
          {!open && group && (
            <button type="button" className="items-back" onClick={() => pick("")}>
              {query ? "Look in every kind" : `All ${GROUPS.length} kinds`}
            </button>
          )}
          <p className="items-count" role="status">
            {open ? "A few of each kind. Open one to see all of it." : `${found.length} ${found.length === 1 ? "item" : "items"}${query ? ` for “${query}”` : ""}${group ? ` in ${inside(group.name)}` : query && found.length > 1 ? ", closest first" : ""}`}
          </p>
          {without && found.length > 0 && <p className="items-without">The list doesn't say “{without}” for {found.length === 1 ? "this" : "these"}. Ask to be sure.</p>}
          {say && <p className="items-without">{say}</p>}
          {!open && drawn && (
            <Link className="items-drawn" to={`${BASE}${drawn.to}`}>
              {drawn.say}
            </Link>
          )}
          {!open && found.length === 0 && (
            <div className="items-none">
              <h2>Nothing listed for “{query}”</h2>
              <p>Try just the size, or part of the code.</p>
              <button
                type="button"
                className="button"
                onClick={() => ask({ name: `“${query}”`, rows: [["Looking for", query]], question: "Do you carry this? I couldn't find it on the list." })}
              >
                Ask Evertrade if they carry it
              </button>
            </div>
          )}
          {!open && found.length > 0 && (
            <section className="items-group">
              {group && !query && <h2>{group.name}</h2>}
              <ul className="rows">
                {found.map((i) => (
                  <ItemRow key={`${i.id}${query}`} one={i} asked={query} without={without} />
                ))}
              </ul>
            </section>
          )}
          {open &&
            GROUPS.map((g) => (
              <section key={g.id} className="items-group items-taste" aria-labelledby={`g-${g.id}`}>
                <h2 id={`g-${g.id}`}>{g.name}</h2>
                <ul className="rows">
                  {ITEMS.filter((i) => i.group === g.id)
                    .slice(0, 3)
                    .map((i) => (
                      <ItemRow key={i.id} one={i} />
                    ))}
                </ul>
                <button type="button" className="items-more" onClick={() => pick(g.id)}>
                  All {g.count} in {inside(g.name)}
                </button>
              </section>
            ))}
          <p className="items-end">
            This is the list Evertrade published in October 2024. To check an item today, call <a href={CONTACT.tel}>{CONTACT.phone}</a>.
          </p>
        </div>
      </div>
    </div>
  );
}
