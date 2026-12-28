import { createContext, useContext } from "react";
import { fold } from "../../kit/search";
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
  /** A plain question of ours they can add with one tap. It's never added for them. */
  suggest?: string;
  /** Our plain question, wherever it is now: in the box or under it. It's about the item, so it leaves with the item. */
  ours?: string;
  fields?: Field[];
  /** What to write, said beside the box and never in it. */
  hint?: string;
  /** The item it's about. */
  item?: Product;
  /** The same message with another need, or none. The sheet lets them change it. */
  need?: Need;
  withNeed?: (need?: Need) => Ask;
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

/** The same, as a row on the list with their words on it. */
export const askOwn = (typed: string) => ({ title: `“${typed}”`, action: "Ask us about this", ask: askThis(typed) });

/** The box opens with exactly what they typed, and offers our plain question under it. Only when they typed nothing is ours in the box. */
export const opening = (typed: string, usual: string): Pick<Ask, "question" | "suggest" | "ours"> => ({ ...(typed ? { question: typed, suggest: usual || undefined } : { question: usual }), ours: usual || undefined });

/** What the item's page warns of goes with it. */
const warned = ({ warns: { lists, facility, askMilk } }: Product): Ask["about"] => [
  ...(lists ? [["Supplier lists", lists] as [string, string]] : []),
  ...(facility ? [["Facility", `Processes ${facility}`] as [string, string]] : []),
  ...(askMilk ? [["Milk", "Its page doesn’t list ingredients"] as [string, string]] : []),
];

/** `closest` when it isn't quite what they typed, so the row and their words don't contradict each other. */
export const askProduct = (p: Product, typed = "", closest = false): Ask => ({
  title: `Ask about ${p.name}`,
  item: p,
  about: [[closest ? "Closest item listed" : "Item", p.name], ["Brand", p.brand], ["Kind", layerById[p.layer].name], ...(p.pack ? [["Size", p.pack] as [string, string]] : []), ...warned(p)],
  ...opening(typed, p.pack ? "What’s the price, and do you have it now?" : "What sizes does this come in, how many to a case, and what’s the price?"),
});

export const askPartner = (name: string, typed = ""): Ask => ({ title: `Ask about ${name}`, about: [["Brand", name]], ...opening(typed, `Which ${name} items do you carry, and what sizes do they come in?`) });

export const makerId = (name: string) => fold(name).replace(/ /g, "-");

export type Need = "Quote" | "Service" | "Parts";

/** A maker that isn't one of the six. */
export const ANOTHER = "another machine";

/** The three request types on the business's own machines form. */
export const NEEDS: { label: Need; row: string; title: (maker: string) => string; question: string; hint?: string }[] = [
  { label: "Quote", row: "Ask for a quote", title: (m) => `Ask for a quote on ${m}`, question: "Which models can you get, and what do they cost?" },
  { label: "Service", row: "Ask for service", title: (m) => (m === ANOTHER ? "Ask about service for another machine" : `Ask about ${m} service`), question: "", hint: "Say what it’s doing. Have a photo of the machine ready." },
  { label: "Parts", row: "Ask for parts", title: (m) => (m === ANOTHER ? "Ask about parts for another machine" : `Ask about ${m} parts`), question: "", hint: "Say which part. Have a photo of the machine ready." },
];

/** `typed` is what they searched for to get here. There's no need on the message until they tap one. */
export function askMaker(maker: string, label?: Need, typed = ""): Ask {
  const need = NEEDS.find((n) => n.label === label);
  const other = maker === ANOTHER;
  const about: Ask["about"] = [["Maker", other ? "Not one of the six listed" : maker], ...(need ? [["Need", need.label] as [string, string]] : [])];
  const quote = need?.label === "Quote";
  const field: Field = other ? { label: "Machine", required: !typed } : { label: "Model" };
  return {
    title: need ? need.title(maker) : other ? QUESTION : `Ask about ${maker}`,
    about,
    fields: quote && !other ? [] : [field],
    hint: need?.hint,
    need: label,
    withNeed: (next) => askMaker(maker, next, typed),
    ...opening(typed, other && quote ? "Can you get this machine, and what does it cost?" : (need?.question ?? "")),
  };
}

/** The title for an item they asked what's in. Its row has what its own page says. */
export const ASKED = "You asked about";
