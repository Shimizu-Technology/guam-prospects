import type { AskSheet } from "../../kit/AskSheet";
import { GROUPS, isCoke, PRODUCTS, type Product } from "./data";
import { searchProducts, type Found } from "./find";
import { contactFor, GUAM_COKE, islandFor, type Island } from "./places";

export type Sheet = Omit<Parameters<typeof AskSheet>[0], "onClose">;

/** Keeps Coca-Cola, low-fat and phone numbers whole at the end of a line. */
export const whole = (text: string) => text.replace(/-/g, "-\u2060").replace(/\) /g, ")\u00a0");

/** Asks for what the page doesn't already say. */
function questionFor(p: Product): string {
  if (p.group === "fountain") return "We’d like this for our fountain. How do we order it, and what does it cost?";
  if (p.group === "dairy" && !p.cut) return "Which items do you bring in, and in what sizes?";
  if (p.unsized) return "What sizes can we get, and what do they cost?";
  if (/24 to a box|two 12-packs/.test(p.pack)) return "What does a box cost, and when can you deliver?";
  return "What does a case cost, and how many come in it?";
}

function wantedQuestion(p: Product, { flavor }: Found): string {
  if (p.group === "dairy" && !p.cut) return "Do you bring in what we’re looking for, and in what sizes?";
  return flavor ? questionFor(p) : "Can you get what we’re looking for, or is this the closest you have?";
}

/** What the inquiry says: only things the buyer picked or typed. */
export function sheetFor(what: string, place?: Island, typed = ""): Sheet | null {
  const at: [string, string][] = place ? [["Place", place.name]] : [];
  if (what === "general") return { title: "Ask Foremost", about: [["About", "A general question"], ...at], contact: contactFor(place) };
  if (what === "dispensers") {
    return { title: "Dispensers and displays", about: [["About", "Dispensers and display materials"], ...at], contact: contactFor(place, true), question: "", questionLabel: "What do you have in mind?" };
  }
  if (what.startsWith("find:")) {
    const name = what.slice(5).slice(0, 80);
    const { items, rival } = searchProducts(name, null);
    // With nothing to go on it could be either company's, and they share a number.
    const foremost = items.length > 0 && !items.some(isCoke);
    const contact = place ? contactFor(place, !foremost) : foremost ? contactFor() : GUAM_COKE;
    return { title: `Ask about “${name}”`, about: [["Looking for", name], ...at], contact, question: rival ? "What do you supply that’s like this?" : "Do you carry this?" };
  }
  if (what.startsWith("island:")) {
    const island = islandFor(what.slice(7));
    if (!island) return null;
    return {
      title: `Ordering in ${island.name}`,
      about: [["Place", island.name]],
      contact: contactFor(island, island.id === "guam"),
      question: "",
      questionLabel: "What do you need there?",
    };
  }
  const product = PRODUCTS.find((p) => p.id === what);
  if (!product) return null;
  const group = GROUPS.find((g) => g.id === product.group);
  const name = product.full ?? product.name;
  // They searched for something we don't list and picked the closest: the question says both.
  const searched = typed ? searchProducts(typed, null) : undefined;
  // The same when they typed one size of two.
  const oneOfTwo = /\d/.test(typed) && / and /.test(product.pack);
  const wanted = searched?.items.includes(product) && (searched.near || oneOfTwo) ? typed.slice(0, 80) : "";
  return {
    title: `Ask about ${name}`,
    about: [
      ...(wanted ? ([["Looking for", wanted]] as [string, string][]) : []),
      ["Product", name],
      ["Line", product.kind || group?.title || ""],
      ...(product.pack && !product.unsized ? ([["Size", product.pack]] as [string, string][]) : []),
      ...at,
    ],
    contact: contactFor(place, isCoke(product)),
    question: wanted && searched?.near && !searched.rival ? wantedQuestion(product, searched) : questionFor(product),
  };
}
