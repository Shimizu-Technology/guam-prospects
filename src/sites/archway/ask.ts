import { createContext, useContext } from "react";
import { layerById, type Product } from "./data";

export interface Ask {
  title: string;
  about: [label: string, value: string][];
  question: string;
}

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);

export function askProduct(p: Product): Ask {
  return {
    title: `Ask about ${p.name}`,
    about: [
      ["Item", p.name],
      ["Brand", p.brand],
      ["Kind", layerById[p.layer].name],
      ["Size", p.pack || "Not listed yet"],
    ],
    question: p.pack
      ? "What’s the price, and do you have it now?"
      : "What sizes does this come in, how many to a case, and what’s the price?",
  };
}
