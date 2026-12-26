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

/** What they typed, when it says more than the name of the item they picked. */
export interface Want {
  /** Whole sentences: theirs if they wrote one, ours only around a plain name. */
  line: string;
  /** What is still worth asking: everything, all but the price, whether this one fits, or nothing. */
  then: "all" | "size" | "fit" | "nothing";
}

/** One item, with everything they asked carried along. `close` when it isn't quite what they asked for. */
export function askProduct(p: Product, want?: Want, close = false): Ask {
  const usual = p.pack ? "What’s the price, and do you have it now?" : "What sizes does this come in, how many to a case, and what’s the price?";
  const then = {
    all: close ? "Is this close, and what’s the price?" : usual,
    size: close ? "Is this close?" : p.pack ? "Do you have it now?" : "What sizes does this come in, and how many to a case?",
    fit: "Does this one fit, and what’s the price?",
    nothing: "",
  };
  return {
    title: `Ask about ${p.name}`,
    about: [
      ["Item", p.name],
      ["Brand", p.brand],
      ["Kind", layerById[p.layer].name],
      ["Size", p.pack || "Ask for sizes"],
    ],
    question: want ? `${want.line} ${then[want.then]}`.trim() : usual,
  };
}

/** The title for anything sent in their own words. */
export const QUESTION = "Ask a question";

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

/** `said` is what they typed to get here, as a sentence. It asked for this `need` unless they've since picked another. */
export function askMaker(maker: string, label: Need, said = "", same = true): Ask {
  const need = NEEDS.find((n) => n.label === label) ?? NEEDS[0]!;
  const other = maker === ANOTHER;
  const about: Ask["about"] = [["Maker", other ? "Not one of the six listed" : maker], ["Need", need.label]];
  let { question } = need;
  if (other) question = `The machine ${need.label === "Quote" ? "I need" : "I have"} is …. ${need.label === "Quote" ? "Can you get it, and what does it cost?" : question}`;
  if (said) question = `${said} ${same ? afterwards(need.label, said) : need.question}`;
  return { title: need.title(maker), about, question };
}

/** What a technician or a quote still needs once they've said it in their own words. */
export function afterwards(need: Need, said: string, make = "The model is … "): string {
  const asked = said.endsWith("?");
  if (need === "Quote") return asked ? make : `Can you get it, and what does it cost? ${make}`;
  if (need === "Parts") return asked ? make : `Can you get it? ${make}`;
  return asked || /\b(?:need|want|looking for) (?:some|any)?(?:one|body)\b/i.test(said) ? make : `Can you service it? ${make}`;
}
