import { Fragment, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Link, useLocation, useNavigate, useNavigationType, useSearchParams } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { Cargo, type View } from "./Cargo";
import { runDoor, runTime } from "./door";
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

const sameView = (a: View, b: View) =>
  a.typed === b.typed && a.under === b.under && a.kind === b.kind && a.visit === b.visit;

/** Where each visit was scrolled to when the door last moved, so Back and Forward return to the same place. */
const leftAt = new Map<string, number>();

/** A door on the move: where it's taking the page, and how to stop it. */
interface Run {
  to: number;
  drop: number;
  stop: () => number;
}

const place = (el: Element | null | undefined) => el?.getBoundingClientRect().top ?? 0;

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

  const bumper = useRef<HTMLDivElement>(null);
  const opening = useRef<HTMLDivElement>(null);
  const sign = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const roll = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const was = useRef(open);
  const run = useRef<Run | null>(null);
  const visit = useRef(key);
  // The last place the visitor scrolled to. By the time the door hears about a move, the page has already changed height.
  const scrolled = useRef(0);
  useEffect(() => {
    const note = () => {
      if (!run.current) scrolled.current = window.scrollY;
    };
    note();
    window.addEventListener("scroll", note, { passive: true });
    return () => window.removeEventListener("scroll", note);
  }, []);

  // What's typed shows at once; the address follows it.
  const inAddress = params.get("q") ?? "";
  const [typed, setTyped] = useState(inAddress);
  const sent = useRef(inAddress);
  useEffect(() => {
    // Typing runs ahead of the page. Only the newest address counts.
    if (inAddress === sent.current || inAddress !== (new URLSearchParams(window.location.search).get("q") ?? ""))
      return;
    sent.current = inAddress;
    setTyped(inAddress);
  }, [inAddress]);

  function type(value: string) {
    setTyped(value);
    sent.current = value;
    // The first letter is a step Back can undo. The rest rewrite it, however fast they come.
    const typing = new URLSearchParams(window.location.search).has("q");
    void navigate(value || home ? `${pathname}?q=${encodeURIComponent(value)}` : pathname, {
      replace: typing,
      preventScrollReset: true,
    });
  }

  const view: View = { typed, under: params.get("under"), kind: params.get("kind"), visit: key };
  const [seen, setSeen] = useState(view);
  if (open && !sameView(seen, view)) setSeen(view);

  useLayoutEffect(() => {
    const last = visit.current;
    visit.current = key;
    if (was.current === open) return;
    was.current = open;
    const el = {
      sign: sign.current,
      bar: bar.current,
      roll: roll.current,
      box: opening.current,
      bumper: bumper.current,
    };
    const page = el.box?.closest<HTMLElement>(".kit-root");
    const stage = page?.parentElement;
    if (!el.sign || !el.bar || !el.roll || !el.box || !el.bumper || !page || !stage) return;
    const { box } = el;
    const cargo = box.querySelector<HTMLElement>(".lf-cargo");

    // Where everything is on the screen this instant, mid-run or not.
    const turned = run.current;
    const from = turned ? turned.to : scrolled.current;
    const seenAt = { box: place(box), cargo: place(cargo) };
    const start = turned ? turned.stop() : open ? 0 : 1;
    run.current = null;
    leftAt.set(last, from);

    const top = place(box) + window.scrollY;
    // Typing with a phone keyboard up: bring the results just past the name, to the top of what's left of the screen.
    const small = matchMedia("(pointer: coarse)").matches || window.innerHeight < 620;
    const to = cameBack ? (leftAt.get(key) ?? 0) : open && home ? (small ? top + 6 : Math.min(from, top)) : 0;

    el.sign.hidden = false;
    const height = el.sign.offsetHeight;
    el.sign.hidden = true;
    const rail = el.bar.offsetHeight;

    // How far the page is scrolled with the door in it, now and at the end. Past the rail, only the list is scrolled.
    const now = turned ? top - seenAt.box : open ? from : Math.min(from, top);
    const then = open ? Math.min(to, top) : to;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || now > top + height * 0.5 || then > top + height * 0.5) {
      // Nobody is looking at the door.
      setSaysOpen(open);
      if (!open) setShut(true);
      const go = () => window.scrollTo({ top: to, behavior: "instant" });
      go();
      requestAnimationFrame(() => requestAnimationFrame(go));
      return;
    }

    // While the door moves, the page is held at the top behind a frame the size of the screen, and slid by hand.
    stage.style.cssText = `height:${window.innerHeight}px;overflow:clip`;
    window.scrollTo({ top: 0, behavior: "instant" });
    const time = runTime(open, start);
    const slide: KeyframeAnimationOptions = {
      duration: Math.min(300, time),
      easing: "cubic-bezier(0.3, 0.7, 0.3, 1)",
      fill: "both",
    };
    const moves = [
      page.animate([{ transform: `translateY(${-now}px)` }, { transform: `translateY(${-then}px)` }], slide),
    ];
    box.style.overflow = "clip";
    if (cargo) {
      // The list keeps its place on the screen. The door goes by over it.
      const home = top + rail;
      const ends = open ? home - to : seenAt.cargo;
      const starts = turned && Math.abs(seenAt.cargo - ends) < window.innerHeight ? seenAt.cargo : ends;
      moves.push(
        cargo.animate(
          [{ transform: `translateY(${starts - home + now}px)` }, { transform: `translateY(${ends - home + then}px)` }],
          slide
        )
      );
    }
    const drop = turned?.drop ?? Math.max(80, window.innerHeight - (top - Math.max(now, then)) - height - rail);
    el.bumper.hidden = false;
    el.bumper.style.cssText = `position:absolute;inset:${box.offsetTop + height + rail}px 0 auto`;
    const turn = open ? window.setTimeout(() => setSaysOpen(true), 110) : 0;
    const tidy = () => {
      window.clearTimeout(turn);
      for (const m of moves) m.cancel();
      stage.style.cssText = "";
      box.style.overflow = "";
      if (el.bumper) el.bumper.style.cssText = "";
    };
    const stop = runDoor(
      { sign: el.sign, bar: el.bar, roll: el.roll, bumper: el.bumper, height, drop },
      open,
      start,
      () => {
        run.current = null;
        tidy();
        if (el.bumper) el.bumper.hidden = open;
        // The door has landed: in one step, the page becomes the shut truck underneath it.
        if (!open)
          flushSync(() => {
            setShut(true);
            setSaysOpen(false);
          });
        scrolled.current = to;
        window.scrollTo({ top: to, behavior: "instant" });
      }
    );
    run.current = {
      to,
      drop,
      stop: () => {
        tidy();
        if (el.bumper) el.bumper.hidden = true;
        return stop();
      },
    };
  }, [open, home, cameBack, key]);
  useEffect(() => () => void run.current?.stop(), []);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!open) void navigate(`${BASE}/list`);
    else input.current?.blur();
  }

  return (
    <>
      <div className="lf-yard" data-shut={shut}>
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
                  <Link
                    to={`${BASE}/list`}
                    className="lf-handle"
                    onPointerEnter={get}
                    onPointerDown={get}
                    onFocus={get}
                  >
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
