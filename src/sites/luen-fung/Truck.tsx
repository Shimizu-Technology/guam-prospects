import { Fragment, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Link, useLocation, useNavigate, useNavigationType, useSearchParams } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { Cargo, type View } from "./Cargo";
import { runDoor } from "./door";
import { BASE, COMPANY, TEL } from "./facts";
import { Painted, type Lettering } from "./Painted";
import type { WordId } from "./sort";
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

const sameView = (a: View, b: View) => a.typed === b.typed && a.under === b.under && a.kind === b.kind && a.visit === b.visit;

/** Where the home page was scrolled to when the door last went up, which is where Back returns to. */
let leftAt = 0;

/**
 * The truck, shut on the home page and open on the list. It's one component on both, so the door
 * really moves between them and the search keeps its place on the door's bottom rail.
 */
export function Truck({ home, children }: { home: boolean; children: ReactNode }) {
  const [params] = useSearchParams();
  const { pathname, key } = useLocation();
  const cameBack = useNavigationType() === "POP";
  const navigate = useNavigate();
  const open = !home || params.has("q");
  // The page stays laid out open until the door has come all the way down over the list.
  const [shut, setShut] = useState(!open);
  if (open && shut) setShut(false);
  // What's written on the rail changes once the door is moving, or once it has landed.
  const [saysOpen, setSaysOpen] = useState(open);

  const yard = useRef<HTMLDivElement>(null);
  const bumper = useRef<HTMLDivElement>(null);
  const opening = useRef<HTMLDivElement>(null);
  const sign = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const roll = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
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

  const view: View = { typed, under: params.get("under"), kind: params.get("kind"), visit: key };
  const [seen, setSeen] = useState(view);
  if (open && !sameView(seen, view)) setSeen(view);

  useLayoutEffect(() => {
    if (was.current === open) return;
    was.current = open;
    finish.current?.();
    finish.current = null;
    const el = { sign: sign.current, bar: bar.current, roll: roll.current, box: opening.current, yard: yard.current, bumper: bumper.current };
    if (!el.sign || !el.bar || !el.roll || !el.box || !el.yard || !el.bumper) return;

    const from = window.scrollY;
    const top = el.box.getBoundingClientRect().top + from;
    let to = 0;
    if (open) {
      if (home) {
        // Typing with a phone keyboard up: bring the results to the top of what's left of the screen.
        const small = matchMedia("(pointer: coarse)").matches || window.innerHeight < 620;
        to = small ? top : Math.min(from, top);
      }
      leftAt = from;
    } else if (cameBack) to = leftAt;
    if (to !== from) window.scrollTo({ top: to, behavior: "instant" });

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Going back to somewhere further down the home page: there's no door on the screen to watch.
    if (still || to > top) {
      setSaysOpen(open);
      if (!open) setShut(true);
      return;
    }

    el.sign.hidden = false;
    const height = el.sign.offsetHeight;
    el.sign.hidden = true;
    // Where the opening was on the screen, and where it is now. The truck rolls the difference.
    const before = open ? top - from : Math.max(0, top - from);
    // Followed from further down the page: the door had already gone by.
    if (before < height * -0.5) {
      setSaysOpen(open);
      return;
    }
    const after = top - to;
    const rolled = after - before;
    const moves: Animation[] = [];
    const rolling: KeyframeAnimationOptions = { duration: 300, easing: "cubic-bezier(0.3, 0.7, 0.3, 1)" };
    if (rolled > 0) moves.push(el.yard.animate([{ transform: `translateY(${-rolled}px)` }, { transform: "none" }], rolling));
    const cargo = el.box.querySelector<HTMLElement>(".lf-cargo");
    el.box.style.overflow = "clip";
    // The list keeps its place on the screen while the door comes down over it.
    if (!open && cargo && from > to) {
      cargo.style.marginTop = `${to - from}px`;
      if (rolled > 0) moves.push(cargo.animate([{ transform: `translateY(${rolled}px)` }, { transform: "none" }], rolling));
    }
    if (open) {
      el.bumper.hidden = false;
      el.bumper.style.cssText = `position:absolute;inset:${el.box.offsetTop + height + el.bar.offsetHeight}px 0 auto;margin:0`;
      moves.push(el.bumper.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(14px)" }], { duration: 150, easing: "ease-in", fill: "forwards" }));
    }
    const turn = open ? window.setTimeout(() => setSaysOpen(true), 110) : 0;
    const floor = Math.max(0, window.innerHeight - el.bar.offsetHeight - (open ? before : after));
    const tidy = () => {
      window.clearTimeout(turn);
      for (const m of moves) m.cancel();
      if (cargo) cargo.style.marginTop = "";
      if (el.box) el.box.style.overflow = "";
      if (open && el.bumper) {
        el.bumper.hidden = true;
        el.bumper.style.cssText = "";
      }
    };
    const stop = runDoor({ sign: el.sign, bar: el.bar, roll: el.roll, height, floor }, open, () => {
      finish.current = null;
      tidy();
      // The door has landed: in one step, the page becomes the shut truck underneath it.
      if (!open)
        flushSync(() => {
          setShut(true);
          setSaysOpen(false);
        });
    });
    finish.current = () => {
      tidy();
      stop();
    };
  }, [open, home, cameBack]);
  useEffect(() => () => finish.current?.(), []);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!open) void navigate(`${BASE}/list`);
    else input.current?.blur();
  }

  return (
    <>
      <div className="lf-yard" data-shut={shut} ref={yard}>
        <div className="lf-truck">
          <div className="lf-lintel">
            <i className="lf-lamp" />
            <Link to={BASE} className="lf-name" aria-label={`${COMPANY}, home`}>
              <Wordmark sizes="(min-width: 900px) 620px, 330px" />
            </Link>
            <i className="lf-lamp" />
          </div>
          <div className="lf-opening" ref={opening}>
            <div className="lf-sign" ref={sign} hidden={!shut}>
              <Sign />
            </div>
            <div className="lf-roll" ref={roll} hidden aria-hidden="true" inert />
            <div className="lf-bar" ref={bar}>
              <form role="search" onSubmit={submit}>
                <label htmlFor="lf-find">{saysOpen ? "Type an item" : "Tap a word, or type an item"}</label>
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
                {saysOpen ? (
                  <Link to={BASE} className="lf-handle">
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
            {!shut && <Cargo view={open ? view : seen} still={!open} />}
          </div>
          <div className="lf-bumper" aria-hidden="true" ref={bumper} hidden={!shut}>
            <i />
            <b />
            <i />
          </div>
        </div>
      </div>
      {shut && children}
    </>
  );
}
