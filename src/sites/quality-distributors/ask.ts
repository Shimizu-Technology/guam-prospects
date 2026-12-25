import { createContext, useContext } from "react";
import { SOURCE, holdOf, many, said, type Food, type Hold } from "./data";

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
          ["Listed from", SOURCE],
        ],
        question: `${many(food.name) ? "Are" : "Is"} ${said(food.name)} in this week? Please send what you have, the case size and the price.`,
      };

export const askHold = (hold: Hold): Ask => ({
  title: `Ask about ${hold.asked}`,
  about: [["Asking about", hold.asked[0]!.toUpperCase() + hold.asked.slice(1)], ...(hold.id === "paper" ? [] : ([["Listed from", SOURCE]] as [string, string][]))],
  question: hold.question,
});

export const askWords = (words: string): Ask => ({
  title: `Ask about ${words}`,
  about: [["Asking about", words]],
  question: `Do you have ${words} this week? Please send what you have, the case size and the price.`,
});

export const askAnything: Ask = {
  title: "Ask us a question",
  about: [["Asking about", "This week’s goods"]],
  question: "",
};

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);
