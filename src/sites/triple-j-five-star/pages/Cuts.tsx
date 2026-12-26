import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Art, type ArtName } from "../Art";
import { askAbout, askFor, useAsk } from "../ask";
import { BrandName } from "../BrandName";
import { BRANDS, CAB, CUTS, SERIES, type Brand, type Cut, type Item } from "../data";
import { find, type Found, type Typed } from "../find";
import { keep, kept } from "../kept";

const DRAWN: Partial<Record<string, ArtName>> = { tenderloin: "tenderloin", brisket: "brisket", tomahawk: "tomahawk-raw", patties: "patties" };

function CutRow({ cut, typed }: { cut: Cut; typed?: Typed }) {
  const ask = useAsk();
  const art = DRAWN[cut.id];
  return (
    <li className="fs-cut" data-art={art && ""}>
      <div>
        <h3>{cut.name}</h3>
        <p className="fs-dishes">
          <span>Watch</span>
          {cut.dishes.map((d) => (
            <a key={d.watch} href={d.watch} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${d.name} on YouTube`}>
              {d.name}
            </a>
          ))}
        </p>
      </div>
      {art && <Art name={art} />}
      <button type="button" className="fs-ask" onClick={() => ask(askAbout(cut, typed))} aria-label={`Ask about ${cut.said}`}>
        Ask
      </button>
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

const KEY = "five-star-search";
const [PICTURED, PLAIN] = [CUTS.filter((c) => DRAWN[c.id]), CUTS.filter((c) => !DRAWN[c.id])];

/** `typed` is the search that led here, so the question carries what they asked for. */
const Rows = ({ items, typed }: { items: Item[]; typed?: Typed }) => <ul>{items.map((i) => (i.kind === "cut" ? <CutRow key={i.id} cut={i} typed={typed} /> : <BrandRow key={i.id} item={i} typed={typed} />))}</ul>;

const WHY: Record<Found["why"], string> = {
  absent: "Not on this page.",
  rival: "We haven’t listed that here.",
  service: "That’s one for sales.",
  lost: "We couldn’t match that wording.",
};
const matches = (n: number) => `${n} ${n === 1 ? "match" : "matches"}`;

function Results({ query }: { query: string }) {
  const ask = useAsk();
  const found = useMemo(() => find(query), [query]);
  const { typed, named, related, close, cook, exact, why, diet } = found;
  const theirs = useMemo(() => askFor(typed), [typed]);
  const some = named.length + related.length > 0;
  const words = why === "service" ? `“${query}”` : theirs.item;
  return (
    <div className="fs-wrap">
      {some && diet && <p className="fs-diet">This page doesn’t say what’s {diet}. Your question will ask.</p>}
      {named.length > 0 && (
        <>
          <h2 className="fs-count">{matches(named.length)}</h2>
          <Rows items={named} typed={typed} />
        </>
      )}
      {related.length > 0 && (
        <>
          <h2 className={named.length > 0 ? "fs-more" : "fs-count"}>{named.length > 0 ? "Also ask about" : `For “${query}”, ask about ${related.length === 1 ? "this name" : "these"} first`}</h2>
          <Rows items={related} typed={typed} />
        </>
      )}
      {some && !exact && (
        <button type="button" className="fs-link" onClick={() => ask(theirs)}>
          {typed.wants.length > 1 ? `Ask about “${query}” in one message` : `Not it? Ask about “${query}”`}
        </button>
      )}
      {!some && (
        <div className="fs-none">
          <h2>{WHY[why]}</h2>
          <button type="button" className="fs-btn" onClick={() => ask(theirs)}>
            {why === "service" ? "Ask about" : "Ask for"} {words}
          </button>
        </div>
      )}
      {cook.length > 0 && (
        <>
          <h2 className="fs-more">You could make it with</h2>
          <Rows items={cook} typed={typed} />
        </>
      )}
      {close.length > 0 && (
        <>
          <h2 className="fs-more">Not the same, but close</h2>
          <Rows items={close} typed={typed} />
        </>
      )}
    </div>
  );
}

/** Screen readers hear how many, once the typing stops. The rows themselves stay quiet until they're visited. */
function Count({ query }: { query: string }) {
  const [said, say] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!query) return say("");
      const { named, related, why } = find(query);
      say(named.length > 0 ? matches(named.length) : related.length > 0 ? `${related.length} to ask about` : `${WHY[why]} You can ask sales.`);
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
  const [typed, setTyped] = useState(() => kept(KEY) ?? "");
  const query = typed.trim();
  const bar = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const typing = useRef(false);
  const search = (next: string) => {
    typing.current = true;
    setTyped(next);
    keep(KEY, next);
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
                <BrandName name={CAB} /> cuts, and what chefs made with them
              </h2>
              <Rows items={PICTURED} />
              <h2 className="fs-more">Six more from the series</h2>
              <Rows items={PLAIN} />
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
