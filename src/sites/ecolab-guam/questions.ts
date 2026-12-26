import type { Pad, Product, StripTest } from "./data.ts";
import { namedIn, onlyNames } from "./find.ts";
import { needs } from "./needs.ts";
import { ruledOut } from "./ruled-out.ts";

/*
 * What the question sheet opens with. Whatever was typed is the question, letter for letter. The rows
 * beside it are only what was tapped. When nothing was typed but a product's own name or code, the
 * question is a plain one about price and stock.
 */

export interface AskAbout {
  title: string;
  /** What was tapped, and any limit on its label. */
  about: [label: string, value: string][];
  question: string;
  questionLabel?: string;
}

export interface Pack {
  size: string;
  code?: string;
}

const SILVER: [string, string] = ["Label says", "Ultra San™ is not for silver or silver plate."];

function plainQuestion(p: Product, name?: string): string {
  if (name) return `Is ${p.models?.includes(name) ? `the ${name}` : name} available on Guam, and what does it cost?`;
  if (p.program) return p.program.replace(/\?$/, ", and what does it cost?");
  if (p.models) return `Which ${p.inAsk} do you have on Guam, and what do they cost?`;
  if (p.inAsk) return `What do you have on Guam for ${p.inAsk}, and what does it cost?`;
  return `${p.be ?? "Is"} ${p.name} available on Guam, and what ${p.be?.startsWith("Are") ? "do they" : "does it"} cost?`;
}

/** The Ask button on a row, or one of its packs. */
export function askAboutProduct(p: Product, typed = "", pack?: Pack): AskAbout {
  // One thing named inside the row, like Lime-A-Way or a model, is what this is about.
  const inside = typed ? namedIn(ruledOut(typed).rest).filter((n) => n.p === p && n.says !== p.name) : [];
  const name = inside.length === 1 ? inside[0]!.says : undefined;
  const only = onlyNames(typed);
  return {
    title: `Ask about ${name ?? p.inAsk ?? p.name}`,
    about: [
      [p.program ? "Program" : "Product", name && p.models ? `${name} dish machine` : (name ?? p.name)],
      ...(pack ? [["Pack", pack.code ? `${pack.size} (${pack.code})` : pack.size] as [string, string]] : []),
      ...(p.caution ? [p.caution] : []),
      ...(p.id !== "ultra-san" && needs(typed).includes("silver") ? [SILVER] : []),
    ],
    question: typed && only?.p !== p ? typed : plainQuestion(p, only?.code ? `${pack?.code ?? only.code}, ${p.name},` : name),
  };
}

export const askAboutStrips = (typed: string): AskAbout => ({
  title: "Ask about test strips",
  about: [["About", "Test strips"]],
  question: typed || "Which test strips fit our sanitizer?",
});

/** What was typed, and nothing else. */
export const askAnything = (typed = ""): AskAbout => ({ title: "Ask a question", about: [], question: typed });

export const askAboutPad = (pad: Pad): AskAbout => ({
  title: `Ask about ${pad.inAsk}`,
  about: [pad.program ? ["Program", pad.program] : ["About", pad.name]],
  question: `What do you have on Guam for ${pad.inAsk}?`,
});

/** The chart has six numbers and a kit can show others, so only the cook can say what it read. */
export const askAboutReading = (test: StripTest): AskAbout => ({
  title: "Ask about this reading",
  about: [
    ["Test", `${test.place}, ${test.strip.toLowerCase()}`],
    ["Product", test.product],
    ["Label says", test.caution],
  ],
  question: "",
  questionLabel: "What did your kit read, and what do you need to know?",
});
