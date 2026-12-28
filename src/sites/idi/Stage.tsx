import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as Press } from "react";
import { useGuamNow } from "../../kit/guam-clock";
import { useAsk } from "./ask";
import { askSheet } from "./asks";
import { AS_OF, dateLine, SHEETS, shorter, type Sheet } from "./data";
import { SheetDate, Surface, useStill } from "./parts";
import { ROOM, type PeelEngine, type Rest } from "./peel/engine";
import { lightFor } from "./peel/light";
import { borrow, release } from "./peel/shared";
import { SmallSticker, Sticker } from "./peel/Sticker";
import { STICKERS } from "./peel/stickers";
import shapes from "./stickers/shapes.json";

/** What is printed under the sticker, cut to the same shape. */
function Label({ sheet, hidden, still }: { sheet: Sheet; hidden: boolean; still: boolean }) {
  const ask = useAsk();
  const today = useGuamNow().date;
  const [first, rest] = sheet.id === "lechef" ? ["Le Chef", "bakery price sheet"] : [sheet.name, "price sheet"];
  return (
    <div className="label" data-still={still || undefined} data-sheet={sheet.id} inert={hidden} style={{ "--print": sheet.print, "--shape": `url("${STICKERS[sheet.id]}")` } as CSSProperties}>
      {!still && (
        <svg viewBox="0 0 1000 1000" aria-hidden="true">
          <path d={shapes[sheet.id]} transform="translate(8 8) scale(.984)" fill="#fffdf6" />
          <path d={shapes[sheet.id]} transform="translate(45 45) scale(.91)" fill="none" stroke="var(--print)" strokeWidth="5" strokeDasharray="3 15" strokeLinecap="round" />
        </svg>
      )}
      <div className="label-text">
        <h2>
          {first}
          <span className="label-big"> {rest}</span>
          <span className="label-small"> {sheet.id === "lechef" ? "bakery" : rest}</span>
        </h2>
        <p>
          <span className="label-big">
            {dateLine(sheet, today)}
          </span>
          <span className="label-small">
            {/* "Price sheet" is right above it, and there's one line */}
            {shorter(dateLine(sheet, today)).replace(/^Prices (?!ended)/, "")}
          </span>
        </p>
        <button type="button" className="press" onClick={() => ask(askSheet(sheet))}>
          <span className="ask-long">Ask for this sheet</span>
          <span className="ask-short">Ask for it</span>
        </button>
      </div>
    </div>
  );
}

/** The chef's hat lifts at the foot: the usual corner would fold over the end of "Le Chef". Snack folds one whole point of its star. */
const RESTS: Partial<Record<Sheet["id"], Rest>> = { lechef: { x: -0.74, y: -0.67, line: 0.15 }, snack: { x: -0.74, y: 0.67, line: 0.16 } };
/** Where each lifted corner is, so a finger on the curl itself takes hold. */
const CURL: Partial<Record<Sheet["id"], [x: number, y: number]>> = { lechef: [810, 880] };
/** The sticker's own outline, a finger's width wider, plus the curl. Measured in a box 1.24 stickers across. */
const HIT = "scale(.00080645) translate(120 120)";

/** What a finger is doing: too early to say, pulling the sticker sideways, or scrolling. Anything within about 40 degrees of straight up or down scrolls. */
function going(dx: number, dy: number): "" | "pull" | "scroll" {
  if (Math.hypot(dx, dy) < 9) return "";
  return Math.abs(dx) > Math.abs(dy) * 0.9 ? "pull" : "scroll";
}

/** A sideways finger pulls the sticker and the page holds still. Any other scrolls the page, also when it began as a pull. */
function holdStill(button: HTMLButtonElement | null) {
  if (!button) return;
  let from: { x: number; y: number } | null = null;
  let way: "" | "pull" | "scroll" = "";
  /** It held the page once and then turned, so the page is moved from here. */
  let turned = false;
  let last = { y: 0, at: 0 };
  let speed = 0;
  let glide = 0;
  const start = (e: TouchEvent) => {
    cancelAnimationFrame(glide);
    const t = e.touches[0];
    from = t && e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
    way = "";
    turned = false;
    speed = 0;
  };
  const move = (e: TouchEvent) => {
    const t = e.touches[0];
    if (!from || !t) return;
    const was = way;
    if (way !== "scroll") way = going(t.clientX - from.x, t.clientY - from.y) || way;
    if (way === "scroll" && was === "pull") {
      turned = true;
      last = { y: t.clientY, at: e.timeStamp };
    }
    // Once the page has begun to scroll the browser won't be stopped, so the first few pixels settle it.
    if (!e.cancelable || (way === "scroll" && !turned)) from = null;
    else if (way !== "") e.preventDefault();
    if (!from || !turned) return;
    // Safari never starts a scroll in a touch it was once kept from scrolling, so the finger moves the page here.
    const by = last.y - t.clientY;
    const ms = Math.max(e.timeStamp - last.at, 1);
    window.scrollBy({ top: by, behavior: "instant" });
    speed = by === 0 ? speed : speed * 0.4 + (by / ms) * 0.6;
    last = { y: t.clientY, at: e.timeStamp };
  };
  const end = (e: TouchEvent) => {
    if (!turned || e.timeStamp - last.at > 60) return;
    let at = performance.now();
    const on = (now: number) => {
      window.scrollBy({ top: speed * Math.min(now - at, 40), behavior: "instant" });
      speed *= 0.996 ** (now - at);
      at = now;
      if (Math.abs(speed) > 0.03) glide = requestAnimationFrame(on);
    };
    glide = requestAnimationFrame(on);
  };
  button.addEventListener("touchstart", start, { passive: true });
  button.addEventListener("touchmove", move, { passive: false });
  button.addEventListener("touchend", end, { passive: true });
  return () => {
    cancelAnimationFrame(glide);
    button.removeEventListener("touchstart", start);
    button.removeEventListener("touchmove", move);
    button.removeEventListener("touchend", end);
  };
}

function Peel({ sheet, loose, onLoose, onGone, onFlat }: { sheet: Sheet; loose: boolean; onLoose: (byKeyboard: boolean) => void; onGone: () => void; onFlat: (flat: boolean) => void }) {
  const holder = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const engine = useRef<PeelEngine | null>(null);
  const [live, setLive] = useState(false);
  const press = useRef<{ x: number; y: number; moved: boolean; way: "" | "pull" | "scroll" } | null>(null);
  const byKeyboard = useRef(false);
  const say = useRef({ onLoose, onGone, onFlat });
  useEffect(() => {
    say.current = { onLoose, onGone, onFlat };
  });
  const light = lightFor(sheet.art);

  useEffect(() => {
    if (!holder.current) return;
    const lent = borrow(holder.current, {
      onLoose: () => say.current.onLoose(byKeyboard.current),
      onGone: () => say.current.onGone(),
      onDrawn: () => setLive(true),
      onLost: () => setLive(false),
    });
    say.current.onFlat(!lent);
    if (!lent) return;
    const { canvas: node, engine: made } = lent;
    canvas.current = node;
    engine.current = made;
    const watch = new ResizeObserver(() => made.resize());
    // The flat sticker is already on screen; the live one takes over once the page has settled.
    const start = () => {
      made.resize();
      watch.observe(node);
      void made.show(STICKERS[sheet.id], light, RESTS[sheet.id]).catch(() => {});
    };
    // Safari has no idle callback.
    const canIdle = typeof window.requestIdleCallback === "function";
    const idle = canIdle ? window.requestIdleCallback(start, { timeout: 900 }) : setTimeout(start, 200);
    return () => {
      if (canIdle) window.cancelIdleCallback(idle as number);
      else clearTimeout(idle as number);
      watch.disconnect();
      release(made);
      engine.current = null;
    };
  }, [sheet.id, light]);

  const place = (e: Press) => {
    const box = canvas.current?.getBoundingClientRect();
    if (!box) return { x: 0, y: 0 };
    const w = box.width / ROOM;
    return { x: (e.clientX - box.left - box.width / 2) / w, y: (e.clientY - box.top - box.height / 2) / w };
  };
  const pull = (keyboard: boolean) => {
    byKeyboard.current = keyboard;
    // From here it always comes off, so Back already means "put it back".
    noteStep(sheet.id);
    if (engine.current && live) engine.current.pull();
    else {
      onLoose(keyboard);
      onGone();
    }
  };
  const handlers = {
    onPointerDown: (e: Press<HTMLElement>) => {
      if (e.button !== 0) return;
      // A mouse has nothing to scroll by dragging, so it pulls any way it likes. A finger has to show it isn't scrolling first.
      press.current = { x: e.clientX, y: e.clientY, moved: false, way: e.pointerType === "mouse" ? "pull" : "" };
      e.currentTarget.setPointerCapture(e.pointerId);
      const at = place(e);
      engine.current?.down(at.x, at.y, e.timeStamp);
    },
    onPointerMove: (e: Press<HTMLElement>) => {
      const p = press.current;
      if (!p) return;
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 9) p.moved = true;
      // Judged on the whole way from where the finger went down, so a pull that turns into a scroll lies back down too.
      if (e.pointerType !== "mouse" && p.way !== "scroll") p.way = going(e.clientX - p.x, e.clientY - p.y) || p.way;
      if (p.way === "scroll") engine.current?.cancel();
      if (p.way !== "pull") return;
      const at = place(e);
      engine.current?.move(at.x, at.y, e.timeStamp);
    },
    onPointerUp: (e: Press<HTMLElement>) => {
      const p = press.current;
      if (p && e.pointerType !== "mouse" && going(e.clientX - p.x, e.clientY - p.y) === "scroll") p.way = "scroll";
      if (p?.way === "pull") engine.current?.up(e.timeStamp);
      else engine.current?.cancel();
    },
    onPointerCancel: () => {
      engine.current?.cancel();
      press.current = null;
    },
  };
  const onClick = (e: { detail: number }) => {
    const dragged = press.current?.moved;
    press.current = null;
    if (!dragged) pull(e.detail === 0);
  };

  return (
    <div className="peel" data-live={live || undefined} data-loose={loose || undefined}>
      <Sticker id={sheet.id} light={light} className="peel-flat" />
      <span ref={holder} className="peel-live" />
      {!loose && (
        <>
          {/* Only the sticker itself takes a drag. The picture around it still scrolls the page. */}
          <button ref={holdStill} type="button" className="peel-hit" style={{ clipPath: `url(#cut-${sheet.id})` }} aria-label={`Peel the ${sheet.name} sticker`} {...handlers} onClick={onClick} />
          <svg className="peel-ring" viewBox="0 0 1000 1000" aria-hidden="true">
            <clipPath id={`cut-${sheet.id}`} clipPathUnits="objectBoundingBox">
              <path d={shapes[sheet.id]} transform={`${HIT} translate(-30 -30) scale(1.06)`} />
              <circle cx={CURL[sheet.id]?.[0] ?? 850} cy={CURL[sheet.id]?.[1] ?? 180} r="150" transform={HIT} />
            </clipPath>
            <path d={shapes[sheet.id]} />
            <path d={shapes[sheet.id]} />
          </svg>
        </>
      )}
    </div>
  );
}

/** A peeled sticker is one step in the visit's history, so Back puts it back before it leaves the page. */
const bare = (id: string) => ((window.history.state as { peeled?: string } | null)?.peeled === id ? id : null);

const noteStep = (id: string) => {
  if (!bare(id)) window.history.pushState({ ...window.history.state, peeled: id }, "");
};

/** The opening: one food surface edge to edge, one sticker on it. */
export function Stage({ sheet, onSheet }: { sheet: Sheet; onSheet: (next: Sheet) => void }) {
  const still = useStill();
  /** The sticker that has come loose, and the one that has left the picture. */
  const [peeled, setPeeled] = useState<string | null>(() => bare(sheet.id));
  const [gone, setGone] = useState<string | null>(() => bare(sheet.id));
  const [last, setLast] = useState<Sheet | null>(null);
  const [touched, setTouched] = useState(false);
  /** No graphics here: the sticker comes off with a tap, and there's nothing to drag. */
  const [flat, setFlat] = useState(false);
  const spot = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const off = peeled === sheet.id;
  /** A sheet chosen while one was peeled: its address waits until that step has been taken back. */
  const waiting = useRef<Sheet | null>(null);
  /** They used the button or Escape, so focus goes to the sticker. Safari doesn't focus a button it's tapping, so this keeps where focus was then. */
  const asked = useRef<Element | null | undefined>(undefined);
  /** Counts the times a sticker was put back. Each gets a new one, so an old peel still playing can't take it away again. */
  const [round, setRound] = useState(0);

  useEffect(() => {
    const onPop = () => {
      const id = (window.history.state as { peeled?: string } | null)?.peeled ?? null;
      const next = waiting.current;
      waiting.current = null;
      if (next) return onSheet(next);
      setPeeled(id);
      setGone(id);
      if (id !== null) return;
      setRound((n) => n + 1);
      // The way back leaves with the label, so focus has nowhere to be. By the time the new sticker is there they may have chosen something else, and that keeps it.
      const from = asked.current;
      asked.current = undefined;
      requestAnimationFrame(() => {
        const at = document.activeElement;
        const free = at === null || at === document.body || spot.current?.contains(at) || at === from;
        if (free) spot.current?.querySelector<HTMLElement>(".peel-hit")?.focus({ preventScroll: true });
      });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [onSheet]);

  const go = useCallback(
    (next: Sheet) => {
      setTouched(true);
      setPeeled(null);
      setGone(null);
      const undo = (window.history.state as { peeled?: string } | null)?.peeled !== undefined;
      if (next.id !== sheet.id) {
        setLast(sheet);
        if (undo) waiting.current = next;
        else onSheet(next);
      }
      if (undo) window.history.back();
    },
    [sheet, onSheet],
  );
  const putBack = useCallback(() => {
    asked.current = document.activeElement;
    if (bare(sheet.id)) return window.history.back();
    setPeeled(null);
    setGone(null);
    setRound((n) => n + 1);
  }, [sheet.id]);
  useEffect(() => {
    if (still) return;
    // It works while the sticker is still coming off too. Caught on the way in: an open question box takes Escape for itself, and closes before the key gets back out here.
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape" && (off || bare(sheet.id)) && !document.querySelector("dialog[open], [role=dialog]")) putBack();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [off, still, sheet.id, putBack]);
  const step = (by: number) => go(SHEETS[(SHEETS.indexOf(sheet) + by + SHEETS.length) % SHEETS.length] ?? sheet);

  const onArrow = (e: KeyboardEvent<HTMLElement>) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (by === undefined || e.altKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const at = (SHEETS.indexOf(sheet) + by + SHEETS.length) % SHEETS.length;
    go(SHEETS[at] ?? sheet);
    (e.currentTarget.children[at] as HTMLElement | undefined)?.focus();
  };

  const onLoose = useCallback(
    (keyboard: boolean) => {
      setPeeled(sheet.id);
      setTouched(true);
      noteStep(sheet.id);
      if (keyboard) requestAnimationFrame(() => spot.current?.querySelector<HTMLElement>(".label button")?.focus());
    },
    [sheet.id],
  );

  // The big stickers are ready before anyone chooses one, but after everything the page opens with.
  useEffect(() => {
    let wait = 0;
    const fetchAll = () => (wait = window.setTimeout(() => SHEETS.forEach((s) => (new Image().src = STICKERS[s.id])), 600));
    if (document.readyState === "complete") fetchAll();
    else window.addEventListener("load", fetchAll);
    return () => {
      window.clearTimeout(wait);
      window.removeEventListener("load", fetchAll);
    };
  }, []);

  // Once someone is looking through the sheets, have the next picture ready.
  const next = SHEETS[(SHEETS.indexOf(sheet) + 1) % SHEETS.length];

  // On phones it ends the tray's line; on wide screens it's under the card. Only one shows.
  const back = off && !still && gone === sheet.id && (
    <button type="button" className="put-back" onClick={putBack}>
      Put sticker back
    </button>
  );

  return (
    <section
      className="stage"
      aria-label="Price sheets"
      data-still={still || undefined}
      onPointerDown={(e) => {
        const on = e.target as Element;
        swipe.current = e.pointerType === "touch" && !on.closest("button, a") ? { x: e.clientX, y: e.clientY } : null;
      }}
      onPointerUp={(e) => {
        const from = swipe.current;
        swipe.current = null;
        if (!from) return;
        const dx = e.clientX - from.x;
        if (Math.abs(dx) > 48 && Math.abs(dx) > 2 * Math.abs(e.clientY - from.y)) step(dx < 0 ? 1 : -1);
      }}
    >
      <div className="stage-art">
        {last && last.id !== sheet.id && (
          <div className="stage-was" style={{ background: last.ground }} key={`was-${last.id}`}>
            <Surface sheet={last} priority />
          </div>
        )}
        <div className="stage-now" data-sheet={sheet.id} data-turn={last ? "" : undefined} style={{ background: sheet.ground }} key={sheet.id}>
          <Surface sheet={sheet} priority />
        </div>
      </div>

      <div className="stage-words">
        <h1>
          Your local food <br className="wide-only" />
          wholesaler.
        </h1>
        {/* Both lines keep their place, so the headline above doesn't move when the sticker comes off. */}
        <div className="stage-intro">
          <p data-off={(off && !still) || undefined}>{`Seven price sheets. Choose one below${still ? " and ask for it." : `, then tap ${flat ? "" : "or drag "}the big sticker to ask for it.`}`}</p>
          <p data-off={!off || still || undefined}>Ask for it, or choose another.</p>
        </div>
      </div>

      <div className="tray">
        <p aria-live="polite" data-off={(off && !still) || undefined}>
          <b>{sheet.tag}.</b> <SheetDate sheet={sheet} />
        </p>
        {back}
        {/* One stop for Tab, before the sticker it changes. Arrow keys move between the seven. */}
        <div className="tray-row" role="radiogroup" aria-label="Choose a price sheet" onKeyDown={onArrow}>
          {SHEETS.map((s) => (
            <button key={s.id} type="button" role="radio" aria-label={s.name} aria-checked={s.id === sheet.id} tabIndex={s.id === sheet.id ? 0 : -1} onClick={() => go(s)}>
              <SmallSticker id={s.id} />
              <span>{s.tag}</span>
            </button>
          ))}
        </div>
        <p className="tray-note">Dates checked {AS_OF}.</p>
      </div>

      <div className="spot" ref={spot} key={sheet.id} data-turn={last ? "" : undefined}>
        <Label sheet={sheet} hidden={!still && !off} still={still} />
        {back}
        {still ? <Sticker id={sheet.id} light={lightFor(sheet.art)} className="still-sticker" /> : gone !== sheet.id && <Peel key={round} sheet={sheet} loose={off} onLoose={onLoose} onGone={() => setGone(sheet.id)} onFlat={setFlat} />}
      </div>
      {touched && next && (
        <div hidden className="stage-next">
          <Surface sheet={next} priority />
        </div>
      )}
    </section>
  );
}
