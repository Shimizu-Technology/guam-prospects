import { AS_OF, type Bread, type Sheet } from "./data";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
}

/** `wanted` is what the buyer typed before they got here. It stays in the message, in their words. */
export const askSheet = (s: Sheet, wanted = ""): Ask => ({
  title: `Ask for today’s ${s.inline} sheet`,
  about: [
    ...(wanted ? [["Looking for", wanted] as [string, string]] : []),
    ["Price sheet", s.name],
    ["Last changed", `${s.changed}, as of ${AS_OF}`],
  ],
  question: `${wanted ? `I’m looking for “${wanted}”. ` : ""}Please send me today’s ${s.inline} price sheet.`,
});

export const askIsland = (island: string): Ask => ({
  title: `Buying from ${island}`,
  about: [["Island", island]],
  question: `We’re on ${island}. How do we order from you, and how do orders get to us?`,
});

export const askBread = (b: Bread, wanted = ""): Ask => ({
  title: b.name,
  about: [
    ...(wanted ? [["Looking for", wanted] as [string, string]] : []),
    ["Item", b.size ? `${b.name}, ${b.size}` : b.name],
    ["Brand", b.brand],
    ["Pack", b.pack],
  ],
  question: `${wanted ? `I’m looking for “${wanted}” and saw this one. ` : ""}What does this cost, and is it available now?`,
});

export const askLoaf = (word: string): Ask => ({
  title: "Ask sales",
  about: [["Looking for", word]],
  question: `I’m looking for “${word}”. Do you carry it? If you do, please send me the price and the pack.`,
});

export const askWord = (word: string): Ask => ({
  title: "Ask sales",
  about: [["Looking for", word]],
  question: `I’m looking for “${word}”. Do you carry it, and which price sheet should I ask for?`,
});
