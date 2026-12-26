import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { answerLine, askItem, askOlder, askThing, mainAsk, useAsk } from "./ask";
import { find } from "./find";
import { fitText } from "./fit";
import { alone, frontWall, gather, stockWall, STRIP, type Arrangement } from "./layout";
import { BRANDS, byId, type Brand, type Posted } from "./names";
import { Pack } from "./Packs";
import { sizeOf } from "./sizes";

const ORDER = BRANDS.map((brand) => brand.id);
const LEDGES = 12;
/** The least a thumb can hit. */
const THUMB = 44;
const PROMPT = "Say the name";

interface Room {
  width: number;
  /** Height of the wall when it's cleared: the first screen, less the header and the counter. */
  height: number;
  /** What a phone keyboard leaves of it. */
  seen: number;
}

const tidy = (text: string) => text.trim().replace(/\s+/g, " ");

/** Whether a short wall was opened to every name, kept while the visitor looks at other pages. */
let opened = false;

export function Stage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const steps: number = (state as { wallSteps?: number } | null)?.wallSteps ?? 0;
  const urlName = params.get("name") ?? "";
  const ask = useAsk();

  const [text, setText] = useState(urlName);
  const written = useRef(urlName);
  const timer = useRef(0);

  const stage = useRef<HTMLElement>(null);
  const region = useRef<HTMLDivElement>(null);
  const sizer = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const wallScroll = useRef(0);

  const [room, setRoom] = useState<Room>(() => ({ width: document.documentElement.clientWidth, height: 560, seen: 560 }));
  const [fieldWidth, setFieldWidth] = useState(320);
  const [answerHeight, setAnswerHeight] = useState(260);
  const [full, setFull] = useState(opened);

  /* ---------- the address bar follows the search, so Back and shared links work ---------- */

  useEffect(() => {
    if (urlName === written.current) return;
    window.clearTimeout(timer.current);
    written.current = urlName;
    setText(urlName);
  }, [urlName]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function write(name: string, newStep: boolean) {
    window.clearTimeout(timer.current);
    if (name === written.current) return;
    const push = newStep || written.current === "";
    written.current = name;
    navigate({ search: name ? `?name=${encodeURIComponent(name)}` : "" }, { replace: !push, state: { wallSteps: push ? steps + 1 : steps }, preventScrollReset: true });
  }

  function type(value: string) {
    setText(value);
    window.clearTimeout(timer.current);
    if (tidy(value) === "") clear();
    else timer.current = window.setTimeout(() => write(tidy(value), false), 400);
  }

  function pick(id: string) {
    // From "hand soap", Lysol means Lysol hand soap.
    const { name: brand } = byId.get(id)!;
    const longer = `${brand} ${found.read || found.text}`;
    const name = brands.length > 1 && found.asked.has(id) && find(longer).asked.has(id) ? longer : brand;
    setText(name);
    write(name, true);
  }

  function clear() {
    window.clearTimeout(timer.current);
    setText("");
    if (written.current === "") return;
    written.current = "";
    if (steps > 0) navigate(-steps);
    else navigate({ search: "" }, { replace: true });
  }

  /** An open sheet adds its own history entry, so the address has to be right first. */
  function asking(question: Parameters<typeof ask>[0]) {
    if (tidy(text) !== written.current) write(tidy(text), false);
    window.setTimeout(() => ask(question));
  }

  /* ---------- what's left standing ---------- */

  const query = tidy(text);
  const found = useMemo(() => find(query), [query]);
  const { kind, brands, older } = found;
  const clearing = kind !== "all";
  const only = clearing && brands.length === 1 ? brands[0] : undefined;
  const missing = clearing && brands.length === 0;
  const answered = Boolean(only) || missing;

  /* ---------- measuring ---------- */

  /** Answers are measured again once their own fonts are in. */
  const [lettered, setLettered] = useState(false);

  useLayoutEffect(() => {
    const measure = () => {
      if (!region.current || !sizer.current || !counter.current || !stage.current || !field.current) return;
      const top = stage.current.getBoundingClientRect().top + window.scrollY;
      const counterHeight = counter.current.offsetHeight;
      const height = Math.max(120, sizer.current.offsetHeight - top - counterHeight);
      const view = window.visualViewport;
      const keyboard = view && view.scale < 1.05 && sizer.current.offsetHeight - view.height > 140;
      setRoom({ width: region.current.clientWidth, height, seen: keyboard ? Math.max(170, view.height - counterHeight) : height });
      setFieldWidth(field.current.clientWidth);
    };
    measure();
    const watch = new ResizeObserver(measure);
    for (const el of [region.current, sizer.current, counter.current, field.current]) if (el) watch.observe(el);
    window.visualViewport?.addEventListener("resize", measure);
    // The notice above can lose a line once the fonts arrive.
    let live = true;
    void document.fonts.ready.then(() => {
      if (!live) return;
      measure();
      setLettered(true);
    });
    return () => {
      live = false;
      watch.disconnect();
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, []);

  const wide = room.width >= 760 && room.height >= 320;
  const tight = !wide && room.seen < 460;

  /* The answer gives things up, least needed first, until it and the button fit above the counter. */
  const some = tight ? 2 : wide ? 6 : 3;
  const listed = kind === "wall" ? (only?.posted.length === 1 && only.posted[0]?.name === only.name ? 0 : (only?.posted.length ?? 0)) : older.length > 1 ? older.length : 0;
  const most = Math.min(some, listed);
  const drops = [...Array<string>(Math.max(0, most - 1)).fill("item"), "older", "family", "line", ...(most > 0 ? ["item"] : []), "guess"];
  const fitting = `${lettered}|${query}|${room.width}|${room.height}|${room.seen}`;
  const [fit, setFit] = useState({ for: "", level: 0 });
  const level = fit.for === fitting ? fit.level : 0;
  const gone = drops.slice(0, level);
  const rows = most - gone.filter((drop) => drop === "item").length;
  const space = wide ? room.height - 40 : tight ? room.seen - 28 : room.height - 200;

  useLayoutEffect(() => {
    if (!answer.current) return;
    const tall = answer.current.offsetHeight;
    if (tall > space && level < drops.length) setFit({ for: fitting, level: level + 1 });
    setAnswerHeight(tall);
  }, [fitting, answered, space, level, drops.length]);

  const stock = useMemo(() => stockWall(ORDER, room.width), [room.width]);
  /** Every name fits above the counter, or the first shelves do and the rest are one tap away. */
  const short = stock.height > room.height + 10;
  const wall = useMemo(() => {
    if (!short) return stock;
    return full ? { ...stock, height: stock.height + 9 + STRIP } : frontWall(ORDER, room.width, room.height);
  }, [short, full, stock, room]);

  const shown: Arrangement = useMemo(() => {
    if (!clearing) return wall;
    if (brands.length > 1) return gather(brands.map((brand) => brand.id), room.width, room.height);
    const id = only?.id ?? "carton";
    const { width, height, seen } = room;
    if (wide) {
      const inner = Math.min(width, 1440);
      return alone(id, { x: (width - inner) / 2 + inner * 0.06, width: inner * 0.4, floor: height, height: Math.min(height - 36, 560) }, height);
    }
    if (tight) return alone(id, { x: 16, width: width * 0.36, floor: height - 14, height: seen - 40 }, height);
    // On a shelf of its own, clear of the button above and the counter below.
    const tall = Math.max(height, answerHeight + 190);
    return alone(id, { x: 28, width: width - 56, floor: tall - 30, height: tall - answerHeight - 30 - 30 }, tall);
  }, [clearing, wall, brands, only, room, wide, tight, answerHeight]);

  /* ---------- keep the eye in place when the wall clears from halfway down ---------- */

  const wasClearing = useRef(clearing);
  useLayoutEffect(() => {
    if (wasClearing.current === clearing) return;
    wasClearing.current = clearing;
    const from = window.scrollY;
    const to = clearing ? 0 : wallScroll.current;
    if (clearing) wallScroll.current = from;
    if (from === to) return;
    window.scrollTo(0, to);
    const shift = to - from;
    if (Math.abs(shift) < window.innerHeight * 1.5 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      list.current?.animate([{ transform: `translateY(${shift}px)` }, { transform: "none" }], { duration: 480, easing: "cubic-bezier(.2,.9,.25,1)" });
    }
  }, [clearing]);

  /* ---------- on a computer, just start typing, and Escape restocks from anywhere ---------- */

  const clearNow = useRef(clear);
  useEffect(() => {
    clearNow.current = clear;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[role="dialog"]')) return clearNow.current();
      if (e.metaKey || e.ctrlKey || e.altKey || document.activeElement !== document.body) return;
      if (/^[a-z0-9]$/i.test(e.key)) input.current?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (window.matchMedia("(pointer: coarse)").matches) input.current?.blur();
    else if (answered) answer.current?.querySelector<HTMLElement>("[data-main]")?.focus();
  }

  function toggleWall() {
    opened = !full;
    setFull(opened);
    if (!opened) window.scrollTo(0, 0);
  }

  const called = only?.name ?? found.name;
  const main = mainAsk(found, query);
  const said = answerLine(found);
  let status = "Cosmos brings these names to Guam’s stores, hotels and kitchens. Type or tap one.";
  if (found.read) status = `Showing ${found.read} for “${query}”.`;
  else if (kind === "principal") status = `${called} is on the Cosmos home page.`;
  else if (kind === "item" && only) status = `${only.name} is on the wall.`;
  else if (only) status = `${only.name}: ${only.posted.length} ${only.posted.length === 1 ? "product" : "products"} to ask about.`;
  else if (kind === "older") status = "From an older Cosmos catalog.";
  else if (missing) status = `Not one of the ${BRANDS.length}.`;
  else if (clearing) status = `${brands.length} names match. Tap one, or keep typing.`;
  const askAll = clearing && brands.length > 1 && found.asked.size > 0 && !found.read ? () => asking(main.question) : undefined;
  const notIt = found.read ? () => asking(askThing(`“${query}”`)) : undefined;

  const size = room.width >= 760 ? Math.min(112, Math.max(72, fieldWidth * 0.1)) : fieldWidth < 300 ? 38 : 46;
  const lettering = fitText(text || PROMPT, fieldWidth - (text ? 60 : 8), size, text ? 110 : undefined);
  const written1 = { fontSize: Math.max(22, lettering.size), fontStretch: `${lettering.stretch}%` };

  return (
    <section className="cz-stage" ref={stage} aria-label="Brands on the wall">
      <h1 className="cz-sr">Cosmos Distributing. Say the name of a brand and ask for it.</h1>
      <div ref={sizer} className="cz-sizer" aria-hidden="true" />
      <form ref={counter} className="cz-counter" role="search" onSubmit={submit}>
        <div className="cz-status">
          <p role="status">{status}</p>
          {notIt && !answered && (
            <button type="button" onClick={notIt}>
              Not it? Ask about “{query}”
            </button>
          )}
          {askAll && (
            <button type="button" onClick={askAll}>
              Ask about {main.label}
            </button>
          )}
        </div>
        <div ref={field} className="cz-field">
          {!text && <i aria-hidden="true" />}
          <input
            ref={input}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            aria-label="Type a brand name"
            placeholder={PROMPT}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            maxLength={60}
            value={text}
            style={written1}
            onChange={(e) => type(e.target.value)}
          />
          {text && (
            <button
              type="button"
              className="cz-clear"
              aria-label="Clear and restock the wall"
              onClick={() => {
                clear();
                if (window.matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true });
              }}
            >
              <X size={30} strokeWidth={2.5} aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
      <div ref={region} className="cz-wall" data-clear={clearing || undefined} style={{ height: shown.height }}>
        {Array.from({ length: LEDGES }, (_, i) => {
          const y = shown.floors[i];
          const last = clearing && (wide || tight || brands.length > 1) && i === shown.floors.length - 1;
          return <span key={i} className="cz-ledge" aria-hidden="true" style={{ transform: `translateY(${y ?? shown.height + 40}px)`, opacity: y === undefined || last ? 0 : 1 }} />;
        })}
        <ul ref={list} className="cz-packs" aria-label="Brands">
          {BRANDS.map((brand, i) => {
            const spot = shown.spots.get(brand.id);
            const home = wall.spots.get(brand.id) ?? stock.spots.get(brand.id)!;
            const lean = ((i * 47) % 29) - 14;
            const style: CSSProperties = spot
              ? { transform: `translate(${spot.x}px, ${spot.y}px) scale(${spot.scale})`, transitionDelay: clearing ? "0ms" : `${(i * 37) % 130}ms` }
              : { transform: `translate(${home.x}px, ${shown.height + 50}px) rotate(${lean}deg) scale(${home.scale})`, transitionDelay: `${(i * 53) % 110}ms` };
            return (
              <li key={brand.id} data-out={spot ? undefined : ""} inert={!spot} style={style}>
                <button
                  type="button"
                  aria-label={only ? `Ask about ${main.label}` : brand.id === "ferrero-rocher" ? "Ferrero Rocher" : brand.name}
                  style={{ width: sizeOf(brand.id).w, height: sizeOf(brand.id).h, "--grow": `${Math.max(0, (THUMB / (spot ?? home).scale - sizeOf(brand.id).w) / 2)}px` } as CSSProperties}
                  onClick={() => (only ? asking(main.question) : pick(brand.id))}
                >
                  <Pack id={brand.id} />
                </button>
              </li>
            );
          })}
        </ul>
        <span
          className="cz-carton"
          aria-hidden="true"
          data-out={missing ? undefined : ""}
          style={{
            width: sizeOf("carton").w,
            height: sizeOf("carton").h,
            transform: missing ? transformOf(shown, "carton") : `translate(${wide ? room.width * 0.12 : 40}px, -420px) rotate(-7deg) scale(1.2)`,
          }}
        >
          <Pack id="carton" />
        </span>

        {answered && (
          <div ref={answer} className="cz-answer" data-tight={tight || undefined} key={called}>
            {only && kind === "wall" ? (
              <>
                <h2 className="cz-sr">{only.name}</h2>
                {listed === 0 && <p className="cz-lead">Ask if it’s in, and in what size.</p>}
                {listed > 0 && !gone.includes("line") && <p>{rows > 1 ? "Pick one to ask if it’s in." : "Ask if it’s in."}</p>}
                {rows > 0 && <Items brand={only} posted={found.posted.get(only.id) ?? only.posted} most={rows} onAsk={asking} />}
              </>
            ) : (
              <>
                <h2 data-long={said.title.length > 14 || undefined}>{said.title}</h2>
                {!gone.includes("line") && <p>{said.line}</p>}
                {kind === "older" && older.length === 1 && <p className="cz-older">{older[0]}</p>}
                {rows > 0 && (
                  <ul className="cz-items" data-names="">
                    {older.slice(0, rows).map((name) => (
                      <li key={name}>
                        <button type="button" onClick={() => asking(askOlder(name))}>
                          <span>{name}</span>
                        </button>
                      </li>
                    ))}
                    {older.length > rows && (
                      <li>
                        <Link to={`brands?q=${encodeURIComponent(found.read || query)}`}>{older.length - rows} more</Link>
                      </li>
                    )}
                  </ul>
                )}
              </>
            )}
            <button type="button" className="cz-button" data-main="" onClick={() => asking(main.question)}>
              Ask about {main.label}
            </button>
            {found.family.length > 0 && !gone.includes("family") && (
              <div className="cz-family">
                <p>Also from {called}</p>
                {found.family.map((brand) => (
                  <button key={brand.id} type="button" aria-label={brand.name} onClick={() => pick(brand.id)}>
                    <Pack id={brand.id} />
                  </button>
                ))}
              </div>
            )}
            {kind === "wall" && older.length > 0 && !gone.includes("older") && (
              <Link className="cz-aside" to={`brands?q=${encodeURIComponent(found.read || query)}`}>
                {older.length} more in a 2014–2020 catalog
              </Link>
            )}
            {notIt && !gone.includes("guess") && (
              <button type="button" className="cz-aside" onClick={notIt}>
                Not it? Ask about “{query}”
              </button>
            )}
            {found.guess && !gone.includes("guess") && (
              <button type="button" className="cz-aside" onClick={() => found.guess && pick(found.guess.id)}>
                Did you mean {found.guess.name}?
              </button>
            )}
          </div>
        )}
        {short && !clearing && (
          <button type="button" className="cz-all" aria-expanded={full} style={{ height: STRIP }} onClick={toggleWall}>
            {full ? "Show fewer" : `Show all ${BRANDS.length}`}
            {full ? <ChevronUp size={22} strokeWidth={2.75} aria-hidden="true" /> : <ChevronDown size={22} strokeWidth={2.75} aria-hidden="true" />}
          </button>
        )}
      </div>
    </section>
  );
}

function transformOf(arrangement: Arrangement, id: string): string | undefined {
  const spot = arrangement.spots.get(id);
  return spot && `translate(${spot.x}px, ${spot.y}px) scale(${spot.scale})`;
}

function Items({ brand, posted, most, onAsk }: { brand: Brand; posted: Posted[]; most: number; onAsk: (question: ReturnType<typeof askItem>) => void }) {
  const rest = posted.length - most;
  return (
    <ul className="cz-items">
      {posted.slice(0, most).map((item) => (
        <li key={item.name + item.size}>
          <button type="button" onClick={() => onAsk(askItem(brand.name, item.name, item.size))}>
            <span>{item.name}</span>
            {item.size && <small>{item.size}</small>}
          </button>
        </li>
      ))}
      {rest > 0 && (
        <li>
          <Link to={`brands?q=${encodeURIComponent(brand.name)}`}>{rest} more</Link>
        </li>
      )}
    </ul>
  );
}
