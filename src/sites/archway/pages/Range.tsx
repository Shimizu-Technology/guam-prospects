import { useMemo, type CSSProperties } from "react";
import { useSearchParams } from "react-router";
import { askProduct, useAsk } from "../ask";
import { Pack } from "../art/Packs";
import { countIn, LAYERS, PRODUCTS, type Layer, type Product } from "../data";
import { DrinkFilter } from "../Drink";

const PARTNERS = [
  { name: "Karat", what: "Disposable cups and packaging" },
  { name: "Tea Zone", what: "Boba and bubble tea supplies" },
  { name: "KAV", what: "" },
  { name: "Ramar", what: "" },
];

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f’'.]/g, "");

const EXTRA: Record<string, string> = {
  frappe: "frappe powder blended frappuccino mix",
  coffee: "coffee beans espresso",
  tea: "tea",
  smoothie: "smoothie base fruit",
  syrup: "syrup sauce flavoring flavor",
};

const hay = new Map(PRODUCTS.map((p) => [p.id, fold(`${p.name} ${p.brand} ${p.group} ${p.pack} ${EXTRA[p.layer]}`)]));

function Row({ p }: { p: Product }) {
  const ask = useAsk();
  return (
    <li>
      <button type="button" className="tbs-row" onClick={() => ask(askProduct(p))}>
        <span className="tbs-row-name">{p.name}</span>
        <span className="tbs-row-pack">
          {p.group !== p.brand && p.layer !== "syrup" && <b>{p.brand}</b>}
          {p.pack && <span>{p.pack}</span>}
        </span>
        <span className="tbs-row-ask">Ask</span>
      </button>
    </li>
  );
}

/** True when the business lists no size for anything in the group. */
const unsized = (items: Product[], group: string) => items.filter((p) => p.group === group).every((p) => !p.pack);

function LayerList({ layer, items }: { layer: Layer; items: Product[] }) {
  const present = [...new Set(items.map((p) => p.group))];
  const groups = (layer.groups ?? present).filter((g) => present.includes(g));
  return (
    <section className="tbs-list" style={{ "--layer": layer.color, "--on": layer.on } as CSSProperties} aria-labelledby={`list-${layer.id}`}>
      <header>
        <h2 id={`list-${layer.id}`}>{layer.name}</h2>
        <p>{layer.line}</p>
        <Pack id={layer.id} className="tbs-list-pack" />
      </header>
      {groups.map((g) => (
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

export function RangePage() {
  const ask = useAsk();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const layer = LAYERS.find((l) => l.id === params.get("layer"))?.id ?? "";

  function update(next: { q?: string; layer?: string }) {
    const merged = { q, layer, ...next };
    const out = new URLSearchParams();
    if (merged.q) out.set("q", merged.q);
    if (merged.layer) out.set("layer", merged.layer);
    setParams(out, { replace: true, preventScrollReset: true });
  }

  const found = useMemo(() => {
    const words = fold(q).split(/\s+/).filter(Boolean);
    return PRODUCTS.filter((p) => (!layer || p.layer === layer) && words.every((w) => hay.get(p.id)?.includes(w)));
  }, [q, layer]);

  const elsewhere = useMemo(() => {
    const words = fold(q).split(/\s+/).filter(Boolean);
    return layer && words.length ? PRODUCTS.filter((p) => words.every((w) => hay.get(p.id)?.includes(w))).length : 0;
  }, [q, layer]);

  const layerName = LAYERS.find((l) => l.id === layer)?.name;

  return (
    <div className="tbs-range">
      <div className="tbs-wrap tbs-range-grid">
        <div className="tbs-range-side">
          <h1>What we carry</h1>
          <DrinkFilter value={layer} onPick={(id) => update({ layer: id })} />
          <button type="button" className="tbs-inline tbs-all" disabled={!layer} onClick={() => update({ layer: "" })}>
            {layer ? `Show all ${PRODUCTS.length}` : "Pick a layer to narrow the list"}
          </button>
        </div>
        <div className="tbs-range-main">
          <div className="tbs-range-tools">
            <div className="tbs-search">
              <label htmlFor="tbs-q">Search by item, brand or size</label>
              <input
                id="tbs-q"
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                value={q}
                placeholder="Matcha, Lavazza, 5 lb…"
                onChange={(e) => update({ q: e.target.value })}
              />
              {q && (
                <button type="button" onClick={() => { update({ q: "" }); document.getElementById("tbs-q")?.focus(); }}>
                  Clear
                </button>
              )}
            </div>
            <div className="tbs-chips" role="group" aria-label="Filter by layer">
              <button type="button" aria-pressed={!layer} onClick={() => update({ layer: "" })}>
                All {PRODUCTS.length}
              </button>
              {LAYERS.map((l) => (
                <button key={l.id} type="button" aria-pressed={layer === l.id} onClick={() => update({ layer: layer === l.id ? "" : l.id })}>
                  <i style={{ background: l.color }} />
                  {l.name} {countIn(l.id)}
                </button>
              ))}
            </div>
            <p className="tbs-count" role="status">
              {found.length === 1 ? "1 item" : `${found.length} items`}
              {layerName && ` in ${layerName.toLowerCase()}`}
              {q && ` for “${q}”`}
            </p>
          </div>

          {found.length === 0 ? (
            <div className="tbs-empty">
              <h2>Nothing listed for “{q}”.</h2>
              {elsewhere > 0 ? (
                <>
                  <p>
                    There {elsewhere === 1 ? "is 1 match" : `are ${elsewhere} matches`} outside {layerName?.toLowerCase()}.
                  </p>
                  <button type="button" className="tbs-button" onClick={() => update({ layer: "" })}>
                    Search every layer
                  </button>
                </>
              ) : (
                <>
                  <p>If you need a syrup, frappe powder or tea flavor that isn’t on this list, we’ll source it for you.</p>
                  <button
                    type="button"
                    className="tbs-button"
                    onClick={() =>
                      ask({
                        title: `Ask about “${q}”`,
                        about: [["Looking for", q], ["On the list", "No"]],
                        question: `Do you have ${q}, or can you source it?`,
                      })
                    }
                  >
                    Ask about “{q}”
                  </button>
                </>
              )}
            </div>
          ) : (
            LAYERS.map((l) => {
              const items = found.filter((p) => p.layer === l.id);
              return items.length > 0 && <LayerList key={l.id} layer={l} items={items} />;
            })
          )}

          <aside className="tbs-more">
            <h2>Four more brands to ask about</h2>
            <p>These are among our partner brands, but their items aren’t on this list.</p>
            <ul>
              {PARTNERS.map(({ name, what }) => (
                <li key={name}>
                  <button
                    type="button"
                    onClick={() =>
                      ask({
                        title: `Ask about ${name}`,
                        about: [["Brand", name], ...(what ? ([["Kind", what]] as [string, string][]) : [])],
                        question: `Which ${name} items do you carry, and what sizes do they come in?`,
                      })
                    }
                  >
                    <strong>{name}</strong>
                    <span>{what}</span>
                    <em>Ask</em>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </div>
  );
}
