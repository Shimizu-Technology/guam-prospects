import { Fragment, useRef, useState, type CSSProperties } from "react";
import { Link, useSearchParams } from "react-router";
import { useAsk } from "../ask";
import { PadArt } from "../components/PadArt";
import { AVAILABILITY, BASE, PADS, PRODUCTS, SHARED_CODE, type Product } from "../data";
import { find, type Found } from "../find";
import { askAboutMissing, askAboutProduct, askAboutSharedCode, askAboutStrips } from "../questions";

function Row({ p, found = null }: { p: Product; found?: Found | null }) {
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
        aria-label={`Ask about ${p.inAsk ?? p.name}`}
        onClick={() => ask(askAboutProduct(p, found))}
      >
        Ask
      </button>
    </li>
  );
}

function announce({ rows, strips, silver, shared }: Found) {
  if (shared) return "2 products share this code. Which one do you mean?";
  if (strips && rows.length === 0) return "Test strips: ask Harmon which fit your sanitizer.";
  return `${rows.length} found.${silver ? " Ultra San is not for silver or silver plate." : ""}`;
}

export function ProductsPage() {
  const ask = useAsk();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const results = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const typed = query.trim();
  /** Null shows everything. */
  const found = find(query);
  const rows = found?.rows ?? [];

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
            onKeyDown={(e) => {
              // A whole order code names one pack, so Enter goes straight to asking about it.
              if (e.key !== "Enter" || !found?.code) return;
              ask(found.shared ? askAboutSharedCode() : askAboutProduct(rows[0]!, found));
            }}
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
        {!found && (
          <nav className="eg-jump" aria-label="Product groups">
            {PADS.map((pad) => (
              <Link key={pad.id} to={{ hash: pad.id }} style={{ "--pad": pad.color } as CSSProperties}>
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
        {found && announce(found)}
      </p>

      <div ref={results} className="eg-results">
        {found?.strips && (
          <div className="eg-strips">
            <h2>Test strips</h2>
            <p>Ask Harmon which strips fit the sanitizer you use.</p>
            <div className="eg-actions">
              <button
                type="button"
                className="eg-button"
                onClick={() => ask(askAboutStrips(found.asked))}
              >
                Ask about test strips
              </button>
              <Link className="eg-link" to={`${BASE}/ranges`}>
                See the ranges
              </Link>
            </div>
          </div>
        )}

        {!found &&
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

        {found?.silver && <p className="eg-heads-up">Ultra San™ is not for silver or silver plate. Ask Harmon which product is.</p>}
        {found?.shared && (
          <div className="eg-heads-up">
            <p>
              Ecolab’s bar sheet prints {SHARED_CODE.code} for both of these. Which one do you mean?
            </p>
            <button type="button" className="eg-button" onClick={() => ask(askAboutSharedCode())}>
              Ask about {SHARED_CODE.code}
            </button>
          </div>
        )}
        {rows.length > 0 && (
          <ul className="eg-found">
            {rows.map((p) => (
              <Row key={p.id} p={p} found={found} />
            ))}
          </ul>
        )}

        {found && rows.length === 0 && !found.strips && (
          <div className="eg-empty">
            <h2>Nothing here matches “{typed}”.</h2>
            <p>The Harmon office may still know it.</p>
            <div className="eg-actions">
              <button
                type="button"
                className="eg-button"
                onClick={() => ask(askAboutMissing(typed))}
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
