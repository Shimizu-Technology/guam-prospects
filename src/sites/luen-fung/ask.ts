import { createContext, useContext } from "react";
import { PRODUCE } from "./facts";
import type { Line } from "./find";
import { readPack, soldBy, spellOut } from "./plain";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
  /** A plain question to offer under the box. It's only added if they tap it. */
  suggest: string;
  /** The line they tapped. */
  item?: Line;
  /** Where it goes, if not to the main office. */
  to?: string;
}

export const AskContext = createContext<(ask: Ask) => void>(() => undefined);
export const useAsk = () => useContext(AskContext);

/** What a line says about itself, for the message. One that only came close to what they typed says so. */
function itemRows(item: Line, closest: boolean): [string, string][] {
  const plain = spellOut(item.description);
  const pack = readPack(item);
  const rows: [string, string][] = [[closest ? "Closest item listed" : "Item", item.description]];
  if (plain) rows.push([plain === "New Zealand" ? "From" : "That is", plain]);
  rows.push(["Pack size", pack && pack.toUpperCase() !== item.packSize ? `${item.packSize} (${pack})` : item.packSize]);
  rows.push(["Sold", soldBy(item.uom).says]);
  rows.push(item.brand ? ["Brand, no.", `${item.brand} · ${item.itemNumber}`] : ["Item number", item.itemNumber]);
  return rows;
}

/** What was typed is the question, exactly, and nothing typed is an empty box. The plain one is there to add with a tap. */
const asking = (typed: string, plain: string): Pick<Ask, "question" | "suggest"> => ({ question: typed.trim(), suggest: plain });

/** About one line. */
export const askAbout = (item: Line, typed = "", closest = false): Ask => ({
  title: "Ask about this item",
  about: itemRows(item, closest),
  item,
  ...asking(typed, `Do you have this in stock, and what is the price ${soldBy(item.uom).price}?`),
});

/** What was typed, with no item beside it. `to` is the desk it's for, where they publish one. */
export const askUs = (typed: string, to?: string): Ask => ({ title: "Ask a question", about: [], ...asking(typed, typed.trim() ? "What can you tell me about this?" : ""), to });

/** About the chilled produce, which the list leaves out. It goes to their produce address. */
export const askProduce = (typed: string): Ask => ({
  title: "Ask about fruit and vegetables",
  about: [["About", "Chilled fruits and vegetables"]],
  ...asking(typed, "Which chilled fruits and vegetables do you have, and how are they packed?"),
  to: PRODUCE,
});
