import { AS_OF, sheetById, type Bread, type Sheet } from "./data";
import type { Found, Help } from "./find";

/** If the buyer typed anything, the question is exactly that. A plain one opens only when they typed nothing. */
export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
  /** The search it came from, when the question is their own text. */
  typed?: string;
  /** Our plain question. Under theirs it's an offer; when it's the one in the box, the sheet knows it leaves with the item. */
  suggest?: string;
}

const PLAIN = "What does this cost, and is it available now?";
const question = (typed: string, standard: string) => (typed.trim() ? { question: typed.trim(), typed, suggest: standard } : { question: standard, suggest: standard });

export const askSheet = (s: Sheet, typed = ""): Ask => ({
  title: `Ask about the ${s.inline} sheet`,
  about: [
    ["Price sheet", s.name],
    [s.dated[0], `${s.dated[1]}, as of ${AS_OF}`],
  ],
  ...question(typed, `Please send me the current ${s.inline} price sheet.`),
});

export const askIsland = (island: string): Ask => ({
  title: `Buying from ${island}`,
  about: [["Island", island]],
  question: `We’re on ${island}. How do we order from you, and how do orders get to us?`,
});

/** `close` says the row wasn't quite what they typed, so the two don't seem to disagree. */
export const askBread = (b: Bread, typed = "", close = false): Ask => ({
  title: `Ask about ${b.name}`,
  about: [
    [close ? "Closest item listed" : "Item", b.name],
    ["Brand", b.brand],
    ["Pack", b.size ? `${b.size}, ${b.pack}` : b.pack],
  ],
  ...question(typed, PLAIN),
});

/** With no item beside it, "What does this cost" would point at nothing, so there's no suggestion. */
export const askAnything = (typed: string): Ask => ({ title: "Ask a question", about: [], question: typed.trim(), typed });

/** What an answer is about, for searches that asked nothing about an item. */
const ANSWERS: Record<Help, string> = { hours: "Office and pick-up hours", address: "Where we are", contact: "Phone, fax and email", accounts: "Accounting", join: "New customers", islands: "The islands we serve", sheets: "Price sheets" };

/** Says how much of the search was understood, and never what an item is. */
export function headline({ matches, all, closest, need, sheet, named, help, other, unsure }: Found): string {
  if (need) return "We can’t tell from here. Ask us.";
  if (unsure) return "We may have read that wrong, so we haven’t guessed.";
  if (all) return matches.length === 0 ? "1 price sheet" : `${matches.length} ${matches.length === 1 ? "item" : "items"}`;
  if (matches.length + closest.length > 0) return "These come closest. Preview your question for Sales.";
  if (sheet && named) return "1 price sheet";
  if (sheet) return `Not on this list. Ask about the ${sheetById(sheet)?.inline} sheet.`;
  if (help) return ANSWERS[help];
  if (other) return `This list is breads and pastries. Ask Sales about ${other === "egg" ? "eggs" : other}.`;
  return "We couldn’t match that wording. Ask us.";
}
