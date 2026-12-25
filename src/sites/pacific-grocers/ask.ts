export interface AskDraft {
  title: string;
  about: [label: string, value: string][];
  question: string;
  questionLabel?: string;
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
    about: [["Topic", "Product availability & delivery"]],
    question: "Checking whether you carry an item and how to set up delivery or pickup.",
    questionLabel: "What are you looking for?",
  };
}
