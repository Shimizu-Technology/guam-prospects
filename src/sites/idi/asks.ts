import { AS_OF, type Bread, type Sheet } from "./data";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
}

export const askSheet = (s: Sheet): Ask => ({
  title: `Ask for today’s ${s.inline} sheet`,
  about: [
    ["Price sheet", s.name],
    ["Last changed", `${s.changed}, as of ${AS_OF}`],
  ],
  question: `Please send me today’s ${s.inline} price sheet.`,
});

export const askIsland = (island: string): Ask => ({
  title: `Buying from ${island}`,
  about: [["Island", island]],
  question: `We’re on ${island}. How do we order from you, and how do orders get to us?`,
});

export const askBread = (b: Bread): Ask => ({
  title: b.name,
  about: [
    ["Item", b.size ? `${b.name}, ${b.size}` : b.name],
    ["Brand", b.brand],
    ["Pack", b.pack],
  ],
  question: "What does this cost, and is it available now?",
});

export const askLoaf = (word: string): Ask => ({
  title: `Ask about ${word}`,
  about: [["Looking for", word]],
  question: `Do you carry ${word}? If you do, please send me the price and the pack.`,
});

export const askWord = (word: string): Ask => ({
  title: "Ask sales",
  about: [["Looking for", word]],
  question: `Which price sheet should I look at for ${word}?`,
});
