import { useEffect, useMemo, useRef, useSyncExternalStore, type CSSProperties } from "react";
import { Link, useSearchParams } from "react-router";
import { askProduct, useAsk } from "../ask";
import { Pack } from "../art/Packs";
import { countIn, LAYERS, PARTNERS, product, PRODUCTS, type Layer, type Product } from "../data";
import { DrinkFilter } from "../Drink";
import { askPartner, find, type Lead } from "../find";

/** Phones and tablets open on a few from each layer; one tap shows the rest. */
const ROOMY = "(min-width: 1024px)";
const subscribe = (change: () => void) => {
  const query = window.matchMedia(ROOMY);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};
const isRoomy = () => window.matchMedia(ROOMY).matches;

function Row({ p, branded }: { p: Product; branded?: boolean }) {
  const ask = useAsk();
  return (
    <li>
      <button type="button" className="tbs-row" onClick={() => ask(askProduct(p))}>
        <span className="tbs-row-name">{p.name}</span>
        <span className="tbs-row-pack">
          {(branded || (p.group !== p.brand && p.layer !== "syrup")) && <b>{p.brand}</b>}
          {(p.pack || branded) && <span>{p.pack || "Ask for sizes"}</span>}
        </span>
        <span className="tbs-row-ask">Ask</span>
      </button>
    </li>
  );
}

/** True when the business lists no size for anything in the group. */
const unsized = (items: Product[], group: string) => items.filter((p) => p.group === group).every((p) => !p.pack);

function LayerList({ layer, items, onAll }: { layer: Layer; items: Product[]; onAll?: () => void }) {
  const present = [...new Set(items.map((p) => p.group))];
  const groups = (layer.groups ?? present).filter((g) => present.includes(g));
  return (
    <section className="tbs-list" style={{ "--layer": layer.color, "--on": layer.on } as CSSProperties} aria-labelledby={`list-${layer.id}`}>
      <header>
        <h2 id={`list-${layer.id}`}>{layer.name}</h2>
        <p>{layer.line}</p>
        <Pack id={layer.id} className="tbs-list-pack" />
      </header>
      {onAll && (
        <div className="tbs-group" data-few="">
          <ul>
            {layer.first.map((id) => (
              <Row key={id} p={product(id)} branded />
            ))}
          </ul>
          <button type="button" className="tbs-go" onClick={onAll}>
            See all {items.length} {layer.noun}
          </button>
        </div>
      )}
      {!onAll && groups.map((g) => (
        <div key={g} className="tbs-group" data-compact={unsized(items, g) || undefined}>
          <h3>
            {g} {unsized(items, g) && <small>Ask for sizes</small>}
          </h3>
          <ul>
            {items
              .filter((p) => p.group === g)
              .map((p) => (
                <Row key={p.id} p={p} />
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

/** Where to go for something the business sells or services but doesn't list item by item. */
function Leads({ leads }: { leads: Lead[] }) {
  const ask = useAsk();
  return (
    <ul className="tbs-leads">
      {leads.map((lead) => {
        const inside = (
          <>
            <strong>{lead.title}</strong>
            <span>{lead.action}</span>
          </>
        );
        const about = lead.ask;
        return (
          <li key={`${lead.title} ${lead.action}`}>
            {about ? (
              <button type="button" onClick={() => ask(about)}>
                {inside}
              </button>
            ) : (
              <Link to={lead.to ?? "/archway/contact"}>{inside}</Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function RangePage() {
  const ask = useAsk();
  const roomy = useSyncExternalStore(subscribe, isRoomy);
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const layer = LAYERS.find((l) => l.id === params.get("layer"));

  function go(next: { q?: string; layer?: string }, replace: boolean) {
    const merged = { q, layer: layer?.id ?? "", ...next };
    const out = new URLSearchParams();
    if (merged.q) out.set("q", merged.q);
    if (merged.layer) out.set("layer", merged.layer);
    setParams(out, { replace, preventScrollReset: true });
  }
  // Typing edits one entry; picking a layer adds one, so Back undoes it.
  const type = (text: string) => go({ q: text }, true);
  const pick = (id: string) => {
    if (id !== (layer?.id ?? "")) go({ layer: id }, false);
  };

  const { items, leads, instead, flavor, first } = useMemo(() => find(q), [q]);
  const layers = first ? [...LAYERS].sort((a, b) => Number(b.id === first) - Number(a.id === first)) : LAYERS;
  const found = layer ? items.filter((p) => p.layer === layer.id) : items;
  const nowhere = items.length === 0 && leads.length === 0;
  const few = !roomy && !layer && !q.trim();

  const askOther = () =>
    ask({
      title: `Ask about “${q}”`,
      about: [["Looking for", q], ["On the list", "No"]],
      question: flavor ? `Can you source ${q} for us?` : `Do you carry ${q}, or can you get it?`,
    });

  // A new list starts at its top, not wherever the last one was scrolled to.
  const results = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const showing = `${q}|${layer?.id ?? ""}`;
  const shown = useRef(showing);
  useEffect(() => {
    if (shown.current === showing) return;
    shown.current = showing;
    const bar = tools.current?.getBoundingClientRect().bottom ?? 0;
    const top = results.current?.getBoundingClientRect().top ?? 0;
    if (top < bar - 1) window.scrollBy({ top: top - bar, behavior: "instant" });
  }, [showing]);

  // The chosen layer's chip can sit past the edge of a phone.
  const chips = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = chips.current;
    const chip = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && chip) row.scrollTo({ left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior: "instant" });
  }, [layer]);

  let count = found.length === 1 ? "1 item" : `${found.length} items`;
  if (layer) count += ` in ${layer.name.toLowerCase()}`;
  if (q) count += ` for “${instead ?? q}”`;
  if (found.length === 0 && leads.length > 0) count = `“${q}” isn’t on the item list. Try this:`;

  return (
    <div className="tbs-range">
      <div className="tbs-wrap tbs-range-grid">
        <div className="tbs-range-side">
          <h1>What we carry</h1>
          <DrinkFilter value={layer?.id ?? ""} onPick={pick} />
          <button type="button" className="tbs-inline tbs-all" disabled={!layer} onClick={() => pick("")}>
            {layer ? `Show all ${PRODUCTS.length}` : "Pick a layer to narrow the list"}
          </button>
        </div>
        <div className="tbs-range-main">
          <label className="tbs-search-label" htmlFor="tbs-q">
            Search by item, brand or size
          </label>
          <div className="tbs-range-tools" ref={tools}>
            <div className="tbs-search">
              <input
                id="tbs-q"
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                value={q}
                placeholder="Matcha, Lavazza, 5 lb…"
                onChange={(e) => type(e.target.value)}
              />
              {q && (
                <button
                  type="button"
                  onClick={() => {
                    type("");
                    document.getElementById("tbs-q")?.focus();
                  }}
                >
                  Clear
                </button>
              )}
            </div>
            <div className="tbs-chips" ref={chips} role="group" aria-label="Filter by layer">
              <button type="button" aria-pressed={!layer} onClick={() => pick("")}>
                All
              </button>
              {LAYERS.map((l) => (
                <button key={l.id} type="button" aria-pressed={layer?.id === l.id} onClick={() => pick(layer?.id === l.id ? "" : l.id)}>
                  <i style={{ background: l.color }} />
                  {l.name} {countIn(l.id)}
                </button>
              ))}
            </div>
          </div>

          <div ref={results}>
            {instead && (
              <div className="tbs-instead">
                <p>
                  Nothing listed for “{q}”, so here’s what matches “{instead}”.
                </p>
                <button type="button" className="tbs-inline" onClick={askOther}>
                  Ask about “{q}”
                </button>
              </div>
            )}
            <p className="tbs-count" role="status">
              {count}
            </p>
            {leads.length > 0 && <Leads leads={leads} />}

            {found.length === 0 && items.length > 0 && (
              <div className="tbs-empty">
                <h2>
                  No “{q}” in {layer?.name.toLowerCase()}.
                </h2>
                <p>
                  There {items.length === 1 ? "is 1 match" : `are ${items.length} matches`} in the other layers.
                </p>
                <button type="button" className="tbs-button" onClick={() => pick("")}>
                  Search every layer
                </button>
              </div>
            )}
            {nowhere && (
              <div className="tbs-empty">
                <h2>Nothing listed for “{q}”.</h2>
                <p>
                  {flavor
                    ? "If you need a syrup, frappe powder or tea flavor that isn’t on this list, we’ll source it for you."
                    : "It isn’t on our list. Ask us about it."}
                </p>
                <button type="button" className="tbs-button" onClick={askOther}>
                  Ask about “{q}”
                </button>
              </div>
            )}

            {layers.map((l) => {
              const inLayer = found.filter((p) => p.layer === l.id);
              return inLayer.length > 0 && <LayerList key={l.id} layer={l} items={inLayer} onAll={few && inLayer.length > l.first.length ? () => pick(l.id) : undefined} />;
            })}

            {!q.trim() && !layer && (
              <aside className="tbs-more">
                <h2>Four more brands to ask about</h2>
                <p>These are among our partner brands, but their items aren’t on this list.</p>
                <ul>
                  {PARTNERS.map((name) => (
                    <li key={name}>
                      <button type="button" onClick={() => ask(askPartner(name))}>
                        <strong>{name}</strong>
                        <em>Ask what we carry</em>
                      </button>
                    </li>
                  ))}
                </ul>
              </aside>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
