import { createContext, useContext } from "react";
import { SOURCE, holdOf, many, said, type Food, type Hold } from "./data";
import type { Found } from "./search";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
}

const SEND = "Please send what you have, the case size and the price.";
const plainly = (text: string) => text.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/s\b/g, "").replace(/\s+/g, " ").trim();

/** One food. When a search led here, the buyer's own words go with it. */
export function askFood(food: Food, found?: Found): Ask {
  const title = `Ask about ${said(food.name)}`;
  const isIn = `${many(food.name) ? "are" : "is"} ${said(food.name)} in`;
  const rows: [string, string][] = [["Asking about", food.name], ["Listed from", SOURCE]];
  // "Chicken" adds nothing to "Chicken wings", but "prawns" and "shrimp 16/20" say what they're after.
  const known = plainly(food.name).split(" ");
  const extra = found && found.kind !== "start" && !found.read && (found.kind === "closest" || !plainly(found.words).split(" ").every((word) => known.includes(word)));
  if (food.hold === "paper") return extra ? askWords(found.words) : askHold(holdOf("paper"));
  if (!found || !extra) return { title, about: rows, question: `${isIn[0]!.toUpperCase()}${isIn.slice(1)} this week? ${SEND}` };
  return {
    title,
    about: [["Looking for", found.words], ...rows],
    question:
      found.kind === "closest"
        ? `Do you have ${found.words} this week? If not, ${isIn}? ${SEND}`
        : `${isIn[0]!.toUpperCase()}${isIn.slice(1)} this week? We’re looking for “${found.words}”. ${SEND}`,
  };
}

export const askHold = (hold: Hold): Ask => ({
  title: `Ask about ${hold.asked}`,
  about: [["Asking about", hold.asked[0]!.toUpperCase() + hold.asked.slice(1)], ...(hold.id === "paper" ? [] : ([["Listed from", SOURCE]] as [string, string][]))],
  question: hold.question,
});

/** Something typed that we have no order for. */
export const askWords = (words: string): Ask => ({
  title: `Ask about ${words}`,
  about: [["Asking about", words]],
  question: `Do you have ${words} this week? ${SEND}`,
});

export const askAnything: Ask = {
  title: "Ask us a question",
  about: [["Asking about", "This week’s goods"]],
  question: "",
};

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);
