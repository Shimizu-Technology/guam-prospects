import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { Link, useSearchParams } from "react-router";
import { ASKED, askOwn, askPartner, askProduct, askThis, useAsk } from "../ask";
import { countIn, LAYERS, NOT_SURE, PARTNERS, product, PRODUCTS, warnings, type Layer, type Product } from "../data";
import { DrinkFilter } from "../Drink";
import type { Found, Lead } from "../find";
import { loadSearch, searching } from "../search";
import { hasPictured, loadPictured, MakerLogo, PackPhoto, packsToWarm, StandPhoto } from "../pics";
import { SearchBox } from "../SearchBox";
import { useTucked } from "../tuck";
import { warmPhotos } from "../../../kit/warmPhotos";

/** With what says which photos fit it. Without that, a search shows names alone. */
const fetchSearch = () => Promise.all([loadSearch(), loadPictured().catch(() => undefined)]).then(([found]) => found);

/** Phones and tablets open on a few from each layer; one tap shows the rest. */
const ROOMY = "(min-width: 1024px)";
const subscribe = (change: () => void) => {
  const query = window.matchMedia(ROOMY);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};
const isRoomy = () => window.matchMedia(ROOMY).matches;

/** A thing to ask about, in a few words: "ube", "oat milk", "100 paper cups". Anything longer is already in the box above. */
const A_THING = /^(?!.*(?:\b(?:i|im|we|were|you|u|yall|he|she|they|its?|my|our|us|me|says?|is|are|was|do|does|can|what|whats|which|who|how|this|that|just|here|from|double|no|not|never|wait|make|also|actually|instead|hi|hello|hey|good|morning|afternoon|evening|please|pls|thanks?|still|have|got|need|want|send|get|week|today|usual|again|same|for|to|walang|hindi|lang)\b|['’:?!\n]))(?:\S+ ){0,3}\S+$/i;
/** What this list doesn't have, in the words they typed, or nothing. */
const alsoAsk = (missing: string[], q: string) => {
  const parts = missing.map((part) => part.replace(/[\s.]+$/, "")).filter((part) => A_THING.test(part) && q.toLowerCase().includes(part.toLowerCase()));
  return parts.length > 0 ? `Ask us about ${parts.join(", ").replace(/, (?=[^,]*$)/, " and ")}.` : undefined;
};

/** `q` is what they typed, for the message. `closest` when this isn't quite it. */
function Row({ p, branded, q = "", closest }: { p: Product; branded?: boolean; q?: string; closest?: boolean }) {
  const ask = useAsk();
  // One more look at what's in the box as they tap, in case the row was from the search before.
  const open = () => {
    const now = document.querySelector<HTMLTextAreaElement>("#tbs-q")?.value.trim() ?? q;
    ask(searching()?.refuses(now, p) ? askThis(now) : askProduct(p, q, closest));
  };
  return (
    <li>
      <button type="button" className="tbs-row" onClick={open}>
        <span className="tbs-row-name">{p.name}</span>
        <span className="tbs-row-pack">
          {(branded || (p.group !== p.brand && p.layer !== "syrup")) && <b>{p.brand}</b>}
          {(p.pack || branded) && <span>{p.pack || "Ask for sizes"}</span>}
          {warnings(p).map((line) => (
            <span key={line} className="tbs-row-warn">
              {line}
            </span>
          ))}
        </span>
        <PackPhoto p={p} q={q} />
        <span className="tbs-row-ask">Ask</span>
      </button>
    </li>
  );
}

/** Items they named whose pages mention a flavor they don't want. Not in the list, and still one tap from asking. `said` is a heading that has the line already. */
function Described({ items, q, said = "" }: { items: NonNullable<Found["described"]>; q: string; said?: string }) {
  const ask = useAsk();
  return items.map(([p, line]) => (
    <p key={p.id} className="tbs-also tbs-described">
      {!said.includes(line) && line}{" "}
      <button type="button" className="tbs-inline" onClick={() => ask(askProduct(p, q))}>
        Ask about {p.name}
      </button>
    </p>
  ));
}

/** What a sentence we may have misread shows: no name, no count and no kind. */
const UNSURE: Found = { items: [], related: [], leads: [], understood: false, heading: NOT_SURE };

const EVERYTHING: Found = { items: PRODUCTS, related: [], leads: [], understood: true };
/** Their words are in the box and the address already, so nothing is lost while the search loads, or if it never does. */
const LOADING: Found = { items: [], related: [], leads: [], understood: true, heading: "Searching…" };
const FAILED: Found = { items: [], related: [], leads: [], understood: false, heading: "The search didn’t load. Ask us." };
/** One wording the search can't get through never takes the page with it. What they typed is still in the box, and still goes to us. */
const BROKE: Found = { items: [], related: [], leads: [], understood: false, heading: "The search stopped on that one. Ask us." };
function answerTo(search: { find: (q: string, typing: boolean) => Found }, q: string, typing: boolean): Found {
  try {
    return search.find(q, typing);
  } catch {
    return BROKE;
  }
}

/** Until they stop typing, nothing says it wasn't found, and nothing that's here drops off on the way to its name. What they said no to is still gone at once. */
function meanwhile(search: { soFar: (q: string) => Product[] }, q: string, answer: Found): Found {
  const plain: Pick<Found, "items" | "related" | "leads"> = answer.unsure ? { items: [], related: [], leads: [] } : answer;
  const more = search.soFar(q).filter((p) => !plain.items.includes(p));
  const items = more.length > 0 ? PRODUCTS.filter((p) => plain.items.includes(p) || more.includes(p)) : plain.items;
  const related = plain.related.filter((p) => !items.includes(p));
  return { ...answer, ...plain, items, related, relatedTitle: "Related", heading: answer.caution ? answer.heading : items.length === 0 && !plain.leads.some((lead) => lead.to) ? "Searching…" : undefined, unsure: undefined, twoWays: undefined, shown: undefined, missing: [], respelled: [], described: [], source: false, unread: false, understood: answer.understood && more.length === 0, sure: answer.sure && more.length === 0 };
}

/** True when the business lists no size for anything in the group. */
const unsized = (items: Product[], group: string) => items.filter((p) => p.group === group).every((p) => !p.pack);

type Close = (p: Product) => boolean;

function LayerList({ layer, items, q, top, close, small, onAll }: { layer: Layer; items: Product[]; q: string; top?: Product; close: Close; small: boolean; onAll?: () => void }) {
  const present = [...new Set(items.map((p) => p.group))];
  // The group with the item they named comes first.
  const groups = (layer.groups ?? present).filter((g) => present.includes(g)).sort((a, b) => Number(b === top?.group) - Number(a === top?.group));
  return (
    <section className="tbs-list" data-short={q !== "" || undefined} style={{ "--layer": layer.color, "--on": layer.on } as CSSProperties} aria-labelledby={`list-${layer.id}`}>
      <header>
        <h2 id={`list-${layer.id}`}>{layer.name}</h2>
        <p>{small ? layer.brief : layer.line}</p>
        {/* A search can be for one flavor, and this would be another. */}
        {q === "" && <StandPhoto layer={layer.id} />}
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
                <Row key={p.id} p={p} q={q} closest={close(p)} />
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

/** Close to what they asked for, but not it: under its own heading, and never in the count. */
function Related({ items, q, title, close }: { items: Product[]; q: string; title: string; close: Close }) {
  return (
    <section className="tbs-related" aria-labelledby="list-related">
      <h2 id="list-related">{title}</h2>
      <div className="tbs-group">
        <ul>
          {items.map((p) => (
            <Row key={p.id} p={p} branded q={q} closest={close(p)} />
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Where to go for something the business sells or services but doesn't list item by item. */
function Leads({ leads }: { leads: Lead[] }) {
  const ask = useAsk();
  return (
    <ul className="tbs-leads">
      {leads.map((lead, i) => {
        const inside = (
          <>
            <strong>{lead.title}</strong>
            <span>{lead.action}</span>
          </>
        );
        const about = lead.ask;
        return (
          // Two of them can say the same thing, so the title alone isn't a key.
          <li key={`${i} ${lead.to ?? lead.title}`}>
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
  const address = params.get("q") ?? "";
  // The list follows every letter. The address follows once they pause: Safari stops a page that changes it too often.
  const [typed, setTyped] = useState(address);
  const [seen, setSeen] = useState(address);
  const [sent, setSent] = useState<string | null>(null);
  // Halfway through a word, "matcha for" is still "matcha f". Only a rest or Enter says the word is done.
  const [rested, setRested] = useState(address.trim());
  if (address !== seen) {
    setSeen(address);
    // Back, Forward or a link changed it, not their typing.
    if (address !== sent) {
      setSent(null);
      setTyped(address);
      setRested(address.trim());
    }
  }
  const q = typed.trim();
  const layer = LAYERS.find((l) => l.id === params.get("layer"));

  function go(next: { q?: string; layer?: string }, replace: boolean) {
    const merged = { q: typed, layer: layer?.id ?? "", ...next };
    if (merged.q !== address) setSent(merged.q);
    const out = new URLSearchParams();
    if (merged.q) out.set("q", merged.q);
    if (merged.layer) out.set("layer", merged.layer);
    setParams(out, { replace, preventScrollReset: true });
  }
  // Typing edits one entry; picking a layer adds one, so Back undoes it.
  const settle = () => {
    if (typed !== address) go({}, true);
  };
  const late = useRef(settle);
  useEffect(() => {
    late.current = settle;
  });
  useEffect(() => {
    if (typed === address) return;
    const timer = window.setTimeout(() => late.current(), 250);
    return () => window.clearTimeout(timer);
  }, [typed, address]);
  const pick = (id: string) => {
    if (id !== (layer?.id ?? "")) go({ layer: id }, false);
  };

  // Every pack, in the order of the list, here before "See all", a layer or a search shows it.
  useEffect(() => warmPhotos("archway", packsToWarm(LAYERS.flatMap((l) => PRODUCTS.filter((p) => p.layer === l.id).map((p) => p.id)))), []);

  const [search, setSearch] = useState(searching);
  const [fitted, setFitted] = useState(hasPictured);
  const [failed, setFailed] = useState(false);
  // The whole list needs no search. It's fetched at their first touch, scroll or key, so it's here before they type and the page opens light.
  useEffect(() => {
    if (searching() && hasPictured()) return;
    const stop = new AbortController();
    const fetchIt = () => {
      stop.abort();
      window.setTimeout(() => void fetchSearch().catch(() => undefined), 200);
    };
    for (const sign of ["pointerdown", "pointermove", "keydown", "scroll"]) window.addEventListener(sign, fetchIt, { passive: true, signal: stop.signal });
    return () => stop.abort();
  }, []);
  useEffect(() => {
    if ((search && fitted) || q === "") return;
    let here = true;
    fetchSearch().then(
      (found) => {
        if (!here) return;
        setSearch(found);
        setFitted(true);
      },
      () => here && setFailed(true),
    );
    return () => {
      here = false;
    };
  }, [search, fitted, q]);
  const typing = rested !== q && search !== null && q !== "";
  const read = useMemo(() => (q === "" ? EVERYTHING : search ? answerTo(search, q, typing) : failed ? FAILED : LOADING), [search, failed, q, typing]);
  const answer = useMemo(() => (typing && search ? meanwhile(search, q, read) : read), [typing, search, q, read]);
  // A sentence that may mean anything shows only the parts that read plainly on their own: at once when they named an item, and otherwise when they ask. A new search closes it again.
  const [opened, setOpened] = useState<string>();
  if (opened !== undefined && opened !== q) setOpened(undefined);
  useEffect(() => {
    const timer = window.setTimeout(() => setRested(q), 800);
    return () => window.clearTimeout(timer);
  }, [q]);
  const unsure = answer.unsure !== undefined && opened !== q;
  const { items, related, leads, understood, heading, source, first, top, relatedTitle, unread, unlisted, partners = [], missing = [], notes = [], left = [], none = [], respelled = [], whole = false, unsized = [], careful, unroasted, byName, named, described = [], sure = false, twoWays } = unsure ? (answer.clear && answer.shown ? { ...answer.shown, heading: NOT_SURE } : UNSURE) : opened === q && answer.shown ? answer.shown : answer;
  const layers = first ? [...LAYERS].sort((a, b) => Number(b.id === first) - Number(a.id === first)) : LAYERS;
  const found = layer ? items.filter((p) => p.layer === layer.id) : items;
  const close = layer ? related.filter((p) => p.layer === layer.id) : related;
  const unsaid = layer ? unsized.filter((p) => p.layer === layer.id).length : unsized.length;
  const few = !roomy && !layer && !q;

  // A new list starts at its top, not wherever the last one was scrolled to.
  const input = useRef<HTMLTextAreaElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const tucked = useTucked(input, list, tools, typed);
  const showing = `${q}|${layer?.id ?? ""}`;
  const loading = answer === LOADING;
  const shown = useRef(showing);
  useEffect(() => {
    if (shown.current === showing) return;
    // The search can still be loading. Its list is another new one.
    if (!loading) shown.current = showing;
    // Where the bar's lower edge is when it's stuck. At the end of a short list it has let go and sits higher.
    const held = [tools.current, bar.current].find((el) => el && el.offsetHeight > 0 && getComputedStyle(el).position === "sticky");
    const edge = held?.offsetHeight ?? 0;
    const top = results.current?.getBoundingClientRect().top ?? 0;
    if (top < edge - 1) window.scrollBy({ top: top - edge, behavior: "instant" });
  }, [showing, loading]);

  // On a phone the search box scrolls away and the layers stay. Then there's a way back to the box beside them.
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const box = tools.current;
    if (!box) return;
    const watch = new IntersectionObserver(([seen]) => setStuck(seen !== undefined && !seen.isIntersecting && seen.boundingClientRect.bottom <= 1 && window.matchMedia("(max-width: 1023px)").matches));
    watch.observe(box);
    return () => watch.disconnect();
  }, []);
  const toSearch = () => {
    // The label is above the box, and the keyboard opens under it.
    const top = (tools.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 40;
    window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
    input.current?.focus({ preventScroll: true });
  };

  // The chosen layer's chip can sit past the edge of a phone.
  const chips = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = chips.current;
    const chip = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && chip) row.scrollTo({ left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior: "instant" });
  }, [layer]);

  // "Wholesale price list": there's no page to send them to, only us.
  const onlyAsk = items.length + related.length === 0 && leads.length > 0 && leads.every((lead) => !lead.to);
  // One line on how the search went. It never says what an item is, and never that it's the one they meant.
  let line = `${found.length} ${found.length === 1 ? "item" : "items"}${layer ? ` in ${layer.name.toLowerCase()}` : ""}`;
  if (heading) line = heading;
  else if (partners.length > 0 && related.length === 0) line = `${partners.join(", ").replace(/, (?=[^,]*$)/, " and ")} ${partners.length === 1 ? "is one of" : "are among"} our brands. Ask which items and sizes we carry.`;
  else if (items.length === 0 && leads.length > 0 && (!unlisted || leads.some((lead) => lead.to))) line = onlyAsk ? "Ask us." : "Here’s where to go:";
  else if (items.length + related.length === 0) line = "We don’t see that here. Ask us.";
  else if (!understood && !sure && !typing) line = "Closest matches. Preview your question as written.";
  // Whenever the list isn't the whole answer, the first thing under the search is a way to send it.
  const box = q !== "" && answer !== LOADING && ((onlyAsk && !heading) || (items.length === 0 && leads.length === 0) || partners.length > 0 || (!understood && !sure && (!typing || items.length + related.length === 0))) && (onlyAsk || !leads.some((lead) => lead.ask?.question === q));
  const also = alsoAsk(missing, q);
  // Whatever was left out, not found or not checked, one tap still sends the whole question.
  const partly = left.length + none.length + missing.length + notes.length + described.length > 0 || careful || unroasted || byName;
  // What they named is here, so it's counted. The rest of what they wrote still has its own way to us.
  const ways = !box && (!understood || partly) && q !== "" && !leads.some((lead) => lead.ask?.question === q) ? [askOwn(q), ...leads] : box && onlyAsk ? [] : leads;
  // What's gone from the list, in their words, and only what really is.
  const dropped = [...left, ...(careful ? ["items whose pages don’t print ingredients"] : []), ...(unroasted ? ["coffees whose pages don’t print a roast"] : [])];
  const only = partners.length === 1 ? partners[0] : undefined;
  // An item they were shown because nothing was quite it says so in the message too. One with an allergy beside it just says what it is.
  const isClose = (from: "items" | "related") => (p: Product) => q !== "" && !named?.has(p) && relatedTitle !== ASKED && (from === "related" || (!understood && !sure));

  return (
    // Whatever they tap next, the address has their search first, so Back finds it.
    <div className="tbs-range" onClickCapture={settle}>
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
          {/* The bar stays with the list, and lets go where the list ends. */}
          <div className="tbs-range-list" ref={list}>
            <div className="tbs-range-tools" ref={tools} data-tucked={tucked > 0 || undefined} style={tucked > 0 ? { marginBottom: tucked } : undefined}>
              <div className="tbs-search">
                <SearchBox
                  id="tbs-q"
                  box={input}
                  value={typed}
                  placeholder="Matcha, Lavazza, 5 lb…"
                  onChange={setTyped}
                  onEnter={(el) => {
                    settle();
                    setRested(q);
                    // The keyboard covers half of a phone.
                    if (!roomy) el.blur();
                  }}
                />
                {typed && (
                  <button
                    type="button"
                    onClick={() => {
                      setTyped("");
                      input.current?.focus();
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
            <div className="tbs-range-bar" ref={bar} data-stuck={stuck || undefined}>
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
              {stuck && (
                <button type="button" className="tbs-to-search" onClick={toSearch}>
                  Search
                </button>
              )}
            </div>

            <div ref={results} tabIndex={-1} className="tbs-results">
              {box && (
                <div className="tbs-empty" data-close={found.length + close.length > 0 || undefined} role="status">
                  <h2 data-long={line.length > 60 || undefined}>{line}</h2>
                  {unread && <p>Try a word or a size, like matcha or 5 lb.</p>}
                  {source && <p>If you need a syrup, frappe powder or tea flavor that isn’t on this list, we’ll source it for you.</p>}
                  <button type="button" className="tbs-button" onClick={() => ask(only ? askPartner(only, q) : askThis(q))}>
                    {only ? `Ask about ${only}` : "Ask us about this"}
                  </button>
                  {unsure && answer.shown && !answer.clear && (
                    <button
                      type="button"
                      className="tbs-inline"
                      onClick={() => {
                        setOpened(q);
                        // The button is gone after this, so the list takes the focus.
                        results.current?.focus({ preventScroll: true });
                      }}
                    >
                      Show what we matched
                    </button>
                  )}
                  {(unread || whole) && (
                    <button type="button" className="tbs-inline" onClick={() => setTyped("")}>
                      Show all {PRODUCTS.length} items
                    </button>
                  )}
                  <Described items={described} q={q} said={line} />
                </div>
              )}
              {!box && (
                <p className="tbs-count" role="status">
                  {line}
                </p>
              )}
              {twoWays && (
                <div className="tbs-two" role="group" aria-labelledby="tbs-two">
                  <p id="tbs-two">
                    Do you want {twoWays.said}, or no {twoWays.said}?
                  </p>
                  {([[twoWays.want, `Yes, ${twoWays.said}`], [twoWays.not, `No ${twoWays.said}`]] as const).map(([words, label]) => (
                    <button
                      key={label}
                      type="button"
                      className="tbs-button"
                      onClick={() => {
                        setTyped(words);
                        setRested(words);
                        results.current?.focus({ preventScroll: true });
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              {ways.length > 0 && <Leads leads={ways} />}
              {items.length + related.length > 0 && (dropped.length > 0 || none.length > 0 || byName) && (
                <p className="tbs-also">
                  {[dropped.length > 0 && `We left out ${dropped.join(", ").replace(/, (?=[^,]*$)/, dropped.length > 1 && (careful || unroasted || dropped.some((one) => / and /.test(one))) ? ", and " : " and ")}.`, ...none, byName && "Some of these pages don’t print ingredients. Ask us to check."].filter(Boolean).join(" ")}
                </p>
              )}
              {respelled.length > 0 && <p className="tbs-also">We read {respelled.map(([typedAs, as], i) => `${i === 0 ? "" : i === respelled.length - 1 ? " and " : ", "}“${typedAs}” as ${as}`).join("")}.</p>}
              {notes.map((note) => (
                <p key={note} className="tbs-also">
                  {note}
                </p>
              ))}
              {!box && <Described items={described} q={q} said={line} />}
              {also && <p className="tbs-also">{also}</p>}
              {found.length + close.length > 0 && <p className="tbs-allergy">Allergy or diet? Check with us before you order.</p>}

              {found.length === 0 && items.length > 0 && (
                <div className="tbs-empty">
                  <h2>
                    Nothing in {layer?.name.toLowerCase()}.
                  </h2>
                  <p>
                    There {items.length === 1 ? "is 1 item" : `are ${items.length} items`} in the other layers.
                  </p>
                  <button type="button" className="tbs-button" onClick={() => pick("")}>
                    Search every layer
                  </button>
                </div>
              )}
              {layers.map((l) => {
                const inLayer = found.filter((p) => p.layer === l.id);
                return inLayer.length > 0 && <LayerList key={l.id} layer={l} items={inLayer} q={q} top={top} close={isClose("items")} small={!roomy} onAll={few && inLayer.length > l.first.length ? () => pick(l.id) : undefined} />;
              })}

              {close.length > 0 && <Related items={close} q={q} title={relatedTitle ?? (items.length > 0 ? "Related" : "Closest")} close={isClose("related")} />}
              {unsaid > 0 && (
                <p className="tbs-unsaid">
                  {unsaid} {unsaid === 1 ? "item doesn’t list its size" : "items don’t list their sizes"} here.{" "}
                  <button type="button" className="tbs-inline" onClick={() => ask(askThis(q))}>
                    Ask about sizes
                  </button>
                </p>
              )}
            </div>
          </div>
          {!q && !layer && (
            <aside className="tbs-more">
              <h2>Four more brands to ask about</h2>
              <p>These are among our brands, but their items aren’t on this list.</p>
              <ul>
                {PARTNERS.map((name) => (
                  <li key={name}>
                    <button type="button" onClick={() => ask(askPartner(name))}>
                      <MakerLogo name={name} />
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
  );
}
