import { list, type Found } from "./find.ts";
import type { Product } from "./hours";
import type { Island } from "./island";

/** One question to MBI: what it's about, line by line, and the question itself. */
export interface Ask {
  title: string;
  about: [label: string, value: string][];
  question: string;
  /** Set when the visitor has already said which office they want. */
  island?: Island;
}

export const fullName = (p: Product): string => (p.brand && p.brand !== p.name ? `${p.brand} ${p.name}` : p.name);

/** Listed without cuts or kinds, so the question asks for them. */
const FRESH: Record<string, string> = {
  fish: "Which fish do you have right now, how is it cut, and what does a case weigh?",
  poultry: "Which poultry do you have right now, in what cuts, and what does a case weigh?",
  "us-beef": "Which cuts of US beef do you have right now, and what does a case weigh?",
};

/**
 * A question about one listed product. Reached from a search, it carries the buyer's own words when the
 * product's name doesn't already say them, and it never claims this product is what they asked for when it isn't.
 */
export function askAbout(p: Product, from?: Found): Ask {
  const about: [string, string][] = [];
  const similar = from?.like.includes(p) ?? false;
  const name = list(fullName(p));
  const words = from && (similar || from.sized || from.said.some((w) => !name.includes(w))) ? from.words : undefined;
  if (words) about.push(["Looking for", words]);
  about.push([similar ? "Closest listed" : "Product", fullName(p)]);
  if (p.kinds) about.push(["Listed as", p.kinds.join(", ")]);
  if (p.pack) about.push(["Pack", p.pack]);
  let question = FRESH[p.id] ?? "Is this in right now? What sizes and case packs can I get?";
  if (similar) question = "Do you carry what I’m looking for? If not, is the closest one in right now, and in what sizes?";
  else if (words && FRESH[p.id]) question = "Do you have what I’m looking for right now, and what does a case weigh?";
  else if (words && from?.sized) question = "Is this in right now, in the size or amount I’m looking for?";
  return { title: `Ask about ${p.name === "US beef" ? "US beef" : p.brand ? fullName(p) : p.name.toLowerCase()}`, about, question };
}

/** Two things that go on one plate, in one question. */
export function askAboutBoth(label: string, a: Product, b: Product): Ask {
  return { title: `Ask about ${label.toLowerCase()}`, about: [["Products", `${fullName(a)}, and ${fullName(b)}`]], question: "Are both of these in right now? What sizes and case packs can I get?" };
}

export function askFor(words: string): Ask {
  return { title: `Ask about “${words}”`, about: [["Looking for", words]], question: "Do you carry this, or something close to it?" };
}
