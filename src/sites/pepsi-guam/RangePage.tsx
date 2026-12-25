import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { BoxLine, Tank } from "./art/BackRoom";
import { Glass } from "./art/Glass";
import { IceBag } from "./art/IceBag";
import { LABELS } from "./art/labels";
import { LIQUIDS } from "./art/liquids";
import { OnePack } from "./art/Packs";
import { AskButton, type Ask } from "./AskButton";
import { Blocks } from "./Blocks";
import { BUSINESS, DRINKS, EQUIPMENT, findDrinks, GROUPS, packOf, PRODUCTS, withFlavor, type Group, type Product } from "./data";
import type { AskRequest } from "./index";

function Picture({ item, dark }: { item: Product; dark: boolean }) {
  switch (item.art) {
    case "bottle":
    case "can":
      return <OnePack kind={item.art} label={item.label!} />;
    case "tank":
      return <Tank />;
    case "ice":
      return <IceBag />;
    case "box":
    case "base": {
      const { color, dark: shade } = DRINKS.find((d) => d.productId === item.id) ?? LABELS[item.label!];
      return <BoxLine color={color} dark={shade} hose={color} bagInBox={item.art === "box"} chosen={false} boxOnly />;
    }
    default:
      return <Glass liquid={LIQUIDS[item.liquid ?? "water"]} from={52} dark={dark} lite />;
  }
}

/** The fountain comes second, so it is in sight on a phone. The page itself still runs front to back. */
const FILTERS = [...GROUPS].sort((a, b) => Number(b.id === "fountain") - Number(a.id === "fountain"));

/** One row to a drink: its bottle and its can stand together, each with its own Ask. */
function families(items: Product[]): Product[][] {
  const rows = new Map<string, Product[]>();
  for (const item of items) {
    const key = `${item.group} ${item.name}`;
    rows.set(key, [...(rows.get(key) ?? []), item]);
  }
  return [...rows.values()];
}

function Rows({ items, onAsk, dark = false }: { items: Product[]; onAsk: Ask; dark?: boolean }) {
  return (
    <ul className="pg-rows">
      {families(items).map((family) => (
        <li key={family[0]!.id}>
          <span className="pg-row-art" data-pair={family.length > 1 || undefined}>
            {family.map((item) => (
              <span key={item.id} data-art={item.art}>
                <Picture item={item} dark={dark} />
              </span>
            ))}
          </span>
          <div className="pg-row-words">
            <strong>{family[0]!.name}</strong>
            {family.map((item) => {
              const { size, count } = packOf(item);
              return (
                <div key={item.id} className="pg-pack">
                  <p>
                    {count ? (
                      <>
                        <b>{size},</b> <span>{count}</span>
                      </>
                    ) : item.packed ? (
                      <b>{size}</b>
                    ) : (
                      size
                    )}
                  </p>
                  <AskButton item={item} onAsk={onAsk} line />
                </div>
              );
            })}
          </div>
        </li>
      ))}
    </ul>
  );
}

function GroupWords({ id, title, note }: { id: string; title: string; note?: string }) {
  return (
    <div className="pg-group-words">
      <h2 id={id}>{title}</h2>
      {note && <p>{note}</p>}
    </div>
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
  const { hits, missing, also, machine, notOurs, call } = findDrinks(query);
  const askThis: Ask = (item) => onAsk(query ? withFlavor(item, query) : item);
  const inFilter = (p: Product) => !show || p.group === show;
  const found = hits.filter(inFilter);
  const elsewhere = GROUPS.map((g) => ({ ...g, n: families(hits.filter((p) => p.group === g.id)).length })).filter((g) => show && g.id !== show && g.n > 0);
  const label = GROUPS.find((g) => g.id === show)?.label;
  const askFor = () =>
    onAskAbout({
      title: `Ask about ${query}`,
      about: [["Product", query]],
      question: `Do you have ${query}${missing?.before ? " in now" : ""}? If so, how does it come, and in what sizes?`,
    });
  // Someone looking in cans and bottles should know when the answer only runs through a fountain.
  const onlyFountain = (items: Product[]) => show !== undefined && show !== "fountain" && items.length > 0 && items.every((p) => p.group === "fountain");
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

  const count = families(found).length;
  const status = !query
    ? ""
    : notOurs
      ? `${notOurs.name} isn't ours. Here's what we have instead.`
      : missing
        ? missing.before
          ? `We've supplied ${query} before. Ask if it's in.`
          : `We haven't listed ${query} here. Ask us.`
        : call
          ? "Call us for that."
          : machine && hits.length === 0
            ? "Putting in a machine? Ask us about a fountain."
            : `${count} ${count === 1 ? "drink" : "drinks"} for ${query}${label ? ` in ${label}` : ""}${also && count > 0 ? `, and ${also.items.length} more for the fountain` : ""}`;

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
              All<span className="sr-only"> on this list</span>
            </button>
            {FILTERS.map((g) => (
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
              {found.length > 0 && <Rows items={found} onAsk={askThis} />}
              {found.length > 0 && also && (
                <div className="pg-instead">
                  <h2>{also.label}</h2>
                  <Rows items={also.items} onAsk={onAsk} />
                </div>
              )}
              {machine && (
                <div className={hits.length > 0 ? "pg-none pg-none-after" : "pg-none"}>
                  <h2>Putting in a machine?</h2>
                  <p>Tell us what you have in mind and what you&rsquo;d like to pour.</p>
                  <div>
                    <button type="button" className="pg-btn" onClick={() => onAskAbout(EQUIPMENT)}>
                      Ask about a fountain
                    </button>
                  </div>
                </div>
              )}
              {call && (
                <div className="pg-none">
                  <h2>Call us for that.</h2>
                  <p>Prices, delivery days and hours aren&rsquo;t on this list.</p>
                  <div>
                    <a className="pg-btn" href={BUSINESS.phoneHref}>
                      Call {BUSINESS.phone}
                    </a>
                  </div>
                </div>
              )}
              {notOurs && (
                <>
                  <div className="pg-none">
                    <h2>{notOurs.name} isn&rsquo;t ours.</h2>
                    <p>Here&rsquo;s what we have instead.</p>
                    {onlyFountain(notOurs.items) && <p>For the fountain, not {label === "Cans & bottles" ? "cans or bottles" : `under ${label}`}.</p>}
                  </div>
                  <Rows items={notOurs.items} onAsk={askThis} />
                </>
              )}

              {found.length === 0 && elsewhere.length > 0 && (
                <div className="pg-none">
                  <h2>
                    Nothing for &ldquo;{query}&rdquo; under {label}.
                  </h2>
                  {onlyFountain(hits) && <p>What we&rsquo;ve listed is for the fountain.</p>}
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

              {missing && (
                <>
                  <div className="pg-none">
                    <h2>{missing.before ? "We’ve supplied that before. Ask if it’s in." : `We haven’t listed ${query} here. Ask us.`}</h2>
                    <p>{missing.note ? `${missing.note} ` : ""}This isn&rsquo;t everything we supply.</p>
                    <div>
                      <button type="button" className="pg-btn" onClick={askFor}>
                        Ask about {query.length > 24 ? "it" : query}
                      </button>
                    </div>
                  </div>
                  {missing.items.length > 0 && (
                    <div className="pg-instead">
                      <h2>{missing.label}</h2>
                      {onlyFountain(missing.items) && <p>For the fountain, not {label === "Cans & bottles" ? "cans or bottles" : `under ${label}`}.</p>}
                      <Rows items={missing.items} onAsk={askThis} />
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        ) : (
          GROUPS.filter((g) => !show || g.id === show).map((g) => {
            const behind = g.id === "fountain";
            if (g.id === "local") {
              return (
                <div key={g.id} className="pg-group" data-group="local">
                  <div className="pg-wrap pg-group-halves">
                    <section aria-labelledby="pg-g-local">
                      <GroupWords id="pg-g-local" title={g.title} note={g.note} />
                      <Rows items={PRODUCTS.filter((p) => p.group === "local" && !p.apart)} onAsk={onAsk} dark />
                    </section>
                    <section aria-labelledby="pg-g-water">
                      <GroupWords id="pg-g-water" title="Water and ice" note="Hanom is our drinking water. We package ice too." />
                      <Rows items={PRODUCTS.filter((p) => p.apart)} onAsk={onAsk} dark />
                    </section>
                  </div>
                </div>
              );
            }
            return (
              <section key={g.id} className="pg-group" data-behind={behind || undefined} data-group={g.id} aria-labelledby={`pg-g-${g.id}`}>
                {behind && <Blocks />}
                <div className="pg-wrap">
                  <GroupWords id={`pg-g-${g.id}`} title={g.title} note={g.note} />
                  <Rows items={PRODUCTS.filter((p) => p.group === g.id)} onAsk={onAsk} dark={behind} />
                </div>
              </section>
            );
          })
        )}
      </div>
    </div>
  );
}
