import { createContext, useContext } from "react";
import { fold } from "../../kit/search";
import { CAB, ITEMS, type Cut, type Item } from "./data";
import type { Island } from "./island";

export interface Ask {
  title: string;
  /** What the question is about, or null when the buyer hasn't said yet. */
  item: string | null;
}

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);

/** `word` is what they searched for, when it isn't in the name they picked. "Pauls, milk" says more than "Pauls". */
export function askAbout(item: Item, word = ""): Ask {
  const name = item.kind === "cut" ? `${item.name}, ${CAB}` : item.name;
  return { title: `Ask about ${item.kind === "cut" ? item.said : item.name}`, item: word ? `${name}, ${word}` : name };
}
export const askTyped = (typed: string): Ask => ({ title: "Ask sales", item: typed });
export const ASK_ANYTHING: Ask = { title: "Ask sales", item: null };

/** The cut or brand a line starts with, whether it was picked or typed. */
function pickedIn(line: string): Item | undefined {
  const asked = ` ${fold(line)} `;
  return ITEMS.find((item) => asked.startsWith(` ${fold(item.name)} `) || (item.kind === "cut" && asked.startsWith(` ${fold(item.name)}s `)));
}

/** The question each thing calls for, with the island in it once we know which one. */
export function questionFor(line: string, island: Island | null): string {
  if (!line.trim()) return "";
  const on = island ? ` on ${island}` : "";
  const item = pickedIn(line);
  if (item?.kind === "brand") return `Which ${item.name} products do you have${on}, in what pack sizes, and at what price?`;
  const more = (item as Cut | undefined)?.choice;
  return `Is this available${on} now? What’s the price, and which pack sizes?${more ? ` ${more}` : ""}`;
}

/** What the buyer has written so far. Kept above the form, so going back from the preview loses nothing. */
export interface Draft {
  item: string;
  /** Null until they change it. Until then the question follows the item and the island. */
  text: string | null;
  business: string;
  reply: string;
}

/** Who is asking, so a buyer with three questions types it once. Gone when the page is, and never stored. */
let who = { business: "", reply: "" };
export const rememberWho = ({ business, reply }: Draft) => void (who = { business, reply });
export const draftOf = (ask: Ask): Draft => ({ item: ask.item ?? "", text: null, ...who });
