import type { Product } from "./data";
import type { AskRequest } from "./index";

/** When they typed our own question word for word, it is theirs, so it isn't offered and Remove leaves it be. */
const theirs = (typed: string | undefined, ours: string) => ({ question: typed || ours, suggest: typed && (typed === ours || typed.endsWith(`\n${ours}`)) ? undefined : ours, typed: Boolean(typed) });

/**
 * With nothing typed the box opens with our question. Otherwise it holds their words, and ours is one tap away.
 * `near` is a row they tapped that isn't quite what they typed, so the message says so.
 */
export function requestFor(item: Product, typed?: string, near = false): AskRequest {
  const about: [string, string][] = [[near ? "Closest item listed" : "Product", item.name]];
  if (item.id === "gatorade-2025") about.push(["Flavors", item.detail]);
  else if (/\d oz|\d-gallon/.test(item.detail)) about.push(["Pack", item.detail]);
  return { id: item.id, title: `Ask about ${item.name}`, about, ...theirs(typed, item.question) };
}

/** Their words, about no drink in particular. */
export const inTheirWords = (question: string, suggest: string): AskRequest => ({ title: "Ask a question", about: [], ...theirs(question, suggest) });
