import { createContext, useContext } from "react";
import { CAB, type Item } from "./data";
import { read, type Typed } from "./find";
import { remembered, type Island } from "./island";
import { kept, SEARCH } from "./kept";

export interface Ask {
  title: string;
  /** The cut or brand they picked, as it's printed. Never anything they typed. */
  about: string | null;
  text: string;
  suggest?: string;
  /** An island or village they typed. It wins over the one they picked last time. */
  island?: Island | null;
}

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);

/** The question for something picked without typing. */
const standard = (item: Item) =>
  item.kind === "brand" && !item.itself ? `Which ${item.name} products do you have, in what pack sizes, and at what price?` : `Do you have ${item.kind === "cut" ? item.said : item.itself}? Which pack sizes, and at what price?`;
/** What they can add to their own words with one tap. Never added for them. */
export const SIZES = "Which pack sizes do you have, and at what price?";
export const HELP = "Can you help with this?";

/** The question for a cut or brand they picked. Whatever they typed to find it is the question, exactly. */
export function askAbout(item: Item, typed?: Typed): Ask {
  return {
    title: `Ask about ${item.kind === "cut" ? item.said : item.name}`,
    about: item.kind === "cut" ? `${item.name}, ${CAB}` : item.name,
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
  /** What it opened with, so we know which questions are theirs. */
  start: string;
  text: string;
  suggest?: string;
  island: Island | null;
  /** The cut they took off this question, so it isn't put under another one. */
  was?: string;
  business: string;
  reply: string;
}

/** Who is asking, so a buyer with three questions types it once. Gone when the page is, and never stored. */
let who = { business: "", reply: "" };
type Written = Omit<Draft, keyof typeof who>;
const keyFor = ({ about, start }: Pick<Draft, "about" | "start">) => JSON.stringify([about, start]);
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
  open({ about, text, suggest, island }: Ask): Draft {
    return { ...(this.#kept.get(keyFor({ about, start: text })) ?? { about, start: text, text, suggest, island: island ?? remembered() }), ...who };
  }
  drop(draft: Draft) {
    this.#kept.delete(keyFor(draft));
  }
  /** The ones they changed, but for the one that's open. */
  others(open: Draft): Draft[] {
    return [...this.#kept].filter(([key, d]) => key !== keyFor(open) && d.text.trim() && d.text !== d.start).map(([, d]) => ({ ...d, ...who }));
  }
}
