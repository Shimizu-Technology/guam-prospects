import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { askDisplay, askItem, askOlder, askText, DATED, isClose, loose, mainAsk, otherTitle, said, SHOW, status, useAsk } from "./ask";
import { Choice } from "./Choice";
import { Field } from "./Field";
import { ItemButton } from "./ItemButton";
import { only as onlyThat, shownIf, useEntered, useFind, type Found } from "./found";
import { fitText } from "./fit";
import { alone, buildWalls, gather, roomToSay, STRIP, THUMB, type Arrangement, type Spot } from "./layout";
import { BRANDS, byId, type Brand } from "./names";
import { Pack, Tag } from "./Packs";
import { packSize, tagSize } from "./photos";
import { drawingOf, LARGEST } from "./sizes";

/** A hair over, so rounding never leaves a button 43.98 px wide. */
const TAP = THUMB + 0.5;
/**
 * How the shelves are filled: tall packs and low ones each in this order, so the first screen shows the range.
 * Names left out here follow in the order they're listed.
 */
const FIRST = "lysol,cheerios,sunsilk,omo,tresemme,cinnamon-toast-crunch,air-wick,skittles,best-foods,dove,mms,nutella,lipton,snickers,vaseline,kinder,persil,lucky-charms,sour-patch-kids,lime-a-way,trix,suave,betty-crocker,sunlight,cocoa-puffs,comfort,chex-mix,golden-grahams,starburst,hersheys,axe,skyflakes,mentos,st-ives,reeses,trolli,rexona,ferrero-rocher,cream-silk,trident,lifebuoy,mars,lever-2000,tropigo-hawaii,dentyne,efrutti".split(",");
const ORDER = [...FIRST.filter((id) => byId.has(id)), ...BRANDS.map((brand) => brand.id).filter((id) => !FIRST.includes(id))];
const usualSize = (id: string) => packSize(id, byId.get(id)?.name ?? id);
/** The bare shelf's own tag. */
const TAG = "tag";
const PROMPT = "Say the name";
/** The one move on the wall. The stylesheet has the same. */
const GLIDE = { duration: 640, easing: "cubic-bezier(.32,.72,0,1)" };
/** From a lone pack's feet to the counter. */
const SHELF = 24;
/** Between the answer and the pack that stands under it. */
const AIR = 40;
/** A second tap this near the first one is the same tap again. */
const SAME = 40;
/** Nobody has seen what changed this soon after a tap. A second one is still aimed at what stood there before. */
const UNSEEN = 350;

interface Room {
  width: number;
  /** Height of the wall when it's cleared: the first screen, less the header and the counter. */
  height: number;
  /** What a phone keyboard leaves of it. */
  seen: number;
  /** A phone on its side: the counter keeps to one short line. */
  low?: boolean;
}

/** Where the names come from, and that it isn’t what’s in today. */
const SOURCE = "These names come from Cosmos’s website and past posts. Ask what’s in today.";
/** What was typed, and what was tapped. A pack tapped on the whole wall was never typed, so it stands alone. */
const address = (name: string, pick: string) => {
  const parts = [...(name ? [`name=${encodeURIComponent(name)}`] : []), ...(pick ? [`pick=${pick}`] : [])];
  return parts.length > 0 ? `?${parts.join("&")}` : "";
};
const shownFor = (name: string, pick: string) => name || (byId.get(pick)?.name ?? "");

/** What the wall keeps with each step, so Back takes one at a time. */
interface Step {
  /** Steps taken since the whole wall was showing. */
  wallSteps?: number;
  /** "Show all" was a step of its own. */
  wallOpened?: boolean;
  /** The pack that was tapped from here, and how far down the wall they were. */
  left?: { pack: string; y: number };
}
/** What the entry the page is on now kept. The page is redrawn a moment after, so it's read from the browser. */
const leftHere = () => (window.history.state as { usr?: Step } | null)?.usr?.left;

/** `onFound` hears each answer, so the page under the wall can keep to it too. */
export function Stage({ onFound }: { onFound: (found: Found) => void }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const step = state as Step | null;
  const steps = step?.wallSteps ?? 0;
  // Two steps can be taken before the page has drawn the first one.
  const depth = useRef(steps);
  useEffect(() => {
    depth.current = steps;
  }, [steps]);
  const urlName = params.get("name") ?? "";
  const urlPick = params.get("pick") ?? "";
  const fullHere = params.get("wall") === "all";
  const ask = useAsk();

  const [text, setText] = useState(shownFor(urlName, urlPick));
  /** Only tapped. The field shows its name, and the message starts with our question. */
  const [tapped, setTapped] = useState(!urlName && urlPick !== "");
  /** One of several matches, tapped. What was typed stays in the field. */
  const [picked, setPicked] = useState(urlPick);
  /** The words they asked to see the matches for. New words start over. */
  const [showing, setShowing] = useState("");
  const { find, done } = useFind(text);
  // The first search of a visit takes longest, so it's run once while nobody is waiting for it.
  useEffect(() => {
    if (text) return;
    const idle = window.setTimeout(() => void find("Cheerios"), 1500);
    return () => window.clearTimeout(idle);
  }, [find, text]);
  const written = useRef(address(urlName, urlPick));
  const timer = useRef(0);

  const stage = useRef<HTMLElement>(null);
  const region = useRef<HTMLDivElement>(null);
  const sizer = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const caret = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const wallScroll = useRef(0);
  /** They pressed "Show all" or "Show fewer" themselves. */
  const pressed = useRef(false);
  /** Where the counter stood on the screen just before. */
  const stood = useRef<number | undefined>(undefined);
  /** After a search the packs come back shelf by shelf. When the whole wall opens they all move as one. */
  const [restock, setRestock] = useState(false);
  /** The pack that stood alone. It goes back first. */
  const [alonePack, setAlonePack] = useState("");
  /** Tab has been pressed, so there's a keyboard to give the focus back to. */
  const tabbed = useRef(false);

  const [room, setRoom] = useState<Room>(() => ({ width: document.documentElement.clientWidth, height: 560, seen: 560 }));
  const [fieldWidth, setFieldWidth] = useState(320);
  const [answerHeight, setAnswerHeight] = useState(260);

  /* ---------- a double tap counts once ---------- */

  /** Where the finger last went down, and until when a tap there still means what it did the first time. */
  const down = useRef({ x: 0, y: 0, at: -Infinity });
  const held = useRef({ x: 0, y: 0, until: 0 });
  /** Where the packs stood when one was tapped, for a second tap that comes before the rest have moved away. */
  const stoodAt = useRef<{ at: number; packs: { id: string; box: DOMRect }[]; counter?: DOMRect }>({ at: -Infinity, packs: [] });
  /** Something was pressed. Until then the page is still settling, and nothing slides. */
  const acted = useRef(false);
  /** What they pressed is about to move away, and something else will stand under the finger. */
  function hold() {
    const { x, y, at } = down.current;
    if (performance.now() - at < 1000) held.current = { x, y, until: performance.now() + GLIDE.duration };
  }
  useEffect(() => {
    const press = (e: PointerEvent) => {
      acted.current = true;
      down.current = { x: e.clientX, y: e.clientY, at: performance.now() };
    };
    const again = (e: MouseEvent) => {
      const { x, y, until } = held.current;
      // A keyboard's click has no count, and always goes through.
      if (e.detail === 0) return;
      const inside = (box?: DOMRect) => box !== undefined && e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
      const same = performance.now() <= until && Math.hypot(e.clientX - x, e.clientY - y) <= SAME;
      // Another pack, tapped while it was still there: that one stands instead.
      const { at, packs, counter: bar } = stoodAt.current;
      const on = e.target as Element;
      const soon = e.timeStamp - at < (on.closest("a, button:not(.cz-packs *), textarea") ? UNSEEN : GLIDE.duration);
      const meant = !same && soon && !inside(bar) && !on.closest("header, [role='dialog']") ? packs.find(({ box }) => inside(box)) : undefined;
      if (!same && !meant) return;
      e.preventDefault();
      e.stopPropagation();
      if (meant && e.type === "click") switchTo.current(meant.id);
    };
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("mousedown", again, true);
    window.addEventListener("click", again, true);
    return () => {
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("mousedown", again, true);
      window.removeEventListener("click", again, true);
    };
  }, []);

  /* ---------- the address bar follows the search, so Back and shared links work ---------- */

  /** The address as it was last read. It changes a moment after a tap, and until then it still says what came before. */
  const read = useRef(written.current);
  useEffect(() => {
    const here = address(urlName, urlPick);
    if (here === read.current) return;
    read.current = here;
    if (here === written.current) return;
    window.clearTimeout(timer.current);
    written.current = here;
    setText(shownFor(urlName, urlPick));
    done(shownFor(urlName, urlPick));
    setPicked(urlPick);
    setTapped(!urlName && urlPick !== "");
  }, [urlName, urlPick, done]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function write(name: string, pick: string, newStep: boolean, left?: Step["left"]) {
    window.clearTimeout(timer.current);
    const next = address(name, pick);
    if (next === written.current) return;
    const push = newStep || written.current === "";
    written.current = next;
    if (push) depth.current += 1;
    navigate({ search: next }, { replace: !push, state: { wallSteps: depth.current, ...(left && { left }) } satisfies Step, preventScrollReset: true });
  }

  function type(value: string) {
    setText(value);
    setPicked("");
    setTapped(false);
    window.clearTimeout(timer.current);
    if (value.trim() === "") clear();
    else timer.current = window.setTimeout(() => write(value.trim(), "", false), 250);
  }

  /** "Dove, no Axe, Lysol and OMO": their order again, said the way they meant it. */
  function choose(order: string) {
    hold();
    write(typed, picked, false);
    flushSync(() => {
      setText(order);
      done(order);
    });
    write(order, "", true);
    stage.current?.querySelector<HTMLElement>("[data-main]")?.focus({ preventScroll: true });
  }

  /** One left standing. The words stay as they were typed, if there were any. */
  function pick(id: string) {
    hold();
    stoodAt.current = {
      at: performance.now(),
      packs: order.flatMap((one, i) => {
        const button = list.current?.children[i]?.querySelector("button");
        return button && !button.closest("[inert]") ? [{ id: one, box: button.getBoundingClientRect() }] : [];
      }),
      counter: counter.current?.getBoundingClientRect(),
    };
    // Back returns to what was typed, even if that was only a moment ago.
    const left = { pack: id, y: window.scrollY };
    if (query) write(typed, picked, false, left);
    const { usr, ...entry } = (window.history.state ?? {}) as { usr?: Step };
    window.history.replaceState({ ...entry, usr: { ...usr, left } }, "");
    if (!typed) setText(byId.get(id)!.name);
    done(typed ? text : byId.get(id)!.name);
    setPicked(id);
    setTapped(!typed);
    write(typed, id, true);
  }

  /** Two packs tapped one after the other. It's one step, so Back still goes to the wall. */
  const switchTo = useRef((id: string) => void id);
  useEffect(() => {
    switchTo.current = (id) => {
      if (id === picked) return;
      hold();
      stoodAt.current.at = performance.now();
      if (!typed) setText(byId.get(id)!.name);
      done(typed ? text : byId.get(id)!.name);
      setPicked(id);
      write(typed, id, false);
    };
  });

  function clear() {
    window.clearTimeout(timer.current);
    setText("");
    setPicked("");
    setTapped(false);
    if (written.current === "") return;
    written.current = "";
    if (depth.current > 0) navigate(-depth.current);
    else navigate({ search: "" }, { replace: true });
  }

  /** An open sheet adds its own history entry, so the address has to be right first. */
  function asking(question: Parameters<typeof ask>[0]) {
    write(typed, picked, false);
    ask(question);
  }

  /** The button goes once it's pressed, so the keyboard moves on to what it showed. */
  function show() {
    hold();
    write(typed, picked, false);
    flushSync(() => setShowing(query));
    stage.current?.querySelector<HTMLElement>("[data-main]")?.focus({ preventScroll: true });
  }

  /* ---------- what's left standing ---------- */

  const query = text.trim();
  const typed = tapped ? "" : query;
  const found = useMemo(() => ({ ...onlyThat(shownIf(find(query), showing), picked), typed }), [find, query, picked, typed, showing]);
  useEffect(() => onFound(found), [found, onFound]);
  const { kind, brands, older } = found;
  const clearing = kind !== "all";
  const only = clearing && brands.length === 1 ? brands[0] : undefined;
  /** Nothing on the wall goes by it, or not so far. */
  const missing = clearing && brands.length === 0;
  const answered = Boolean(only) || (clearing && brands.length === 0);
  /** Every shelf stays open behind a search, so the packs go back to where they stood. The address says so again a moment after the wall does. */
  const [full, setFull] = useState(fullHere);
  if (!clearing && !urlName && !urlPick && full !== fullHere) setFull(fullHere);

  /* ---------- measuring ---------- */

  /** Answers are measured again once their own fonts are in. */
  const [lettered, setLettered] = useState(false);

  useLayoutEffect(() => {
    const measure = () => {
      if (!region.current || !sizer.current || !counter.current || !stage.current || !field.current) return;
      const top = stage.current.getBoundingClientRect().top + window.scrollY;
      const counterHeight = counter.current.offsetHeight;
      const left = Math.max(120, sizer.current.offsetHeight - top - counterHeight);
      stage.current.style.setProperty("--counter", `${counterHeight}px`);
      const wide = region.current.clientWidth;
      // A tablet has room for four shelves, but then the field is out of sight.
      const height = wide >= 760 && wide < 1100 ? Math.min(left, 540) : left;
      const view = window.visualViewport;
      const keyboard = view && view.scale < 1.05 && sizer.current.offsetHeight - view.height > 140;
      setRoom({ width: region.current.clientWidth, height, seen: keyboard ? Math.max(170, view.height - counterHeight) : height, low: sizer.current.offsetHeight < 460 });
      setFieldWidth(field.current.clientWidth);
    };
    measure();
    const watch = new ResizeObserver(measure);
    for (const el of [region.current, sizer.current, counter.current, field.current]) if (el) watch.observe(el);
    window.visualViewport?.addEventListener("resize", measure);
    // The notice above can lose a line once the fonts arrive.
    let live = true;
    void document.fonts.ready.then(() => {
      if (!live) return;
      measure();
      setLettered(true);
    });
    return () => {
      live = false;
      watch.disconnect();
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, []);

  const wide = room.width >= 760 && room.height >= 320;
  // Side by side, the pack stands twice as large as it would under the answer.
  const tight = !wide && room.seen < 530;

  /* The answer gives things up, least needed first, until it and the button fit above the counter. */
  const some = tight ? 2 : wide ? 6 : 3;
  const packed = kind === "match" || kind === "close" || (kind === "diet" && brands.length > 0);
  const listed = packed && only ? (only.posted.length === 1 && only.posted[0]?.name === only.name ? 0 : (found.posted.get(only.id) ?? only.posted).length) : kind === "older" && older.length > 1 ? older.length : 0;
  const most = Math.min(some, listed);
  const drops = [...Array<string>(Math.max(0, most - 1)).fill("item"), ...(tight ? ["line", "older"] : ["older", "line"]), ...(most > 0 && kind !== "older" ? ["item"] : []), "guess"];
  const fitting = `${lettered}|${query}|${picked}|${room.width}|${room.height}|${room.seen}`;
  const [fit, setFit] = useState({ for: "", level: 0 });
  const level = fit.for === fitting ? fit.level : 0;
  const gone = drops.slice(0, level);
  const rows = most - gone.filter((drop) => drop === "item").length;
  const space = wide ? room.height - 44 : tight ? room.seen - 30 : room.height - 200;

  useLayoutEffect(() => {
    if (!answer.current) return;
    const tall = answer.current.offsetHeight;
    if (tall > space && level < drops.length) setFit({ for: fitting, level: level + 1 });
    setAnswerHeight(tall);
  }, [fitting, answered, space, level, drops.length]);

  /** Every name fits above the counter, or the first shelves do and the rest are one tap away. */
  const { order, front, open, short, aside } = useMemo(() => buildWalls(ORDER, room.width, room.height, usualSize), [room.width, room.height]);
  // "What do you sell" gets every name, not the first shelves.
  const wall = full || found.browse ? open : front;
  const ledges = Math.max(14, open.floors.length);
  const pack = (id: string) => byId.get(id)!;
  const drawn = useMemo(() => new Map(BRANDS.map((brand) => [brand.id, drawingOf(brand, found)])), [found]);
  /** A word nobody listed gets the tag on the bare shelf. A sentence doesn't fit on one. */
  const word = (kind === "none" || kind === "older") && query.length <= 18 && !query.includes("\n") ? query : "";
  if (clearing && !restock) setRestock(true);
  if (clearing && alonePack !== (only?.id ?? "")) setAlonePack(only?.id ?? "");

  const shown: Arrangement = useMemo(() => {
    if (!clearing) return wall;
    const size = (id: string) => (id === TAG ? tagSize(word) : packSize(drawn.get(id) ?? id, byId.get(id)?.name ?? id));
    if (brands.length > 1) return gather(brands.map((brand) => brand.id), room.width, room.height, size);
    const id = only?.id ?? TAG;
    const { width, height, seen } = room;
    const most = only ? (LARGEST[drawn.get(id) ?? id] ?? 3) : wide ? 2.2 : 1.4;
    if (wide) {
      const inner = Math.min(width, 1440);
      return alone(id, { x: (width - inner) / 2 + inner * 0.06, width: inner * 0.4, floor: height - SHELF, height: Math.min(height - SHELF - 30, 420) }, height, size, most);
    }
    if (tight) {
      // The wall comes down to the answer, or to a pack taller than it. Not while a phone's keyboard is up: the field would move under what they're typing.
      const { w, h } = size(id);
      const stands = h * Math.min((width * 0.36) / w, (seen - 39) / h, most);
      const needs = Math.max(answerHeight, stands) + 25 + AIR;
      const low = !only ? Math.min(height, Math.max(190, answerHeight + 60)) : seen < height || height - needs < 24 ? height : needs;
      return alone(id, { x: 16, width: width * 0.36, floor: low - 13, height: stands }, low, size, most);
    }
    // On a shelf of its own, clear of the button above and the counter below. The wall comes up to a low one.
    const free = Math.max(height, answerHeight + 220) - answerHeight - AIR - SHELF;
    const { w, h } = size(id);
    const stands = h * Math.min((width - 40) / w, Math.min(free, 400) / h, most);
    const tall = free - stands < 24 ? answerHeight + AIR + free + SHELF : answerHeight + AIR + stands + SHELF;
    return alone(id, { x: 20, width: width - 40, floor: tall - SHELF, height: stands }, tall, size, most);
  }, [clearing, wall, brands, only, room, wide, tight, answerHeight, drawn, word]);

  /* ---------- when the wall gets shorter or taller around one pack, the counter and the next aisle slide there with it ---------- */

  /** Where the counter's top is on the screen: over the bottom edge, or right under a wall that ends above it. */
  const counterAt = (wallHeight: number, scrolled: number) => {
    const bar = counter.current!;
    const top = stage.current!.getBoundingClientRect().top + window.scrollY - scrolled;
    return Math.min(window.innerHeight - bar.offsetHeight, top + wallHeight);
  };
  const last = useRef({ height: shown.height, clearing });
  /** Set as the wall changes, before anything scrolls, and used once it has. */
  const barFrom = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    const was = last.current;
    last.current = { height: shown.height, clearing };
    if (was.height === shown.height || (!was.clearing && !clearing) || !counter.current || !acted.current) return;
    // Still sliding from the time before, or measured twice in one go.
    const moving = new DOMMatrixReadOnly(getComputedStyle(counter.current).transform).m42;
    barFrom.current = counterAt(was.height, window.scrollY) + moving;
  }, [shown.height, clearing]);

  /* ---------- keep the eye in place when the wall clears from halfway down ---------- */

  const wasClearing = useRef(clearing);
  useLayoutEffect(() => {
    if (wasClearing.current === clearing) return;
    wasClearing.current = clearing;
    const from = window.scrollY;
    const to = clearing ? 0 : (leftHere()?.y ?? wallScroll.current);
    if (clearing) wallScroll.current = from;
    const shift = to - from;
    // What's asked for leaves from where it was on the screen, and the rest fade where they stood. Coming back, only the pack they looked at travels.
    list.current?.style.setProperty("--shift", clearing ? `${shift}px` : "0px");
    if (from === to) return;
    window.scrollTo(0, to);
    if (Math.abs(shift) < window.innerHeight * 1.5 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const pack of list.current?.querySelectorAll(clearing ? "li:not([data-out])" : "[data-first]") ?? []) pack.animate([{ translate: `0 ${shift}px` }, { translate: "0 0" }], GLIDE);
    }
  }, [clearing]);

  const slides = useRef<Animation[]>([]);
  useLayoutEffect(() => {
    const from = barFrom.current;
    barFrom.current = undefined;
    if (from === undefined || !counter.current || !region.current) return;
    for (const slide of slides.current) slide.cancel();
    slides.current = [];
    const shift = from - counterAt(shown.height, window.scrollY);
    if (Math.abs(shift) < 1 || Math.abs(shift) > window.innerHeight || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const next = stage.current?.nextElementSibling;
    slides.current = [counter.current, ...(next ? [next] : [])].map((el) => el.animate([{ transform: `translateY(${shift}px)` }, { transform: "none" }], GLIDE));
    // Until they're up, what's over them is still wall.
    if (shift > 0) slides.current.push(region.current.animate([{ boxShadow: `0 ${shift}px 0 var(--wall)` }, { boxShadow: "0 0 0 var(--wall)" }], GLIDE));
  }, [shown.height, clearing]);

  /* ---------- Back puts the keyboard on the pack it came from, or in the field if that's where it started ---------- */

  /** Up from behind the counter, for a keyboard. The pack is still on its way, so where it will stand is worked out from the shelf. */
  const lift = useRef((id: string) => void id);
  useEffect(() => {
    lift.current = (id) => {
      const spot = wall.spots.get(id);
      const button = list.current?.children[order.indexOf(id)]?.querySelector("button");
      if (!button?.matches(":focus-visible") || !spot || !region.current || !counter.current) return;
      const top = region.current.getBoundingClientRect().top;
      const under = top + wall.floors.find((floor) => floor > spot.y)! + 12 - (window.innerHeight - counter.current.offsetHeight);
      const over = top + spot.y - 12;
      window.scrollBy({ top: under > 0 ? under : Math.min(0, over), behavior: "instant" });
    };
  });
  const before = useRef({ picked, clearing });
  useEffect(() => {
    const from = before.current;
    before.current = { picked, clearing };
    const put = from.picked !== "" && picked === "";
    const left = from.clearing && !clearing ? leftHere() : undefined;
    // The page's own Back goes to where it last was, which is the top the cleared wall was shown from. That takes it a frame.
    if (left) {
      const again = (frames: number) => {
        window.scrollTo({ top: left.y, behavior: "instant" });
        if (frames > 0) requestAnimationFrame(() => again(frames - 1));
        else lift.current(left.pack);
      };
      again(2);
    }
    if (!(put || (from.clearing && !clearing)) || (document.activeElement && document.activeElement !== document.body)) return;
    const pack = put ? list.current?.children[order.indexOf(from.picked)]?.querySelector("button") : undefined;
    if (pack && !pack.closest("[inert]")) {
      pack.focus({ preventScroll: true });
    } else if (tabbed.current || window.matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true });
  }, [picked, clearing, order]);

  /* ---------- on a computer, just start typing, and Escape restocks from anywhere ---------- */

  const clearNow = useRef(clear);
  useEffect(() => {
    clearNow.current = clear;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      acted.current = true;
      if (e.key === "Tab") tabbed.current = true;
      if (e.key === "Escape" && !document.querySelector('[role="dialog"]')) {
        if (input.current?.value) input.current.focus({ preventScroll: true });
        return clearNow.current();
      }
      if (e.metaKey || e.ctrlKey || e.altKey || document.activeElement !== document.body) return;
      if (/^[a-z0-9]$/i.test(e.key)) input.current?.focus({ preventScroll: true });
    };
    // Before an open sheet hears it, or the Escape that closes the sheet would clear the search as well.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  const enter = useEntered(found, () => stage.current?.querySelector<HTMLElement>("[data-main], .cz-items button")?.focus(), (more) => {
    type(`${text}\n${more}`);
    return input.current;
  });
  function submit(e?: FormEvent) {
    e?.preventDefault();
    window.clearTimeout(timer.current);
    if (query) write(typed, picked, false);
    // On to the button or the first answer, which also puts a phone's keyboard away.
    if (query) flushSync(() => done());
    if (query) enter();
  }

  /** Opening is a step, so Back puts the shelves away before it leaves the page. */
  function toggleWall() {
    hold();
    pressed.current = true;
    stood.current = counter.current?.getBoundingClientRect().top;
    setRestock(false);
    if (!full) navigate({ search: "?wall=all" }, { state: { wallOpened: true } satisfies Step, preventScrollReset: true });
    else if (step?.wallOpened) navigate(-1);
    else navigate({ search: "" }, { replace: true });
  }
  /** The field and the strip over it go to the edge of the screen when the wall gets taller than it. They slide there with the packs. */
  useLayoutEffect(() => {
    const from = stood.current;
    stood.current = undefined;
    if (from === undefined || !counter.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!full) window.scrollTo(0, 0);
    const shift = from - counter.current.getBoundingClientRect().top;
    if (Math.abs(shift) < 1 || Math.abs(shift) > 400) return;
    const bar = counter.current;
    const slide = [{ transform: `translateY(${shift}px)` }, { transform: "none" }];
    toggle.current?.animate(slide, GLIDE);
    const sliding = bar.animate(slide, GLIDE);
    if (!full) return;
    // Until it's down, what's under it is the counter too, not the shelves behind it.
    bar.dataset.reach = "";
    sliding.onfinish = sliding.oncancel = () => delete bar.dataset.reach;
  }, [full]);
  const wasFull = useRef(full);
  useEffect(() => {
    if (clearing) return;
    const now = pressed.current;
    pressed.current = false;
    if (wasFull.current === full) return;
    wasFull.current = full;
    if (full) {
      // On to the first pack that wasn't there before. Back and Forward go to the one they left instead.
      if (!now) return;
      const first = order.findIndex((id) => !front.spots.has(id));
      list.current?.children[first]?.querySelector("button")?.focus({ preventScroll: true });
      lift.current(order[first] ?? "");
    } else if (!leftHere() && document.activeElement !== input.current) {
      window.scrollTo(0, 0);
      toggle.current?.focus({ preventScroll: true });
    }
  }, [full, clearing, front, order]);

  /** The caret blinks only while someone can see it. */
  const resting = !text;
  useEffect(() => {
    const el = caret.current;
    if (!resting || !el) return;
    const watch = new IntersectionObserver(([entry]) => el.toggleAttribute("data-seen", entry?.isIntersecting));
    watch.observe(el);
    return () => watch.disconnect();
  }, [resting]);

  const main = mainAsk(found);
  const answerText = said(found);
  const offered = found.display && kind !== "display" && (
    <button type="button" className="cz-aside" onClick={() => asking(askDisplay(typed))}>
      Ask about a display
    </button>
  );
  const several = clearing && brands.length > 1;
  const told = status(found, 3);
  // Who Cosmos supplies stands over the first shelf, where it's read first. A phone on its side has no room for that.
  const above = roomToSay(room.height);
  const wallLine = `${above ? "Pick a pack or type a name." : "Cosmos supplies Guam’s stores, hotels and kitchens."} ${SOURCE}`;
  // Once something is typed, the answer is all there is to read: two sentences, wherever they stand.
  const line = found.pending && word ? "" : answerText && answered ? (found.also.length > 0 || found.lost ? told : "") : only ? (only.last && !isClose(found) ? "" : told || SOURCE) : told || wallLine;
  const pickOne = typed && isClose(found) ? "" : listed > 1 ? "Pick one to ask if it’s in." : "Ask if it’s in.";

  const size = room.low ? 54 : room.width >= 760 ? Math.min(112, Math.max(72, fieldWidth * 0.1)) : fieldWidth < 300 ? 38 : 46;
  // What the magnifying glass takes, and the clear button or the resting caret.
  const beside = room.width >= 760 ? (text ? 172 : 126) : text ? 118 : 74;
  const lettering = fitText(text || PROMPT, fieldWidth - beside, size, text ? 110 : 105, 84);
  // Smaller before narrower, and past a few words on to two lines: letters pressed together are hard to read.
  const long = lettering.size < size * 0.62 || text.includes("\n");
  // Between the two there's a middle size, for words that fit on two lines of it.
  const middle = long && !text.includes("\n") && text.length * 0.56 * (room.width >= 760 ? 36 : 24) < (fieldWidth - beside) * 1.8 && !room.low;

  return (
    <section className="cz-stage" ref={stage} aria-label="Brands on the wall">
      <h1 className="cz-sr">Cosmos Distributing. Say the name of a brand and ask for it.</h1>
      <p className="cz-sr" role="status">
        {told}
      </p>
      <div ref={sizer} className="cz-sizer" aria-hidden="true" />
      {/* First for a keyboard and last on the screen, so Tab goes from the field up to what it found. */}
      <form ref={counter} className="cz-counter" role="search" onSubmit={submit}>
        <div className="cz-status">
          {line && <p>{line}</p>}
          {packed && older.length > 0 && (
            <Link className="cz-aside" to={`brands?q=${encodeURIComponent(query)}`} state={{ older: true }}>
              See the older names
            </Link>
          )}
          {(several || loose(found)) && (
            <button type="button" className="cz-button" data-main="" onClick={() => asking(main.question)}>
              {main.button}
            </button>
          )}
          {several && offered}
          {found.choice && !picked && <Choice choice={found.choice} onPick={choose} />}
        </div>
        <div ref={field} className="cz-field" data-long={long || undefined} onClick={(e) => e.target === e.currentTarget && input.current?.focus()}>
          {text && (
            <button
              type="button"
              className="cz-clear"
              aria-label="Clear and restock the wall"
              onClick={() => {
                hold();
                clear();
                if (window.matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true });
              }}
            >
              <X size={30} strokeWidth={2.5} aria-hidden="true" />
            </button>
          )}
          <Search className="cz-mark" strokeWidth={3} aria-hidden="true" onClick={() => input.current?.focus()} />
          <span>
            {!text && <i ref={caret} aria-hidden="true" />}
            <Field field={input} aria-label="Type a brand or a product" placeholder={PROMPT} value={text} long={long} middle={middle} style={long ? undefined : { fontSize: lettering.size, fontStretch: `${lettering.stretch}%` }} onText={type} onEnter={submit} />
          </span>
        </div>
      </form>
      <div ref={region} className="cz-wall" data-clear={clearing || undefined} style={{ height: shown.height }}>
        {Array.from({ length: ledges }, (_, i) => {
          const y = shown.floors[i];
          // A shelf that isn't in view waits below, where it would be if you stood closer.
          const below = clearing || wall !== front || !short ? shown.height + 60 : shown.height + ((open.floors[i] ?? open.height) - (open.floors[front.floors.length - 1] ?? 0)) * 1.25;
          return <span key={i} className="cz-ledge" aria-hidden="true" style={{ transform: `translateY(${y ?? below}px)`, opacity: y === undefined && clearing ? 0 : 1 }} />;
        })}
        {!clearing && above && <p className="cz-say">{room.width < 760 ? "Supplying Guam’s stores and hotels" : "Supplying Guam’s stores, hotels and kitchens"}</p>}
        <ul ref={list} className="cz-packs" aria-label="Brands" data-restock={restock || undefined}>
          {order.map((id, i) => {
            const brand = pack(id);
            const spot = shown.spots.get(id);
            const drawing = drawn.get(id) ?? id;
            const { w, h } = spot ? packSize(drawing, brand.name) : usualSize(id);
            // On the shelf, off to the side of the first ones, or a step back while others are asked about.
            const home: Spot = (clearing ? undefined : aside.get(id)) ?? wall.spots.get(id) ?? open.spots.get(id)!;
            const at = spot ?? home;
            // The button is a thumb wide and tall even when the pack isn't.
            const slim = Math.max(0, (TAP / at.scale - w) / 2);
            const low = Math.max(0, TAP / at.scale - h);
            const back = !spot && clearing ? 0.9 : 1;
            const scale = at.scale * back;
            const x = at.x + (w * at.scale * (1 - back)) / 2 - slim * scale;
            const y = at.y + h * at.scale * (1 - back) - low * scale;
            const shelf = wall.floors.findIndex((floor) => floor > (wall.spots.get(id)?.y ?? 0));
            const style = {
              transform: `translate(${x}px, ${y}px) scale(${scale})`,
              "--scale": scale,
              "--wait": `${wall.spots.has(id) && id !== alonePack ? Math.min(6, shelf) * 55 + (home.x / Math.max(1, room.width)) * 130 : 0}ms`,
            } as CSSProperties;
            return (
              <li key={id} data-out={spot ? undefined : clearing ? "back" : "aside"} data-only={only?.id === id || undefined} data-first={alonePack === id || undefined} inert={!spot} style={style}>
                <button
                  type="button"
                  // Alone, it does what the button beside it does, so Tab goes on to the first item.
                  tabIndex={only ? -1 : undefined}
                  aria-label={only?.id === id ? main.button : id === "ferrero-rocher" ? "Ferrero Rocher" : brand.name}
                  style={{ width: w, height: h, paddingInline: slim, paddingTop: low, boxSizing: "content-box" }}
                  onClick={() => (only ? asking(main.question) : pick(id))}
                >
                  <Pack id={id} name={brand.name} drawing={drawing} wide={spot && clearing ? w * at.scale : undefined} priority={i < 4 || front.spots.has(id)} />
                </button>
              </li>
            );
          })}
        </ul>
        {missing && word && (
          <span className="cz-card" aria-hidden="true" style={{ width: tagSize(word).w, height: tagSize(word).h, transform: transformOf(shown, TAG) }}>
            <Tag name={word} />
          </span>
        )}

        {answered && (
          <div ref={answer} className="cz-answer" data-tight={tight || undefined} data-free={(missing && !word) || undefined} data-miss={missing || undefined} key={only?.id ?? kind}>
            {only && packed ? (
              <>
                {answerText ? <h2 data-long="">{answerText.title}</h2> : <h2 className="cz-sr">{only.name}</h2>}
                {listed === 0 && !answerText && <p className="cz-lead">Ask if it’s in, and in what size.</p>}
                {listed > 0 && !gone.includes("line") && (answerText?.line || only.last || pickOne) && <p>{answerText ? answerText.line : only.last ? DATED(only.last) : pickOne}</p>}
                {rows > 0 && <Items brand={only} found={found} most={rows} onAsk={asking} />}
              </>
            ) : (
              answerText && (
                <>
                  <h2 data-long={answerText.title.length > 14 || undefined}>{answerText.title}</h2>
                  {answerText.line && answerText.line !== `${main.button}.` && !gone.includes("line") && <p>{answerText.line}</p>}
                  {kind === "older" && older.length === 1 && <p className="cz-older">{older[0]}</p>}
                  {rows > 0 && (
                    <ul className="cz-items" data-names="">
                      {older.slice(0, older.length - rows === 1 ? undefined : rows).map((name) => (
                        <li key={name}>
                          <button type="button" onClick={() => asking(askOlder(name, found))}>
                            <span>{name}</span>
                          </button>
                        </li>
                      ))}
                      {older.length > rows + 1 && (
                        <li>
                          <Link to={`brands?q=${encodeURIComponent(query)}`} state={{ older: true }}>{older.length - rows} more</Link>
                        </li>
                      )}
                    </ul>
                  )}
                </>
              )
            )}
            <button type="button" className="cz-button" data-main="" onClick={() => asking(main.question)}>
              {main.button}
            </button>
            {offered}
            {packed && older.length === 0 && found.more.length > 0 && !gone.includes("older") && (
              <Link className="cz-aside" to={`brands${address(typed, picked).replace("?name=", "?q=")}`} state={{ older: true }}>
                {found.more.length} more in a 2014–2020 catalog
              </Link>
            )}
            {found.guess && (
              <button type="button" className="cz-aside" onClick={show}>
                {SHOW}
              </button>
            )}
            {found.read && !found.missed && !gone.includes("guess") && (
              <button type="button" className="cz-aside" onClick={() => asking(askText(typed))}>
                Not it? Ask Cosmos
              </button>
            )}
            {found.offer && !gone.includes("guess") && (
              <button type="button" className="cz-aside" onClick={() => found.offer && pick(found.offer.id)}>
                {found.offer.say}
              </button>
            )}
          </div>
        )}
        {several && (
          <button type="button" className="cz-skip" onClick={() => asking(main.question)}>
            {main.button}
          </button>
        )}
        {short && !clearing && !found.browse && (
          <>
          <div aria-hidden="true" style={{ height: shown.height - STRIP }} />
          <button ref={toggle} type="button" className="cz-all" aria-expanded={full} style={{ height: STRIP }} onClick={toggleWall}>
            {full ? "Show fewer" : `Show all ${BRANDS.length}`}
            {full ? <ChevronUp size={22} strokeWidth={2.75} aria-hidden="true" /> : <ChevronDown size={22} strokeWidth={2.75} aria-hidden="true" />}
          </button>
          </>
        )}
      </div>
    </section>
  );
}

function transformOf(arrangement: Arrangement, id: string): string | undefined {
  const spot = arrangement.spots.get(id);
  return spot && `translate(${spot.x}px, ${spot.y}px) scale(${spot.scale})`;
}

function Items({ brand, found, most, onAsk }: { brand: Brand; found: Found; most: number; onAsk: (question: ReturnType<typeof askItem>) => void }) {
  const posted = found.posted.get(brand.id) ?? brand.posted;
  const rest = posted.length - most > 1 ? posted.length - most : 0;
  return (
    <ul className="cz-items">
      {posted.slice(0, posted.length - rest).map((item, i) => (
        <Fragment key={item.name + item.size}>
          {otherTitle(brand, found, i) && <li className="cz-other">{otherTitle(brand, found, i)}</li>}
          <li>
            <ItemButton item={item} onAsk={() => onAsk(askItem(brand, item, found))} />
          </li>
        </Fragment>
      ))}
      {rest > 0 && (
        <li>
          <Link to={`brands${address(found.typed, brand.id).replace("?name=", "?q=")}`}>{rest} more</Link>
        </li>
      )}
    </ul>
  );
}
