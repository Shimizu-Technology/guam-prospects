import { createContext, useContext } from "react";
import { fold } from "../../kit/search";
import { account, asTyped } from "./account";
import { layerById, type Product } from "./data";

export interface Ask {
  title: string;
  about: [label: string, value: string][];
  question: string;
}

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);

/** The title for anything sent in their own words. */
export const QUESTION = "Ask a question";
/** Their text is the message. Nothing of ours goes around it. */
export const askThis = (typed: string, about: Ask["about"] = []): Ask => ({ title: QUESTION, about, question: asTyped(typed) });

/** One item, with whatever they typed to find it. Their text is the message as soon as the rows don't cover all of it. */
export function askProduct(p: Product, typed = ""): Ask {
  const kind = layerById[p.layer].name;
  const { left, amount } = account(typed, [p.name, p.brand, kind], p.pack);
  const about: Ask["about"] = [
    ["Item", p.name],
    ["Brand", p.brand],
    ["Kind", kind],
    ["Size", p.pack || "Ask for sizes"],
  ];
  if (left.length === 0 && amount) about.push(["Quantity", amount]);
  const usual = p.pack ? "What’s the price, and do you have it now?" : "What sizes does this come in, how many to a case, and what’s the price?";
  return { title: `Ask about ${p.name}`, about, question: left.length > 0 ? asTyped(typed) : usual };
}

export function askPartner(name: string, typed = ""): Ask {
  return {
    title: `Ask about ${name}`,
    about: [["Brand", name]],
    question: account(typed, [name]).left.length > 0 ? asTyped(typed) : `Which ${name} items do you carry, and what sizes do they come in?`,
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

/** `typed` is what they searched for to get here. */
export function askMaker(maker: string, label: Need, typed = ""): Ask {
  const need = NEEDS.find((n) => n.label === label) ?? NEEDS[0]!;
  const other = maker === ANOTHER;
  const about: Ask["about"] = [["Maker", other ? "Not one of the six listed" : maker], ["Need", need.label]];
  if (account(typed, [maker, need.label]).left.length > 0) return { title: other ? QUESTION : `Ask about ${maker}`, about, question: asTyped(typed) };
  let { question } = need;
  if (other) question = `The machine ${need.label === "Quote" ? "I need" : "I have"} is …. ${need.label === "Quote" ? "Can you get it, and what does it cost?" : question}`;
  return { title: need.title(maker), about, question };
}
