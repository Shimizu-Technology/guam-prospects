import { ArrowDown } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { AwningStill } from "./Awning";
import { BreadArt } from "./BreadArt";
import { CakeArt } from "./CakeTop";
import { barDown, hangCloth, outAt, type Bar, type Cloth, type Cut } from "./cloth";
import { BASE, Photo } from "./Frame";

/** What's in the window, in the order the awning uncovers it. */
const TRAYS: { page: string; label: string; name: string; alt: string; fallback: ReactNode }[] = [
  { page: "breads", label: "Breads", name: "bread", alt: "Braided challah with sesame", fallback: <BreadArt name="pullman" eager /> },
  { page: "donuts", label: "Donuts", name: "donuts", alt: "A dozen donuts in Crown Bakery’s green and white striped box", fallback: <BreadArt name="donut" eager /> },
  { page: "cakes", label: "Cakes", name: "cakes", alt: "Round cake with the Guam flag printed on top, edged in red piping", fallback: <CakeArt red /> },
];

/** The awning goes up by itself once a visit. After that it's already up. */
let opened = false;
/** The tray they left in the window is there when they come back. */
let kept = 0;
/** Trays whose photo is here. Until then each one holds a drawing, so the window is never empty. */
let here: readonly boolean[] = TRAYS.map(() => false);
/** Trays whose photo couldn't be had. The awning passes them over. */
const lost = new Set<number>();
/** No photo could be had, so they go round the drawings. */
const allLost = () => lost.size === TRAYS.length;
/** The next tray there's a photo for. With no other, it's the one that's there. */
const after = (tray: number) => TRAYS.map((_, i) => (tray + 1 + i) % TRAYS.length).find((i) => allLost() || !lost.has(i)) ?? tray;

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** Five stripes across a phone. All the way down, it leaves a strip of the window under it. */
function cutFor(width: number, height: number): Cut {
  const phone = width < 700;
  const valance = phone ? (height < 330 ? 0.52 : 0.6) : 0.5;
  const rest = Math.round(phone ? clamp(height * 0.13, 32, 50) : clamp(height * 0.15, 52, 84));
  const cut = (stripe: number) => ({ width, height, stripe, valance, rest, canopy: Math.round(height - stripe * valance - clamp(height * 0.12, 30, 54)) });
  if (phone) return cut(width / 5);
  // Nine scallops at rest, or fifteen on a very wide screen, so each of the window's posts goes up behind the middle of one and not through a notch.
  const scallop = width / (width > 1500 ? 15 : 9);
  let made = cut(scallop);
  for (let i = 0; i < 5; i++) made = cut((made.stripe * scallop) / barDown(made, 0).stripe);
  return made;
}

/** Where the handle hangs, in stripes below the bar. */
const HANGS = 0.03;
/** How far down the awning is when the page opens, with the bread already showing under it. */
const FIRST = 0.36;
/** A finger that has moved this many pixels is pulling, not tapping. */
const SLACK = 6;
/** How long the awning stays down for a picture that's still on its way. */
const PATIENCE = 2500;
/** How long it's down once the tray behind it has changed. */
const DWELL = 130;

const wait = (ms: number) => new Promise<false>((done) => window.setTimeout(() => done(false), ms));
const drawn = (img: HTMLImageElement | null) => !img || (img.complete && img.naturalWidth > 0);
/** True once the picture can be shown, false if it can't be had. */
async function arrived(img: HTMLImageElement | null): Promise<boolean> {
  if (!img) return true;
  if (!img.complete || !img.currentSrc) {
    await new Promise((done) => {
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    });
  }
  await img.decode().catch(() => {});
  return drawn(img);
}

/**
 * The opening: the shop's awning over its window. It starts part of the way down, with the bread under it, and goes up.
 * On a phone the window holds one tray. Pull the awning and it comes down over the window, then goes up off the next
 * tray, so there's always something in the window. A wide window holds all three, and each is the way to its page.
 */
export function ShopWindow() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pull = useRef<HTMLButtonElement>(null);
  const trays = useRef<HTMLDivElement>(null);
  const lamp = useRef<HTMLSpanElement>(null);
  const lee = useRef<HTMLSpanElement>(null);
  const cloth = useRef<Cloth | null>(null);
  const size = useRef<Cut | null>(null);
  const [cut, setCut] = useState<Cut | null>(null);
  /** No cloth to move: they asked for less motion, or the browser can't draw it. */
  const [still, setStill] = useState(reduced);
  const [tray, setTray] = useState(kept);
  /** The tray that was there before, for as long as it takes to go. */
  const [was, setWas] = useState<number | null>(null);
  const [next, setNext] = useState(() => after(kept));
  const [come, setCome] = useState(here);
  const [pulled, setPulled] = useState(false);
  const phase = useRef<"rest" | "down" | "waiting" | "up">("rest");
  /** Goes up whenever a wait for a picture no longer matters. */
  const turn = useRef(0);
  const drag = useRef<{ id: number; y: number; from: number; moved: boolean; /** The last way it went, and the furthest it got that way. */ pulling: boolean; far: number; /** The tray changed while the awning was down. */ turned: boolean } | null>(null);
  const at = useRef<{ bar: Bar; down: number }>({ bar: { out: 0, y: 0, stripe: 0 }, down: 0 });
  const forget = useCallback(() => void turn.current++, []);
  const picture = (index: number) => trays.current?.children[index]?.querySelector<HTMLImageElement>("picture img") ?? null;

  const show = useCallback((to: number) => {
    if (to !== kept) setWas(kept);
    kept = to;
    setTray(to);
    setNext(after(to));
  }, []);
  /** The next tray, once it can be shown. If its photo can't be had, the one that's there stays. */
  const change = useCallback(
    async (patience: number) => {
      const mine = ++turn.current;
      const to = after(kept);
      const img = picture(to);
      const come = allLost() || drawn(img) || (await Promise.race([arrived(img), wait(patience)]));
      if (mine !== turn.current) return false;
      if (come) show(to);
      else if (img?.complete) {
        lost.add(to);
        setNext(after(kept));
      }
      return true;
    },
    [show],
  );
  const goUp = useCallback(() => {
    phase.current = "up";
    cloth.current?.send(0);
  }, []);

  /** It's down. What's behind it changes, and up it goes. */
  const land = useCallback(async () => {
    phase.current = "waiting";
    if (!(await change(PATIENCE))) return;
    const mine = turn.current;
    await wait(DWELL);
    if (mine === turn.current && phase.current === "waiting") goUp();
  }, [change, goUp]);

  const onMove = useCallback(
    (bar: Bar, down: number) => {
      at.current = { bar, down };
      const cut = size.current;
      if (!cut) return;
      if (pull.current) pull.current.style.transform = `translate(-50%, ${bar.y + bar.stripe * HANGS}px)`;
      if (lee.current) lee.current.style.transform = `translateY(${bar.y - cut.rest}px)`;
      if (lamp.current) lamp.current.style.opacity = `${1 - clamp(down, 0, 1) * 0.8}`;
      const hand = drag.current;
      if (hand?.moved) {
        // All the way down by hand: the next tray is what they uncover on the way up.
        if (down > 0.94 && !hand.turned) {
          const to = after(kept);
          if (drawn(picture(to))) {
            hand.turned = true;
            show(to);
          }
        }
        if (down < 0.5) hand.turned = false;
      } else if (phase.current === "down" && down > 0.985) void land();
      else if (phase.current === "up" && Math.abs(down) < 0.001) phase.current = "rest";
    },
    [land, show],
  );

  // Each photo takes the drawing's place once it can be drawn whole.
  useEffect(() => {
    let gone = false;
    TRAYS.forEach((_, i) => {
      const img = picture(i);
      if (!img || here[i]) return;
      void arrived(img).then((ok) => {
        if (ok) here = here.map((was, one) => was || one === i);
        if (!gone) setCome(here);
      });
    });
    return () => void (gone = true);
  }, []);

  // Before the first paint, so the awning is never missing from it.
  useLayoutEffect(() => {
    const box = stage.current;
    if (!box) return;
    const measure = () => {
      size.current = cutFor(box.clientWidth, box.clientHeight);
      setCut(size.current);
      cloth.current?.fit(size.current);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  useLayoutEffect(() => {
    const box = stage.current;
    const el = canvas.current;
    if (still || !box || !el || !size.current) return;
    const hung = hangCloth(el, size.current, onMove);
    if (!hung) return setStill(true);
    cloth.current = hung;
    hung.rest(opened ? 0 : FIRST);
    hung.fit(size.current);
    const mine = ++turn.current;
    phase.current = "rest";
    if (!opened) {
      void (async () => {
        await wait(420);
        for (let i = 0; i < TRAYS.length; i++) {
          if (mine !== turn.current) return;
          if (await arrived(picture(kept))) break;
          lost.add(kept);
          if (mine === turn.current) show(allLost() ? 0 : after(kept));
        }
        if (mine !== turn.current) return;
        opened = true;
        goUp();
      })();
    }
    // Out of sight it stops, up where it rests.
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry || entry.isIntersecting || drag.current) return;
      opened = true;
      turn.current++;
      phase.current = "rest";
      hung.rest(0);
    });
    seen.observe(box);
    // A phone can take the canvas back while the tab is away. The drawing stands in for it.
    const gone = (e: Event) => {
      e.preventDefault();
      setStill(true);
    };
    el.addEventListener("webglcontextlost", gone);
    // Whatever the awning was in the middle of, the window is left whole. The handle's own place is in its style.
    const [shade, light] = [lee.current, lamp.current];
    return () => {
      forget();
      phase.current = "rest";
      drag.current = null;
      el.removeEventListener("webglcontextlost", gone);
      seen.disconnect();
      hung.end();
      cloth.current = null;
      if (shade) shade.style.transform = "";
      if (light) light.style.opacity = "";
    };
  }, [still, onMove, goUp, show, forget]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => media.matches && setStill(true);
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  }, []);

  /** They've taken over: nothing that was waiting to move it still does. */
  function take() {
    opened = true;
    forget();
  }
  /** A tap, a key, or a tug: down it comes, and up off the next tray. One that's already on its way down is enough. Once it's going up again, it comes down for the one after. */
  function tug() {
    setPulled(true);
    if (!cloth.current) return void change(PATIENCE * 4);
    if (phase.current === "down" || phase.current === "waiting") return;
    take();
    phase.current = "down";
    cloth.current.send(1);
  }
  function down(e: PointerEvent<HTMLButtonElement>) {
    if (!cloth.current || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag.current = { id: e.pointerId, y: e.clientY, from: 0, moved: false, pulling: false, far: e.clientY, turned: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const hand = drag.current;
    const y = e.clientY;
    if (!hand || hand.id !== e.pointerId || !cut) return;
    if (!hand.moved) {
      if (Math.abs(y - hand.y) < SLACK) return;
      hand.moved = true;
      hand.pulling = y > hand.y;
      hand.from = at.current.bar.y;
      hand.y = hand.far = y;
      take();
      phase.current = "rest";
      return;
    }
    if (hand.pulling ? y > hand.far : y < hand.far) hand.far = y;
    else if (Math.abs(y - hand.far) >= SLACK) {
      hand.pulling = !hand.pulling;
      hand.far = y;
    }
    // The bar keeps its place under the finger. Past either end the cloth only gives a little.
    const rest = outAt(cut, cut.rest);
    const to = (outAt(cut, Math.max(1, hand.from + y - hand.y)) - rest) / (1 - rest);
    cloth.current?.hold(to < 0 ? -0.05 * (1 - Math.exp(to * 8)) : Math.min(1, to));
  }
  /** After a drag the browser sends a click as well. */
  const dragged = useRef(false);
  function up(e: PointerEvent<HTMLButtonElement>) {
    const hand = drag.current;
    if (!hand || hand.id !== e.pointerId) return;
    drag.current = null;
    dragged.current = hand.moved;
    if (!hand.moved) return;
    window.setTimeout(() => (dragged.current = false), 60);
    setPulled(true);
    // It finishes the way they were pulling. Held down until the tray changed, it only has to go up.
    if (hand.pulling && !hand.turned) tug();
    else goUp();
  }

  const inside = TRAYS[tray]!;
  const vars = cut && ({ "--lip": `${Math.round(barDown(cut, 0).y + barDown(cut, 0).stripe * cut.valance)}px` } as CSSProperties);
  return (
    <section className="cb-open" aria-labelledby="cb-open">
      <h1 id="cb-open">
        <span>The bakery under</span> <span>the green stripes.</span>
      </h1>
      <div ref={stage} className="cb-stage" data-still={still || undefined} style={vars ?? undefined}>
        <div className="cb-glass">
          <span ref={lamp} className="cb-lamp" />
          {/* A mouse that slides off the handle would start dragging the photo, and the pull would be lost. */}
          <div ref={trays} className="cb-trays" onDragStart={(e) => e.preventDefault()}>
            {TRAYS.map(({ page, name, alt, fallback }, i) => (
              <div key={name} className="cb-tray" data-tray={name} data-here={i === tray || undefined} data-was={(i === was && i !== tray) || undefined} data-new={(i === tray && was !== null) || undefined} data-come={come[i] || undefined} style={{ "--i": i } as CSSProperties}>
                <div className="cb-stand cb-photo-art" aria-hidden="true">
                  {fallback}
                </div>
                <Photo name={`window-${name}`} alt={alt} sizes="(max-width: 699px) 100vw, 34vw" priority={i === kept || page === "breads"} fallback={fallback} />
              </div>
            ))}
          </div>
          <span ref={lee} className="cb-lee" />
          <div className="cb-panes">
            {TRAYS.map(({ page, label }) => (
              <Link key={page} to={`${BASE}/${page}`}>
                <span>{label}</span>
              </Link>
            ))}
          </div>
        </div>
        {still ? cut && <AwningStill cut={cut} /> : <canvas ref={canvas} className="cb-cloth" aria-hidden="true" style={cut ? { width: cut.width, height: cut.height } : undefined} />}
        {/* The cloth itself can be tapped too. The handle says the same to a keyboard. */}
        <div className="cb-reach" onClick={tug} />
        <button
          ref={pull}
          type="button"
          className="cb-pull"
          style={still && cut ? { transform: `translate(-50%, ${barDown(cut, 0).y + barDown(cut, 0).stripe * HANGS}px)` } : undefined}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onClick={() => (dragged.current ? (dragged.current = false) : tug())}
        >
          <span>
            {still ? "Next: " : "Pull for "}
            {TRAYS[next]!.name}
          </span>
          {!still && <ArrowDown size={18} strokeWidth={2.6} aria-hidden="true" />}
        </button>
      </div>
      <div className="cb-open-foot">
        <p>Bread, donuts and cakes in Barrigada, Guam.</p>
        <Link className="cb-button cb-open-one" to={`${BASE}/${inside.page}`}>
          See the {inside.page}
        </Link>
        <Link className="cb-button cb-open-all" to={`${BASE}/breads`}>
          See the breads
        </Link>
      </div>
      <p className="cb-sr" role="status">
        {pulled && `In the window: ${inside.name}.`}
      </p>
    </section>
  );
}
