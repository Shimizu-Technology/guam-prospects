import { createContext, useContext } from "react";

export interface Question {
  title: string;
  about: [label: string, value: string][];
  question: string;
}

export const AskContext = createContext<(question: Question) => void>(() => {});
export const useAsk = () => useContext(AskContext);

export const askBrand = (brand: string): Question => ({
  title: `Ask about ${brand}`,
  about: [["Brand", brand]],
  question: "Which products do you have in, and what sizes can we order?",
});

export const askItem = (brand: string, item: string, size?: string): Question => ({
  title: `Ask about ${brand}`,
  about: [
    ["Brand", brand],
    ["Product", size ? `${item}, ${size}` : item],
  ],
  question: size ? "Is it in, and can we order it by the case?" : "Is it in, what size is it, and can we order it by the case?",
});

/** A brand on the wall, and something of its that hasn't been posted. */
export const askWanted = (brand: string, wanted: string): Question => ({
  title: `Ask about ${brand}`,
  about: [
    ["Brand", brand],
    ["Looking for", wanted],
  ],
  question: "Do you carry this, or can you get it?",
});

export const askOlder = (name: string): Question => ({
  title: `Ask about ${name}`,
  about: [["Product", name]],
  question: "This was in an older catalog of yours. Do you still carry it?",
});

export const askMissing = (name: string): Question => ({
  title: `Ask about ${name}`,
  about: [["Brand", name]],
  question: "Do you carry this, or can you get it?",
});
