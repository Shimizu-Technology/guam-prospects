import { createContext, useContext } from "react";
import { fold } from "../../kit/search";
import { SOURCE_NOTE, holdOf, many, said, type Food, type Hold } from "./data";
import { unsaid, type Found } from "./search";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
  /** For the buyer to read beside the form. It isn't part of the message. */
  note?: string;
}

const PERSON = /\b(?:i|im|id|ive|we|were|weve|you|u|me|us|need|want|looking|please|pls)\b/;
/** Their words, exactly. A few words that ask for nothing yet get one line under them, the same whatever they are. */
function theirs({ typed, sentence }: Found): string {
  const whole = sentence || typed.includes("?") || typed.split(" ").length > 8 || PERSON.test(fold(typed));
  return whole ? typed : `${typed}\nCan you help with this?`;
}

/**
 * One food. It always has a row of its own. When the row says everything the buyer typed, the question is a short
 * one about this week. When any word is left over, what they typed is the question, exactly as they typed it.
 */
export function askFood(food: Food, found?: Found): Ask {
  const { left, amount } = unsaid(food, found);
  if (food.hold === "paper") return left || amount ? askWords(found!) : askHold(holdOf("paper"));
  return {
    title: `Ask about ${said(food.name)}`,
    about: [["Asking about", food.name], ...(amount && !left ? ([["Quantity", amount]] as [string, string][]) : [])],
    question: left ? theirs(found!) : `${many(food.name) ? "Are" : "Is"} ${said(food.name)} in this week? Please send what you have, the case size and the price.`,
    note: SOURCE_NOTE,
  };
}

export const askHold = (hold: Hold): Ask => ({
  title: `Ask about ${hold.asked}`,
  about: [["Asking about", hold.asked[0]!.toUpperCase() + hold.asked.slice(1)]],
  question: hold.question,
});

export const askAnything: Ask = { title: "Ask a question", about: [], question: "" };

/** What they typed, with no food chosen. */
export const askWords = (found: Found): Ask => ({ ...askAnything, question: theirs(found) });

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);
