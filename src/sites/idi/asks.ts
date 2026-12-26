import { AS_OF, type Bread, type Sheet } from "./data";
import type { Found, Help } from "./find";

/** If the buyer typed anything, the question is exactly that. A plain one opens only when they typed nothing. */
export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
  /** The search it came from, when the question is their own text. */
  typed?: string;
  /** A plain question offered under theirs. They add it, or not. */
  suggest?: string;
}

const PLAIN = "What does this cost, and is it available now?";
const question = (typed: string, standard: string) => (typed.trim() ? { question: typed.trim(), typed, suggest: PLAIN } : { question: standard });

export const askSheet = (s: Sheet, typed = ""): Ask => ({
  title: `Ask about the ${s.inline} sheet`,
  about: [
    ["Price sheet", s.name],
    ["Last changed", `${s.changed}, as of ${AS_OF}`],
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

/** Hours and addresses have no price, so those questions get no suggestion. */
export const askAnything = (typed: string, service = false): Ask => ({ title: "Ask a question", about: [], ...question(typed, ""), ...(service && { suggest: undefined }) });

/** What an answer is about, for searches that asked nothing about an item. */
const ANSWERS: Record<Help, string> = { hours: "Office and pick-up hours", address: "Where we are", contact: "Phone, fax and email", accounts: "Accounting", join: "New customers", islands: "The islands we serve", sheets: "Price sheets" };

/** Says how much of the search was understood, and never what an item is. */
export function headline({ matches, all, closest, need, sheet, help, other }: Found): string {
  if (need) return "We can’t tell from here. Ask us.";
  if (all) return matches.length === 0 ? "1 price sheet" : `${matches.length} ${matches.length === 1 ? "item" : "items"}`;
  if (matches.length + closest.length > 0 || sheet) return "These come closest. Your question goes as you typed it.";
  if (help) return ANSWERS[help];
  if (other) return `This list is breads and pastries. Ask Sales about ${other === "egg" ? "eggs" : other}.`;
  return "We couldn’t match that wording. Ask us.";
}
