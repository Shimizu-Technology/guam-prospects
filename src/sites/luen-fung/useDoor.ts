import { screenHeight } from "../../screenHeight";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { useLocation, useNavigate, useNavigationType } from "react-router";
import { course, holdDoor, runDoor, runTime, type DoorParts } from "./door";
import { BASE } from "./facts";

/** Where each visit was scrolled to when the door last moved, so Back and Forward return to the same place. */
const leftAt = new Map<string, number>();

/** A door on the move, or in someone's hand: where it's taking the page, and how to stop it. */
interface Run {
  /** Where the page is to be scrolled when the door lands. */
  to: number;
  drop: number;
  /** Clears it all away and says how far up the door was, 0 to 1. */
  stop: () => number;
}
/** A finger or mouse on the handle. */
interface Pull {
  x: number;
  y: number;
  /** It went sideways first, so it isn't a pull on the door, wherever it goes next. */
  aside?: boolean;
  /** Once it's moving the door: how far up the door was, how tall it is, and how to move it. */
  door?: { from: number; height: number; set: (p: number) => void };
  /** A finger, which may only be scrolling the page. */
  touch: boolean;
  /** The door is up and all of the truck above it is in view, so pulling down can only mean the door. */
  down: boolean;
  /** A quick one, scrolling the page from here, the way it would have anywhere else. */
  scroll?: { top: number; y: number };
  /** When and where it was first pressed. */
  began: { y: number; t: number };
  /** The last few places it was, to tell a flick from a slow pull. */
  trail: { y: number; t: number }[];
}

/** How far a finger goes before it's a pull and not a press. */
const SURE = 10;
/** A touch shorter than this, in milliseconds, is a scroll that happened to start on the handle. */
const FLICK = 450;
/** Pixels a millisecond. A finger going faster than this from the start is scrolling, and a pull on a door is slower. */
const QUICK = 0.5;
/** How fast a page let go of comes to rest, in milliseconds. */
const COAST = 325;
/** Stops a page that's still coasting. */
let rest: () => void = () => undefined;
/** Carries the page on after a quick swipe, slowing down as the phone's own scrolling does. */
function coast(speed: number) {
  rest();
  const from = window.scrollY;
  const far = -speed * COAST * 1.4;
  if (Math.abs(far) < 4) return;
  const began = performance.now();
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    for (const touch of ["pointerdown", "wheel", "keydown"]) window.removeEventListener(touch, stop, true);
  };
  const step = (now: number) => {
    const t = Math.max(0, now - began);
    window.scrollTo({ top: from + far * (1 - Math.exp(-t / COAST)), behavior: "instant" });
    if (t < COAST * 5) frame = requestAnimationFrame(step);
    else stop();
  };
  frame = requestAnimationFrame(step);
  for (const touch of ["pointerdown", "wheel", "keydown"]) window.addEventListener(touch, stop, { capture: true, passive: true });
  rest = stop;
}

const place = (el: Element | null | undefined) => el?.getBoundingClientRect().top ?? 0;
const high = (el: Element) => el.getBoundingClientRect().height;
const entry = () => Number(window.history.state?.idx ?? 0);

/**
 * Everything about the door that moves. `open` is what the address says. The page is laid out `shut` only
 * while the door is all the way down, and what's `under` the truck stays until the door is all the way up.
 */
export function useDoor(open: boolean, home: boolean, onLift: () => void) {
  const { key } = useLocation();
  const cameBack = useNavigationType() === "POP";
  const navigate = useNavigate();
  const [shut, setShut] = useState(!open);
  const [under, setUnder] = useState(!open);
  if (open && shut) setShut(false);
  if (!open && !under) setUnder(true);

  const truck = {
    opening: useRef<HTMLDivElement>(null),
    sign: useRef<HTMLDivElement>(null),
    roll: useRef<HTMLDivElement>(null),
    bar: useRef<HTMLDivElement>(null),
    bumper: useRef<HTMLDivElement>(null),
    below: useRef<HTMLDivElement>(null),
  };
  const parts = useRef(truck);
  const was = useRef(open);
  const run = useRef<Run | null>(null);
  const pull = useRef<Pull | null>(null);
  const pulled = useRef(false);
  const visit = useRef(key);
  /** The entry in the browser's history that last had the door up. */
  const lastOpen = useRef<number | null>(null);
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

  /** Every element the door needs, or null before they're all there. */
  function elements() {
    const { opening, sign, roll, bar, bumper, below } = parts.current;
    const box = opening.current;
    const page = box?.closest<HTMLElement>(".kit-root");
    const stage = page?.parentElement;
    if (!box || !page || !stage || !sign.current || !roll.current || !bar.current || !bumper.current) return null;
    return {
      box,
      page,
      stage,
      sign: sign.current,
      roll: roll.current,
      bar: bar.current,
      bumper: bumper.current,
      below: below.current,
      cargo: box.querySelector<HTMLElement>(".lf-cargo"),
    };
  }
  type Elements = NonNullable<ReturnType<typeof elements>>;

  /** The painted panel's height, whether or not it's showing. */
  function tall({ sign }: Elements) {
    const hidden = sign.hidden;
    sign.hidden = false;
    const { height } = sign.getBoundingClientRect();
    sign.hidden = hidden;
    return height;
  }

  /**
   * While the door moves, the page is held at the top behind a frame the size of the screen, and slid by hand:
   * from `now` scrolled down to `then`. The list keeps its place on the screen, and the door goes by over it.
   */
  function hold(
    el: Elements,
    at: {
      top: number;
      height: number;
      now: number;
      then: number;
      cargo: [from: number, to: number];
      drop?: number;
      /** How far along the page is at each step, where it has to keep time with the door. */
      steps?: number[];
    },
    time: number
  ): { door: DoorParts; tidy: () => void } {
    const { top, height, now, then } = at;
    const rail = high(el.bar);
    // This clip exists only while the door moves. Cover the visible screen
    // even when the browser bars have withdrawn since the page opened.
    const frameHeight = window.innerHeight;
    el.stage.style.cssText = `height:${frameHeight}px;overflow:clip`;
    window.scrollTo({ top: 0, behavior: "instant" });
    const slide: KeyframeAnimationOptions = at.steps
      ? { duration: time, easing: "linear", fill: "both" }
      : { duration: Math.min(300, time), easing: "cubic-bezier(0.3, 0.7, 0.3, 1)", fill: "both" };
    const between = (a: number, b: number) =>
      (at.steps ?? [0, 1]).map((p) => ({ transform: `translateY(${(a + (b - a) * p).toFixed(2)}px)` }));
    const moves = [el.page.animate(between(-now, -then), slide)];
    el.box.style.overflow = "clip";
    if (el.cargo) {
      const own = top + rail;
      moves.push(
        el.cargo.animate(between(at.cargo[0] - own + now, at.cargo[1] - own + then), slide)
      );
    }
    el.bumper.dataset.moving = "";
    el.bumper.style.top = `${place(el.box) - place(el.box.parentElement) + height + rail}px`;
    if (el.below) {
      el.below.dataset.moving = "";
      el.below.style.top = `${top + height + rail + high(el.bumper)}px`;
    }
    const drop = at.drop ?? Math.max(80, frameHeight - (top - Math.max(now, then)) - height - rail);
    return {
      door: {
        sign: el.sign,
        bar: el.bar,
        roll: el.roll,
        under: el.below ? [el.bumper, el.below] : [el.bumper],
        height,
        drop,
      },
      tidy: () => {
        for (const m of moves) m.cancel();
        el.stage.style.cssText = "";
        el.box.style.overflow = "";
        for (const part of [el.bumper, el.below]) {
          if (!part) continue;
          delete part.dataset.moving;
          part.style.top = "";
        }
      },
    };
  }

  /** Sends the door up or down from wherever it is, and leaves the page scrolled to `to`. */
  function swing(up: boolean, scrollTo: (top: number, from: number) => number) {
    const el = elements();
    if (!el) return;
    // Where everything is on the screen this instant, mid-run or not.
    const turned = run.current;
    const from = turned ? turned.to : scrolled.current;
    const seenAt = { box: place(el.box), cargo: place(el.cargo) };
    const start = turned ? turned.stop() : up ? 0 : 1;
    run.current = null;

    const top = place(el.box) + window.scrollY;
    const to = scrollTo(top, from);
    const height = tall(el);
    const rail = high(el.bar);
    // How far the page is scrolled with the door in it, now and at the end. Past the rail, only the list is scrolled.
    const now = turned ? top - seenAt.box : up ? from : Math.min(from, top);
    const then = up ? Math.min(to, top) : to;
    const land = () => {
      if (up) setUnder(false);
      else setShut(true);
    };
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || now > top + height * 0.5 || then > top + height * 0.5) {
      // Nobody is looking at the door.
      land();
      const go = () => window.scrollTo({ top: to, behavior: "instant" });
      go();
      requestAnimationFrame(() => requestAnimationFrame(go));
      return;
    }

    const ends = up ? top + rail - to : seenAt.cargo;
    const starts = turned && Math.abs(seenAt.cargo - ends) < screenHeight() ? seenAt.cargo : ends;
    // Opening from further down, the page comes down only as fast as the door goes up, so the rail never drops.
    const steps = up && then < now && start < 1 ? course(up, start).map((p) => Math.min(1, Math.max(0, (p - start) / (1 - start)))) : undefined;
    const { door, tidy } = hold(
      el,
      { top, height, now, then, cargo: [starts, ends], drop: turned?.drop, steps },
      runTime(up, start)
    );
    const stop = runDoor(door, up, start, () => {
      run.current = null;
      tidy();
      // The door has landed: in one step, the page becomes the shut truck underneath it, or the open one.
      flushSync(land);
      scrolled.current = to;
      window.scrollTo({ top: to, behavior: "instant" });
    });
    run.current = {
      to,
      drop: door.drop,
      stop: () => {
        tidy();
        return stop();
      },
    };
  }

  useLayoutEffect(() => {
    const last = visit.current;
    visit.current = key;
    if (open) lastOpen.current = entry();
    if (was.current === open) return;
    was.current = open;
    leftAt.set(last, run.current ? run.current.to : scrolled.current);
    // Typing with a phone keyboard up: bring the results just past the name, to the top of what's left of the screen.
    const small = matchMedia("(pointer: coarse)").matches || screenHeight() < 620;
    swing(open, (top, from) =>
      cameBack ? (leftAt.get(key) ?? 0) : !open ? 0 : home && small ? top + 6 : Math.min(from, top)
    );
    // `swing` only reads refs, so it's the same whichever render it came from.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, home, cameBack, key]);
  useEffect(() => () => void run.current?.stop(), []);

  /** Back to the list the door was coming down over, exactly as it was. */
  function reopen() {
    const steps = lastOpen.current === null ? 0 : lastOpen.current - entry();
    if (steps) void navigate(steps);
    else void navigate(`${BASE}/list`);
  }

  /** The handle has been pulled far enough to mean it: the door comes to hand. */
  function take(held: Pull) {
    const turned = run.current;
    const from = turned ? turned.to : window.scrollY;
    const el = elements();
    if (!el) return;
    const seenAt = { box: place(el.box), cargo: place(el.cargo) };
    const start = turned ? turned.stop() : open ? 1 : 0;
    run.current = null;
    if (!turned)
      flushSync(() => {
        if (!open) onLift();
        setShut(false);
        setUnder(true);
      });
    const all = elements();
    if (!all) return;
    const top = place(all.box) + window.scrollY;
    const height = tall(all);
    const now = turned ? top - seenAt.box : open ? Math.min(from, top) : from;
    const cargo = turned || open ? seenAt.cargo : top + high(all.bar);
    const { door, tidy } = hold(all, { top, height, now, then: now, cargo: [cargo, cargo], drop: turned?.drop }, 1);
    const hand = holdDoor(door, start);
    held.door = { from: start, height, set: hand.set };
    run.current = {
      to: from,
      drop: door.drop,
      stop: () => {
        tidy();
        return hand.stop();
      },
    };
  }

  // While the handle is held, the page slides under the pointer. A browser that takes that for dragging a link
  // stops sending moves, and the door would hang there.
  useEffect(() => {
    const no = (e: DragEvent) => {
      if (pull.current) e.preventDefault();
    };
    window.addEventListener("dragstart", no, true);
    return () => window.removeEventListener("dragstart", no, true);
  }, []);

  /** It turned out to be a quick swipe: the door is back where it was at once, and the page follows the finger. */
  function justScroll(held: Pull) {
    let top = window.scrollY;
    if (held.door && run.current) {
      top = run.current.to;
      run.current.stop();
      run.current = null;
      held.door = undefined;
      flushSync(() => (open ? setUnder(false) : setShut(true)));
    }
    held.scroll = { top, y: held.began.y };
  }

  /** The browser took the touch for something else, so the door goes back to where it was. */
  function putBack() {
    const held = pull.current;
    pull.current = null;
    if (!held?.door || !run.current) return;
    const { to } = run.current;
    swing(open, () => to);
  }

  /** The hand is off it, however that came about. */
  function letGo(at?: { y: number; t: number }) {
    const held = pull.current;
    pull.current = null;
    if (held?.scroll) {
      const first = held.trail[0];
      const last = at ?? held.trail.at(-1);
      if (first && last && last.t > first.t) coast((last.y - first.y) / (last.t - first.t));
      return;
    }
    if (!held?.door || !run.current) return;
    // Where it was let go counts too: a quick flick can be over in two moves.
    if (at) held.trail = [...held.trail.filter((p) => at.t - p.t < 90), at];
    const last = held.trail[held.trail.length - 1];
    const before = held.trail[0];
    const moved = last ? last.y - held.began.y : 0;
    const quick = !!last && last.t - held.began.t < 350 && Math.abs(moved) >= 24;
    const speed = last && before && last.t > before.t ? (last.y - before.y) / (last.t - before.t) : 0;
    const far = held.door.from - ((last?.y ?? held.y) - held.y) / held.door.height;
    const third = held.door.from > 0.5 ? far > 0.67 : far > 0.33;
    // By now a thumb flicking past has been taken for a scroll, so a door still in hand on the way up was pulled on purpose: a third
    // of the way or a brisk finish opens it. On the way down a quick one still settles back.
    const flicked = held.touch && !!last && (last.t - held.began.t < FLICK || Math.abs(speed) > 0.7);
    // Open, with nothing above to scroll to, a quick pull down shuts it.
    const shuts = held.down && moved >= 24 && speed >= 0;
    // With a mouse, a flick or a short quick pull says which way. Otherwise a third of the way there is enough.
    const lifts = third || (moved <= -24 && speed < -0.35);
    const up = held.touch && !open ? lifts : held.touch && flicked ? !shuts : held.touch ? third : Math.abs(speed) > 0.35 ? speed < 0 : quick ? moved < 0 : third;
    const { to } = run.current;
    if (up === open) swing(open, () => to);
    else if (up && held.door.from > 0) reopen();
    else void navigate(up ? `${BASE}/list` : BASE);
  }

  const handle = {
    draggable: false,
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      pulled.current = false;
      if (e.button !== 0 || !e.isPrimary) return;
      const at = { y: e.clientY, t: e.timeStamp };
      pull.current = { x: e.clientX, y: e.clientY, touch: e.pointerType === "touch", down: open && place(elements()?.box) > -8, began: at, trail: [at] };
      // From here on every move and the release come to the handle, wherever the pointer gets to.
      if (e.currentTarget.isConnected) e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const held = pull.current;
      if (!held || !e.isPrimary) return;
      // Nothing is pressed, so the release was missed: it isn't being held.
      if (e.buttons === 0) return letGo({ y: e.clientY, t: e.timeStamp });
      if (!held.door && !held.scroll) {
        const along = Math.abs(e.clientY - held.y);
        const across = Math.abs(e.clientX - held.x);
        if (held.aside || Math.max(along, across) < SURE) return;
        // The door only goes up and down.
        if (across >= along) {
          held.aside = true;
          return;
        }
        pulled.current = true;
        const closing = held.down && e.clientY > held.y;
        if (held.touch && !closing && along / Math.max(1, e.timeStamp - held.began.t) > QUICK) justScroll(held);
        // From here the door moves with the hand, so it doesn't jump the few pixels it took to be sure.
        if (!held.scroll) {
          held.y += Math.sign(e.clientY - held.y) * SURE;
          take(held);
        }
      }
      if (!held.door && !held.scroll) return;
      const lately = held.trail.filter((p) => e.timeStamp - p.t < 90);
      held.trail = [...(lately.length > 0 ? lately : held.trail.slice(-1)), { y: e.clientY, t: e.timeStamp }];
      // Some start slowly and then go.
      const first = held.trail[0];
      if (held.door && held.touch && first && !(held.down && e.clientY > first.y) && e.timeStamp - held.began.t < FLICK / 2 && e.timeStamp - first.t > 24 && Math.abs(e.clientY - first.y) / (e.timeStamp - first.t) > QUICK * 1.5) justScroll(held);
      if (held.scroll) return window.scrollTo({ top: held.scroll.top - (e.clientY - held.scroll.y), behavior: "instant" });
      held.door?.set(held.door.from - (e.clientY - held.y) / held.door.height);
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      // Pressed, thought better of it, and slid off before letting go. That isn't a press.
      const { left, right, top, bottom } = e.currentTarget.getBoundingClientRect();
      if (pull.current && !pull.current.door && (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom))
        pulled.current = true;
      letGo({ y: e.clientY, t: e.timeStamp });
    },
    onPointerCancel: putBack,
    onLostPointerCapture: putBack,
    onClick: (e: MouseEvent<HTMLElement>) => {
      if (pulled.current && e.detail > 0) {
        // The end of a pull, not a press.
        e.preventDefault();
      } else if (!open && run.current) {
        e.preventDefault();
        reopen();
      }
      pulled.current = false;
    },
  };

  return { shut, under, truck, handle };
}
