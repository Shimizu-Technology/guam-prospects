import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { useLocation } from "react-router";
import { home as copy } from "./copy";
import { line } from "./goods";
import { useSite } from "./lang";
import { Goods, type GoodsId } from "./art/Goods";
import { Plane, Ship } from "./art/Vehicles";
import { Cloud, Harmon, Tokyo } from "./art/Places";
import { SiteLink } from "./SiteLink";

const PICKS: GoodsId[] = ["fish", "produce", "rice", "soy", "noodles", "tofu", "seaweed", "frozen-foods"];

/** What was picked and how far the shelf was moved, for each visit in the history, so Back finds it as it was. */
const visits = new Map<string, { picked: GoodsId | null; moved: number }>();

/**
 * One view cut by the horizon. The still picture is the arrival: both vehicles at the Harmon end.
 * Picking an ingredient restarts the trip from Tokyo with that ingredient in the holds.
 */
export function Scene() {
  const { t, plain, ask } = useSite();
  const scene = useRef<HTMLElement>(null);
  const shelf = useRef<HTMLUListElement>(null);
  const askButton = useRef<HTMLButtonElement>(null);
  const { key } = useLocation();
  const [picked, setPicked] = useState<GoodsId | null>(() => visits.get(key)?.picked ?? null);
  const [trip, setTrip] = useState(0);
  const item = picked ? line(picked) : null;
  /** The line on the shelf that a tap on a small hold was for. */
  const [pointed, setPointed] = useState<GoodsId | null>(null);

  // Switching language gives the visit a new key, so it is written down under whichever one it has now.
  const visit = useRef({ picked, moved: visits.get(key)?.moved ?? 0 });
  useLayoutEffect(() => {
    if (shelf.current && visit.current.moved) shelf.current.scrollTo({ left: visit.current.moved, behavior: "instant" });
  }, []);
  useEffect(() => {
    visit.current.picked = picked;
    visits.set(key, visit.current);
  }, [key, picked]);

  /** Where the shelf stood when a line was tapped. On a short phone the drawing then gets smaller, and the shelf must not jump from under the finger. */
  const stood = useRef<number>(undefined);
  const [turn, setTurn] = useState(0);
  function pick(id: GoodsId) {
    setPointed(null);
    stood.current = shelf.current?.getBoundingClientRect().top;
    // The picked line again takes the pick back, and the page is as it was at first.
    if (id === picked) setPicked(null);
    else {
      setPicked(id);
      setTrip((n) => n + 1);
    }
    setTurn((n) => n + 1);
  }
  useLayoutEffect(() => {
    if (!turn) return;
    const now = shelf.current?.getBoundingClientRect().top;
    if (now !== undefined && stood.current !== undefined && Math.abs(now - stood.current) > 1) window.scrollBy({ top: now - stood.current, behavior: "instant" });
    show();
  }, [turn]);

  /** Scrolled down to the shelf, the reader would miss the trip. Bring back as much of it as fits above the shelf. */
  function show() {
    const box = scene.current?.getBoundingClientRect();
    if (!box) return;
    const top = box.top + window.scrollY - (document.querySelector<HTMLElement>(".spe-header")?.offsetHeight ?? 0);
    const target = Math.max(0, Math.min(top, box.bottom + window.scrollY - window.innerHeight));
    if (window.scrollY <= target + 8) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: target, behavior: still ? "auto" : "smooth" });
  }

  /**
   * The hold was tapped where its bays are too small to choose from: bring that line on the shelf into view and mark it.
   * The same place again loads it, and a loaded hold has one thing in it, so a tap takes that back.
   */
  const leading = useRef(false);
  function point(id: GoodsId) {
    if (id === picked || id === pointed) return pick(id);
    const button = shelf.current?.children[PICKS.indexOf(id)]?.querySelector("button");
    if (!button) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    leading.current = true;
    button.focus({ preventScroll: true });
    leading.current = false;
    const behavior = still ? "auto" : "smooth";
    const row = shelf.current!;
    const box = button.getBoundingClientRect();
    // With the picture already on the screen only the shelf moves, never the page.
    if ((button.querySelector("svg")?.getBoundingClientRect().bottom ?? box.bottom) <= window.innerHeight) row.scrollBy({ left: box.left + box.width / 2 - row.getBoundingClientRect().left - row.clientWidth / 2, behavior });
    else button.scrollIntoView({ block: "nearest", inline: "center", behavior });
    setPointed(id);
  }

  /** From the keyboard, the next stop after a pick is its own "Ask us", and the one after that is the next line. */
  const across = useRef(false);
  /** The sheet gives the focus back to "Ask us", and Shift and Tab still leads to the picked line. */
  const asked = useRef(false);
  const press = (e: KeyboardEvent, id: GoodsId) => {
    if (e.key !== "Tab" || e.shiftKey || picked !== id) return;
    e.preventDefault();
    across.current = true;
    askButton.current?.focus();
  };
  const pressAsk = (e: KeyboardEvent) => {
    if (e.key !== "Tab" || !across.current) return;
    const stops = [...(shelf.current?.querySelectorAll<HTMLElement>("button, a") ?? [])];
    const at = stops.findIndex((stop) => stop.getAttribute("aria-pressed") === "true");
    e.preventDefault();
    stops[e.shiftKey ? at : at + 1]?.focus();
  };

  const planeCargo: GoodsId[] = picked ? [picked, picked, picked] : ["fish", "produce", "tofu"];
  const shipCargo: GoodsId[] = picked ? [picked, picked, picked, picked] : ["rice", "soy", "noodles", "seaweed"];

  return (
    <section ref={scene} className="spe-scene" data-place="scene" data-trip={trip > 0 || undefined}>
      <div className="spe-view">
        <h1 className="spe-h1">
          <span>{t(copy.air)} </span>
          <span>{t(copy.sea)}</span>
        </h1>
        <div className="spe-picture" role="img" aria-label={plain(copy.scene)}>
          <Cloud className="spe-cloud spe-cloud-a" />
          <Cloud className="spe-cloud spe-cloud-b" />
          <Tokyo className="spe-tokyo" />
          <Harmon key={`h${trip}`} className="spe-harmon" arrived={picked ?? undefined} />
          <span className="spe-glint" />
          <div key={`p${trip}`} className="spe-plane">
            <Plane cargo={planeCargo} />
            <Holds cargo={planeCargo} pick={pick} point={point} />
          </div>
          <div key={`s${trip}`} className="spe-ship">
            <Ship cargo={shipCargo} />
            <Holds cargo={shipCargo} pick={pick} point={point} />
          </div>
        </div>
        <p className="spe-place spe-place-tokyo">{t(copy.tokyo)}</p>
        <p className="spe-place">{t(copy.harmon)}</p>
      </div>

      <div className="spe-say" aria-live="polite" data-picked={picked ?? undefined}>
        {item ? (
          <>
            <h2>{t(item.name)}</h2>
            <p>{t(copy.picked)}</p>
            <button ref={askButton} type="button" className="spe-button" onClick={() => ((asked.current = true), ask({ line: item.id }))} onKeyDown={pressAsk} onFocus={() => asked.current && ((across.current = true), (asked.current = false))} onBlur={() => (across.current = false)}>
              {t(copy.ask)}
            </button>
          </>
        ) : (
          <>
            <p className="spe-lead">{t(pointed ? copy.outlined : copy.service)}</p>
            {/* The hint is two lines in Japanese, and the shelf below mustn't move. */}
            {!pointed && <p>{t(copy.buyers)}</p>}
          </>
        )}
      </div>

      <div className="spe-pick">
        <div className="spe-pick-head">
          <h2 id="pick">{t(copy.pick)}</h2>
          <p className="spe-pick-how">{t(copy.pickHow)}</p>
          <p>
            <SiteLink to="range" className="spe-link">
              {t(copy.search)}
            </SiteLink>
            <button type="button" className="spe-link" onClick={() => ask({ topic: "general" })}>
              {t(item ? copy.askOther : copy.ask)}
            </button>
          </p>
        </div>
        <ul ref={shelf} aria-labelledby="pick" onScroll={(e) => (visit.current.moved = e.currentTarget.scrollLeft)} onFocus={(e) => !leading.current && e.target.matches(":focus-visible") && e.target.scrollIntoView({ block: "nearest", inline: "center" })}>
          {PICKS.map((id) => (
            <li key={id}>
              <button type="button" aria-pressed={picked === id} data-pointed={pointed === id || undefined} onBlur={() => setPointed(null)} onClick={() => pick(id)} onKeyDown={(e) => press(e, id)}>
                <Goods id={id} />
                <span>{t(line(id).short)}</span>
              </button>
            </li>
          ))}
          <li className="spe-pick-all">
            <SiteLink to="range">{t(copy.all)}</SiteLink>
          </li>
        </ul>
        <p className="spe-pick-note">{t(copy.pickNote)}</p>
      </div>
    </section>
  );
}

/**
 * The goods in a hold can be tapped too. It is a shortcut to the shelf below, which has the same lines under
 * their names for the keyboard and for screen readers. Where a bay is drawn too small for a finger, the hold
 * is one target, and it leads to that line on the shelf.
 */
function Holds({ cargo, pick, point }: { cargo: GoodsId[]; pick: (id: GoodsId) => void; point: (id: GoodsId) => void }) {
  const whole = (e: MouseEvent<HTMLButtonElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    // The ship's last bay is drawn a little wider than the other three.
    const at = Math.floor(((e.clientX - box.left) / box.width) * (cargo.length === 4 ? 424 / 104 : cargo.length));
    point(cargo[Math.max(0, Math.min(cargo.length - 1, at))]!);
  };
  return (
    // The focus stays on the outlined line, so a second tap here still knows which one it was.
    <div className="spe-holds" aria-hidden="true" data-bays={cargo.length} onMouseDown={(e) => e.preventDefault()}>
      <div>
        {cargo.map((id, i) => (
          <button key={i} type="button" tabIndex={-1} onClick={() => pick(id)} />
        ))}
      </div>
      <button type="button" tabIndex={-1} onClick={whole} />
    </div>
  );
}
