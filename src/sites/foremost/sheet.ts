import { GROUPS, PRODUCTS, type Product } from "./data";
import { CANT_TELL, placesIn, searchProducts, sideFor, UNSORTED } from "./find";
import { islandFor, type Island, type Side } from "./places";

export interface Sheet {
  title: string;
  about: [label: string, value: string][];
  side: Side;
  /** What the box opens with: their words exactly as typed, or a plain question if they typed nothing. */
  question: string;
  /** The plain question. It opens the box when they typed nothing, and is offered under their words when they did. */
  suggest?: string;
  /** The box opened with our question, not theirs. */
  ours?: boolean;
  /** The places the search named. One starts the place picker. */
  places?: Island[];
  /** The item they tapped. They can take it off the message. */
  product?: Product;
}

const TYPES: [RegExp, string][] = [
  [/^(?:coke|diet-coke|cherry-coke|sprite|mello|fanta|barqs|fresca|seagrams)/, "Soda"],
  [/^(?:powerade|bodyarmor)/, "Sports drink"],
  [/^gold-peak-unsweetened/, "Tea"],
  [/^core-power/, "Protein shake"],
  [/^vitaminwater/, "Enhanced water"],
  [/^(?:dasani|smartwater)/, "Water"],
  [/^topo/, "Sparkling water"],
  [/^mm-/, "Juice drink"],
  [/^paradise/, "Juice and tea"],
];
/** "Soda, cans" */
function typeOf(p: Product): string {
  const type = TYPES.find(([test]) => test.test(p.id))?.[1];
  if (!type) return p.kind || (GROUPS.find((g) => g.id === p.group)?.title ?? "");
  return p.kind ? `${type}, ${p.kind.toLowerCase()}` : type;
}

/** Asks for what the page doesn't already say. */
function plainQuestion(p: Product): string {
  if (p.id === "dispensers") return "Which ones can we get, and what do they cost?";
  if (p.older) return "Is this available now? How do we order it, and what does it cost?";
  if (p.id === "co2") return "How do we order it, and what does it cost?";
  if (p.group === "fountain" && p.unsized) return "How is it packed, and what does it cost?";
  if (p.group === "dairy" && !p.cut) return "Which items do you bring in, and in what sizes?";
  if (p.group === "packaged" && p.unsized) return "What containers and sizes can we get, and what do they cost?";
  if (p.unsized) return "What sizes can we get, and what do they cost?";
  if (p.group === "fountain") return "How do we order it, and what does it cost?";
  if (/24 to a box|two 12-packs/.test(p.pack)) return "What does a box cost, and when can you deliver?";
  return "What does a case cost, and how many come in it?";
}

/** "We don't list whole milk in a half gallon. Ask about that size." */
const OTHER_SIZE = / Ask about that size\.$/;
/** Their words are the question, always. With none, it's the plain one. */
const boxWith = (typed: string, ours: string) => (typed ? { question: typed, suggest: ours } : { question: ours, suggest: ours, ours: true });

/** The plain question to offer when no item is picked. */
export function plainFor(text: string): string {
  const f = searchProducts(text);
  if (f.kind === "place") return "How do we order there?";
  return f.kind === "service" || f.say === CANT_TELL || f.say === UNSORTED ? "Can someone get back to us about this?" : "Can we get this, and what does it cost?";
}

/** The item they tapped on its own rows, and their words exactly as typed. The rows never carry anything worked out from the words. */
export function sheetFor(what: string, typed = ""): Sheet | null {
  if (what === "general") return { title: "Ask us", about: [["About", "A general question"]], side: "both", question: typed };
  if (what.startsWith("island:")) {
    const island = islandFor(what.slice(7));
    if (!island) return null;
    return { title: typed ? "Ask a question" : "Ask about ordering", about: typed ? [] : [["About", "Ordering"]], side: "both", ...boxWith(typed, `How do we order in ${island.name}?`), places: [island] };
  }
  if (what.startsWith("find:")) {
    const text = what.slice(5).trim();
    return { title: "Ask a question", about: [], side: sideFor(undefined, text), question: text, suggest: plainFor(text), places: placesIn(text) };
  }
  const product = PRODUCTS.find((p) => p.id === what);
  if (!product) return null;
  const name = product.full ?? product.name;
  // "10 cases Dasani to Dededo" is Dasani. Only another size, flavor or brand makes it the closest one.
  const found = typed ? searchProducts(typed) : undefined;
  const near = found?.close.includes(product) && !found.exact?.includes(product);
  // "1/2 gallon whole milk", and there's none in that size: the line has the item without a size of its own, and what we do list stands under it.
  const [, bare = name, own = ""] = (near && OTHER_SIZE.test(found?.say ?? "") && /^(.*?),? ((?:gallon pack|quart)|[\d.]+ (?:m?L|oz))$/.exec(name)) || [];
  const otherSize = near && OTHER_SIZE.test(found?.say ?? "");
  return {
    title: product.id === "dispensers" ? "Ask about dispensers and displays" : `Ask about ${name}`,
    about: [
      [near ? "Closest item listed" : "Product", bare],
      ["Type", typeOf(product)],
      ...(product.flavors ? ([["Flavors", product.flavors]] as [string, string][]) : []),
      ...(product.pack && (!product.unsized || product.says) ? ([[otherSize ? "Size we list" : (product.says ?? "Size"), own ? `${own.slice(0, 1).toUpperCase()}${own.slice(1)}, ${product.pack.replace(/^[A-Z]/, (c) => c.toLowerCase())}` : product.pack]] as [string, string][]) : []),
    ],
    product,
    side: sideFor(product, typed),
    ...boxWith(typed, plainQuestion(product)),
    places: placesIn(typed),
  };
}

/** Above their words, so a short one like "creamer" makes sense to the office. Nothing is added to what they wrote. */
export const QUESTION_FROM = "Question from the website:";
/** The whole message, as the office would read it. */
export const messageOf = (about: Sheet["about"], place: string | undefined, question: string, from: string) =>
  [...about.map(([label, value]) => `${label}: ${value}`), ...(place ? [`Place: ${place}`] : []), "", QUESTION_FROM, question, "", from].join("\n").trim();
