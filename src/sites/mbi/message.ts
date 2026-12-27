import type { Found } from "./find.ts";
import type { Product } from "./hours";
import type { Island } from "./island";

/** One question to MBI: the item they picked, and the question itself. */
export interface Ask {
  title: string;
  about: [label: string, value: string][];
  /** Whatever they typed, exactly. Our own plain question only when they typed nothing. */
  question: string;
  /** Our plain question. Under their words it's only offered. When the box opens with it, it leaves and comes back with the item. */
  suggest?: string;
  /** The box opens with their own words, so Remove never takes them out. */
  typed?: boolean;
  /** The row they picked, to notice when their words turn it down later. */
  item?: string;
  /** Set when the visitor has already said which office they want. */
  island?: Island;
}

export const fullName = (p: Product): string => p.full ?? (p.brand && p.brand !== p.name ? `${p.brand} ${p.name}` : p.name);

/** A shape goes on in lower case. A size keeps its liter: "1 L". */
const inline = (kind: string) => (/\d/.test(kind) ? kind : kind.toLowerCase());

/** Flavors in a row, but one size or shape or another: "1 L or small carton". */
export const kindsOf = (p: Product): string => {
  const kinds = p.kinds ?? [];
  const shapes = kinds.length > 1 && kinds.every((kind) => /^(?:[\d.]+ ?\w+|(?:small |large )?(?:carton|bottle|can|cone|bar|cup|jar|tub))$/i.test(kind));
  return shapes ? `${[kinds[0], ...kinds.slice(1, -1).map(inline)].join(", ")} or ${inline(kinds.at(-1) ?? "")}` : kinds.join(", ");
};

/** A size stays on one line: "8 fl oz", "170 g". */
export const pack = (p: Product): string => (p.pack ?? "").replace(/(\d) (?=(?:fl|oz|g|kg|mL|L|pk|ct|pack|pieces|sticks|servings)\b)/g, "$1\u00a0").replace(/fl oz/g, "fl\u00a0oz").replace(/ × /g, "\u00a0×\u00a0");

/** The plain question, for an item picked without typing anything. */
const STANDARD = new Map([
  ["fish", "Which fish do you have in stock, and what’s the price?"],
  ["poultry", "Which cuts of poultry do you have in stock, and what’s the price?"],
  ["us-beef", "Which cuts of US beef do you have in stock, and what’s the price?"],
]);
const standard = (p: Product) => STANDARD.get(p.id) ?? "Is this in stock, and what’s the price?";

/**
 * A question about the item they picked. `shown` is the one kind the picture shows, when they picked it there. A row
 * picked under "These come closest" says so, or it would read as if it were what they typed.
 */
export function askAbout(p: Product, found?: Pick<Found, "text" | "whole">, shown?: string): Ask {
  const typed = found?.text;
  const about: [string, string][] = [[typed && !found.whole ? "Closest item listed" : "Item", fullName(p)]];
  if (shown) about.push(["Kind", shown]);
  const title = `Ask about ${p.brand || p.name === "US beef" ? fullName(p) : p.name.toLowerCase()}`;
  return { title, about, question: typed || standard(p), suggest: standard(p), typed: Boolean(typed), item: p.id };
}

/** Two things that go on one plate, in one question. */
export function askAboutBoth(label: string, a: Product, b: Product): Ask {
  const question = "Are both of these in stock, and what’s the price of each?";
  return { title: `Ask about ${label.toLowerCase()}`, about: [["Items", `${fullName(a)}, and ${fullName(b)}`]], question, suggest: question };
}

/** No item picked: what they typed is the whole message. The offer under it fits what they asked about. */
export const askFor = ({ text, untold, service }: Pick<Found, "text" | "untold" | "service">): Ask => ({
  title: "Ask a question",
  about: [],
  question: text,
  typed: true,
  suggest: untold ? "Can you check this for me?" : service ? "When can someone call me back?" : "Is this in stock, and what’s the price?",
});
