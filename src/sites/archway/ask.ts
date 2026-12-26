import { createContext, useContext } from "react";
import { fold } from "../../kit/search";
import { layerById, type Product } from "./data";

export interface Ask {
  title: string;
  about: [label: string, value: string][];
  question: string;
}

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);

/** One item. `want` is what they searched for, when that says more than the item's name does. */
export function askProduct(p: Product, want?: string, close = false): Ask {
  const ask: Ask = {
    title: `Ask about ${p.name}`,
    about: [
      ["Item", p.name],
      ["Brand", p.brand],
      ["Kind", layerById[p.layer].name],
      ["Size", p.pack || "Ask for sizes"],
    ],
    question: p.pack
      ? "What’s the price, and do you have it now?"
      : "What sizes does this come in, how many to a case, and what’s the price?",
  };
  if (!want) return ask;
  ask.about.push(["Looking for", want]);
  ask.question = `I’m looking for ${want}. ${close ? "Is this close, and what’s the price?" : ask.question}`;
  return ask;
}

/** Their words, and one whole sentence about them. */
export const askTo = (title: string, looking: string, question: string): Ask => ({ title, about: [["Looking for", looking]], question });

export function askPartner(name: string): Ask {
  return {
    title: `Ask about ${name}`,
    about: [["Brand", name]],
    question: `Which ${name} items do you carry, and what sizes do they come in?`,
  };
}

export const makerId = (name: string) => fold(name).replace(/ /g, "-");

export type Need = "Quote" | "Service" | "Parts";

/** A maker that isn't one of the six. */
export const ANOTHER = "another machine";

/** The three request types on the business's own machines form. */
export const NEEDS: { label: Need; row: string; title: (maker: string) => string; question: string }[] = [
  { label: "Quote", row: "Ask for a quote", title: (m) => `Ask for a quote on ${m}`, question: "Which models can you get, and what do they cost?" },
  { label: "Service", row: "Ask for service", title: (m) => (m === ANOTHER ? "Ask about service for another machine" : `Ask about ${m} service`), question: "I can send a photo of the machine. The model is … and here’s what it’s doing: " },
  { label: "Parts", row: "Ask for parts", title: (m) => (m === ANOTHER ? "Ask about parts for another machine" : `Ask about ${m} parts`), question: "I can send a photo of the machine. The model is … and the part I need is … " },
];

/** `looking` is what they typed to get here. */
export function askMaker(maker: string, label: Need, looking = ""): Ask {
  const need = NEEDS.find((n) => n.label === label) ?? NEEDS[0]!;
  const other = maker === ANOTHER;
  const about: Ask["about"] = [["Maker", other ? "Not one of the six listed" : maker], ["Need", need.label]];
  if (looking) about.push(["Looking for", looking]);
  let { question } = need;
  if (other) question = `The machine ${need.label === "Quote" ? "I need" : "I have"} is ${looking || "…"}. ${need.label === "Quote" ? "Can you get it, and what does it cost?" : question}`;
  return { title: need.title(maker), about, question };
}
