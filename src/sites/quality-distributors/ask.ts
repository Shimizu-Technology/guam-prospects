import { createContext, useContext } from "react";
import { SOURCE_NOTE, holdOf, many, said, type Food, type Hold } from "./data";
import { unsaid, type Found } from "./search";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
  /** For the buyer to read beside the form. It isn't part of the message. */
  note?: string;
}

/**
 * One food. It always has a row of its own. When the row says everything the buyer typed, the question is a short
 * one about this week. When any word is left over, what they typed is the question, exactly as they typed it.
 */
export function askFood(food: Food, found?: Found): Ask {
  if (food.hold === "paper") return askHold(holdOf("paper"));
  // More than one thing asked for: no row for one of them, and nothing of theirs on it.
  if (found?.many) return askWords(found);
  const { left, amount } = unsaid(food, found);
  return {
    title: `Ask about ${said(food.name)}`,
    about: [["Asking about", food.name], ...(amount && !left ? ([["Quantity", amount]] as [string, string][]) : [])],
    question: left ? found!.typed : `${many(food.name) ? "Are" : "Is"} ${said(food.name)} in this week? Please send what you have, the case size and the price.`,
    note: SOURCE_NOTE,
  };
}

export const askHold = (hold: Hold): Ask => ({
  title: `Ask about ${hold.asked}`,
  about: [["Asking about", hold.asked[0]!.toUpperCase() + hold.asked.slice(1)]],
  question: hold.question,
});

export const askAnything: Ask = { title: "Ask a question", about: [], question: "" };

/** What they typed and nothing else, with no food chosen. */
export const askWords = (found: Found): Ask => ({ ...askAnything, question: found.typed });

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);

/** The search box, while it's on the page. Every way into Ask starts from what's in it. */
export interface Box {
  typed: () => string;
  /** The address keeps up with typing a moment behind. This brings it up to date. */
  settle: () => void;
}
export const BoxContext = createContext<{ current: Box | null }>({ current: null });
