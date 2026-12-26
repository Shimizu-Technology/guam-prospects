import type { Pad, Product, StripTest } from "./data.ts";
import { namedIn } from "./find.ts";
import { needs } from "./needs.ts";
import { ruledOut } from "./ruled-out.ts";

/*
 * What the question sheet opens with. Whatever was typed is the question, letter for letter, spaces and
 * line breaks included, and nothing is added to it. The rows beside it are only what was tapped. A plain
 * question is offered under the box, and is the question itself only when a row was tapped with nothing typed.
 */

export interface AskAbout {
  title: string;
  /** What was tapped, and any limit on its label. */
  about: [label: string, value: string][];
  question: string;
  questionLabel?: string;
  /** A plain question to add with a tap, when the box holds only what was typed. */
  suggest?: string;
}

export interface Pack {
  size: string;
  code?: string;
  also?: string;
}

const SILVER: [string, string] = ["Silver", "Ultra San™ is not for silver or silver plate."];

function plainQuestion(p: Product, name?: string): string {
  if (name) return `Is ${p.models?.includes(name) ? `the ${name}` : name} available on Guam, and what does it cost?`;
  if (p.program) return p.program.replace(/\?$/, ", and what does it cost?");
  if (p.models) return `Which ${p.inAsk} do you have on Guam, and what do they cost?`;
  if (p.inAsk) return `What do you have on Guam for ${p.inAsk}, and what does it cost?`;
  return `${p.be ?? "Is"} ${p.name} available on Guam, and what ${p.be?.startsWith("Are") ? "do they" : "does it"} cost?`;
}

const asTyped = (typed: string, plain: string) => (typed.trim() ? { question: typed, suggest: plain } : { question: plain, suggest: plain });

const codeIn = (typed: string, code = "") => !!code && typed.replace(/\D/g, " ").split(/\s+/).join("").includes(code.replace(/\D/g, ""));
/** A code Ecolab has printed for two packs says both, whichever the buyer meant. */
function packRows(p: Product, typed: string, pack?: Pack): [string, string][] {
  const both = (k: Pack) => (k.also ? `\nEcolab also prints this code for ${k.also}. Which one is it?` : "");
  if (pack) return [["Pack", `${pack.code ? `${pack.size} (${pack.code})` : pack.size}${both(pack)}`]];
  return (p.packs ?? []).filter((k) => k.also && codeIn(typed, k.code)).map((k) => [`Code ${k.code}`, `Ecolab prints it for ${k.size} and for ${k.also}. Which one is it?`]);
}

/** The Ask button on a row, or one of its packs. `closest` is a row shown because nothing fit all the words. */
export function askAboutProduct(p: Product, typed = "", pack?: Pack, closest = false): AskAbout {
  // One thing named inside the row, like Lime-A-Way or a model, is what this is about.
  const named = typed.trim() ? namedIn(ruledOut(typed).rest).filter((n) => n.p === p) : [];
  const inside = named.filter((n) => n.says !== p.name);
  const name = inside.length === 1 ? inside[0]!.says : undefined;
  const plain = plainQuestion(p, name);
  return {
    title: `Ask about ${name ?? p.inAsk ?? p.name}`,
    about: [
      [closest && named.length === 0 ? "Closest item listed" : p.program ? "Program" : "Product", name && p.models ? `${name} dish machine` : (name ?? p.name)],
      ...packRows(p, typed, pack),
      ...(p.caution ? [p.caution] : []),
      ...(p.id !== "ultra-san" && needs(typed).includes("silver") ? [SILVER] : []),
    ],
    ...asTyped(typed, plain),
  };
}

export const askAboutStrips = (typed: string): AskAbout => ({
  title: "Ask about test strips",
  about: [["About", "Test strips"]],
  ...asTyped(typed, "Which test strips fit our sanitizer?"),
});

/** The whole request, with no item. Empty when nothing was typed. Price is offered only when there's something to buy. */
export const askAnything = (typed = "", priced = true): AskAbout => ({
  title: "Ask a question",
  about: [],
  question: typed.trim() ? typed : "",
  suggest: !typed.trim() ? "What do you have on Guam, and what does it cost?" : priced ? "What does this cost, and is it available on Guam?" : "Can you call me back about this?",
});

export const askAboutPad = (pad: Pad): AskAbout => ({
  title: `Ask about ${pad.inAsk}`,
  about: [pad.program ? ["Program", pad.program] : ["About", pad.name]],
  ...asTyped("", `What do you have on Guam for ${pad.inAsk}?`),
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
