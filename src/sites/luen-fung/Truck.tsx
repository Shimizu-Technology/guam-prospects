import { Fragment, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useNavigationType, useSearchParams } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { Cargo, type View } from "./Cargo";
import { BASE, COMPANY, TEL } from "./facts";
import { Painted, type Lettering } from "./Painted";
import type { WordId } from "./sort";
import { useDoor } from "./useDoor";
import { loadList } from "./useList";
import meta from "./catalog-meta.json";

/** The name, from their own artwork. Without the file it's lettered by hand in the same blue. */
export function Wordmark({ sizes }: { sizes: string }) {
  return (
    <SitePhoto
      slug="luen-fung"
      name="wordmark"
      alt=""
      sizes={sizes}
      priority
      className="lf-wordmark"
      fallback={<Painted word="name" className="lf-wordmark-painted" />}
    />
  );
}

/** Which visit each address in the browser's history belongs to. Typing rewrites the address and Ask comes back to it, and both are still the same visit. */
const visitOf = new Map<string, string>();

const get = () => void loadList().catch(() => undefined);

/** The truck's own order. `end` is where a painted line stops: on a phone, on a wide screen (as on the truck itself), or both. */
const WORDS: { id: WordId; says: string; end?: "phone" | "wide" | "both" }[] = [
  { id: "seafood", says: "Seafood" },
  { id: "beef", says: "Beef", end: "phone" },
  { id: "poultry", says: "Poultry", end: "wide" },
  { id: "pork", says: "Pork", end: "phone" },
  { id: "produce", says: "Produce", end: "phone" },
  { id: "dry", says: "Dry food & ice cream", end: "both" },
  { id: "household", says: "House hold", end: "phone" },
  { id: "personal", says: "Personal care", end: "phone" },
  { id: "nonfood", says: "Non-food", end: "both" },
];

function Sign() {
  return (
    <>
      <div className="lf-sign-top">
        <p className="lf-roman">
          <Painted word="wholesaler" />
          <span className="lf-sr">Wholesaler and distributor</span>
        </p>
        <div>
          <p className="lf-line-one">For Guam’s restaurants, hotels and stores since 1972</p>
          <p className="lf-specializing">
            <Painted word="specializing" />
            <span className="lf-sr">Specializing in</span>
            <span className="lf-tap">
              <span>
                <span className="lf-touch-only">Tap</span>
                <span className="lf-mouse-only">Pick</span> a word
              </span>
              <svg viewBox="0 0 12 14" aria-hidden="true">
                <path d="M6 1v11M1.5 7.5 6 12l4.5-4.5" />
              </svg>
            </span>
          </p>
        </div>
      </div>
      <ul className="lf-menu">
        {WORDS.map((w) => (
          <Fragment key={w.id}>
            <li data-end={w.end} data-word={w.id}>
              <Link to={`${BASE}/list?under=${w.id}`} draggable={false} onPointerEnter={get} onPointerDown={get} onFocus={get}>
                <Painted word={w.id as Lettering} className={w.id === "dry" ? "lf-wide-only" : ""} />
                {w.id === "dry" && <Painted word="dry-narrow" className="lf-phone-only" />}
                <span className="lf-sr">{w.says}</span>
              </Link>
            </li>
            {w.end && <li className="lf-break" data-end={w.end} data-word={w.id} aria-hidden="true" />}
          </Fragment>
        ))}
      </ul>
      <a className="lf-call" href={TEL}>
        <Painted word="call" className="lf-call-words" />
        <Painted word="number" className="lf-call-number" />
        <span className="lf-sr">Call for free delivery, 646-7072. </span>
        {/* Stores are named at the top of the sign, and the trucks go to restaurants and hotels. */}
        <span className="lf-call-who">For Guam restaurants and hotels</span>
      </a>
    </>
  );
}

const sameView = (a: View, b: View) =>
  a.typed === b.typed && a.under === b.under && a.kind === b.kind && a.visit === b.visit;
const WHOLE_LIST: View = { typed: "", under: null, kind: null, visit: "" };

/** Two labels in one space, so nothing beside them moves when one takes over from the other. */
function Either({ first, one, two }: { first: boolean; one: ReactNode; two: ReactNode }) {
  return (
    <span className="lf-either">
      <span data-off={!first || undefined}>{one}</span>
      <span data-off={first || undefined}>{two}</span>
    </span>
  );
}

/**
 * The truck, shut on the home page and open on the list. It's one component on both, so the door
 * really moves between them and the search keeps its place on the door's bottom rail.
 */
export function Truck({ home, children }: { home: boolean; children: ReactNode }) {
  const [params] = useSearchParams();
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  const open = !home || params.has("q");
  const input = useRef<HTMLTextAreaElement>(null);

  // What's typed shows at once; the address follows it.
  const inAddress = params.get("q") ?? "";
  const [typed, setTyped] = useState(inAddress);
  /** What was in the box when they last stopped, for 800 ms or with Enter. */
  const [stopped, setStopped] = useState(inAddress);
  const pause = useRef(0);
  useEffect(() => () => window.clearTimeout(pause.current), []);
  const sent = useRef(inAddress);
  /** The last address this box wrote. When the page catches up to it, there may be more in the box by then. */
  const wrote = useRef<string | null>(null);
  const later = useRef(0);
  useEffect(() => {
    // Typing runs ahead of the page. Only the newest address counts.
    if (inAddress === sent.current || inAddress !== (new URLSearchParams(window.location.search).get("q") ?? ""))
      return;
    if (later.current || inAddress === wrote.current) return;
    wrote.current = null;
    sent.current = inAddress;
    setTyped(inAddress);
    setStopped(inAddress);
  }, [inAddress]);

  // One line tall until there's more in it, so a pasted order can be read. It scrolls past six lines.
  useLayoutEffect(() => {
    const box = input.current;
    if (!box) return;
    box.style.height = "";
    if (typed && box.scrollHeight > box.clientHeight + 4) box.style.height = `${box.scrollHeight}px`;
  }, [typed]);

  // The box as it is this instant, for a message written before the page catches up.
  const now = useRef(typed);
  useEffect(() => void (now.current = typed), [typed]);

  const write = (value: string) => {
    window.clearTimeout(later.current);
    later.current = 0;
    wrote.current = value;
    void navigate(value || home ? `${pathname}?q=${encodeURIComponent(value)}` : pathname, {
      replace: new URLSearchParams(window.location.search).has("q"),
      preventScrollReset: true,
    });
  };
  /** Puts the address right straight away, before anything leaves this page. */
  const catchUp = () => {
    if (later.current) write(now.current);
  };
  useEffect(() => {
    const drop = () => {
      window.clearTimeout(later.current);
      later.current = 0;
    };
    window.addEventListener("click", catchUp, true);
    window.addEventListener("popstate", drop);
    return () => {
      window.removeEventListener("click", catchUp, true);
      window.removeEventListener("popstate", drop);
    };
  });
  /** They typed it, whatever brought them to this page. */
  const byHand = useRef(false);
  function type(value: string) {
    byHand.current = true;
    setTyped(value);
    now.current = value;
    sent.current = value;
    window.clearTimeout(pause.current);
    if (value.trim()) pause.current = window.setTimeout(setStopped, 800, value);
    else setStopped(value);
    window.clearTimeout(later.current);
    // The first letter opens the door and is a step Back can undo. The rest rewrite it once the typing pauses.
    if (!value || !new URLSearchParams(window.location.search).has("q")) write(value);
    else later.current = window.setTimeout(write, 250, value);
  }

  // Rewriting the address is the same visit, so the rows on the screen stay put under a finger.
  const rewritten = useNavigationType() === "REPLACE";
  const [visit, setVisit] = useState(visitOf.get(key) ?? key);
  const here = rewritten ? visit : (visitOf.get(key) ?? key);
  if (visit !== here) setVisit(here);
  useEffect(() => void visitOf.set(key, here), [key, here]);
  const view: View = { typed, under: params.get("under"), kind: params.get("kind"), visit };
  const [seen, setSeen] = useState(view);
  if (open && !sameView(seen, view)) setSeen(view);

  // Lifting the door by hand shows the whole list behind it before the address gets there.
  const { shut, under, truck, handle } = useDoor(open, home, () => setSeen(WHOLE_LIST));

  /** Puts the rail at the top of the screen, with the count and the first row right under it. */
  const toResults = (always = false) => {
    const box = truck.opening.current;
    if (!box) return;
    const top = box.getBoundingClientRect().top + window.scrollY;
    if (always || window.scrollY > top) window.scrollTo({ top, behavior: "instant" });
  };
  // A new search or another word starts at its first row, however far down the last one was. Back returns to where it was left.
  const cameBack = useNavigationType() === "POP";
  const asked = `${typed.trim()}|${view.under ?? ""}|${view.kind ?? ""}`;
  const last = useRef({ asked, open });
  useLayoutEffect(() => {
    const before = last.current;
    last.current = { asked, open };
    if (before.asked === asked) return;
    const mine = byHand.current || !cameBack;
    byHand.current = false;
    if (open && before.open && mine) toResults();
    // Only when what's asked for changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked, open]);

  // Back from a painted word puts the keyboard on that word again.
  const back = useNavigationType() === "POP";
  const opened = useRef<string | null>(null);
  useEffect(() => {
    if (open) opened.current = view.under;
  }, [open, view.under]);
  // The page keeps whatever the keyboard lands on clear of the stuck search bar, however tall it has grown.
  useEffect(() => {
    const el = truck.bar.current;
    if (shut || !el) return;
    const page = document.documentElement;
    const size = new ResizeObserver(() => {
      page.style.scrollPaddingTop = `${Math.ceil(el.offsetHeight) + 12}px`;
    });
    size.observe(el);
    return () => {
      size.disconnect();
      page.style.scrollPaddingTop = "";
    };
  }, [shut, truck.bar]);

  useEffect(() => {
    const at = document.activeElement;
    if (!shut || !back || !opened.current || (at && at !== document.body && at.id !== "content")) return;
    truck.sign.current?.querySelector<HTMLElement>(`a[href$="under=${opened.current}"]`)?.focus({ preventScroll: true });
    // Only when the door has just come down.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shut]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!open) void navigate(`${BASE}/list`);
    else {
      catchUp();
      window.clearTimeout(pause.current);
      setStopped(now.current);
      // On to what it found, so the first Tab from here is the first thing under it. It puts a phone's keyboard away too.
      const result = document.querySelector<HTMLElement>(".lf-cargo-note");
      if (result) result.focus({ preventScroll: true });
      else input.current?.blur();
      // The first row may be below what's left of the screen.
      const row = document.querySelector(".lf-cargo .lf-line");
      if (row && row.getBoundingClientRect().bottom > (window.visualViewport?.height ?? window.innerHeight)) toResults(true);
    }
  }

  return (
    <>
      {shut && <h1 className="lf-sr">{COMPANY}, wholesaler and distributor on Guam</h1>}
      <div className="lf-yard" data-shut={shut}>
        <div className="lf-truck">
          <div className="lf-lintel">
            <i className="lf-lamp" />
            <Link to={BASE} className="lf-name" aria-label={`${COMPANY}, home`}>
              <Wordmark sizes="(min-width: 760px) 620px, 100vw" />
            </Link>
            <i className="lf-lamp" />
          </div>
          <div className="lf-opening" ref={truck.opening}>
            <div className="lf-sign" ref={truck.sign} hidden={!shut}>
              <Sign />
            </div>
            <div className="lf-roll" ref={truck.roll} hidden aria-hidden="true" inert />
            <div className="lf-bar" ref={truck.bar}>
              <form role="search" onSubmit={submit}>
                <label htmlFor="lf-find">
                  <Either first={open} one="Type an item" two={<><span className="lf-low">Or type an item</span><span className="lf-short"><span className="lf-touch-only">Tap</span><span className="lf-mouse-only">Pick</span> a word<span className="lf-tiny-hide">, or type an item</span><span className="lf-tiny-only"> or search</span></span></>} />
                </label>
                <span className="lf-placard">
                  <textarea
                    id="lf-find"
                    ref={input}
                    rows={1}
                    enterKeyHint="search"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="Shrimp or 961620"
                    value={typed}
                    onFocus={get}
                    onChange={(e) => type(e.target.value)}
                    onKeyDown={(e) => {
                      // Enter searches. Shift and Enter adds a line.
                      if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }}
                  />
                  {typed && (
                    <button
                      type="button"
                      className="lf-clear"
                      aria-label="Clear the search"
                      onClick={() => {
                        type("");
                        input.current?.focus({ preventScroll: true });
                      }}
                    >
                      <svg viewBox="0 0 20 20" aria-hidden="true">
                        <path d="M4 4 16 16M16 4 4 16" />
                      </svg>
                    </button>
                  )}
                </span>
                <Link
                  to={open ? BASE : `${BASE}/list`}
                  className="lf-handle"
                  onPointerEnter={get}
                  onFocus={get}
                  {...handle}
                  onPointerDown={(e) => {
                    get();
                    handle.onPointerDown(e);
                  }}
                >
                  <Either
                    first={open}
                    one={
                      <>
                        Close<span className="lf-wide-only"> the door</span>
                      </>
                    }
                    two={
                      <>
                        See all<span className="lf-wide-only"> {meta.total.toLocaleString("en-US")} items</span>
                      </>
                    }
                  />
                </Link>
              </form>
            </div>
            {!shut && <Cargo view={open ? view : seen} still={!open} now={() => now.current.trim()} typing={typed.trim() !== stopped.trim()} />}
          </div>
          <div className="lf-bumper" aria-hidden="true" ref={truck.bumper} hidden={!under}>
            <i />
            <b />
            <i />
          </div>
        </div>
      </div>
      {under && (
        <div className="lf-below" ref={truck.below}>
          {children}
        </div>
      )}
    </>
  );
}
