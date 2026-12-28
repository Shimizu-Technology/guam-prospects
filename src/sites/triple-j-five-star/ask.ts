import { createContext, useContext } from "react";
import { ITEMS, type Item } from "./data";
import type { Typed } from "./find";
import { remembered, type Island } from "./island";
import { kept, SEARCH } from "./kept";
import { ready } from "./search";

export interface Ask {
  title: string;
  /** The cut or brand they picked, by its name alone. */
  about: string | null;
  /** They typed something this only comes close to, and the message says that. */
  near?: boolean;
  text: string;
  suggest?: string;
  /** The question is ours, since they picked this without typing. */
  plain?: boolean;
  /** An island or village they typed. It never changes one they've picked. The form points out the difference instead. */
  island?: Island | null;
}

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);

/** The question for something picked without typing. */
const standard = (item: Item) =>
  item.kind === "brand" && !item.itself ? `Which ${item.name} products do you have, in what pack sizes, and at what price?` : `Do you have ${item.kind === "brand" ? item.itself : item.said}? Which pack sizes, and at what price?`;
/** What they can add to their own words with one tap. Never added for them. */
export const SIZES = "Which pack sizes do you have, and at what price?";
export const HELP = "Can you help with this?";

/** The question for a cut or brand they picked. Whatever they typed to find it is the question, exactly. */
export function askAbout(item: Item, typed?: Typed, near = false): Ask {
  return {
    title: `Ask about ${item.kind === "brand" ? item.name : item.said}`,
    about: item.name,
    near,
    text: typed?.raw || standard(item),
    ...(typed?.raw ? { suggest: SIZES } : { plain: true }),
    island: typed?.island,
  };
}
/** Their own text and nothing else. */
export const askFor = (typed: Pick<Typed, "raw" | "island">): Ask => ({ title: "Ask a question", about: null, text: typed.raw, suggest: HELP, island: typed.island });
/** The general Ask. Pressed on the cuts page it starts from what's in the search box. A search stays with the page it was typed on, so everywhere else it starts empty. */
export function askSearch(onCuts: boolean): Ask {
  const raw = onCuts ? (kept(SEARCH) ?? "").trim() : "";
  return raw ? askFor({ raw, island: ready()?.read(raw)?.island ?? null }) : { title: "Ask sales", about: null, text: "" };
}

/** "5 cases brisket for Friday" isn't a question about tomahawk. Before the search has loaded, only the names themselves can say so. */
export function suits(text: string, item: Item): boolean {
  const suited = ready()?.suits(text, item.id);
  if (typeof suited === "boolean") return suited;
  const has = (i: Item) => text.toLowerCase().includes((i.kind === "brand" ? i.short : i.name).toLowerCase());
  return has(item) || !ITEMS.some(has);
}

interface Ours {
  at: number;
  said: string;
}
/** What was selected when an edit came in, and the browser's name for that edit. Null where the browser doesn't tell. */
export type Edit = { from: number; to: number; kind: string } | null;
interface Cut {
  said: string;
  /** Our question with the space that was around it. */
  piece: string;
  /** Where it goes back, and the space that stands there meanwhile. */
  at: number;
  gap: string;
  /** Nothing stood before it, or after it, so anything there now needs a line of its own. */
  first: boolean;
  last: boolean;
}

/** What the buyer has written so far. */
export interface Draft {
  about: string | null;
  near?: boolean;
  /** They took the item off. It can be put back, and the message leaves it out. */
  off?: boolean;
  /** They were asked whether they still want it, and they do. It holds until they turn it down again. */
  keep?: boolean;
  /** What it opened with, so we know which questions are theirs. */
  start: string;
  text: string;
  /** Our plain question and where it starts, while it's in the box because it opened there or they tapped Add. The same words typed by hand are theirs. */
  ours?: Ours;
  /** What the box held before each edit, and whether our question was in it, so an undo gives both back. */
  past?: { text: string; ours?: Ours }[];
  /** What Remove took out of the box, and where the rest of it met, so Put back can return it to its place. */
  cut?: Cut;
  suggest?: string;
  island: Island | null;
  /** Which blank page it was written on. See `clear`. */
  page: number;
  business: string;
  reply: string;
}

/** Who is asking, so a buyer with three questions types it once. Gone when the page is, and never stored. */
let who = { business: "", reply: "" };
type Written = Omit<Draft, keyof typeof who>;
/** Clearing the search starts a new blank page, so the last question isn't what Ask opens with. */
let page = 0;
export const clear = () => void (page += 1);
export const pageNow = () => page;
const keyFor = ({ about, start, page }: Pick<Draft, "about" | "start" | "page">) => JSON.stringify([about, start, start ? 0 : page]);
/**
 * Every question they've opened. One comes back only for the same item and the same search, so nothing
 * they said about one thing turns up under another. The sheet and the Ask page each keep their own.
 */
export class Drafts {
  #kept = new Map<string, Written>();
  save({ business, reply, ...written }: Draft) {
    who = { business, reply };
    this.#kept.set(keyFor(written), written);
  }
  open({ about, near, text, suggest, plain, island }: Ask): Draft {
    const before = this.#kept.get(keyFor({ about, start: text, page }));
    // One they emptied when they took the item off has nothing in it to come back to.
    const fresh = !before || (before.off && !before.text.trim());
    return { ...(fresh ? { about, near, start: text, text, ours: plain ? { at: 0, said: text } : undefined, suggest, page, island: remembered() ?? island ?? null } : before), ...who };
  }
  drop(draft: Draft) {
    this.#kept.delete(keyFor(draft));
  }
  /** The ones that hold their own words, but for the one that's open. */
  others(open: Draft): Draft[] {
    return [...this.#kept].filter(([key, d]) => key !== keyFor(open) && d.text.trim() && (d.about === null || d.text !== d.start)).map(([, d]) => ({ ...d, ...who }));
  }
}

/** Where a stretch of the text is after an edit, or -1 if the edit touched it. */
function follow(before: string, after: string, at: number, length: number): number {
  let same = 0;
  while (same < before.length && same < after.length && before[same] === after[same]) same++;
  if (same >= at + length) return at;
  let tail = 0;
  while (tail < before.length && tail < after.length && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++;
  return before.length - tail <= at ? at + after.length - before.length : -1;
}
/** Whether an edit went over any of our question, or into the middle of it. */
const covers = (ours: Ours, edit: Edit) => edit !== null && edit.from < ours.at + ours.said.length && edit.to > ours.at;
/**
 * What they type is theirs. Our question is followed to wherever it moves, and once an edit touches it, whatever stands there is theirs,
 * even when it's the same words again. An undo takes back what we knew about the text it brings back.
 */
export function write(draft: Draft, text: string, edit: Edit = null): Draft {
  const { cut } = draft;
  const past = [...(draft.past ?? []), { text: draft.text, ours: draft.ours }].slice(-100);
  const back = edit && /^history/.test(edit.kind) ? past.filter((p) => p.text === text) : [];
  const ours = back.length > 0 ? (back.every((p) => p.ours) ? back.at(-1)?.ours : undefined) : draft.ours;
  const at = !ours ? -1 : back.length > 0 ? ours.at : covers(ours, edit) ? -1 : follow(draft.text, text, ours.at, ours.said.length);
  // Asked once, not at every letter. If they turn it down again, we ask again.
  const keep = draft.keep && unwanted({ ...draft, text, keep: false }) && !turnedDownAgain(draft, text);
  return { ...draft, text, keep, past, ours: ours && at >= 0 ? { ...ours, at } : undefined, cut: cut && moved(cut, draft.text, text) };
}
/** They pasted the very same words over ours. Nothing looks different, and now they're theirs. */
export const retyped = (draft: Draft, edit: Edit): Draft | null => (draft.ours && covers(draft.ours, edit) ? { ...draft, past: [...(draft.past ?? []), { text: draft.text }], ours: undefined } : null);
/** What an edit put in, with the whole of any word it touched. Nothing when it only took words out. */
function putIn(before: string, after: string): string {
  let from = 0;
  while (from < before.length && from < after.length && before[from] === after[from]) from++;
  let tail = 0;
  while (tail < before.length - from && tail < after.length - from && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++;
  let to = after.length - tail;
  if (from === to) return "";
  const word = /[\p{L}\p{N}’']/u;
  while (from > 0 && word.test(after[from] as string) && word.test(after[from - 1] as string)) from--;
  while (to < after.length && word.test(after[to - 1] as string) && word.test(after[to] as string)) to++;
  return after.slice(from, to);
}
/** They said they still want it, then wrote another "no", named it again, or changed what they had so it's plainly out. "2 cs, for Friday" isn't that. */
function turnedDownAgain({ about, text: before }: Draft, text: string): boolean {
  const id = ITEMS.find((i) => i.name === about)?.id;
  const search = ready();
  if (!id || !search) return false;
  const said = putIn(before, text);
  // "No" may be the start of "north".
  const half = /^not?$/i.test(said) && text.endsWith(said);
  return (!half && search.turns(said, id) !== false) || (search.read(text)?.out.has(id) === true && search.read(before)?.out.has(id) !== true);
}
/** Where the question goes back after more typing. An edit right over the spot leaves it at the end of what's there. */
function moved(cut: Cut, before: string, after: string): Cut {
  const at = follow(before, after, cut.at, cut.gap.length);
  return at >= 0 ? { ...cut, at } : { said: cut.said, piece: cut.said, at: after.length, gap: "", first: true, last: true };
}
export function addOurs(draft: Draft, said: string): Draft {
  const text = [draft.text.trimEnd(), said].filter(Boolean).join("\n");
  return { ...draft, text, ours: { said, at: text.length - said.length } };
}

/** Taking the item off takes our question about it too, from wherever it is. Every word they typed stays. */
export function takeOff(draft: Draft): Draft {
  const { text, ours } = draft;
  if (!ours) return { ...draft, off: true, cut: undefined };
  const head = text.slice(0, ours.at).trimEnd();
  const tail = text.slice(ours.at + ours.said.length).trimStart();
  const piece = text.slice(head.length, text.length - tail.length);
  const gap = head && tail ? (piece.includes("\n") ? "\n" : " ") : "";
  return { ...draft, off: true, text: head + gap + tail, ours: undefined, cut: { said: ours.said, piece, at: head.length, gap, first: !head, last: !tail } };
}
/** The item comes back with our question where it was, around anything they've typed since. If they've written the same question, theirs is enough. */
export function putBack(draft: Draft): Draft {
  const next = returned(draft);
  // It answers what they've written so far. With no "no" in it yet, a later one still gets asked about.
  return { ...next, keep: unwanted({ ...next, keep: false }) };
}
function returned({ cut, ...draft }: Draft): Draft {
  if (!cut || draft.text.includes(cut.said)) return { ...draft, off: false };
  const head = draft.text.slice(0, cut.at);
  const tail = draft.text.slice(cut.at + cut.gap.length);
  const before = cut.first && /\S$/.test(head) ? "\n" : "";
  const after = cut.last && /^\S/.test(tail) ? "\n" : "";
  const at = head.length + before.length + cut.piece.indexOf(cut.said);
  return { ...draft, off: false, text: head + before + cut.piece + after + tail, ours: { said: cut.said, at } };
}
/** They picked tenderloin, then wrote "make that 2 cs brisket only". We ask before the message says anything about tenderloin. */
const CHANGED = /\b(?:only|just|instead|rather|(?:make|change|switch|swap) (?:it|that|this|to))\b/i;
export function unwanted(draft: Draft): boolean {
  const { about, off, keep, start, text } = draft;
  if (!about || off || keep || text === start) return false;
  const item = ITEMS.find((i) => i.name === about);
  const said = item && ready()?.read(text);
  if (!item || !said) return false;
  const again = draft.ours !== undefined && ready()?.same(theirs(draft), item.id) === true;
  if (!again && (said.out.has(item.id) || said.doubt.has(item.id) || (CHANGED.test(text) && !suits(text, item)))) return true;
  // "We changed our minds, can I get short ribs?" drops the brisket without a no. Only their own words can say that.
  return ready()?.replaces(theirs(draft), item.id, start, draft.ours !== undefined) === true;
}
/** What they typed, without our question. */
const theirs = ({ text, ours }: Draft) => (ours ? `${text.slice(0, ours.at)} ${text.slice(ours.at + ours.said.length)}`.trim() : text);
/**
 * They picked another cut, and what they wrote goes with it: "5 cs for Saturday" is still what they need. Our question changes to the new cut
 * where it stands. Null when they've written nothing, or when it names some other item, so that question stays with the one it's about.
 */
export function carry(draft: Draft, item: Item, suggest: string): Draft | null {
  const from = draft.off ? returned(draft) : draft;
  const own = theirs(from);
  if (draft.about === null || !own || own === draft.start.trim() || !suits(own, item)) return null;
  const said = standard(item);
  const { ours, text } = from;
  return {
    ...from,
    about: item.name,
    near: undefined,
    off: undefined,
    keep: undefined,
    cut: undefined,
    start: said,
    text: ours ? text.slice(0, ours.at) + said + text.slice(ours.at + ours.said.length) : text,
    ours: ours && { at: ours.at, said },
    suggest: ours ? undefined : suggest,
  };
}
/** The item's own line in the message. */
export const itemLine = (draft: Draft) => (draft.about && !draft.off && !unwanted(draft) ? itemOf(draft) : null);
/** The question in the message. Until they've said whether they still want the item, our own question about it waits. Every word of theirs stays. */
export const question = (draft: Draft) => (draft.ours && draft.ours.said !== draft.suggest && unwanted(draft) ? takeOff(draft).text : draft.text);
const itemOf = ({ about, near }: Draft) => (about ? ([near ? "Closest item listed" : "About", about] as const) : null);
