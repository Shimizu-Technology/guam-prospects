import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { Link, useLocation, useNavigate, useNavigationType, useSearchParams } from "react-router";
import { Patch, Spot, type SpotShape } from "../art/art";
import { Cutout } from "../art/LazyCutout";
import { GROUPS, packLine, PRODUCTS, type Group, type Product } from "../data";
import { CANT_TELL, firstOf, MISREAD, NOT_LISTED, searchProducts, sideOf, WE_SUPPLY, type Found } from "../find";
import { aboutPlace, contactsFor, GUAM, ISLANDS, listed, SAIPAN, SLUG, tel, WHO, whole, type Island, type Office as OfficeAddress, type Side } from "../places";
import { dropWaiting, pickPlace, sendNow, sendSoon, useAsk, useKeep, usePlace } from "../useAsk";

const SHAPES: SpotShape[] = ["shoulder", "cheek", "knee"];

function Shelf({ items }: { items: Product[] }) {
  const ask = useAsk();
  return (
    <ul className="shelf" data-shelf={items[0]?.group}>
      {items.map((p, i) => (
        <li key={p.id} className={p.lead ? "shelf-lead" : undefined}>
          <button type="button" onClick={() => ask(p.id)}>
            <span className="shelf-art">
              <Spot shape={p.lead ? "cheek" : (SHAPES[i % SHAPES.length] ?? "cheek")} flip={i % 2 === 1} />
              {p.cut && <Cutout now={p.group === "milk"} name={p.cut} tint={p.tint} alt="" style={{ height: `${p.tall}%` }} />}
            </span>
            <strong>{p.name}</strong>
            <span className="shelf-pack">{p.flavors ? `${p.flavors}. ${p.pack}` : p.pack}</span>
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

/** The office to suggest for the place they picked or named, the same one the inquiry shows. Without a place, only whose products these are. */
function Office({ place, side, about = "Questions about these are" }: { place?: Island | Island[]; side: Side; about?: string }) {
  const offices = contactsFor(place, side);
  if (offices.length === 0) return `${about} for ${whole(WHO[side])}. Pick your place when you ask, and we’ll suggest an office.`;
  const list = offices.map((c, i) => (
    <Fragment key={c.phone}>
      {i > 0 ? ` or ${c.office}` : whole(c.label)}, <a href={tel(c.phone)}>{whole(c.phone)}</a>
      {c.letters && ` (${whole(c.letters)})`}
    </Fragment>
  ));
  return (
    <>
      Suggested office{offices.length > 1 && "s"}: {list}.
    </>
  );
}
/** Coca-Cola sizes come from past orders. */
const SUPPLIED = "These sizes have been supplied before. Ask which are available now.";
const ordered = (p: Product) => (p.group === "fountain" || p.group === "packaged") && /\d/.test(p.pack);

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

const NOTHING = "We couldn’t match that wording. Ask us.";
const CLOSEST = "These come closest. Your question goes as you typed it.";

/** What stands above the results, on the page and for a screen reader. It says what a name says or what they left out, never what's in an item. */
function headline(f: Found): string {
  if (f.kind === "place") return listed(f.places.length === ISLANDS.length ? ["Micronesia"] : f.places.map((p) => p.name));
  if (f.items.length > 0) return f.items.length === 1 ? "1 item" : `${f.items.length} items`;
  // One line stands over the rows. When we can't tell, that's the one.
  if (f.close.length > 0) return f.head ?? (f.say === CANT_TELL ? CANT_TELL : CLOSEST);
  if (f.held) return MISREAD;
  if (f.offices) return "Our offices";
  if (f.cow) return "Chamoorita";
  if (f.say && NOT_LISTED.test(f.say)) return f.say;
  return f.kind === "service" ? "Ask us about that." : f.say === CANT_TELL || f.gone.length > 0 ? CANT_TELL : NOTHING;
}

function Address({ office }: { office: OfficeAddress }) {
  return (
    <p>
      {office.town}: {office.address.join(", ")}
      <br />
      <a href={tel(office.phone)}>{whole(office.phone)}</a> ({whole(office.letters)})
    </p>
  );
}

function Results({ found: f, typed, place, onAll, onShow }: { found: Found; typed: string; place?: Island; onAll: () => void; onShow: () => void }) {
  const ask = useAsk();
  const cow = useKeep()(`/${SLUG}/chamoorita`);
  const { parts, missing } = f.held ?? f;
  const several = parts.length + missing.length > 1;
  const askThis = (
    <button type="button" className="btn-red" onClick={() => ask(`find:${typed}`)}>
      {several ? "Ask about this whole request" : "Ask a question"}
    </button>
  );

  if (f.kind === "place") {
    const one = f.places.length === 1 ? f.places[0] : undefined;
    return (
      <div className="none">
        <h2>{headline(f)}</h2>
        <p>{one ? aboutPlace(one) : f.places.length === ISLANDS.length ? "We supply ten places. Pick yours to ask about ordering." : "We supply all of these. Pick yours to ask about ordering."}</p>
        {one ? (
          <>
            {one.id === "guam" || one.id === "saipan" ? (
              <Address office={one.id === "guam" ? GUAM : SAIPAN} />
            ) : (
              <p>
                <Office place={one} side="both" />
              </p>
            )}
            <p className="btns">
              <button type="button" className="btn-red" onClick={() => ask(`island:${one.id}`)}>
                Ask a question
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
  if (!firstOf(f)) {
    return (
      <div className="none">
        <h2>{headline(f)}</h2>
        {f.say && f.say !== CANT_TELL && !f.held && <p>{NOT_LISTED.test(f.say) ? WE_SUPPLY : f.say}</p>}
        {f.cow ? (
          <p>
            She’s the Foremost cow. <Link to={cow}>Read how she got her name</Link>.
          </p>
        ) : f.offices ? (
          [GUAM, SAIPAN].map((office) => <Address key={office.town} office={office} />)
        ) : (
          <p>
            <Office place={f.places.length > 0 ? f.places : place} side={sideOf(f) ?? "both"} about="Your question is" />
          </p>
        )}
        <p className="btns">
          {askThis}
          <button type="button" className="btn-line" onClick={f.held ? onShow : onAll}>
            {f.held ? "Show what we matched" : "See the whole list"}
          </button>
        </p>
        <Spot shape="cheek" />
      </div>
    );
  }
  // When nothing is all of it, asking comes before the rows.
  const onlyClose = f.items.length === 0;
  return (
    <div className="hits">
      {(f.sister || (f.say && f.say !== CANT_TELL)) && (
        <p className="hits-say">
          {f.sister && `We don’t list ${f.sister}. Ask us about it.`} {f.say !== CANT_TELL && f.say}
        </p>
      )}
      {f.missing.length > 0 && <p className="hits-say">Also in your question: {f.missing.join(", ")}.</p>}
      {(onlyClose || several) && <div className="btns">{askThis}</div>}
      {f.items.length > 0 && <Rows items={f.items} thumbs />}
      {f.close.length > 0 && (
        <>
          {f.items.length > 0 && <h2 className="hits-also">Ask us about these</h2>}
          <Rows items={f.close} thumbs />
        </>
      )}
      {[...f.items, ...f.close].some(ordered) && <p>{SUPPLIED}</p>}
      {!onlyClose && !several && (
        <p>
          Not what you need?{" "}
          <button type="button" onClick={() => ask(`find:${typed}`)}>
            Ask a question
          </button>
        </p>
      )}
      <p>
        <Office place={f.places.length > 0 ? f.places : place} side={sideOf(f) ?? "both"} />
      </p>
    </div>
  );
}

const HALVES = [
  { side: "foremost", id: "foremost", title: "Foremost" },
  { side: "coke", id: "coca-cola", title: "Coca-Cola" },
] as const;

export function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const { pathname, key: visit, state } = useLocation();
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
  const [seen, setSeen] = useState(visit);
  if (seen !== visit) {
    setSeen(visit);
    // Came from a link or the Back button, not from this page's own controls.
    if (moved === "POP" || !(state as { own?: boolean } | null)?.own) setQ(fromUrl);
  }
  const typed = q.trim();
  const show = GROUPS.find((g) => g.id === params.get("show"))?.id ?? null;
  const answer = typed ? searchProducts(typed) : null;
  // A sentence we may have misread shows no item until they ask to see what matched. A new search closes it again.
  const [opened, setOpened] = useState<string | null>(null);
  const count = useRef<HTMLParagraphElement>(null);
  const found = answer?.held && opened === typed ? answer.held : answer;
  /** The search names another place, and that's the one its question will say. */
  const elsewhere = found && (found.far || (found.places.length > 0 && !(found.places.length === 1 && found.places[0]?.id === place?.id)));

  function change(edit: (next: URLSearchParams) => void) {
    // Read the live address: params can be one render behind when typing or tapping fast.
    const next = new URLSearchParams(window.location.search);
    edit(next);
    setParams(next, { replace: true, state: { ...(state as object | null), own: true } });
  }
  function set(value: string) {
    setQ(value);
    setOpened(null);
    sendSoon(() => change((next) => (value ? next.set("q", value) : next.delete("q"))));
  }
  /** The first filter is a step of its own, so Back returns to the whole list and Forward brings the filter back. */
  function filter(id: string) {
    const stepped = (state as { stepped?: boolean } | null)?.stepped === true;
    if (!id && show && stepped) return navigate(-1);
    const next = new URLSearchParams(window.location.search);
    if (id) next.set("show", id);
    else next.delete("show");
    setParams(next, { replace: Boolean(show), state: { own: true, stepped: show ? stepped : Boolean(id) }, preventScrollReset: true });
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
    };
  }, []);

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
          <div className="find-box" role="search" aria-label="Find a product">
            <Search size={22} aria-hidden="true" />
            <textarea
              ref={input}
              rows={Math.min(5, q.split("\n").length)}
              aria-label="Search products"
              placeholder="Try milk, Sprite or 5 gal"
              value={q}
              onChange={(e) => set(e.target.value)}
              onKeyDown={(e) => {
                // Enter searches. Shift and Enter starts a line, for a pasted or typed order.
                if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                e.preventDefault();
                sendNow();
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
      <p ref={count} tabIndex={-1} className="count" role="status" data-plain={found && firstOf(found) && found.kind !== "place" ? undefined : ""}>
        {found && headline(found)}
      </p>
      {found ? (
        <Results
          found={found}
          typed={typed}
          place={found.far ? undefined : place}
          onShow={() => {
            setOpened(typed);
            count.current?.focus({ preventScroll: true });
          }}
          onAll={() => {
            setQ("");
            dropWaiting();
            change((next) => ["q", "show"].forEach((name) => next.delete(name)));
          }}
        />
      ) : (
        halves.map((h) => (
          <div key={h.id} id={h.id} ref={h.side === "coke" ? half : undefined} className={`side side-${h.side}${h.side === "coke" ? " on-dark" : ""}`}>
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
              {h.side === "coke" && (
                <p>
                  <Office place={place} side="coke" />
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
