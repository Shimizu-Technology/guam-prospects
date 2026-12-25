import { type PublishedItem } from "./data";

export interface AskDraft {
  title: string;
  about: [label: string, value: string][];
  question: string;
  questionLabel?: string;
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
    questionLabel: "Your question",
  };
}

export function makeGapAsk(rawItem: string): AskDraft {
  const item = rawItem.trim();
  if (item) {
    return {
      title: "Ask Pacific Grocers",
      about: [["Looking for", item]],
      question: `Do you carry ${item}? Looking for availability and wholesale case details.`,
      questionLabel: "Your question",
    };
  }
  return {
    title: "Ask Pacific Grocers",
    about: [["Topic", "Product availability and delivery"]],
    question: "Checking whether you carry an item and how to set up delivery or pickup.",
    questionLabel: "What are you looking for?",
  };
}
