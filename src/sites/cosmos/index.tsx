import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useNavigationType, useSearchParams } from "react-router";
import { ChevronDown, ChevronRight, Search, X } from "lucide-react";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { AskContext, askDisplay, askItem, askLike, askOlder, askText, DATED, loose, mainAsk, otherTitle, plainAsk, said, SHOW, status, useAsk, type Question } from "./ask";
import { DetergentDisplay, Endcap } from "./Displays";
import { Field } from "./Field";
import { ItemButton } from "./ItemButton";
import { only, shownIf, useEntered, useFind, type Found } from "./found";
import { AISLES, byId, CONTACT, type AisleId, type Brand, type Posted } from "./names";
import { NumberShelf, Pack, PackDefs } from "./Packs";
import { drawingOf, sizeOf } from "./sizes";
import { Stage } from "./Stage";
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

function Frame({ children }: { children: ReactNode }) {
  const page = useLocation().pathname.split("/")[2] ?? "";
  const [question, setQuestion] = useState<Question | null>(null);
  const ask = useCallback((next: Question) => setQuestion(next), []);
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
            <ShimizuCredit slug="cosmos" className="cz-credit" />
          </footer>
        }
      >
        <PackDefs />
        {children}
      </ConceptShell>
      {question && (
        <div data-site="cosmos" className="cz-ask">
          <AskSheet key={question.title} title={question.title} about={question.about} question={question.question} messageLabel={question.label} suggest={question.suggest} typed={question.typed} contact={CONTACT} onClose={() => setQuestion(null)} />
        </div>
      )}
    </AskContext.Provider>
  );
}

/* ---------- home ---------- */

function PackRow({ ids }: { ids: string[] }) {
  return (
    <span className="cz-row" aria-hidden="true">
      {ids.map((id) => (
        <span key={id} style={{ flex: `${sizeOf(id).w} 1 0`, maxWidth: `${sizeOf(id).w * 0.1}rem` }}>
          <Pack id={id} />
        </span>
      ))}
    </span>
  );
}

function Home() {
  return (
    <>
      <Stage />
      <section className="cz-aisles" aria-label="Browse by aisle">
        {AISLES.map((aisle) => (
          <Link key={aisle.id} to={`${HOME}/brands?aisle=${aisle.id}`} data-aisle={aisle.id}>
            <h2>{aisle.title}</h2>
            <p>{aisle.line}</p>
            <PackRow ids={aisle.packs} />
          </Link>
        ))}
      </section>
      <section className="cz-stores">
        <figure>
          <DetergentDisplay className="cz-detergent" />
          <figcaption>OMO at Don Don Donki, April 2025</figcaption>
        </figure>
        <div>
          <h2>{"Seen at Don\u00a0Don\u00a0Donki"}</h2>
          <p>OMO went on display at <span className="cz-keep">Don Don Donki</span> in April 2025. Best Foods was at four <span className="cz-keep">Pay-Less</span> stores the month before.</p>
          <p>In 2023, an earlier Best Foods campaign, “Make Taste Not Waste”, won Cosmos an award from Unilever.</p>
          <Link className="cz-button" to={`${HOME}/displays`}>
            See the displays and the award
          </Link>
        </div>
      </section>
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

const MIDDLE = "(min-width: 760px)";
const WIDE = "(min-width: 1140px)";
function onResize(change: () => void) {
  const queries = [MIDDLE, WIDE].map((query) => window.matchMedia(query));
  for (const query of queries) query.addEventListener("change", change);
  return () => queries.forEach((query) => query.removeEventListener("change", change));
}
const columnsNow = () => (window.matchMedia(WIDE).matches ? 3 : window.matchMedia(MIDDLE).matches ? 2 : 1);

interface Group {
  brand: Brand;
  items: Posted[];
  found: Found;
}
/** About how tall an entry comes out on a computer. The drawing sets the least it can be. */
const tall = ({ brand, items }: Group) =>
  Math.max(168, 95 + (brand.last ? 86 : 0) + items.reduce((sum, item) => sum + 48 + (item.name.length > 28 ? 28 : 0) + (item.size ? 24 : 0) + (item.last ? 24 : 0), 0));

/** Columns that end at much the same height. Within each one, brands keep their order. */
function inColumns(groups: Group[], count: number): Group[][] {
  if (count < 2 || groups.length <= count) return groups.length > 1 && count > 1 ? groups.map((group) => [group]) : [groups];
  const highs = groups.map(tall);
  const sums = Array<number>(count).fill(0);
  const at = Array<number>(groups.length).fill(0);
  // The tallest go first, each to the shortest column.
  for (const i of [...groups.keys()].sort((x, y) => highs[y]! - highs[x]!)) {
    at[i] = sums.indexOf(Math.min(...sums));
    sums[at[i]!]! += highs[i]!;
  }
  // Then any two trade places while that evens things out.
  const uneven = () => Math.max(...sums) - Math.min(...sums);
  for (let better = true; better; ) {
    better = false;
    for (let i = 0; i < groups.length; i += 1)
      for (let j = i + 1; j < groups.length; j += 1) {
        const [x, y] = [at[i]!, at[j]!];
        const by = highs[j]! - highs[i]!;
        if (x === y) continue;
        const before = uneven();
        sums[x]! += by;
        sums[y]! -= by;
        if (uneven() < before) {
          [at[i], at[j]] = [y, x];
          better = true;
        } else {
          sums[x]! -= by;
          sums[y]! += by;
        }
      }
  }
  return each(at).map((column) => groups.filter((_, i) => at[i] === column));
}
const each = (all: number[]) => [...new Set(all)];

function Items({ brand, items, found }: Group) {
  const ask = useAsk();
  return (
    <ul className="cz-items">
      {items.map((item, i) => (
        <Fragment key={item.name + item.size}>
          {i > 0 && i === found.asked.get(brand.id) && <li className="cz-other">{otherTitle(brand, found)}</li>}
          <li>
            <ItemButton item={item} onAsk={() => ask(askItem(brand, item, found))} />
          </li>
        </Fragment>
      ))}
    </ul>
  );
}

function BrandEntry(group: Group) {
  const { brand, found } = group;
  return (
    <li className="cz-entry">
      <span className="cz-thumb" aria-hidden="true">
        <Pack id={drawingOf(brand, found)} />
      </span>
      <div>
        <h3>{brand.name}</h3>
        {brand.last && <p className="cz-last">{DATED(brand.last)}</p>}
        <Items {...group} />
      </div>
    </li>
  );
}

/** On a phone or a tablet the whole list is one row a name, and each one opens. */
function BrandRow(group: Group) {
  const { brand, items } = group;
  const [open, setOpen] = useState(false);
  return (
    <li className="cz-fold" data-open={open || undefined}>
      <h3>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="cz-thumb" aria-hidden="true">
            <Pack id={brand.id} />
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
  const written = useRef(start);
  const timer = useRef(0);
  const aisle = AISLES.find((a) => a.id === params.get("aisle"))?.id;

  useEffect(() => {
    if (start === written.current) return;
    window.clearTimeout(timer.current);
    written.current = start;
    setText(start);
    setPicked(params.get("pick"));
  }, [start, params]);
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

  /** From the start of the list, wherever it had been scrolled to. */
  function toTop() {
    const top = document.getElementById("cz-list")?.getBoundingClientRect().top ?? 0;
    const bar = Math.ceil(chips.current?.parentElement?.getBoundingClientRect().bottom ?? 0);
    if (top < 0) window.scrollBy(0, top - bar);
  }

  const chips = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const look = useCallback(() => {
    const row = chips.current;
    if (row) setMore(row.scrollLeft + row.clientWidth < row.scrollWidth - 24);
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
  const find = useFind(query);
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
  const columns = useSyncExternalStore(onResize, columnsNow);
  // An aisle narrows a search and never drops it, or a "no Skittles" would be forgotten. New words look through every aisle again.
  const shownAisle = query === start ? aisle : undefined;
  const folded = kind === "all" && !shownAisle && columns < 3;
  const sections = AISLES.filter((a) => !shownAisle || a.id === shownAisle)
    .map((a) => {
      const brands = found.brands.filter((brand) => brand.aisle === a.id);
      // The brands in the picture come first, so the list starts with what you just saw.
      const place = (brand: Brand) => (a.packs.includes(brand.id) ? a.packs.indexOf(brand.id) : a.packs.length);
      if (kind === "all") brands.sort((x, y) => place(x) - place(y) || x.name.localeCompare(y.name));
      const groups = brands.map((brand) => {
        const posted = found.posted.get(brand.id) ?? [];
        // One brand shows everything it has, what was asked for first.
        return { brand, found, items: found.brands.length === 1 ? posted : posted.slice(0, found.asked.get(brand.id)) };
      });
      return { ...a, groups };
    })
    .filter((a) => a.groups.length > 0);
  const visibleOlder = all ? older : older.slice(0, 8);

  // Changing aisle is a step Back can undo, so remember where the list was.
  const cameBack = useNavigationType() === "POP";
  const spots = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const spot = spots.current.get(key);
    if (cameBack && spot !== undefined) window.scrollTo(0, spot);
  }, [key, cameBack]);

  const field = useRef<HTMLTextAreaElement>(null);
  const answers = useRef<HTMLDivElement>(null);
  const enter = useEntered(found, () => answers.current?.querySelector<HTMLElement>("[data-main], .cz-items button")?.focus());
  const submit = () => {
    if (query && query !== written.current) go(query, undefined, written.current !== "");
    // On to the button or the first answer, which also puts a phone's keyboard away.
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
        <h1>Every name</h1>
        <p>From Cosmos’s brands page and past Facebook posts. Ask what’s in today.</p>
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
          {more && (
            <button type="button" className="cz-further" tabIndex={-1} aria-hidden="true" onClick={() => chips.current?.scrollBy({ left: 200, behavior: "smooth" })}>
              <ChevronRight size={24} strokeWidth={2.75} />
            </button>
          )}
        </div>
      </div>
      </div>
      <div id="cz-list" className="cz-list" ref={answers}>
        <p className="cz-sr" role="status">
          {status(found)}
        </p>
        {(packed || kind === "older" || loose(found)) && (
          <div className="cz-found">
            {found.typed && <p>{status(found)}</p>}
            <button type="button" className="cz-button" data-main="" onClick={() => asking(main.question)}>
              {main.button}
            </button>
            {found.read && !found.missed && (
              <button type="button" className="cz-aside" onClick={() => asking(askText(query))}>
                Not it? Ask Cosmos
              </button>
            )}
          </div>
        )}
        {answer && (
          <div className="cz-none">
            {found.brands.length === 0 && (
              <span aria-hidden="true">
                <Pack id="carton" />
              </span>
            )}
            <div>
              <h2>{answer.title}</h2>
              {answer.line && <p>{answer.line}</p>}
              {found.also.length > 0 && <p>Also in your question: {found.also.join(", ")}.</p>}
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
                {inColumns(a.groups, columns === 3 && a.groups.length === 4 ? 4 : columns).map((column, i) => (
                  <ul key={i}>
                    {column.map((group) => (folded ? <BrandRow key={group.brand.id} {...group} /> : <BrandEntry key={group.brand.id} {...group} />))}
                  </ul>
                ))}
              </div>
            </section>
          ))}
        </AskContext.Provider>
        {query && older.length > 0 && (
          <section className="cz-older-list" aria-labelledby="cz-older">
            <h2 id="cz-older">From an older catalog</h2>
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

function Displays() {
  const ask = useAsk();
  const { hash } = useLocation();
  const yours = useRef<HTMLElement>(null);
  const arrived = useRef(false);
  // A link straight to "Run a store?" opens there. Once on the page, the shell does the scrolling.
  useEffect(() => {
    const first = !arrived.current;
    arrived.current = true;
    if (hash !== "#cz-yours") return;
    yours.current?.focus({ preventScroll: true });
    if (first) yours.current?.scrollIntoView({ behavior: "instant" });
  }, [hash]);
  return (
    <>
      <section className="cz-floor" data-floor="blue">
        <div>
          <h1>On the floor at Pay-Less</h1>
          <p>In March 2025, Best Foods went on display at Pay-Less in Mangilao, Micromall, Sumay and Yigo. This is Mangilao’s, with SkyFlakes stacked up the middle.</p>
          <Link className="cz-aside" to="#cz-yours">
            Want one in your store?
          </Link>
        </div>
        <div className="cz-shown">
          <Endcap className="cz-endcap" />
          <button type="button" className="cz-button" onClick={() => ask(askLike("Best Foods at Pay-Less Mangilao, March 2025"))}>
            Ask for one like this
          </button>
        </div>
      </section>
      <section className="cz-floor" data-floor="pale">
        <div>
          <h2>{"And at Don\u00a0Don\u00a0Donki"}</h2>
          <p>OMO liquid detergent went on display in April 2025. Buying a bottle gave shoppers a chance to win a washing machine.</p>
        </div>
        <div className="cz-shown">
          <DetergentDisplay className="cz-detergent" />
          <button type="button" className="cz-button" onClick={() => ask(askLike("OMO at Don Don Donki, April 2025"))}>
            Ask for one like this
          </button>
        </div>
      </section>
      <section className="cz-award">
        <h2>Best in Market Execution</h2>
        <div>
          <p>Unilever gave Cosmos this award at its Singapore conference in September 2023, for the Best Foods “Make Taste Not Waste” campaign.</p>
          <p>Market execution is the work done inside the store: getting a product onto the shelf, on display and in front of shoppers.</p>
        </div>
      </section>
      <section className="cz-floor" data-floor="navy" id="cz-yours" ref={yours} tabIndex={-1}>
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
  const find = useFind(typed);
  const found = useMemo(() => only(shownIf(find(typed), showing), picked), [find, typed, picked, showing]);

  function submit(e?: FormEvent) {
    e?.preventDefault();
    setEmpty(!typed);
    if (!typed) return field.current?.focus();
    ask(plainAsk(found));
  }

  /* The same answer the wall gives, with the brands it matched. */
  const names = found.kind === "match" || found.kind === "close" ? found.brands.map((brand) => brand.name) : [];
  const [brand] = found.brands;
  const heard = `${names.length > 0 ? `${names.slice(0, 5).join(", ")}${names.length > 5 ? ` and ${names.length - 5} more` : ""}. ` : ""}${names.length === 1 && brand?.last ? `${DATED(brand.last)} ` : ""}${status(found)}`;

  return (
    <>
      <section className="cz-contact">
        <div>
          <h1>Call and say the name</h1>
          <p>Cosmos takes orders, product questions and delivery questions by phone and email.</p>
        </div>
        <div>
        <p className="cz-lines">All three lines take orders and questions.</p>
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
      <span aria-hidden="true">
        <Pack id="carton" />
      </span>
      <div>
        <h1>Nothing in this one</h1>
        <p>That page isn’t here.</p>
        <Link className="cz-button" to={HOME}>
          Back to the wall
        </Link>
      </div>
    </section>
  );
}

export default function CosmosSite() {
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
