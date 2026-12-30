import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { BRANDS, type Brand, type Posted } from "./names";
import { OLDER } from "./older";

/*
 * What a search comes back with. Reading the words takes a lot of them, so that part (find.ts) loads by
 * itself once the page is up. Until it's in, the wall stands, a tap works, and typed words can be sent.
 */

export type Kind = "all" | "match" | "close" | "older" | "none" | "diet" | "service" | "display" | "principal" | "unsure" | "guess";
export interface Found {
  kind: Kind;
  /** What's left standing. */
  brands: Brand[];
  /** Each brand's products, the ones asked for first. */
  posted: Map<string, Posted[]>;
  /** How many of those were asked for. Missing when the whole brand was. */
  asked: Map<string, number>;
  /** Full names from the older catalog that were asked for. */
  older: string[];
  /** The rest of what that catalog had under a brand standing alone. */
  more: string[];
  /** Part of what they asked for isn't here, or may not be. */
  missed: boolean;
  /** Brands that are here, but not quite as they were asked for: in "Dove, Axe Dark Temptation" it's Axe. */
  short?: string[];
  /** Some typed word is more than the item, an order amount and the small words around it: a date, a place, a price. */
  left: boolean;
  /** They said what they don't want, so nothing is named for them until they tap it. */
  ruled: boolean;
  /** They typed the brand's or the item's name, so the message can say which it is. */
  named: boolean;
  /** What was matched in a sentence that may mean something else. Nothing of it shows until they ask to see it. */
  guess?: Found;
  /** An item typed by its own name, without its brand: "Milky Way". Or the name on Cosmos's home page. */
  called?: string;
  /** They want the whole list: "what do you sell", "menu". */
  browse?: boolean;
  /** They want it for a display, so that question is offered beside the product. */
  display?: boolean;
  /** What the display would hold, when it's a kind of thing: "candy". */
  subject?: string;
  /** Brands they named with a kind Cosmos hasn't posted of them: "conditioner only: Dove". */
  none?: { brands: string[]; what: string };
  /** What they left out by the names alone, which can still be inside something: "chocolate". */
  unsaid?: string;
  /** How they don't want it, which no name here says: "fancy". */
  untold?: string;
  /** They don't want it in a jar or a bottle, and these names don't say what they come in. */
  unpacked?: boolean;
  /** Pickup or delivery came with the product. */
  handover?: "delivery" | "pickup" | "both";
  /** They asked by size, so the same product in another pack is under "Other sizes". */
  sized: boolean;
  /** Parts of an order that found nothing. */
  also: string[];
  /** Brands they named that aren't shown, because of a "no" beside them: OMO, in "Lysol no spray and OMO". */
  lost?: string[];
  /** There's a "no" about part of what they want, and we can't tell which part. */
  which?: boolean;
  /** After "Show what we matched": brands named in a part we couldn't read, which aren't shown. */
  held?: string[];
  /** All they asked for, when it's names Cosmos hasn't shown: Tide. */
  unlisted: string[];
  /** Typed before the search was in, or it never came. Nothing has been read yet. */
  waiting?: "loading" | "failed";
  /** Still being typed, and nothing here so far. Whether it's here at all is said once they stop. */
  pending?: boolean;
  /** They tapped this one. */
  picked?: boolean;
  /** A misspelling was read as something close. */
  read: boolean;
  /** What the misspelled parts were read as, the way they're printed. */
  readAs?: string[];
  /** They asked for more than the one thing, so only part of it was. */
  readPart?: boolean;
  /** They asked for something Cosmos's About page names and this list doesn't: canned goods, drinks. */
  range?: boolean;
  /** Everything they typed is accounted for, and this is what was left out: "white". */
  without?: string[];
  /** After a "no" and a comma, this could be wanted or not: "Dove, no Axe, Lysol and OMO". Asked once, with their order each way. */
  choice?: { want: string; not: string; yes: string; no: string };
  /** Something else here they may have meant. An offer, never the answer. */
  offer?: { say: string; id: string };
  typed: string;
}

/** The same product in another pack: "B-ready" twice, or mayonnaise in a jar and in a squeeze bottle. */
export function samePack(one: Posted, other: Posted): boolean {
  const [name = "", pack = ""] = one.name.split(", ");
  const [its = "", more = ""] = other.name.split(", ");
  const packs = /^(?:|jar|tube|squeeze bottle|single pack)$/;
  return one !== other && name === its && packs.test(pack) && packs.test(more);
}
export const olderOf = (brand: Brand) => OLDER.filter(({ under }) => under === brand.id).map(({ name }) => name);

/** Every brand, before anything has been asked. */
export const START: Found = { kind: "all", brands: BRANDS, posted: new Map(BRANDS.map((brand) => [brand.id, brand.posted])), asked: new Map(), older: [], more: [], missed: false, left: false, ruled: false, named: false, sized: false, also: [], unlisted: [], read: false, typed: "" };

type Find = (typed: string) => Found;
/** `find` is the answer, and `soFar` the one while it's still being typed. */
interface Reader {
  find: Find;
  soFar: Find;
  /** Whether these words turn down everything in `rows`. */
  refuses: (typed: string, rows: string[]) => boolean;
}
let loaded: Reader | undefined;
let loading: Promise<void> | undefined;
let tries = 0;
/** Safari remembers a file that failed and won't fetch it again, so a second try asks for it under another address. */
function again(): Promise<Reader> {
  const file = document.querySelector<HTMLLinkElement>('link[rel="modulepreload"][href*="/find-"]')?.href;
  return tries > 0 && file ? (import(/* @vite-ignore */ `${file}?${tries}`) as Promise<Reader>) : import("./find");
}
/** If reading ever fails, the page and their words stay, and it can still be asked as it is. */
const safely = (find: Find): Find => (typed) => {
  try {
    return find(typed);
  } catch {
    return { ...START, kind: "unsure", brands: [], posted: new Map(), left: true, ruled: true, typed };
  }
};
const load = () =>
  (loading ??= again().then(
    ({ find, soFar, refuses }) => {
      loaded = { find: safely(find), soFar: safely(soFar), refuses };
    },
    () => {
      // The next letter typed tries again.
      tries += 1;
      loading = undefined;
    },
  ));
const waiting = (why: Found["waiting"]): Find => (typed) => (typed ? { ...START, waiting: why, left: !BRANDS.some(({ name }) => name === typed), typed } : START);
const both = (find: Find): Reader => ({ find, soFar: find, refuses: () => false });
const wait = both(waiting("loading"));
const failed = both(waiting("failed"));
/** This long without a new letter, and they've stopped typing. Between the words of a sentence people take a little longer. */
const STILL = (typed: string) => (/\S\s/.test(typed) ? 600 : 350);

/**
 * The search, as soon as it's in. Words that are already there fetch it at once.
 * A miss is only said once they stop typing. `done` says they have: they pressed Enter, or the words came some other way.
 */
export function useFind(typed: string): { find: Find; done: (typed?: string) => void } {
  const [reader, setReader] = useState<Reader>(() => loaded ?? wait);
  const [still, setStill] = useState(typed);
  useEffect(() => {
    const stopped = window.setTimeout(() => setStill(typed), STILL(typed));
    return () => window.clearTimeout(stopped);
  }, [typed]);
  useEffect(() => {
    if (reader !== wait && reader !== failed) return;
    let live = true;
    const fetch = () => void load().then(() => live && setReader(loaded ?? failed));
    const soon = window.setTimeout(fetch, typed ? 0 : 600);
    return () => {
      live = false;
      window.clearTimeout(soon);
    };
    // Only new words try again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed]);
  const done = useCallback((words = typed) => setStill(words), [typed]);
  return { find: still === typed ? reader.find : reader.soFar, done };
}

/** For the message: it's asked again whenever they go to the preview, so it only needs the search to be in by then. */
export function refused(typed: string, rows: string[]): boolean {
  void load();
  try {
    return loaded?.refuses(typed, rows) ?? false;
  } catch {
    return false;
  }
}

/** Enter pressed before the search was in: the button it moved to is about to change, so it moves again once the answer is there. */
export function useEntered({ waiting }: Found, move: () => void, typeOn: (more: string) => HTMLTextAreaElement | null) {
  const entered = useRef(false);
  // Whoever pressed Enter for a new line goes on typing, and a space on the button they've landed on would open it. So letters go back to the field, on the next line.
  const landed = useRef<{ on: Element; at: number } | undefined>(undefined);
  const more = useRef(typeOn);
  useEffect(() => {
    more.current = typeOn;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const at = landed.current;
      if (!at || e.metaKey || e.ctrlKey || e.altKey || e.key === "Shift") return;
      if (document.activeElement !== at.on) {
        landed.current = undefined;
        return;
      }
      const since = e.timeStamp - at.at;
      // A held or doubled Enter is the same Enter. After that it presses the button, and so does a space.
      if (e.key === "Enter" && (e.repeat || since < 400)) return e.preventDefault();
      landed.current = undefined;
      if (e.key.length !== 1 || (e.key === " " && since > 1500)) return;
      e.preventDefault();
      e.stopPropagation();
      let field: HTMLTextAreaElement | null = null;
      flushSync(() => {
        field = more.current(e.key.trim());
      });
      (field as HTMLTextAreaElement | null)?.focus({ preventScroll: true });
      (field as HTMLTextAreaElement | null)?.setSelectionRange(1e6, 1e6);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);
  const go = () => {
    move();
    landed.current = document.activeElement?.matches("button") ? { on: document.activeElement, at: performance.now() } : undefined;
  };
  useLayoutEffect(() => {
    if (waiting || !entered.current) return;
    entered.current = false;
    if (document.activeElement === document.body || document.activeElement?.matches("[data-main]")) go();
  });
  return () => {
    entered.current = waiting === "loading";
    go();
  };
}

/** One of several matches, picked. The text stays, and only that brand is left standing. */
export function only(found: Found, id: string | null): Found {
  const brand = id ? BRANDS.find((one) => one.id === id) : undefined;
  if (!brand || (found.kind === "all" && !found.typed)) return found;
  // Tapping one is asking to see it.
  if (found.guess) return only(found.guess, id);
  const older = found.older.filter((name) => olderOf(brand).includes(name));
  return { ...found, kind: found.kind === "diet" ? "diet" : "match", picked: true, left: found.left || found.kind === "none", brands: [brand], older, ...((found.kind === "close" || found.kind === "older") && { short: [brand.id] }), more: found.kind === "diet" || (found.left && !found.waiting) ? found.more : olderOf(brand).filter((name) => !older.includes(name)), offer: undefined };
}

/** What a doubtful sentence matched, once they've asked to see it for those very words. */
export const shownIf = (found: Found, words: string): Found => (found.guess && words !== "" && words === found.typed ? found.guess : found);
