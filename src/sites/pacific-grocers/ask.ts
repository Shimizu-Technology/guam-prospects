import { type BranchInfo, type PublishedItem } from "./data";

export interface AskDraft {
  /** What it's about, for the heading: "Ask Guam about Beef Stew". */
  subject?: string;
  about: [label: string, value: string][];
  /** The question a buyer would ask. Left out when they still have to say what they need. */
  question?: string;
  /** Already chosen when the button named the office. Otherwise the form asks. */
  office?: BranchInfo["id"];
}

export const doYouCarry = (item: string) => `Do you carry ${item}, and how is it packed?`;

export function makeItemAsk(item: PublishedItem): AskDraft {
  return {
    subject: item.short,
    about: [
      ["Brand", item.brand],
      ["Item", item.name],
      ...(item.unitShown ? ([["Unit", item.unitShown]] as [string, string][]) : []),
    ],
    question: item.unitShown
      ? `Do you have ${item.brand} ${item.name} in stock, and how many come in a case?`
      : `Do you have ${item.brand} ${item.name} in stock? What size is the can, and how many come in a case?`,
  };
}

/** Something we've featured, wanted in another size. */
export function makeSizeAsk(what: string, sizes: string, asked: string): AskDraft {
  return {
    subject: asked,
    about: [
      ["Looking for", what],
      ["Size", asked.replace(/^an? /, "")],
    ],
    question: `Do you carry ${what} in ${asked}? ${sizes ? `I saw the ${sizes} on your site.` : "What size is the one on your site?"}`,
  };
}

export function makeBrandAsk(brand: PublishedItem["brand"]): AskDraft {
  return { subject: `other ${brand} products`, about: [["Brand", brand]], question: `Do you carry other ${brand} products, and how are they packed?` };
}

export function makeGapAsk(rawItem: string): AskDraft {
  const item = rawItem.trim();
  return item ? { about: [["Looking for", item]], question: doYouCarry(item) } : { about: [] };
}

export function makeOfficeAsk(branch: BranchInfo): AskDraft {
  return { about: [], office: branch.id };
}
