import { useDeferredValue, useMemo, useState } from "react";
import { Art, type ArtName } from "../Art";
import { askAbout, askTyped, useAsk } from "../ask";
import { BrandName } from "../BrandName";
import { BRANDS, CAB, CUTS, SERIES, type Cut, type Item } from "../data";
import { find } from "../find";
import { keep, kept } from "../kept";

const DRAWN: Partial<Record<string, ArtName>> = { tenderloin: "tenderloin", brisket: "brisket", tomahawk: "tomahawk-raw", patties: "patties" };

function CutRow({ cut }: { cut: Cut }) {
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
      <button type="button" className="fs-ask" onClick={() => ask(askAbout(cut))} aria-label={`Ask about ${cut.said}`}>
        Ask
      </button>
    </li>
  );
}

function BrandRow({ item }: { item: Item }) {
  const ask = useAsk();
  return (
    <li className="fs-brand">
      <button type="button" onClick={() => ask(askAbout(item))} aria-label={`${item.name}, ask sales`}>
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

const Rows = ({ items }: { items: Item[] }) => <ul>{items.map((i) => (i.kind === "cut" ? <CutRow key={i.id} cut={i} /> : <BrandRow key={i.id} item={i} />))}</ul>;

export function CutsPage() {
  // Someone who looks at another page and comes back finds their search as they left it.
  const [typed, setTyped] = useState(() => kept(KEY) ?? "");
  const query = useDeferredValue(typed).trim();
  const ask = useAsk();
  const { named, related, exact } = useMemo(() => find(query), [query]);
  const search = (next: string) => {
    setTyped(next);
    keep(KEY, next);
  };

  return (
    <>
      <section className="fs-find-head">
        <div className="fs-wrap">
          <h1>Start with the dish. Ask for the cut.</h1>
          <p>
            Ten cuts from{" "}
            <a href={SERIES} target="_blank" rel="noopener noreferrer">
              Meat Minutes
            </a>
            , our video series with Guam chefs, and the thirteen brands in our portfolio. It isn’t a stock list, so ask us what’s in.
          </p>
        </div>
      </section>
      <div className="fs-find">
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
              <button type="button" onClick={() => search("")}>
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="fs-list" aria-live="polite">
        {!query && (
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
        {query && (named.length > 0 || related.length > 0) && (
          <div className="fs-wrap">
            {named.length > 0 && (
              <>
                <h2 className="fs-count">{`${named.length} ${named.length === 1 ? "match" : "matches"}`}</h2>
                <Rows items={named} />
              </>
            )}
            {related.length > 0 && (
              <>
                <h2 className={named.length > 0 ? "fs-more" : "fs-count"}>{named.length > 0 ? "Also ask about" : `For “${query}”, ask about ${related.length === 1 ? "this name" : "these"} first`}</h2>
                <Rows items={related} />
              </>
            )}
            {!exact && (
              <button type="button" className="fs-link" onClick={() => ask(askTyped(query))}>
                Not it? Ask about “{query}”
              </button>
            )}
          </div>
        )}
        {query && named.length === 0 && related.length === 0 && (
          <div className="fs-wrap fs-none">
            <h2>“{query}” isn’t on this page.</h2>
            <p>We may still be able to help.</p>
            <button type="button" className="fs-btn" onClick={() => ask(askTyped(query))}>
              Ask about “{query}”
            </button>
          </div>
        )}
      </div>
    </>
  );
}
