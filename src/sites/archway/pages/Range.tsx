import { useEffect, useMemo, useRef, useSyncExternalStore, type CSSProperties } from "react";
import { Link, useSearchParams } from "react-router";
import { askPartner, askProduct, QUESTION, useAsk, type Ask, type Want } from "../ask";
import { Pack } from "../art/Packs";
import { countIn, LAYERS, PARTNERS, product, PRODUCTS, type Layer, type Product } from "../data";
import { DrinkFilter } from "../Drink";
import { find, type Found, type Lead } from "../find";

/** Phones and tablets open on a few from each layer; one tap shows the rest. */
const ROOMY = "(min-width: 1024px)";
const subscribe = (change: () => void) => {
  const query = window.matchMedia(ROOMY);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};
const isRoomy = () => window.matchMedia(ROOMY).matches;

/** `want` is their own search, when it says more than the item's name; `close` when this isn't quite it. */
interface Wanted {
  want?: Want;
  close?: boolean;
}

function Row({ p, branded, want, close }: { p: Product; branded?: boolean } & Wanted) {
  const ask = useAsk();
  return (
    <li>
      <button type="button" className="tbs-row" onClick={() => ask(askProduct(p, want, close))}>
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

function LayerList({ layer, items, want, top, onAll }: { layer: Layer; items: Product[]; want?: Want; top?: Product; onAll?: () => void }) {
  const present = [...new Set(items.map((p) => p.group))];
  // The group with the item they named comes first.
  const groups = (layer.groups ?? present).filter((g) => present.includes(g)).sort((a, b) => Number(b === top?.group) - Number(a === top?.group));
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
                <Row key={p.id} p={p} want={want} />
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

/** Close to what they asked for, but not it: under its own heading, and never in the count. */
function Related({ items, want, as }: { items: Product[]; want?: Want; as: Found["relatedAs"] }) {
  return (
    <section className="tbs-related" aria-labelledby="list-related">
      <h2 id="list-related">{as?.title ?? "Related"}</h2>
      {as?.note && <p>{as.note}</p>}
      <div className="tbs-group">
        <ul>
          {items.map((p) => (
            <Row key={p.id} p={p} branded want={want} close />
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Their own sentence goes in as it is; anything else is about a thing. */
const label = (ask: Ask) => (ask.title === QUESTION ? "Ask this question" : ask.title);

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
  const typed = params.get("q") ?? "";
  const q = typed.trim();
  const layer = LAYERS.find((l) => l.id === params.get("layer"));

  function go(next: { q?: string; layer?: string }, replace: boolean) {
    const merged = { q: typed, layer: layer?.id ?? "", ...next };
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

  const { items, related, leads, note, heading, ask: about, first, top, want, relatedAs, unread, unlisted } = useMemo(() => find(q), [q]);
  const layers = first ? [...LAYERS].sort((a, b) => Number(b.id === first) - Number(a.id === first)) : LAYERS;
  const found = layer ? items.filter((p) => p.layer === layer.id) : items;
  const close = layer ? related.filter((p) => p.layer === layer.id) : related;
  const nowhere = items.length === 0 && leads.length === 0;
  const few = !roomy && !layer && !q;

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
  if (q) count += ` for “${q}”`;
  if (items.length === 0) count = nowhere ? (heading ?? `No exact match for “${q}”.`) : unlisted ? `No exact match for “${q}”. Ask us:` : `Here’s where to go for “${q}”:`;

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
                value={typed}
                placeholder="Matcha, Lavazza, 5 lb…"
                onChange={(e) => type(e.target.value)}
              />
              {typed && (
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
            {items.length > 0 && note && about && (
              <div className="tbs-instead">
                <p>{note}</p>
                <button type="button" className="tbs-inline" onClick={() => ask(about)}>
                  {label(about)}
                </button>
              </div>
            )}
            <p className={nowhere ? "sr-only" : "tbs-count"} role="status">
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
                <h2>{heading ?? `No exact match for “${q}”.`}</h2>
                {unread ? (
                  <>
                    <p>Try a word or a size, like matcha or 5 lb.</p>
                    <button type="button" className="tbs-button" onClick={() => type("")}>
                      Show all {PRODUCTS.length} items
                    </button>
                  </>
                ) : (
                  <>
                    {!heading && <p>{note ?? "Ask us about it."}</p>}
                    {about && (
                      <button type="button" className="tbs-button" onClick={() => ask(about)}>
                        {label(about)}
                      </button>
                    )}
                  </>
                )}
              </div>
            )}

            {layers.map((l) => {
              const inLayer = found.filter((p) => p.layer === l.id);
              return inLayer.length > 0 && <LayerList key={l.id} layer={l} items={inLayer} want={want} top={top} onAll={few && inLayer.length > l.first.length ? () => pick(l.id) : undefined} />;
            })}

            {close.length > 0 && <Related items={close} want={want} as={relatedAs} />}

            {!q && !layer && (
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
