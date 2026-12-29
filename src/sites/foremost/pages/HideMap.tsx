import { useEffect, useLayoutEffect, useRef } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { Coke, Cow, Spot, type SpotShape } from "../art/art";
import { pickPlace, useAsk, useKeep } from "../useAsk";
import site from "../site.json";
import { aboutPlace, contactsFor, islandFor, ISLANDS, SLUG, tel, type Island } from "../places";

interface Place {
  shape: SpotShape;
  turn?: number;
  flip?: boolean;
  /** Turns the patch and fits it to its box, for places with longer names. */
  fit?: number[];
  /** The roomiest point inside the patch, in percent. The name is centered on it. */
  at: [number, number];
}
const KNEE_FLIP = [-0.3901, -0.8865, -0.7838, 0.5937, 108.8953, 69.6868];
const KNEE_UP = [0.5002, 0.6909, -1.0051, 0.4628, 72.9289, -7.4521];
const SHOULDER = [-0.5305, 0.8757, -1.0131, -0.5574, 117.1462, 31.1785];
const PLACES: Record<string, Place> = {
  guam: { shape: "cheek", at: [50, 58] },
  saipan: { shape: "cheek", at: [48, 54] },
  tinian: { shape: "shoulder", turn: 180, at: [50, 62] },
  rota: { shape: "knee", fit: KNEE_UP, at: [52, 50] },
  palau: { shape: "knee", fit: KNEE_FLIP, at: [52, 58] },
  yap: { shape: "cheek", flip: true, at: [52, 58] },
  chuuk: { shape: "shoulder", at: [48, 38] },
  pohnpei: { shape: "knee", fit: KNEE_UP, at: [52, 50] },
  kosrae: { shape: "cheek", turn: 90, at: [48.5, 46] },
  majuro: { shape: "shoulder", flip: true, at: [50, 38] },
};

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const SPARE = 20;
/** Brings a panel that opened partly off the screen back onto it. */
function bringBack(el: Element) {
  const { top, bottom } = el.getBoundingClientRect();
  const by = top < SPARE ? top - SPARE : bottom > window.innerHeight - SPARE ? Math.min(bottom - window.innerHeight + SPARE, top - SPARE) : 0;
  if (by !== 0) window.scrollBy({ top: by, behavior: still() ? "instant" : "smooth" });
}

/** The red patch: one shape on a phone, another on a wide screen. */
const Red = ({ className }: { className: string }) => (
  <>
    <Spot shape="shoulder" m={SHOULDER} className={`red-spot on-phone ${className}`} />
    <Spot shape="cheek" className={`red-spot on-wide ${className}`} />
  </>
);

function Grown({ island, from, onClose }: { island: Island; from?: DOMRect; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const ask = useAsk();
  const keep = useKeep();
  const offices = contactsFor(island, "both");

  useEffect(() => {
    const el = box.current;
    if (!el || !text.current) return;
    heading.current?.focus({ preventScroll: true });
    bringBack(text.current);
    if (still() || !from) return;
    // The spot starts exactly over the one that was touched, then grows into the open panel.
    const to = el.getBoundingClientRect();
    for (const spot of el.querySelectorAll(".grown-spot")) {
      spot.animate(
        [
          { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})` },
          { transform: "none" },
        ],
        { duration: 300, easing: "cubic-bezier(0.32, 0.72, 0, 1)" },
      );
    }
  }, [island.id, from]);

  return (
    <div ref={box} id="place" className="grown" data-flies={from ? "" : undefined} role="group" aria-label={island.name}>
      <Red className="grown-spot" />
      <div ref={text} className="grown-text on-dark">
        <h2 ref={heading} tabIndex={-1}>
          {island.name}
        </h2>
        <p>{aboutPlace(island)}</p>
        <div className="grown-row">
          <button type="button" className="btn-white" onClick={() => ask(`island:${island.id}`)}>
            Ask about ordering
          </button>
        </div>
        <div className="grown-row">
          {offices.map((office) => (
            <a key={office.phone} href={tel(office.phone)}>
              {(offices.length > 1 || office.office.endsWith("office")) && <small>{office.office.endsWith("office") ? `Suggested: ${office.office}` : office.office}</small>}
              <span>{office.phone}</span>
            </a>
          ))}
        </div>
        <div className="grown-row">
          <Link to={keep(`/${SLUG}/products`)}>See products</Link>
          <button type="button" className="grown-close" onClick={onClose}>
            Other places
          </button>
        </div>
      </div>
    </div>
  );
}

type View = "shut" | "offices" | "place";
interface Step {
  /** They came here from the step before it, so closing is going back. */
  opened?: boolean;
}

/**
 * The one spot splits into ten, each starting where the finger is, and gathers again on closing.
 * A second tap halfway turns the same motion around.
 */
function useSplit() {
  const isles = useRef<HTMLUListElement>(null);
  const control = useRef<HTMLButtonElement>(null);
  const running = useRef<Animation[]>([]);
  const stop = () => {
    running.current.forEach((a) => a.cancel());
    running.current = [];
    isles.current?.removeAttribute("data-moving");
  };
  const move = (open: boolean) => {
    const list = isles.current;
    if (!list || !control.current || still()) return stop();
    // Before anything is measured, so the headline's fade starts knowing the ten are on their way.
    list.setAttribute("data-moving", "");
    const from = control.current.getBoundingClientRect();
    if (running.current.length > 0) {
      running.current.forEach((a) => a.reverse());
      return;
    }
    const all: Animation[] = [];
    list.querySelectorAll("button").forEach((button, i) => {
      const to = button.getBoundingClientRect();
      const x = from.left + from.width / 2 - to.left - to.width / 2;
      const y = from.top + from.height / 2 - to.top - to.height / 2;
      const time = { duration: 380, delay: i * 12, fill: "both" as const };
      all.push(
        button.animate([{ transform: `translate(${x}px, ${y}px) scale(${(from.width / to.width) * 0.86}, ${(from.height / to.height) * 0.86})` }, { transform: "none" }], { ...time, easing: "cubic-bezier(0.32, 0.72, 0, 1)" }),
      );
      const name = button.querySelector("span");
      if (name) all.push(name.animate([{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }], time));
    });
    running.current = all;
    if (!open) all.forEach((a) => a.reverse());
    void Promise.all(all.map((a) => a.finished)).then(
      () => {
        if (running.current === all) stop();
      },
      () => {},
    );
  };
  return { isles, control, move, stop };
}

/** The opening: her, what we supply, and one spot that opens into ten places. */
export function HideMap() {
  const keep = useKeep();
  const navigate = useNavigate();
  const { pathname, state, key: visit } = useLocation();
  const [params] = useSearchParams();
  const { isles, control, move, stop } = useSplit();
  const heading = useRef<HTMLHeadingElement>(null);
  const from = useRef<DOMRect | undefined>(undefined);
  // What's open lives in the address (?offices=1, then ?place=...), so the phone's Back button closes it one step at a time.
  const open = islandFor(params.get("place"));
  const view: View = open ? "place" : params.has("offices") ? "offices" : "shut";
  const asking = params.has("ask");
  const opened = (state as Step | null)?.opened === true;

  // One step for each tap. A second tap can land before the page has caught up with the first.
  const since = useRef(0);
  const closing = useRef(false);
  useEffect(() => {
    closing.current = false;
  }, [visit]);
  function go(search: string, replace: boolean) {
    if (window.location.search === search) return;
    void navigate(`${pathname}${search}`, { replace, state: { opened: !replace } satisfies Step, preventScrollReset: true });
  }
  function show(island: Island, button: HTMLButtonElement) {
    // The spots leave from under the finger, so a double tap on the first one would pick a place by accident.
    if (performance.now() - since.current < 280) return;
    // The spot they touch now is their place, whatever an earlier inquiry said.
    pickPlace(null);
    from.current = button.getBoundingClientRect();
    go(`?place=${island.id}`, false);
  }
  function close() {
    if (closing.current) return;
    closing.current = true;
    if (opened) void navigate(-1);
    // Straight from a link: there's no step before it to go back to.
    else go(view === "place" ? "?offices=1" : "", true);
  }
  // Escape works from anywhere on the page. An inquiry on top closes first.
  const leave = useRef(close);
  useEffect(() => {
    leave.current = close;
  });
  useEffect(() => {
    if (view === "shut" || asking) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) leave.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [view, asking]);

  const last = useRef<{ view: View; place?: string }>({ view });
  useLayoutEffect(() => {
    const before = last.current;
    last.current = { view, place: open?.id };
    if (before.view === view) return;
    if (view === "offices" && before.view === "shut") {
      since.current = performance.now();
      move(true);
    }
    else if (view === "shut" && before.view === "offices") move(false);
    else stop();
    // The focus goes to what opened, and back to what was touched.
    if (view === "shut") control.current?.focus({ preventScroll: true });
    if (view !== "offices") return;
    const spot = before.view === "place" ? isles.current?.querySelector<HTMLButtonElement>(`[data-isle="${before.place}"]`) : heading.current;
    spot?.focus({ preventScroll: true });
    if (heading.current) bringBack(heading.current);
  });

  return (
    <section className="hide" data-view={view}>
      <div className="hide-in">
        <div className="big on-dark">
          <Spot shape="cheek" className="big-spot" />
          <div className="big-text">
            <h1>
              Milk, water, ice cream and <Coke />.
            </h1>
            <p>
              For Guam and Micronesia, from Foremost Foods and <Coke /> Beverage Co. (Guam).
            </p>
            <div className="btns">
              <Link className="btn-red" to={keep(`/${SLUG}/products`)}>
                Find a product
              </Link>
            </div>
          </div>
        </div>
        <Cow className="hide-cow" alt="Chamoorita, the black and white cow statue outside our Barrigada Heights office" sizes={site.imagery.hero.sizes} />
        <button ref={control} type="button" className="hide-find" aria-expanded={view !== "shut"} aria-controls="isles" onClick={() => go("?offices=1", false)}>
          <Spot shape="shoulder" flip />
          <span>
            <span className="nowrap">Find my</span> island office
          </span>
        </button>
        <div className="isles-head">
          <h2 ref={heading} tabIndex={-1}>
            Pick your place
          </h2>
          <button type="button" onClick={close}>
            Close
          </button>
        </div>
        <ul ref={isles} id="isles" className="isles" aria-label="Places we supply">
          {ISLANDS.map((island) => {
            const p = PLACES[island.id];
            if (!p) return null;
            return (
              <li key={island.id}>
                <button type="button" data-isle={island.id} onClick={(e) => show(island, e.currentTarget)}>
                  <Spot shape={p.shape} flip={p.flip} turn={p.turn} m={p.fit} />
                  <span style={{ left: `${p.at[0]}%`, top: `${p.at[1]}%` }}>{island.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {open && <Grown key={open.id} island={open} from={from.current} onClose={close} />}
      </div>
    </section>
  );
}
