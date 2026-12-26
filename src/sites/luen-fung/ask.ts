import { createContext, useContext } from "react";
import { PRODUCE } from "./facts";
import type { Found } from "./find";
import { allSay } from "./needs";
import { readPack, soldBy, spellOut } from "./plain";
import type { CatalogItem } from "./sort";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
  /** Where it goes, if not to the main office. */
  to?: string;
}

export const AskContext = createContext<(ask: Ask) => void>(() => undefined);
export const useAsk = () => useContext(AskContext);

/** What was typed, as far as the message needs it. */
type Asked = Pick<Found, "thing" | "sentence" | "needs" | "exact" | "office" | "several">;

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const ended = (s: string) => (/[?.!]$/.test(s) ? s : `${s}.`);

/** About one line. If it was found by asking for something in particular, that goes along too. */
export function askAbout(item: CatalogItem, asked?: Asked, typed = ""): Ask {
  const plain = spellOut(item.description);
  const pack = readPack(item);
  const about: [string, string][] = [["Item", item.description]];
  if (plain) about.push([plain === "New Zealand" ? "From" : "That is", plain]);
  about.push(["Pack size", pack && pack.toUpperCase() !== item.packSize ? `${item.packSize} (${pack})` : item.packSize]);
  about.push(["Sold", soldBy(item.uom).says]);
  about.push(item.brand ? ["Brand, no.", `${item.brand} · ${item.itemNumber}`] : ["Item number", item.itemNumber]);
  const wanted = typed.trim();
  if (asked && wanted && (asked.sentence || !asked.exact || asked.needs.length > 0)) about.push(["I searched for", wanted]);
  const price = `Do you have this in stock, and what is the price ${soldBy(item.uom).price}?`;
  const needs = asked?.needs ?? [];
  if (needs.length === 0) return { title: "Ask about this item", about, question: price };
  const says = allSay(needs);
  return {
    title: "Ask about this item",
    about,
    question: needs.every((n) => n.printed.test(item.description))
      ? `${price} The list says ${says}. Please confirm that it is.`
      : `Is this ${says}? The list doesn’t say, and I need it to be. If it is, do you have it in stock, and what is the price ${soldBy(item.uom).price}?`,
  };
}

/** About something the list didn't answer. A whole sentence is said once, as it was typed. */
export function askIfCarried({ thing, sentence, needs, office, several }: Asked, typed: string): Ask {
  const said = capital(typed.trim());
  const need = needs.length > 0 ? ` I need it to be ${allSay(needs)}, and I couldn’t find one on your list that says so.` : "";
  if (office) return { title: "Ask us", about: [["About", "Something not on the product list"]], question: ended(said) };
  if (several)
    return {
      title: "Ask about all of it",
      about: [["Looking for", typed.trim()]],
      question: "Which of these do you have in stock, and what are the prices?",
    };
  if (sentence) return { title: "Ask us", about: [["Looking for", thing]], question: `${ended(said)}${need || " I couldn’t match it on your product list."}` };
  return {
    title: "Do you carry it?",
    about: [["Looking for", typed.trim()]],
    question: need ? `Do you carry this?${need}` : "I couldn’t match this on your product list. Do you carry it, or something close?",
  };
}

/** About the chilled produce, which the list leaves out. It goes to their produce address. */
export const askProduce = (typed: string): Ask => ({
  title: "Ask about fruit and vegetables",
  about: [
    ["About", "Chilled fruits and vegetables"],
    ...(typed ? [["Looking for", typed] satisfies [string, string]] : []),
  ],
  question: typed
    ? "Do you have this chilled, and how is it packed?"
    : "Which chilled fruits and vegetables do you have, and how are they packed?",
  to: PRODUCE,
});
