import { createContext, useContext } from "react";
import type { Bread } from "./data";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
}

export const AskContext = createContext<(ask: Ask) => void>(() => undefined);
export const useAsk = () => useContext(AskContext);

const NOT_BREAD = new Set(["crumbs", "sweet", "pies"]);

/** One bread: its row, and one plain question about it. Or their own words, when they typed more than its name. */
export const askAbout = (b: Bread, question = `${b.pack.startsWith("Ask") ? "How is this packed" : "Is this in stock"}, and what’s the wholesale price?`): Ask => ({
  title: `Ask about ${b.name}`,
  about: [
    [NOT_BREAD.has(b.group) ? "Item" : "Bread", b.name],
    ["Listed as", b.pack],
  ],
  question,
});

export const ASK_WHOLESALE: Ask = {
  title: "Ask about wholesale",
  about: [["About", "Buying bread for our business"]],
  question: "We’d like to start ordering. What’s the minimum, which days do you deliver, and how do we set up an account?",
};
