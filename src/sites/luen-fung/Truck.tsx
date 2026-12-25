import { Fragment, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { Cargo } from "./Cargo";
import { runDoor } from "./door";
import { BASE, COMPANY, TEL } from "./facts";
import { Painted, type Lettering } from "./Painted";
import type { WordId } from "./sort";
import { loadList } from "./useList";
import meta from "./catalog-meta.json";

/** The name, from their own artwork. Without the file it's lettered by hand in the same blue. */
export function Wordmark({ sizes }: { sizes: string }) {
  return <SitePhoto slug="luen-fung" name="wordmark" alt="" sizes={sizes} priority className="lf-wordmark" fallback={<Painted word="name" className="lf-wordmark-painted" />} />;
}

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
          <h1 className="lf-line-one">For Guam’s restaurants, hotels and stores since 1972</h1>
          <p className="lf-specializing">
            <Painted word="specializing" />
            <span className="lf-sr">Specializing in</span>
          </p>
        </div>
      </div>
      <ul className="lf-menu">
        {WORDS.map((w) => (
          <Fragment key={w.id}>
            <li data-end={w.end}>
              <Link to={`${BASE}/list?under=${w.id}`} onPointerEnter={get} onPointerDown={get} onFocus={get}>
                <Painted word={w.id as Lettering} className={w.id === "dry" ? "lf-wide-only" : ""} />
                {w.id === "dry" && <Painted word="dry-narrow" className="lf-phone-only" />}
                <span className="lf-sr">{w.says}</span>
              </Link>
            </li>
            {w.end && <li className="lf-break" data-end={w.end} aria-hidden="true" />}
          </Fragment>
        ))}
      </ul>
      <a className="lf-call" href={TEL}>
        <Painted word="call" className="lf-call-words" />
        <Painted word="number" className="lf-call-number" />
        <span className="lf-sr">Call for free delivery, 646-7072</span>
      </a>
    </>
  );
}

/**
 * The truck, shut on the home page and open on the list. It's one component on both, so the door
 * really moves between them and the search keeps its place on the door's bottom rail.
 */
export function Truck({ home }: { home: boolean }) {
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const open = !home || params.has("q");

  const opening = useRef<HTMLDivElement>(null);
  const sign = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const roll = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const shutHeight = useRef(0);
  const was = useRef(open);
  const finish = useRef<(() => void) | null>(null);

  // What's typed shows at once; the address follows it.
  const inAddress = params.get("q") ?? "";
  const [typed, setTyped] = useState(inAddress);
  const sent = useRef(inAddress);
  useEffect(() => {
    if (inAddress === sent.current) return;
    sent.current = inAddress;
    setTyped(inAddress);
  }, [inAddress]);

  function type(value: string) {
    setTyped(value);
    sent.current = value;
    const typing = params.has("q");
    // The first letter is a step Back can undo. The rest rewrite it.
    void navigate(value || home ? `${pathname}?q=${encodeURIComponent(value)}` : pathname, { replace: typing, preventScrollReset: true });
  }

  useEffect(() => {
    const el = sign.current;
    if (!el || open) return;
    const watch = new ResizeObserver(() => (shutHeight.current = el.offsetHeight));
    watch.observe(el);
    return () => watch.disconnect();
  }, [open]);

  useLayoutEffect(() => {
    if (was.current === open) return;
    was.current = open;
    finish.current?.();
    const parts = { sign: sign.current, bar: bar.current, roll: roll.current };
    if (open && home && opening.current) {
      // Typing with a phone keyboard up: bring the results to the top of what's left of the screen.
      const top = opening.current.getBoundingClientRect().top + window.scrollY;
      if (matchMedia("(pointer: coarse)").matches || window.innerHeight < 620) window.scrollTo({ top, behavior: "instant" });
    }
    // The way out brings the whole door back into view.
    if (!open && opening.current && window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
    if (!parts.sign || !parts.bar || !parts.roll || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!open) shutHeight.current = parts.sign.offsetHeight;
    if (!shutHeight.current) return;
    if (!open) parts.sign.style.visibility = "hidden";
    const signEl = parts.sign;
    opening.current?.setAttribute("data-moving", open ? "up" : "down");
    finish.current = runDoor({ sign: signEl, bar: parts.bar, roll: parts.roll, height: shutHeight.current }, open, () => {
      signEl.style.visibility = "";
      opening.current?.removeAttribute("data-moving");
      finish.current = null;
    });
  }, [open, home]);
  useEffect(() => () => finish.current?.(), []);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!open) void navigate(`${BASE}/list`);
    else input.current?.blur();
  }

  return (
    <div className="lf-yard" data-open={open}>
      <div className="lf-truck">
        <div className="lf-lintel">
          <i className="lf-lamp" />
          <Link to={BASE} className="lf-name" aria-label={`${COMPANY}, home`}>
            <Wordmark sizes="(min-width: 900px) 620px, 330px" />
          </Link>
          <i className="lf-lamp" />
        </div>
        <div className="lf-opening" ref={opening}>
          <div className="lf-sign" ref={sign} hidden={open}>
            <Sign />
          </div>
          <div className="lf-roll" ref={roll} hidden aria-hidden="true" inert />
          <div className="lf-bar" ref={bar}>
            <form role="search" onSubmit={submit}>
              <label htmlFor="lf-find">{open ? "Type an item" : "Tap a word, or type an item"}</label>
              <span className="lf-placard">
                <input
                  id="lf-find"
                  ref={input}
                  type="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="Shrimp or 961620"
                  value={typed}
                  onFocus={get}
                  onChange={(e) => type(e.target.value)}
                />
              </span>
              {open ? (
                <Link to={BASE} className="lf-handle" onClick={() => setTyped("")}>
                  Close
                </Link>
              ) : (
                <Link to={`${BASE}/list`} className="lf-handle" onPointerEnter={get} onPointerDown={get} onFocus={get}>
                  <span className="lf-wide-only">See all {meta.total.toLocaleString("en-US")} items</span>
                  <span className="lf-phone-only">See all</span>
                </Link>
              )}
            </form>
          </div>
          {open && <Cargo typed={typed} />}
        </div>
        {!open && (
          <div className="lf-bumper" aria-hidden="true">
            <i />
            <b />
            <i />
          </div>
        )}
      </div>
    </div>
  );
}
