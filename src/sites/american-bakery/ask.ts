import { createContext, useContext } from "react";
import type { Bread } from "./data";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
}

export const AskContext = createContext<(ask: Ask) => void>(() => undefined);
export const useAsk = () => useContext(AskContext);

export const askAbout = (b: Bread): Ask => ({
  title: `Ask about ${b.name}`,
  about: [
    ["Bread", b.name],
    ["Listed as", b.pack],
  ],
  question: "We’d like to order this for our kitchen. How do you pack it for wholesale, and which days can you deliver?",
});

/** For something typed in the search that isn't in the list. */
export const askFor = (what: string, baked = false): Ask => ({
  title: `Ask about ${what}`,
  about: [["About", `${what}, not in the online list`]],
  question: baked
    ? `We’d like to order ${what}. How do you pack it for wholesale, and which days can you deliver?`
    : `Do you bake ${what.replace(/[“”]/g, "")}? If you do, how is it packed, and which days can you deliver?`,
});

export const ASK_WHOLESALE: Ask = {
  title: "Ask about wholesale",
  about: [["About", "Buying bread for our business"]],
  question: "We’d like to start ordering. What’s the minimum, which days do you deliver, and how do we set up an account?",
};
