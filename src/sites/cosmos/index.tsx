import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useNavigationType, useSearchParams } from "react-router";
import { ChevronDown, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { useSiteIcon } from "../../kit/useSiteIcon";
import { useOneTap } from "../../kit/oneTap";
import { warmPhotos } from "../../kit/warmPhotos";
import { getPrivateImage } from "../../lib/privateAssets";
import { AskContext, askDisplay, askItem, askLike, askOlder, askText, DATED, loose, mainAsk, otherTitle, plainAsk, said, SHOW, status, unmatched, useAsk, type Question } from "./ask";
import { Choice } from "./Choice";
import { Field } from "./Field";
import { ItemButton } from "./ItemButton";
import { only, refused, shownIf, useEntered, useFind, type Found } from "./found";
import { BRANDS, AISLES, byId, CONTACT, type AisleId, type Brand, type Posted } from "./names";
import { NumberShelf, Pack } from "./Packs";
import { packSize, photoOf, wallPhotos } from "./photos";
import { drawingOf } from "./sizes";
import { Stage } from "./Stage";
import { useFocusClear } from "./useFocusClear";
import site from "./site.json";
import "./theme.css";

const HOME = "/cosmos";
const PHONES = ["(671) 477-5973", "(671) 477-5974", "(671) 477-5975"];
const tel = (phone: string) => `tel:+1${phone.replace(/\D/g, "")}`;

function Mark() {
  return (
    <SitePhoto
      slug="cosmos"
      name="logo"
      alt=""
      sizes="190px"
      priority
      className="cz-logo"
      fallback={
        <span className="cz-wordmark" aria-hidden="true">
          Cosmos <span>Distributing</span>
        </span>
      }
    />
  );
}

const TITLES: Record<string, string | undefined> = { "": undefined, brands: "Brands", displays: "Displays", contact: "Contact" };

/** An item taken off a question comes back when they ask about it again. The form keeps their words, and this presses its "Put back". */
function PutBack() {
  useLayoutEffect(() => {
    const at = document.activeElement;
    const back = [...document.querySelectorAll<HTMLButtonElement>("[role=dialog] .kit-suggest")].find((button) => button.textContent?.startsWith("Put back"));
    back?.click();
    if (back && at instanceof HTMLElement) at.focus({ preventScroll: true });
  }, []);
  return null;
}

function Frame({ children }: { children: ReactNode }) {
  const page = useLocation().pathname.split("/")[2] ?? "";
  const [question, setQuestion] = useState<Question | null>(null);
  const ask = useCallback((next: Question) => setQuestion(next), []);
  useFocusClear();
  useOneTap();
  // The next page's pictures, so a tap finds them there.
  useEffect(() => warmPhotos("cosmos", page === "" ? FLOOR_PHOTOS : wallPhotos(BRANDS.map(({ id }) => id))), [page]);
  return (
    <AskContext.Provider value={ask}>
      <ConceptShell
        slug="cosmos"
        businessName={site.businessName}
        themeColor={site.theme.notice}
        title={Object.hasOwn(TITLES, page) ? TITLES[page] : "Not found"}
        className={page === "" ? "cz-at-home" : undefined}
        header={
          <header className="cz-header">
            <Link to={HOME} className="cz-home" aria-label="Cosmos Distributing, home">
              <Mark />
            </Link>
            <nav aria-label="Main">
              <NavLink to={`${HOME}/brands`}>Brands</NavLink>
              <NavLink to={`${HOME}/displays`}>Displays</NavLink>
              <NavLink to={`${HOME}/contact`}>Contact</NavLink>
            </nav>
          </header>
        }
        footer={
          <footer className="cz-footer">
            <p className="cz-foot-name">Cosmos Distributing Co., Ltd.</p>
            <p>A TanHoldings company, on Guam since 1992.</p>
            <nav aria-label="Footer">
              <Link to={HOME}>The wall</Link>
              <Link to={`${HOME}/brands`}>Brands</Link>
              <Link to={`${HOME}/displays`}>Displays</Link>
              <Link to={`${HOME}/contact`}>Contact</Link>
            </nav>
            <p className="cz-owners">Brand names, logos and packages belong to their owners.</p>
            <ShimizuCredit slug="cosmos" className="cz-credit" />
          </footer>
        }
      >
        {children}
      </ConceptShell>
      {question && (
        <div data-site="cosmos" className="cz-ask">
          <AskSheet key={question.title} title={question.title} about={question.about} question={question.question} messageLabel={question.label} suggest={question.suggest} typed={question.typed} refused={(text) => refused(text, question.rows ?? [])} contact={CONTACT} onClose={() => setQuestion(null)} />
          <PutBack key={JSON.stringify(question)} />
        </div>
      )}
    </AskContext.Provider>
  );
}

/* ---------- home ---------- */

const nameOf = (id: string) => byId.get(id)?.name ?? id;
/** How much shelf a row of packs takes. A tenth of it is the air between them. */
const spanOf = (ids: string[]) => ids.reduce((sum, id) => sum + packSize(id, nameOf(id)).w, 0) / 0.9;
/** The widest aisle fills its shelf, and the others keep to the same scale, so a pack is as big here as it is there. */
const WIDEST = Math.max(...AISLES.map(({ packs }) => spanOf(packs)));

function PackRow({ ids, found }: { ids: string[]; found?: Found }) {
  const drawn = (id: string) => (found ? drawingOf(byId.get(id)!, found) : id);
  const wide = (id: string) => packSize(drawn(id), nameOf(id)).w;
  const all = Math.max(WIDEST, ids.reduce((sum, id) => sum + wide(id), 0) / 0.9);
  return (
    <span className="cz-row" aria-hidden="true">
      {ids.map((id) => (
        <span key={id} style={{ width: `${(wide(id) / all) * 100}%` }}>
          <Pack name={nameOf(id)} drawing={drawn(id)} />
        </span>
      ))}
    </span>
  );
}

/** A pack stands for the whole brand, so one with something left out isn't shown. */
const allThere = (found: Found, id: string) => found.brands.some((brand) => brand.id === id && (found.posted.get(id) ?? brand.posted).length === brand.posted.length);

/** The aisle's own packs where they're still in, then others of the same aisle. */
const packsLeft = (found: Found, { id: aisle, packs }: (typeof AISLES)[number]) => [...new Set([...packs, ...found.brands.filter((brand) => brand.aisle === aisle).map(({ id }) => id)])].filter((id) => allThere(found, id)).slice(0, packs.length);

function Home() {
  const [found, setFound] = useState<Found>();
  // Once they've turned something down, nothing under the wall shows it, and an aisle narrows their search.
  const limited = found?.typed && found.ruled && found.kind !== "all" ? found : undefined;
  const aisles = limited ? AISLES.filter(({ id }) => limited.brands.some((brand) => brand.aisle === id)) : AISLES;
  const stores = !limited || !["Unilever OMO detergent", "Unilever Best Foods mayonnaise", "SkyFlakes crackers"].some((name) => refused(limited.typed, [name]));
  return (
    <>
      <Stage onFound={setFound} />
      {aisles.length > 0 && (
        <section className="cz-aisles" aria-label="Browse by aisle">
          {aisles.map((aisle) => (
            <Link key={aisle.id} to={`${HOME}/brands?${limited ? `q=${encodeURIComponent(limited.typed)}&` : ""}aisle=${aisle.id}`} data-aisle={aisle.id}>
              <h2>{aisle.title}</h2>
              {!limited && <p>{aisle.line}</p>}
              <PackRow ids={limited ? packsLeft(limited, aisle) : aisle.packs} found={limited} />
            </Link>
          ))}
        </section>
      )}
      {stores && <section className="cz-stores" data-photo={hasPhoto("payless") || undefined}>
        {hasPhoto("payless") && (
          <figure>
            <SitePhoto slug="cosmos" name="payless" alt={PHOTOS.payless.alt} sizes="(min-width: 760px) 46vw, 92vw" />
            <figcaption>Mangilao’s, with SkyFlakes up the middle</figcaption>
          </figure>
        )}
        <div>
          <h2>{"On display at four Pay\u2011Less stores"}</h2>
          <p>Best Foods went up in Mangilao, Micromall, Sumay and Yigo in March 2025. A month later, OMO was on display at <span className="cz-keep">Don Don Donki</span>.</p>
          <p>In 2023, an earlier Best Foods campaign, “Make Taste Not Waste”, won Cosmos an award from Unilever.</p>
          <Link className="cz-button" to={`${HOME}/displays`}>
            See the displays and the award
          </Link>
        </div>
      </section>}
      <section className="cz-call">
        <h2>Rather talk to someone?</h2>
        <a href={tel(CONTACT.phone)} aria-label={`Call ${CONTACT.phone}`} className="cz-number">
          <NumberShelf text={CONTACT.phone} />
        </a>
        <p>
          Cosmos takes orders and delivery questions by phone and at <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.
        </p>
      </section>
    </>
  );
}

/* ---------- every name, as a list ---------- */

const WIDE = "(min-width: 1140px)";
function onResize(change: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}
const isWide = () => window.matchMedia(WIDE).matches;

interface Group {
  brand: Brand;
  items: Posted[];
  found: Found;
}
/** Its one product is the brand's own name again, so the heading can be the button. */
const itself = (brand: Brand, items: Posted[]) => items.length === 1 && items[0]!.name === brand.name && !items[0]!.size && !items[0]!.last && !items[0]!.kinds;

function Items({ brand, items, found }: Group) {
  const ask = useAsk();
  return (
    <ul className="cz-items">
      {items.map((item, i) => {
        const title = otherTitle(brand, found, i);
        return (
        <Fragment key={item.name + item.size}>
          {title && <li className="cz-other">{title}</li>}
          <li>
            <ItemButton item={item} onAsk={() => ask(askItem(brand, item, found))} />
          </li>
        </Fragment>
        );
      })}
    </ul>
  );
}

function BrandEntry(group: Group) {
  const { brand, items, found } = group;
  const ask = useAsk();
  const alone = itself(brand, items) && !otherTitle(brand, found, 0);
  return (
    <li className="cz-entry">
      <span className="cz-thumb" aria-hidden="true">
        <Pack name={brand.name} drawing={drawingOf(brand, found)} />
      </span>
      <div>
        <h3>
          {alone ? (
            <button type="button" onClick={() => ask(askItem(brand, items[0]!, found))}>
              {brand.name}
            </button>
          ) : (
            brand.name
          )}
        </h3>
        {brand.last && <p className="cz-last">{DATED(brand.last)}</p>}
        {!alone && <Items {...group} />}
      </div>
    </li>
  );
}

/** On a phone or a tablet the whole list is one row a name, and each one opens. */
function BrandRow(group: Group) {
  const { brand, items } = group;
  const [open, setOpen] = useState(false);
  const ask = useAsk();
  // Its one product goes by the same name, so the row asks about it.
  if (itself(brand, items))
    return (
      <li className="cz-fold">
        <h3>
          <button type="button" onClick={() => ask(askItem(brand, items[0]!, group.found))}>
            <span className="cz-thumb" aria-hidden="true">
              <Pack name={brand.name} drawing={drawingOf(brand, group.found)} />
            </span>
            <span>{brand.name}</span>
            <em>Ask</em>
          </button>
        </h3>
      </li>
    );
  return (
    <li className="cz-fold" data-open={open || undefined}>
      <h3>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="cz-thumb" aria-hidden="true">
            <Pack name={brand.name} drawing={drawingOf(brand, group.found)} />
          </span>
          <span>{brand.name}</span>
          <ChevronDown size={22} strokeWidth={2.5} aria-hidden="true" />
        </button>
      </h3>
      {open && (
        <div>
          {brand.last && <p className="cz-last">{DATED(brand.last)}</p>}
          <Items {...group} items={items} />
        </div>
      )}
    </li>
  );
}

function Brands() {
  const [params, setParams] = useSearchParams();
  const ask = useAsk();
  const { key, state } = useLocation();
  const navigate = useNavigate();
  const typed = params.get("q") ?? "";
  /** Tapped on the wall and never typed: the field shows its name, and the message starts with our question. */
  const tapped = typed ? undefined : byId.get(params.get("pick") ?? "");
  const start = typed || (tapped?.name ?? "");
  const [text, setText] = useState(start);
  /** Offered in place of a miss, and tapped. What was typed stays in the field. */
  const [picked, setPicked] = useState(params.get("pick"));
  const [all, setAll] = useState(false);
  /** The words they asked to see the matches for. New words start over. */
  const [showing, setShowing] = useState("");
  const { find, done } = useFind(text);
  const written = useRef(start);
  const timer = useRef(0);
  const aisle = AISLES.find((a) => a.id === params.get("aisle"))?.id;

  useEffect(() => {
    if (start === written.current) return;
    window.clearTimeout(timer.current);
    written.current = start;
    setText(start);
    done(start);
    setPicked(params.get("pick"));
  }, [start, params, done]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const go = (q: string, nextAisle: AisleId | undefined, replace: boolean) => {
    window.clearTimeout(timer.current);
    if (q && q === written.current && nextAisle === aisle) return;
    written.current = q;
    const next: Record<string, string> = {};
    if (q) next.q = q;
    if (nextAisle) next.aisle = nextAisle;
    setParams(next, { replace, preventScrollReset: true, state: q ? { searching: nextAisle ? false : replace ? Boolean((state as { searching?: boolean } | null)?.searching) : true } : null });
  };
  const type = (value: string) => {
    setText(value);
    setPicked(null);
    setAll(false);
    window.clearTimeout(timer.current);
    // A search looks through every aisle. It's a step of its own, so Back returns to the aisle.
    if (value.trim()) timer.current = window.setTimeout(() => go(value.trim(), undefined, written.current !== ""), 250);
    else if (written.current && (state as { searching?: boolean } | null)?.searching) navigate(-1);
    else if (written.current) go("", undefined, true);
    toTop();
  };
  /** An open sheet adds its own history entry, so the address has to be right first, whichever row was tapped. */
  const asking = (question: Question) => {
    if (query !== written.current) go(query, undefined, written.current !== "");
    ask(question);
  };

  /** "Dove, no Axe, Lysol and OMO": their order again, said the way they meant it. */
  const choose = (order: string) => {
    flushSync(() => {
      setText(order);
      done(order);
    });
    go(order, undefined, false);
    answers.current?.querySelector<HTMLElement>("[data-main]")?.focus({ preventScroll: true });
  };

  /** From the start of the list, wherever it had been scrolled to. */
  function toTop() {
    const top = document.getElementById("cz-list")?.getBoundingClientRect().top ?? 0;
    const bar = Math.ceil(chips.current?.parentElement?.getBoundingClientRect().bottom ?? 0);
    if (top < 0) window.scrollBy(0, top - bar);
  }

  const chips = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const [before, setBefore] = useState(false);
  const look = useCallback(() => {
    const row = chips.current;
    if (row) setMore(row.scrollLeft + row.clientWidth < row.scrollWidth - 24);
    if (row) setBefore(row.scrollLeft > 24);
  }, []);
  useEffect(() => {
    const row = chips.current;
    if (!row) return;
    const watch = new ResizeObserver(look);
    watch.observe(row);
    void document.fonts.ready.then(look);
    return () => watch.disconnect();
  }, [look]);
  useEffect(() => {
    const on = chips.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    const row = chips.current;
    if (!row || !on) return;
    const start = on.offsetLeft - row.offsetLeft - 20;
    if (start < row.scrollLeft || start + on.offsetWidth + 40 > row.scrollLeft + row.clientWidth) row.scrollLeft = start + on.offsetWidth + 40 > row.clientWidth ? start : 0;
  }, [aisle]);

  const query = text.trim();
  const onlyTapped = tapped !== undefined && picked === tapped.id && query === tapped.name;
  const found = useMemo(() => ({ ...only(shownIf(find(query), showing), picked), ...(onlyTapped && { typed: "" }) }), [find, query, picked, onlyTapped, showing]);
  // The tabs change with the search, though the row stays as wide.
  const tabs = AISLES.filter(({ id }) => found.brands.some((brand) => brand.aisle === id));
  const count = tabs.length;
  useLayoutEffect(look, [look, count]);
  const { kind } = found;
  const older = [...found.older, ...found.more];
  const packed = kind === "match" || kind === "close";
  const answer = kind === "older" ? undefined : said(found);
  const main = mainAsk(found);
  const wide = useSyncExternalStore(onResize, isWide);
  // An aisle narrows a search and never drops it, or a "no Skittles" would be forgotten. New words look through every aisle again.
  const shownAisle = query === start ? aisle : undefined;
  const folded = kind === "all" && !shownAisle && !wide;
  const sections = AISLES.filter((a) => !shownAisle || a.id === shownAisle)
    .map((a) => {
      const brands = found.brands.filter((brand) => brand.aisle === a.id);
      if (kind === "all") brands.sort((x, y) => x.name.localeCompare(y.name));
      const groups = brands.map((brand) => {
        const posted = found.posted.get(brand.id) ?? [];
        // One brand shows everything it has, what was asked for first.
        return { brand, found, items: found.brands.length === 1 ? posted : posted.slice(0, found.asked.get(brand.id)) };
      });
      return { ...a, groups };
    })
    .map((a) => ({ ...a, groups: a.groups.filter(({ items }) => items.length > 0) }))
    .filter((a) => a.groups.length > 0);
  const visibleOlder = all ? older : older.slice(0, 8);

  // Changing aisle is a step Back can undo, so remember where the list was.
  const cameBack = useNavigationType() === "POP";
  const spots = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const spot = spots.current.get(key);
    if (cameBack && spot !== undefined) window.scrollTo(0, spot);
  }, [key, cameBack]);

  /** The older names come after every match, so whoever asks for them is taken there. */
  const toOlder = () => {
    const title = document.getElementById("cz-older");
    if (!title) return;
    // What stays in view above the list: the field and the aisles on a phone, the aisles alone on a wide screen.
    const stuck = chips.current?.closest<HTMLElement>(".cz-find")?.offsetHeight || 60;
    window.scrollBy(0, title.getBoundingClientRect().top - stuck - 24);
    title.focus({ preventScroll: true });
  };
  const wanted = useRef(!cameBack && Boolean((state as { older?: boolean } | null)?.older));
  const listed = older.length > 0;
  useEffect(() => {
    if (!wanted.current || !listed) return;
    wanted.current = false;
    // After the page has gone to its top, as every new page does.
    const frame = requestAnimationFrame(toOlder);
    return () => cancelAnimationFrame(frame);
  }, [listed]);

  const field = useRef<HTMLTextAreaElement>(null);
  const answers = useRef<HTMLDivElement>(null);
  const enter = useEntered(found, () => answers.current?.querySelector<HTMLElement>("[data-main], .cz-items button")?.focus(), (more) => {
    type(`${text}\n${more}`);
    return field.current;
  });
  const submit = () => {
    if (query && query !== written.current) go(query, undefined, written.current !== "");
    // On to the button or the first answer, which also puts a phone's keyboard away.
    if (query) flushSync(() => done());
    if (query) enter();
  };

  const pickAisle = (id: AisleId | undefined) => {
    if (id === shownAisle) return;
    spots.current.set(key, window.scrollY);
    go(tapped ? "" : query, id, false);
    if (tapped) setText("");
    toTop();
  };

  return (
    <>
      <div className="cz-top">
      <section className="cz-title">
        <h1>{BRANDS.length} names</h1>
        <p>From Cosmos’s website and past Facebook posts. Ask what’s in today.</p>
      </section>
      <div className="cz-find">
        <form
          role="search"
          onFocus={(e) => {
            // On a wide screen the field scrolls away with the heading. Tabbing to it brings it back.
            if (e.currentTarget.getBoundingClientRect().top < 0) window.scrollTo(0, 0);
          }}
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Search size={22} strokeWidth={2.5} aria-hidden="true" />
          <Field field={field} aria-label="Search brands and products" placeholder="Brand or product" value={text} onText={type} onEnter={submit} />
          {text && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                type("");
                field.current?.focus({ preventScroll: true });
              }}
            >
              <X size={22} strokeWidth={2.5} aria-hidden="true" />
            </button>
          )}
        </form>
        <div className="cz-tabs">
          <div ref={chips} className="cz-chips" role="group" aria-label="Aisle" onScroll={look}>
            {[{ id: undefined, title: "All" }, ...tabs].map((a) => (
              <button key={a.title} type="button" aria-pressed={shownAisle === a.id} onClick={() => pickAisle(a.id)}>
                {a.title}
              </button>
            ))}
          </div>
          {before && (
            <button type="button" className="cz-further" data-back="" tabIndex={-1} aria-hidden="true" onClick={() => chips.current?.scrollBy({ left: -200, behavior: "smooth" })}>
              <ChevronLeft size={24} strokeWidth={2.75} />
            </button>
          )}
          {more && (
            <button type="button" className="cz-further" tabIndex={-1} aria-hidden="true" onClick={() => chips.current?.scrollBy({ left: 200, behavior: "smooth" })}>
              <ChevronRight size={24} strokeWidth={2.75} />
            </button>
          )}
        </div>
      </div>
      </div>
      <div id="cz-list" className="cz-list" data-bare={!photoOf("lysol") || undefined} ref={answers}>
        <p className="cz-sr" role="status">
          {status(found)}
        </p>
        {(packed || kind === "older" || loose(found) || found.pending) && (
          <div className="cz-found">
            {found.typed && <p>{status(found)}</p>}
            {packed && found.older.length > 0 && (
              <button type="button" className="cz-aside" onClick={toOlder}>
                See the older names
              </button>
            )}
            <button type="button" className="cz-button" data-main="" onClick={() => asking(main.question)}>
              {main.button}
            </button>
            {found.read && !found.missed && (
              <button type="button" className="cz-aside" onClick={() => asking(askText(query))}>
                Not it? Ask Cosmos
              </button>
            )}
            {found.display && (
              <button type="button" className="cz-aside" onClick={() => asking(askDisplay(query))}>
                Ask about a display
              </button>
            )}
            {found.choice && !picked && <Choice choice={found.choice} onPick={choose} />}
          </div>
        )}
        {answer && (
          <div className="cz-none">
            <div>
              <h2>{answer.title}</h2>
              {unmatched(found) ? <p>{unmatched(found)}</p> : answer.line && answer.line !== `${main.button}.` && <p>{answer.line}</p>}
              <button type="button" className="cz-button" data-main="" onClick={() => asking(main.question)}>
                {main.button}
              </button>
              {found.guess && (
                <button
                  type="button"
                  className="cz-aside"
                  onClick={() => {
                    flushSync(() => setShowing(query));
                    answers.current?.querySelector<HTMLElement>("[data-main]")?.focus({ preventScroll: true });
                  }}
                >
                  {SHOW}
                </button>
              )}
              {found.offer && (
                <button type="button" className="cz-aside" onClick={() => setPicked(found.offer?.id ?? null)}>
                  {found.offer.say}
                </button>
              )}
            </div>
          </div>
        )}
        <AskContext.Provider value={asking}>
          {sections.map((a) => (
            <section key={a.id} aria-labelledby={`cz-${a.id}`}>
              <div className="cz-band" data-aisle={a.id}>
                <h2 id={`cz-${a.id}`}>{a.title}</h2>
              </div>
              <div className="cz-entries" data-folded={folded || undefined}>
                <ul>{a.groups.map((group) => (folded ? <BrandRow key={group.brand.id} {...group} /> : <BrandEntry key={group.brand.id} {...group} />))}</ul>
              </div>
            </section>
          ))}
        </AskContext.Provider>
        {query && older.length > 0 && (
          <section className="cz-older-list" aria-labelledby="cz-older">
            <h2 id="cz-older" tabIndex={-1}>From an older catalog</h2>
            <p>Cosmos listed {older.length > 1 ? "these" : "this"} online some time between 2014 and 2020. Pick one to ask if they still carry it.</p>
            <ul>
              {visibleOlder.map((name) => (
                <li key={name}>
                  <button type="button" onClick={() => asking(askOlder(name, found))}>
                    {name}
                  </button>
                </li>
              ))}
            </ul>
            {older.length > visibleOlder.length && (
              <button type="button" className="cz-button" data-quiet="" onClick={() => setAll(true)}>
                Show all {older.length}
              </button>
            )}
          </section>
        )}
      </div>
    </>
  );
}

/* ---------- displays ---------- */

/** Two displays as they stood. The photos are cropped to what Cosmos put there. */
const PHOTOS = {
  payless: { caption: "Pay-Less Mangilao, March 2025", alt: "Tubs of SkyFlakes stacked between rows of Best Foods jars, under a bamboo sign that says Biba Mes CHamoru!" },
  donki: { caption: "Don Don Donki, April 2025", alt: "Rows of red OMO bottles beside a white washing machine, under an arch of red, white and blue balloons" },
};
const FLOOR_SIZES = "(min-width: 1330px) 700px, (min-width: 1000px) 52vw, (min-width: 760px) 700px, 92vw";
const FLOOR_PHOTOS = Object.keys(PHOTOS).map((name) => ({ name, sizes: FLOOR_SIZES }));
/** A build without the photos keeps the words. */
const hasPhoto = (photo: keyof typeof PHOTOS) => Boolean(getPrivateImage("cosmos", photo));
function Floor({ photo, tone, heading, like, children }: { photo: keyof typeof PHOTOS; tone: string; heading: ReactNode; like: string; children: ReactNode }) {
  const ask = useAsk();
  return (
    <section className="cz-floor" data-floor={tone} data-photo={hasPhoto(photo) || undefined}>
      <div className="cz-said">
        {heading}
        <div>
          <p>{children}</p>
          <button type="button" className="cz-button" onClick={() => ask(askLike(like))}>
            Ask for one like this
          </button>
        </div>
      </div>
      {hasPhoto(photo) && (
        <figure>
          <SitePhoto slug="cosmos" name={photo} alt={PHOTOS[photo].alt} sizes={FLOOR_SIZES} />
          <figcaption>{PHOTOS[photo].caption}</figcaption>
        </figure>
      )}
    </section>
  );
}

function Displays() {
  const ask = useAsk();
  return (
    <>
      <Floor photo="payless" tone="white" heading={<h1>On the floor at Pay-Less</h1>} like="Best Foods at Pay-Less Mangilao, March 2025">
        In March 2025, Best Foods went on display at Pay-Less in Mangilao, Micromall, Sumay and Yigo. This is Mangilao’s, with SkyFlakes stacked up the middle.
      </Floor>
      <Floor photo="donki" tone="pale" heading={<h2>{"And at Don\u00a0Don\u00a0Donki"}</h2>} like="OMO at Don Don Donki, April 2025">
        OMO liquid detergent went on display in April 2025. Buying a bottle gave shoppers a chance to win a washing machine.
      </Floor>
      <section className="cz-award">
        <h2>Best in Market Execution</h2>
        <div>
          <p>Unilever gave Cosmos this award at its Singapore conference in September 2023, for the Best Foods “Make Taste Not Waste” campaign.</p>
          <p>Market execution is the work done inside the store: getting a product onto the shelf, on display and in front of shoppers.</p>
        </div>
      </section>
      <section className="cz-floor" data-floor="navy">
        <h2>Run a store?</h2>
        <div>
          <p>Ask which brands could go on display, and what it takes.</p>
          <button
            type="button"
            className="cz-button"
            onClick={() => ask(askDisplay())}
          >
            Ask about a display
          </button>
        </div>
      </section>
    </>
  );
}

/* ---------- contact ---------- */

function Contact() {
  const ask = useAsk();
  const [name, setName] = useState("");
  const [empty, setEmpty] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  const typed = name.trim();
  const [showing, setShowing] = useState("");
  const { find, done } = useFind(name);
  const found = useMemo(() => only(shownIf(find(typed), showing), picked), [find, typed, picked, showing]);

  function submit(e?: FormEvent) {
    e?.preventDefault();
    setEmpty(!typed);
    if (!typed) return field.current?.focus();
    done();
    ask(plainAsk(found));
  }

  /* The same answer the wall gives, with the brands it matched. */
  const names = found.kind === "match" || found.kind === "close" ? found.brands.map((brand) => brand.name) : [];
  const [brand] = found.brands;
  const heard = `${names.length > 0 && !status(found).startsWith(`${names[0]}`) ? `${names.slice(0, 5).join(", ")}${names.length > 5 ? ` and ${names.length - 5} more` : ""}. ` : ""}${names.length === 1 && brand?.last ? `${DATED(brand.last)} ` : ""}${status(found)}`;

  return (
    <>
      <section className="cz-contact">
        <div>
          <h1>Call and say the name</h1>
          <p>Cosmos takes orders, product questions and delivery questions by phone and email.</p>
        </div>
        <div>
        <ul>
          {PHONES.map((phone) => (
            <li key={phone}>
              <a href={tel(phone)} aria-label={`Call ${phone}`} className="cz-number">
                <NumberShelf text={phone} />
              </a>
            </li>
          ))}
        </ul>
        </div>
      </section>
      <section className="cz-write">
        <form noValidate onSubmit={submit}>
          <h2>
            <label htmlFor="cz-which">Or write. Which product?</label>
          </h2>
          <div>
            <Field
              id="cz-which"
              field={field}
              required
              aria-invalid={empty}
              aria-describedby="cz-which-note"
              placeholder="e.g. Lipton"
              value={name}
              onText={(value) => {
                setName(value);
                setPicked(null);
              }}
              onEnter={submit}
            />
            <button type="submit" className="cz-button">
              Ask
            </button>
          </div>
          <p id="cz-which-note" role="alert">
            {empty && !typed && "Type a product or a brand first."}
          </p>
          {typed && (
            <div className="cz-heard">
              <p role="status">{heard}</p>
              {found.read && !found.missed && (
                <button type="button" className="cz-aside" onClick={() => ask(askText(typed))}>
                  Not it? Ask Cosmos
                </button>
              )}
              {found.guess && (
                <button type="button" className="cz-aside" onClick={(e) => {
                  const { form } = e.currentTarget;
                  flushSync(() => setShowing(typed));
                  form?.querySelector<HTMLElement>("[type=submit]")?.focus({ preventScroll: true });
                }}>
                  {SHOW}
                </button>
              )}
              {found.offer && (
                <button type="button" className="cz-aside" onClick={() => setPicked(found.offer?.id ?? null)}>
                  {found.offer.say}
                </button>
              )}
              {found.choice && !picked && (
                <Choice
                  choice={found.choice}
                  onPick={(order) => {
                    setName(order);
                    done(order);
                    field.current?.focus({ preventScroll: true });
                  }}
                />
              )}
            </div>
          )}
        </form>
        <dl>
          <div>
            <dt>Email</dt>
            <dd>
              <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            </dd>
          </div>
          <div>
            <dt>Fax</dt>
            <dd>(671) 477-2614</dd>
          </div>
        </dl>
      </section>
      <section className="cz-about">
        <h2>Supplying Guam since 1992</h2>
        <div>
          <p>Cosmos began as a wholesaler to the tourism industry. Today it supplies hotels, restaurants, supermarkets and stores, and it’s part of TanHoldings.</p>
          <p>Its products come from the United States, the Philippines, China, Hong Kong, Taiwan and South Korea.</p>
          <p>In 2024 it received the Most Supportive Employer Award from ESGR, for backing staff who serve in the Guard and Reserve. Its team also turns out for coastal cleanups.</p>
        </div>
      </section>
    </>
  );
}

function Lost() {
  return (
    <section className="cz-lost">
      <div>
        <h1>That page isn’t here.</h1>
        <Link className="cz-button" to={HOME}>
          Back to the wall
        </Link>
      </div>
    </section>
  );
}

/** Three packs on a shelf. */
const ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="5" fill="#24337A"/><path d="M6 11h5v11H6zM13 6h7v16h-7zM22 14h4v8h-4z" fill="#fff"/><path d="M4 23.500h24V26H4z" fill="#FADB05"/></svg>';

export default function CosmosSite() {
  useSiteIcon(ICON);
  return (
    <Frame>
      <Routes>
        <Route index element={<Home />} />
        <Route path="brands" element={<Brands />} />
        <Route path="displays" element={<Displays />} />
        <Route path="contact" element={<Contact />} />
        <Route path="*" element={<Lost />} />
      </Routes>
    </Frame>
  );
}
