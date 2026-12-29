import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as Press } from "react";
import { useGuamNow } from "../../kit/guam-clock";
import { fetchAhead, whole } from "./ahead";
import { useAsk } from "./ask";
import { askSheet } from "./asks";
import { dateLine, isOver, onIt, SHEETS, shorter, type Sheet } from "./data";
import { SheetDate, Surface, useStill } from "./parts";
import { ROOM, type PeelEngine, type Rest } from "./peel/engine";
import { lightFor } from "./peel/light";
import { borrow, release } from "./peel/shared";
import { SmallSticker, Sticker } from "./peel/Sticker";
import { STICKERS } from "./peel/stickers";
import { letGo, rollBack, rollIn, rollTo, slap } from "./roll";
import shapes from "./stickers/shapes.json";

/** What is printed under the sticker, cut to the same shape. */
function Label({ sheet, hidden }: { sheet: Sheet; hidden: boolean }) {
  const ask = useAsk();
  const today = useGuamNow().date;
  const [first, rest] = sheet.id === "lechef" ? ["Le Chef", "bakery price sheet"] : [sheet.name, "price sheet"];
  return (
    <div className="label" data-sheet={sheet.id} inert={hidden} style={{ "--print": sheet.print, "--shape": `url("${STICKERS[sheet.id]}")` } as CSSProperties}>
      <svg viewBox="0 0 1000 1000" aria-hidden="true">
        <path d={shapes[sheet.id]} transform="translate(8 8) scale(.984)" fill="#fffdf6" />
        <path d={shapes[sheet.id]} transform="translate(45 45) scale(.91)" fill="none" stroke="var(--print)" strokeWidth="5" strokeDasharray="3 15" strokeLinecap="round" />
      </svg>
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

/** `awake` once it has landed and until another sheet covers it. Before and after that it's a flat picture, which costs nothing to move. */
function Peel({ sheet, awake, loose, onLoose, onGone }: { sheet: Sheet; awake: boolean; loose: boolean; onLoose: (byKeyboard: boolean) => void; onGone: () => void }) {
  const holder = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const engine = useRef<PeelEngine | null>(null);
  const [drawn, setDrawn] = useState(false);
  const live = drawn && awake;
  /** They tapped before the sheet could move. It comes off as soon as it can. */
  const early = useRef(0);
  const press = useRef<{ x: number; y: number; moved: boolean; way: "" | "pull" | "scroll" } | null>(null);
  const byKeyboard = useRef(false);
  const say = useRef({ onLoose, onGone });
  useEffect(() => {
    say.current = { onLoose, onGone };
  });
  const light = lightFor(sheet.art);

  useEffect(() => {
    if (!awake || !holder.current) return;
    const lent = borrow(holder.current, {
      onLoose: () => say.current.onLoose(byKeyboard.current),
      onGone: () => say.current.onGone(),
      onDrawn: () => {
        setDrawn(true);
        if (!early.current) return;
        clearTimeout(early.current);
        early.current = 0;
        engine.current?.pull();
      },
      onLost: () => setDrawn(false),
    });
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
      clearTimeout(early.current);
      early.current = 0;
      setDrawn(false);
    };
  }, [sheet.id, light, awake]);

  // Whatever takes this sticker off the page also calls off the peel it was waiting for, whether or not the graphics had started.
  useEffect(() => () => clearTimeout(early.current), []);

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
    if (engine.current && live) return engine.current.pull();
    if (early.current) return;
    const lift = () => {
      early.current = 0;
      say.current.onLoose(keyboard);
      say.current.onGone();
    };
    // No graphics here: it's simply gone.
    if (awake && !engine.current) lift();
    else early.current = window.setTimeout(lift, 1200);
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
const peeledStep = () => (window.history.state as { peeled?: string } | null)?.peeled;
const bare = (id: string) => peeledStep() === id;

const noteStep = (id: string) => {
  if (!bare(id)) window.history.pushState({ ...window.history.state, peeled: id }, "");
};

/** Takes that step back once. The browser only moves a moment later, so a second press before then must not leave the page. */
let stepping = false;
const stepBack = () => {
  if (stepping) return;
  stepping = true;
  window.addEventListener("popstate", () => (stepping = false), { once: true, capture: true });
  window.history.back();
};

/** One food with its sticker. They're laid on one another like prints, and the last one down is the one to use. */
interface Print {
  key: number;
  sheet: Sheet;
  /** Which side it comes from: 1 is the right. */
  side: 1 | -1;
}
interface Deck {
  down: Print[];
  /** Chosen, and not shown until its picture and sticker are both ready. */
  coming: Print | null;
}

/** The first sticker of a visit lands too. Coming back to the page, it's simply there. */
let landed = false;

/** The opening: one food surface edge to edge, one sticker on it. */
export function Stage({ sheet, onSheet }: { sheet: Sheet; onSheet: (next: Sheet) => void }) {
  const still = useStill();
  const ask = useAsk();
  const today = useGuamNow().date;
  const [deck, setDeck] = useState<Deck>(() => ({ down: [{ key: 0, sheet, side: 1 }], coming: null }));
  const top = deck.down[deck.down.length - 1] as Print;
  /** The print the visit opened on. It's on the page before its picture is, and asking for that again lays a new one in its place. */
  const [opening, setOpening] = useState<{ key: number; food: "coming" | "here" | "lost" }>({ key: 0, food: "coming" });
  /** The last one that finished moving. Its sticker can be pulled. */
  const [settled, setSettled] = useState(-1);
  /** The sheet they chose. Its name and date show at once, also while its picture is still on the way. */
  const [wanted, setWanted] = useState(sheet);
  /** The print whose sticker has come loose, and the one whose sticker has left the picture. */
  const [peeled, setPeeled] = useState<number | null>(() => (bare(sheet.id) ? 0 : null));
  const [gone, setGone] = useState<number | null>(peeled);
  const off = peeled === top.key;
  /** They chose it and its picture isn't here: still on its way, or it never came. */
  const away = wanted.id !== top.sheet.id;
  const late = away ? deck.coming?.sheet.id === wanted.id : opening.key === top.key && opening.key > 0 && opening.food === "coming";
  const lost = away ? !deck.coming : opening.key === top.key && opening.food === "lost";
  /** Counts the times a sticker was put back. Each gets a new one, so an old peel still playing can't take it away again. */
  const [round, setRound] = useState(0);
  const prints = useRef(new Map<number, HTMLDivElement>());
  const rail = useRef<HTMLDivElement>(null);
  const count = useRef(0);
  /** A sheet chosen while one was peeled: its address waits until that step has been taken back. */
  const waiting = useRef<Sheet | null>(null);
  /** They used the button or Escape, so focus goes to the sticker. Safari doesn't focus a button it's tapping, so this keeps where focus was then. */
  const asked = useRef<Element | null | undefined>(undefined);
  /** The print that takes over focus from the sticker it covers. */
  const heir = useRef<number | null>(null);
  /** A finger moving the food sideways. `far` is how much of the next one shows, 0 to 1. */
  const swipe = useRef<{ x: number; y: number; at: number; far: number; key: number | null; side: 1 | -1 } | null>(null);
  const live = useRef({ deck, top, wanted, still, onSheet });
  useLayoutEffect(() => {
    live.current = { deck, top, wanted, still, onSheet };
  });

  useEffect(() => fetchAhead(() => live.current.wanted), []);

  /** Lays the print on top and tells the page. */
  const lay = useCallback((print: Print, from = 0) => {
    const { deck: now, top: old, still: quiet } = live.current;
    const node = prints.current.get(print.key);
    const over = now.down.map((p) => prints.current.get(p.key)).filter((n) => n !== undefined);
    if (over.some((n) => n.contains(document.activeElement))) heir.current = print.key;
    setDeck({ down: [...now.down, print], coming: null });
    const settle = () => {
      setSettled((k) => Math.max(k, print.key));
      setDeck((d) => ({ ...d, down: d.down.filter((p) => p.key >= print.key) }));
    };
    if (quiet || !node) {
      if (node) letGo(node, over.at(-1));
      settle();
    } else rollIn(node, over, print.side, from).then(settle, () => {});
    // Its address replaces the one below it, never the step for a peeled sticker.
    if (bare(old.sheet.id)) {
      waiting.current = print.sheet;
      stepBack();
    } else live.current.onSheet(print.sheet);
  }, []);

  // Once the old sticker is out of reach, focus would fall off the page.
  useLayoutEffect(() => {
    if (heir.current !== top.key) return;
    heir.current = null;
    prints.current.get(top.key)?.querySelector<HTMLElement>(".peel-hit, .still-sticker")?.focus({ preventScroll: true });
  }, [top.key]);

  const comingKey = deck.coming?.key;
  useEffect(() => {
    const node = comingKey === undefined ? undefined : prints.current.get(comingKey);
    if (!node) return;
    let dropped = false;
    void whole(node, 3).then(
      () => {
        const print = live.current.deck.coming;
        if (dropped || !print || print.key !== comingKey) return;
        const hand = swipe.current;
        node.dataset.ready = "";
        // Still under a finger: it follows, and is laid when they let go. With less motion it only waits for that.
        if (!hand || hand.key !== print.key) lay(print);
        else if (!live.current.still) rollTo(node, prints.current.get(live.current.top.key), hand.side, hand.far);
      },
      // It won't come. Taken away, so choosing it again starts afresh.
      () => {
        if (!dropped) setDeck((d) => (d.coming?.key === comingKey ? { ...d, coming: null } : d));
      },
    );
    return () => {
      dropped = true;
    };
  }, [comingKey, lay]);

  // The first one: its sticker lands once the food is there, never before.
  const openingKey = opening.key;
  useEffect(() => {
    const node = prints.current.get(openingKey);
    if (!node) return;
    let dropped = false;
    const now = (food: "here" | "lost") => {
      if (!dropped) setOpening((o) => (o.key === openingKey ? { ...o, food } : o));
    };
    const land = () => {
      if (dropped) return;
      now("here");
      node.dataset.ready = "";
      const spot = node.querySelector(".spot");
      const done = () => setSettled((k) => Math.max(k, openingKey));
      if (landed || live.current.still || !spot) done();
      else slap(spot, 1, 60).then(done, () => {});
      landed = true;
    };
    void whole(node, 3)
      .catch(() => {
        now("lost");
        // The kit goes on asking for a while. If that works, it lands by itself.
        return whole(node);
      })
      .then(land);
    return () => {
      dropped = true;
    };
  }, [openingKey]);

  /** Its picture never came, so a new one takes its place and asks afresh: Safari won't fetch it again for the same element. If it was peeled, it still is. */
  const reopen = useCallback(() => {
    const old = live.current.top;
    count.current += 1;
    const key = count.current;
    const same = (k: number | null) => (k === old.key ? key : k);
    setPeeled(same);
    setGone(same);
    setOpening({ key, food: "coming" });
    setDeck({ down: [{ ...old, key }], coming: null });
  }, []);
  const missing = opening.food === "lost";
  useEffect(() => {
    if (!missing) return;
    // The signal is back. Whatever else they chose since goes first.
    const back = () => {
      const { deck: now, wanted: chosen, top: at } = live.current;
      if (at.key === openingKey && !now.coming && chosen.id === at.sheet.id) reopen();
    };
    window.addEventListener("online", back);
    return () => window.removeEventListener("online", back);
  }, [missing, openingKey, reopen]);

  useEffect(() => {
    const onPop = () => {
      const id = peeledStep() ?? null;
      const next = waiting.current;
      waiting.current = null;
      if (next) return live.current.onSheet(next);
      const at = live.current.top;
      const key = id === at.sheet.id ? at.key : null;
      setPeeled(key);
      setGone(key);
      if (id !== null) return;
      setRound((n) => n + 1);
      // By the time the new sticker is there they may have chosen something else, and that keeps focus.
      const from = asked.current;
      asked.current = undefined;
      requestAnimationFrame(() => {
        const now = document.activeElement;
        const spot = prints.current.get(at.key);
        const free = now === null || now === document.body || spot?.contains(now) || now === from;
        if (free) spot?.querySelector<HTMLElement>(".peel-hit")?.focus({ preventScroll: true });
      });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const putBack = useCallback(() => {
    asked.current = document.activeElement;
    if (bare(top.sheet.id)) return stepBack();
    setPeeled(null);
    setGone(null);
    setRound((n) => n + 1);
  }, [top.sheet.id]);

  const go = (next: Sheet, side?: 1 | -1) => {
    if (next.id === wanted.id && !lost) {
      // Tapping the one that's peeled puts its sticker back.
      if (off && next.id === top.sheet.id) putBack();
      return;
    }
    setWanted(next);
    if (next.id === top.sheet.id) {
      if (opening.key === top.key && opening.food === "lost") return reopen();
      return setDeck((d) => ({ ...d, coming: null }));
    }
    count.current += 1;
    const coming: Print = { key: count.current, sheet: next, side: side ?? (SHEETS.indexOf(next) > SHEETS.indexOf(top.sheet) ? 1 : -1) };
    setDeck((d) => ({ ...d, coming }));
  };
  const beside = (from: Sheet, by: number) => SHEETS[(SHEETS.indexOf(from) + by + SHEETS.length) % SHEETS.length] ?? from;

  useEffect(() => {
    if (still) return;
    // It works while the sticker is still coming off too. Caught on the way in: an open question box takes Escape for itself, and closes before the key gets back out here.
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape" && (off || bare(top.sheet.id)) && !document.querySelector("dialog[open], [role=dialog]")) putBack();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [off, still, top.sheet.id, putBack]);

  const onArrow = (e: KeyboardEvent<HTMLElement>) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (by === undefined || e.altKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const next = beside(wanted, by);
    go(next, by > 0 ? 1 : -1);
    (e.currentTarget.children[SHEETS.indexOf(next)] as HTMLElement | undefined)?.focus({ preventScroll: true });
  };

  // The chosen sticker sits in the middle of the row, with the next ones showing on both sides.
  const first = useRef(true);
  useEffect(() => {
    const row = rail.current;
    const it = row?.children[SHEETS.indexOf(wanted)] as HTMLElement | undefined;
    const smooth = !first.current && !still;
    first.current = false;
    if (row && it) row.scrollTo({ left: it.offsetLeft + it.offsetWidth / 2 - row.clientWidth / 2, behavior: smooth ? "smooth" : "instant" });
  }, [wanted, still]);

  // Which side of the row has more to scroll to.
  useEffect(() => {
    const row = rail.current;
    if (!row) return;
    const look = () => {
      row.toggleAttribute("data-before", row.scrollLeft > 6);
      row.toggleAttribute("data-after", row.scrollLeft < row.scrollWidth - row.clientWidth - 6);
    };
    look();
    const size = new ResizeObserver(look);
    size.observe(row);
    row.addEventListener("scroll", look, { passive: true });
    return () => {
      size.disconnect();
      row.removeEventListener("scroll", look);
    };
  }, []);

  /** The food follows a sideways finger, and the next one comes in with it. */
  const onDrag = (e: Press) => {
    const hand = swipe.current;
    if (!hand || e.pointerType !== "touch") return;
    const dx = e.clientX - hand.x;
    if (hand.key === null) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < 1.4 * Math.abs(e.clientY - hand.y)) return;
      hand.side = dx < 0 ? 1 : -1;
      hand.x = e.clientX;
      count.current += 1;
      hand.key = count.current;
      const coming: Print = { key: hand.key, sheet: beside(top.sheet, hand.side), side: hand.side };
      e.currentTarget.setPointerCapture(e.pointerId);
      return setDeck((d) => ({ ...d, coming }));
    }
    hand.far = Math.min(1, Math.max(0, (-dx * hand.side) / e.currentTarget.clientWidth));
    const node = prints.current.get(hand.key);
    if (node?.dataset.ready !== undefined && !still) rollTo(node, prints.current.get(top.key), hand.side, hand.far);
  };
  const onDrop = (e: Press) => {
    const hand = swipe.current;
    swipe.current = null;
    const print = deck.coming;
    if (!hand || !print || print.key !== hand.key) return;
    const node = prints.current.get(print.key);
    const ready = node?.dataset.ready !== undefined;
    const speed = hand.far / Math.max(e.timeStamp - hand.at, 1);
    if (e.type === "pointerup" && (hand.far > 0.3 || (hand.far > 0.05 && speed > 0.0005))) {
      setWanted(print.sheet);
      if (ready) lay(print, hand.far);
      return;
    }
    setWanted(top.sheet);
    const drop = () => setDeck((d) => (d.coming?.key === print.key ? { ...d, coming: null } : d));
    if (ready && node && !still) rollBack(node, prints.current.get(top.key), hand.side, hand.far).then(drop, drop);
    else drop();
  };

  const over = isOver(wanted, today);
  /** For a moment after it changes what it does, the button doesn't take the second half of a double tap. */
  const turned = useRef(0);
  const canPutBack = off && !still && !lost && gone === top.key && wanted.id === top.sheet.id;
  useEffect(() => {
    turned.current = performance.now();
  }, [canPutBack]);

  return (
    <section
      className="stage"
      aria-label="Price sheets"
      onPointerDown={(e) => {
        const on = e.target as Element;
        swipe.current = e.pointerType === "touch" && e.isPrimary && !on.closest("button, a, .tray") ? { x: e.clientX, y: e.clientY, at: e.timeStamp, far: 0, key: null, side: 1 } : null;
      }}
      onPointerMove={onDrag}
      onPointerUp={onDrop}
      onPointerCancel={onDrop}
    >
      <div className="stage-words">
        <h1>
          Your local food <br className="wide-only" />
          wholesaler.
        </h1>
      </div>

      <div className="tray">
        <div className="pick">
          <div aria-live="polite" aria-atomic="true">
            <h2>{wanted.name}</h2>
            <p className="pick-date" data-over={over || undefined}>
              <SheetDate sheet={wanted} />
            </p>
            <p>{lost ? "It didn’t load. Tap it again below." : onIt(wanted)}</p>
          </div>
          {/* Only for the eye: the name, the date and the button already work */}
          {late && (
            <span className="pick-late" aria-hidden="true">
              Loading
            </span>
          )}
          <button
            type="button"
            className="press press-small"
            data-quiet={canPutBack ? "" : undefined}
            onClick={() => {
              if (performance.now() - turned.current < 450) return;
              if (canPutBack) putBack();
              else ask(askSheet(wanted));
            }}
          >
            {canPutBack ? "Put it back" : "Ask for it"}
          </button>
        </div>
        {/* One stop for Tab, before the sticker it changes. Arrow keys move between the seven. */}
        <div className="tray-row" ref={rail} role="radiogroup" aria-label="Choose a price sheet" onKeyDown={onArrow}>
          {SHEETS.map((s) => (
            <button key={s.id} type="button" role="radio" aria-label={s.name} aria-checked={s.id === wanted.id} data-late={(late && s.id === wanted.id) || undefined} tabIndex={s.id === wanted.id ? 0 : -1} onClick={() => go(s)}>
              <SmallSticker id={s.id} />
              <span>{s.tag}</span>
            </button>
          ))}
        </div>
      </div>

      {[...deck.down, ...(deck.coming ? [deck.coming] : [])].map((print) => {
        const isTop = print.key === top.key;
        const loose = peeled === print.key;
        return (
          <div
            key={print.key}
            className="print"
            data-sheet={print.sheet.id}
            data-coming={print === deck.coming || undefined}
            data-lost={(opening.key === print.key && opening.food === "lost") || undefined}
            inert={!isTop}
            ref={(node) => {
              if (node) prints.current.set(print.key, node);
              else prints.current.delete(print.key);
            }}
          >
            <div className="print-out">
              <div className="print-food" style={{ background: print.sheet.ground }}>
                <Surface sheet={print.sheet} priority />
              </div>
              <div className="spot">
                {still ? (
                  <button type="button" className="still-sticker" aria-label={`Ask for the ${print.sheet.name} price sheet`} onClick={() => ask(askSheet(print.sheet))}>
                    <Sticker id={print.sheet.id} light={lightFor(print.sheet.art)} />
                  </button>
                ) : (
                  <>
                    <Label sheet={print.sheet} hidden={!loose} />
                    {gone !== print.key && (
                      <Peel
                        key={round}
                        sheet={print.sheet}
                        awake={isTop && settled >= print.key}
                        loose={loose}
                        onLoose={(keyboard) => {
                          setPeeled(print.key);
                          noteStep(print.sheet.id);
                          if (keyboard) requestAnimationFrame(() => prints.current.get(print.key)?.querySelector<HTMLElement>(".label button")?.focus());
                        }}
                        onGone={() => setGone(print.key)}
                      />
                    )}
                  </>
                )}
              </div>
              <div className="print-shade" />
            </div>
          </div>
        );
      })}
    </section>
  );
}
