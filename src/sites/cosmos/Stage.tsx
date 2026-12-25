import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { askBrand, askItem, askMissing, askOlder, askWanted, useAsk } from "./ask";
import { find } from "./find";
import { fitText } from "./fit";
import { alone, frontWall, gather, stockWall, STRIP, type Arrangement } from "./layout";
import { BRANDS, byId, type Brand, type Posted } from "./names";
import { Pack } from "./Packs";
import { sizeOf } from "./sizes";

const ORDER = BRANDS.map((brand) => brand.id);
const LEDGES = 12;
const PROMPT = "Say the name";

interface Room {
  width: number;
  /** Height of the wall when it's cleared: the first screen, less the header and the counter. */
  height: number;
  /** What a phone keyboard leaves of it. */
  seen: number;
}

const tidy = (text: string) => text.trim().replace(/\s+/g, " ");

/** Whether a phone's wall was opened to all 39, kept while the visitor looks at other pages. */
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
    const { name } = byId.get(id)!;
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

  useLayoutEffect(() => {
    const measure = () => {
      if (!region.current || !sizer.current || !counter.current || !stage.current || !field.current) return;
      const top = stage.current.getBoundingClientRect().top + window.scrollY;
      const counterHeight = counter.current.offsetHeight;
      const height = Math.max(300, sizer.current.offsetHeight - top - counterHeight);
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
    void document.fonts.ready.then(() => live && measure());
    return () => {
      live = false;
      watch.disconnect();
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, []);

  const wide = room.width >= 760;
  const tight = !wide && room.seen < 400;

  useLayoutEffect(() => {
    if (answer.current) setAnswerHeight(answer.current.offsetHeight);
  }, [query, room, answered]);

  const stock = useMemo(() => stockWall(ORDER, room.width), [room.width]);
  const short = room.width < 760;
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
      const tall = Math.max(height, answerHeight + 48);
      const inner = Math.min(width, 1440);
      return alone(id, { x: (width - inner) / 2 + inner * 0.06, width: inner * 0.4, floor: tall, height: Math.min(tall - 36, 560) }, tall);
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
  const long = called.length > 22;
  let status = "Cosmos brings these names to Guam’s stores, hotels and kitchens. Type or tap one.";
  if (kind === "item" && only) status = `${only.name} is on the wall.`;
  else if (kind === "principal") status = `Cosmos shows ${called}, but hasn’t posted its products.`;
  else if (found.near && only) status = `Closest name to “${query}”.`;
  else if (only) status = only.posted.length > 0 ? `${only.name}: ${only.posted.length} ${only.posted.length === 1 ? "product" : "products"} posted.` : `${only.name}: on the brand sheet.`;
  else if (missing) status = older.length > 0 ? `“${query}” is in an older catalog.` : "Not one of the 39.";
  else if (clearing) status = `${brands.length} names match. Tap one, or keep typing.`;

  const size = wide ? Math.min(112, Math.max(72, fieldWidth * 0.1)) : fieldWidth < 300 ? 38 : 46;
  const lettering = fitText(text || PROMPT, fieldWidth - (text ? 60 : 8), size, text ? 110 : undefined);
  const written1 = { fontSize: Math.max(22, lettering.size), fontStretch: `${lettering.stretch}%` };

  return (
    <section className="cz-stage" ref={stage} aria-label="Brands on the wall">
      <h1 className="cz-sr">Cosmos Distributing. Say the name of a brand and ask for it.</h1>
      <div ref={sizer} className="cz-sizer" aria-hidden="true" />
      <form ref={counter} className="cz-counter" role="search" onSubmit={submit}>
        <p role="status">{status}</p>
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
                  aria-label={only ? `Ask about ${brand.name}` : brand.id === "ferrero-rocher" ? "Ferrero Rocher" : brand.name}
                  style={{ width: sizeOf(brand.id).w, height: sizeOf(brand.id).h }}
                  onClick={() => (only ? asking(askBrand(brand.name)) : pick(brand.id))}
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
            {only ? (
              <>
                <h2 className="cz-sr">{only.name}</h2>
                {kind === "item" ? (
                  <p className="cz-lead">
                    {only.name} is here. Ask about {found.wanted}.
                  </p>
                ) : only.posted.length === 1 && only.posted[0]?.name === only.name ? (
                  <p className="cz-lead">Posted by Cosmos. Ask if it’s in, and in what size.</p>
                ) : only.posted.length > 0 ? (
                  <Items key={only.id} brand={only} posted={found.posted.get(only.id) ?? only.posted} most={tight ? (room.seen > 250 ? 2 : 1) : wide ? 6 : 3} onAsk={asking} />
                ) : (
                  <p className="cz-lead">It’s on the Cosmos brand sheet. Ask which products are in.</p>
                )}
                <button type="button" className="cz-button" data-main="" onClick={() => asking(kind === "item" ? askWanted(only.name, found.wanted) : askBrand(only.name))}>
                  Ask about {kind === "item" && found.wanted.length < 20 ? found.wanted : only.name}
                </button>
                {!tight && older.length > 0 && (
                  <Link className="cz-aside" to={`brands?q=${encodeURIComponent(found.near ? only.name : query)}`}>
                    {older.length === 1 ? `${older[0]}, in an older catalog` : `${older.length}${only.posted.length > 0 ? " more" : ""} in an older catalog`}
                  </Link>
                )}
                {!tight && found.near && (
                  <button type="button" className="cz-aside" onClick={() => asking(askMissing(found.name))}>
                    Not it? Ask about “{query}”
                  </button>
                )}
              </>
            ) : (
              <>
                <h2>{kind === "none" && !long ? `No ${called} here` : "Not on the wall"}</h2>
                {kind === "principal" ? (
                  <p>Cosmos shows Diversey on its home page but hasn’t posted its products. Ask what they can get.</p>
                ) : older.length > 0 ? (
                  <>
                    <p>An older Cosmos catalog had it. Ask if they still carry it.</p>
                    {!tight && (
                      <p className="cz-older">
                        {older.slice(0, 4).join(", ")}
                        {older.length > 4 && (
                          <>
                            {" "}
                            and <Link to={`brands?q=${encodeURIComponent(query)}`}>{older.length - 4} more</Link>
                          </>
                        )}
                      </p>
                    )}
                  </>
                ) : (
                  <p>The sales team can tell you if they can get it.</p>
                )}
                <button type="button" className="cz-button" data-main="" onClick={() => asking((older.length > 0 ? askOlder : askMissing)(called.slice(0, 60)))}>
                  Ask about {long ? "it" : called}
                </button>
                {found.guess && (
                  <button type="button" className="cz-aside" onClick={() => found.guess && pick(found.guess.id)}>
                    Did you mean {found.guess.name}?
                  </button>
                )}
              </>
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
    <>
      <p>Posted by Cosmos. Ask if {posted.length > 1 ? "they’re" : "it’s"} in.</p>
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
    </>
  );
}
