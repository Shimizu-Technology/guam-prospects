import { ChevronRight, Search, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { BreadArt } from "./BreadArt";
import { BASE, Photo } from "./Frame";
import { bands, find, noticeText, pages, type Group, type Item, type Page } from "./menu";
import { holidayOn, shortDate } from "./order-clock";
import { useShop } from "./state";

/** On a phone, a long group shows this many until it's opened. The search always covers all of them. */
const SHORT = 6;

function Row({ item, side, detail }: { item: Item; side?: string | null; detail?: string }) {
  const { ask } = useShop();
  const under = [item.options, noticeText(item)].filter(Boolean).join(". ");
  return (
    <li>
      <button type="button" onClick={() => ask({ kind: "item", item })}>
        <span className="cb-item">
          <span className="cb-item-name">{item.name}</span>
          {(detail || under) && " "}
          {detail && <span className="cb-item-more">{detail}</span>}
          {under && <span className="cb-item-more">{under}</span>}
        </span>
        {side ? <span className="cb-item-side">{side}</span> : <ChevronRight size={20} aria-hidden="true" />}
      </button>
    </li>
  );
}

function GroupList({ group }: { group: Group }) {
  const { now } = useShop();
  const [open, setOpen] = useState(false);
  const long = group.layout === "rows" && group.items.length > SHORT + 1 && !open;
  const side = (item: Item) => (item.lead !== "artisan" ? null : holidayOn(now.artisanDay) ? "Call first" : `Ready ${shortDate(now.artisanDay)}`);
  return (
    <section className="cb-group">
      <div className="cb-group-head">
        <h2>{group.title}</h2>
        {group.note && <p>{group.note}</p>}
        {group.art && <BreadArt name={group.art} className="cb-group-art" />}
      </div>
      <div>
        <ul className={`cb-${group.layout}`} data-short={long || undefined}>
          {group.items.map((item) => (
            <Row key={item.id} item={item} side={side(item)} />
          ))}
        </ul>
        {long && (
          <button type="button" className="cb-textlink cb-more" onClick={() => setOpen(true)}>
            {group.items.length - SHORT} more {group.title.toLowerCase()}
          </button>
        )}
      </div>
    </section>
  );
}

/** Jump links, a search that stays in reach, and everything on the page. Each line opens one question. */
export function Finder({ page, more }: { page: Page; more?: [id: string, label: string] }) {
  const { ask } = useShop();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const top = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const { noun, items } = pages[page];
  const words = query.trim();
  const found = words ? find(page, words) : [];
  const others = words
    ? (Object.keys(pages) as Page[]).filter((key) => key !== page).map((key) => ({ key, hits: find(key, words) })).filter(({ hits }) => hits.length > 0)
    : [];
  const jumps: [string, string][] = [...(bands[page].length > 1 ? bands[page].map((b): [string, string] => [b.id, b.label]) : []), ...(more ? [more] : [])];

  function type(next: string) {
    // Replaces this page's own entry, so Back leaves the page instead of undoing letters.
    setParams(next ? { q: next } : {}, { replace: true });
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ behavior: "instant" });
  }
  function clear() {
    type("");
    input.current?.focus();
  }

  return (
    <div className="cb-finder" ref={top}>
      {jumps.length > 0 && (
        <nav className="cb-wrap cb-jumps" aria-label="On this page">
          {jumps.map(([to, label]) => (
            <a key={to} href={`#${to}`}>
              {label}
            </a>
          ))}
        </nav>
      )}
      <div className="cb-search">
        <div className="cb-wrap">
          <label htmlFor={id}>
            Search the {items.length} {noun}
          </label>
          <div className="cb-search-box">
            <Search size={20} aria-hidden="true" />
            <input ref={input} id={id} type="search" autoComplete="off" spellCheck={false} enterKeyHint="search" value={query} onChange={(e) => type(e.target.value)} />
            {query && (
              <button type="button" onClick={clear} aria-label="Clear search">
                <X size={20} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
      <p className="cb-wrap cb-count" role="status">
        {words ? `${found.length} found` : "Tap a name to ask about it."}
      </p>

      {!words &&
        bands[page].map((band) => (
          <div key={band.id} id={band.id} className={`cb-band ${band.ground === "dark" ? "on-dark" : ""}`} data-ground={band.ground}>
            {band.photo && (
              <Photo
                name={band.photo}
                className="cb-band-photo"
                alt="Cream horns in paper sleeves, dipped in chocolate with sprinkles and nuts"
                sizes="(max-width: 699px) 100vw, 300px"
                fallback={<BreadArt name="ensaymada" />}
              />
            )}
            <div className="cb-wrap">
              {band.groups.map((g) => (
                <GroupList key={g.title} group={g} />
              ))}
            </div>
          </div>
        ))}

      {found.length > 0 && (
        <div className="cb-wrap cb-results">
          <ul className="cb-rows">
            {found.map((item) => (
              <Row key={item.id} item={item} detail={item.about} />
            ))}
          </ul>
        </div>
      )}
      {words && (
        <div className="cb-wrap cb-empty">
          {found.length === 0 && <h2>No “{words}” in the {noun}.</h2>}
          {others.map(({ key, hits }) => (
            <Link key={key} className="cb-elsewhere" to={`${BASE}/${key}?q=${encodeURIComponent(words)}`}>
              {hits.length === 1 ? hits[0]!.name : `${hits.length} matches`} in {pages[key].label}
              <ChevronRight size={20} aria-hidden="true" />
            </Link>
          ))}
          <div className="cb-empty-actions">
            {found.length === 0 && (
              <button type="button" className="cb-button" onClick={() => ask({ kind: "search", words })}>
                Ask the bakery about it
              </button>
            )}
            <button type="button" className="cb-textlink" onClick={clear}>
              Show all {items.length}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
