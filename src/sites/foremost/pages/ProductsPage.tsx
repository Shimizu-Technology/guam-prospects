import { useEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router";
import { Cutout, Spot, type SpotShape } from "../art/art";
import { useAsk } from "../useAsk";
import { GROUPS, PRODUCTS, searchProducts, type Group, type GroupId, type Product } from "../data";

const SHAPES: SpotShape[] = ["shoulder", "cheek", "knee"];

function Shelf({ items }: { items: Product[] }) {
  const ask = useAsk();
  return (
    <ul className="shelf" data-shelf={items[0]?.group}>
      {items.map((p, i) => (
        <li key={p.id} className={p.lead ? "shelf-lead" : undefined}>
          <button type="button" onClick={() => ask(p.id)}>
            <span className="shelf-art">
              <Spot shape={SHAPES[i % SHAPES.length] ?? "cheek"} flip={i % 2 === 1} className={p.mark ? "spot-mark" : ""} />
              {p.cut && <Cutout name={p.cut} tint={p.tint} alt="" style={{ height: `${p.tall}%` }} />}
              {p.mark && <span className="mark">{p.mark}</span>}
            </span>
            <strong>{p.name}</strong>
            <span className="shelf-pack">{p.pack}</span>
            <span className="ask">Ask</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function detail(p: Product) {
  if (p.group === "dairy") return p.pack;
  if (!p.pack) return p.kind ? `${p.kind}, ask about sizes` : "Ask about sizes";
  return p.group === "fountain" ? `${p.pack} syrup` : p.pack;
}

function Rows({ items }: { items: Product[] }) {
  const ask = useAsk();
  return (
    <ul className="rows">
      {items.map((p) => (
        <li key={p.id}>
          <button type="button" onClick={() => ask(p.id)}>
            <strong>{p.name}</strong>
            <span className="rows-pack">{detail(p)}</span>
            <span className="ask">Ask</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Section({ group, items }: { group: Group; items: Product[] }) {
  return (
    <section className="grp" aria-labelledby={`g-${group.id}`}>
      <div className="grp-head">
        <h2 id={`g-${group.id}`}>
          <Spot shape="cheek" flip={group.side === "coke"} />
          <span>{group.title}</span>
        </h2>
        {group.note && <p>{group.note}</p>}
      </div>
      {items.some((p) => p.cut) ? <Shelf items={items} /> : <Rows items={items} />}
    </section>
  );
}

export function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const ask = useAsk();
  const chips = useRef<HTMLDivElement>(null);
  const fromUrl = params.get("q") ?? "";
  // The box keeps its own text, so the cursor stays put while the address catches up.
  const [q, setQ] = useState(fromUrl);
  const { key: visit, state } = useLocation();
  const [seen, setSeen] = useState(visit);
  if (seen !== visit) {
    setSeen(visit);
    // Came from a link or the Back button, not from this page's own controls.
    if (!(state as { own?: boolean } | null)?.own) setQ(fromUrl);
  }
  const show = GROUPS.find((g) => g.id === params.get("show"))?.id ?? null;
  const found = searchProducts(q, show);
  const elsewhere = show && q && found.length === 0 ? searchProducts(q, null) : [];

  function set(key: "q" | "show", value: string) {
    if (key === "q") setQ(value);
    // Read the live address: params can be one render behind when typing or tapping fast.
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true, state: { own: true } });
  }

  // Keep the chosen filter in view in the sideways row.
  useEffect(() => {
    const row = chips.current;
    const on = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && on) row.scrollTo({ left: on.offsetLeft - 20 });
  }, [show]);

  const sides = (["foremost", "coke"] as const).map((side) => ({
    side,
    groups: GROUPS.filter((g) => g.side === side)
      .map((group) => ({ group, items: found.filter((p) => p.group === group.id) }))
      .filter((g) => g.items.length > 0),
  }));

  const chip = (id: GroupId | null, label: string) => (
    <button key={label} type="button" aria-pressed={show === id} onClick={() => set("show", id ?? "")}>
      {label}
    </button>
  );

  return (
    <div className="products">
      <div className="find">
        <div>
          <h1>What we supply</h1>
          <p>{PRODUCTS.length} products and brands. Find one, tap it, and ask us about it.</p>
        </div>
        <label className="find-box">
          <span>Search products</span>
          <input type="search" placeholder="Try milk, Sprite or 5 gal" value={q} onChange={(e) => set("q", e.target.value)} autoComplete="off" enterKeyHint="search" />
        </label>
      </div>
      <div className="chips" ref={chips} role="group" aria-label="Show only">
        {chip(null, "All")}
        {GROUPS.map((g) => chip(g.id, g.short))}
      </div>
      <p className="count" role="status">
        {q || show ? (found.length === 0 ? "No matches" : `${found.length} ${found.length === 1 ? "match" : "matches"}`) : ""}
      </p>

      {found.length === 0 && (
        <div className="none">
          <Spot shape="cheek" />
          <h2>No “{q}” on this list.</h2>
          {elsewhere.length > 0 ? (
            <>
              <p>There {elsewhere.length === 1 ? "is 1 match" : `are ${elsewhere.length} matches`} in our other lines.</p>
              <p className="btns">
                <button type="button" className="btn-red" onClick={() => set("show", "")}>
                  Search everything
                </button>
              </p>
            </>
          ) : (
            <>
              <p>The list isn’t everything. Ask us and we’ll tell you if we carry it.</p>
              <p className="btns">
                <button type="button" className="btn-red" onClick={() => ask(`find:${q}`)}>
                  Ask about “{q.length > 24 ? `${q.slice(0, 24)}…` : q}”
                </button>
                <button type="button" className="btn-line" onClick={() => {
                    setQ("");
                    setParams({}, { replace: true, state: { own: true } });
                  }}>
                  See the whole list
                </button>
              </p>
            </>
          )}
        </div>
      )}

      {sides.map(
        ({ side, groups }) =>
          groups.length > 0 && (
            <div key={side} className={`side side-${side}${side === "coke" ? " on-dark" : ""}`}>
              {side === "coke" && (
                <p className="side-note">Coca-Cola lines we supply. Sizes are shown where we have them. Ask what’s available for your kitchen.</p>
              )}
              {groups.map(({ group, items }) => (
                <Section key={group.id} group={group} items={items} />
              ))}
            </div>
          ),
      )}
    </div>
  );
}
