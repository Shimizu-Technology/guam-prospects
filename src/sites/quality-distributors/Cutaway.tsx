import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type TouchEvent } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router";
import { GoodArt } from "./art";
import { SHIP, ShipDrawing } from "./art/Ship";
import { askFood, askHold, useAsk } from "./ask";
import { BASE, GOODS, HOLDS, goodOf, holdOf, isHold, many, said, type Good, type HoldId } from "./data";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const glide = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const quick = (t: number) => 1 - (1 - t) ** 3;
/** Drawing units to the pixel. Narrow screens stop short of the open sea, so it's the drawing that's measured. */
const unitOf = (el: HTMLElement) => (el.querySelector(".qd-ship-art")?.getBoundingClientRect().width ?? SHIP.width) / SHIP.width;
const lastOf = (el: HTMLElement) => el.scrollWidth - el.clientWidth;
/** How much of something is on the screen, from a place on the ship. */
const seenFrom = (el: HTMLElement, at: number) => {
  const u = unitOf(el);
  const [from, to] = [at / u + SHIP.left, (at + el.clientWidth) / u + SHIP.left];
  return ({ x, w }: { x: number; w: number }) => Math.min(to, x + w) - Math.max(from, x);
};
/** The hold filling most of the view. */
const seenAt = (el: HTMLElement, at: number): HoldId => {
  // The stern is the paper hold, however much of dry a wide, low screen has beside it.
  if (at >= lastOf(el) - 2) return "paper";
  const seen = seenFrom(el, at);
  return HOLDS.reduce((most, one) => (seen(one) > seen(most) ? one : most)).id;
};
/** What the edge of the screen mustn't cut: each food's name, and the draft marks on the bow. From the bow to where each begins and ends. */
const whole = (el: HTMLElement) => Array.from(el.querySelectorAll(".qd-good > span, .qd-draft"), (part) => edges(el, part));
function edges(el: HTMLElement, part: Element): [number, number] {
  const zero = el.getBoundingClientRect().left - el.scrollLeft;
  // The letters of a name, without the space around them. (Safari can't measure drawn lettering that way.)
  const words = document.createRange();
  words.selectNodeContents(part);
  const { left, right } = (part instanceof SVGElement ? part : words).getBoundingClientRect();
  return [left - zero, right - zero];
}
const nameOf = (el: HTMLElement, id: string) => edges(el, el.querySelector(`[data-id="${id}"] > span`)!);
/** Does either edge of the screen cut one? */
const cuts = (names: [number, number][], at: number, wide: number, spare: number) =>
  names.some(([left, right]) => (left - spare < at && right + spare > at) || (left - spare < at + wide && right + spare > at + wide));
/** How much of the foods themselves the edges slice through at a stop, in pixels. */
const sliced = (arts: [number, number][], at: number, wide: number) =>
  arts.reduce((all, [left, right]) => all + [at, at + wide].reduce((sum, edge) => sum + Math.max(0, Math.min(edge - left, right - edge)), 0), 0);
const artsOf = (el: HTMLElement) => {
  const zero = el.getBoundingClientRect().left - el.scrollLeft;
  return Array.from(el.querySelectorAll(".qd-good .qd-art"), (part): [number, number] => [part.getBoundingClientRect().left - zero, part.getBoundingClientRect().right - zero]);
};
/** The nearest place to stop between two others where neither edge of the screen cuts a name, with room to spare if there is any, and slices as little food as it can. */
function clear(el: HTMLElement, to: number, from: number, until: number): number | undefined {
  const [names, arts, wide] = [whole(el), artsOf(el), el.clientWidth];
  // Whole pixels, the only places a page can stop at.
  const [low, high] = [Math.max(0, Math.ceil(from)), Math.min(lastOf(el), Math.floor(until))];
  for (const spare of [6, 3, 1, 0]) {
    let best: number | undefined;
    let least = Infinity;
    for (let at = low; at <= high; at += 1) {
      const cost = Math.abs(at - to) + sliced(arts, at, wide);
      if (cost < least && !cuts(names, at, wide, spare)) [best, least] = [at, cost];
    }
    if (best !== undefined) return best;
  }
  return undefined;
}
/** The shortest trip an arrow is worth, in pixels. */
const STEP = 60;
/** Close enough to the bow to be the bow: less than half way to the first food's name. */
const atBow = (el: HTMLElement, at: number) => at < nameOf(el, "beef-rib")[0] / 2;
function near(el: HTMLElement, to: number): number {
  return clear(el, to, to - 30, to + 30) ?? clear(el, to, to - 130, to + 130) ?? clear(el, to, 0, lastOf(el)) ?? to;
}
/** Where a hold is seen from. One that fits is centered; a wider one opens at its forward bulkhead. */
function restOf(el: HTMLElement, id: HoldId): number {
  const { x, w } = holdOf(id);
  const u = unitOf(el);
  if (id === "frozen") return 0;
  const from = (w + 40) * u <= el.clientWidth ? (x - SHIP.left + w / 2) * u - el.clientWidth / 2 : (x - SHIP.left - 20) * u;
  // Paper's one name is at the far side of its hold, so that hold is seen from as far on as it takes to read it.
  const at = id === "paper" ? Math.max(from, nameOf(el, "paper-products")[1] + 10 - el.clientWidth) : from;
  const rest = near(el, Math.max(0, Math.min(lastOf(el), at)));
  return lastOf(el) - rest < STEP ? lastOf(el) : rest;
}
/**
 * Every place the ship stops: the bow, each hold, the stern, and enough between them that no name is passed by.
 * The hold names, the arrows and a mouse drag all come to rest at one of these.
 */
function stopsOf(el: HTMLElement): number[] {
  const [names, wide, last] = [whole(el), el.clientWidth, lastOf(el)];
  const stops = [0];
  for (let at = 0; at < last - 2; ) {
    const next = Math.min(last, ...names.filter(([left, right]) => right > at + wide && left > at + 2).map(([left]) => left));
    // A tap is worth at least a quarter of the screen, when there's a clear place that far on.
    const from = at;
    at = next >= last ? last : (clear(el, next, at + wide / 4, next) ?? clear(el, next, at + 2, next) ?? next);
    // Short of the stern by a hair, it stops sooner, so the last tap still goes somewhere.
    if (at < last && last - at < STEP) at = clear(el, last - STEP, from + STEP, last - STEP) ?? at;
    stops.push(at);
  }
  return [...new Set([...stops, ...HOLDS.map(({ id }) => restOf(el, id))])].sort((a, b) => a - b);
}
/** The first picture is the whole bow, so the food at its far edge keeps its name until the ship moves. */
function letter(el: HTMLElement) {
  for (const button of el.querySelectorAll<HTMLElement>(".qd-good")) {
    const [left, right] = edges(el, button.querySelector(":scope > span")!);
    button.toggleAttribute("data-over", left < el.clientWidth && right > el.clientWidth);
  }
}
/** The far end is the stern, less whatever would leave a name cut there. */
function moor(el: HTMLElement) {
  const hull = el.firstElementChild as HTMLElement;
  hull.style.width = "";
  const last = lastOf(el);
  hull.style.width = `${(clear(el, last, last - 130, last) ?? last) + el.clientWidth}px`;
  letter(el);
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

const Source = ({ next = false }) => (
  <span className="qd-from-line">
    Food from our 2007 to 2014 military orders<span className="qd-long">, grouped for browsing</span>
    {next ? ". Ask what’s in this week." : "."}
  </span>
);
/** What a finger does, or a mouse. */
const Tap = () => (
  <>
    <span className="qd-touch">Tap</span>
    <span className="qd-mouse">Click</span>
  </>
);

type Trip = "jump" | "quick" | "ease" | "glide";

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
  const stop = mine ?? GOODS.find((good) => good.hold === hold.id);
  const [ends, setEnds] = useState({ start: true, end: false });
  /** The tag hangs from the other corner when this one is off the screen. */
  const [turned, setTurned] = useState(false);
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
  const calm = useRef(0);
  /** A finger is on the ship. */
  const held = useRef(false);
  /** Every place to stop, at this size. */
  const stops = useRef<{ of: string; at: number[] }>({ of: "", at: [] });
  const stopsNow = (el: HTMLElement) => {
    const of = `${el.scrollWidth} ${el.clientWidth}`;
    if (stops.current.of !== of) stops.current = { of, at: stopsOf(el) };
    return stops.current.at;
  };
  /** Coasting after a drag. A tap then only stops the ship. */
  const coasting = useRef(false);
  const caught = useRef(false);
  const drag = useRef<{ x: number; from: number; moved: boolean; last: number; at: number; speed: number } | null>(null);

  const travel = useCallback((center: number, how: Trip = "glide", aim = true) => {
    const el = view.current;
    if (!el) return;
    cancelAnimationFrame(trip.current);
    trip.current = 0;
    aimed.current = aim;
    const to = Math.max(0, Math.min(lastOf(el), center - el.clientWidth / 2));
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
    const time = how !== "glide" ? 240 : Math.min(1150, 420 + Math.abs(to - from) * 0.42);
    const curve = how !== "glide" ? quick : glide;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, now - start) / time);
      el.scrollLeft = from + (to - from) * curve(t);
      trip.current = t < 1 ? requestAnimationFrame(step) : 0;
    };
    trip.current = requestAnimationFrame(step);
  }, []);

  const goToHold = useCallback((id: HoldId, how?: Trip) => view.current && travel(restOf(view.current, id) + view.current.clientWidth / 2, how), [travel]);

  /** A food is brought to the middle, or as near to it as leaves every name whole. All of it stays in view, or its name does. */
  const toFood = useCallback(
    (good: Good, how?: Trip) => {
      const el = view.current;
      if (!el) return;
      // The first food is beside the bow, so it's seen from the very start.
      if (good === GOODS[0]) return travel(0, how);
      const wide = el.clientWidth;
      const [center, half] = [centerOf(good) * unitOf(el), (good.w * good.s * unitOf(el)) / 2];
      const [left, right] = nameOf(el, good.id);
      const to = Math.max(0, Math.min(lastOf(el), center - wide / 2));
      const at = clear(el, to, Math.max(center + half, right) - wide, Math.min(center - half, left)) ?? clear(el, to, right - wide, left) ?? to;
      travel(at + wide / 2, how);
    },
    [travel],
  );

  useLayoutEffect(() => {
    const el = view.current;
    if (!el) return;
    moor(el);
    // The names are wider or narrower in our own type.
    void document.fonts.ready.then(() => {
      moor(el);
      stops.current.of = "";
      if (aimed.current && !trip.current && el.scrollLeft >= 1) el.scrollLeft = near(el, el.scrollLeft);
    });
  }, []);

  // Arriving, Back, Forward and links from elsewhere move the ship. Addresses we wrote ourselves don't.
  const seen = useRef("");
  useLayoutEffect(() => {
    if (seen.current === key) return;
    const arriving = seen.current === "";
    seen.current = key;
    if (!arriving && !wasBack && (state as { ship?: boolean } | null)?.ship) return;
    window.clearTimeout(later.current);
    setHere({ hold: asked, item: picked?.id ?? null });
    if (picked) toFood(picked, arriving ? "jump" : "glide");
    else goToHold(asked, arriving ? "jump" : "glide");
    // A keyboard left on something that's now off the screen goes to what came back.
    const root = view.current?.closest("section");
    const target = root?.querySelector<HTMLElement>(picked ? `[data-id="${picked.id}"]` : `[data-hold="${asked}"]`);
    if (!arriving && target && root?.contains(document.activeElement)) target.focus({ preventScroll: true });
  }, [key, state, wasBack, asked, picked, goToHold, toFood]);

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

  /** Whichever corner of the food is on the screen, the tag hangs from that one. */
  function hang(button = view.current?.querySelector(".qd-good[aria-current]")) {
    const el = view.current;
    if (!el || !button) return;
    const over = 10 * unitOf(el);
    const [ship, food] = [el.getBoundingClientRect(), button.getBoundingClientRect()];
    setTurned(food.right + over > ship.right && food.left - over >= ship.left);
  }

  /** However the ship was moved, it comes to rest where every name is whole. */
  function rest() {
    window.clearTimeout(calm.current);
    calm.current = window.setTimeout(() => {
      const el = view.current;
      if (!el || trip.current || held.current || drag.current?.moved) return;
      hang();
      // Left near the bow, it's back at the bow. A food just past it can bring the ship there and stay.
      const home = !aimed.current && atBow(el, el.scrollLeft);
      if (el.scrollLeft < 1 || (!home && !cuts(whole(el), el.scrollLeft, el.clientWidth, 0.5))) return;
      travel((home ? 0 : near(el, el.scrollLeft)) + el.clientWidth / 2, "ease", aimed.current);
    }, 130);
  }

  function onScroll() {
    const el = view.current;
    if (!el) return;
    rest();
    const start = el.scrollLeft <= 2;
    const end = el.scrollLeft >= lastOf(el) - 2;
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
    const seen = seenFrom(el, el.scrollLeft);
    if (mine) {
      const wide = mine.w * mine.s;
      if (seen({ x: holdOf(mine.hold).x + mine.x, w: wide }) > wide / 4) return;
    }
    const at = seenAt(el, el.scrollLeft);
    if (mine || at !== here.hold) look(at, null);
  }
  // Turning a phone changes the ship's size. Stay in the same place on it.
  useEffect(() => {
    const el = view.current;
    if (!el) return;
    let wide = el.scrollWidth;
    let across = el.clientWidth;
    const sized = new ResizeObserver(() => {
      if (el.scrollWidth === wide && el.clientWidth === across) return;
      moor(el);
      const center = el.scrollLeft <= 2 ? 0 : ((el.scrollLeft + across / 2) / wide) * el.scrollWidth;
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
      window.clearTimeout(calm.current);
    },
    [],
  );

  /** The visitor has the wheel. */
  function halt() {
    caught.current = coasting.current && trip.current > 0;
    coasting.current = false;
    cancelAnimationFrame(trip.current);
    trip.current = 0;
    aimed.current = false;
  }

  function onDown(e: PointerEvent<HTMLDivElement>) {
    halt();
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
    if (d.moved) {
      const el = e.currentTarget;
      // Let go on the move and it glides on. Either way it's bound for the nearest stop, and a real drag never ends where it began.
      const flung = Math.abs(d.speed) > 2 && e.timeStamp - d.at < 80;
      const by = el.scrollLeft - d.from;
      const to = el.scrollLeft + (flung ? d.speed * 8 : 0);
      const ahead = stopsNow(el).filter((stop) => Math.abs(by) > el.clientWidth * 0.12 && (stop - d.from) * by > 0);
      const at = (ahead.length > 0 ? ahead : stopsNow(el)).reduce((best, one) => (Math.abs(one - to) < Math.abs(best - to) ? one : best));
      travel(at + el.clientWidth / 2, flung ? "glide" : "ease", false);
      coasting.current = trip.current > 0;
    }
    // The click that ends a drag comes right after this; let it see that it was a drag.
    window.setTimeout(() => (drag.current = null));
  }

  function letGo(e: TouchEvent) {
    held.current = e.touches.length > 0;
    rest();
  }

  /** One tap asks. The tag stays on the food when the question is closed. */
  function pick(good: Good, button: HTMLElement) {
    if (drag.current?.moved || caught.current) return;
    hang(button);
    ask(askFood(good));
    // From the first picture, a food at its edge comes into view behind the question.
    if (button.hasAttribute("data-over") && ends.start) toFood(good, "quick");
    setHere({ hold: good.hold, item: good.id });
    write(good.hold, good.id, true);
  }

  /** The arrow keys go along the holds or the foods, whichever you're on. Home and End go to the first and the last. */
  function onKey(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const target = e.target as HTMLButtonElement;
    const inTabs = tabs.current?.contains(target);
    const buttons = Array.from((inTabs ? tabs.current : view.current)?.querySelectorAll("button") ?? []);
    const at = buttons.indexOf(target);
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: buttons.length - 1 }[e.key];
    const next = at < 0 || to === undefined ? undefined : buttons[to];
    if (!next) return;
    e.preventDefault();
    next.focus({ preventScroll: true });
    if (inTabs) return next.click();
    const good = goodOf(next.dataset.id ?? null);
    if (!good) return;
    toFood(good, "quick");
    look(good.hold, good.id);
  }

  /** Tab brings a food that's partly off the screen to the middle, its name included. */
  function onFocus(good: Good, button: HTMLElement) {
    const el = view.current;
    if (!el || !button.matches(":focus-visible")) return;
    const { left, right } = el.getBoundingClientRect();
    const cut = [...button.children].some((part) => part.getBoundingClientRect().left < left + 2 || part.getBoundingClientRect().right > right - 2);
    if (cut) toFood(good, "quick");
  }

  /** On to the furthest stop that passes no name by, and back the same way. Every hold gets its turn on the way. */
  function along(by: 1 | -1) {
    const el = view.current;
    if (!el) return;
    const wide = el.clientWidth;
    const at = trip.current ? goal.current : el.scrollLeft;
    const names = whole(el);
    const all = stopsNow(el).filter((stop) => (stop - at) * by > 2);
    const far = all.filter((stop) => (stop - at) * by >= STEP);
    const ahead = far.length > 0 ? far : all;
    const reach = by > 0 ? Math.min(Infinity, ...names.filter(([, right]) => right > at + wide + 1).map(([left]) => left)) : Math.max(0, ...names.filter(([left]) => left < at - 1).map(([, right]) => right - wide));
    if (by < 0) ahead.reverse();
    if (ahead[0] === undefined) return;
    const to = ahead.filter((stop) => (reach - stop) * by >= 0).at(-1) ?? ahead[0];
    // Never past the next hold without a stop there.
    const next = HOLDS[HOLDS.findIndex(({ id }) => id === (trip.current ? seenAt(el, at) : hold.id)) + by];
    const turn = next && restOf(el, next.id);
    travel((turn !== undefined && (to - turn) * by > 0 && (turn - at) * by >= STEP ? turn : to) + wide / 2, "glide", false);
  }

  return (
    <section className="qd-open" aria-label="Foods we’ve supplied, hold by hold" onKeyDown={onKey}>
      <div className="qd-stage">
        <div
          ref={view}
          className="qd-view"
          data-bow={ends.start ? "" : undefined}
          onScroll={onScroll}
          onWheel={halt}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onTouchStart={() => (held.current = true)}
          onTouchEnd={letGo}
          onTouchCancel={letGo}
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
                data-deck={good.y + good.h * good.s > 380 ? "" : undefined}
                aria-current={mine === good || undefined}
                // Tab stops at the ship once. From there the arrow keys go through all of it.
                tabIndex={good === stop ? 0 : -1}
                style={{ "--x": holdOf(good.hold).x - SHIP.left + good.x, "--y": good.y, "--w": good.w * good.s, "--h": good.h * good.s } as CSSProperties}
                onClick={(e) => pick(good, e.currentTarget)}
                onFocus={(e) => onFocus(good, e.currentTarget)}
                onDragStart={(e) => e.preventDefault()}
              >
                <GoodArt good={good} />
                <span>{good.name}</span>
                {mine === good && (
                  <b className="qd-tag" data-turned={turned || undefined} aria-hidden="true">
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
                  <Swipe /> <Tap /> the paper to ask what we carry.
                </span>{" "}
                <span className="qd-from-line">Our 2007 to 2014 orders don’t list any.</span>
              </>
            ) : mine ? (
              <>
                <span className="qd-do">
                  <strong>{mine.name}.</strong> {many(mine.name) ? "Are they" : "Is it"} in this week?
                </span>{" "}
                <Source />
              </>
            ) : (
              <>
                <span className="qd-do">
                  <Swipe /> <Tap /> an item to ask about it.
                </span>{" "}
                <Source next />
              </>
            )}
          </p>
          <button type="button" className="qd-btn" onClick={() => ask(mine ? askFood(mine) : askHold(hold))}>
            Ask about {mine ? said(mine.name) : hold.asked}
          </button>
          <Link to={`${BASE}/holds`} className="qd-link qd-all">
            Search all 100+ past items
          </Link>
        </div>
      </div>
    </section>
  );
}
