import { ChevronRight, Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { BreadArt } from "./BreadArt";
import { CakeTop } from "./CakeTop";
import { BASE, Photo } from "./Frame";
import { bands, find, noticeText, pages, type Group, type Item, type Page } from "./menu";
import { artisan } from "./opening";
import { useShop } from "./state";

/** On a phone, a group longer than this shows its first six until it's opened. Search covers all of them. */
const LONG = 10;
const SHORT = 6;

const PICTURE = {
  ube: "Ube cream being piped onto purple-glazed donuts, with a row topped in toasted coconut",
  haupia: "Haupia Sunrise cake covered in coconut, with its name piped on top, surrounded by coconuts, mangoes and guava",
};

function Row({ item, side, detail }: { item: Item; side?: string | null; detail?: string }) {
  const { ask } = useShop();
  const from = item.twin && `On the ${item.twin.toLowerCase()} menu`;
  const under = [from, item.options, noticeText(item)].filter(Boolean).join(". ");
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
  const long = group.items.length > LONG && !open;
  const { line, ticket } = artisan(now);
  const lead = group.items[0]?.lead === "artisan";
  // Beside a short list the photo stands on its right; a long one takes it under the title, so the rows keep both columns.
  const tucked = group.items.length > LONG;
  const photo = group.photo && (
    <Photo name={group.photo} alt={PICTURE[group.photo]} sizes={tucked ? "(max-width: 699px) 100vw, 330px" : "(max-width: 699px) 100vw, 420px"} fallback={group.photo === "ube" ? <BreadArt name="donut" /> : <CakeTop w={9} h={9} round />} />
  );
  return (
    <section className="cb-group">
      <div className="cb-group-head">
        <h2>{group.title}</h2>
        {group.note && (
          <p>
            {group.note} {lead && line}
          </p>
        )}
        {group.art && <BreadArt name={group.art} className="cb-group-art" />}
        {tucked && photo}
      </div>
      <div className={photo && !tucked ? "cb-group-pair" : undefined}>
        <ul className="cb-rows" data-short={long || undefined}>
          {group.items.map((item) => (
            <Row key={item.id} item={item} side={lead ? ticket[0] : null} />
          ))}
        </ul>
        {long && (
          <button type="button" className="cb-textlink cb-more" onClick={() => setOpen(true)}>
            {group.items.length - SHORT} more {group.title === "Specialty" ? "specialty donuts" : group.title.toLowerCase()}
          </button>
        )}
        {!tucked && photo}
      </div>
    </section>
  );
}

/** Jump links, a search that stays in reach until the list ends, and everything on the page. Each line opens one question. */
export function Finder({ page, children }: { page: Page; /** Set between the search and the lists. */ children?: ReactNode }) {
  const { ask } = useShop();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const top = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const { noun, items, example } = pages[page];
  const words = query.trim();
  const found = words ? find(page, words) : [];
  const others = words
    ? (Object.keys(pages) as Page[]).filter((key) => key !== page).map((key) => ({ key, hits: find(key, words) })).filter(({ hits }) => hits.length > 0)
    : [];
  // What stands between the search and the lists is for reading, so the search waits until it has gone by.
  const between = useRef<HTMLDivElement>(null);
  const [loose, setLoose] = useState(children !== undefined);
  const reading = children !== undefined && !words;
  useEffect(() => {
    if (!reading || !between.current) return;
    // Everything below the screen counts as seen, so a jump link that skips right past it is noticed too.
    const seen = new IntersectionObserver(([entry]) => entry && setLoose(entry.isIntersecting), { rootMargin: "-100px 0px 1000000px 0px" });
    seen.observe(between.current);
    return () => seen.disconnect();
  }, [reading]);
  const jumps: [string, string][] = bands[page].length > 1 ? bands[page].map((b) => [b.id, b.label]) : [];

  function type(next: string) {
    // Replaces this page's own entry, so Back leaves the page instead of undoing letters.
    setParams(next ? { q: next } : {}, { replace: true });
    // The box goes to the top of the screen, so the first results clear a phone keyboard.
    const mark = top.current;
    if (next && mark && (mark.getBoundingClientRect().top < 0 || window.matchMedia("(max-width: 699px)").matches)) requestAnimationFrame(() => window.scrollTo({ top: window.scrollY + mark.getBoundingClientRect().top, behavior: "instant" }));
  }
  function clear() {
    type("");
    input.current?.focus();
  }

  return (
    <div className="cb-finder" data-searching={words ? "" : undefined}>
      {jumps.length > 0 && (
        <nav className="cb-wrap cb-jumps" aria-label="On this page">
          {jumps.map(([to, label]) => (
            <a key={to} href={`#${to}`}>
              {label}
            </a>
          ))}
        </nav>
      )}
      <label className="cb-wrap cb-search-label" htmlFor={id}>
        Search the {items.length} {noun}
      </label>
      <div ref={top} />
      <div className="cb-search" data-loose={(reading && loose) || undefined}>
        <div className="cb-wrap">
          <div className="cb-search-box">
            <Search size={20} aria-hidden="true" />
            <input ref={input} id={id} type="search" autoComplete="off" spellCheck={false} enterKeyHint="search" placeholder={example} value={query} onChange={(e) => type(e.target.value)} />
            {query && (
              <button type="button" onClick={clear} aria-label="Clear search">
                <X size={20} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
      <p className="cb-wrap cb-count" role="status">
        {words ? `${found.length} found` : "Pick an item to ask about it."}
      </p>

      {reading && <div ref={between}>{children}</div>}
      {!words &&
        bands[page].map((band) => (
          <div key={band.id} id={band.id} className={`cb-band ${band.ground === "dark" ? "on-dark" : ""}`} data-ground={band.ground}>
            {band.photo && (
              <Photo
                name={band.photo}
                className="cb-band-photo"
                alt="Cream horns in paper sleeves, dipped in chocolate with sprinkles and nuts"
                sizes="(max-width: 999px) 100vw, 460px"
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
