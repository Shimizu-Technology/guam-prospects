import { createContext, useContext } from "react";
import { PRODUCE } from "./facts";
import { answers, asksForClaim, type Found, type Line } from "./find";
import { readPack, soldBy, spellOut } from "./plain";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
  /** Where it goes, if not to the main office. */
  to?: string;
}

export const AskContext = createContext<(ask: Ask) => void>(() => undefined);
export const useAsk = () => useContext(AskContext);

/** What a line says about itself, for the message. */
function itemRows(item: Line): [string, string][] {
  const plain = spellOut(item.description);
  const pack = readPack(item);
  const rows: [string, string][] = [["Item", item.description]];
  if (plain) rows.push([plain === "New Zealand" ? "From" : "That is", plain]);
  rows.push(["Pack size", pack && pack.toUpperCase() !== item.packSize ? `${item.packSize} (${pack})` : item.packSize]);
  rows.push(["Sold", soldBy(item.uom).says]);
  rows.push(item.brand ? ["Brand, no.", `${item.brand} · ${item.itemNumber}`] : ["Item number", item.itemNumber]);
  return rows;
}

const flat = (s: string) => ` ${s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

/**
 * About one line. If the line answers everything that was typed, the message is short. If anything typed is
 * left over, the message is what they typed.
 */
export function askAbout(item: Line, typed = "", answer?: Found, all: Line[] = []): Ask {
  const about = itemRows(item);
  const said = typed.trim();
  const title = "Ask about this item";
  if (said && (!answers(item, said, answer) || asksForClaim(said, all))) return { title, about, question: said };
  // "Oxtail" is printed as TAILS, and "5 bags" isn't printed at all, so what was typed goes along.
  const shown = flat(about.map(([, value]) => value).join(" "));
  if (said && !shown.includes(flat(said))) about.push(["I searched for", said]);
  return { title, about, question: `Do you have this in stock, and what is the price ${soldBy(item.uom).price}?` };
}

/** Everything that was typed, as it was typed, with no item beside it. */
export const askUs = (typed: string): Ask => ({ title: "Ask a question", about: [], question: typed.trim() });

/** About the chilled produce, which the list leaves out. It goes to their produce address. */
export const askProduce = (typed: string): Ask =>
  typed.trim()
    ? { ...askUs(typed), to: PRODUCE }
    : {
        title: "Ask about fruit and vegetables",
        about: [["About", "Chilled fruits and vegetables"]],
        question: "Which chilled fruits and vegetables do you have, and how are they packed?",
        to: PRODUCE,
      };
