import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { useAsk } from "../ask";
import { PadArt } from "../components/PadArt";
import { AVAILABILITY, BASE, BRANCH, PADS, PRODUCTS, SHARED_CODE, type Product } from "../data";
import { find, notListed, type Found } from "../find";
import { askAboutMissing, askAboutProduct, askAboutSharedCode, askAboutStrips } from "../questions";

function Row({ p, found = null }: { p: Product; found?: Found | null }) {
  const ask = useAsk();
  const here = useLocation().hash === `#${p.id}`;
  const shared = SHARED_CODE.items.find((i) => i.id === p.id);
  return (
    <li className="eg-row" id={p.id} data-here={here ? "" : undefined}>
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
                <dd>{k.code ?? SHARED_CODE.code}</dd>
              </div>
            ))}
          </dl>
          {(p.note ?? shared) && <p>{p.note ?? shared!.flag}</p>}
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

/** What has to be read before the results: what's safe, what fits, and who to call. */
function HeadsUp({ found }: { found: Found }) {
  const ask = useAsk();
  if (found.silver) return <p className="eg-heads-up">Ultra San™ is not for silver or silver plate. Ask Harmon which product is.</p>;
  if (found.wants === "repair") {
    return (
      <div className="eg-heads-up">
        <p>Need service or a repair?</p>
        <a className="eg-button" href={BRANCH.phoneHref}>
          Call {BRANCH.phone}
        </a>
      </div>
    );
  }
  if (found.heat) return <p className="eg-heads-up">High-temp dish machines sanitize with heat, in a hot-water final rinse. Ask Harmon what yours needs.</p>;
  if (found.shared) {
    return (
      <div className="eg-heads-up">
        <p>
          Ecolab’s bar sheet prints {SHARED_CODE.code} for both of these. Which one do you mean?
        </p>
        <button type="button" className="eg-button" onClick={() => ask(askAboutSharedCode())}>
          Ask about {SHARED_CODE.code}
        </button>
      </div>
    );
  }
  if (found.size && found.rows.length > 0 && found.rows.every((p) => notListed(p, found))) {
    return <p className="eg-heads-up">{found.size.says} isn’t a size we list. Ask Harmon if they can get it.</p>;
  }
  return null;
}

function announce({ rows, strips, silver, shared, wants }: Found) {
  if (wants === "repair") return `For service or a repair, call ${BRANCH.phone}.`;
  if (shared) return "2 products share this code. Which one do you mean?";
  if (strips && rows.length === 0 && !silver) return "Test strips: ask Harmon which fit your sanitizer.";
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

  // A link to one row, opened from outside the site. The page draws after the browser has looked for it.
  useEffect(() => {
    if (window.location.hash && window.scrollY === 0) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);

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
        {found && <HeadsUp found={found} />}
        {found?.strips && (
          <div className="eg-strips">
            <h2>Test strips</h2>
            <p>Ask Harmon which strips fit the sanitizer you use.</p>
            <div className="eg-actions">
              <button
                type="button"
                className="eg-button"
                onClick={() => ask(askAboutStrips(found.asked, found.silver))}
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

        {rows.length > 0 && (
          <>
            <h2 className="eg-sr">Products found</h2>
            <ul className="eg-found">
              {rows.map((p) => (
                <Row key={p.id} p={p} found={found} />
              ))}
            </ul>
          </>
        )}

        {found && rows.length === 0 && !found.strips && (
          <div className="eg-empty">
            {!found.wants && <h2>We couldn’t match that wording.</h2>}
            <p>
              {found.wants ? "The Harmon office can answer that." : "The Harmon office may still have it."}
              {found.wants !== "repair" && (
                <>
                  {" "}
                  <a className="eg-link" href={BRANCH.phoneHref}>
                    Call {BRANCH.phone}
                  </a>
                </>
              )}
            </p>
            <div className="eg-actions">
              <button
                type="button"
                className="eg-button"
                onClick={() => ask(askAboutMissing(typed, found.wants))}
              >
                Ask {BRANCH.name}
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
