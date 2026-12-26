import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { useLocation, useNavigationType, useSearchParams } from "react-router";
import { GoodArt } from "./art";
import { SHIP, ShipDrawing } from "./art/Ship";
import { askFood, askHold, useAsk } from "./ask";
import { GOODS, HOLDS, SOURCE_LINE, goodOf, holdOf, isHold, many, said, type Good, type HoldId } from "./data";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const glide = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const quick = (t: number) => 1 - (1 - t) ** 3;
/** Where the opening picture starts on a phone, in drawing units: with the edge of the bow and its anchor in view. */
const START = 60;
const home = (el: HTMLElement) => (el.clientWidth < 700 ? (START * el.scrollWidth) / SHIP.width : 0);
/** The nearest place to stop where neither edge of the screen cuts through a food's name. */
function clear(el: HTMLElement, to: number): number {
  const last = el.scrollWidth - el.clientWidth;
  const zero = el.getBoundingClientRect().left - el.scrollLeft;
  const names = Array.from(el.querySelectorAll(".qd-good > span"), (name) => name.getBoundingClientRect()).map(({ left, right }) => [left - zero - 3, right - zero + 3] as const);
  const cut = (at: number) => names.some(([left, right]) => (left < at && right > at) || (left < at + el.clientWidth && right > at + el.clientWidth));
  for (let by = 0; by < 130; by += 2) for (const at of [to + by, to - by]) if (at >= 0 && at <= last && !cut(at)) return at;
  return to;
}
const centerOf = (good: Good) => holdOf(good.hold).x - SHIP.left + good.x + (good.w * good.s) / 2;

const ALONG = [
  { by: -1, label: "Back along the ship", d: "M13 3L6 10L13 17" },
  { by: 1, label: "Further along the ship", d: "M7 3L14 10L7 17" },
] as const;

/** How the ship moves. Left out on the shortest phones, where its arrow says it. */
const Swipe = () => (
  <span className="qd-swipe">
    <span className="qd-touch">Swipe</span>
    <span className="qd-mouse">Drag</span> the ship.
  </span>
);

type Trip = "jump" | "quick" | "glide";

/**
 * The opening: one long drawing you travel along. It is a plain sideways scroller, so touch,
 * trackpad and Tab all work on their own; the hold names, edge arrows, arrow keys and mouse drag move the same scroll.
 */
export function Cutaway() {
  const [params, setParams] = useSearchParams();
  const { key, state } = useLocation();
  const wasBack = useNavigationType() === "POP";
  const wanted = params.get("hold");
  const picked = goodOf(params.get("item"));
  const asked: HoldId = picked?.hold ?? (isHold(wanted) ? wanted : "frozen");
  // What you're looking at now. A chosen food brings its own hold, so the two can't disagree, and
  // everything on screen is read from here. The address follows a moment later.
  const [here, setHere] = useState<{ hold: HoldId; item: string | null }>({ hold: asked, item: picked?.id ?? null });
  const mine = goodOf(here.item);
  const hold = holdOf(mine?.hold ?? here.hold);
  const [ends, setEnds] = useState({ start: true, end: false });
  const ask = useAsk();

  const view = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const arrows = useRef<HTMLDivElement>(null);
  const trip = useRef(0);
  /** Where the current trip ends, so quick taps on an edge arrow add up. */
  const goal = useRef(0);
  /** True while the scroll is where a button, key or link put it, so its hold is already known. */
  const aimed = useRef(false);
  const later = useRef(0);
  /** The first and last places to stop, at this width. */
  const rests = useRef({ of: 0, first: 0, last: 0 });
  /** Coasting after a drag. A tap then only stops the ship. */
  const coasting = useRef(false);
  const caught = useRef(false);
  const drag = useRef<{ x: number; from: number; moved: boolean; last: number; at: number; speed: number } | null>(null);

  const unit = () => (view.current?.scrollWidth ?? SHIP.width) / SHIP.width;

  const travel = useCallback((center: number, how: Trip = "glide", aim = true) => {
    const el = view.current;
    if (!el) return;
    cancelAnimationFrame(trip.current);
    trip.current = 0;
    aimed.current = aim;
    const to = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, center - el.clientWidth / 2));
    goal.current = to;
    let from = el.scrollLeft;
    if (how === "jump" || still() || Math.abs(to - from) < 2) {
      el.scrollLeft = to;
      return;
    }
    if (how === "quick") {
      // However fast the keys come, the thing in focus is on screen from the first frame.
      const reach = el.clientWidth * 0.3;
      from = Math.max(to - reach, Math.min(to + reach, from));
      el.scrollLeft = from;
    }
    // From far off it's a cut to the last stretch, so no other hold goes by under this one's name.
    if (how === "glide" && aim) {
      const reach = el.clientWidth * 0.6;
      from = Math.max(to - reach, Math.min(to + reach, from));
      el.scrollLeft = from;
    }
    const time = how === "quick" ? 220 : Math.min(1150, 420 + Math.abs(to - from) * 0.42);
    const curve = how === "quick" ? quick : glide;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, now - start) / time);
      el.scrollLeft = from + (to - from) * curve(t);
      trip.current = t < 1 ? requestAnimationFrame(step) : 0;
    };
    trip.current = requestAnimationFrame(step);
  }, []);

  /** Where a hold is seen from. One that fits is centered; a wider one opens at its forward bulkhead. The last goes on to the stern when most of its goods stay in view. */
  const restOf = useCallback((id: HoldId): number => {
    const el = view.current;
    if (!el) return 0;
    const { x, w } = holdOf(id);
    const u = unit();
    const last = el.scrollWidth - el.clientWidth;
    if (id === "frozen") return clear(el, home(el));
    if (id === "paper" && (x - SHIP.left + 200) * u > last) return clear(el, last);
    const from = (w + 40) * u <= el.clientWidth ? (x - SHIP.left + w / 2) * u - el.clientWidth / 2 : (x - SHIP.left - 20) * u;
    return clear(el, Math.max(0, Math.min(last, from)));
  }, []);
  const goToHold = useCallback((id: HoldId, how?: Trip) => travel(restOf(id) + (view.current?.clientWidth ?? 0) / 2, how), [restOf, travel]);

  // Arriving, Back, Forward and links from elsewhere move the ship. Addresses we wrote ourselves don't.
  const seen = useRef("");
  useLayoutEffect(() => {
    if (seen.current === key) return;
    const first = seen.current === "";
    seen.current = key;
    if (!first && !wasBack && (state as { ship?: boolean } | null)?.ship) return;
    window.clearTimeout(later.current);
    setHere({ hold: asked, item: picked?.id ?? null });
    if (picked) travel(centerOf(picked) * unit(), first ? "jump" : "glide");
    else goToHold(asked, first ? "jump" : "glide");
    // A keyboard left on something that's now off the screen goes to what came back.
    const root = view.current?.closest("section");
    const target = root?.querySelector<HTMLElement>(picked ? `[data-id="${picked.id}"]` : `[data-hold="${asked}"]`);
    if (!first && target && root?.contains(document.activeElement)) target.focus({ preventScroll: true });
  }, [key, state, wasBack, asked, picked, goToHold, travel]);

  const write = useCallback(
    (hold: HoldId, item: string | null, replace: boolean) => {
      window.clearTimeout(later.current);
      setParams(
        () => {
          const next = new URLSearchParams();
          const at = goodOf(item)?.hold ?? hold;
          if (at !== "frozen") next.set("hold", at);
          if (item) next.set("item", item);
          return next;
        },
        { replace, state: { ship: true } },
      );
    },
    [setParams],
  );

  /** Show it now, and write the address once things settle. */
  function look(hold: HoldId, item: string | null) {
    setHere({ hold, item });
    window.clearTimeout(later.current);
    later.current = window.setTimeout(() => {
      // While the Ask sheet is open the newest history entry is the sheet's.
      if (!window.history.state?.kitSheet) write(hold, item, true);
    }, 120);
  }

  function pickHold(id: HoldId) {
    goToHold(id);
    setHere({ hold: id, item: null });
    if (id !== hold.id || mine) write(id, null, id === hold.id);
  }

  function onScroll() {
    const el = view.current;
    if (!el) return;
    // Nothing to pick lies forward of the first view or aft of the last.
    if (rests.current.of !== el.clientWidth) rests.current = { of: el.clientWidth, first: restOf("frozen"), last: restOf("paper") };
    const start = el.scrollLeft <= rests.current.first + 8;
    const end = el.scrollLeft >= rests.current.last - 8;
    if (start !== ends.start || end !== ends.end) {
      // An arrow with nowhere left to go hands the keyboard to the other one.
      const [back, on] = Array.from(arrows.current?.children ?? []) as HTMLElement[];
      const gone = start ? back : end ? on : undefined;
      const other = start ? on : back;
      if (gone && other && gone === document.activeElement) {
        other.hidden = false;
        other.focus({ preventScroll: true });
      }
      setEnds({ start, end });
    }
    if (aimed.current) return;
    // A chosen food keeps its hold for as long as it can be seen. After that it's the hold filling most of the view.
    const from = el.scrollLeft / unit() + SHIP.left;
    const to = from + el.clientWidth / unit();
    const seen = ({ x, w }: { x: number; w: number }) => Math.min(to, x + w) - Math.max(from, x);
    if (mine) {
      const wide = mine.w * mine.s;
      if (seen({ x: holdOf(mine.hold).x + mine.x, w: wide }) > wide / 4) return;
    }
    const at = HOLDS.reduce((most, one) => (seen(one) > seen(most) ? one : most));
    if (mine || at.id !== here.hold) look(at.id, null);
  }
  // Turning a phone changes the ship's size. Stay in the same place on it.
  useEffect(() => {
    const el = view.current;
    if (!el) return;
    let wide = el.scrollWidth;
    let across = el.clientWidth;
    const sized = new ResizeObserver(() => {
      if (el.scrollWidth === wide && el.clientWidth === across) return;
      const center = ((el.scrollLeft + across / 2) / wide) * el.scrollWidth;
      wide = el.scrollWidth;
      across = el.clientWidth;
      travel(center, "jump", aimed.current);
    });
    sized.observe(el);
    return () => sized.disconnect();
  }, [travel]);
  useEffect(
    () => () => {
      cancelAnimationFrame(trip.current);
      window.clearTimeout(later.current);
    },
    [],
  );

  /** The visitor has the wheel. */
  function stop() {
    caught.current = coasting.current && trip.current > 0;
    coasting.current = false;
    cancelAnimationFrame(trip.current);
    trip.current = 0;
    aimed.current = false;
  }

  function onDown(e: PointerEvent<HTMLDivElement>) {
    stop();
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag.current = { x: e.clientX, from: e.currentTarget.scrollLeft, moved: false, last: e.clientX, at: e.timeStamp, speed: 0 };
  }
  function onMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.abs(e.clientX - d.x) > 5) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.dataset.dragging = "";
    }
    if (!d.moved) return;
    d.speed = d.speed * 0.6 + (d.last - e.clientX) * 0.4;
    d.last = e.clientX;
    d.at = e.timeStamp;
    e.currentTarget.scrollLeft = d.from - (e.clientX - d.x);
  }
  function onUp(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    delete e.currentTarget.dataset.dragging;
    // Let go on the move and it glides on. Held still first, it stays.
    if (d.moved && !still() && Math.abs(d.speed) > 2 && e.timeStamp - d.at < 80) {
      travel(e.currentTarget.scrollLeft + e.currentTarget.clientWidth / 2 + d.speed * 8, "glide", false);
      coasting.current = true;
    }
    // The click that ends a drag comes right after this; let it see that it was a drag.
    window.setTimeout(() => (drag.current = null));
  }

  /** One tap asks. The tag stays on the food when the question is closed. */
  function pick(good: Good) {
    if (drag.current?.moved || caught.current) return;
    ask(askFood(good));
    setHere({ hold: good.hold, item: good.id });
    write(good.hold, good.id, true);
  }

  function step(e: KeyboardEvent, by: number) {
    const target = e.target as HTMLElement;
    const inTabs = tabs.current?.contains(target);
    const root = inTabs ? tabs.current : view.current;
    const buttons = Array.from(root?.querySelectorAll<HTMLButtonElement>("button") ?? []);
    const at = buttons.indexOf(target as HTMLButtonElement);
    const next = at < 0 ? undefined : buttons[at + by];
    if (!next) return;
    e.preventDefault();
    next.focus({ preventScroll: true });
    if (inTabs) return next.click();
    const good = goodOf(next.dataset.id ?? null);
    if (!good) return;
    travel(centerOf(good) * unit(), "quick");
    look(good.hold, good.id);
  }
  function onKey(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight") step(e, 1);
    if (e.key === "ArrowLeft") step(e, -1);
  }

  /** Tab brings a food that's partly off the screen to the middle, its name included. */
  function onFocus(good: Good, button: HTMLElement) {
    const el = view.current;
    if (!el || !button.matches(":focus-visible")) return;
    const { left, right } = el.getBoundingClientRect();
    const cut = [...button.children].some((part) => part.getBoundingClientRect().left < left + 2 || part.getBoundingClientRect().right > right - 2);
    if (cut) travel(centerOf(good) * unit(), "quick");
  }

  /** One screen along, less a sliver to keep your place. */
  function along(by: 1 | -1) {
    const el = view.current;
    if (!el) return;
    travel((trip.current ? goal.current : el.scrollLeft) + el.clientWidth / 2 + by * (el.clientWidth - 12), "glide", false);
  }

  return (
    <section className="qd-open" aria-label="Foods we’ve supplied, hold by hold" onKeyDown={onKey}>
      <div className="qd-stage">
        <div
          ref={view}
          className="qd-view"
          onScroll={onScroll}
          onWheel={stop}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <div className="qd-hull">
            <ShipDrawing />
            {GOODS.map((good) => (
              <button
                key={good.id}
                type="button"
                className="qd-good"
                data-on={good.on}
                data-id={good.id}
                aria-current={mine === good || undefined}
                // Tab goes through the hold you're looking into; the arrow keys go through the whole ship.
                tabIndex={good.hold === hold.id ? 0 : -1}
                style={{ "--x": holdOf(good.hold).x - SHIP.left + good.x, "--y": good.y, "--w": good.w * good.s, "--h": good.h * good.s } as CSSProperties}
                onClick={() => pick(good)}
                onFocus={(e) => onFocus(good, e.currentTarget)}
                onDragStart={(e) => e.preventDefault()}
              >
                <GoodArt good={good} />
                <span>{good.name}</span>
                {mine === good && (
                  <b className="qd-tag" aria-hidden="true">
                    Ask
                  </b>
                )}
              </button>
            ))}
          </div>
        </div>
        <div ref={arrows}>
          {ALONG.map(({ by, label, d }) => (
            <button key={by} type="button" className="qd-along" data-by={by} aria-label={label} hidden={by < 0 ? ends.start : ends.end} onClick={() => along(by)}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d={d} />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <div className="qd-sea">
        <div className="qd-wrap qd-sea-in">
          <div className="qd-tabs" ref={tabs} role="group" aria-label="Holds">
            {HOLDS.map(({ id, name }) => (
              <button key={id} type="button" data-hold={id} aria-pressed={id === hold.id} onClick={() => pickHold(id)}>
                {name}
              </button>
            ))}
          </div>
          <p className="qd-says" aria-live="polite">
            {hold.id === "paper" ? (
              <>
                <span className="qd-do">
                  <Swipe /> Tap the paper to ask what we carry.
                </span>{" "}
                <span className="qd-from-line">Our 2007 to 2014 orders don’t list any.</span>
              </>
            ) : mine ? (
              <>
                <span className="qd-do">
                  <strong>{mine.name}.</strong> {many(mine.name) ? "Are they" : "Is it"} in this week?
                </span>{" "}
                <span className="qd-from-line">{SOURCE_LINE}</span>
              </>
            ) : (
              <>
                <span className="qd-do">
                  <Swipe /> Tap an item to ask if it’s in this week.
                </span>{" "}
                <span className="qd-from-line">{SOURCE_LINE}</span>
              </>
            )}
          </p>
          <button type="button" className="qd-btn" onClick={() => ask(mine ? askFood(mine) : askHold(hold))}>
            Ask about {mine ? said(mine.name) : hold.asked}
          </button>
        </div>
      </div>
    </section>
  );
}
