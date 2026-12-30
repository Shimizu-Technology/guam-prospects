import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { ignoreSameSpot } from "../../kit/sameSpot";
import { lift, places, swing, type Swing } from "./swing";

/** It rolls up by itself the first time the home page is seen, and never again. After that it's theirs to pull. */
let rolled = false;
/** Long enough to read the name. */
const HOLD = 650;
/** If the name is slow to arrive, the door doesn't wait for it any longer than this. */
const PATIENCE = 1500;
/** How far a finger goes before it's a pull and not a press. */
const SURE = 7;
/** Pixels a millisecond. Let go of faster than this, it keeps going that way. */
const THROWN = 0.35;
/** Two taps closer together than this are one tap, so a double tap doesn't send the door back again. */
const TWICE = 350;
/** Two or three frames. */
const AHEAD = 40;

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Carries the page on after a swipe that began on the handle, slowing down as the phone's own scrolling does. */
function coast(speed: number) {
  const from = window.scrollY;
  const began = performance.now();
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    for (const touch of ["pointerdown", "wheel", "keydown"]) window.removeEventListener(touch, stop, true);
  };
  const step = (now: number) => {
    const t = Math.max(0, now - began);
    window.scrollTo({ top: from - speed * 455 * (1 - Math.exp(-t / 325)), behavior: "instant" });
    if (t < 1600) frame = requestAnimationFrame(step);
    else stop();
  };
  frame = requestAnimationFrame(step);
  for (const touch of ["pointerdown", "wheel", "keydown"]) window.addEventListener(touch, stop, { capture: true, passive: true });
}

interface Pull {
  y: number;
  x: number;
  touch: boolean;
  /** Where the door was when it came to hand, or where the page was when it turned out to be a scroll. */
  door?: number;
  page?: number;
  trail: { y: number; t: number }[];
}

/**
 * A roll-up door with the name on it. Lifted, its last slats stay in view with the name on them, so the same
 * painted name is the heading of the page. The door is one picture that only ever slides.
 */
export function Door({ sign, children }: { sign: ReactNode; children: ReactNode }) {
  const [shut, setShut] = useState(() => !rolled && !still());
  /** Up, or on its way there. */
  const [up, setUp] = useState(!shut);
  const opening = useRef<HTMLDivElement>(null);
  const door = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLDivElement>(null);
  /** The run it's on. */
  const run = useRef<{ swing: Swing; play: Animation; down: boolean } | null>(null);
  const held = useRef<Pull | null>(null);
  const pulled = useRef(false);
  const tapped = useRef(-TWICE);

  const depth = () => (opening.current?.clientHeight ?? 0) - (name.current?.offsetHeight ?? 0);

  /** The links behind it, and how far down the top of each one is. Measured before the door moves, never while it does. */
  const links = useRef<{ link: HTMLElement; top: number }[]>([]);
  function measure() {
    const top = opening.current?.getBoundingClientRect().top ?? 0;
    links.current = [...(opening.current?.querySelectorAll<HTMLElement>(".lf-inside a") ?? [])].map((link) => ({ link, top: link.getBoundingClientRect().top - top }));
  }
  /** What can be pressed is what can be seen: a link works once the door's edge is past all of it, and not before. */
  function uncover(y: number, tall: number) {
    const edge = Math.max(0, y) + tall;
    for (const { link, top } of links.current) if (link.inert !== top < edge) link.inert = top < edge;
  }
  const following = useRef(0);
  /** Keeps the links in step with the door for as long as it runs. */
  function follow() {
    const tall = name.current?.offsetHeight ?? 0;
    const step = () => {
      const now = run.current;
      if (!now) return;
      const t = Number(now.play.currentTime ?? 0);
      // Coming down, it looks a little ahead, so a link is out of reach before the door gets to it.
      uncover(Math.max(now.swing.at(t).y, now.swing.at(Math.min(now.swing.time, t + AHEAD)).y), tall);
      following.current = requestAnimationFrame(step);
    };
    cancelAnimationFrame(following.current);
    step();
  }

  /** Stops it where it is. */
  function stop(): { y: number; v: number } {
    const now = run.current;
    if (!now) return { y: shut ? depth() : 0, v: 0 };
    const at = now.swing.at(Number(now.play.currentTime ?? 0));
    now.play.onfinish = null;
    now.play.cancel();
    run.current = null;
    return at;
  }

  function send(down: boolean, from = stop()) {
    const el = door.current;
    if (!el) return;
    rolled = true;
    const far = depth();
    const land = () => {
      run.current = null;
      el.style.transform = "";
      el.dataset.shut = String(down);
      setShut(down);
      for (const { link } of links.current) link.inert = down;
    };
    setUp(!down);
    measure();
    const to = down ? far : 0;
    if (still() || (Math.abs(from.y - to) < 1 && Math.abs(from.v) < 0.05)) return land();
    const next = swing(from.y, to, from.v);
    // Under the run, in case it's let go of a frame before or after.
    el.style.transform = lift(to, far);
    const play = el.animate(places(next, far), { duration: next.time, easing: "linear" });
    play.onfinish = land;
    run.current = { swing: next, play, down };
    follow();
  }
  const latest = useRef(send);
  useEffect(() => void (latest.current = send));

  // The first time: shut for as long as it takes to read the name, and then up.
  useLayoutEffect(() => {
    if (rolled || still()) return;
    measure();
    for (const { link } of links.current) link.inert = true;
    let timer = 0;
    let here = true;
    const go = () => {
      if (!here || rolled || held.current) return;
      // In a tab nobody is looking at, it waits.
      if (document.hidden) document.addEventListener("visibilitychange", wait, { once: true });
      else latest.current(false);
    };
    const wait = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(go, HOLD);
    };
    const logo = door.current?.querySelector("img");
    const seen = logo && !logo.complete ? new Promise((done) => logo.addEventListener("load", done, { once: true })) : Promise.resolve();
    void Promise.race([seen, new Promise((done) => window.setTimeout(done, PATIENCE))]).then(() => here && wait());
    return () => {
      here = false;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", wait);
    };
  }, []);
  useEffect(
    () => () => {
      cancelAnimationFrame(following.current);
      if (run.current) run.current.play.onfinish = null;
      run.current?.play.cancel();
    },
    []
  );

  const speed = (trail: Pull["trail"]) => {
    const first = trail[0];
    const last = trail.at(-1);
    return first && last && last.t > first.t ? (last.y - first.y) / (last.t - first.t) : 0;
  };

  const handle = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      pulled.current = false;
      if (e.button !== 0 || !e.isPrimary) return;
      held.current = { x: e.clientX, y: e.clientY, touch: e.pointerType === "touch", trail: [{ y: e.clientY, t: e.timeStamp }] };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const hand = held.current;
      const el = door.current;
      if (!hand || !el || !e.isPrimary) return;
      if (e.buttons === 0) return letGo();
      const moved = e.clientY - hand.y;
      if (hand.door === undefined && hand.page === undefined) {
        if (Math.abs(moved) < SURE) return;
        pulled.current = true;
        hand.y += Math.sign(moved) * SURE;
        // Lifted already, there's nowhere for it to go but down. Anything else is someone scrolling.
        const up = !shut && !run.current;
        if (hand.touch && up && (moved < 0 || window.scrollY > 8)) hand.page = window.scrollY;
        else {
          rolled = true;
          hand.door = stop().y;
          measure();
        }
      }
      hand.trail = [...hand.trail.filter((p) => e.timeStamp - p.t < 90), { y: e.clientY, t: e.timeStamp }];
      if (hand.page !== undefined) window.scrollTo({ top: hand.page - (e.clientY - hand.y), behavior: "instant" });
      else {
        const far = depth();
        const y = Math.min(far, Math.max(0, (hand.door ?? 0) + e.clientY - hand.y));
        el.style.transform = lift(y, far);
        uncover(y, name.current?.offsetHeight ?? 0);
      }
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const { left, right, top, bottom } = e.currentTarget.getBoundingClientRect();
      // Slid off it before letting go. That isn't a press.
      if (!pulled.current && (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom)) pulled.current = true;
      letGo(e.timeStamp);
    },
    onPointerCancel: () => letGo(),
    onLostPointerCapture: () => letGo(),
    onClick: (e: MouseEvent<HTMLElement>) => {
      e.stopPropagation();
      const drag = pulled.current && e.detail > 0;
      pulled.current = false;
      if (drag || (e.detail > 0 && e.timeStamp - tapped.current < TWICE)) return;
      if (e.detail > 0) tapped.current = e.timeStamp;
      send(run.current ? !run.current.down : !shut);
    },
  };

  function letGo(at?: number) {
    const hand = held.current;
    held.current = null;
    if (!hand) return;
    // A finger that had stopped before it lifted isn't throwing anything.
    const v = at !== undefined && at - (hand.trail.at(-1)?.t ?? 0) < 60 ? speed(hand.trail) : 0;
    if (hand.page !== undefined) return void (Math.abs(v) > 0.05 && coast(v));
    if (hand.door === undefined) return;
    const far = depth();
    const y = Math.min(far, Math.max(0, hand.door + (hand.trail.at(-1)?.y ?? hand.y) - hand.y));
    send(Math.abs(v) > THROWN ? v > 0 : y > far / 2, { y, v: Math.max(-2.4, Math.min(2.4, v)) });
  }

  /** A tap that came down on the door isn't for the link the door has let go of by the time the finger's up. */
  const onDoor = useRef(false);
  const linkAt = (at: EventTarget) => (at instanceof Element ? at.closest(".lf-inside a") : null);

  return (
    <div
      className="lf-opening"
      ref={opening}
      onPointerDownCapture={(e) => void (onDoor.current = !linkAt(e.target))}
      onClickCapture={(e) => {
        const meant = !onDoor.current;
        onDoor.current = false;
        if (meant || e.detail === 0 || !linkAt(e.target)) return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div className="lf-inside" id="lf-inside">
        {children}
      </div>
      {/* Shut, a tap anywhere on it will do. The handle is the button. The second half of a double tap isn't for what it uncovers. */}
      <div
        className="lf-door"
        ref={door}
        data-shut={shut}
        onClick={(e) => {
          if (!shut || run.current) return;
          ignoreSameSpot({ x: e.clientX, y: e.clientY });
          send(false);
        }}
      >
        <div className="lf-door-name" ref={name}>
          {sign}
          <div className="lf-rail">
            <button type="button" className="lf-handle" aria-expanded={up} aria-controls="lf-inside" aria-label="The door" draggable={false} {...handle}>
              <i />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
