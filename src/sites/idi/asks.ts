import { AS_OF, type Bread, type Sheet } from "./data";
import { covers } from "./find";

export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
  /** The search it came from. */
  typed?: string;
  /** The question is their own text, exactly as typed. Nothing is ever added to it. */
  own?: boolean;
}

export function askSheet(s: Sheet, typed = ""): Ask {
  const { all } = covers(typed, s.id);
  return {
    title: all ? `Ask for the current ${s.inline} sheet` : `Ask about the ${s.inline} sheet`,
    about: [
      ["Price sheet", s.name],
      ["Last changed", `${s.changed}, as of ${AS_OF}`],
    ],
    question: all ? `Please send me the current ${s.inline} price sheet.` : typed.trim(),
    typed,
    own: !all,
  };
}

export const askIsland = (island: string): Ask => ({
  title: `Buying from ${island}`,
  about: [["Island", island]],
  question: `We’re on ${island}. How do we order from you, and how do orders get to us?`,
});

export function askBread(b: Bread, typed = ""): Ask {
  const { all, amount } = covers(typed, b);
  const plain = "hat does this cost, and is it available now?";
  return {
    title: `Ask about ${b.name}`,
    about: [
      ["Item", b.size ? `${b.name}, ${b.size}` : b.name],
      ["Brand", b.brand],
      ["Pack", b.pack],
    ],
    question: all ? (amount ? `For ${amount}: w${plain}` : `W${plain}`) : typed.trim(),
    typed,
    own: !all,
  };
}

export const askAnything = (typed: string): Ask => ({ title: "Ask a question", about: [], question: typed.trim(), typed, own: true });

