import { createContext, useContext } from "react";
import { holdOf, many, said, type Food, type Hold } from "./data";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
}

export const askFood = (food: Food): Ask =>
  food.hold === "paper"
    ? askHold(holdOf("paper"))
    : {
        title: `Ask about ${said(food.name)}`,
        about: [
          ["Asking about", food.name],
          ["Kept", holdOf(food.hold).name],
        ],
        question: `${many(food.name) ? "Are" : "Is"} ${said(food.name)} in this week? Please send what you have, the case size and the price.`,
      };

export const askHold = (hold: Hold): Ask => ({
  title: `Ask about ${hold.asked}`,
  about: [["Asking about", hold.asked[0]!.toUpperCase() + hold.asked.slice(1)]],
  question: hold.question,
});

export const askWords = (words: string, hold?: Hold): Ask => ({
  title: `Ask about ${words}`,
  about: [["Asking about", words], ...(hold ? ([["Kept", hold.name]] as [string, string][]) : [])],
  question: `Do you have ${words} this week? Please send what you have, the case size and the price.`,
});

export const askAnything: Ask = {
  title: "Ask us a question",
  about: [["Asking about", "This week’s goods"]],
  question: "",
};

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);
