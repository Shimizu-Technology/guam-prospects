import { useEffect, useMemo, useState } from "react";
import { useNavigationType, useSearchParams } from "react-router";
import { CONTACT, GROUPS, ITEMS, search, useAsk } from "../lib";
import { ItemRow } from "../parts";

export function Items() {
  const [params, setParams] = useSearchParams();
  const ask = useAsk();
  const asked = params.get("q") ?? "";
  // The field keeps its own text so typing never waits on the address bar. Back and forward set it.
  const [query, setQuery] = useState(asked);
  const moved = useNavigationType() === "POP";
  useEffect(() => {
    if (moved) setQuery(asked);
  }, [moved, asked]);
  const group = GROUPS.some((g) => g.id === params.get("in")) ? params.get("in")! : "";
  const found = useMemo(() => search(query, group), [query, group]);
  const open = !query.trim() && !group;

  function set(next: { q?: string; in?: string }, replace = false) {
    if (next.q !== undefined) setQuery(next.q);
    const merged = { q: query, in: group, ...next };
    const clean = Object.fromEntries(Object.entries(merged).filter(([, v]) => v));
    setParams(clean, { replace, preventScrollReset: true });
  }
  function openGroup(id: string) {
    set({ in: id });
    window.scrollTo(0, 0);
  }

  return (
    <div className="items">
      <div className="items-head">
        <div className="wide">
          <h1>All {ITEMS.length} items</h1>
          <div className="items-tools">
            <div className="items-search">
              <label htmlFor="find">Size, name or code</label>
              <input id="find" type="search" value={query} onChange={(e) => set({ q: e.target.value }, true)} placeholder="16 oz, half pan, KE-BHC99" autoComplete="off" autoCapitalize="off" spellCheck={false} />
              {query && (
                <button type="button" onClick={() => set({ q: "" }, true)}>
                  Clear
                </button>
              )}
            </div>
            <div className="items-select">
              <label htmlFor="group">Kind</label>
              <select id="group" value={group} onChange={(e) => set({ in: e.target.value })}>
                <option value="">Everything</option>
                {GROUPS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.count})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
      <div className="wide items-grid">
        <ul className="items-rail" aria-label="Kinds of item">
          <li>
            <button type="button" aria-pressed={!group} onClick={() => set({ in: "" })}>
              Everything <span>{ITEMS.length}</span>
            </button>
          </li>
          {GROUPS.map((g) => (
            <li key={g.id}>
              <button type="button" aria-pressed={group === g.id} onClick={() => set({ in: g.id })}>
                {g.name} <span>{g.count}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="items-list">
          <p className="items-count" role="status">
            {open ? "A few of each kind. Open one to see all of it." : `${found.length} ${found.length === 1 ? "item" : "items"}${query.trim() ? ` for “${query.trim()}”` : ""}`}
          </p>
          {found.length === 0 && (
            <div className="items-none">
              <h2>Nothing listed for “{query.trim()}”</h2>
              <p>
                Try just the size, or part of the code.{" "}
                {group && (
                  <button type="button" onClick={() => set({ in: "" })}>
                    Look in every kind
                  </button>
                )}
              </p>
              <button
                type="button"
                className="button"
                onClick={() => ask({ name: `“${query.trim()}”`, rows: [["Looking for", query.trim()]], question: "Do you carry this? I couldn't find it on the list." })}
              >
                Ask Evertrade if they carry it
              </button>
            </div>
          )}
          {GROUPS.map((g) => {
            const rows = found.filter((i) => i.group === g.id);
            if (!rows.length) return null;
            const shown = open ? rows.slice(0, 3) : rows;
            return (
              <section key={g.id} className="items-group" aria-labelledby={`g-${g.id}`}>
                <h2 id={`g-${g.id}`}>{g.name}</h2>
                <ul className="rows">
                  {shown.map((i) => (
                    <ItemRow key={i.id} one={i} />
                  ))}
                </ul>
                {open && rows.length > shown.length && (
                  <button type="button" className="items-more" onClick={() => openGroup(g.id)}>
                    All {rows.length} in {g.name.toLowerCase().replace("libbey", "Libbey")}
                  </button>
                )}
              </section>
            );
          })}
          <p className="items-end">
            This is the list Evertrade published in October 2024. To check an item today, call <a href={CONTACT.tel}>{CONTACT.phone}</a>.
          </p>
        </div>
      </div>
    </div>
  );
}
