import { createContext, useContext } from "react";
import type { Good, Hold } from "./data";
import { holdOf } from "./data";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
}

export const askGood = (good: Good): Ask => ({
  title: `Ask about ${good.name.toLowerCase()}`,
  about: [
    ["Asking about", good.name],
    ["Hold", holdOf(good.hold).name],
  ],
  question:
    good.hold === "paper"
      ? holdOf("paper").question
      : `Is ${good.name.toLowerCase()} in this week? Please send what you have, the case size and the price.`,
});

export const askHold = (hold: Hold): Ask => ({
  title: `Ask about ${hold.asked}`,
  about: [["Asking about", hold.asked[0]!.toUpperCase() + hold.asked.slice(1)]],
  question: hold.question,
});

export const askWords = (words: string, hold?: Hold): Ask => ({
  title: `Ask about ${words}`,
  about: [["Asking about", words], ...(hold ? ([["Hold", hold.name]] as [string, string][]) : [])],
  question: `Do you have ${words} this week? Please send what you have, the case size and the price.`,
});

export const askAnything: Ask = {
  title: "Ask us a question",
  about: [["Asking about", "This week’s goods"]],
  question: "",
};

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);
