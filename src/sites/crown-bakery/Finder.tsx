import { ChevronDown, ChevronRight, Search, X } from "lucide-react";
import { createContext, Fragment, useContext, useDeferredValue, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { BreadArt, type BreadArtName } from "./BreadArt";
import { CakeTop } from "./CakeTop";
import { BASE, CakeToday, CALL, Jump, Photo } from "./Frame";
import { find } from "./find";
import { bands, noticeText, pages, type Group, type Item, type Page } from "./menu";
import { artisan } from "./opening";
import { weekdayIndex } from "./order-clock";
import { aboutSize } from "./sizes";
import { useShop, type Asking } from "./state";

const PHONE = "(max-width: 699px)";
const onPhone = {
  watch: (changed: () => void) => {
    const media = window.matchMedia(PHONE);
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  },
  now: () => window.matchMedia(PHONE).matches,
};
/** Asks about a row with the words in the search box at that moment, even mid-word. */
const AskHere = createContext<(about: Asking) => void>(() => {});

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

function Row({ item, side, detail, art, usual, bulk }: { item: Item; side?: string | null; detail?: string; art?: BreadArtName; usual?: string; bulk?: boolean }) {
  const ask = useContext(AskHere);
  const from = item.twin && `On the ${item.twin.toLowerCase()} menu`;
  const notice = noticeText(item);
  const under = [from, item.options, notice?.replace(/\u00a0/g, " ") !== usual && notice].filter(Boolean).join(". ");
  return (
    <li>
      <button type="button" onClick={() => ask({ kind: "item", item, bulk })}>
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

function GroupList({ group, folded, onFold }: { group: Group; /** On a phone, only its heading and count until it's opened. */ folded?: boolean; onFold: () => void }) {
  const { now } = useShop();
  const [open, setOpen] = useState(false);
  const phone = useSyncExternalStore(onPhone.watch, onPhone.now);
  const list = useId();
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
  if (group.folds && phone) {
    return (
      <section className="cb-group cb-fold">
        <h2>
          <button type="button" aria-expanded={!folded} aria-controls={list} onClick={onFold}>
            {group.title} <span>{group.items.length}</span>
            <ChevronDown size={24} aria-hidden="true" />
          </button>
        </h2>
        <ul id={list} className="cb-rows" hidden={folded}>
          {!folded && group.items.map((item) => <Row key={item.id} item={item} usual={group.usual} />)}
        </ul>
      </section>
    );
  }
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
  const { ask, now } = useShop();
  const [params, setParams] = useSearchParams();
  const url = params.get("q") ?? "";
  // The box owns what's typed, so a slow phone never drops a letter. The address follows a moment later.
  const [query, setQuery] = useState(url);
  const saved = useRef(url);
  const latest = useRef(query);
  const timer = useRef(0);
  const top = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const id = useId();
  const { noun, items, example } = pages[page];
  const words = useDeferredValue(query).trim();
  const today = weekdayIndex(now.today);
  // A chef types "wholesale" or "20 dozen buns": the kitchen list first, then the bread they named.
  const { found, made, close, closeTitle, kitchen, serves, tell, none, ready } = find(page, words, today);
  const others = words ? (Object.keys(pages) as Page[]).filter((key) => key !== page).map((key) => ({ key, hits: find(key, words, today).found })).filter(({ hits }) => hits.length > 0) : [];
  const nothing = found.length === 0 && made.length === 0 && !serves && !ready && !(kitchen && page === "breads");
  const list = (items: Item[]) => (
    <ul className="cb-rows">
      {items.map((item) => (
        <Row key={item.id} item={item} detail={item.about} bulk={kitchen && page === "breads"} />
      ))}
    </ul>
  );
  const jumps: [string, string][] =
    bands[page].length > 1 ? bands[page].flatMap((b): [string, string][] => [...(b.label ? ([[b.id, b.label]] as [string, string][]) : []), ...(b.then && children ? ([["ordering", "Ordering"]] as [string, string][]) : [])]) : [];

  // Back, Forward and the menu change the address without typing.
  useEffect(() => {
    if (url === saved.current) return;
    window.clearTimeout(timer.current);
    saved.current = latest.current = url;
    setQuery(url);
  }, [url]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  /** Puts the words in the address. It replaces this page's own entry, so Back leaves the page instead of undoing letters. */
  function save() {
    window.clearTimeout(timer.current);
    if (latest.current === saved.current) return;
    saved.current = latest.current;
    setParams(saved.current ? { q: saved.current } : {}, { replace: true });
  }
  function type(next: string) {
    setQuery(next);
    latest.current = next;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(save, 350);
    // The box goes to the top of the screen, so the first results clear a phone keyboard.
    const mark = top.current;
    if (next && mark && (mark.getBoundingClientRect().top < 0 || onPhone.now())) requestAnimationFrame(() => window.scrollTo({ top: window.scrollY + mark.getBoundingClientRect().top, behavior: "instant" }));
  }
  function clear() {
    type("");
    save();
    input.current?.focus();
  }
  /** The address is settled before a sheet adds its own step to the history. */
  function askHere(about: Asking) {
    save();
    const typed = latest.current.trim();
    ask(about.kind === "search" ? { ...about, words: typed || about.words } : typed ? { ...about, typed } : about);
  }
  const fold = (title: string, open?: boolean) =>
    setOpened((was) => {
      const next = new Set(was);
      if (open ?? !was.has(title)) next.add(title);
      else next.delete(title);
      return next;
    });

  const count = found.length + made.length;
  const status = !words
    ? "Pick an item to ask about it."
    : count > 0
      ? `${count} found`
      : tell
        ? `${tell.title} ${tell.line}`
        : serves
          ? "This size serves that many."
          : ready
            ? "Most flavors are ready made as 9-inch rounds."
            : kitchen
              ? "For regular orders, see the kitchen list."
              : "0 found";

  return (
    <AskHere value={askHere}>
    <div className="cb-finder" data-searching={words ? "" : undefined}>
      {jumps.length > 0 && (
        <nav className="cb-wrap cb-jumps" aria-label="On this page">
          {jumps.map(([to, label]) => (
            <Jump key={to} to={to} onClick={() => bands[page].find((b) => b.id === to)?.groups.forEach((g) => g.folds && fold(g.title, true))}>
              {label}
            </Jump>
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
            <input ref={input} id={id} type="search" autoComplete="off" spellCheck={false} enterKeyHint="search" placeholder={example} value={query} onChange={(e) => type(e.target.value)} onBlur={save} />
            {query && (
              <button type="button" onClick={clear} aria-label="Clear search">
                <X size={20} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
      {/* The answer below says it on screen. */}
      <p className={count === 0 && (tell || ready) ? "cb-sr" : "cb-wrap cb-count"} role="status">
        {status}
      </p>
      {words && ready && (
        <div className="cb-wrap cb-tell">
          <CakeToday heading="h2" />
        </div>
      )}
      {words && tell && !ready && (
        <div className="cb-wrap cb-tell">
          <h2>{tell.title}</h2>
          <p>{tell.line}</p>
          {tell.call && (
            <a className="cb-textlink" href={`tel:${CALL.tel}`}>
              Call {CALL.label}
            </a>
          )}
        </div>
      )}
      {kitchen && page === "breads" && (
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
                <GroupList key={g.title} group={g} folded={!opened.has(g.title)} onFold={() => fold(g.title)} />
              ))}
            </div>
          </div>
          {band.then && children}
          </Fragment>
        ))}

      {serves && (
        <div className="cb-wrap cb-serves">
          <button type="button" className="cb-button" onClick={() => askHere(aboutSize(serves))}>
            {serves.name}, serves about {serves.serves.replace("–", " to ")}
          </button>
        </div>
      )}
      {found.length > 0 && <div className="cb-wrap cb-results">{list(found)}</div>}
      {words && (
        <div className="cb-wrap cb-empty">
          {nothing && (
            <>
              {!tell && <h2>{none}</h2>}
              <button type="button" className="cb-button" onClick={() => askHere({ kind: "search", words, page })}>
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
            {!nothing && found.length > 0 && (
              <button type="button" className="cb-textlink" onClick={() => askHere({ kind: "search", words, page })}>
                Ask about something else
              </button>
            )}
            {kitchen && page !== "breads" && (
              <Link className="cb-textlink" to={KITCHEN}>
                Bread for a kitchen
              </Link>
            )}
            <button type="button" className="cb-textlink" onClick={clear}>
              Show all {items.length}
            </button>
          </div>
        </div>
      )}
    </div>
    </AskHere>
  );
}
