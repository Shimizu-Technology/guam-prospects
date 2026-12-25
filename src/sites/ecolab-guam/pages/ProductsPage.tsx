import { useEffect, useState, type CSSProperties } from "react";
import { useLocation } from "react-router";
import { useAsk } from "../ask";
import { AVAILABILITY, PADS, PRODUCTS, type Product } from "../data";

const plain = (s: string) => s.toLowerCase().replace(/[™,.“”]/g, "").replace(/×/g, "x");

function matches(p: Product, words: string[]) {
  const place = PADS.find((pad) => pad.id === p.pad)?.name ?? "";
  const text = plain([p.name, p.what, place, ...(p.packs ?? []).flatMap((k) => [k.size, k.code ?? ""])].join(" "));
  return words.every((w) => text.includes(w));
}

function about(p: Product): [string, string][] {
  if (!p.packs) return [["Product", p.name]];
  return [
    ["Product", p.name],
    ["Packs", p.packs.map((k) => (k.code ? `${k.size} (${k.code})` : k.size)).join("\n")],
  ];
}

export function ProductsPage() {
  const { hash } = useLocation();
  const { ask } = useAsk();
  const [query, setQuery] = useState("");
  const words = plain(query).split(/\s+/).filter(Boolean);
  const found = PRODUCTS.filter((p) => matches(p, words));

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <div className="eg-products">
      <div className="eg-products-head">
        <div>
          <h1>Products</h1>
          <p>{AVAILABILITY} The number beside a pack size is its order code.</p>
        </div>
        <label className="eg-search">
          <span>Search by name, job or code</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" placeholder="Try lime or 6117781" />
        </label>
        <p className="eg-sr" role="status">
          {words.length > 0 ? `${found.length} found` : ""}
        </p>
      </div>

      {found.length > 0 ? (
        <div className="eg-list">
          {PADS.map((pad) => {
            const items = found.filter((p) => p.pad === pad.id);
            if (items.length === 0) return null;
            return (
              <section key={pad.id} id={pad.id} className="eg-group" style={{ "--pad": pad.color } as CSSProperties}>
                <div className="eg-group-strip" aria-hidden="true">
                  <span className="eg-stop-pad" />
                </div>
                <div className="eg-group-items">
                  <h2>{pad.name}</h2>
                  <ul>
                    {items.map((p) => (
                      <li key={p.id} className="eg-row">
                        <div className="eg-row-name">
                          <h3>{p.name}</h3>
                          <p>{p.what}</p>
                        </div>
                        {p.packs && (
                          <dl>
                            {p.packs.map((k) => (
                              <div key={k.size}>
                                <dt>{k.size}</dt>
                                <dd>{k.code}</dd>
                              </div>
                            ))}
                          </dl>
                        )}
                        <button
                          type="button"
                          className="eg-ask"
                          aria-label={`Ask about ${p.name}`}
                          onClick={() => ask({ title: `Ask about ${p.name}`, about: about(p), question: "Is this available on Guam?" })}
                        >
                          Ask
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="eg-empty">
          <h2>Nothing here matches “{query.trim()}”.</h2>
          <p>The Harmon office may still know it.</p>
          <div className="eg-actions">
            <button
              type="button"
              className="eg-button"
              onClick={() =>
                ask({
                  title: `Ask about “${query.trim()}”`,
                  about: [["Looking for", query.trim()]],
                  question: "Do you carry this, or something like it?",
                })
              }
            >
              Ask about it
            </button>
            <button type="button" className="eg-link" onClick={() => setQuery("")}>
              Show everything
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
