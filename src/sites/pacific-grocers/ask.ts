import { type BranchInfo, type PublishedItem } from "./data";

export interface AskDraft {
  title: string;
  about: [label: string, value: string][];
  question: string;
  /** Said instead when it goes to Guam, the only office with delivery and pickup. */
  guamQuestion?: string;
  questionLabel?: string;
  /** Already chosen when the button named the office. Otherwise the form asks. */
  office?: BranchInfo["id"];
}

export function makeItemAsk(item: PublishedItem): AskDraft {
  return {
    title: `Ask about ${item.name}`,
    about: [
      ["Brand", item.brand],
      ["Item", item.name],
      ["Unit", item.unitShown],
    ],
    question: `Looking for current availability and wholesale case pack details for ${item.brand} ${item.name}.`,
  };
}

/** Something we've featured, wanted in another size. */
export function makeSizeAsk(what: string, featured: string, asked: string): AskDraft {
  return {
    title: `Ask about ${asked}`,
    about: [
      ["Looking for", what],
      ["Size", asked.replace(/^an? /, "")],
    ],
    question: `Do you carry ${what} in ${asked}? Your site shows ${featured}.`,
  };
}

export function makeGapAsk(rawItem: string): AskDraft {
  const item = rawItem.trim();
  if (!item) return makeOfficeAsk();
  return {
    title: "Ask Pacific Grocers",
    about: [["Looking for", item]],
    question: `Do you carry ${item}? Looking for availability and wholesale case details.`,
  };
}

export function makeOfficeAsk(branch?: BranchInfo): AskDraft {
  return {
    title: `Ask ${branch?.island ?? "Pacific Grocers"}`,
    about: [["Topic", "Product availability"]],
    question: "Checking whether you carry an item, and how it’s packed.",
    guamQuestion: "Checking whether you carry an item, and how to set up delivery or pickup.",
    questionLabel: "What are you looking for?",
    office: branch?.id,
  };
}
