import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { fold, searchItems } from "../../../kit/search";
import { askAbout, askFor, useAsk } from "../ask";
import { currentTable } from "../guamTime";
import { HOURS, PRODUCTS, productById, type Hour, type Product } from "../hours";
import { usePicture } from "../light";
import { StillTable } from "../Table";

const words = (p: Product) =>
  [p.brand, p.name, p.kinds?.join(" "), p.pack, p.group, p.find, HOURS.find((h) => h.id === p.hour)?.name].filter(Boolean).join(" ");

/** "Ox and Palm" and "Ox & Palm" read the same. */
const plain = (text: string) => ` ${fold(text.replace(/\band\b/gi, " "))} `;

/** "ice cream" means ice cream, not iced coffee with cream: the words as typed win when anything has them. */
function find(query: string): Product[] {
  const phrase = plain(query);
  const asTyped = phrase.trim().includes(" ") ? PRODUCTS.filter((p) => plain(words(p)).includes(phrase)) : [];
  return asTyped.length > 0 ? asTyped : searchItems(PRODUCTS, query, words);
}

function Row({ product: p }: { product: Product }) {
  const ask = useAsk();
  const detail = [p.kinds?.join(", "), p.pack].filter(Boolean).join(" · ");
  return (
    <li>
      <button type="button" onClick={() => ask(askAbout(p))}>
        <strong>{p.name}</strong>
        <span className="mbi-row-meta">
          {p.brand !== p.name && <span>{p.brand || "Ask which cuts and case weights"}</span>}
          {detail && <span>{detail}</span>}
        </span>
        <em>
          Ask<span className="mbi-visually-hidden"> about {p.name}</span>
        </em>
      </button>
    </li>
  );
}

function HourList({ hour, products, showName }: { hour: Hour; products: Product[]; showName: boolean }) {
  const groups = [...new Set(products.map((p) => p.group))];
  const Group = showName ? "h3" : "h2";
  return (
    <section className="mbi-list-hour" aria-label={hour.name}>
      {showName && <h2>{hour.name}</h2>}
      {groups.map((group) => (
        <div key={group} className="mbi-list-group">
          <Group>{group}</Group>
          <ul>
            {products
              .filter((p) => p.group === group)
              .map((p) => (
                <Row key={p.id} product={p} />
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export function RangePage() {
  const ask = useAsk();
  const picture = usePicture();
  const [params, setParams] = useSearchParams();
  const [here] = useState(currentTable);
  const asked = HOURS.findIndex((h) => h.id === params.get("hour"));
  const picked = asked === -1 ? here : asked;
  const query = params.get("q") ?? "";
  const searching = query.trim() !== "";
  const top = useRef<HTMLDivElement>(null);
  const hour = HOURS[picked] as Hour;

  const found = searching ? find(query) : PRODUCTS.filter((p) => p.hour === hour.id);
  const byHour = HOURS.map((h) => ({ h, items: found.filter((p) => p.hour === h.id) })).filter(({ items }) => items.length > 0);

  // A new hour or search starts at the top of its list, if the old list was scrolled past it.
  const view = searching ? "search" : hour.id;
  const lastView = useRef(view);
  useEffect(() => {
    if (lastView.current === view) return;
    lastView.current = view;
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: "start" });
  }, [view]);

  return (
    <div className="mbi-range">
      <div className="mbi-band">
        <StillTable hour={picked} picture={picture} eager />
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
          <div className="mbi-hours" role="group" aria-label="Or pick an hour">
            {HOURS.map((h, i) => (
              <button key={h.id} type="button" aria-pressed={!searching && i === picked} onClick={() => setParams({ hour: h.id })}>
                <b>{h.time}</b> <span>{h.name}</span>
              </button>
            ))}
          </div>
        </form>
      </search>

      <div className="mbi-wrap mbi-list">
        <p className="mbi-list-note" role="status">
          {searching
            ? `${found.length === 0 ? "Nothing listed" : `${found.length} found`} for “${query.trim()}”.`
            : `${hour.name}: ${found.length} products. Stock changes, so ask if it’s in before you plan around it.`}
        </p>
        {found.length === 0 ? (
          <div className="mbi-empty">
            <p>Ask us anyway, or start with fish, poultry or US beef.</p>
            <div>
              <button type="button" className="mbi-button" onClick={() => ask(askFor(query.trim()))}>
                Ask about “{query.trim()}”
              </button>
              {["fish", "poultry", "us-beef"].map((id) => {
                const p = productById(id);
                return (
                  p && (
                    <button key={id} type="button" className="mbi-textlink" onClick={() => ask(askAbout(p))}>
                      {p.name}
                    </button>
                  )
                );
              })}
            </div>
          </div>
        ) : (
          byHour.map(({ h, items }) => <HourList key={h.id} hour={h} products={items} showName={searching} />)
        )}
      </div>
    </div>
  );
}
