import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { Still, type StillName } from "../Art";
import { askAbout, askFor, useAsk } from "../ask";
import { BrandName } from "../BrandName";
import { BASE, BRANDS, CAB, CUTS, HEAD_OFFICE, SERIES, type Brand, type Cut, type Item } from "../data";
import { find, type Found, type Typed } from "../find";
import { keep, kept, SEARCH } from "../kept";

function CutRow({ cut, typed }: { cut: Cut; typed?: Typed }) {
  const ask = useAsk();
  return (
    <li className="fs-cut">
      <Still name={`row-${cut.id}` as StillName} className="fs-thumb" />
      <h3>{cut.name}</h3>
      <button type="button" className="fs-ask" onClick={() => ask(askAbout(cut, typed))} aria-label={`Ask about ${cut.said}`}>
        Ask
      </button>
      <p className="fs-dishes">
        {cut.dishes.map((d) => (
          <a key={d.watch} href={d.watch} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${d.name} on YouTube`}>
            {d.name}
          </a>
        ))}
      </p>
    </li>
  );
}

function BrandRow({ item, typed }: { item: Brand; typed?: Typed }) {
  const ask = useAsk();
  return (
    <li className="fs-brand">
      <button type="button" onClick={() => ask(askAbout(item, typed))} aria-label={`${item.name} Ask sales`}>
        <span>
          <BrandName name={item.name} />
        </span>
        <em aria-hidden="true">Ask</em>
      </button>
    </li>
  );
}


/** `typed` is the search that led here, so the question carries what they asked for. */
const Rows = ({ items, typed }: { items: Item[]; typed?: Typed }) => <ul>{items.map((i) => (i.kind === "cut" ? <CutRow key={i.id} cut={i} typed={typed} /> : <BrandRow key={i.id} item={i} typed={typed} />))}</ul>;

/** The heading only counts, or says how close these come. It never says what an item is, or that we have it. */
const UNSURE = "We can’t tell from here. Ask us.";
const CLOSE = "These come closest. Your question goes as you typed it.";
function heading({ named, closest, whole, unsure, missing }: Found) {
  if (named.length + closest.length === 0) return unsure ? UNSURE : missing ? `${missing} isn’t in our videos. Ask us, or start from these.` : "We couldn’t match that wording. Ask us.";
  return whole ? `${named.length} ${named.length === 1 ? "item" : "items"}` : CLOSE;
}

function Results({ query }: { query: string }) {
  const ask = useAsk();
  const found = useMemo(() => find(query), [query]);
  const { typed, named, closest, whole, unsure, missing, start, see } = found;
  const some = named.length + closest.length > 0;
  return (
    <div className="fs-wrap">
      {some ? (
        <>
          <h2 className="fs-count">{heading(found)}</h2>
          {unsure && <p className="fs-diet">{UNSURE}</p>}
          <Rows items={whole ? named : [...named, ...closest]} typed={typed} />
          {whole && closest.length > 0 && (
            <>
              <h2 className="fs-more">Close to it</h2>
              <Rows items={closest} typed={typed} />
            </>
          )}
          <button type="button" className="fs-link" onClick={() => ask(askFor(typed))}>
            Not it? Ask in your own words
          </button>
        </>
      ) : (
        <>
          <div className="fs-none">
            <h2>{heading(found)}</h2>
            <button type="button" className="fs-btn" onClick={() => ask(askFor(typed))}>
              Ask us
            </button>
            {see === "office" && (
              <a className="fs-link" href={HEAD_OFFICE} target="_blank" rel="noopener noreferrer">
                Head office contact page
              </a>
            )}
            {see === "supply" && (
              <Link className="fs-link" to={`${BASE}/who-we-supply`}>
                Who we supply
              </Link>
            )}
          </div>
          {start && (
            <>
              {!missing && <h2 className="fs-more">Or start from these</h2>}
              <Rows items={CUTS} typed={typed} />
            </>
          )}
        </>
      )}
    </div>
  );
}

/** Screen readers hear the heading once the typing stops. The rows themselves stay quiet until they're visited. */
function Count({ query }: { query: string }) {
  const [said, say] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const found = query ? find(query) : undefined;
      say(found ? heading(found) : "");
    }, 500);
    return () => window.clearTimeout(timer);
  }, [query]);
  return (
    <p role="status" className="fs-heard">
      {said}
    </p>
  );
}

export function CutsPage() {
  // Someone who looks at another page and comes back finds their search as they left it.
  const [typed, setTyped] = useState(() => kept(SEARCH) ?? "");
  const query = typed.trim();
  const bar = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const typing = useRef(false);
  const search = (next: string) => {
    typing.current = true;
    setTyped(next);
    keep(SEARCH, next);
  };
  // Searching from halfway down the list starts the answers right under the bar, not behind it.
  useLayoutEffect(() => {
    if (!typing.current || !bar.current || !list.current) return;
    const top = list.current.getBoundingClientRect().top + window.scrollY - bar.current.offsetHeight;
    // An exact place, because Safari still reports the old scroll position when a pasted search shortens the page.
    if (window.scrollY > top) window.scrollTo({ top, behavior: "instant" });
  }, [query]);

  return (
    <>
      <section className="fs-find-head">
        <div className="fs-wrap">
          <h1>Start with the dish. Ask for the cut.</h1>
          <p>
            Ten beef items from{" "}
            <a href={SERIES} target="_blank" rel="noopener noreferrer">
              Meat Minutes
            </a>
            , our video series with Guam chefs, and the thirteen brands from our portfolio. It isn’t a stock list, so ask us what’s in.
          </p>
        </div>
      </section>
      <div ref={bar} className="fs-find">
        <div className="fs-wrap">
          <label htmlFor="fs-search">Search a dish, cut or brand</label>
          <div className="fs-find-box">
            <input
              id="fs-search"
              type="search"
              value={typed}
              onChange={(e) => search(e.target.value)}
              placeholder="Loco moco, brisket, Tyson"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="search"
            />
            {typed && (
              <button
                type="button"
                onClick={(e) => {
                  search("");
                  e.currentTarget.parentElement?.querySelector("input")?.focus();
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
      <Count query={query} />

      <div ref={list} className="fs-list">
        {query ? (
          <Results query={query} />
        ) : (
          <div className="fs-wrap fs-columns">
            <section aria-labelledby="cuts">
              <h2 id="cuts">
                <BrandName name={CAB} /> cuts, and what to watch chefs make with them
              </h2>
              <Rows items={CUTS} />
            </section>
            <section aria-labelledby="brands">
              <h2 id="brands">Brands</h2>
              <Rows items={BRANDS} />
            </section>
          </div>
        )}
      </div>
    </>
  );
}
