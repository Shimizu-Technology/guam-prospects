import { Fragment, useDeferredValue, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router";
import { useAsk } from "../ask";
import type { Found, Service } from "../find";
import type { find as Find } from "../last";
import type { placeIn as PlaceIn } from "../places";
import { ADDRESS, CNMI, CNMI_MAIL, EMAIL, GUAM, HOURS, KINDS, PRODUCTS, type Product } from "../hours";
import { askAbout, askFor, kindsOf, pack, type Ask } from "../message";
import { useMedia } from "../light";
import { Painting } from "../Painting";
import { safely, unread } from "../safely";

function Row({ product: p, found, ask }: { product: Product; found?: Found; ask: (ask: Ask, product: Product) => void }) {
  const detail = [kindsOf(p), pack(p)].filter(Boolean).join(" · ");
  return (
    <li>
      <button type="button" onClick={() => ask(askAbout(p, found), p)}>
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

// The word lists are most of this page's code, so the list shows first and the search follows.
let finder: typeof Find | undefined;
let reader: typeof PlaceIn | undefined;
const loadFinder = () =>
  Promise.all([import("../last"), import("../places")]).then(([{ find }, { placeIn }]) => {
    reader = placeIn;
    finder = safely(find);
    return finder;
  });
if (new URLSearchParams(window.location.search).get("q")) void loadFinder().catch(() => {});

/** How many of each kind the full list opens with. */
const FEW = 4;

/** One stretch of the list: everything of a kind, everything for an hour, or everything found. The full list opens with a few of each kind. */
function Stretch({ id, name, products: all, found, searched = Boolean(found), ask, open = true, onOpen }: { id?: string; name?: string; products: Product[]; found?: Found; searched?: boolean; ask: (ask: Ask, product: Product) => void; open?: boolean; onOpen?: () => void }) {
  const root = useRef<HTMLElement>(null);
  const products = open || all.length <= FEW + 1 ? all : all.slice(0, FEW);
  const groups = [...new Set(products.map((p) => p.group))];
  // A search that lands in one group needs one heading, and the first result comes up sooner. Without snacks, "Snacks and baby food" is only baby food.
  const title = searched && groups.length === 1 ? undefined : name;
  const Group = title ? "h3" : "h2";
  return (
    <section ref={root} className="mbi-stretch" id={id} aria-label={name}>
      {title && <h2>{title}</h2>}
      {groups.map((group) => (
        <div key={group} className="mbi-list-group">
          <Group>{group}</Group>
          <ul>
            {products
              .filter((p) => p.group === group)
              .map((p) => (
                <Row key={p.id} product={p} found={found} ask={ask} />
              ))}
          </ul>
        </div>
      ))}
      {products.length < all.length && (
        <button
          type="button"
          className="mbi-more"
          onClick={() => {
            onOpen?.();
            // The button goes, so the keyboard moves on to the first row it brought in.
            window.setTimeout(() => root.current?.querySelectorAll<HTMLElement>("li button")[FEW]?.focus({ preventScroll: true }));
          }}
        >
          Show all {all.length}
          <span className="mbi-visually-hidden"> in {name}</span>
        </button>
      )}
    </section>
  );
}

const byKind = (products: Product[]) =>
  KINDS.map((kind) => ({ kind, items: kind.groups.flatMap((group) => products.filter((p) => p.group === group)) })).filter(({ items }) => items.length > 0);

/** A search keeps its own order: the kind holding the best match comes first. */
const byRank = (products: Product[]) =>
  [...new Set(products.map((p) => KINDS.find((kind) => kind.groups.includes(p.group))))].flatMap((kind) =>
    kind ? [{ kind, items: products.filter((p) => kind.groups.includes(p.group)) }] : [],
  );

/** "Doritos", "Doritos and Lay's", "Doritos, Lay's and Cheetos". */
const listed = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names.join());

const STOCK = "Stock changes, so ask if it’s in before you plan around it.";
const FROM = "listings from our company profile and past posts";
const EVERYTHING = `${PRODUCTS.length} ${FROM}. Ask what’s in today.`;

/** What MBI publishes about itself, for a search that asks about them and not about a product. */
const ANSWERS: Record<Service, string> = {
  delivery: "We have our own delivery team, and we sell on Guam, in the Northern Marianas and across Micronesia.",
  address: `Guam: ${ADDRESS.street}, ${ADDRESS.town}. Saipan mail: ${CNMI_MAIL.box}, ${CNMI_MAIL.town}.`,
  hours: "For opening hours, call.",
  contact: "Call or write to the office nearest you.",
};

const OFFICES = [
  { id: "guam", name: "Guam", ...GUAM },
  { id: "cnmi", name: "Saipan and the Northern Marianas", ...CNMI },
] as const;

/** Names the place they asked about, and gives that office's number when there's only one it could be. */
function Answer({ service, text }: { service: Service; text: string }) {
  const place = reader?.(text);
  const office = OFFICES.find(({ id }) => id === place?.office);
  return (
    <div className="mbi-answer">
      <p>
        {ANSWERS[service]}
        {place && service !== "address" && ` For ${place.name}, call ${office ? "this office" : "either office"}.`}
      </p>
      <p>
        {/\be-?mails?\b/i.test(text) && (
          <a href={`mailto:${EMAIL}`}>
            <span>Email, either office</span> <b>{EMAIL}</b>
          </a>
        )}
        {(office ? [office] : OFFICES).map(({ name, tel, phone, fax }) => (
          <Fragment key={tel}>
            {/\bfax\b/i.test(text) && (
              <span className="mbi-fax">
                <span>{name}, fax</span> <b>{fax}</b>
              </span>
            )}
            <a href={tel}>
              <span>{name}</span> <b>{phone}</b>
            </a>
          </Fragment>
        ))}
      </p>
    </div>
  );
}

export function RangePage() {
  const openAsk = useAsk();
  const { state, key } = useLocation();
  const [params, setParams] = useSearchParams();
  const hour = HOURS.find((h) => h.id === params.get("hour"));
  // The box keeps its own text, so fast typing never waits for the address. Any other way here (Back, a link, an hour) sets it.
  const [query, setQuery] = useState(params.get("q") ?? "");
  const ours = useNavigationType() === "REPLACE" && Boolean((state as { typed?: boolean } | null)?.typed);
  const [seen, setSeen] = useState(key);
  const [unsaved, setUnsaved] = useState(false);
  if (seen !== key) {
    setSeen(key);
    if (!ours) {
      setQuery(params.get("q") ?? "");
      setUnsaved(false);
    }
  }
  // Back and links keep their own place on the page. Only a search typed here moves to its results.
  const typing = useRef(false);
  useEffect(() => {
    if (!ours) typing.current = false;
  }, [key, ours]);
  // The address follows after a pause. Safari stops a page that rewrites it on every letter.
  const save = () => {
    if (!unsaved) return;
    setUnsaved(false);
    const next = new URLSearchParams(params);
    if (query) {
      // Typing searches everything again.
      next.set("q", query);
      next.delete("hour");
    } else next.delete("q");
    setParams(next, { replace: true, state: { typed: true } });
  };
  const ask = (next: Ask) => {
    save();
    openAsk(next);
  };
  const saveNow = useEffectEvent(save);
  useEffect(() => {
    if (!unsaved) return;
    const timer = window.setTimeout(() => saveNow(), 250);
    return () => window.clearTimeout(timer);
  }, [unsaved, query]);
  const [opened, setOpened] = useState<string[]>([]);
  const typed = query.trim();
  // A pasted order takes longer to look up than a letter takes to type, so the box never waits for the list.
  const looked = useDeferredValue(typed);
  const top = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const note = useRef<HTMLDivElement>(null);

  const wide = useMedia("(min-width: 1200px)");
  const [find, setFind] = useState(() => finder);
  const [lost, setLost] = useState(false);
  const [wanted, setWanted] = useState(typed !== "");
  useEffect(() => {
    if (find) return;
    let here = true;
    const load = () =>
      loadFinder().then(
        (loaded) => here && setFind(() => loaded),
        () => here && setLost(true),
      );
    const timer = window.setTimeout(load, wanted ? 0 : 2500);
    return () => {
      here = false;
      window.clearTimeout(timer);
    };
  }, [find, wanted]);

  // "Ice cr" may be on its way to ice cream, so nothing is called missing until the typing stops.
  const [rested, setRested] = useState(typed);
  useEffect(() => {
    const timer = window.setTimeout(() => setRested(typed), 1000);
    return () => window.clearTimeout(timer);
  }, [typed]);
  const resting = rested === typed;
  const seenFor = useMemo(() => (looked ? (find?.(PRODUCTS, looked, !resting) ?? unread(looked)) : undefined), [find, looked, resting]);
  // A sentence that might mean the opposite lists nothing until they ask to see it. A new search closes it again.
  const [shownFor, setShownFor] = useState("");
  const holding = Boolean(seenFor?.unsure) && shownFor !== looked;
  // Whatever is in the box now is the question, even if the list is a letter behind.
  const found = seenFor && { ...seenFor, ...(holding && { items: [], like: [], left: [], missing: [] }), text: typed };
  // "Tea in cans only", then 3 pm: the hour narrows the search, and bottles stay out.
  const within = found && hour && !unsaved && query === params.get("q") ? hour : undefined;
  const inHour = (some: Product[]) => (within ? some.filter((p) => p.hour === within.id) : some);
  const items = inHour(found?.items ?? (hour ? PRODUCTS.filter((p) => p.hour === hour.id) : PRODUCTS));
  const like = inHour(found?.like ?? []);

  // "Search the full list" lands with the cursor in the box, after the page itself has taken focus.
  const [wantsSearch] = useState(() => Boolean((state as { search?: boolean } | null)?.search));
  useEffect(() => {
    if (!wantsSearch) return;
    const timer = window.setTimeout(() => box.current?.focus({ preventScroll: true }));
    return () => window.clearTimeout(timer);
  }, [wantsSearch]);

  // A new hour or search starts at the top of its list, if the old list was scrolled past it.
  const view = looked ? (within ? `search ${within.id}` : "search") : (hour?.id ?? "all");
  const lastView = useRef(view);
  const lastLooked = useRef(looked);
  const results = useRef<HTMLDivElement>(null);
  /** Puts the count and the first row just under the search bar, if they aren't on screen. */
  const showResults = (entered = false) => {
    const bar = box.current?.closest("search")?.getBoundingClientRect();
    const start = results.current?.getBoundingClientRect().top ?? 0;
    const row = results.current?.querySelector("li")?.getBoundingClientRect().bottom ?? start + 200;
    if (bar && (start < bar.height - 1 || (entered && row > (window.visualViewport?.height ?? window.innerHeight)))) window.scrollBy({ top: start - bar.height, behavior: "instant" });
  };
  useEffect(() => {
    const newView = lastView.current !== view;
    const newSearch = lastLooked.current !== looked;
    lastView.current = view;
    lastLooked.current = looked;
    if (newSearch && looked && typing.current) showResults();
    else if (newView && top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: "start" });
  }, [view, looked]);

  // As tall as what's in it, up to five lines, by the browser's own measure of a line. Then it scrolls, and stays with the end of the order.
  useLayoutEffect(() => {
    const at = box.current;
    if (!at) return;
    const fit = () => {
      at.style.height = "";
      const frame = at.offsetHeight - at.clientHeight;
      at.style.height = `${at.scrollHeight + frame}px`;
      // Whatever gets the focus, or a jump lands on, stays clear of the search bar.
      document.documentElement.style.setProperty("--mbi-bar", `${(at.closest("search")?.offsetHeight ?? 0) + 8}px`);
      if (at.scrollHeight > at.clientHeight && (document.activeElement !== at || at.selectionEnd === at.value.length)) at.scrollTop = at.scrollHeight;
    };
    fit();
    window.addEventListener("resize", fit);
    at.addEventListener("blur", fit);
    return () => {
      window.removeEventListener("resize", fit);
      at.removeEventListener("blur", fit);
      document.documentElement.style.removeProperty("--mbi-bar");
    };
  }, [query]);

  // The words in the box hold until they're cleared, so an hour or "All" never brings back what they ruled out.
  const pickHour = (id: string) => {
    typing.current = false;
    setParams(typed ? { hour: id, q: query } : { hour: id });
  };

  let status = hour ? `${hour.name}: ${items.length} ${FROM}. Ask what’s in today.` : EVERYTHING;
  if (found) {
    if (!find) status = lost ? "The search didn’t load. Ask us." : "Looking…";
    else if (!resting && items.length + like.length === 0 && !found.service) status = "Looking…";
    else if (holding) status = "We may have read that wrong, so we haven’t guessed.";
    else if (within && items.length + like.length === 0 && found.items.length + found.like.length > 0) status = `None of these are listed under ${within.name}. Tap All to see them.`;
    else if (found.asks) status = "";
    else if (found.browse) status = items.length < PRODUCTS.length ? `${items.length} of our ${PRODUCTS.length} listings. Ask what’s in today.` : EVERYTHING;
    else if (found.tool) status = "Only part of our range is listed here. This comes closest.";
    else if (found.part) status = `We can’t tell the “${found.part}” part from here. Ask us.`;
    else if (found.whole) status = `${items.length} ${items.length === 1 ? "item" : "items"}`;
    else if (items.length + like.length > 0 && found.left.length > 0) status = "";
    else if (items.length + like.length > 0) status = "These come closest. Your question goes as you typed it.";
    else if (found.service) status = "";
    else if (found.untold) status = "We can’t tell from here. Ask us.";
    else if (found.none && found.missing.length === 0) status = "Nothing else on this list fits. Ask us.";
    else if (found.refused) status = "We couldn’t match the whole request. Ask MBI about it.";
    else status = found.known ? "That’s not on this list. Ask us, we may still have it." : "We couldn’t match that wording. Ask us.";
  }
  /** What's in the box may be a letter ahead of the list, and a "no" may be in that letter. */
  const askRow = (next: Ask, p: Product) => {
    const now = find && typed !== looked ? find(PRODUCTS, typed, !resting) : undefined;
    const gone = now && ![...(now.unsure ? [] : [...now.items, ...now.like])].some(({ id }) => id === p.id);
    ask(gone ? askFor(now) : next);
  };
  const leftOut = found && found.left.length > 0 ? `We left out ${listed(found.left)}.` : "";

  /** Their answer goes in the box, so the list and the message to MBI both say it. */
  const settle = (words: string) => {
    typing.current = false;
    setParams({ ...(hour && within && { hour: hour.id }), q: words });
    note.current?.focus({ preventScroll: true });
  };
  const which = found?.asks && resting && typed === looked ? found.asks : undefined;

  // Nothing here is the thing itself, so asking comes before what's only close.
  const askFirst = found !== undefined && (items.length === 0 || found.browse);
  const askUs = (
    <div className="mbi-ask-typed" data-first={askFirst || undefined}>
      {items.length > 0 && !found?.browse && <p>{STOCK}</p>}
      <button type="button" className="mbi-button" onClick={() => found && ask(askFor(found))}>
        Ask us
      </button>
      {holding && seenFor && seenFor.items.length + seenFor.like.length > 0 && (
        <button
          type="button"
          className="mbi-show"
          onClick={() => {
            setShownFor(looked);
            // The button goes away, so the keyboard moves to the count above the list it opened.
            note.current?.focus({ preventScroll: true });
          }}
        >
          Show what we matched
        </button>
      )}
    </div>
  );

  const hours = (
    <div className="mbi-hours" role="group" aria-label="Show everything, or one hour of the day">
      <button type="button" aria-pressed={view === "all" || (looked !== "" && !within)} onClick={() => setParams(typed ? { q: query } : {})}>
        <b>All</b> <span>{PRODUCTS.length} listed</span>
      </button>
      {HOURS.map((h) => (
        <button key={h.id} type="button" aria-pressed={view === h.id || within?.id === h.id} onClick={() => pickHour(h.id)}>
          <b>{h.time}</b> <span>{h.name}</span>
        </button>
      ))}
    </div>
  );

  return (
    <div className="mbi-range">
      {/* The picture shows pizza and tea, whatever they ruled out, so a search closes it. */}
      <div className="mbi-band" data-search={typed !== "" || undefined}>
        <Painting name="range" narrow="range-phone" width={1600} height={160} priority="high" />
      </div>
      <h1 className="mbi-title">
        <span className="mbi-wrap">What we carry</span>
      </h1>
      <div ref={top} />
      <search className="mbi-find">
        <form className="mbi-wrap" role="search" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="mbi-find">Search everything</label>
          <div>
            <textarea
              id="mbi-find"
              ref={box}
              rows={1}
              value={query}
              placeholder="Butter, ketchup, soap…"
              enterKeyHint="search"
              autoComplete="off"
              onKeyDown={(e) => {
                // Enter searches. Shift+Enter adds a line.
                if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                e.preventDefault();
                save();
                setRested(typed);
                if (!typed) return;
                // On a phone the keyboard goes away, so the results are what's left on screen.
                if (window.matchMedia("(pointer: coarse)").matches) box.current?.blur();
                window.setTimeout(() => showResults(true), 60);
              }}
              onFocus={() => setWanted(true)}
              onChange={(e) => {
                setWanted(true);
                typing.current = true;
                setQuery(e.target.value);
                setUnsaved(true);
              }}
            />
            {query !== "" && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setUnsaved(true);
                  box.current?.focus({ preventScroll: true });
                }}
              >
                Clear
              </button>
            )}
          </div>
          {wide && hours}
        </form>
      </search>
      {!wide && (
        <div className="mbi-ways">
          <div className="mbi-wrap">{hours}</div>
        </div>
      )}

      <div className="mbi-wrap mbi-list" ref={results}>
        {found && !holding && (found.service || found.browse) && <Answer service={found.service ?? "contact"} text={looked} />}
        <div className="mbi-list-note" role="status" ref={note} tabIndex={-1}>
          {(leftOut || status) && (
            <p>
              {[leftOut, status].filter(Boolean).join(" ")}
              {found && leftOut && !status && found.food && (
                <>
                  {" "}
                  <button type="button" className="mbi-rest" onClick={() => ask(askFor(found))}>
                    Ask us what’s in the rest.
                  </button>
                </>
              )}
            </p>
          )}
          {which && (
            <div className="mbi-which">
              <p>
                Do you want {listed(which.things)}, or no {listed(which.things)}?
              </p>
              <button type="button" className="mbi-button" onClick={() => settle(which.yes)}>
                I want {listed(which.things)}
              </button>
              <button type="button" className="mbi-button" onClick={() => settle(which.no)}>
                No {listed(which.things).replace(/ and (?=[^,]+$)/, " or ")}
              </button>
            </div>
          )}
          {!found && (
            <button type="button" className="mbi-button" onClick={() => ask({ title: "Ask a question", about: [], question: "" })}>
              Ask us
            </button>
          )}
          {found && resting && found.missing.length > 0 && (
            <div className="mbi-also">
              <p>Also in your question: {found.missing.join(", ")}.</p>
              {!askFirst && (
                <button type="button" className="mbi-button" onClick={() => ask(askFor(found))}>
                  Ask us
                </button>
              )}
            </div>
          )}
        </div>
        {askFirst && askUs}
        {view === "all" && (
          <nav className="mbi-kinds" aria-label="Jump to">
            {KINDS.map((kind) => (
              <Link key={kind.id} to={{ hash: kind.id }}>
                {kind.name}
              </Link>
            ))}
          </nav>
        )}
        {view === "all" || looked ? (
          (found && !found.browse ? byRank([...items, ...like]) : byKind(items)).map(({ kind, items: some }) => <Stretch key={kind.id} id={view === "all" ? kind.id : undefined} name={kind.name} products={some} found={found?.browse ? undefined : found} searched={Boolean(found && (!found.browse || found.left.length > 0))} ask={askRow} open={Boolean(found && !found.browse) || opened.includes(kind.id)} onOpen={() => setOpened((now) => [...now, kind.id])} />)
        ) : (
          <Stretch products={items} ask={askRow} />
        )}
        {found && !askFirst && askUs}
      </div>
    </div>
  );
}
