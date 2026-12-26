import { GROUPS, isCoke, PRODUCTS, type Product } from "./data";
import { searchProducts, sideOf, type Found } from "./find";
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

/** Asks for what the page doesn't already say. */
function questionFor(p: Product): string {
  if (p.older) return "Is this available now? How do we order it, and what does it cost?";
  if (p.id === "co2") return "We use this for our fountain. How do we order it, and what does it cost?";
  if (p.group === "fountain") return p.unsized ? "We’d like this for our fountain. How is it packed, and what does it cost?" : "We’d like this for our fountain. How do we order it, and what does it cost?";
  if (p.group === "dairy" && !p.cut) return "Which items do you bring in, and in what sizes?";
  if (p.group === "packaged" && p.unsized) return "What containers and sizes can we get, and what do they cost?";
  if (p.unsized) return "What sizes can we get, and what do they cost?";
  if (/24 to a box|two 12-packs/.test(p.pack)) return "What does a box cost, and when can you deliver?";
  return "What does a case cost, and how many come in it?";
}

const clip = (text: string, most = 160) => (text.length > most ? `${text.slice(0, most).trimEnd()}…` : text);

/** What the inquiry says: only things the buyer picked or typed. The place is added by the picker. */
export function sheetFor(what: string, typed = ""): Sheet | null {
  if (what === "general") return { title: "Ask us", about: [["About", "A general question"]], side: "both", question: "" };
  if (what === "dispensers" && !typed) {
    return { title: "Dispensers and displays", about: [["About", "Dispensers and display materials"]], side: "coke", question: "", questionLabel: "What do you have in mind?" };
  }
  if (what.startsWith("island:")) {
    const island = islandFor(what.slice(7));
    if (!island) return null;
    // "do you deliver to palau" is already the question.
    const asked = typed ? searchProducts(typed) : undefined;
    return { title: "Ask about ordering", about: [["About", "Ordering"]], side: "both", question: asked?.sentence ? clip(typed) : "", questionLabel: "What do you need?", place: island.id };
  }
  const place = (f: Found) => (f.places.length === 1 ? f.places[0]?.id : undefined);
  if (what.startsWith("find:")) {
    const text = what.slice(5).trim();
    const f = searchProducts(text);
    if (f.sentence) return { title: "Ask your question", about: [["About", "A product question"]], side: sideOf(f), question: clip(text), place: place(f) };
    return {
      title: `Ask about “${clip(f.subject, 60)}”`,
      about: [["Looking for", clip(f.subject)]],
      side: sideOf(f),
      question: f.kind === "rival" ? "What do you supply that’s like this?" : "Do you carry this?",
      place: place(f),
    };
  }
  const product = PRODUCTS.find((p) => p.id === what);
  if (!product) return null;
  const f = typed ? searchProducts(typed) : undefined;
  const listed = f && [...f.items, ...f.ask, ...f.close].includes(product) ? f : undefined;
  const near = Boolean(listed?.close.includes(product));
  const unsure = Boolean(listed?.ask.includes(product));
  // They typed one size of two, a flavor, or something the item doesn't say. The message carries it.
  const oneOfTwo = /\d/.test(typed) && / and /.test(product.pack);
  const carry = listed && !listed.sentence && (near || unsure || oneOfTwo || listed.extra || listed.kind === "flavor");
  const name = product.full ?? product.name;
  const line = product.kind || (GROUPS.find((g) => g.id === product.group)?.title ?? "");
  const question = listed?.sentence
    ? clip(typed)
    : near && listed?.kind !== "rival" && listed?.kind !== "sister"
      ? product.group === "dairy" && !product.cut
        ? "Do you bring in what we’re looking for, and in what sizes?"
        : "Can you get what we’re looking for, or is this the closest you have?"
      : unsure && listed?.kind !== "none"
        ? !listed?.askFor
          ? "Is this right for what we’re looking for, and what does it cost?"
          : { form: "Can we get it packed the way we’re looking for, and what does it cost?", size: "Does it come in the size we’re looking for, and what does it cost?", count: "How many come in a case, and what does it cost?" }[listed.askFor]
        : product.id === "dispensers"
          ? ""
          : questionFor(product);
  return {
    title: `Ask about ${name}`,
    about: [
      ...(carry ? ([["Looking for", clip(listed.subject)]] as [string, string][]) : []),
      [near ? "Closest item" : "Product", name],
      ["Line", line],
      ...(product.pack && !product.unsized ? ([["Size", product.pack]] as [string, string][]) : []),
    ],
    side: isCoke(product) ? "coke" : "foremost",
    question,
    questionLabel: product.id === "dispensers" ? "What do you have in mind?" : undefined,
    place: listed ? place(listed) : undefined,
  };
}
