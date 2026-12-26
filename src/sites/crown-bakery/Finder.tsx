import { ChevronRight, Search, X } from "lucide-react";
import { Fragment, useId, useRef, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { BreadArt, type BreadArtName } from "./BreadArt";
import { CakeTop } from "./CakeTop";
import { BASE, Photo } from "./Frame";
import { find, reading } from "./find";
import { bands, noticeText, pages, type Group, type Item, type Page } from "./menu";
import { artisan } from "./opening";
import { aboutSize } from "./sizes";
import { useShop } from "./state";

/** On a phone, a group longer than this shows its first six until it's opened. Search covers all of them. */
const LONG = 8;
const SHORT = 6;
const MORE: Record<string, string> = { Specialty: "specialty donuts", "For a party": "for a party" };

/** The four artisan breads are few enough to draw beside their names. */
const DRAWN: Record<string, BreadArtName> = { "French Baguette": "baguette", "Sourdough Boule": "boule", Ciabatta: "ciabatta", Bagels: "bagels" };

const PICTURE = {
  ube: "Ube cream being piped onto purple-glazed donuts, with a row topped in toasted coconut",
  guamcake: "Round cake with the Guam flag printed on top, edged in red piping",
  slices: "Slices of dark pumpernickel and a lighter bread, fanned out on a wooden board",
};

function Row({ item, side, detail, art, usual, bulk, typed }: { item: Item; side?: string | null; detail?: string; art?: BreadArtName; usual?: string; bulk?: boolean; typed?: string }) {
  const { ask } = useShop();
  const from = item.twin && `On the ${item.twin.toLowerCase()} menu`;
  const notice = noticeText(item);
  const under = [from, item.options, notice?.replace(/\u00a0/g, " ") !== usual && notice].filter(Boolean).join(". ");
  return (
    <li>
      <button type="button" onClick={() => ask({ kind: "item", item, bulk, typed })}>
        {art && <BreadArt name={art} className="cb-item-art" />}
        <span className="cb-item">
          <span className="cb-item-name">{item.name}</span>
          {(detail || under || item.vegan) && " "}
          {detail && <span className="cb-item-more">{detail}</span>}
          {(under || item.vegan) && (
            <span className="cb-item-more">
              {under}
              {under && item.vegan && ". "}
              {item.vegan && <span className="cb-nowrap">Vegan-friendly</span>}
            </span>
          )}
        </span>
        {side && <span className="cb-item-side">{side}</span>}
        <ChevronRight size={20} aria-hidden="true" />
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
  // Beside a short list the photo stands on its right; with a long one it goes under the title, so the rows keep both columns.
  const tucked = group.items.length > SHORT;
  const photo = group.photo && (
    <Photo
      name={group.photo}
      className={tucked ? `cb-group-photo cb-photo-${group.photo}` : ""}
      alt={PICTURE[group.photo]}
      sizes={tucked ? "(max-width: 699px) 100vw, 330px" : "(max-width: 699px) 100vw, 420px"}
      fallback={group.photo === "ube" ? <BreadArt name="donut" /> : group.photo === "slices" ? <BreadArt name="rye" /> : <CakeTop w={9} h={9} round />}
    />
  );
  return (
    <section className="cb-group" data-drawn={lead || undefined} data-photo={(tucked && group.photo) || undefined}>
      <div className="cb-group-head">
        <h2>{group.title}</h2>
        {group.note && (
          <p>
            {group.note} {lead && line}
          </p>
        )}
        {group.art && <BreadArt name={group.art} className="cb-group-art" />}
      </div>
      {tucked && photo}
      <div className={photo && !tucked ? "cb-group-pair" : "cb-group-list"}>
        <ul className="cb-rows" data-short={long || undefined}>
          {group.items.map((item) => (
            <Row key={item.id} item={item} side={lead ? ticket[0] : null} usual={group.usual} art={lead ? DRAWN[item.name] : undefined} />
          ))}
        </ul>
        {long && (
          <button type="button" className="cb-textlink cb-more" onClick={() => setOpen(true)}>
            {group.items.length - SHORT} more {MORE[group.title] ?? group.title.toLowerCase()}
          </button>
        )}
        {!tucked && photo}
      </div>
    </section>
  );
}

const KITCHEN = `${BASE}#kitchen`;

/** Jump links, a search that stays in reach until the list ends, and everything on the page. Each line opens one question. */
export function Finder({ page, children }: { page: Page; /** How to order, set after the cake lists and reached from the jump row. */ children?: ReactNode }) {
  const { ask } = useShop();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const top = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const { noun, items, example } = pages[page];
  const words = query.trim();
  // A chef types "wholesale" or "20 dozen buns": the kitchen list first, then the bread they named.
  const { kitchen, serves, over } = reading(page, words);
  const { found, made, close, closeTitle } = find(page, words);
  const others = words ? (Object.keys(pages) as Page[]).filter((key) => key !== page).map((key) => ({ key, hits: find(key, words).found })).filter(({ hits }) => hits.length > 0) : [];
  const nothing = found.length === 0 && !kitchen && !serves;
  const list = (items: Item[]) => (
    <ul className="cb-rows">
      {items.map((item) => (
        <Row key={item.id} item={item} detail={item.about} bulk={kitchen && page === "breads"} typed={words} />
      ))}
    </ul>
  );
  const jumps: [string, string][] =
    bands[page].length > 1 ? bands[page].flatMap((b): [string, string][] => [...(b.label ? ([[b.id, b.label]] as [string, string][]) : []), ...(b.then && children ? ([["ordering", "Ordering"]] as [string, string][]) : [])]) : [];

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
          {page === "breads" && <Link to={KITCHEN}>Buying for a kitchen?</Link>}
        </nav>
      )}
      <label className="cb-wrap cb-search-label" htmlFor={id}>
        Search the {items.length} {noun}
      </label>
      <div ref={top} />
      <div className="cb-search">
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
        {!words ? "Pick an item to ask about it." : over ? "The largest cake serves about 60 to 80." : serves && !found.length ? "This size serves that many." : kitchen && !found.length ? "For regular orders, see the kitchen list." : `${found.length} found`}
      </p>
      {kitchen && (
        <div className="cb-wrap cb-trade">
          <Link className="cb-button" to={KITCHEN}>
            Bread for a kitchen
          </Link>
        </div>
      )}

      {!words &&
        bands[page].map((band) => (
          <Fragment key={band.id}>
          <div id={band.id} className={`cb-band ${band.ground === "dark" ? "on-dark" : ""}`} data-ground={band.ground}>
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
          {band.then && children}
          </Fragment>
        ))}

      {serves && (
        <div className="cb-wrap cb-serves">
          <button type="button" className="cb-button" onClick={() => ask({ ...aboutSize(serves), typed: words })}>
            {serves.name}, serves about {serves.serves.replace("–", " to ")}
          </button>
        </div>
      )}
      {found.length > 0 && <div className="cb-wrap cb-results">{list(found)}</div>}
      {words && (
        <div className="cb-wrap cb-empty">
          {nothing && (
            <>
              <h2>{made.length > 0 ? `Nothing called “${words}”.` : `No “${words}” in the ${noun}.`}</h2>
              <button type="button" className="cb-button" onClick={() => ask({ kind: "search", words, page })}>
                Ask the bakery about it
              </button>
            </>
          )}
          {made.length > 0 && (
            <section className="cb-more-results">
              <h2>Made with it</h2>
              {list(made)}
            </section>
          )}
          {close.length > 0 && (
            <section className="cb-more-results">
              <h2>{closeTitle}</h2>
              {list(close)}
            </section>
          )}
          {others.map(({ key, hits }) => (
            <Link key={key} className="cb-elsewhere" to={`${BASE}/${key}?q=${encodeURIComponent(words)}`}>
              {hits.length === 1 ? hits[0]!.name : `${hits.length} matches`} in {pages[key].label}
              <ChevronRight size={20} aria-hidden="true" />
            </Link>
          ))}
          <div className="cb-empty-actions">
            <button type="button" className="cb-textlink" onClick={clear}>
              Show all {items.length}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
