import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type TouchEvent, type WheelEvent } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router";
import { GoodArt } from "./art";
import { SHIP, ShipDrawing } from "./art/Ship";
import { askFood, askHold, useAsk } from "./ask";
import { STEP, cuts, near, placeOf, seenAt, seenFrom, survey, through, type Chart } from "./chart";
import { BASE, GOODS, HOLDS, goodOf, holdOf, isHold, many, said, type Good, type HoldId } from "./data";
import { course, frames, timeFor, type Course } from "./glide";
import { clear as clearPictures, picture, swell } from "./pictures";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** The water in front goes by this much faster than the ship. */
const NEARER = 0.3;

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

type Hands = { pick: (good: Good) => void; focus: (good: Good, button: HTMLElement) => void };

/** One food aboard. It's drawn again only when it's chosen or let go, never because the ship moved. */
const Stowed = memo(function Stowed({ good, chosen, turned, stop, hands }: { good: Good; chosen: boolean; turned: boolean; stop: boolean; hands: Hands }) {
  return (
    <button
      type="button"
      className="qd-good"
      data-on={good.on}
      data-id={good.id}
      data-deck={good.y + good.h * good.s > 380 ? "" : undefined}
      aria-current={chosen || undefined}
      // Tab stops at the ship once. From there the arrow keys go through all of it.
      tabIndex={stop ? 0 : -1}
      style={{ "--x": holdOf(good.hold).x - SHIP.left + good.x, "--y": good.y, "--w": good.w * good.s, "--h": good.h * good.s } as CSSProperties}
      onClick={() => hands.pick(good)}
      onFocus={(e) => hands.focus(good, e.currentTarget)}
      onDragStart={(e) => e.preventDefault()}
    >
      <span className="qd-food">
        <GoodArt good={good} />
      </span>
      <span className="qd-called">{good.name}</span>
      {chosen && (
        <b className="qd-tag" data-turned={turned || undefined} aria-hidden="true">
          Ask
        </b>
      )}
    </button>
  );
});

/**
 * The opening: one long ship you travel along. A finger or trackpad scrolls it natively, on the phone's own thread, and it
 * settles at the marks laid along it. A word, an arrow or a key puts the scroll where it's going at once and lets the ship
 * catch up in a single animation. Nothing is drawn, measured or rendered while it moves.
 */
export function Cutaway() {
  const [params, setParams] = useSearchParams();
  const { key, state } = useLocation();
  const wasBack = useNavigationType() === "POP";
  const wanted = params.get("hold");
  const picked = goodOf(params.get("item"));
  const asked: HoldId = picked?.hold ?? (isHold(wanted) ? wanted : "frozen");
  // What you're looking at. A chosen food brings its own hold, so the two can't disagree, and the words and the
  // button are read from here. The address follows a moment later.
  const [here, setHere] = useState<{ hold: HoldId; item: string | null }>({ hold: asked, item: picked?.id ?? null });
  const mine = goodOf(here.item);
  const hold = holdOf(mine?.hold ?? here.hold);
  const stop = mine ?? GOODS.find((good) => good.hold === hold.id);
  /** The tag hangs from the other corner when this one is off the screen. */
  const [turned, setTurned] = useState(false);
  const ask = useAsk();

  const view = useRef<HTMLDivElement>(null);
  const hull = useRef<HTMLDivElement>(null);
  const marks = useRef<HTMLDivElement>(null);
  const water = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);
  const arrows = useRef<HTMLDivElement>(null);

  const chart = useRef<Chart | null>(null);
  /** Where the bar under the words goes for each of them. */
  const words = useRef<{ x: number; w: number }[]>([]);
  /** The trip a word, arrow or key sent it on. The scroll is already at its end. */
  const trip = useRef<{ to: number; run: Course; parts: Animation[]; bar: (left: number) => number } | null>(null);
  /** The place a word, key or link asked for, whose hold is already known. */
  const aimed = useRef<number | null>(null);
  /** The hold a word was tapped for. On a very wide screen the last few share one place, and this tells them apart. */
  const named = useRef<HoldId | null>(null);
  const later = useRef(0);
  const calm = useRef(0);
  const due = useRef(0);
  const moving = useRef(false);
  /** A finger is on the ship. */
  const held = useRef(false);
  /** A tap on a moving ship only stops it. */
  const caught = useRef(false);
  /** A hand stopped it part way through a trip. It stays wherever that hand leaves it, with no marks to pull it, until the next one. */
  const free = useRef(false);
  const wheeled = useRef(0);
  /** How far the bar is from where the holds alone would put it, in words. At rest that's just enough to be under the bright word. */
  const lean = useRef({ at: 0, by: 0 });
  const easing = useRef(0);
  const drag = useRef<{ x: number; from: number; moved: boolean; last: number; at: number; speed: number } | null>(null);

  /** Where the ship is on the screen, half way through a trip or not. */
  const where = () => {
    const [el, ship] = [view.current, hull.current];
    if (!el || !ship) return 0;
    return trip.current ? el.getBoundingClientRect().left - ship.getBoundingClientRect().left : el.scrollLeft;
  };

  /** The word that's bright once the ship is still here. */
  const wordAt = (at: number): HoldId => (at === aimed.current && named.current) || (chart.current ? seenAt(chart.current, at) : "frozen");
  /** Where the bar is among the words. It moves with the ship, and what it was leaning by at rest is gone within a third of a screen. */
  const placeAt = (at: number) => {
    const c = chart.current;
    if (!c) return 0;
    const { at: from, by } = lean.current;
    return Math.max(0, Math.min(HOLDS.length - 1, through(c, at) + by * Math.max(0, 1 - Math.abs(at - from) / (c.wide / 3))));
  };
  const barOn = (place: number) => {
    const from = words.current[Math.floor(place)];
    const to = words.current[Math.ceil(place)];
    if (!from || !to) return "none";
    const t = place % 1;
    return `translateX(${from.x + (to.x - from.x) * t}px) scaleX(${(from.w + (to.w - from.w) * t) / 100})`;
  };

  /** The bright word is the one the bar is under, or most of the way to. */
  const light = (place: number) => {
    const word = tabs.current?.children[Math.round(place)];
    if (!word || word.hasAttribute("data-here")) return;
    tabs.current?.querySelector("[data-here]")?.removeAttribute("data-here");
    word.setAttribute("data-here", "");
  };

  /** What goes along with the ship: the bar under the words, the bright one of them, and the arrows with somewhere to go. */
  const steer = useCallback((at: number) => {
    const el = view.current;
    const c = chart.current;
    if (!el || !c) return;
    if (bar.current && !trip.current) {
      const place = placeAt(at);
      bar.current.style.transform = barOn(place);
      light(place);
    }
    el.toggleAttribute("data-bow", at <= 2);
    const [back, on] = Array.from(arrows.current?.children ?? []) as HTMLButtonElement[];
    if (!back || !on) return;
    const [start, end] = [at <= 2, at >= c.last - 2];
    if (back.hidden === start && on.hidden === end) return;
    // An arrow with nowhere left to go hands the keyboard to the other one.
    const gone = start ? back : end ? on : undefined;
    const other = start ? on : back;
    back.hidden = start && gone !== back;
    on.hidden = end && gone !== on;
    if (gone && gone === document.activeElement) {
      other.hidden = false;
      other.focus({ preventScroll: true });
    }
    back.hidden = start;
    on.hidden = end;
  }, []);

  /** Puts the scroll somewhere of our own choosing. The spare mark goes with it, so the browser lets it stay. */
  const put = useCallback((to: number) => {
    const el = view.current;
    const spare = marks.current?.firstElementChild as HTMLElement | null;
    if (!el || !spare) return;
    spare.style.left = `${to}px`;
    el.scrollLeft = to;
  }, []);

  /** Lets go of the marks, or takes them up again just where the ship is, so it never moves for that. */
  const loose = useCallback(
    (on: boolean) => {
      const el = view.current;
      if (!el || free.current === on) return;
      free.current = on;
      if (!on) put(el.scrollLeft);
      el.toggleAttribute("data-free", on);
    },
    [put],
  );

  /** At rest the bar is under the bright word, all of it, wherever the ship has stopped. */
  const underWord = useCallback(
    (at: number, now = false) => {
      const c = chart.current;
      if (!c) return;
      cancelAnimationFrame(easing.current);
      const from = placeAt(at) - through(c, at);
      const by = HOLDS.findIndex(({ id }) => id === wordAt(at)) - through(c, at);
      const began = performance.now();
      const step = () => {
        const t = now || still() ? 1 : Math.min(1, (performance.now() - began) / 200);
        lean.current = { at, by: by + (from - by) * (1 - t) ** 3 };
        steer(at);
        if (t < 1) easing.current = requestAnimationFrame(step);
      };
      step();
    },
    [steer],
  );

  /** Stops the ship where it is. */
  const halt = useCallback(() => {
    if (!trip.current) return;
    const at = Math.round(where());
    const { parts, to, bar } = trip.current;
    trip.current = null;
    loose(true);
    put(at);
    parts.forEach((part) => part.cancel());
    lean.current = { at, by: chart.current ? bar(to - at) - through(chart.current, at) : 0 };
    steer(at);
  }, [loose, put, steer]);

  const settle = useRef(() => {});
  /** Sends the ship to a place on one curve, from wherever it is and however fast it's going. */
  const glide = useCallback(
    (place: number, { seconds, speed, reach = Infinity }: { seconds?: number; speed?: number; reach?: number } = {}) => {
      const [el, c] = [view.current, chart.current];
      if (!el || !c || !hull.current || !water.current || !bar.current) return;
      const to = Math.round(Math.max(0, Math.min(c.last, place)));
      const before = trip.current;
      const from = Math.max(to - reach, Math.min(to + reach, where()));
      const going = speed ?? (before ? before.run.speed(Number(before.parts[0]?.currentTime ?? 0) / 1000) : 0);
      const barWas = before ? before.bar(before.to - where()) : placeAt(where());
      window.clearTimeout(calm.current);
      trip.current = null;
      put(to);
      loose(false);
      before?.parts.forEach((part) => part.cancel());
      underWord(to, true);
      if (still() || Math.abs(to - from) < 1) return;
      // The bar sets off from where it is and comes in right under its word, going with the holds in between.
      const [off, home] = [barWas - through(c, from), lean.current.by];
      const barLeft = (left: number) => through(c, to - left) + home + (off - home) * Math.max(0, Math.min(1, left / (to - from)));
      const run = course(to - from, going, seconds ?? timeFor(to - from));
      const timing = { duration: run.seconds * 1000, easing: "linear" };
      const parts = [
        hull.current.animate(frames(run, (left) => `translate3d(${left}px, 0, 0)`), timing),
        // The water in front started further off, so it has further to come.
        water.current.animate(frames(run, (left) => `translate3d(${left * NEARER}px, 0, 0)`), timing),
        bar.current.animate(frames(run, (left) => barOn(barLeft(left))), timing),
      ];
      const mine = { to, run, parts, bar: barLeft };
      trip.current = mine;
      // The words light up one after another as the bar comes to them.
      const follow = () => {
        if (trip.current !== mine) return;
        light(barLeft(run.left(Number(parts[2]!.currentTime ?? 0) / 1000)));
        requestAnimationFrame(follow);
      };
      follow();
      parts[0]!.onfinish = () => {
        if (trip.current !== mine) return;
        trip.current = null;
        parts.forEach((part) => part.cancel());
        settle.current();
      };
    },
    [loose, put, underWord],
  );

  const goTo = useCallback(
    (to: number, how: "jump" | "quick" | "glide" = "glide", hold: HoldId | null = null) => {
      aimed.current = Math.round(to);
      named.current = hold;
      if (how !== "jump") {
        // However fast the keys come, the thing in focus is on screen from the first frame.
        return glide(to, how === "quick" ? { seconds: 0.32, reach: (chart.current?.wide ?? 0) * 0.3 } : {});
      }
      trip.current?.parts.forEach((part) => part.cancel());
      trip.current = null;
      put(to);
      loose(false);
      underWord(aimed.current, true);
    },
    [glide, loose, put, underWord],
  );
  const goToHold = useCallback((id: HoldId, how?: "jump") => chart.current && goTo(chart.current.rests[id], how, id), [goTo]);
  const toFood = useCallback(
    // The first food is beside the bow, so it's seen from the very start.
    (good: Good, how?: "jump" | "quick") => chart.current && goTo(good === GOODS[0] ? 0 : placeOf(chart.current, good), how, good.hold),
    [goTo],
  );

  /** Measures the ship at this size and lays the marks it stops at. */
  const measure = useCallback(() => {
    const el = view.current;
    if (!el || !marks.current || !water.current) return;
    const c = survey(el);
    chart.current = c;
    const [spare] = marks.current.children;
    marks.current.replaceChildren(
      spare!,
      ...c.marks.map((at) => {
        const mark = document.createElement("i");
        mark.style.left = `${at}px`;
        return mark;
      }),
    );
    // The first picture is the whole bow, so the food at its far edge keeps its name until the ship moves.
    for (const button of el.querySelectorAll<HTMLElement>(".qd-good")) {
      const [left, right] = c.names[button.dataset.id!]!;
      button.toggleAttribute("data-over", left < c.wide && right > c.wide);
    }
    water.current.style.setProperty("--run", `${-c.last * NEARER}px`);
    swell(water.current.firstElementChild as HTMLCanvasElement, c.last * (1 + NEARER) + c.wide, c.unit);
    words.current = Array.from(tabs.current?.querySelectorAll("button") ?? [], ({ offsetLeft, offsetWidth }) => ({ x: offsetLeft, w: offsetWidth }));
    underWord(trip.current?.to ?? el.scrollLeft, true);
  }, [underWord]);

  useLayoutEffect(() => {
    measure();
    // The names are wider or narrower in our own type.
    void document.fonts.ready.then(() => {
      const el = view.current;
      if (!el) return;
      measure();
      if (aimed.current !== null && !trip.current && el.scrollLeft >= 1) {
        const c = chart.current!;
        aimed.current = c.stops.reduce((best, one) => (Math.abs(one - el.scrollLeft) < Math.abs(best - el.scrollLeft) ? one : best));
        put(aimed.current);
        underWord(aimed.current, true);
      }
    });
  }, [measure, put, underWord]);

  // Arriving, Back, Forward and links from elsewhere move the ship. Addresses we wrote ourselves don't.
  const seen = useRef("");
  useLayoutEffect(() => {
    if (seen.current === key) return;
    const arriving = seen.current === "";
    seen.current = key;
    if (!arriving && !wasBack && (state as { ship?: boolean } | null)?.ship) return;
    window.clearTimeout(later.current);
    setHere({ hold: asked, item: picked?.id ?? null });
    if (picked) toFood(picked, arriving ? "jump" : undefined);
    else goToHold(asked, arriving ? "jump" : undefined);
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

  /** Show it now, and write the address once the ship is still. */
  function look(hold: HoldId, item: string | null) {
    setHere({ hold, item });
    window.clearTimeout(later.current);
    const soon = () => {
      if (trip.current || moving.current || held.current) later.current = window.setTimeout(soon, 200);
      // While the Ask sheet is open the newest history entry is the sheet's.
      else if (!window.history.state?.kitSheet) write(hold, item, true);
    };
    later.current = window.setTimeout(soon, 120);
  }

  function pickHold(id: HoldId, how?: "jump") {
    setHere({ hold: id, item: null });
    goToHold(id, how);
    if (id !== hold.id || mine) write(id, null, id === hold.id);
  }

  /** Whichever corner of the food is on the screen, the tag hangs from that one. */
  function hang(good: Good, at: number) {
    const c = chart.current;
    if (!c) return;
    const [left, right] = c.arts[good.id]!;
    const over = 10 * c.unit;
    setTurned(right + over > at + c.wide && left - over >= at);
  }

  /** What's in view from a place, for the words and the button. */
  function report(at: number) {
    const c = chart.current;
    if (!c) return;
    if (mine) hang(mine, at);
    if (aimed.current === at) return;
    // A chosen food keeps its hold for as long as it can be seen. After that it's the hold filling most of the view.
    if (mine) {
      const wide = mine.w * mine.s;
      if (seenFrom(c, at)({ x: holdOf(mine.hold).x + mine.x, w: wide }) > wide / 4) return;
    }
    const now = seenAt(c, at);
    if (mine || now !== here.hold) look(now, null);
  }

  /**
   * At rest. On a touch screen the browser has brought it to one of the marks. With a mouse or trackpad an edge of the screen
   * may be cutting a name, and then it drifts to the nearest place where none is. A ship that was caught stays put.
   */
  settle.current = () => {
    const [el, c] = [view.current, chart.current];
    if (!el || !c || trip.current || held.current || drag.current?.moved) return;
    moving.current = false;
    const at = el.scrollLeft;
    if (aimed.current !== null && Math.abs(aimed.current - at) > 2) aimed.current = null;
    const guided = free.current || getComputedStyle(el).scrollSnapType !== "none";
    if (aimed.current === null && !guided && at > 0 && cuts(c, at, 0.5)) {
      const to = near(c, at);
      glide(to, { seconds: 0.7 });
      return report(to);
    }
    report(aimed.current ?? at);
    underWord(aimed.current ?? at);
  };

  function onScroll() {
    if (trip.current) return;
    moving.current = true;
    cancelAnimationFrame(easing.current);
    window.clearTimeout(calm.current);
    calm.current = window.setTimeout(() => settle.current(), 140);
    if (due.current) return;
    due.current = requestAnimationFrame(() => {
      due.current = 0;
      if (view.current && !trip.current) steer(view.current.scrollLeft);
    });
  }

  // Drawn once at each size, then never again.
  useEffect(() => {
    const [el, ship] = [view.current, hull.current];
    if (!el || !ship) return;
    let round = 0;
    let timer = 0;
    const draw = () => {
      const mine = ++round;
      const stopped = () => mine !== round;
      picture(ship, stopped, () => !trip.current && !moving.current && !held.current).catch(() => clearPictures(ship));
    };
    void document.fonts.ready.then(() => round === 0 && draw());
    let [wide, across, sharp] = [ship.offsetHeight, el.clientWidth, window.devicePixelRatio];
    // Turning a phone changes the ship's size. Stay in the same place on it.
    const sized = new ResizeObserver(() => {
      if (ship.offsetHeight === wide && el.clientWidth === across && window.devicePixelRatio === sharp) return;
      const was = chart.current;
      const at = where();
      [wide, across, sharp] = [ship.offsetHeight, el.clientWidth, window.devicePixelRatio];
      round += 1;
      clearPictures(ship);
      trip.current?.parts.forEach((part) => part.cancel());
      trip.current = null;
      measure();
      const c = chart.current;
      if (was && c && at > 2) {
        const place = ((at + was.wide / 2) / was.unit) * c.unit - c.wide / 2;
        const to = at >= was.last - 2 ? c.last : c.stops.reduce((best, one) => (Math.abs(one - place) < Math.abs(best - place) ? one : best));
        if (aimed.current !== null) aimed.current = to;
        put(to);
        loose(false);
        underWord(to, true);
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(draw, 250);
    });
    sized.observe(el);
    // A phone short of memory can empty a picture. Draw it again.
    const lost = () => {
      clearPictures(ship);
      draw();
    };
    ship.addEventListener("contextrestored", lost, true);
    return () => {
      round = -1;
      window.clearTimeout(timer);
      sized.disconnect();
      ship.removeEventListener("contextrestored", lost, true);
    };
  }, [loose, measure, put, underWord]);
  useEffect(
    () => () => {
      trip.current = null;
      cancelAnimationFrame(easing.current);
      cancelAnimationFrame(due.current);
      window.clearTimeout(later.current);
      window.clearTimeout(calm.current);
    },
    [],
  );

  /** The visitor has the wheel. */
  function take() {
    const now = trip.current;
    caught.current = !!now && Math.abs(now.run.speed(Number(now.parts[0]?.currentTime ?? 0) / 1000)) > 150;
    if (now) {
      halt();
      aimed.current = null;
    } else loose(false);
    cancelAnimationFrame(easing.current);
  }
  /** One push of a wheel or trackpad is many events. The first of a new one lets a caught ship go. */
  function onWheel(e: WheelEvent) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    const fresh = e.timeStamp - wheeled.current > 250;
    wheeled.current = e.timeStamp;
    if (trip.current || (free.current && fresh)) take();
  }

  function onDown(e: PointerEvent<HTMLDivElement>) {
    take();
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
    const passed = Math.max(1, e.timeStamp - d.at);
    d.speed = d.speed * 0.6 + (((d.last - e.clientX) * 1000) / passed) * 0.4;
    d.last = e.clientX;
    d.at = e.timeStamp;
    e.currentTarget.scrollLeft = d.from - (e.clientX - d.x);
  }
  function onUp(e: PointerEvent<HTMLDivElement>) {
    // The tap that stopped the ship has its click by now.
    if (caught.current) window.setTimeout(() => (caught.current = false), 400);
    const d = drag.current;
    const c = chart.current;
    if (!d || !c) return;
    const el = e.currentTarget;
    if (d.moved && !free.current) {
      // Let go on the move and it glides on. Either way it's bound for the nearest stop, and a real drag never ends where it began.
      const speed = e.timeStamp - d.at < 80 ? d.speed : 0;
      const by = el.scrollLeft - d.from;
      const to = el.scrollLeft + speed * 0.3;
      const ahead = c.stops.filter((stop) => Math.abs(by) > c.wide * 0.12 && (stop - d.from) * by > 0);
      const at = (ahead.length > 0 ? ahead : c.stops).reduce((best, one) => (Math.abs(one - to) < Math.abs(best - to) ? one : best));
      aimed.current = null;
      // It keeps the hand's speed only if that's the way it's going, and not so much that it runs past.
      const far = at - el.scrollLeft;
      const seconds = Math.max(0.6, timeFor(far));
      const most = (Math.abs(far) * 10) / seconds / 2.5;
      glide(at, { seconds, speed: speed * far > 0 ? Math.sign(far) * Math.min(Math.abs(speed), most) : 0 });
      report(at);
    }
    if (d.moved && free.current) calm.current = window.setTimeout(() => settle.current(), 140);
    delete el.dataset.dragging;
    // The click that ends a drag comes right after this; let it see that it was a drag.
    window.setTimeout(() => (drag.current = null));
  }

  function letGo(e: TouchEvent) {
    held.current = e.touches.length > 0;
    window.clearTimeout(calm.current);
    calm.current = window.setTimeout(() => settle.current(), 140);
  }

  /** One tap asks. The tag stays on the food when the question is closed. */
  function pick(good: Good) {
    if (drag.current?.moved || caught.current) return;
    const at = view.current?.scrollLeft ?? 0;
    hang(good, at);
    ask(askFood(good));
    setHere({ hold: good.hold, item: good.id });
    // From the first picture, a food at its edge comes into view behind the question.
    if (at <= 2 && (chart.current?.names[good.id]?.[1] ?? 0) > (chart.current?.wide ?? 0)) toFood(good, "quick");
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
    // From one end to the other there's nothing to watch go by.
    const how = e.key === "Home" || e.key === "End" ? "jump" : undefined;
    if (inTabs) return pickHold(next.dataset.hold as HoldId, how);
    const good = goodOf(next.dataset.id ?? null);
    if (!good) return;
    toFood(good, how ?? "quick");
    look(good.hold, good.id);
  }

  /** Tab brings a food that's partly off the screen to the middle, its name included. */
  function focus(good: Good, button: HTMLElement) {
    const el = view.current;
    if (!el || !button.matches(":focus-visible")) return;
    const { left, right } = el.getBoundingClientRect();
    const cut = [...button.children].some((part) => part.getBoundingClientRect().left < left + 2 || part.getBoundingClientRect().right > right - 2);
    if (cut) toFood(good, "quick");
  }
  // The foods hold on to one pair of hands for good, so a new word under the ship is never a new ship.
  const latest = useRef<Hands>({ pick, focus });
  latest.current = { pick, focus };
  const [hands] = useState<Hands>(() => ({ pick: (good) => latest.current.pick(good), focus: (good, button) => latest.current.focus(good, button) }));

  /** On to the furthest stop that passes no name by, and back the same way. Every hold gets its turn on the way. */
  function along(by: 1 | -1) {
    const c = chart.current;
    if (!c) return;
    const at = trip.current?.to ?? view.current!.scrollLeft;
    const all = c.stops.filter((stop) => (stop - at) * by > 2);
    const far = all.filter((stop) => (stop - at) * by >= STEP);
    const ahead = far.length > 0 ? far : all;
    const reach =
      by > 0
        ? Math.min(Infinity, ...c.whole.filter(([, right]) => right > at + c.wide + 1).map(([left]) => left))
        : Math.max(0, ...c.whole.filter(([left]) => left < at - 1).map(([, right]) => right - c.wide));
    if (by < 0) ahead.reverse();
    if (ahead[0] === undefined) return;
    const most = ahead.filter((stop) => (reach - stop) * by >= 0).at(-1) ?? ahead[0];
    // Never past the next hold without a stop there.
    const next = HOLDS[HOLDS.findIndex(({ id }) => id === seenAt(c, at)) + by];
    const turn = next && c.rests[next.id];
    const to = turn !== undefined && (most - turn) * by > 0 && (turn - at) * by >= STEP ? turn : most;
    aimed.current = null;
    glide(to);
    report(to);
  }

  return (
    <section className="qd-open" aria-label="Foods we’ve supplied, hold by hold" onKeyDown={onKey}>
      <div className="qd-stage">
        <div
          ref={view}
          className="qd-view"
          onScroll={onScroll}
          onWheel={onWheel}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onTouchStart={() => (held.current = true)}
          onTouchEnd={letGo}
          onTouchCancel={letGo}
        >
          <div ref={hull} className="qd-hull">
            <div className="qd-plates" aria-hidden="true">
              <ShipDrawing />
            </div>
            {GOODS.map((good) => (
              <Stowed key={good.id} good={good} chosen={mine === good} turned={mine === good && turned} stop={good === stop} hands={hands} />
            ))}
            <div ref={water} className="qd-water" aria-hidden="true">
              <canvas />
            </div>
          </div>
          <div ref={marks} className="qd-stops" aria-hidden="true">
            <i />
          </div>
        </div>
        <div ref={arrows}>
          {ALONG.map(({ by, label, d }) => (
            <button key={by} type="button" className="qd-along" data-by={by} aria-label={label} onClick={() => along(by)}>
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
            <i ref={bar} className="qd-bar" aria-hidden="true" />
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
