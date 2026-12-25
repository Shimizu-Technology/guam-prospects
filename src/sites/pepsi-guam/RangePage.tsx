import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { BoxLine, Tank } from "./art/BackRoom";
import { Glass } from "./art/Glass";
import { LIQUIDS } from "./art/liquids";
import { OnePack } from "./art/Packs";
import { AskButton, type Ask } from "./AskButton";
import { Blocks } from "./Blocks";
import { DRINKS, findDrinks, GROUPS, PRODUCTS, type Group, type Product } from "./data";
import type { AskRequest } from "./index";

function Picture({ item, dark }: { item: Product; dark: boolean }) {
  const liquid = LIQUIDS[item.liquid ?? "water"];
  switch (item.art) {
    case "bottle":
      return <OnePack kind="bottle" liquid={liquid} cap={item.id === "pepsi-20oz" ? "pepsi" : "rootBeer"} />;
    case "can":
      return <OnePack kind="can" metal={item.id === "diet-dr-pepper-cans" ? "diet" : "punch"} />;
    case "tank":
      return <Tank />;
    case "box":
    case "base": {
      const drink = DRINKS.find((d) => d.productId === item.id)!;
      return <BoxLine color={drink.color} dark={drink.dark} hose={drink.hose} bagInBox={drink.bagInBox} chosen={false} boxOnly />;
    }
    default:
      return <Glass liquid={liquid} fill={item.art === "ice" ? "ice" : "drink"} from={52} dark={dark} lite />;
  }
}

function Rows({ items, onAsk, dark = false }: { items: Product[]; onAsk: Ask; dark?: boolean }) {
  return (
    <ul className="pg-rows">
      {items.map((item) => (
        <li key={item.id}>
          <span className="pg-row-art" data-art={item.art}>
            <Picture item={item} dark={dark} />
          </span>
          <p>
            <strong>{item.name}</strong>
            <span>{item.detail}</span>
          </p>
          <AskButton item={item} onAsk={onAsk} line />
        </li>
      ))}
    </ul>
  );
}

/** Search and filter live in the address. The box keeps its own copy so typing never waits on the router. */
function useLookup() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const show = GROUPS.find((g) => g.id === params.get("show"))?.id;
  const [text, setText] = useState(q);
  const written = useRef(q);
  useEffect(() => {
    if (q === written.current) return;
    written.current = q;
    setText(q);
  }, [q]);

  const write = (next: { q?: string; show?: Group | null }, replace: boolean) =>
    setParams(
      (old) => {
        const out = new URLSearchParams(old);
        if (next.q !== undefined) {
          if (next.q.trim()) out.set("q", next.q);
          else out.delete("q");
        }
        if (next.show !== undefined) {
          if (next.show) out.set("show", next.show);
          else out.delete("show");
        }
        return out;
      },
      { replace },
    );
  const type = (value: string) => {
    setText(value);
    const next = value.trim() ? value : "";
    // The first letter is a step Back can undo; the rest of the word isn't.
    const started = written.current === "" && next !== "";
    written.current = next;
    write({ q: next }, !started);
  };
  return { text, type, show, choose: (g: Group | null) => write({ show: g }, false) };
}

export function RangePage({ onAsk, onAskAbout }: { onAsk: Ask; onAskAbout: (r: AskRequest) => void }) {
  const { text, type, show, choose } = useLookup();
  const list = useRef<HTMLDivElement>(null);
  const query = text.trim();
  const { hits, nearest } = findDrinks(query);
  const inFilter = (p: Product) => !show || p.group === show;
  const found = hits.filter(inFilter);
  const elsewhere = GROUPS.map((g) => ({ ...g, n: hits.filter((p) => p.group === g.id).length })).filter((g) => show && g.id !== show && g.n > 0);
  const label = GROUPS.find((g) => g.id === show)?.label;
  const askFor = () =>
    onAskAbout({
      title: `Ask about ${query}`,
      about: [["Product", query]],
      question: `Do you supply ${query}? If so, which sizes does it come in?`,
    });
  // Coming from far down the list, start the new one at its top, clear of the search bar.
  const toTop = () => {
    const el = list.current;
    if (el && el.getBoundingClientRect().top < parseFloat(getComputedStyle(el).scrollMarginTop)) el.scrollIntoView({ block: "start", behavior: "instant" });
  };
  const pick = (g: Group | null) => {
    choose(g);
    toTop();
  };
  const look = (value: string) => {
    type(value);
    toTop();
  };

  const status = query
    ? nearest
      ? `${nearest.asked} isn't on our list. The nearest is below.`
      : `${found.length} ${found.length === 1 ? "drink" : "drinks"} for ${query}${label ? ` in ${label}` : ""}`
    : "";

  return (
    <div className="pg-drinks">
      <section className="pg-drinks-top">
        <div className="pg-wrap">
          <h1 className="pg-title">Front to back.</h1>
          <p>Some of what we supply on Guam, from the cooler out front to the syrup behind. If yours isn&rsquo;t here, ask.</p>
        </div>
      </section>

      <div className="pg-finder">
        <div className="pg-wrap">
          <div className="pg-search">
            <label className="sr-only" htmlFor="pg-q">
              Look up a drink, brand or size
            </label>
            <input id="pg-q" type="search" placeholder="Look up a drink" autoComplete="off" enterKeyHint="search" value={text} onChange={(e) => look(e.target.value)} />
            {text && (
              <button type="button" onClick={() => look("")}>
                Clear
              </button>
            )}
          </div>
          <div className="pg-filters" role="group" aria-label="Show">
            <button type="button" aria-pressed={!show} onClick={() => pick(null)}>
              Everything here
            </button>
            {GROUPS.map((g) => (
              <button key={g.id} type="button" aria-pressed={show === g.id} onClick={() => pick(g.id)}>
                {g.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="sr-only" role="status">
        {status}
      </p>

      <div ref={list} className="pg-found">
        {query ? (
          <section className="pg-group" aria-label="What we found">
            <div className="pg-wrap">
              {found.length > 0 && <Rows items={found} onAsk={onAsk} />}

              {found.length === 0 && elsewhere.length > 0 && (
                <div className="pg-none">
                  <h2>
                    Nothing for &ldquo;{query}&rdquo; under {label}.
                  </h2>
                  <div>
                    {elsewhere.map((g) => (
                      <button key={g.id} type="button" className="pg-btn" onClick={() => pick(g.id)}>
                        See {g.n} under {g.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {found.length > 0 && elsewhere.length > 0 && (
                <p className="pg-also">
                  Also under{" "}
                  {elsewhere.map((g, i) => (
                    <span key={g.id}>
                      {i > 0 && ", "}
                      <button type="button" onClick={() => pick(g.id)}>
                        {g.label}
                      </button>
                    </span>
                  ))}
                </p>
              )}

              {nearest && (
                <>
                  <div className="pg-none">
                    <h2>{nearest.asked} isn&rsquo;t on our list.</h2>
                    <p>This is the nearest we have:</p>
                  </div>
                  <Rows items={nearest.items} onAsk={onAsk} />
                  <p className="pg-also">
                    Set on {query}?{" "}
                    <button type="button" onClick={askFor}>
                      Ask us about it
                    </button>
                  </p>
                </>
              )}

              {!nearest && hits.length === 0 && (
                <div className="pg-none">
                  <h2>&ldquo;{query}&rdquo; isn&rsquo;t on our list.</h2>
                  <p>This isn&rsquo;t everything we supply, so it&rsquo;s worth asking.</p>
                  <div>
                    <button type="button" className="pg-btn" onClick={askFor}>
                      Ask about {query.length > 24 ? "it" : query}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        ) : (
          GROUPS.filter((g) => !show || g.id === show).map((g) => {
            const behind = g.id === "fountain";
            return (
              <section key={g.id} className="pg-group" data-behind={behind || undefined} data-group={g.id} aria-labelledby={`pg-g-${g.id}`}>
                {behind && <Blocks />}
                <div className="pg-wrap pg-group-in">
                  <div className="pg-group-words">
                    <h2 id={`pg-g-${g.id}`}>{g.title}</h2>
                    {g.note && <p>{g.note}</p>}
                  </div>
                  <Rows items={PRODUCTS.filter((p) => p.group === g.id)} onAsk={onAsk} dark={g.id === "harmon"} />
                </div>
              </section>
            );
          })
        )}
      </div>
    </div>
  );
}
