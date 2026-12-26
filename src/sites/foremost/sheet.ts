import { GROUPS, isCoke, PRODUCTS, type Product } from "./data";
import { searchProducts, sideOf, type Found } from "./find";
import { account, placeQuestion, plainQuestion, theirWords } from "./message";
import { islandFor, type Side } from "./places";

export interface Sheet {
  title: string;
  about: [label: string, value: string][];
  side: Side;
  question: string;
  questionLabel?: string;
  /** Where the place picker starts, when the search named one place. */
  place?: string;
}

const TYPES: [RegExp, string][] = [
  [/^(?:coke|diet-coke|cherry-coke|sprite|mello|fanta|barqs|fresca|seagrams)/, "Soda"],
  [/^(?:powerade|bodyarmor)/, "Sports drink"],
  [/^gold-peak-unsweetened/, "Tea"],
  [/^(?:dasani|smartwater)/, "Water"],
  [/^topo/, "Sparkling water"],
  [/^(?:mm-|paradise)/, "Juice"],
];
/** "Soda, cans" */
function typeOf(p: Product): string {
  const type = TYPES.find(([test]) => test.test(p.id))?.[1];
  if (!type) return p.kind || (GROUPS.find((g) => g.id === p.group)?.title ?? "");
  return p.kind ? `${type}, ${p.kind.toLowerCase()}` : type;
}
const place = (f: Found) => (f.places.length === 1 ? f.places[0]?.id : undefined);

/** What the inquiry says: the item they tapped on its own rows, then their words, or a plain question if the rows already say it all. */
export function sheetFor(what: string, typed = ""): Sheet | null {
  if (what === "general") return { title: "Ask us", about: [["About", "A general question"]], side: "both", question: "" };
  if (what.startsWith("island:")) {
    const island = islandFor(what.slice(7));
    if (!island) return null;
    const question = placeQuestion(typed, island);
    return question
      ? { title: "Ask a question", about: [], side: "both", question, place: island.id }
      : { title: "Ask about ordering", about: [["About", "Ordering"]], side: "both", question: "", questionLabel: "What do you need?", place: island.id };
  }
  if (what.startsWith("find:")) {
    const text = what.slice(5).trim();
    const f = searchProducts(text);
    return { title: "Ask a question", about: [], side: sideOf(f), question: theirWords(text), place: place(f) };
  }
  const product = PRODUCTS.find((p) => p.id === what);
  if (!product) return null;
  const f = typed ? searchProducts(typed) : undefined;
  const name = product.full ?? product.name;
  const rows: [string, string][] = [
    ["Product", name],
    ["Type", typeOf(product)],
    ...(product.pack && !product.unsized ? ([["Size", product.pack]] as [string, string][]) : []),
  ];
  const { left, amount } = account(typed, rows.map(([, value]) => value));
  return {
    title: product.id === "dispensers" ? "Ask about dispensers and displays" : `Ask about ${name}`,
    about: [...(f?.close.includes(product) ? [["Listed item", name] as [string, string], ...rows.slice(1)] : rows), ...(amount ? ([["Amount", amount]] as [string, string][]) : [])],
    side: isCoke(product) ? "coke" : "foremost",
    question: left ? theirWords(typed) : plainQuestion(product, amount),
    questionLabel: product.id === "dispensers" ? "What do you have in mind?" : undefined,
    place: f ? place(f) : undefined,
  };
}

/** The whole message, as the office would read it. */
export const messageOf = (about: Sheet["about"], place: string | undefined, question: string, from: string) =>
  [...about.map(([label, value]) => `${label}: ${value}`), ...(place ? [`Place: ${place}`] : []), "", question, "", from].join("\n").trim();
