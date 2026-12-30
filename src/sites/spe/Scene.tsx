import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useLocation } from "react-router";
import { home as copy } from "./copy";
import { line } from "./goods";
import { useSite } from "./lang";
import { Goods, type GoodsId } from "./art/Goods";
import { Plane, PLANE_HOLD, Ship, SHIP_HOLD } from "./art/Vehicles";
import { Cloud, Harmon, Tokyo } from "./art/Places";
import { SiteLink } from "./SiteLink";

const PICKS: GoodsId[] = ["fish", "produce", "rice", "soy", "noodles", "tofu", "seaweed", "frozen-foods"];
/** What each comes in with. A pick lights its bay, or takes the place of the one in the second bay. */
const BY_AIR: GoodsId[] = ["fish", "produce", "tofu"];
const BY_SEA: GoodsId[] = ["rice", "soy", "noodles", "seaweed"];

/** What was picked and how far the shelf was moved, for each visit in the history, so Back finds it as it was. */
const visits = new Map<string, { picked: GoodsId | null; moved: number }>();

/** The plane and the ship come in once, when the page is first opened. After that they are there. */
let arrived = false;

/**
 * One view cut by the horizon: the plane and the ship come in from Tokyo, and stay at the Harmon end.
 * Picking an ingredient changes what is in their holds and the words over the shelf. Nothing else moves, and never the page.
 */
export function Scene() {
  const { t, plain, ask } = useSite();
  const shelf = useRef<HTMLUListElement>(null);
  const askButton = useRef<HTMLButtonElement>(null);
  const { key } = useLocation();
  const [picked, setPicked] = useState<GoodsId | null>(() => visits.get(key)?.picked ?? null);
  const [arriving, setArriving] = useState(() => !arrived);
  useEffect(() => {
    arrived = true;
  }, []);
  const item = picked ? line(picked) : null;

  // Switching language gives the visit a new key, so it is written down under whichever one it has now.
  const visit = useRef({ picked, moved: visits.get(key)?.moved ?? 0 });
  useLayoutEffect(() => {
    if (shelf.current && visit.current.moved) shelf.current.scrollTo({ left: visit.current.moved, behavior: "instant" });
  }, []);
  useEffect(() => {
    visit.current.picked = picked;
    visits.set(key, visit.current);
  }, [key, picked]);

  /** The picked line again takes the pick back. A double tap is one tap, whichever way it went. */
  const last = useRef<{ id?: GoodsId; at: number }>({ at: 0 });
  const pick = (id: GoodsId) => {
    const at = performance.now();
    if (last.current.id === id && at - last.current.at < 600) return;
    last.current = { id, at };
    setPicked((was) => (was === id ? null : id));
  };

  /** Picked in a hold: its line on the shelf slides into view, sideways only. */
  function pickInHold(id: GoodsId) {
    pick(id);
    const row = shelf.current;
    const tile = row?.children[PICKS.indexOf(id)]?.getBoundingClientRect();
    if (!row || !tile) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollBy({ left: tile.left + tile.width / 2 - row.getBoundingClientRect().left - row.clientWidth / 2, behavior: still ? "auto" : "smooth" });
  }

  /** From the keyboard, the next stop after a pick is its own "Ask us", and the one after that is the next line. */
  const across = useRef(false);
  /** The sheet gives the focus back to "Ask us", and Shift and Tab still leads to the picked line. */
  const asked = useRef(false);
  const press = (e: KeyboardEvent, id: GoodsId) => {
    if (e.key !== "Tab" || e.shiftKey || picked !== id) return;
    e.preventDefault();
    across.current = true;
    askButton.current?.focus({ preventScroll: true });
    // Only as far as it takes to clear the header.
    askButton.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  };
  const pressAsk = (e: KeyboardEvent) => {
    if (e.key !== "Tab" || !across.current) return;
    const stops = [...(shelf.current?.querySelectorAll<HTMLElement>("button, a") ?? [])];
    const at = stops.findIndex((stop) => stop.getAttribute("aria-pressed") === "true");
    e.preventDefault();
    stops[e.shiftKey ? at : at + 1]?.focus();
  };

  return (
    <section className="spe-scene" data-place="scene" data-arriving={arriving || undefined}>
      <div className="spe-view">
        <h1 className="spe-h1">
          <span>{t(copy.air)} </span>
          <span>{t(copy.sea)}</span>
        </h1>
        <div className="spe-picture" role="img" aria-label={plain(copy.scene)}>
          <Backdrop />
          <div className="spe-plane">
            <div>
              <Plane />
              <Load hold={PLANE_HOLD} base={BY_AIR} picked={picked} pick={pickInHold} />
            </div>
          </div>
          <div className="spe-ship" onAnimationEnd={(e) => e.target === e.currentTarget && setArriving(false)}>
            <div>
              <Ship />
              <Load hold={SHIP_HOLD} base={BY_SEA} picked={picked} pick={pickInHold} />
            </div>
          </div>
        </div>
        <p className="spe-place spe-place-tokyo">{t(copy.tokyo)}</p>
        <p className="spe-place">{t(copy.harmon)}</p>
      </div>

      <div className="spe-say">
        <p className="spe-lead">{t(copy.service)}</p>
        <p>{t(copy.buyers)}</p>
      </div>

      <div className="spe-pick">
        {/* The same height with and without a pick, so the shelf under it never moves. */}
        <div className="spe-pick-head" aria-live="polite" data-picked={picked ?? undefined}>
          {item ? (
            <>
              <h2>{t(item.name)}</h2>
              <button ref={askButton} type="button" className="spe-button" onClick={() => ((asked.current = true), ask({ line: item.id }))} onKeyDown={pressAsk} onFocus={() => asked.current && ((across.current = true), (asked.current = false))} onBlur={() => (across.current = false)}>
                {t(copy.ask)}
              </button>
              <p>{t(copy.picked)}</p>
            </>
          ) : (
            <>
              <h2>{t(copy.pick)}</h2>
              <p className="spe-pick-how">{t(copy.pickHow)}</p>
              <p className="spe-pick-links">
                <SiteLink to="range" className="spe-link">
                  {t(copy.search)}
                </SiteLink>
                <button type="button" className="spe-link" onClick={() => ask({ topic: "general" })}>
                  {t(copy.ask)}
                </button>
              </p>
            </>
          )}
        </div>
        <ul
          ref={shelf}
          aria-label={plain(copy.pick)}
          onScroll={(e) => (visit.current.moved = e.currentTarget.scrollLeft)}
          onFocus={(e) => e.target.matches(":focus-visible") && e.target.scrollIntoView({ block: "nearest", inline: "center" })}
        >
          {PICKS.map((id) => (
            <li key={id}>
              <button type="button" aria-pressed={picked === id} onClick={() => pick(id)} onKeyDown={(e) => press(e, id)}>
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

/** Everything that never changes. Apart, so a pick doesn't draw it again. */
const Backdrop = memo(function Backdrop() {
  return (
    <>
      <Cloud className="spe-cloud spe-cloud-a" />
      <Cloud className="spe-cloud spe-cloud-b" />
      <Tokyo className="spe-tokyo" />
      <Harmon className="spe-harmon" />
      <span className="spe-glint" />
    </>
  );
});

const pc = (part: number, whole: number) => `${(part / whole) * 100}%`;

/**
 * The goods in a hold, laid over its drawing so only the bay that changes is drawn again.
 * They can be tapped too, as a shortcut to the shelf below, which has the same lines under
 * their names for the keyboard and for screen readers.
 */
function Load({ hold: { width, height, bays }, base, picked, pick }: { hold: typeof PLANE_HOLD; base: GoodsId[]; picked: GoodsId | null; pick: (id: GoodsId) => void }) {
  const cargo = picked && !base.includes(picked) ? base.map((id, i) => (i === 1 ? picked : id)) : base;
  return (
    <div className="spe-load" aria-hidden="true" data-picked={picked ? "" : undefined}>
      {bays.map(([x, y, w, h], i) => {
        const id = cargo[i]!;
        const place: CSSProperties = { left: pc(x, width), top: pc(y, height), width: pc(w, width), height: pc(h, height) };
        return (
          <span key={i} style={place} data-lit={id === picked || undefined}>
            <Goods key={id} id={id} className={id === base[i] ? undefined : "spe-loaded"} />
          </span>
        );
      })}
      {/* A button for each food in its bay: when the food changes so does the button, and a double tap can't pick what took its place. */}
      {bays.map(([x, y, w, h], i) => (
        <button key={`${i}-${cargo[i]}`} type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(cargo[i]!)} style={{ left: pc(x, width), width: pc((bays[i + 1]?.[0] ?? x + w) - x, width), top: pc(y + h / 2, height) }} />
      ))}
    </div>
  );
}
