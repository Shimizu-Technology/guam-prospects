import { createContext, useContext } from "react";
import { fold } from "../../kit/search";
import { onlyNames } from "./account";
import { layerById, type Product } from "./data";

/** A box of its own beside the question. Left empty, it isn't in the message. */
export interface Field {
  label: string;
  required?: boolean;
}

export interface Ask {
  title: string;
  about: [label: string, value: string][];
  /** Their text as they typed it, one whole question of ours, or nothing. */
  question: string;
  fields?: Field[];
  /** What to write, said beside the box and never in it. */
  hint?: string;
  /** A name they've already typed. It never replaces one they gave with a question. */
  business?: string;
}

/** Outside their words, so it's plain what the note is and that the rest is theirs. */
export const LABEL = "Question from the website:";

/** The message as the business would get it. */
export function messageFor({ about, fields = [] }: Ask, said: { question: string; values?: Record<string, string>; from?: string }): string {
  const rows = [...about, ...fields.map(({ label }) => [label, said.values?.[label]?.trim() ?? ""] as const).filter(([, value]) => value)];
  return [...rows.map(([label, value]) => `${label}: ${value}`), "", LABEL, said.question, "", said.from ?? ""].join("\n").trim();
}

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);

/** The title for anything sent in their own words. */
export const QUESTION = "Ask a question";
/** What they typed is the message, to the letter. */
export const askThis = (typed: string): Ask => ({ title: QUESTION, about: [], question: typed });

/** One item, with whatever they typed to find it. Only a search for the item's own name starts with our question. */
export function askProduct(p: Product, typed = ""): Ask {
  const usual = p.pack ? "What’s the price, and do you have it now?" : "What sizes does this come in, how many to a case, and what’s the price?";
  return {
    title: `Ask about ${p.name}`,
    about: [["Item", p.name], ["Brand", p.brand], ["Kind", layerById[p.layer].name], ...(p.pack ? [["Size", p.pack] as [string, string]] : [])],
    question: onlyNames(typed, [p.name, p.brand]) ? usual : typed,
  };
}

export const askPartner = (name: string): Ask => ({ title: `Ask about ${name}`, about: [["Brand", name]], question: `Which ${name} items do you carry, and what sizes do they come in?` });

export const makerId = (name: string) => fold(name).replace(/ /g, "-");

export type Need = "Quote" | "Service" | "Parts";

/** A maker that isn't one of the six. */
export const ANOTHER = "another machine";

/** The three request types on the business's own machines form. */
export const NEEDS: { label: Need; row: string; title: (maker: string) => string; question: string; hint?: string }[] = [
  { label: "Quote", row: "Ask for a quote", title: (m) => `Ask for a quote on ${m}`, question: "Which models can you get, and what do they cost?" },
  { label: "Service", row: "Ask for service", title: (m) => (m === ANOTHER ? "Ask about service for another machine" : `Ask about ${m} service`), question: "", hint: "Say what it’s doing. You can send a photo later." },
  { label: "Parts", row: "Ask for parts", title: (m) => (m === ANOTHER ? "Ask about parts for another machine" : `Ask about ${m} parts`), question: "", hint: "Say which part. You can send a photo later." },
];

/** `typed` is what they searched for to get here. There's no need on the message until they tap one. */
export function askMaker(maker: string, label?: Need, typed = ""): Ask {
  const need = NEEDS.find((n) => n.label === label);
  const other = maker === ANOTHER;
  const about: Ask["about"] = [["Maker", other ? "Not one of the six listed" : maker], ...(need ? [["Need", need.label] as [string, string]] : [])];
  const field: Field = other ? { label: "Machine", required: !typed } : { label: "Model" };
  if (typed || !need) return { title: other ? QUESTION : `Ask about ${maker}`, about, fields: [field], question: typed };
  return {
    title: need.title(maker),
    about,
    fields: other || need.label !== "Quote" ? [field] : [],
    hint: need.hint,
    question: other && need.label === "Quote" ? "Can you get this machine, and what does it cost?" : need.question,
  };
}
