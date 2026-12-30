import { ChevronDown, ChevronRight, Search, X } from "lucide-react";
import { createContext, Fragment, useContext, useDeferredValue, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router";
import { BreadArt, type BreadArtName } from "./BreadArt";
import { BASE, Jump, Photo, SEARCH_ID } from "./Frame";
import { bands, FILLINGS, FROSTINGS, noticeText, pages, type Group, type Item, type Page } from "./menu";
import { artisanLine } from "./opening";
import type { Found } from "./search";
import { restrict } from "./restriction";
import { aboutSize } from "./sizes";
import { useShop, type Asking } from "./state";
import { useSearch } from "./use-search";

const PHONE = "(max-width: 699px)";
const onPhone = {
  watch: (changed: () => void) => {
    const media = window.matchMedia(PHONE);
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  },
  now: () => window.matchMedia(PHONE).matches,
};
const toTop = (mark: HTMLElement) => window.scrollTo({ top: window.scrollY + mark.getBoundingClientRect().top, behavior: "instant" });
/** Tabbing up the page can stop on a row that's still under the search bar. This brings it out. */
function clearOfBar(control: HTMLElement) {
  requestAnimationFrame(() => {
    const bar = control.closest(".cb-finder")?.querySelector(".cb-search");
    if (!bar || bar.contains(control) || !control.matches(":focus-visible")) return;
    const hidden = bar.getBoundingClientRect().bottom + 8 - control.getBoundingClientRect().top;
    if (hidden > 0 && control.getBoundingClientRect().bottom > bar.getBoundingClientRect().top) window.scrollBy({ top: -hidden, behavior: "instant" });
  });
}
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
  slices: "Slices of dark pumpernickel and a lighter bread, fanned out on a wooden board",
};

function Row({ item, detail, art, usual, closest, found }: { item: Item; closest?: boolean; /** In search results, where nothing above says which menu it is on. */ found?: boolean; detail?: string; art?: BreadArtName; usual?: string }) {
  const ask = useContext(AskHere);
  const from = found && item.twin && `On the ${item.twin.toLowerCase()} menu`;
  const notice = noticeText(item);
  // Among other breads, the row says which one needs its days.
  const ahead = found && item.lead === "artisan" ? "Two days ahead" : null;
  const under = [from, item.options, notice?.replace(/\u00a0/g, " ") !== usual && notice].filter(Boolean).join(". ");
  return (
    <li>
      <button type="button" onClick={() => ask({ kind: "item", item, closest })}>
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
        {ahead && <span className="cb-item-side">{ahead}</span>}
        <ChevronRight size={20} aria-hidden="true" />
      </button>
    </li>
  );
}

function GroupList({ group, folded, onFold, picture }: { group: Group; /** On a phone, the band's photo goes under its first heading. */ picture?: ReactNode; /** On a phone, only its heading and count until it's opened. */ folded?: boolean; onFold: () => void }) {
  const { now } = useShop();
  const [open, setOpen] = useState(false);
  const phone = useSyncExternalStore(onPhone.watch, onPhone.now);
  const list = useId();
  /** On a phone a long list shows its first few, then a button that stays where it is as the rest open under it. */
  const long = phone && group.items.length > LONG;
  const rows = (items: Item[]) => items.map((item) => <Row key={item.id} item={item} usual={group.usual} art={lead ? DRAWN[item.name] : undefined} />);
  const line = artisanLine(now);
  const lead = group.items[0]?.lead === "artisan";
  // Beside a short list the photo stands on its right; with a long one it goes under the title, so the rows keep both columns.
  const tucked = group.items.length > SHORT;
  const photo = group.photo && (
    <Photo
      name={group.photo}
      className={tucked ? `cb-group-photo cb-photo-${group.photo}` : ""}
      alt={PICTURE[group.photo]}
      sizes={tucked ? "(max-width: 699px) 100vw, 330px" : "(max-width: 699px) 100vw, 420px"}
      fallback={<BreadArt name={group.photo === "ube" ? "donut" : "rye"} />}
    />
  );
  const choices = group.choices && (
    <dl className="cb-choices">
      {[["Fillings", FILLINGS], ["Frostings", FROSTINGS]].map(([title, all]) => (
        <div key={title}>
          <dt>{title}</dt>
          <dd>
            <span>{capital(all!)}</span>
            <ul>
              {all!.split(/, | and /).map((one) => (
                <li key={one}>{capital(one)}</li>
              ))}
            </ul>
          </dd>
        </div>
      ))}
    </dl>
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
        <div id={list} hidden={folded}>
          {!folded && (
            <>
              {group.note && <p>{group.note}</p>}
              <ul className="cb-rows">
                {group.items.map((item) => (
                  <Row key={item.id} item={item} usual={group.usual} />
                ))}
              </ul>
              {choices}
            </>
          )}
        </div>
      </section>
    );
  }
  return (
    <section className="cb-group" data-drawn={lead || undefined} data-feature={group.items.every(({ days }) => days) || undefined} data-photo={(tucked && group.photo) || undefined} data-choices={group.choices || undefined}>
      <div className="cb-group-head">
        <h2>{group.title}</h2>
        {group.note && (
          <p>
            {group.note} {lead && line}
          </p>
        )}
        {group.art && <BreadArt name={group.art} className="cb-group-art" />}
      </div>
      {picture}
      {tucked && photo}
      <div className={photo && !tucked ? "cb-group-pair" : "cb-group-list"}>
        <ul className="cb-rows">{rows(long ? group.items.slice(0, SHORT) : group.items)}</ul>
        {long && (
          <>
            <button type="button" className="cb-textlink cb-more" aria-expanded={open} aria-controls={list} onClick={() => setOpen(!open)}>
              {open ? "Show fewer" : `${group.items.length - SHORT} more ${MORE[group.title] ?? group.title.toLowerCase()}`}
            </button>
            <ul id={list} className="cb-rows" hidden={!open}>
              {rows(group.items.slice(SHORT))}
            </ul>
          </>
        )}
        {!tucked && photo}
      </div>
      {choices}
    </section>
  );
}

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** "Rye, Challah and Siopao". */
const listed = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);
/** Their answer about a list after a no, and the words it was about. */
interface Meant {
  words: string;
  as: "want" | "leave";
}
const some = (list: string) => (/s$|\band\b|,|&/i.test(list) ? "them" : "it");
/** For the moment before the search arrives on a slow phone. */
const WAITING: Found = { rows: [], heading: "Looking…", count: 0, close: false, dates: [], notes: [], sizes: [], regular: false, only: false, missing: [] };
/** While they're still typing, in place of any line that says we couldn't read it. */
const TYPING = "Keep typing, or ask the bakery.";
/** How long the box rests before we say we couldn't find something. */
const RESTED = 800;
/** Over what we matched, once they've asked to see it. */
const MATCHED = "Here’s what we matched. Your question goes as you typed it.";
const KITCHEN = `${BASE}#kitchen`;

const PAGE_NAME: Record<Page, string> = { breads: "Breads", donuts: "Donuts", cakes: "Cakes" };
/** "Cinnamon Raisin Rolls and Cinnabun are on Breads." The links to them are under it. */
const elsewhereLine = (found: { key: Page; hits: Found }[]) =>
  found
    .map(({ key, hits }) => {
      const names = [...new Set(hits.rows.map(({ name }) => name))];
      if (names.length > 3) return `${names.slice(0, 2).join(", ")} and ${names.length - 2} more are on ${PAGE_NAME[key]}.`;
      return `${listed(names)} ${names.length > 1 || /s$/.test(names[0]!) ? "are" : "is"} on ${PAGE_NAME[key]}.`;
    })
    .join(" ");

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
  const count = useRef<HTMLParagraphElement>(null);
  /** The last word may be half typed. An address that brings a search is finished. */
  const [typing, setTyping] = useState(false);
  const rest = useRef(0);
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const phone = useSyncExternalStore(onPhone.watch, onPhone.now);
  const { noun, items, example } = pages[page];
  const words = useDeferredValue(query).trim();
  /** The list is still the one for the words before these. */
  const behind = query.trim() !== words;
  const search = useSearch(query !== "");
  const { state } = useLocation() as { state: { matched?: string; meant?: Meant } | null };
  /** "Donuts and carrot cake" after a no: which way they said they meant it, for as long as their words stay the same. */
  const meant = state?.meant?.words === words ? state.meant : undefined;
  const either = words && search ? search.eitherWay(words, now) : null;
  const as = (typed: string) => (typed === words && meant && either ? either[meant.as] : typed);
  const find = (on: Page, typed: string): Found => search?.reading(on, as(typed), now, typing) ?? WAITING;
  // When we may have misread them, nothing we matched is shown or named until they tap for it. Another search closes it again.
  const shown = state?.matched === words;
  /** After that tap, only what reads plainly on its own. The rest may be what they don't want. */
  const look = (on: Page): Found => {
    const all = find(on, words);
    return shown && all.held && search ? (search.matchedIn(on, as(words), now) ?? { ...find(on, ""), heading: search.UNSURE }) : all;
  };
  const mine = look(page);
  const elsewhere = words && (!mine.only || mine.elsewhere) ? (Object.keys(pages) as Page[]).filter((key) => key !== page && (!mine.elsewhere || key === mine.elsewhere)).map((key) => ({ key, hits: look(key) })) : [];
  // The beginning of a name on one page is that name. The other pages only have nothing like it.
  const begun = mine.begun || elsewhere.some(({ hits }) => hits.begun);
  const found = begun && mine.held && search ? { ...WAITING, heading: search.NO_MATCH } : mine;
  const others = elsewhere.filter(({ key, hits }) => hits.rows.length > 0 && !hits.close && (!hits.only || key === found.elsewhere) && !(begun && hits.held));
  const held = words !== "" && !shown && (!!found.held || others.some(({ hits }) => hits.held));
  const { rows, heading, dates, notes, sizes, regular, only, close, missing, left } = held ? { ...find(page, ""), heading: search!.UNSURE, dates: found.dates } : found;
  const showable = held && (Object.keys(pages) as Page[]).some((key) => (key === page ? found.held : others.some((other) => other.key === key)) && search!.matchedIn(key, as(words), now));
  /** Not a word about what we couldn't find until they've stopped. A no has already taken its rows away. */
  const unread = typing && words !== "" && search !== null && rows.length === 0 && (held || heading === search.NO_MATCH || heading === search.CANT_TELL);
  // Under a list from the menu, the note is about everything that isn't on it.
  const after = only && rows.length > 0;
  const question = !typing && !held && !meant ? found.ask : undefined;
  // The pictures over the list and the menu over the door keep to the no as well.
  const pictures = search && words ? search.picturesOf(as(words), now) : null;
  const limits = pictures && { words, hidden: pictures, state: meant && state ? state : undefined };
  useLayoutEffect(() => {
    const mark = top.current;
    const was = mark?.getBoundingClientRect().top;
    if (!restrict(limits) || !mark || was === undefined) return;
    // The photo over the list comes and goes with the no. The box they're typing in stays where it is.
    queueMicrotask(() => window.scrollBy({ top: mark.getBoundingClientRect().top - was, behavior: "instant" }));
  });
  useLayoutEffect(() => () => void restrict(null), []);
  const jumps: [string, string][] =
    bands[page].length > 1 ? bands[page].flatMap((b): [string, string][] => [...(b.label ? ([[b.id, b.label]] as [string, string][]) : []), ...(b.then && children ? ([["ordering", "Ordering"]] as [string, string][]) : [])]) : [];

  // Back, Forward and the menu change the address without typing.
  useEffect(() => {
    if (url === saved.current) return;
    window.clearTimeout(timer.current);
    saved.current = latest.current = url;
    setQuery(url);
  }, [url]);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(rest.current);
    },
    [],
  );
  // A link that brings a search with it opens at the search box, where typing would have put it. Back still returns to where they were.
  const arrival = useRef({ search: url !== "", how: useNavigationType(), first: useLocation().key === "default" });
  const settle = useRef<() => unknown>(() => {});
  useEffect(() => {
    const { search, how, first } = arrival.current;
    const reloaded = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type !== "navigate";
    if (!search || (how === "POP" && (!first || reloaded))) return;
    let left = window.scrollY;
    const go = () => {
      if (!top.current) return;
      toTop(top.current);
      left = window.scrollY;
    };
    // On a first visit the type and the photo above it are still arriving. Once they have, it's set right, unless they've moved on.
    const settled = () => Math.abs(window.scrollY - left) < 2 && go();
    settle.current = settled;
    go();
    const frame = requestAnimationFrame(go);
    window.addEventListener("load", settled);
    if (first) void document.fonts.ready.then(settled);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("load", settled);
    };
  }, []);
  // The results came after the box did, and the page is only now long enough to put it at the top.
  const ready = search !== null;
  useEffect(() => void (ready && settle.current()), [ready]);

  /** Puts the words in the address. It replaces this page's own entry, so Back leaves the page instead of undoing letters. */
  function save() {
    window.clearTimeout(timer.current);
    if (latest.current === saved.current) return;
    saved.current = latest.current;
    setParams(saved.current ? { q: saved.current } : {}, { replace: true });
  }
  function stopped() {
    window.clearTimeout(rest.current);
    setTyping(false);
  }
  function type(next: string) {
    setQuery(next);
    setTyping(next !== "");
    window.clearTimeout(rest.current);
    rest.current = window.setTimeout(stopped, RESTED);
    latest.current = next;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(save, 250);
    // The box goes to the top of the screen, so the first results clear a phone keyboard, and a way to ask is in view on a short laptop.
    const mark = top.current;
    if (next && mark && (mark.getBoundingClientRect().top < 0 || mark.getBoundingClientRect().top > window.innerHeight / 2 || onPhone.now())) requestAnimationFrame(() => toTop(mark));
  }
  /** Kept with this entry, so the list is still open when they come back to it. */
  function showMatched() {
    window.clearTimeout(timer.current);
    saved.current = latest.current;
    setParams({ q: latest.current }, { replace: true, state: { ...state, matched: words } });
    count.current?.focus({ preventScroll: true });
  }
  /** Their own words stay as they are in the box, in the address and on the message. */
  function answer(as: Meant["as"] | null) {
    window.clearTimeout(timer.current);
    saved.current = latest.current;
    setParams({ q: latest.current }, { replace: true, state: as && { meant: { words, as } } });
    count.current?.focus({ preventScroll: true });
  }
  function clear() {
    type("");
    save();
    input.current?.focus();
  }
  function stillThere(about: Exclude<Asking, { kind: "search" }>, typed: string) {
    const found = find(page, typed);
    if (found.held) return false;
    return about.kind === "item" ? found.rows.some(({ id }) => id === about.item.id) : about.kind === "size" ? found.sizes.some(({ name }) => name === about.size) : found.regular;
  }
  /** The address is settled before a sheet adds its own step to the history. */
  function askHere(about: Asking) {
    save();
    const typed = latest.current.trim();
    // Whatever the list made of the sentence, an item they said no to never opens. Their words do.
    const said = as(typed);
    if (search && typed && ((about.kind === "item" && search.saidNoTo(said, about.item)) || (about.kind === "size" && search.saidNoToSize(said, about.size)))) return ask({ kind: "search", words: typed, page });
    // A row, a size or a button from before their last letter may be the very thing they've just ruled out. Then it's their words that go.
    if (about.kind !== "search" && typed && typed !== words && !stillThere(about, typed)) return ask({ kind: "search", words: typed, page });
    ask(about.kind === "search" ? { ...about, words: typed || about.words } : typed ? { ...about, typed, ...(about.kind === "item" && meant?.as === "want" && { wanted: typed }) } : about);
  }
  const fold = (title: string, open?: boolean) =>
    setOpened((was) => {
      const next = new Set(was);
      if (open ?? !was.has(title)) next.add(title);
      else next.delete(title);
      return next;
    });

  return (
    <AskHere value={askHere}>
    <div className="cb-finder" data-searching={words ? "" : undefined} onFocus={(e) => clearOfBar(e.target)}>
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
      <label className="cb-wrap cb-search-label" htmlFor={SEARCH_ID}>
        Search {items.length} {noun}
      </label>
      <div ref={top} />
      <div className="cb-search">
        <div className="cb-wrap">
          <div className="cb-search-box">
            <Search size={20} aria-hidden="true" />
            <input ref={input} id={SEARCH_ID} type="search" autoComplete="off" spellCheck={false} enterKeyHint="search" placeholder={example} value={query} onChange={(e) => type(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key !== "Enter") return; stopped(); if (onPhone.now()) e.currentTarget.blur(); }} />
            {query && (
              <button type="button" onClick={clear} aria-label="Clear search">
                <X size={20} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
      <p ref={count} tabIndex={-1} className="cb-wrap cb-count" data-answer={(words && rows.length === 0) || undefined} role="status">
        {!words ? "Pick an item to ask about it." : heading === search?.NO_MATCH && others.length > 0 ? elsewhereLine(others) : unread ? TYPING : shown && rows.length > 0 ? MATCHED : heading}
      </p>
      {question && (
        <div className="cb-wrap">
          <div className="cb-still cb-either" role="group" aria-labelledby="cb-either">
            <p id="cb-either">
              Do you want {question}, or no {question}?
            </p>
            <button type="button" className="kit-button" onClick={() => answer("want")}>
              I want {some(question)}
            </button>
            <button type="button" className="kit-button" data-quiet="" onClick={() => answer("leave")}>
              Leave {some(question)} out
            </button>
          </div>
        </div>
      )}
      {meant && either && (
        <p className="cb-wrap cb-also">
          {meant.as === "want" ? `You want ${either.list}.` : `You don’t want ${either.list}.`}{" "}
          <button type="button" className="cb-textlink" onClick={() => answer(null)}>
            Change
          </button>
        </p>
      )}
      {left && rows.length + others.length > 0 && <p className="cb-wrap cb-also">We left out {listed(left)}.</p>}
      {!typing && missing.length > 0 && <p className="cb-wrap cb-also">Also in your question: {missing.join(", ")}.</p>}
      {words && !after && dates.length + notes.length > 0 && (
        <div className="cb-wrap cb-note">
          {[...dates, ...notes].map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}
      {/* The button is under the list. A long list would put it out of view. */}
      {rows.length > 3 && words && (
        <div className="cb-wrap">
          <button type="button" className="cb-textlink" onClick={() => askHere({ kind: "search", words, page })}>
            Ask the bakery
          </button>
        </div>
      )}
      {!words &&
        bands[page].map((band) => {
          const picture = band.photo && (
            <Photo
              name={band.photo}
              className="cb-band-photo"
              alt="Cream horns in paper sleeves, dipped in chocolate with sprinkles and nuts"
              sizes="(max-width: 999px) 100vw, 460px"
              fallback={<BreadArt name="ensaymada" />}
            />
          );
          return (
          <Fragment key={band.id}>
          <div id={band.id} className={`cb-band ${band.ground === "dark" ? "on-dark" : ""}`} data-ground={band.ground}>
            {!phone && picture}
            <div className="cb-wrap">
              {band.groups.map((g, i) => (
                <GroupList key={g.title} group={g} picture={phone && i === 0 && picture} folded={!opened.has(g.title)} onFold={() => fold(g.title)} />
              ))}
            </div>
          </div>
          {band.then && children}
          </Fragment>
          );
        })}

      {sizes.length > 0 && (
        <div className="cb-wrap cb-serves">
          {sizes.map((s) => (
            <button key={s.name} type="button" className={sizes.length === 1 ? "cb-button" : "cb-button cb-button-line"} onClick={() => askHere(aboutSize(s))}>
              {s.name}, serves about {s.serves.replace("–", " to ")}
            </button>
          ))}
        </div>
      )}
      {words && regular && (
        <div className="cb-wrap cb-serves">
          <button type="button" className="cb-button" onClick={() => askHere({ kind: "supply" })}>
            Ask about regular orders
          </button>
        </div>
      )}
      {words && rows.length > 0 && (
        <div className="cb-wrap cb-results" data-behind={behind || undefined}>
          <ul className="cb-rows">
            {rows.map((item) => (
              <Row key={item.id} found item={item} detail={item.about} closest={close || undefined} />
            ))}
          </ul>
          {after && notes.length > 0 && <p className="cb-note">{notes.join(" ")}</p>}
        </div>
      )}
      {words && (
        <div className="cb-wrap cb-empty">
          <button type="button" className={rows.length > 0 || sizes.length > 0 || regular ? "cb-button cb-button-line" : "cb-button"} onClick={() => askHere({ kind: "search", words, page })}>
            Ask the bakery
          </button>
          {showable && !typing && (
            <button type="button" className="cb-button cb-button-line" onClick={showMatched}>
              Show what we matched
            </button>
          )}
          {!held && others.map(({ key, hits }) => (
            <Link key={key} state={shown || meant ? { ...(shown && { matched: words }), ...(meant && { meant }) } : undefined} className="cb-elsewhere" to={`${BASE}/${key}?q=${encodeURIComponent(query.trim())}`}>
              {hits.rows.length === 1 ? hits.rows[0]!.name : `${hits.rows.length} items`} on {PAGE_NAME[key]}
              <ChevronRight size={20} aria-hidden="true" />
            </Link>
          ))}
          <div className="cb-empty-actions">
            <button type="button" className="cb-textlink" onClick={clear}>
              {pictures ? "Clear search" : `Show all ${items.length}`}
            </button>
          </div>
        </div>
      )}
    </div>
    </AskHere>
  );
}
