import { createContext, useContext } from "react";
import { CAB, type Item } from "./data";

export interface Ask {
  title: string;
  /** What the question is about, or null when the buyer hasn't said yet. */
  item: string | null;
  question: string;
}

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);

const USUAL = "What’s the price, and which pack sizes are available?";

export function askAbout(item: Item): Ask {
  return item.kind === "cut"
    ? { title: `Ask about ${item.said}`, item: `${item.name}, ${CAB}`, question: USUAL }
    : { title: `Ask about ${item.name}`, item: item.name, question: USUAL };
}
export const askTyped = (typed: string): Ask => ({ title: "Ask sales", item: typed, question: "Do you carry this? If so, what’s the price, and which pack sizes are available?" });
export const ASK_ANYTHING: Ask = { title: "Ask sales", item: null, question: "" };
