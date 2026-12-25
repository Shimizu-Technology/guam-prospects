import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, Route, Routes, useLocation, useNavigationType, useSearchParams } from "react-router";
import { ChevronRight, Search, X } from "lucide-react";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { AskContext, askBrand, askItem, askMissing, askOlder, askWanted, useAsk, type Question } from "./ask";
import { DetergentDisplay, Endcap } from "./Displays";
import { find } from "./find";
import { AISLES, CONTACT, type AisleId, type Brand, type Posted } from "./names";
import { NameBar, Pack, PackDefs } from "./Packs";
import { sizeOf } from "./sizes";
import { Stage } from "./Stage";
import site from "./site.json";
import "./theme.css";

const HOME = "/cosmos";
const PHONES = [
  { phone: "(671) 477-5973", c: "#e0332e", ink: "#ffffff" },
  { phone: "(671) 477-5974", c: "#ffffff", ink: "#24337a" },
  { phone: "(671) 477-5975", c: "#fadb05", ink: "#24337a" },
];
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
        title={page in TITLES ? TITLES[page] : "Not found"}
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
          <AskSheet key={question.title} title={question.title} about={question.about} question={question.question} contact={CONTACT} onClose={() => setQuestion(null)} />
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

function Award() {
  return (
    <section className="cz-award">
      <h2>Best in Market Execution</h2>
      <p>An award Cosmos won in September 2023 at the Unilever Singapore Conference, for its Best Foods “Make Taste Not Waste” campaign.</p>
    </section>
  );
}

function Home() {
  return (
    <>
      <Stage />
      <section className="cz-aisles" aria-label="What Cosmos carries">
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
          <Endcap className="cz-endcap" />
          <figcaption>Best Foods at Pay-Less Mangilao, March 2025</figcaption>
        </figure>
        <div>
          <h2>Seen at Pay-Less</h2>
          <p>You’ll find Cosmos products at stores including <span className="cz-keep">Pay-Less</span> and <span className="cz-keep">Don Don Donki</span>.</p>
          <Link className="cz-button" to={`${HOME}/displays`}>
            See the displays
          </Link>
        </div>
      </section>
      <Award />
      <section className="cz-call">
        <h2>Rather talk to someone?</h2>
        <a href={tel(CONTACT.phone)} aria-label={`Call ${CONTACT.phone}`} className="cz-bar">
          <NameBar text={CONTACT.phone} c="#e0332e" ink="#ffffff" stretch={1.5} />
        </a>
        <p>
          Cosmos takes orders and delivery questions by phone and at <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.
        </p>
      </section>
    </>
  );
}

/* ---------- every name, as a list ---------- */

function BrandEntry({ brand, items }: { brand: Brand; items: Posted[] }) {
  const ask = useAsk();
  return (
    <li className="cz-entry">
      <span className="cz-thumb" aria-hidden="true">
        <Pack id={brand.id} />
      </span>
      <div>
        <h3>{brand.name}</h3>
        <ul className="cz-items">
          {items.map((item) => (
            <li key={item.name + item.size}>
              <button type="button" onClick={() => ask(askItem(brand.name, item.name, item.size))}>
                <span>{item.name}</span>
                {item.size && <small>{item.size}</small>}
              </button>
            </li>
          ))}
          {items.length === 0 && (
            <li>
              <button type="button" onClick={() => ask(askBrand(brand.name))}>
                <span>Ask which products are in</span>
              </button>
            </li>
          )}
        </ul>
      </div>
    </li>
  );
}

function Brands() {
  const [params, setParams] = useSearchParams();
  const ask = useAsk();
  const typed = params.get("q") ?? "";
  const [text, setText] = useState(typed);
  const [all, setAll] = useState(false);
  const written = useRef(typed);
  const timer = useRef(0);
  const aisle = AISLES.find((a) => a.id === params.get("aisle"))?.id;

  useEffect(() => {
    if (typed === written.current) return;
    window.clearTimeout(timer.current);
    written.current = typed;
    setText(typed);
  }, [typed]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const go = (q: string, nextAisle: AisleId | undefined, replace: boolean) => {
    window.clearTimeout(timer.current);
    written.current = q;
    const next: Record<string, string> = {};
    if (q) next.q = q;
    if (nextAisle) next.aisle = nextAisle;
    setParams(next, { replace, preventScrollReset: true });
  };
  const type = (value: string) => {
    setText(value);
    setAll(false);
    window.clearTimeout(timer.current);
    // A search looks through every aisle.
    timer.current = window.setTimeout(() => go(value.trim(), undefined, true), value ? 350 : 0);
  };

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
  const found = useMemo(() => find(query), [query]);
  const { kind, older } = found;
  const only = kind === "item" ? found.brands[0] : undefined;
  const shownAisle = query ? undefined : aisle;
  const sections = AISLES.filter((a) => !shownAisle || a.id === shownAisle)
    .map((a) => {
      const brands = found.brands.filter((brand) => brand.aisle === a.id);
      // The brands in the picture come first, so the list starts with what you just saw.
      const place = (brand: Brand) => (a.packs.includes(brand.id) ? a.packs.indexOf(brand.id) : a.packs.length);
      if (!query) brands.sort((x, y) => place(x) - place(y) || x.name.localeCompare(y.name));
      const groups = brands.map((brand) => {
        const posted = found.posted.get(brand.id) ?? [];
        return { brand, items: posted.slice(0, found.asked.get(brand.id) ?? posted.length) };
      });
      return { ...a, groups };
    })
    .filter((a) => a.groups.length > 0);
  const count = sections.flatMap((a) => a.groups).reduce((sum, { items }) => sum + Math.max(1, items.length), 0);
  const visibleOlder = all ? older : older.slice(0, 8);

  // Changing aisle is a step Back can undo, so remember where the list was.
  const { key } = useLocation();
  const cameBack = useNavigationType() === "POP";
  const spots = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const spot = spots.current.get(key);
    if (cameBack && spot !== undefined) window.scrollTo(0, spot);
  }, [key, cameBack]);

  const pickAisle = (id: AisleId | undefined) => {
    if (id === aisle && !query) return;
    spots.current.set(key, window.scrollY);
    setText("");
    go("", id, false);
    const list = document.getElementById("cz-list");
    if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView();
  };

  return (
    <>
      <section className="cz-title">
        <h1>Every name</h1>
        <p>Products Cosmos has posted on Facebook, by brand. Pick one to ask if it’s in.</p>
      </section>
      <div className="cz-find">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            (document.activeElement as HTMLElement | null)?.blur();
          }}
        >
          <Search size={22} strokeWidth={2.5} aria-hidden="true" />
          <input type="text" inputMode="search" enterKeyHint="search" aria-label="Search brands and products" placeholder="Brand or product" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={60} value={text} onChange={(e) => type(e.target.value)} />
          {text && (
            <button type="button" aria-label="Clear search" onClick={() => type("")}>
              <X size={22} strokeWidth={2.5} aria-hidden="true" />
            </button>
          )}
        </form>
        <div className="cz-tabs">
          <div ref={chips} className="cz-chips" role="group" aria-label="Aisle" onScroll={look}>
            {[{ id: undefined, title: "All" }, ...AISLES].map((a) => (
              <button key={a.title} type="button" aria-pressed={!query && aisle === a.id} onClick={() => pickAisle(a.id)}>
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
      <div id="cz-list" className="cz-list">
        <p role="status" className={query ? "cz-found" : "cz-sr"}>
          {kind !== "all" && found.brands.length > 0 && (found.near ? `Closest to “${query}”:` : only ? "" : `${count} for “${query}”`)}
        </p>
        {only && (
          <div className="cz-wanted">
            <h2>
              {only.name} is here. Ask about {found.wanted}.
            </h2>
            <button type="button" className="cz-button" onClick={() => ask(askWanted(only.name, found.wanted))}>
              Ask about {found.wanted.length < 20 ? found.wanted : "it"}
            </button>
          </div>
        )}
        {sections.map((a) => (
          <section key={a.id} aria-labelledby={`cz-${a.id}`}>
            <div className="cz-band" data-aisle={a.id}>
              <h2 id={`cz-${a.id}`}>{a.title}</h2>
              {!query && <PackRow ids={a.packs} />}
            </div>
            <ul className="cz-entries" data-few={!query && !shownAisle ? "" : undefined}>
              {a.groups.map((group) => (
                <BrandEntry key={group.brand.id} {...group} />
              ))}
            </ul>
            {!query && !shownAisle && a.groups.length > 4 && (
              <button type="button" className="cz-button cz-more" data-quiet="" onClick={() => pickAisle(a.id)}>
                All {a.groups.length} in {a.title.toLowerCase()}
              </button>
            )}
          </section>
        ))}
        {(kind === "none" || kind === "principal") && (
          <div className="cz-none">
            <span aria-hidden="true">
              <Pack id="carton" />
            </span>
            <div>
              <h2>{kind === "none" ? `No ${found.name} here` : found.name}</h2>
              <p>{kind === "none" ? "The sales team can tell you if they can get it." : "Cosmos shows Diversey on its home page but hasn’t posted its products. Ask what they can get."}</p>
              <button type="button" className="cz-button" onClick={() => ask(askMissing(found.name))}>
                Ask about {found.name.length > 22 ? "it" : found.name}
              </button>
              {found.guess && (
                <button type="button" className="cz-aside" onClick={() => type(found.guess?.name ?? "")}>
                  Did you mean {found.guess.name}?
                </button>
              )}
            </div>
          </div>
        )}
        {query && older.length > 0 && (
          <section className="cz-older-list" aria-labelledby="cz-older">
            <h2 id="cz-older">From an older catalog</h2>
            <p>{kind === "older" ? `Cosmos hasn’t posted “${query}” lately. Pick one to ask if they still carry it.` : "Pick one to ask if they still carry it."}</p>
            <ul>
              {visibleOlder.map((name) => (
                <li key={name}>
                  <button type="button" onClick={() => ask(askOlder(name))}>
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
  return (
    <>
      <section className="cz-floor" data-floor="blue">
        <div>
          <h1>On the floor at Pay-Less</h1>
          <p>In March 2025, Best Foods went on display at Pay-Less in Mangilao, Micromall, Sumay and Yigo. This is Mangilao’s, with SkyFlakes stacked up the middle.</p>
        </div>
        <Endcap className="cz-endcap" />
      </section>
      <section className="cz-floor" data-floor="pale">
        <div>
          <h2>{"And at Don\u00a0Don\u00a0Donki"}</h2>
          <p>OMO liquid detergent went on display in April 2025.</p>
        </div>
        <DetergentDisplay className="cz-detergent" />
      </section>
      <section className="cz-floor" data-floor="navy">
        <h2>Run a store?</h2>
        <div>
          <p>Ask which brands could go on display, and what it takes.</p>
          <button
            type="button"
            className="cz-button"
            onClick={() => ask({ title: "Ask about a display", about: [["About", "A display for our store"]], question: "Which brands could we put on display, and what would you need from us?" })}
          >
            Ask about a display
          </button>
        </div>
      </section>
      <Award />
    </>
  );
}

/* ---------- contact ---------- */

function Contact() {
  const ask = useAsk();
  const [name, setName] = useState("");
  const [empty, setEmpty] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const typed = name.trim().replace(/\s+/g, " ");
    setEmpty(!typed);
    if (!typed) return field.current?.focus();
    const { kind, brands, near, wanted, name: meant } = find(typed);
    const [brand] = brands;
    if (!brand || brands.length > 1 || near) return ask(askMissing(meant));
    ask(kind === "item" ? askWanted(brand.name, wanted) : askBrand(brand.name));
  }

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
          {PHONES.map(({ phone, c, ink }) => (
            <li key={phone}>
              <a href={tel(phone)} aria-label={`Call ${phone}`} className="cz-bar">
                <NameBar text={phone} c={c} ink={ink} stretch={1.45} />
              </a>
            </li>
          ))}
        </ul>
        </div>
      </section>
      <section className="cz-write">
        <form noValidate onSubmit={submit}>
          <h2>
            <label htmlFor="cz-which">Or write. Which brand?</label>
          </h2>
          <div>
            <input id="cz-which" ref={field} type="text" required maxLength={60} autoComplete="off" aria-invalid={empty} aria-describedby="cz-which-note" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Lipton" />
            <button type="submit" className="cz-button">
              Ask
            </button>
          </div>
          <p id="cz-which-note" role="alert">
            {empty && !name.trim() ? "Type a brand first." : ""}
          </p>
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
