import { createContext, useContext } from "react";
import type { Item } from "./data";
import { read, type Typed } from "./find";
import { remembered, type Island } from "./island";
import { kept, SEARCH } from "./kept";

export interface Ask {
  title: string;
  /** The cut or brand they picked, by its name alone. */
  about: string | null;
  /** They typed something this only comes close to, and the message says that. */
  near?: boolean;
  text: string;
  suggest?: string;
  /** An island or village they typed. It wins over the one they picked last time. */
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
    suggest: typed?.raw ? SIZES : undefined,
    island: typed?.island,
  };
}
/** Their own text and nothing else. */
export const askFor = (typed: Typed): Ask => ({ title: "Ask a question", about: null, text: typed.raw, suggest: HELP, island: typed.island });
/** The general Ask starts from whatever is in the search box, like every other way in. */
export function askSearch(): Ask {
  const typed = read(kept(SEARCH) ?? "");
  return typed.raw ? askFor(typed) : { title: "Ask sales", about: null, text: "" };
}

/** What the buyer has written so far. */
export interface Draft {
  about: string | null;
  near?: boolean;
  /** They took the item off. It can be put back, and the message leaves it out. */
  off?: boolean;
  /** What it opened with, so we know which questions are theirs. */
  start: string;
  text: string;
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
  open({ about, near, text, suggest, island }: Ask): Draft {
    const before = this.#kept.get(keyFor({ about, start: text, page }));
    // One they emptied when they took the item off has nothing in it to come back to.
    const fresh = !before || (before.off && !before.text.trim());
    return { ...(fresh ? { about, near, start: text, text, suggest, page, island: island ?? remembered() } : before), ...who };
  }
  drop(draft: Draft) {
    this.#kept.delete(keyFor(draft));
  }
  /** The ones they changed, but for the one that's open. */
  others(open: Draft): Draft[] {
    return [...this.#kept].filter(([key, d]) => key !== keyFor(open) && d.text.trim() && d.text !== d.start).map(([, d]) => ({ ...d, ...who }));
  }
}

/** Taking the item off keeps what they wrote. A question we wrote about it goes too, and comes back with it. */
export const takeOff = (draft: Draft): Draft => ({ ...draft, off: true, text: draft.text === draft.start && !draft.suggest ? "" : draft.text });
export const putBack = (draft: Draft): Draft => ({ ...draft, off: false, text: draft.text.trim() ? draft.text : draft.start });
/** The item's own line in the message. */
export const itemLine = ({ about, near, off }: Draft) => (about && !off ? ([near ? "Closest item listed" : "About", about] as const) : null);
