import { createContext, useContext } from "react";
import type { Bread } from "./data";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
  /** Our plain question. The sheet offers it, and takes it out along with the bread it asks about. */
  suggest?: string;
  /** The question is what they typed, so Remove never takes it out, even when it matches ours. */
  typed?: boolean;
  /** The bread they tapped. */
  bread?: Bread;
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
    suggest: plain,
    typed: !!typed,
    bread: b,
  };
};

/** The whole search as a question. Nothing was tapped, so no bread is named for them. */
export const askSearch = (typed: string): Ask => ({
  title: "Ask a question",
  about: [],
  question: typed,
  typed: true,
  suggest: "What does this cost wholesale, and is it in stock?",
});

/** What new wholesale customers need to know first, and the page doesn't say. */
export const WHOLESALE_QUESTIONS = ["What’s the smallest order?", "Which days do you deliver?", "How do we set up a wholesale account?"];

/** An empty box, or one of the questions above once it's tapped. */
export const askWholesale = (question = ""): Ask => ({
  title: "Ask about wholesale",
  about: [],
  question,
  suggest: question || "What’s the smallest order, and which days do you deliver?",
});
