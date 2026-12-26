import { createContext, useContext } from "react";
import type { Bread } from "./data";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
}

export const AskContext = createContext<(ask: Ask) => void>(() => undefined);
export const useAsk = () => useContext(AskContext);

export const askAbout = (b: Bread, question = "We’d like to order this for our kitchen. How do you pack it for wholesale, and which days can you deliver?"): Ask => ({
  title: `Ask about ${b.name}`,
  about: [
    ["Bread", b.name],
    ["Listed as", b.pack],
  ],
  question,
});

export const ASK_WHOLESALE: Ask = {
  title: "Ask about wholesale",
  about: [["About", "Buying bread for our business"]],
  question: "We’d like to start ordering. What’s the minimum, which days do you deliver, and how do we set up an account?",
};
