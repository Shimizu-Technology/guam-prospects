import { AS_OF, sheetById, type Bread, type Sheet } from "./data";
import { onlyNames, type Found, type Help } from "./find";

/**
 * If the buyer typed anything, the question is exactly that. The one exception is a name copied off the page and
 * nothing else: that gets the plain standard question. The rows beside it only ever say which item was picked.
 */
export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
  /** The search it came from. */
  typed?: string;
  /** The question is their own text. */
  own?: boolean;
}

const question = (typed: string, by: Bread | Sheet, standard: string) => {
  const own = typed.trim() !== "" && !onlyNames(typed, by);
  return { question: own ? typed.trim() : standard, typed, own };
};

export const askSheet = (s: Sheet, typed = ""): Ask => ({
  title: `Ask about the ${s.inline} sheet`,
  about: [
    ["Price sheet", s.name],
    ["Last changed", `${s.changed}, as of ${AS_OF}`],
  ],
  ...question(typed, s, `Please send me the current ${s.inline} price sheet.`),
});

export const askIsland = (island: string): Ask => ({
  title: `Buying from ${island}`,
  about: [["Island", island]],
  question: `We’re on ${island}. How do we order from you, and how do orders get to us?`,
});

export const askBread = (b: Bread, typed = ""): Ask => ({
  title: `Ask about ${b.name}`,
  about: [
    ["Item", b.size ? `${b.name}, ${b.size}` : b.name],
    ["Brand", b.brand],
    ["Pack", b.pack],
  ],
  ...question(typed, b, "What does this cost, and is it available now?"),
});

export const askAnything = (typed: string): Ask => ({ title: "Ask a question", about: [], question: typed.trim(), typed, own: true });

/** What an answer is about, for searches that asked nothing about an item. */
const ANSWERS: Record<Help, string> = { hours: "Office and pick-up hours", address: "Where we are", contact: "Phone and email", accounts: "Accounting", islands: "The islands we serve", sheets: "Price sheets" };

/** Says how much of the search was understood, and never what an item is. */
export function headline({ typed, matches, all, closest, need, sheet, help }: Found): string {
  if (need) return "We can’t tell from here. Ask us.";
  if (all) return `${matches.length} ${matches.length === 1 ? "item" : "items"}`;
  const card = sheetById(sheet ?? null);
  if (card && onlyNames(typed, card)) return "1 price sheet";
  if (matches.length + closest.length > 0 || card) return "These come closest. Your question goes as you typed it.";
  if (help) return ANSWERS[help];
  return "We couldn’t match that wording. Ask us.";
}
