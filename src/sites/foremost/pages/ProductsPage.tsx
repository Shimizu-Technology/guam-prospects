import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router";
import { Patch, Spot, type SpotShape } from "../art/art";
import { Cutout } from "../art/LazyCutout";
import { GROUPS, packLine, PRODUCTS, type Group, type Product } from "../data";
import { firstOf, searchProducts, sideOf, type Found } from "../find";
import { aboutPlace, contactsFor, ISLANDS, tel, whole, type Island, type Side } from "../places";
import { pickPlace, useAsk, useKeep, usePlace } from "../useAsk";

const SHAPES: SpotShape[] = ["shoulder", "cheek", "knee"];

function Shelf({ items }: { items: Product[] }) {
  const ask = useAsk();
  return (
    <ul className="shelf" data-shelf={items[0]?.group}>
      {items.map((p, i) => (
        <li key={p.id} className={p.lead ? "shelf-lead" : undefined}>
          <button type="button" onClick={() => ask(p.id)}>
            <span className="shelf-art">
              <Spot shape={SHAPES[i % SHAPES.length] ?? "cheek"} flip={i % 2 === 1} />
              {p.cut && <Cutout name={p.cut} tint={p.tint} alt="" style={{ height: `${p.tall}%` }} />}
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

function Rows({ items, thumbs = false }: { items: Product[]; thumbs?: boolean }) {
  const ask = useAsk();
  return (
    <ul className="rows">
      {items.map((p) => (
        <li key={p.id}>
          <button type="button" onClick={() => ask(p.id)}>
            <span className="rows-text">
              <strong>{thumbs ? (p.full ?? p.name) : p.name}</strong>
              <span>{packLine(p)}</span>
            </span>
            {thumbs && p.cut && <Cutout name={p.cut} tint={p.tint} alt="" className="rows-cut" />}
            <span className="ask">Ask</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Brands with no published items or sizes: only names, and the note above says what a tap does. */
function Names({ items }: { items: Product[] }) {
  const ask = useAsk();
  return (
    <ul className="tap">
      {items.map((p) => (
        <li key={p.id}>
          <button type="button" onClick={() => ask(p.id)}>
            {p.name}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The office for the place they picked, by name, with its number. The same one the inquiry names. */
function GoesTo({ place, side }: { place?: Island; side: Side }) {
  return contactsFor(place, side).map((c, i) => (
    <Fragment key={c.phone}>
      {i > 0 && " or "}
      {whole(c.label)}, <a href={tel(c.phone)}>{whole(c.phone)}</a>
      {c.letters && ` (${whole(c.letters)})`}
    </Fragment>
  ));
}

function Section({ group, items, children }: { group: Group; items: Product[]; children?: ReactNode }) {
  const packs = items.filter((p) => p.cut);
  const names = group.id === "more" ? items : group.id === "dairy" ? items.filter((p) => !p.cut) : [];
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
      {packs.length > 0 && <Shelf items={packs} />}
      {group.id === "dairy" && names.length > 0 && <p className="grp-also">We also carry two dairy brands. Tap one to ask which items we bring in.</p>}
      {names.length > 0 && <Names items={names} />}
      {packs.length === 0 && names.length === 0 && <Rows items={items} />}
    </section>
  );
}

const ASK_FOR = { form: "Ask how it’s packed:", size: "Ask about sizes:", count: "Ask how many come in a case:" };
const matches = (n: number) => `${n} ${n === 1 ? "match" : "matches"}`;
const short = (text: string, most = 28) => (text.length > most ? `${text.slice(0, most).trimEnd()}…` : text);
const listed = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? ""));

/** The line above the rows. It never repeats a whole sentence back. */
function headline(f: Found): string {
  if (f.kind === "rival" || f.kind === "sister") return `No “${f.brand}” on this list.`;
  if (f.kind === "close") return "No exact match. The closest we list:";
  if (f.kind === "ask") return f.say ?? ASK_FOR[f.askFor ?? "size"];
  return f.kind === "flavor" && f.say ? f.say : matches(f.items.length);
}
/** The brand’s own say, or what else to know about these rows. */
const aside = (f: Found) => (f.kind === "sister" ? `It’s a Coca-Cola brand, so ask us if we can bring it in. ${f.say}` : f.kind === "flavor" || f.kind === "ask" ? undefined : f.say);

function Results({ found: f, typed, place, onAll }: { found: Found; typed: string; place?: Island; onAll: () => void }) {
  const ask = useAsk();
  const wordy = f.sentence || f.subject.length > 40;
  const askThis = (
    <button type="button" className="btn-red" onClick={() => ask(`find:${typed}`)}>
      {wordy ? "Ask your question" : `Ask about “${short(f.subject)}”`}
    </button>
  );

  if (f.kind === "place") {
    const one = f.places.length === 1 ? f.places[0] : undefined;
    return (
      <div className="none">
        <h2>{listed(f.places.length === ISLANDS.length ? ["Micronesia"] : f.places.map((p) => p.name))}</h2>
        <p>{one ? aboutPlace(one) : f.places.length === ISLANDS.length ? "We supply ten places. Pick yours to ask about ordering." : "We supply all of these. Pick yours to ask about ordering."}</p>
        {one ? (
          <>
            <p>
              <GoesTo place={one} side="both" />
            </p>
            <p className="btns">
              <button type="button" className="btn-red" onClick={() => ask(`island:${one.id}`)}>
                Ask about ordering
              </button>
            </p>
          </>
        ) : (
          <ul className="tap">
            {f.places.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => ask(`island:${p.id}`)}>
                  {p.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }
  if (f.items.length + f.ask.length + f.close.length === 0) {
    return (
      <div className="none">
        <h2>{!wordy ? `No match for “${f.subject}”.` : f.say ? "Ask us about that." : "We couldn’t match that wording."}</h2>
        <p>{f.say ?? (wordy ? "Try a product name, like milk or Sprite, or send us the question as you typed it." : "The list isn’t everything. Ask us and we’ll tell you if we carry it.")}</p>
        <p className="btns">
          {askThis}
          <button type="button" className="btn-line" onClick={onAll}>
            See the whole list
          </button>
        </p>
        <Spot shape="cheek" />
      </div>
    );
  }
  const note = aside(f);
  const more = f.kind !== "ask" && f.ask.length > 0;
  return (
    <div className="hits">
      {note && <p className="hits-say">{note}</p>}
      {f.kind === "sister" && <div className="btns">{askThis}</div>}
      {f.items.length > 0 && <Rows items={f.items} thumbs />}
      {f.close.length > 0 && (
        <>
          {f.items.length > 0 && <p className="hits-also">Also close:</p>}
          <Rows items={f.close} thumbs />
        </>
      )}
      {f.ask.length > 0 && (
        <>
          {more && <h2 className="hits-also">{ASK_FOR[f.askFor ?? "size"]}</h2>}
          <Rows items={f.ask} thumbs />
        </>
      )}
      {f.kind !== "sister" && (
        <p>
          {f.kind === "match" || f.kind === "flavor" ? "Don’t see a size or flavor?" : "Not what you need?"}{" "}
          <button type="button" onClick={() => ask(`find:${typed}`)}>
            {wordy ? "Ask your question" : `Ask about “${short(f.subject)}”`}
          </button>
        </p>
      )}
      <p>
        Questions go to <GoesTo place={(f.places.length === 1 ? f.places[0] : undefined) ?? place} side={sideOf(f)} />.
      </p>
    </div>
  );
}

const HALVES = [
  { side: "foremost", id: "foremost", title: "Foremost" },
  { side: "coke", id: "coca-cola", title: "Coca-Cola" },
] as const;

/** Links inside the site, and Back, are the shell's to place. */
let landed = false;

export function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const { pathname, key: visit, state } = useLocation();
  const keep = useKeep();
  const place = usePlace();
  const start = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const fromUrl = params.get("q") ?? "";
  // The box keeps its own text, so the cursor stays put while the address catches up.
  const [q, setQ] = useState(fromUrl);
  const [seen, setSeen] = useState(visit);
  if (seen !== visit) {
    setSeen(visit);
    // Came from a link or the Back button, not from this page's own controls.
    if (!(state as { own?: boolean } | null)?.own) setQ(fromUrl);
  }
  const typed = q.trim();
  const show = GROUPS.find((g) => g.id === params.get("show"))?.id ?? null;
  const found = typed ? searchProducts(typed) : null;

  function change(edit: (next: URLSearchParams) => void) {
    // Read the live address: params can be one render behind when typing or tapping fast.
    const next = new URLSearchParams(window.location.search);
    edit(next);
    setParams(next, { replace: true, state: { own: true } });
  }
  function set(name: "q" | "show", value: string) {
    if (name === "q") setQ(value);
    change((next) => (value ? next.set(name, value) : next.delete(name)));
  }

  // Changing the search or filter from halfway down starts the new list at its top.
  const last = useRef(`${typed}|${show}`);
  useEffect(() => {
    const now = `${typed}|${show}`;
    if (last.current === now) return;
    last.current = now;
    if (window.location.hash) return;
    const top = (start.current?.getBoundingClientRect().top ?? 0) + window.scrollY;
    if (window.scrollY > top) window.scrollTo({ top, behavior: "instant" });
  }, [typed, show]);

  // Opened straight at /products#coca-cola: go there, and again once the type is in and the heights are final.
  useEffect(() => {
    const kind = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
    const id = window.location.hash.slice(1);
    if (landed || window.history.state?.idx > 0 || kind !== "navigate" || !HALVES.some((h) => h.id === id)) return;
    landed = true;
    let moved = false;
    const stop = () => (moved = true);
    const go = () => !moved && document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
    const events = ["wheel", "touchstart", "keydown"] as const;
    events.forEach((name) => window.addEventListener(name, stop, { once: true, passive: true }));
    go();
    void document.fonts.ready.then(() => requestAnimationFrame(go));
    // Safari can put the page back at the top as it finishes loading.
    const later = [100, 400, 900].map((wait) => window.setTimeout(go, wait));
    return () => {
      stop();
      later.forEach((timer) => window.clearTimeout(timer));
      events.forEach((name) => window.removeEventListener(name, stop));
    };
  }, []);

  // The bar turns black as its lower edge meets the Coca-Cola half.
  const [dark, setDark] = useState(false);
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

  const halves = HALVES.map((h) => {
    const groups = GROUPS.filter((g) => g.side === h.side);
    return { ...h, groups, shown: groups.filter((g) => !show || g.id === show) };
  }).filter((h) => h.shown.length > 0);

  return (
    <div className="products" data-searching={found ? "" : undefined}>
      <div className="find">
        <h1>What we supply</h1>
        <p>Find a product, tap it, and ask us about it.</p>
      </div>
      <div ref={start} />
      <div ref={bar} className={dark ? "bar on-dark" : "bar"} data-dark={dark ? "" : undefined}>
        <div className="bar-in">
          <div className="find-box">
            <Search size={22} aria-hidden="true" />
            <input ref={input} type="search" aria-label="Search products" placeholder="Try milk, Sprite or 5 gal" value={q} onChange={(e) => set("q", e.target.value)} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" />
            {q && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  set("q", "");
                  input.current?.focus();
                }}
              >
                <X size={22} aria-hidden="true" />
              </button>
            )}
          </div>
          {!found && (
            <nav className="jump" aria-label="Jump to">
              {HALVES.map((h) => (
                <Link key={h.id} to={keep(`${pathname}#${h.id}`)} replace aria-current={(show ? halves[0]?.id === h.id : dark === (h.side === "coke")) ? "true" : undefined}>
                  {h.title}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </div>
      {place && (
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
      <p className="count" role="status" data-plain={found && firstOf(found) && found.kind !== "place" ? undefined : ""}>
        {!found ? "" : found.kind === "place" ? "Places we supply" : firstOf(found) ? headline(found) : "No matches"}
      </p>
      {found ? (
        <Results
          found={found}
          typed={typed}
          place={place}
          onAll={() => {
            setQ("");
            change((next) => ["q", "show"].forEach((name) => next.delete(name)));
          }}
        />
      ) : (
        halves.map((h) => (
          <div key={h.id} id={h.id} ref={h.side === "coke" ? half : undefined} className={`side side-${h.side}${h.side === "coke" ? " on-dark" : ""}`}>
            <div className="side-head">
              <h2>{h.title}</h2>
              <div className="chips" role="group" aria-label={`Show only, ${h.title}`}>
                <button type="button" aria-pressed={!show} onClick={() => set("show", "")}>
                  All
                </button>
                {h.groups.map((g) => (
                  <button key={g.id} type="button" aria-pressed={show === g.id} onClick={() => set("show", g.id)}>
                    {g.short}
                  </button>
                ))}
              </div>
              {h.side === "coke" && (
                <p>
                  Questions about these go to <GoesTo place={place} side="coke" />.
                </p>
              )}
            </div>
            {h.shown.map((group) => (
              <Section key={group.id} group={group} items={PRODUCTS.filter((p) => p.group === group.id)}>
                {group.id === "water" && (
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
