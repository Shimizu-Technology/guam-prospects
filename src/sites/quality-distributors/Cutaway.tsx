import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { useSearchParams } from "react-router";
import { GoodArt } from "./art";
import { SHIP, ShipDrawing } from "./art/Ship";
import { askGood, askHold, useAsk } from "./ask";
import { GOODS, HOLDS, goodOf, holdOf, isHold, type Good, type HoldId } from "./data";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const centerOf = (good: Good) => holdOf(good.hold).x - SHIP.left + good.x + (good.w * good.s) / 2;

/** Inside the frozen hold, "Frozen waffles" is just "Waffles". */
const inHoldName = (name: string) => name.replace(/^Frozen (.)/, (_, first: string) => first.toUpperCase());

/**
 * The opening: one long drawing you travel along. It is a plain sideways scroller, so touch,
 * trackpad and Tab all work on their own; the hold names, arrow keys and mouse drag move the same scroll.
 */
export function Cutaway() {
  const [params, setParams] = useSearchParams();
  const wanted = params.get("hold");
  const asked: HoldId = isHold(wanted) ? wanted : "frozen";
  const picked = goodOf(params.get("item"));
  const [here, setHere] = useState<HoldId>(asked);
  const ask = useAsk();

  const view = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const trip = useRef(0);
  const settle = useRef(0);
  const drag = useRef<{ x: number; from: number; moved: boolean; last: number; speed: number } | null>(null);

  const unit = () => (view.current?.scrollWidth ?? SHIP.width) / SHIP.width;

  const travel = useCallback((center: number, instant = false) => {
    const el = view.current;
    if (!el) return;
    cancelAnimationFrame(trip.current);
    trip.current = 0;
    const to = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, center - el.clientWidth / 2));
    const from = el.scrollLeft;
    if (instant || still() || Math.abs(to - from) < 2) {
      el.scrollLeft = to;
      return;
    }
    const time = Math.min(1150, 420 + Math.abs(to - from) * 0.42);
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / time);
      el.scrollLeft = from + (to - from) * ease(t);
      trip.current = t < 1 ? requestAnimationFrame(step) : 0;
    };
    trip.current = requestAnimationFrame(step);
  }, []);

  /** A hold that fits is centered; a wider one opens at its forward bulkhead. */
  const goToHold = useCallback(
    (id: HoldId, instant = false) => {
      const el = view.current;
      if (!el) return;
      const { x, w } = holdOf(id);
      const u = unit();
      if (id === "frozen") travel(0, instant);
      else if ((w + 40) * u <= el.clientWidth) travel((x - SHIP.left + w / 2) * u, instant);
      else travel((x - SHIP.left - 20) * u + el.clientWidth / 2, instant);
    },
    [travel],
  );

  // Arriving with a hold or an item in the address opens there.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    if (picked) travel(centerOf(picked) * unit(), true);
    else goToHold(asked, true);
  }, [asked, picked, goToHold, travel]);

  // Back and Forward change the address without us.
  const last = useRef(asked);
  useEffect(() => {
    if (last.current === asked) return;
    last.current = asked;
    setHere(asked);
    goToHold(asked);
  }, [asked, goToHold]);

  const write = useCallback(
    (hold: HoldId, item: string | null, replace: boolean) => {
      last.current = hold;
      setHere(hold);
      setParams(
        () => {
          const next = new URLSearchParams();
          if (hold !== "frozen") next.set("hold", hold);
          if (item) next.set("item", item);
          return next;
        },
        { replace },
      );
    },
    [setParams],
  );

  function pickHold(id: HoldId) {
    goToHold(id);
    if (id !== here) write(id, null, false);
  }

  function onScroll() {
    if (trip.current) return;
    const el = view.current;
    if (!el) return;
    const mid = (el.scrollLeft + Math.min(el.clientWidth / 2, 420)) / unit() + SHIP.left;
    const at = [...HOLDS].reverse().find((hold) => mid >= hold.x - 18) ?? HOLDS[0]!;
    if (at.id !== here) setHere(at.id);
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      if (at.id !== last.current) write(at.id, null, true);
    }, 220);
  }
  useEffect(
    () => () => {
      cancelAnimationFrame(trip.current);
      window.clearTimeout(settle.current);
    },
    [],
  );

  function stop() {
    cancelAnimationFrame(trip.current);
    trip.current = 0;
  }

  function onDown(e: PointerEvent<HTMLDivElement>) {
    stop();
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag.current = { x: e.clientX, from: e.currentTarget.scrollLeft, moved: false, last: e.clientX, speed: 0 };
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
    e.currentTarget.scrollLeft = d.from - (e.clientX - d.x);
  }
  function onUp(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    delete e.currentTarget.dataset.dragging;
    if (d.moved && !still() && Math.abs(d.speed) > 2) travel(e.currentTarget.scrollLeft + e.currentTarget.clientWidth / 2 + d.speed * 8);
    // The click that ends a drag comes right after this; let it see that it was a drag.
    window.setTimeout(() => (drag.current = null));
  }

  function pick(good: Good) {
    if (drag.current?.moved) return;
    write(good.hold, picked?.id === good.id ? null : good.id, true);
  }

  function step(e: KeyboardEvent, by: number) {
    const target = e.target as HTMLElement;
    const inTabs = tabs.current?.contains(target);
    const root = inTabs ? tabs.current : view.current;
    const buttons = Array.from(root?.querySelectorAll<HTMLButtonElement>("button") ?? []);
    const next = buttons[buttons.indexOf(target as HTMLButtonElement) + by];
    if (!next) return;
    e.preventDefault();
    next.focus({ preventScroll: true });
    if (inTabs) next.click();
    else travel(next.offsetLeft + next.offsetWidth / 2);
  }
  function onKey(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight") step(e, 1);
    if (e.key === "ArrowLeft") step(e, -1);
  }

  const hold = holdOf(here);
  const mine = picked && picked.hold === here ? picked : undefined;

  return (
    <section className="qd-open" aria-label="What we’ve supplied, hold by hold" onKeyDown={onKey}>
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
              aria-pressed={mine?.id === good.id}
              // Tab goes through the hold you're looking into; the arrow keys go through the whole ship.
              tabIndex={good.hold === here ? 0 : -1}
              style={{ "--x": holdOf(good.hold).x - SHIP.left + good.x, "--y": good.y, "--w": good.w * good.s, "--h": good.h * good.s } as CSSProperties}
              onClick={() => pick(good)}
              onDragStart={(e) => e.preventDefault()}
            >
              <GoodArt good={good} />
              <span>{inHoldName(good.name)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="qd-sea">
        <div className="qd-wrap qd-sea-in">
          <div className="qd-tabs" ref={tabs} role="group" aria-label="Holds">
            {HOLDS.map(({ id, name }) => (
              <button key={id} type="button" aria-pressed={id === here} onClick={() => pickHold(id)}>
                {name}
              </button>
            ))}
          </div>
          <p className="qd-says" aria-live="polite">
            {mine ? (
              <>
                <strong>{mine.name}.</strong> Ask if it’s in this week.
              </>
            ) : (
              <>We’ve supplied everything here before. Tap one and ask if it’s in this week.</>
            )}
          </p>
          <button type="button" className="qd-btn" onClick={() => ask(mine ? askGood(mine) : askHold(hold))}>
            Ask about {mine ? mine.name.toLowerCase() : hold.asked}
          </button>
        </div>
      </div>
    </section>
  );
}
