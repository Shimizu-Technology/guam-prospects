import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { useAsk } from "../ask";
import { find, type Found } from "../find";
import { HOURS, KINDS, PRODUCTS, type Product } from "../hours";
import { askAbout, askFor } from "../message";
import { Painting } from "../Painting";

function Row({ product: p, found }: { product: Product; found?: Found }) {
  const ask = useAsk();
  const detail = [p.kinds?.join(", "), p.pack].filter(Boolean).join(" · ");
  return (
    <li>
      <button type="button" onClick={() => ask(askAbout(p, found))}>
        <strong>{p.name}</strong>
        <span className="mbi-row-meta">
          {p.brand !== p.name && <span className="mbi-row-brand">{p.brand || "Ask which cuts and case weights"}</span>}
          {detail && <span className="mbi-row-detail">{detail}</span>}
        </span>
        <em>
          Ask<span className="mbi-visually-hidden"> about {p.name}</span>
        </em>
      </button>
    </li>
  );
}

/** One stretch of the list: everything of a kind, everything for an hour, or everything found. */
function Stretch({ id, name, products, found, under }: { id?: string; name?: string; products: Product[]; found?: Found; under?: boolean }) {
  const groups = [...new Set(products.map((p) => p.group))];
  const Group = name || under ? "h3" : "h2";
  return (
    <section className="mbi-stretch" id={id} aria-label={name}>
      {name && <h2>{name}</h2>}
      {groups.map((group) => (
        <div key={group} className="mbi-list-group">
          <Group>{group}</Group>
          <ul>
            {products
              .filter((p) => p.group === group)
              .map((p) => (
                <Row key={p.id} product={p} found={found} />
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

const byKind = (products: Product[]) =>
  KINDS.map((kind) => ({ kind, items: kind.groups.flatMap((group) => products.filter((p) => p.group === group)) })).filter(({ items }) => items.length > 0);

const STOCK = "Stock changes, so ask if it’s in before you plan around it.";
const EVERYTHING = `${PRODUCTS.length} of the things we carry. Ask about anything else. Stock changes, so check it’s in before you plan around it.`;

export function RangePage() {
  const ask = useAsk();
  const { state } = useLocation();
  const [params, setParams] = useSearchParams();
  const hour = HOURS.find((h) => h.id === params.get("hour"));
  const query = params.get("q") ?? "";
  const typed = query.trim();
  const top = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLInputElement>(null);

  const found = typed ? find(PRODUCTS, typed) : undefined;
  const items = found?.items ?? (hour ? PRODUCTS.filter((p) => p.hour === hour.id) : PRODUCTS);
  const like = found?.like ?? [];

  // "Search the full list" lands with the cursor in the box, after the page itself has taken focus.
  const [wantsSearch] = useState(() => Boolean((state as { search?: boolean } | null)?.search));
  useEffect(() => {
    if (!wantsSearch) return;
    const timer = window.setTimeout(() => box.current?.focus({ preventScroll: true }));
    return () => window.clearTimeout(timer);
  }, [wantsSearch]);

  // A new hour or search starts at the top of its list, if the old list was scrolled past it.
  const view = typed ? "search" : (hour?.id ?? "all");
  const lastView = useRef(view);
  useEffect(() => {
    if (lastView.current === view) return;
    lastView.current = view;
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: "start" });
  }, [view]);

  let status = hour ? `${hour.name}: ${items.length} of the things we carry. ${STOCK}` : EVERYTHING;
  if (typed) status = `${items.length} found for “${typed}”. ${STOCK}`;
  if (found?.respelled) status = `No exact match for “${typed}”. Closest in our list:`;
  if (items.length === 0) status = `Nothing listed for “${typed}”.`;

  return (
    <div className="mbi-range">
      <div className="mbi-band">
        <Painting name="range" width={1600} height={160} priority="high" />
      </div>
      <h1 className="mbi-title">
        <span className="mbi-wrap">What we carry</span>
      </h1>
      <div ref={top} />
      <search className="mbi-find">
        <form className="mbi-wrap" role="search" onSubmit={(e) => e.preventDefault()}>
          <label>
            <span>Search everything</span>
            <input
              ref={box}
              type="search"
              value={query}
              placeholder="Butter, ketchup, detergent…"
              enterKeyHint="search"
              autoComplete="off"
              onChange={(e) => {
                const next = new URLSearchParams(params);
                if (e.target.value) next.set("q", e.target.value);
                else next.delete("q");
                setParams(next, { replace: true });
              }}
            />
          </label>
        </form>
      </search>
      <div className="mbi-ways">
        <div className="mbi-wrap">
          <div className="mbi-hours" role="group" aria-label="Show everything, or one hour of the day">
            <button type="button" aria-pressed={view === "all"} onClick={() => setParams({})}>
              <b>All</b> <span>{PRODUCTS.length} listed</span>
            </button>
            {HOURS.map((h) => (
              <button key={h.id} type="button" aria-pressed={view === h.id} onClick={() => setParams({ hour: h.id })}>
                <b>{h.time}</b> <span>{h.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mbi-wrap mbi-list">
        <p className="mbi-list-note" role="status">
          {status}
        </p>
        {view === "all" && (
          <nav className="mbi-kinds" aria-label="Jump to">
            {KINDS.map((kind) => (
              <Link key={kind.id} to={{ hash: kind.id }} replace>
                {kind.name}
              </Link>
            ))}
          </nav>
        )}
        {items.length === 0 && (
          <div className="mbi-empty">
            <p>We only list part of our range here, so ask.</p>
            <div>
              <button type="button" className="mbi-button" onClick={() => ask(askFor(typed))}>
                Ask us about “{typed}”
              </button>
            </div>
          </div>
        )}
        {view === "all" || view === "search" ? (
          byKind(items).map(({ kind, items: some }) => <Stretch key={kind.id} id={view === "all" ? kind.id : undefined} name={kind.name} products={some} found={found} />)
        ) : (
          <Stretch products={items} />
        )}
        {like.length > 0 && (
          <section className="mbi-like" aria-labelledby="mbi-like">
            <h2 id="mbi-like">Not the same, but close</h2>
            <Stretch products={like} found={found} under />
          </section>
        )}
      </div>
    </div>
  );
}
