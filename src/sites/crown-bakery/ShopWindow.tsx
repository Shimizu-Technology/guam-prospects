import { ArrowDown } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { AwningStill } from "./Awning";
import { BreadArt } from "./BreadArt";
import { barAt, hangCloth, type Bar, type Cloth, type Cut } from "./cloth";
import { BASE, Photo } from "./Frame";

/** What's in the window, in the order the awning brings it out. */
const TRAYS: { page: string; name: string; alt: string; fallback: ReactNode }[] = [
  { page: "breads", name: "bread", alt: "Braided challah with sesame", fallback: <BreadArt name="pullman" eager /> },
  { page: "donuts", name: "donuts", alt: "A dozen donuts in Crown Bakery’s green and white striped box", fallback: <BreadArt name="donut" eager /> },
  { page: "cakes", name: "cakes", alt: "Round cake with the Guam flag printed on top, edged in red piping", fallback: <BreadArt name="pie" eager /> },
];

/** The awning comes out by itself once a visit. After that it's already out. */
let opened = false;
/** The tray they left in the window is there when they come back. */
let kept = 0;

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
/** From 0 to 1 between two points. */
const between = (n: number, from: number, to: number) => clamp((n - from) / (to - from), 0, 1);

/** Five stripes across a phone, and more cloth as the shop gets wider. */
function cutFor(width: number, height: number): Cut {
  const stripe = width < 700 ? width / 5 : clamp(width / 9.5, 84, 150);
  const canopy = Math.round(clamp(height * (width < 700 ? 0.27 : 0.29), 58, 190));
  const valance = height < 330 ? 0.64 : 0.76;
  return { width, stripe, canopy, valance, height: Math.round(canopy * 1.2 + stripe * valance * 1.35) };
}

/** Where the handle hangs, in stripes below the bar. */
const HANGS = 0.3;

/** How long to hold the awning in for a picture that's still on its way. */
const PATIENCE = 3000;
function arrived(img: HTMLImageElement | null, within: number): Promise<unknown> {
  if (!img || (img.complete && img.naturalWidth > 0)) return Promise.resolve();
  return Promise.race([
    new Promise((done) => img.addEventListener("load", done, { once: true })),
    new Promise((done) => window.setTimeout(done, within)),
  ]);
}

/**
 * The opening: the shop's awning over its window. While it's rolled up the glass is all sky. Bring it out
 * and its shade runs down the window, so you can see what's inside. On a phone the window holds one tray,
 * and the next one is there each time the awning comes out. A wide window holds all three.
 */
export function ShopWindow() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pull = useRef<HTMLButtonElement>(null);
  const sky = useRef<HTMLSpanElement>(null);
  const trays = useRef<HTMLDivElement>(null);
  const lamp = useRef<HTMLSpanElement>(null);
  const lee = useRef<HTMLSpanElement>(null);
  /** Where the bar is when the awning is all the way out. */
  const foot = useRef(0);
  const cloth = useRef<Cloth | null>(null);
  const [cut, setCut] = useState<Cut | null>(null);
  /** No cloth to move: they asked for less motion, or the browser can't draw it. */
  const [still, setStill] = useState(reduced);
  const [tray, setTray] = useState(kept);
  const [pulled, setPulled] = useState(false);
  /** Going up under the sign, waiting there for a picture, or out and at rest. */
  const phase = useRef<"out" | "in" | "waiting">("out");
  const drag = useRef<{ id: number; y: number; from: number; to: number; low: number; moved: boolean; turned: boolean } | null>(null);
  const at = useRef<Bar>({ out: 1, y: 0, stripe: 0 });
  const wide = () => (stage.current?.clientWidth ?? 0) >= 700;

  const show = useCallback((next: number) => {
    kept = next;
    setTray(next);
  }, []);
  const picture = (index: number) => trays.current?.children[index]?.querySelector("img") ?? null;

  /** Up under the sign: change the tray, then bring the awning out over it. */
  const bringOut = useCallback(() => {
    if (wide()) {
      phase.current = "out";
      return cloth.current?.send(1);
    }
    phase.current = "waiting";
    const next = (kept + 1) % TRAYS.length;
    void arrived(picture(next), PATIENCE).then(() => {
      if (phase.current !== "waiting" || !cloth.current) return;
      show(next);
      phase.current = "out";
      cloth.current.send(1);
    });
  }, [show]);

  const onMove = useCallback(
    (bar: Bar) => {
      at.current = bar;
      const { out } = bar;
      if (pull.current) pull.current.style.transform = `translate(-50%, ${bar.y + bar.stripe * HANGS}px)`;
      if (lee.current) lee.current.style.transform = `translateY(${bar.y - foot.current}px)`;
      if (sky.current) sky.current.style.transform = `translateY(${clamp(out, 0, 1) * 112}%)`;
      if (trays.current) trays.current.style.opacity = `${between(out, 0.04, 0.3)}`;
      if (lamp.current) lamp.current.style.opacity = `${between(out, 0.5, 1)}`;
      const hand = drag.current;
      if (hand?.moved) {
        // Pushed all the way up by hand: the next tray is there when they pull it down again.
        if (out < 0.08 && !hand.turned && !wide()) {
          const next = (kept + 1) % TRAYS.length;
          const img = picture(next);
          if (!img || img.complete) {
            hand.turned = true;
            show(next);
          }
        }
        if (out > 0.6) hand.turned = false;
      } else if (phase.current === "in" && out < 0.015) bringOut();
    },
    [bringOut, show],
  );

  // Before the first paint, so the awning is never missing from it.
  useLayoutEffect(() => {
    const box = stage.current;
    if (!box) return;
    const sized = () => cutFor(box.clientWidth, box.clientHeight);
    const measure = () => {
      const next = sized();
      foot.current = barAt(next, 1).y;
      setCut(next);
      cloth.current?.fit(next);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  useLayoutEffect(() => {
    const box = stage.current;
    const el = canvas.current;
    if (still || !box || !el) return;
    const first = cutFor(box.clientWidth, box.clientHeight);
    const hung = hangCloth(el, first, onMove);
    if (!hung) return setStill(true);
    cloth.current = hung;
    hung.fit(first);
    let left = false;
    if (opened) hung.rest(1);
    else {
      hung.rest(0);
      // It waits for the bread, with the sky still in the glass.
      void Promise.all([arrived(picture(kept), PATIENCE), new Promise((done) => window.setTimeout(done, 260))]).then(() => {
        if (left) return;
        opened = true;
        if (phase.current === "out" && !drag.current) hung.send(1);
      });
    }
    // Out of sight it stops, all the way out.
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry || entry.isIntersecting || drag.current) return;
      phase.current = "out";
      hung.rest(1);
    });
    seen.observe(box);
    // A phone can take the canvas back while the tab is away. The drawing stands in for it.
    const lost = (e: Event) => {
      e.preventDefault();
      hung.end();
      cloth.current = null;
      setStill(true);
    };
    el.addEventListener("webglcontextlost", lost);
    return () => {
      left = true;
      el.removeEventListener("webglcontextlost", lost);
      seen.disconnect();
      hung.end();
      cloth.current = null;
    };
  }, [still, onMove]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => media.matches && setStill(true);
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  }, []);

  /** A tap, a key, or a short tug: up it goes, and out again with the next tray. */
  function tug() {
    setPulled(true);
    if (!cloth.current) return show((kept + 1) % TRAYS.length);
    if (phase.current !== "out") return;
    phase.current = "in";
    cloth.current.send(0);
  }
  function down(e: PointerEvent<HTMLButtonElement>) {
    if (!cloth.current || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag.current = { id: e.pointerId, y: e.clientY, from: at.current.out, to: at.current.out, low: at.current.out, moved: false, turned: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const hand = drag.current;
    if (!hand || hand.id !== e.pointerId || !cut) return;
    const far = e.clientY - hand.y;
    if (!hand.moved) {
      if (Math.abs(far) < 6) return;
      hand.moved = true;
      hand.from = at.current.out;
      hand.y = e.clientY;
      phase.current = "out";
      return;
    }
    const reach = barAt(cut, 1).y - barAt(cut, 0).y;
    const to = hand.from + far / reach;
    // Past the end of its arms the cloth only gives a little.
    hand.to = to > 1 ? 1 + 0.16 * (1 - Math.exp(-(to - 1) * 2.4)) : Math.max(0, to);
    hand.low = Math.min(hand.low, hand.to);
    cloth.current?.hold(hand.to);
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
    // A short tug from where it hung, not the end of a longer pull they made themselves.
    if (e.type === "pointerup" && hand.to > 1.05 && hand.low > 0.85) return tug();
    setPulled(true);
    cloth.current?.send(1);
  }

  const here = TRAYS[tray]!;
  const next = TRAYS[(tray + 1) % TRAYS.length]!;
  return (
    <section className="cb-open" aria-labelledby="cb-open">
      <h1 id="cb-open">
        <span>Under the</span> <span>green stripes.</span>
      </h1>
      <div ref={stage} className="cb-stage" data-still={still || undefined} style={cut ? ({ "--lip": `${Math.round(barAt(cut, 1).y + cut.stripe * cut.valance)}px`, "--cord": `${Math.round(cut.stripe * HANGS)}px` } as CSSProperties) : undefined}>
        <div className="cb-glass">
          <span ref={lamp} className="cb-lamp" />
          <div ref={trays} className="cb-trays">
            {TRAYS.map(({ page, name, alt, fallback }, i) => (
              <div key={name} className="cb-tray" data-tray={name} data-here={i === tray || undefined} style={{ "--i": i } as CSSProperties}>
                <Photo name={`window-${name}`} alt={alt} sizes="(max-width: 699px) 100vw, 34vw" priority={i === kept || page === "breads"} fallback={fallback} />
              </div>
            ))}
          </div>
          <span ref={lee} className="cb-lee" />
          <span ref={sky} className="cb-sky" hidden={still} />
        </div>
        {still ? cut && <AwningStill cut={cut} /> : <canvas ref={canvas} className="cb-cloth" aria-hidden="true" style={cut ? { width: cut.width, height: cut.height } : undefined} />}
        <button
          ref={pull}
          type="button"
          className="cb-pull"
          style={still && cut ? { transform: `translate(-50%, ${barAt(cut, 1).y + cut.stripe * HANGS}px)` } : undefined}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onClick={() => (dragged.current ? (dragged.current = false) : tug())}
        >
          <span className="cb-pull-one">
            {still ? "Next: " : "Pull for "}
            {next.name}
          </span>
          <span className="cb-pull-all">Pull the awning</span>
          {!still && <ArrowDown size={18} strokeWidth={2.6} aria-hidden="true" />}
        </button>
      </div>
      <div className="cb-open-foot">
        <p>Bread, donuts and cakes in Barrigada.</p>
        <Link className="cb-button cb-open-one" to={`${BASE}/${here.page}`}>
          See the {here.page}
        </Link>
        <Link className="cb-button cb-open-all" to={`${BASE}/breads`}>
          See the breads
        </Link>
      </div>
      <p className="cb-sr" role="status">
        {pulled && `In the window: ${here.alt}.`}
      </p>
    </section>
  );
}
