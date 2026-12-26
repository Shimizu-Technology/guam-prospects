import { createContext, useContext } from "react";
import { readPack, soldBy, spellOut } from "./plain";
import type { CatalogItem } from "./sort";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
}

export const AskContext = createContext<(ask: Ask) => void>(() => undefined);
export const useAsk = () => useContext(AskContext);

export function askAbout(item: CatalogItem): Ask {
  const plain = spellOut(item.description);
  const pack = readPack(item);
  const about: [string, string][] = [["Item", item.description]];
  if (plain) about.push([plain === "New Zealand" ? "From" : "That is", plain]);
  about.push(["Pack size", pack && pack.toUpperCase() !== item.packSize ? `${item.packSize} (${pack})` : item.packSize]);
  about.push(item.brand ? ["Brand, no.", `${item.brand} · ${item.itemNumber}`] : ["Item number", item.itemNumber]);
  const unit = soldBy(item.uom);
  return {
    title: "Ask about this item",
    about,
    question: `Do you have this in stock, and what is the price per ${unit === "each" ? "piece" : unit}?`,
  };
}

export const askIfCarried = (typed: string): Ask => ({
  title: "Do you carry it?",
  about: [["Looking for", typed]],
  question: `I didn’t find “${typed}” on your product list. Do you carry it, or something close?`,
});

export const ASK_PRODUCE: Ask = {
  title: "Ask about fruit and vegetables",
  about: [["About", "Chilled fruits and vegetables"]],
  question: "Which chilled fruits and vegetables do you have, and how are they packed?",
};
