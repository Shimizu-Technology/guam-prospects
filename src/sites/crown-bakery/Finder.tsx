import { ChevronRight, Search, X } from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { BASE } from "./Frame";
import { matches, pages, type Item } from "./menu";
import { useShop } from "./state";

/** On a phone, a long group shows this many until it's opened. The search always covers all of them. */
const SHORT = 5;

/** A searchable list. Each line opens one question about that one thing. */
export function Finder({ page, aside, art }: { page: keyof typeof pages; aside?: (item: Item) => string | null; art?: (group: string) => ReactNode }) {
  const { ask } = useShop();
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const [opened, setOpened] = useState<string[]>([]);
  const id = useId();
  const { groups, noun } = pages[page];
  const words = query.trim();
  const shown = groups.map((g) => ({ ...g, items: g.items.filter((item) => matches(item, words)) })).filter((g) => g.items.length > 0);
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const count = shown.reduce((n, g) => n + g.items.length, 0);
  const elsewhere = count === 0 ? (Object.keys(pages) as (keyof typeof pages)[]).filter((key) => key !== page && pages[key].groups.some((g) => g.items.some((item) => matches(item, words)))) : [];

  function clear() {
    setQuery("");
    input.current?.focus();
  }

  return (
    <div className="cb-finder">
      <div className="cb-search">
        <label htmlFor={id}>Search the {total} {noun}</label>
        <div className="cb-search-box">
          <Search size={20} aria-hidden="true" />
          <input ref={input} id={id} type="search" autoComplete="off" spellCheck={false} enterKeyHint="search" value={query} onChange={(e) => setQuery(e.target.value)} />
          {query && (
            <button type="button" onClick={clear} aria-label="Clear search">
              <X size={20} aria-hidden="true" />
            </button>
          )}
        </div>
        <p role="status">{words ? `${count} found` : "Tap a name to ask about it."}</p>
      </div>
      {shown.map((g) => (
        <section key={g.title} className="cb-group">
          <div className="cb-group-head">
            <h2>{g.title}</h2>
            {g.note && <p>{g.note}</p>}
            {art?.(g.title)}
          </div>
          <ul data-short={(!words && g.items.length > SHORT + 1 && !opened.includes(g.title)) || undefined}>
            {g.items.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => ask({ kind: "item", item })}>
                  <span className="cb-item-name">{item.name}</span>
                  {aside?.(item) ? <span className="cb-item-side">{aside(item)}</span> : <ChevronRight size={20} aria-hidden="true" />}
                </button>
              </li>
            ))}
          </ul>
          {!words && g.items.length > SHORT + 1 && !opened.includes(g.title) && (
            <button type="button" className="cb-textlink cb-more" onClick={() => setOpened([...opened, g.title])}>
              {g.items.length - SHORT} more in {g.title.toLowerCase()}
            </button>
          )}
        </section>
      ))}
      {count === 0 && (
        <div className="cb-empty">
          <h2>No “{words}” in the {noun}.</h2>
          {elsewhere.length > 0 && (
            <p>
              It’s on another page:{" "}
              {elsewhere.map((key, i) => (
                <span key={key}>
                  {i > 0 && ", "}
                  <Link to={`${BASE}/${key}`}>{pages[key].label.toLowerCase()}</Link>
                </span>
              ))}
              .
            </p>
          )}
          <div className="cb-empty-actions">
            <button type="button" className="cb-button" onClick={() => ask({ kind: "search", words })}>
              Ask the bakery about it
            </button>
            <button type="button" className="cb-textlink" onClick={clear}>
              Show all {total}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
