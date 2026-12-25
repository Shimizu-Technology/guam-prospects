import { createContext, useContext } from "react";
import type { Product } from "./hours";

export type Island = "guam" | "cnmi";

export interface Ask {
  title: string;
  about: [label: string, value: string][];
  question: string;
  /** Set when the visitor has already said which office they want. */
  island?: Island;
}

export const AskContext = createContext<(ask: Ask) => void>(() => undefined);
export const useAsk = () => useContext(AskContext);

export const fullName = (p: Product): string => (p.brand && p.brand !== p.name ? `${p.brand} ${p.name}` : p.name);

const FRESH: Record<string, string> = {
  fish: "Which fish do you have right now, how is it cut, and what does a case weigh?",
  poultry: "Which poultry do you have right now, in what cuts, and what does a case weigh?",
  "us-beef": "Which cuts of US beef do you have right now, and what does a case weigh?",
};

export function askAbout(p: Product): Ask {
  const about: [string, string][] = [["Product", fullName(p)]];
  if (p.kinds) about.push(["Listed as", p.kinds.join(", ")]);
  if (p.pack) about.push(["Pack", p.pack]);
  return { title: `Ask about ${p.name === "US beef" ? "US beef" : p.brand ? fullName(p) : p.name.toLowerCase()}`, about, question: FRESH[p.id] ?? "Is this in right now? What sizes and case packs can I get?" };
}

export function askBrand(brand: string): Ask {
  return { title: `Ask about ${brand}`, about: [["Brand", brand]], question: `Which ${brand} products do you have right now, and in what case packs?` };
}

export function askFor(words: string): Ask {
  return { title: `Ask about “${words}”`, about: [["Looking for", words]], question: "Do you carry this, or something close to it?" };
}
