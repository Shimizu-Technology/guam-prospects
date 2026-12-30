import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { Still, type StillName } from "../Art";
import { askAbout, askFor, clear, useAsk } from "../ask";
import { BrandName } from "../BrandName";
import { anotherDish, BASE, BRANDS, CAB, CUTS, dishesFor, HEAD_OFFICE, SERIES, type Brand, type Cut, type Episode, type Item } from "../data";
import type { Found, Typed } from "../find";
import { keep, kept, SEARCH } from "../kept";
import { useSearch } from "../search";
import { Arrow } from "../Star";

/** The search that led to a row, so the question carries what they asked for. `near` when the row only comes close to it. */
interface From {
  typed?: Typed;
  near?: boolean;
  /** The cut alone. They ruled out a food, and an episode may cook with it. */
  alone?: boolean;
}

function CutRow({ cut, typed, near, alone }: { cut: Cut } & From) {
  const ask = useAsk();
  // A dish they turned down goes, and so does the picture when it's of that dish.
  const dishes = dishesFor(cut, typed?.undish, alone);
  const pictured = dishes.length > 0 && dishes[0] === cut.dishes[0] && !anotherDish(cut, typed?.pieces);
  return (
    <li className="fs-cut">
      {pictured && <Still name={`row-${cut.id}` as StillName} className="fs-thumb" sizes="(min-width: 700px) 170px, 104px" />}
      <h3>{cut.name}</h3>
      <button type="button" className="fs-ask" onClick={() => ask(askAbout(cut, typed, near))} aria-label={`Ask about ${cut.said}`}>
        Ask
      </button>
      {dishes.length > 0 && (
        <p className="fs-dishes">
          {dishes.map((d) => (
            <a key={d.watch} href={d.watch} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${d.name} on YouTube`}>
              {d.short ?? d.name}
            </a>
          ))}
        </p>
      )}
    </li>
  );
}

/** A dish we have a video of, and no published cut for. */
function EpisodeRow({ item, typed }: { item: Episode } & From) {
  const ask = useAsk();
  return (
    <li className="fs-cut">
      <h3>{item.name}</h3>
      <button type="button" className="fs-ask" onClick={() => ask(askAbout(item, typed))} aria-label={`Ask about ${item.said}`}>
        Ask
      </button>
      <p className="fs-dishes">
        <a href={item.watch} target="_blank" rel="noopener noreferrer">
          Watch the {item.said} video
        </a>
      </p>
    </li>
  );
}

function BrandRow({ item, typed, near }: { item: Brand } & From) {
  const ask = useAsk();
  return (
    <li className="fs-brand">
      <button type="button" onClick={() => ask(askAbout(item, typed, near))}>
        <span>
          <BrandName name={item.name} />
        </span>{" "}
        <em>Ask</em>
      </button>
    </li>
  );
}

/** A long list of brands is read by name, so the names are the list. */
function BrandNames({ items, typed, near }: { items: Brand[]; near?: (item: Item) => boolean; typed?: Typed }) {
  const ask = useAsk();
  return (
    <>
      <p className="fs-pick">Pick a name to ask about it.</p>
      <ul className="fs-grid fs-brandlist">
        {items.map((b) => (
          <li key={b.id}>
            <button type="button" aria-label={`Ask about ${b.name}`} onClick={() => ask(askAbout(b, typed, near?.(b)))}>
              <span>
                <BrandName name={b.name} />
              </span>
              <Arrow />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

const Row = ({ item, ...from }: { item: Item } & From) => (item.kind === "cut" ? <CutRow cut={item} {...from} /> : item.kind === "brand" ? <BrandRow item={item} {...from} /> : <EpisodeRow item={item} {...from} />);
const Rows = ({ items, near, typed, alone }: { items: Item[]; near?: (item: Item) => boolean; typed?: Typed; alone?: boolean }) => {
  const brands = items.filter((i) => i.kind === "brand");
  const many = brands.length > 3;
  const rows = many ? items.filter((i) => i.kind !== "brand") : items;
  return (
    <>
      {rows.length > 0 && (
        <ul>
          {rows.map((i) => (
            <Row key={i.id} item={i} typed={typed} near={near?.(i)} alone={alone} />
          ))}
        </ul>
      )}
      {many && <BrandNames items={brands} typed={typed} near={near} />}
    </>
  );
};

/** What this page has, never what the company doesn't. */
const UNSURE = "We can’t tell from here.";
const INSIDE = "We don’t list ingredients or halal here. Sales can check.";
/** Anything ordinary. Nothing's wrong with the question, and someone there knows. */
const ANSWERS = "Sales can answer this one.";
const HELPS = "Sales can help with that.";
const WHICH = "We’re not sure what to leave out, so ask sales in your own words.";
const close = (n: number) => (n === 1 ? "This comes closest." : "These come closest.");
/** Over the rows for several things at once. "Ribeye" alone can be two rows, so a count would only puzzle them. */
const FROM_ORDER = "Listed here from your order";
const AS_TYPED = "We’ll send sales your exact words.";
/** An order we can't read isn't a dead end. */
const AS_WRITTEN = "Send this to sales as you wrote it.";
const and = new Intl.ListFormat("en", { type: "conjunction" });
/** The sentence says something we don't know, so it may not ask for what we matched. */
/** They turned down the one and asked for the other. */
const SAME = { tomahawk: "A tomahawk is a bone-in ribeye.", "rib-roast": "A ribeye roast is ribeye too." };
const UNREAD = "We may have read that wrong, so we haven’t guessed.";
/** Letters we can’t make a word of. */
const NO_MATCH = "We couldn’t match that wording.";
const NOT_HERE = "The search didn’t load.";
const STUCK = "The search couldn’t read that.";
/** The one way on from any of those. */
const CHECK = "Ask sales to check this request";
const ASK = "Ask sales";
/** What the search found, never how many they asked for. */
const count = (n: number) => `${n} ${n === 1 ? "match" : "matches"}`;
const called = (items: Item[]) => and.format(items.map((i) => (i.kind === "brand" ? i.short : i.said)));
function heading({ named, closest, whole, unsure, why, helps, browse, trim, allCab, noBeef, missing, lost, inIt, asWritten, clash, without, noDish, order }: Found) {
  if (browse) return browse;
  if (noBeef) return "Leaving out beef, these are our other brands.";
  if (named.length + closest.length === 0) return clash ? SAME[clash] : allCab ? `Every cut listed here is ${CAB}.` : asWritten ? AS_WRITTEN : unsure && why === "diet" ? (inIt ? INSIDE : UNSURE) : helps ? HELPS : why === "no" ? WHICH : without.length + noDish.length > 0 ? `We’ve left out ${without.length + noDish.length > 3 ? "those" : and.format([...without.map((i) => (i.kind === "brand" ? i.short : i.said)), ...noDish])}. Tell sales what you need.` : lost ? NO_MATCH : missing ? "We haven’t listed that here." : ANSWERS;
  const shown = named.length > 0 ? named : closest;
  if (trim && shown.length <= 3) return `We found ${called(shown)}.`;
  if (named.length === 0) return close(closest.length);
  if (order) return FROM_ORDER;
  // Their own words may say more than we can read, but the thing they named comes first.
  if (!whole && named.length <= 3) return and.format(named.map((i) => (i.kind === "brand" ? i.short : i.name)));
  return named.length === 1 ? (named[0] as Item).name : count(named.length);
}
/** What they asked about these rows that nothing here can answer. */
const notes = ({ named, closest, allCab, clash, unsure, trim, boneless, fresh, cooking, noBeef, part }: Found) => [
  part && `We can’t tell “${part}” from here${cooking ? ", so we’ve left the dishes out" : ""}. Ask us.`,
  clash && `${SAME[clash]} Ask sales.`,
  allCab && `Every cut listed here is ${CAB}.`,
  noBeef && "We can’t tell from here which of their products have beef in them. Ask us.",
  unsure && `${UNSURE} Ask us.`,
  trim && "Ask sales to confirm the trim.",
  boneless && (named.length + closest.length === 1 ? "Ask sales whether this comes boneless." : "Ask sales which cuts come boneless."),
  fresh && "Ask sales what comes fresh and what comes frozen.",
  cooking &&
    !part &&
    ([...named, ...closest].some((i) => i.kind === "cut") ? "We can’t tell from here what each episode cooks with, so we’ve left the dishes out. Ask us." : "We can’t tell from here what’s in each product. Ask us."),
].filter((note) => typeof note === "string");

type Find = (query: string) => Found | null;

/** The words are safe in the box and in Ask, whether the search is still loading, never came, or tripped over them. */
function Waiting({ query, says }: { query: string; says: string }) {
  const ask = useAsk();
  return (
    <div className="fs-wrap">
      <div className="fs-none">
        <h2>{says}</h2>
        <button type="button" className="fs-btn" onClick={() => ask(askFor({ raw: query, island: null }))}>
          {CHECK}
        </button>
      </div>
    </div>
  );
}

function Results({ query, find, ...shown }: { query: string; find: Find; anyway: boolean; onAnyway: () => void; onPick: (next: string) => void }) {
  const found = useMemo(() => find(query), [find, query]);
  return found ? <Answer found={found} {...shown} /> : <Waiting query={query} says={STUCK} />;
}

function Answer({ found, anyway, onAnyway, onPick }: { found: Found; anyway: boolean; onAnyway: () => void; onPick: (next: string) => void }) {
  const ask = useAsk();
  const top = useRef<HTMLHeadingElement>(null);
  // The button they pressed is gone, so the keyboard goes to what it opened.
  useEffect(() => {
    if (anyway) top.current?.focus();
  }, [anyway]);
  const { typed, named, closest, whole, order, left, also, missing, start, see, browse, either } = found;
  const alone = found.cooking || found.bare;
  const asides = notes(found);
  // Two dishes or more, and nothing left to show for the cut, reads better as one line than as four names.
  const cuts = [...named, ...closest].filter((i) => i.kind === "cut");
  const turned = cuts.flatMap((c) => c.dishes).filter((d) => typed.undish.has(d.name)).map((d) => d.name);
  const bare = found.bare || (turned.length > 1 && turned.length === cuts.flatMap((c) => c.dishes).length);
  const gone = [...left.map((i) => (i.kind === "brand" ? i.short : i.name)), ...(bare ? ["cooked dishes and their photos"] : typed.turned.length > 0 && turned.length > 1 ? [`${and.format(typed.turned)} recipes`] : turned), ...(found.gone ? [found.gone] : [])];
  const some = named.length + closest.length > 0;
  /** "Strip loin without the kalbi": one cut, and all they turned down is the dish. */
  const [only, second] = [...named, ...closest];
  const showing = only?.kind === "cut" && !second && !bare && turned.length > 0 && typed.turned.length > 0 && left.length === 0 && !found.gone ? `Showing ${only.said} without the ${and.format(typed.turned)} recipe${typed.turned.length > 1 ? "s" : ""}.` : null;
  const near = (item: Item) => !named.includes(item);
  if (found.asksFirst && !anyway)
    return (
      <div className="fs-wrap">
        <div className="fs-none">
          <h2>{UNREAD}</h2>
          <button type="button" className="fs-btn" onClick={() => ask(askFor(typed))}>
            {CHECK}
          </button>
          {/* What the sentence turned on stays out, so there may be nothing left to show. */}
          {some && (
            <button type="button" className="fs-link" onClick={onAnyway}>
              Show what we matched
            </button>
          )}
        </div>
      </div>
    );
  if (!some)
    return (
      <div className={`fs-wrap ${start ? "fs-found" : ""}`}>
        <div className="fs-none">
          {/* Halfway through a word isn't a miss, so that line waits until they stop typing. */}
          <h2 key={typed.raw} className={heading(found) === NO_MATCH ? "fs-late" : undefined}>
            {heading(found)}
          </h2>
          <button type="button" className="fs-btn" onClick={() => ask(askFor(typed))}>
            {found.why === "diet" ? CHECK : ASK}
          </button>
          {see === "office" && (
            <a className="fs-link" href={HEAD_OFFICE} target="_blank" rel="noopener noreferrer">
              Head office contact page
            </a>
          )}
          {see === "supply" && (
            <Link className="fs-link" to={`${BASE}/who-we-supply`}>
              Who we supply
            </Link>
          )}
        </div>
        {start && (
          <div className="fs-rows">
            <h2>Or start from these</h2>
            {/* Picked from the list after typing only "40 lb for Friday", it's the item. After "oxtail", it only comes close. */}
            <Rows items={CUTS.filter((c) => !typed.out.has(c.id))} typed={typed} near={() => missing} alone={alone} />
          </div>
        )}
      </div>
    );
  return (
    <div className="fs-wrap fs-found">
      <div className="fs-say">
        {order && (
          <button type="button" className="fs-btn" onClick={() => ask(askFor(typed))}>
            Ask about this whole order
          </button>
        )}
        <h2 ref={top} tabIndex={-1} className="fs-count">
          {heading(found)}
        </h2>
        {whole && named.length === 1 && gone.length === 0 && <p className="fs-diet">{count(1)}</p>}
        {asides.map((note) => (
          <p key={note} className="fs-diet">
            {note}
          </p>
        ))}
        {named.length === 0 && !browse && asides.length === 0 && <p className="fs-diet">{AS_TYPED}</p>}
        {gone.length > 0 && <p className="fs-diet">{showing ?? `Left out, as you asked: ${gone.join(", ")}`}</p>}
        {also.length > 0 && <p className="fs-diet">Also in your question: {also.join(", ")}</p>}
        {either && (
          <div className="fs-either">
            <p>
              Do you want {either.what}, or no {either.what}?
            </p>
            <button type="button" className="fs-link" onClick={() => onPick(either.yes)}>
              Yes, include them
            </button>
            <button type="button" className="fs-link" onClick={() => onPick(either.no)}>
              No, leave them out
            </button>
          </div>
        )}
        {order ? null : asides.length > 0 ? (
          <button type="button" className="fs-btn" onClick={() => ask(askFor(typed))}>
            {ASK}
          </button>
        ) : (
          <button type="button" className="fs-link" onClick={() => ask(askFor(typed))}>
            Ask in your own words
          </button>
        )}
      </div>
      <div className="fs-rows">
        <Rows items={named.length > 0 ? named : closest} typed={typed} near={near} alone={alone} />
        {named.length > 0 && closest.length > 0 && (
          <>
            <h2 className="fs-more">Close to it</h2>
            <Rows items={closest} typed={typed} near={near} alone={alone} />
          </>
        )}
      </div>
    </div>
  );
}

/** Screen readers hear the heading once the typing stops. The rows themselves stay quiet until they're visited. */
function Count({ query, find, failed }: { query: string; find?: Find; failed: boolean }) {
  const [said, say] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const found = query ? find?.(query) : undefined;
      if (query && failed) return say(NOT_HERE);
      if (query && find && !found) return say(STUCK);
      say(found?.asksFirst ? UNREAD : found ? `${heading(found)}${found.whole && found.named.length === 1 ? `, ${count(1)}` : ""}` : "");
    }, 500);
    return () => window.clearTimeout(timer);
  }, [query, find, failed]);
  return (
    <p role="status" className="fs-heard">
      {said}
    </p>
  );
}

export function CutsPage() {
  // Someone who looks at another page and comes back finds their search as they left it.
  const [typed, setTyped] = useState(() => kept(SEARCH) ?? "");
  const query = typed.trim();
  const { search: reader, failed } = useSearch(query);
  const bar = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const typing = useRef(false);
  /** They asked to see what we matched. The next search closes it again. */
  const [anyway, setAnyway] = useState(false);
  const search = (next: string) => {
    typing.current = true;
    if (typed.trim() && !next.trim()) clear();
    setTyped(next);
    setAnyway(false);
    keep(SEARCH, next);
  };
  // Searching from halfway down the list starts the answers right under the bar, not behind it.
  useLayoutEffect(() => {
    if (!typing.current || !bar.current || !list.current) return;
    const top = list.current.getBoundingClientRect().top + window.scrollY - bar.current.offsetHeight;
    // An exact place, because Safari still reports the old scroll position when a pasted search shortens the page.
    if (window.scrollY > top) window.scrollTo({ top, behavior: "instant" });
  }, [query]);

  return (
    <>
      <section className="fs-find-head">
        <div className="fs-wrap">
          <h1>Start with the dish. Ask for the cut.</h1>
          <p>
            Ten beef items from{" "}
            <a href={SERIES} target="_blank" rel="noopener noreferrer">
              Meat Minutes
            </a>
            , our video series with Guam chefs, and thirteen brands from our portfolio. It isn’t a stock list, so ask us what’s in.
          </p>
        </div>
      </section>
      <div ref={bar} className="fs-find">
        <div className="fs-wrap">
          <label htmlFor="fs-search">Search a dish, cut or brand</label>
          <div className="fs-find-box">
            {/* It starts one line tall. A pasted order keeps its lines. */}
            <textarea
              id="fs-search"
              rows={1}
              value={typed}
              onChange={(e) => search(e.target.value)}
              placeholder="Loco moco, brisket, Tyson"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="search"
              onKeyDown={(e) => {
                if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                // The answers are already there, so on a phone the keyboard gets out of their way.
                e.preventDefault();
                if (window.matchMedia("(pointer: coarse)").matches) e.currentTarget.blur();
              }}
            />
            {typed && (
              <button
                type="button"
                onClick={(e) => {
                  search("");
                  e.currentTarget.parentElement?.querySelector("textarea")?.focus();
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
      <Count query={query} find={reader?.find} failed={failed} />

      <div ref={list} className="fs-list">
        {query ? (
          reader ? (
            <Results query={query} find={reader.find} anyway={anyway} onAnyway={() => setAnyway(true)}
              // Their answer goes in the box, where they can read it. The two buttons are gone, so the heading takes the keyboard.
              onPick={(next) => {
                search(next);
                setAnyway(true);
              }}
            />
          ) : (
            <Waiting query={query} says={failed ? NOT_HERE : "Searching…"} />
          )
        ) : (
          <div className="fs-wrap fs-columns">
            <section aria-labelledby="cuts">
              <h2 id="cuts">
                <BrandName name={CAB} /> items, and the episodes they’re in
              </h2>
              <Rows items={CUTS} />
            </section>
            <section aria-labelledby="brands">
              <h2 id="brands">Brands</h2>
              <Rows items={BRANDS} />
            </section>
          </div>
        )}
      </div>
    </>
  );
}
