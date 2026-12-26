import { createContext, useContext } from "react";
import type { Bread } from "./data";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
  /** A question they can add with one tap, when the box opens with what they typed. */
  suggest?: string;
}

export const AskContext = createContext<(ask: Ask) => void>(() => undefined);
export const useAsk = () => useContext(AskContext);

const NOT_BREAD = new Set(["crumbs", "sweet", "pies"]);

/**
 * One bread: its row, and one plain question about it. When they typed something, that's the question, and ours is only offered.
 * A bread from "These come closest" says so, because the words beside it may ask for something else.
 */
export const askAbout = (b: Bread, typed?: string, closest = false): Ask => {
  const plain = `${b.pack.startsWith("Ask") ? "How is this packed" : "Is this in stock"}, and what’s the wholesale price?`;
  return {
    title: `Ask about ${b.name}`,
    about: [
      [closest ? "Closest item listed" : NOT_BREAD.has(b.group) ? "Item" : "Bread", b.name],
      ["Listed as", b.pack],
    ],
    question: typed ?? plain,
    suggest: typed ? plain : undefined,
  };
};

/** The whole search as a question. Nothing was tapped, so no bread is named for them. */
export const askSearch = (typed: string): Ask => ({
  title: "Ask a question",
  about: [],
  question: typed,
  suggest: "What does this cost wholesale, and is it in stock?",
});

export const ASK_WHOLESALE: Ask = {
  title: "Ask about wholesale",
  about: [["About", "Buying bread for our business"]],
  question: "We’d like to start ordering. What’s the minimum, which days do you deliver, and how do we set up an account?",
};
