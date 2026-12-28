import { createContext, useContext } from "react";
import { SOURCE_NOTE, holdOf, many, said, type Food, type Hold } from "./data";
import type { Found } from "./search";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
  /** Our own plain question, always, so the sheet knows which words are ours. Beside theirs it's only offered. */
  suggest?: string;
  /** The question is the buyer's own, so Remove leaves it, even when it reads just like ours. */
  typed?: boolean;
  /** For the buyer to read beside the form. It isn't part of the message. */
  note?: string;
  /** The food they picked, so the page can ask again if what they write turns it down. */
  food?: Food;
}

/** One food. Whatever they typed is the question, exactly, and ours is only offered. With nothing typed it's ours, and Remove takes it out. */
export function askFood(food: Food, found?: Found): Ask {
  if (food.hold === "paper") return askHold(holdOf("paper"), found);
  // More than one thing asked for: no row for one of them.
  if (found?.many) return askWords(found);
  const ours = `${many(food.name) ? "Are" : "Is"} ${said(food.name)} in this week?`;
  return {
    title: `Ask about ${said(food.name)}`,
    // What's only near what they typed doesn't go as if they'd asked for it.
    about: [[found && ["near", "closest"].includes(found.kind) && !found.no ? "Closest item listed" : "Asking about", food.name]],
    question: found?.typed ?? ours,
    suggest: ours,
    typed: found !== undefined,
    note: SOURCE_NOTE,
    food,
  };
}

export const askHold = (hold: Hold, found?: Pick<Found, "typed">): Ask => ({
  title: `Ask about ${hold.asked}`,
  about: [["Asking about", hold.asked[0]!.toUpperCase() + hold.asked.slice(1)]],
  question: found?.typed ?? hold.question,
  suggest: hold.question,
  typed: found !== undefined,
});

export const askAnything: Ask = { title: "Ask a question", about: [], question: "" };

/** What they typed and nothing else, with no food chosen. */
export const askWords = ({ typed, kind }: Pick<Found, "typed"> & Partial<Found>): Ask => ({
  ...askAnything,
  question: typed,
  typed: true,
  suggest: !kind || ["question", "need", "supplies"].includes(kind) ? undefined : "Do you have any this week?",
});

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);

/** The search box, while it's on the page. Every way into Ask starts from what's in it. */
export interface Box {
  typed: () => string;
  /** The address keeps up with typing a moment behind. This brings it up to date. */
  settle: () => void;
}
export const BoxContext = createContext<{ current: Box | null }>({ current: null });
