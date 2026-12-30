import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { Link, useLocation, useNavigate, useNavigationType, useSearchParams } from "react-router";
import { warmPhotos } from "../../../kit/warmPhotos";
import { Patch, Spot, type SpotShape } from "../art/art";
import { Drink, Drinks } from "../art/Drinks";
import { Cutout } from "../art/LazyCutout";
import { hasPack, PACK_PHOTOS } from "../art/packs";
import { brandOf, GROUPS, PRODUCTS, type Group, type Product } from "../data";
import { SLUG, whole } from "../places";
import { dropWaiting, pickPlace, sendNow, sendSoon, useAsk, useKeep, usePlace } from "../useAsk";
import { Brand, Named, Office } from "./Rows";
import { KEEP_GOING, retrySearch, useSearch } from "./search";

const SHAPES: SpotShape[] = ["shoulder", "cheek", "knee"];

function Shelf({ items, id }: { items: Product[]; id?: string }) {
  const ask = useAsk();
  return (
    <ul className="shelf" id={id} data-shelf={items[0]?.group}>
      {items.map((p, i) => (
        <li key={p.id} className={p.lead ? "shelf-lead" : undefined}>
          <button type="button" onClick={() => ask(p.id)}>
            <span className="shelf-art">
              <Spot shape={p.lead ? "cheek" : (SHAPES[i % SHAPES.length] ?? "cheek")} flip={i % 2 === 1} />
              {p.cut && <Cutout now={p.group === "milk"} name={p.cut} tint={p.tint} alt="" style={{ height: `${p.tall}%` }} />}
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

/** Brands with no published items or sizes: only names, and the note above says what a tap does. */
function Names({ items, id }: { items: Product[]; id?: string }) {
  const ask = useAsk();
  return (
    <ul className="tap" id={id}>
      {items.map((p) => (
        <li key={p.id}>
          <button type="button" onClick={() => ask(p.id)}>
            <Brand item={p} />
            <span>{p.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The cans and bottles as they are, side by side at one scale. */
function Fridge({ items }: { items: Product[] }) {
  const ask = useAsk();
  return (
    <Drinks>
      {items.map((p) => (
        <li key={p.id}>
          <button type="button" onClick={() => ask(p.id)}>
            <Drink id={p.id} />
            <strong>{p.name}</strong>
            <span className="shelf-pack">{p.pack}</span>
            <span className="ask">Ask</span>
          </button>
        </li>
      ))}
    </Drinks>
  );
}

/** On a phone the longest lists show five until they're tapped. The search and the list's own filter show all of it. */
function FirstFive({ id, label, open, children }: { id: string; label: string; open: boolean; children: ReactNode }) {
  const [tapped, setTapped] = useState(false);
  const shown = open || tapped;
  return (
    <div className="first-five" data-list={id} data-closed={shown ? undefined : ""}>
      {children}
      {!open && (
        <button type="button" className="btn-line" aria-expanded={shown} aria-controls={id} onClick={() => setTapped(!tapped)}>
          {shown ? "Show fewer" : label}
        </button>
      )}
    </div>
  );
}

function Section({ group, items, open = false, children }: { group: Group; items: Product[]; open?: boolean; children?: ReactNode }) {
  const packs = items.filter((p) => p.cut);
  const drinks = items.filter((p) => hasPack(p.id));
  const rest = drinks.length > 0 ? items.filter((p) => !hasPack(p.id)) : items;
  // The ones with a picture stand first, so the names under them line up.
  const names = group.id === "more" ? [...items.filter(brandOf), ...items.filter((p) => !brandOf(p))] : group.id === "dairy" ? items.filter((p) => !p.cut) : [];
  return (
    <section className="grp" aria-labelledby={`g-${group.id}`}>
      <div className="grp-head">
        <h3 id={`g-${group.id}`}>
          <Patch name={group.id} hug>
            {group.title}
          </Patch>
        </h3>
        {(group.note || children) && (
          <p>
            {group.note} {children}
          </p>
        )}
      </div>
      {drinks.length > 0 && <Fridge items={drinks} />}
      {packs.length > 0 &&
        (group.id === "dairy" ? (
          <FirstFive id="shakes" label={`Show all ${packs.length} flavors`} open={open}>
            <Shelf items={packs} id="shakes" />
          </FirstFive>
        ) : (
          <Shelf items={packs} />
        ))}
      {packs.length > 0 && group.id !== "dairy" && packs.length < items.length && <Named items={items.filter((p) => !p.cut)} />}
      {group.id === "dairy" && names.length > 0 && <p className="grp-also">We also carry two dairy brands. Tap one to ask which items we bring in.</p>}
      {names.length > 0 &&
        (group.id === "more" ? (
          <FirstFive id="more-names" label={`Show all ${names.length}`} open={open}>
            <Names items={names} id="more-names" />
          </FirstFive>
        ) : (
          <Names items={names} />
        ))}
      {packs.length === 0 &&
        names.length === 0 &&
        (group.id === "fountain" ? (
          <FirstFive id="fountain-names" label={`Show all ${items.length}`} open={open}>
            <Named items={items} id="fountain-names" />
          </FirstFive>
        ) : (
          rest.length > 0 && <Named items={rest} />
        ))}
    </section>
  );
}

/** On a phone the filters are one row that scrolls sideways, and the chosen one is brought into it. */
function showChosen(row: HTMLElement) {
  const chosen = row.querySelector<HTMLElement>("[aria-pressed='true']");
  if (!chosen) return;
  // One that's all in view stays under the finger, so the row never moves between two quick taps.
  const left = chosen.offsetLeft - row.scrollLeft;
  if (left >= 0 && left + chosen.offsetWidth <= row.clientWidth) return;
  row.scrollLeft = chosen.offsetLeft - (row.clientWidth - chosen.offsetWidth) / 2;
}
const HALVES = [
  { side: "foremost", id: "foremost", title: "Foremost" },
  { side: "coke", id: "coca-cola", title: "Coca-Cola" },
] as const;

type Side = (typeof HALVES)[number]["side"];
const sideOf = (id: string | null) => HALVES.find((h) => h.id === id)?.side;

/** A phone shows one half at a time, behind two tabs. A wider screen has room for both, one under the other. */
const PHONE = "(max-width: 639px)";
const onPhone = (tell: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener("change", tell);
  return () => query.removeEventListener("change", tell);
};
const usePhone = () => useSyncExternalStore(onPhone, () => window.matchMedia(PHONE).matches);

export function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const { pathname, hash, key: visit, state } = useLocation();
  const navigate = useNavigate();
  const moved = useNavigationType();
  const keep = useKeep();
  const place = usePlace();
  const start = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const fromUrl = params.get("q") ?? "";
  // The box keeps its own text, so the cursor stays put while the address catches up.
  const [q, setQ] = useState(fromUrl);
  // What they typed, once they've stopped or pressed Enter. Until then nothing says a search failed.
  const [settled, setSettled] = useState(fromUrl.trim());
  const stops = useRef(0);
  const show = GROUPS.find((g) => g.id === params.get("show"))?.id ?? null;
  /** The half the address asks for: by a filter, a link to it, or the tab they left open. */
  const asked = GROUPS.find((g) => g.id === show)?.side ?? sideOf(hash.slice(1)) ?? sideOf(params.get("half"));
  const phone = usePhone();
  const [tab, setTab] = useState<Side>(asked ?? "foremost");
  const [seen, setSeen] = useState(visit);
  if (seen !== visit) {
    setSeen(visit);
    if (asked) setTab(asked);
    // Came from a link or the Back button, not from this page's own controls.
    if (moved === "POP" || !(state as { own?: boolean } | null)?.own) {
      setQ(fromUrl);
      setSettled(fromUrl.trim());
    }
  }
  const typed = q.trim();
  /** What they said no to stays out of the whole list, whatever filter they tap, until they clear it. */
  const without = params.get("no") ?? "";
  const { search, failed } = useSearch(typed !== "" || without !== "");
  const off = !typed && without && search ? search.refusedIn(without) : undefined;
  const typing = typed !== settled;
  const answer = typed && search ? (typing ? search.whileTyping(typed) : search.onceTyped(typed)) : null;
  // A sentence we may have misread shows no item until they ask to see what matched. A new search closes it again.
  const [opened, setOpened] = useState<string | null>(null);
  const count = useRef<HTMLParagraphElement>(null);
  const found = answer?.held && opened === typed ? answer.held : answer;
  /** The search names another place, and that's the one its question will say. */
  const elsewhere = found && (found.far || (found.places.length > 0 && !(found.places.length === 1 && found.places[0]?.id === place?.id)));

  function change(edit: (next: URLSearchParams) => void) {
    // Read the live address: params can be one render behind when typing or tapping fast.
    const next = new URLSearchParams(window.location.search);
    // The address loses its #coca-cola here, so the open tab goes on in words.
    const linked = HALVES.find((h) => `#${h.id}` === window.location.hash);
    if (phone && linked) next.set("half", linked.id);
    edit(next);
    setParams(next, { replace: true, state: { ...(state as object | null), own: true } });
  }
  function set(value: string, pasted = false) {
    setQ(value);
    setOpened(null);
    window.clearTimeout(stops.current);
    if (pasted) setSettled(value.trim());
    else stops.current = window.setTimeout(() => setSettled(value.trim()), 800);
    sendSoon(() =>
      change((next) => {
        next.delete("first");
        if (value) next.set("q", value);
        else next.delete("q");
      }),
    );
  }
  /** The first filter is a step of its own, so Back returns to the whole list and Forward brings the filter back. */
  function filter(id: string) {
    // Already showing it: a step in the history that changes nothing would only take an extra Back.
    if (id === (new URLSearchParams(window.location.search).get("show") ?? "")) return;
    const stepped = (state as { stepped?: boolean } | null)?.stepped === true;
    if (!id && show && stepped) return navigate(-1);
    const next = new URLSearchParams(window.location.search);
    if (id) next.set("show", id);
    else next.delete("show");
    setParams(next, { replace: Boolean(show), state: { own: true, stepped: show ? stepped : Boolean(id) }, preventScrollReset: true });
  }
  /** The other half, in the same place. The filter belonged to the one they left. */
  function turn(h: (typeof HALVES)[number]) {
    if (tab === h.side) return;
    setTab(h.side);
    change((next) => {
      next.delete("show");
      next.set("half", h.id);
    });
  }
  // A search still on its way to the address belongs to the page they just left.
  useEffect(() => {
    if (moved === "POP") dropWaiting();
  }, [visit, moved]);
  // Any tap or Enter counts as done typing, so what it opens has every letter.
  useEffect(() => {
    document.addEventListener("click", sendNow, true);
    return () => {
      document.removeEventListener("click", sendNow, true);
      dropWaiting();
      window.clearTimeout(stops.current);
    };
  }, []);

  // A pasted order makes the bar taller, and what has the keyboard's focus still stops under it.
  useEffect(() => {
    const own = bar.current;
    if (!own) return;
    const root = document.documentElement;
    const watch = new ResizeObserver(() => root.style.setProperty("scroll-padding-top", `${Math.ceil(own.offsetHeight) + 14}px`));
    watch.observe(own);
    // Safari sometimes stops a row under the bar when tabbing backwards.
    const uncover = (e: FocusEvent) => {
      const to = e.target as HTMLElement;
      if (own.contains(to) || !to.matches(":focus-visible")) return;
      requestAnimationFrame(() => {
        const hidden = own.getBoundingClientRect().bottom - to.getBoundingClientRect().top;
        if (hidden > 0 && own.getBoundingClientRect().top <= 0) window.scrollBy({ top: -hidden - 8, behavior: "instant" });
      });
    };
    document.addEventListener("focusin", uncover);
    return () => {
      watch.disconnect();
      document.removeEventListener("focusin", uncover);
      root.style.removeProperty("scroll-padding-top");
    };
  }, []);

  useEffect(() => document.querySelectorAll<HTMLElement>(".chips").forEach(showChosen), [show, typed]);

  // The other tab's first pictures are there before it's tapped.
  useEffect(() => {
    if (!phone) return;
    return warmPhotos(SLUG, tab === "coke" ? PRODUCTS.flatMap((p) => (p.group === "milk" && p.cut ? [{ name: p.cut, sizes: "150px" }] : [])) : PACK_PHOTOS);
  }, [phone, tab]);

  // Changing the search, the filter or the tab from halfway down starts the new list at its top.
  const list = `${typed}|${show}|${phone ? tab : ""}`;
  const last = useRef(list);
  useEffect(() => {
    if (last.current === list) return;
    last.current = list;
    if (window.location.hash && !phone) return;
    const top = (start.current?.getBoundingClientRect().top ?? 0) + window.scrollY;
    if (window.scrollY > top) window.scrollTo({ top, behavior: "instant" });
  }, [list, phone]);

  // The bar turns black as its lower edge meets the Coca-Cola half, or with its tab.
  const [met, setDark] = useState(false);
  const half = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const look = () => setDark(Boolean(half.current && bar.current && half.current.getBoundingClientRect().top <= bar.current.getBoundingClientRect().bottom));
    look();
    window.addEventListener("scroll", look, { passive: true });
    window.addEventListener("resize", look);
    return () => {
      window.removeEventListener("scroll", look);
      window.removeEventListener("resize", look);
    };
  }, [typed, show]);

  const dark = phone ? tab === "coke" && !typed : met;

  // A company whose every item they said no to has nowhere to jump to.
  const sells = (h: (typeof HALVES)[number]) => !off || PRODUCTS.some((p) => !off.has(p) && GROUPS.some((g) => g.id === p.group && g.side === h.side));
  const halves = HALVES.map((h) => {
    const groups = GROUPS.filter((g) => g.side === h.side);
    return { ...h, groups, shown: groups.filter((g) => (!show || g.id === show) && !(off && PRODUCTS.every((p) => p.group !== g.id || off.has(p)))) };
  }).filter((h) => (phone ? h.side === tab : h.shown.length > 0 || (show && h.groups.some((g) => g.id === show))));

  return (
    <div className="products" data-searching={typed ? "" : undefined}>
      <div className="find">
        <h1>What we supply</h1>
        <p>Tap a product to ask.</p>
      </div>
      <div ref={start} />
      <div ref={bar} className={dark ? "bar on-dark" : "bar"} data-dark={dark ? "" : undefined}>
        <div className="bar-in">
          <div className="find-box" role="search" aria-label="Find a product">
            <Search size={22} aria-hidden="true" />
            <textarea
              ref={input}
              rows={Math.min(5, q.split("\n").length)}
              aria-label="Search products"
              placeholder="Try milk, Sprite or 5 gal"
              value={q}
              onChange={(e) => set(e.target.value, (e.nativeEvent as InputEvent).inputType === "insertFromPaste")}
              onKeyDown={(e) => {
                // Enter searches. Shift and Enter starts a line, for a pasted or typed order.
                if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                e.preventDefault();
                sendNow();
                window.clearTimeout(stops.current);
                setSettled(typed);
                // Puts a phone's keyboard away, so the results show.
                if (window.matchMedia("(pointer: coarse)").matches) e.currentTarget.blur();
              }}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
            />
            {q && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  set("");
                  input.current?.focus();
                }}
              >
                <X size={22} aria-hidden="true" />
              </button>
            )}
          </div>
          {!typed &&
            (phone ? (
              <div className="jump" role="group" aria-label="Whose products">
                {HALVES.map((h) => (
                  <button key={h.id} type="button" aria-pressed={tab === h.side} onClick={() => turn(h)}>
                    {h.title}
                  </button>
                ))}
              </div>
            ) : (
              <nav className="jump" aria-label="Jump to">
                {HALVES.filter(sells).map((h) => (
                  <Link key={h.id} to={keep(`${pathname}${without ? `?no=${encodeURIComponent(without)}` : ""}#${h.id}`)} replace aria-current={(show ? halves[0]?.id === h.id : dark === (h.side === "coke")) ? "true" : undefined}>
                    {h.title}
                  </Link>
                ))}
              </nav>
            ))}
        </div>
      </div>
      {place && !elsewhere && (
        <p className="for">
          Your questions will say <strong>{place.name}</strong>.{" "}
          <button
            type="button"
            onClick={() => {
              pickPlace("");
              change((next) => next.delete("place"));
            }}
          >
            Clear
          </button>
        </p>
      )}
      {!typed && off && off.size > 0 && (
        <p className="for">
          We left out what you said no to in “{without}”.{" "}
          <button
            type="button"
            onClick={() => {
              const next = new URLSearchParams(window.location.search);
              next.delete("no");
              // The step before this one still has the no in it, so All no longer goes back there.
              setParams(next, { replace: true, state: { own: true, stepped: false }, preventScrollReset: true });
            }}
          >
            Clear
          </button>
        </p>
      )}
      <p ref={count} tabIndex={-1} className="count" role="status" data-plain={found && search?.firstOf(found) && found.kind !== "place" ? undefined : ""}>
        {found && search && (typing && !search.firstOf(found) && found.kind === "none" ? KEEP_GOING : search.headline(found))}
      </p>
      {typed && !(found && search) ? (
        <div className="none">
          {failed && (
            <>
              <h2>The search didn’t load.</h2>
              <p>Your words are still in the box.</p>
              <p className="btns">
                <button type="button" className="btn-red" onClick={() => void retrySearch()}>
                  Try again
                </button>
              </p>
            </>
          )}
        </div>
      ) : found && search ? (
        <search.Results
          found={found}
          typed={typed}
          typing={typing}
          place={found.far ? undefined : place}
          first={typed === fromUrl.trim() ? (params.get("first") ?? undefined) : undefined}
          onShow={() => {
            setOpened(typed);
            count.current?.focus({ preventScroll: true });
          }}
          onAll={() => {
            setQ("");
            dropWaiting();
            const refused = search.refusedIn(typed).size > 0;
            change((next) => {
              ["q", "show", "first"].forEach((name) => next.delete(name));
              if (refused) next.set("no", typed);
              else next.delete("no");
            });
          }}
          onSay={(words) => {
            set(words, true);
            sendNow();
            count.current?.focus({ preventScroll: true });
          }}
        />
      ) : without && !off ? (
        <div className="none" />
      ) : (
        halves.map((h) => (
          <div key={h.id} id={phone ? undefined : h.id} ref={h.side === "coke" ? half : undefined} className={`side side-${h.side}${h.side === "coke" ? " on-dark" : ""}`}>
            <div className="side-head">
              <h2>{h.title}</h2>
              <div className="chips" role="group" aria-label={`Show only, ${h.title}`}>
                <button type="button" aria-pressed={!show} onClick={() => filter("")}>
                  All
                </button>
                {h.groups.map((g) => (
                  <button key={g.id} type="button" aria-pressed={show === g.id} onClick={() => filter(g.id)}>
                    {g.short}
                  </button>
                ))}
              </div>
              {/* A phone keeps the room for the cans, until there's an office to suggest. */}
              {h.side === "coke" && (place || !phone) && (
                <p>
                  <Office place={place} side="coke" />
                </p>
              )}
            </div>
            {h.shown.length === 0 && <p className="grp">You said no to these. Clear that above to see them.</p>}
            {h.shown.map((group) => (
              <Section key={group.id} group={group} items={PRODUCTS.filter((p) => p.group === group.id && !off?.has(p))} open={show === group.id}>
                {group.id === "water" && HALVES.every(sells) && (
                  <>
                    Dasani, Smartwater and Topo Chico Sabores are under <Link to={keep(`${pathname}#coca-cola`)}>{whole("Coca-Cola")}</Link>.
                  </>
                )}
              </Section>
            ))}
          </div>
        ))
      )}
    </div>
  );
}
