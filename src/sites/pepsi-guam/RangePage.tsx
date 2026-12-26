import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigationType, useSearchParams } from "react-router";
import { BoxLine, Tank } from "./art/BackRoom";
import { Vessel } from "./art/Vessel";
import { IceBag } from "./art/IceBag";
import { LABELS } from "./art/labels";
import { LIQUIDS } from "./art/liquids";
import { OnePack } from "./art/Packs";
import { AskButton, type Ask } from "./AskButton";
import { Blocks } from "./Blocks";
import { BUSINESS, DRINKS, GROUPS, LISTED, packOf, type Group, type Product } from "./data";
import type { AskRequest } from "./index";
import { lookUp, summary, type Desk, type Part } from "./lookup";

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
      return <Vessel shape={item.vessel} liquid={LIQUIDS[item.liquid ?? "water"]} from={52} dark={dark} lite />;
  }
}

/** The fountain comes second, so it is in sight on a phone. The page itself still runs front to back. */
const FILTERS = [...GROUPS].sort((a, b) => Number(b.id === "fountain") - Number(a.id === "fountain"));

const DEW = DRINKS.find((d) => d.id === "dew")!;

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
                    ) : item.pack ? (
                      <b>{size}</b>
                    ) : (
                      size
                    )}
                    {item.pack && item.older && <small>Ask if it&rsquo;s in</small>}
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

const readAddress = (from: URLSearchParams) => ({ text: from.get("q") ?? "", show: GROUPS.find((g) => g.id === from.get("show"))?.id });

/**
 * Search and filter live in the address. The box keeps its own words: the address is written once typing
 * pauses, and only Back, Forward or a link ever changes what is in the box.
 */
function useLookup() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const byBack = useNavigationType() === "POP";
  const [now, setNow] = useState(() => readAddress(params));
  const latest = useRef(now);
  const written = useRef(now.text);
  const seen = useRef(location.search);
  const timer = useRef(0);

  const write = (push: boolean) => {
    window.clearTimeout(timer.current);
    timer.current = 0;
    const { text, show } = latest.current;
    const q = text.trim() ? text : "";
    const out = new URLSearchParams(window.location.search);
    if (q) out.set("q", q);
    else out.delete("q");
    if (show) out.set("show", show);
    else out.delete("show");
    const search = out.toString();
    // The first word is a step Back can undo; the rest of the typing isn't.
    const started = written.current === "" && q !== "";
    written.current = q;
    seen.current = search && `?${search}`;
    if (seen.current !== window.location.search) setParams(out, { replace: !(push || started) });
  };
  const put = (next: Partial<{ text: string; show?: Group }>) => {
    latest.current = { ...latest.current, ...next };
    setNow(latest.current);
  };

  useEffect(() => {
    if (location.search === seen.current || location.search !== window.location.search || (timer.current && !byBack)) return;
    seen.current = location.search;
    window.clearTimeout(timer.current);
    timer.current = 0;
    const next = readAddress(new URLSearchParams(location.search));
    written.current = next.text;
    latest.current = next;
    setNow(next);
  }, [location.search, byBack]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return {
    ...now,
    type: (text: string) => {
      put({ text });
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => write(false), 300);
    },
    /** Puts what is in the box in the address now, before something else opens. */
    settle: () => {
      if (timer.current) write(false);
    },
    choose: (show: Group | null) => {
      put({ show: show ?? undefined });
      write(true);
    },
  };
}

/** One drink they asked about: the rows that match, or what to ask and what stands beside it. */
function Answer({ part, titled, show, onAsk, onAskAbout }: { part: Part; titled: boolean; show?: Group; onAsk: Ask; onAskAbout: (r: AskRequest) => void }) {
  const label = GROUPS.find((g) => g.id === show)?.label;
  // Someone looking in cans and bottles should know when the answer only runs through a fountain.
  const onlyFountain = show && show !== "fountain" && part.items.length > 0 && part.items.every((p) => p.group === "fountain");
  const items = part.listed ? part.items.filter((p) => !show || p.group === show) : part.items;
  return (
    <div className="pg-answer">
      {part.listed && titled && items.length > 0 && <h2 className="pg-answer-name">{part.looking}</h2>}
      {part.listed && part.note && <p className="pg-answer-note">{part.note}</p>}
      {part.head && (
        <div className="pg-none">
          <h2>{part.head}</h2>
          {part.note && <p>{part.note}</p>}
          {part.ask && (
            <div>
              <button type="button" className="pg-btn" onClick={() => onAskAbout(part.ask!.request)}>
                {part.ask.label}
              </button>
            </div>
          )}
          {onlyFountain && <p>For the fountain, not {show === "cans" ? "cans or bottles" : `under ${label}`}.</p>}
        </div>
      )}
      {items.length > 0 &&
        (part.label ? (
          <div className="pg-instead">
            <h3>{part.label}</h3>
            <Rows items={items} onAsk={onAsk} />
          </div>
        ) : (
          <Rows items={items} onAsk={onAsk} />
        ))}
      {items.length > 0 && part.also && !show && (
        <div className="pg-instead">
          <h3>Also for the fountain</h3>
          <Rows items={part.also} onAsk={onAsk} />
        </div>
      )}
    </div>
  );
}

/** Machines, repairs, prices and hours: not on a list of drinks, so a person has to answer. */
function AskTheDesk({ desk, after, onAskAbout }: { desk: Desk; after: boolean; onAskAbout: (r: AskRequest) => void }) {
  return (
    <div className={after ? "pg-none pg-none-after" : "pg-none"}>
      <h2>{desk.head}</h2>
      {desk.note && <p>{desk.note}</p>}
      <div>
        {desk.call && (
          <a className="pg-btn" href={BUSINESS.phoneHref}>
            Call {BUSINESS.phone}
          </a>
        )}
        {desk.ask && (
          <button type="button" className={desk.call ? "pg-btn pg-btn-line" : "pg-btn"} onClick={() => onAskAbout(desk.ask!.request)}>
            {desk.ask.label}
          </button>
        )}
      </div>
    </div>
  );
}

export function RangePage({ onAsk, onAskAbout }: { onAsk: Ask; onAskAbout: (r: AskRequest) => void }) {
  const { text, show, type, settle, choose } = useLookup();
  const list = useRef<HTMLDivElement>(null);
  const query = text.trim();
  const result = lookUp(query);
  const searching = result.parts.length > 0 || result.desk !== undefined;
  const label = GROUPS.find((g) => g.id === show)?.label;
  const hits = result.parts.filter((p) => p.listed).flatMap((p) => p.items);
  const found = hits.filter((p) => !show || p.group === show);
  const elsewhere = GROUPS.map((g) => ({ ...g, n: families(hits.filter((p) => p.group === g.id)).length })).filter((g) => show && g.id !== show && g.n > 0);

  // The question is about the words in the box now, and Back from it comes home to them.
  const ask: Ask = (item) => {
    settle();
    onAsk(item);
  };
  const askAbout = (request: AskRequest) => {
    settle();
    onAskAbout(request);
  };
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

  const status = !searching ? "" : hits.length > 0 && found.length === 0 ? `Nothing for ${query} under ${label}.` : summary(result, families(found).length, label);

  return (
    <div className="pg-drinks">
      <section className="pg-drinks-top">
        <div className="pg-wrap pg-drinks-top-in">
          <div>
            <h1 className="pg-title">Every drink, front to back.</h1>
            <p>
              From the cooler out front to the syrup behind. This list comes from drinks we&rsquo;ve supplied before, so ask us what&rsquo;s
              available now.
            </p>
          </div>
          <div className="pg-lineup" aria-hidden="true">
            <OnePack kind="bottle" label="pepsi" named />
            <OnePack kind="can" label="drPepper" named />
            <BoxLine color={DEW.color} dark={DEW.dark} hose={DEW.color} bagInBox chosen={false} boxOnly name="Mtn Dew" />
          </div>
        </div>
      </section>

      <div className="pg-finder">
        <div className="pg-wrap">
          <div className="pg-search">
            <label className="sr-only" htmlFor="pg-q">
              Find a drink, brand or size
            </label>
            <input id="pg-q" type="search" placeholder="Find a drink" autoComplete="off" enterKeyHint="search" value={text} onChange={(e) => look(e.target.value)} onBlur={settle} />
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
        {searching ? (
          <section className="pg-group" aria-label="What we found">
            <div className="pg-wrap">
              {result.parts.map((part) => (
                <Answer key={part.looking} part={part} titled={result.parts.length > 1} show={show} onAsk={ask} onAskAbout={askAbout} />
              ))}
              {hits.length > 0 && found.length === 0 && (
                <div className="pg-none">
                  <h2>
                    Nothing for &ldquo;{query}&rdquo; under {label}.
                  </h2>
                  {show !== "fountain" && hits.every((p) => p.group === "fountain") && <p>What we&rsquo;ve listed is for the fountain.</p>}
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
              {result.desk && <AskTheDesk desk={result.desk} after={result.parts.length > 0} onAskAbout={askAbout} />}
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
                      <Rows items={LISTED.filter((p) => p.group === "local" && !p.apart)} onAsk={onAsk} dark />
                    </section>
                    <section aria-labelledby="pg-g-water">
                      <GroupWords id="pg-g-water" title="Water and ice" note="We hold the 2026 Guam Product Seal for locally bottled water and packaged ice." />
                      <Rows items={LISTED.filter((p) => p.apart)} onAsk={onAsk} dark />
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
                  <Rows items={LISTED.filter((p) => p.group === g.id)} onAsk={onAsk} dark={behind} />
                </div>
              </section>
            );
          })
        )}
      </div>
    </div>
  );
}
