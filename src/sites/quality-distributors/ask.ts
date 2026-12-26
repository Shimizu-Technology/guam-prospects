import { createContext, useContext } from "react";
import { SOURCE_NOTE, holdOf, many, said, type Food, type Hold } from "./data";
import { WHEN } from "./guide";
import { beyond, broad, type Found } from "./search";
import { fold } from "../../kit/search";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
  /** For the buyer to read beside the form. It isn't part of the message. */
  note?: string;
}

const SEND = "Please send what you have, the case size and the price.";
const isIn = (food: Food) => `${many(food.name) ? "Are" : "Is"} ${said(food.name)} in this week?`;
/** Their question exactly as typed. What we'd like back goes on a line of its own. */
const asTyped = (typed: string, product = true) => (product ? `${typed}\n\n${SEND}` : typed);

/** Dishes with a plural, so "taco" is "making tacos" and kelaguen stays kelaguen. */
const making = (dish: string) => (/^(?:taco|burger|hamburger|cheeseburger|slider|quesadilla|fajita)$/i.test(dish) ? `${dish}s` : dish);

/**
 * One food. When a search led here the buyer's own words go with it, unchanged: a whole question stays the
 * question, a size or a need such as halal is repeated, and nothing they didn't ask for is added.
 */
export function askFood(food: Food, found?: Found): Ask {
  if (food.hold === "paper") return found && (found.sentence || beyond(food, found)) ? askWords(found) : askHold(holdOf("paper"));
  const ask = (question: string, looking?: string): Ask => ({
    title: `Ask about ${said(food.name)}`,
    about: [...(looking ? ([["Looking for", looking]] as [string, string][]) : []), ["Asking about", food.name]],
    question,
    note: SOURCE_NOTE,
  });
  const plain = `${isIn(food)} ${SEND}`;
  if (!found || (found.kind === "start" && !found.sentence && !/\d/.test(found.thing))) return ask(plain);
  if (found.kind === "question") return ask(found.typed);
  if (found.kind === "need") return found.sentence ? ask(found.typed) : ask(`${many(food.name) ? "Are any of your" : "Is any of your"} ${said(food.name)} ${found.need}?`, found.thing);
  if (found.kind === "closest" || found.kind === "near") return ask(plain, found.thing);
  if (found.kind === "dish") return found.sentence ? ask(asTyped(found.typed)) : ask(`${isIn(food)} We’re making ${making(found.thing)}. ${SEND}`);
  if (found.sentence && !broad(found)) return ask(asTyped(found.typed));
  if (!beyond(food, found)) return ask(plain);
  return ask(`${isIn(food)} We’re looking for “${found.thing}”. ${SEND}`);
}

export const askHold = (hold: Hold): Ask => ({
  title: `Ask about ${hold.asked}`,
  about: [["Asking about", hold.asked[0]!.toUpperCase() + hold.asked.slice(1)]],
  question: hold.question,
});

/** What they typed, with no food chosen. */
export function askWords(found: Found): Ask {
  const { kind, typed, thing, sentence, need, rest, bare, foods } = found;
  if (kind === "question") return { title: "Ask us a question", about: [], question: bare ?? typed };
  if (kind === "need") {
    const of = need!.startsWith("without") ? `${rest ?? "food"} ${need}` : `${need} ${rest ?? "food"}`;
    const title = `Ask about ${of}`;
    if (sentence) return { title, about: [], question: typed };
    if (!rest) return { title, about: [], question: `Do you carry ${fold(thing) === fold(need ?? "") ? of : thing}?` };
    const some = /s$/.test(rest) && !/ss$/.test(rest) ? "Are any of your" : "Is any of your";
    return { title, about: [["Looking for", thing]], question: foods.length > 0 ? `${some} ${rest} ${need}?` : `Do you carry ${thing}?` };
  }
  if (sentence) return { title: thing === typed ? "Ask us a question" : `Ask about ${thing}`, about: [], question: asTyped(typed, kind !== "none") };
  const a = /^(?:case|box|bag|can|tin|tray|flat|sack|carton|dozen|gallon|pallet|bottle|jar|tub|crate|loaf) of /i.test(thing) ? "a " : "";
  const about: [string, string][] = [["Asking about", thing]];
  if (/^\W*[\d/#x.]+ ?(?:lbs?|oz|kg|ct|gal)? ?(?:cans?|tins?|bags?|cases?|box(?:es)?)?$/i.test(thing)) return { title: `Ask about ${thing}`, about, question: `We’re looking for ${thing}. ${SEND}` };
  // "Do you have pork chop?" reads badly, and the word is theirs to choose, so it goes in quotes.
  const one = /[^s]$/i.test(thing) && ((foods.length === 1 && many(foods[0]!.name) && kind !== "closest") || making(thing) !== thing);
  const words = one && !a ? `“${thing}”` : `${a}${thing}`;
  return {
    title: `Ask about ${thing}`,
    about,
    question: `Do you have ${words}${WHEN.test(fold(thing)) ? "" : " this week"}? ${SEND}`,
  };
}

export const askAnything: Ask = {
  title: "Ask us a question",
  about: [],
  question: "",
};

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);
