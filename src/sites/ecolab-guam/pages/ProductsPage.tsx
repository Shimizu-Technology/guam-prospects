import { Fragment, useRef, useState, type CSSProperties } from "react";
import { Link, useSearchParams } from "react-router";
import { searchItems } from "../../../kit/search";
import { useAsk, type AskAbout } from "../ask";
import { PadArt } from "../components/PadArt";
import { AVAILABILITY, BASE, PADS, PRODUCTS, TEST_STRIPS_WORDS, type Product } from "../data";

const padOf = (p: Product) => PADS.find((pad) => pad.id === p.pad)!;

const textOf = (p: Product) =>
  [p.name, p.what, p.reg, ...(p.models ?? []), padOf(p).name, p.also, ...(p.packs ?? []).flatMap((k) => [k.size, k.code])].filter(Boolean).join(" ");

/** "test strip", "quat strips", "test kit": a question about strips, not about a product. */
const asksForStrips = (query: string) =>
  /strip|test|litmus|paper|qt|hydrion/i.test(query) && searchItems([TEST_STRIPS_WORDS], query, (words) => words).length > 0;

/** Nobody lists a hand soap here, so the search shows Hands, where the answer is to ask. */
const meaning = (query: string) => (/^\s*hand\s*soaps?\s*$/i.test(query) ? "hand sanitizer" : query);

const packLabel = (k: { size: string; code?: string }) => (k.code ? `${k.size} (${k.code})` : k.size);

function askAbout(p: Product): AskAbout {
  const packs = (p.packs ?? []).map(packLabel);
  return {
    title: `Ask about ${p.name}`,
    about: [["Product", p.name], ...(packs.length === 1 ? [["Pack", packs[0]!] as [string, string]] : [])],
    question: "Is this available on Guam?",
    packs: packs.length > 1 ? packs : undefined,
  };
}

function Row({ p }: { p: Product }) {
  const ask = useAsk();
  return (
    <li className="eg-row">
      <div className="eg-row-name">
        <h3>{p.name}</h3>
        {(p.what || p.reg) && (
          <p>
            {p.what}{" "}
            {p.models?.map((m, i) => (
              <Fragment key={m}>
                {i > 0 && (i + 1 === p.models!.length ? " and " : ", ")}
                <span className="eg-reg">{m}</span>
              </Fragment>
            ))}
            {p.models && "."}
            {p.reg && <span className="eg-reg eg-quiet">{p.reg}</span>}
          </p>
        )}
      </div>
      {p.packs && (
        <div className="eg-packs">
          <dl>
            {p.packs.map((k) => (
              <div key={k.size}>
                <dt>{k.size}</dt>
                <dd>{k.code ?? "Ask Harmon"}</dd>
              </div>
            ))}
          </dl>
          {p.note && <p>{p.note}</p>}
        </div>
      )}
      <button
        type="button"
        className="eg-ask"
        aria-label={`Ask about ${p.name}`}
        onClick={() => ask(askAbout(p))}
      >
        Ask
      </button>
    </li>
  );
}

export function ProductsPage() {
  const ask = useAsk();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const results = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const typed = query.trim();
  const found = searchItems(PRODUCTS, meaning(query), textOf);
  const strips = asksForStrips(typed);

  function search(next: string) {
    setQuery(next);
    setParams(next.trim() ? { q: next.trim() } : {}, { replace: true });
    // Typing from far down the list would otherwise leave the results above the screen.
    if (results.current && results.current.getBoundingClientRect().top < 0) results.current.scrollIntoView();
  }

  return (
    <div className="eg-products">
      <div className="eg-products-head">
        <h1>Products</h1>
        <p>{AVAILABILITY} The number beside a pack size is its order code.</p>
      </div>
      <div className="eg-finder">
        <div className="eg-search">
          <label htmlFor="product-search">Search by name, job or code</label>
          <input
            ref={field}
            id="product-search"
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
            autoComplete="off"
            enterKeyHint="search"
            placeholder="Try bleach, lime or 6117781"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                search("");
                field.current?.focus();
              }}
            >
              Clear
            </button>
          )}
        </div>
        {!typed && (
          <nav className="eg-jump" aria-label="Product groups">
            {PADS.map((pad) => (
              <Link key={pad.id} to={{ hash: pad.id }} replace style={{ "--pad": pad.color } as CSSProperties}>
                <span className="eg-stop-pad">
                  <PadArt id={pad.id} />
                </span>
                {pad.name}
              </Link>
            ))}
          </nav>
        )}
      </div>
      <p className="eg-sr" role="status">
        {typed ? `${found.length} found` : ""}
      </p>

      <div ref={results} className="eg-results">
        {strips && (
          <div className="eg-strips">
            <h2>Test strips</h2>
            <p>Ask Harmon which strips fit the sanitizer you use.</p>
            <div className="eg-actions">
              <button
                type="button"
                className="eg-button"
                onClick={() =>
                  ask({
                    title: "Ask about test strips",
                    about: [["Looking for", "Test strips"]],
                    question: "Which test strips fit our sanitizer? We use ",
                  })
                }
              >
                Ask about test strips
              </button>
              <Link className="eg-link" to={`${BASE}/ranges`}>
                See the ranges
              </Link>
            </div>
          </div>
        )}

        {!typed &&
          PADS.map((pad) => (
            <section key={pad.id} id={pad.id} className="eg-group" style={{ "--pad": pad.color } as CSSProperties}>
              <div className="eg-group-pad">
                <span className="eg-stop-pad">
                  <PadArt id={pad.id} />
                </span>
              </div>
              <div className="eg-group-items">
                <h2>{pad.name}</h2>
                <ul>
                  {PRODUCTS.filter((p) => p.pad === pad.id).map((p) => (
                    <Row key={p.id} p={p} />
                  ))}
                </ul>
              </div>
            </section>
          ))}

        {typed && found.length > 0 && (
          <ul className="eg-found">
            {found.map((p) => (
              <Row key={p.id} p={p} />
            ))}
          </ul>
        )}

        {typed && found.length === 0 && !strips && (
          <div className="eg-empty">
            <h2>Nothing here matches “{typed}”.</h2>
            <p>The Harmon office may still know it.</p>
            <div className="eg-actions">
              <button
                type="button"
                className="eg-button"
                onClick={() =>
                  ask({
                    title: `Ask about “${typed}”`,
                    about: [["Looking for", typed]],
                    question: "Do you carry this, or something like it?",
                  })
                }
              >
                Ask about it
              </button>
              <button type="button" className="eg-link" onClick={() => search("")}>
                Show everything
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
