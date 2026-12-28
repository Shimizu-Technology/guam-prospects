import { amount, type Pad, type Product, type Reading, type StripTest } from "./data.ts";

/*
 * What the question sheet opens with. Whatever was typed is the question, letter for letter, spaces and
 * line breaks included, and nothing is added to it. The rows beside it are only what was tapped. A plain
 * question is offered under the box, and goes in it only with a tap. A reading is what was tapped, so its number is there.
 */

export interface AskAbout {
  title: string;
  /** The row that was tapped, so their words can be read against it. */
  item?: string;
  /** What was tapped. */
  about: [label: string, value: string][];
  /** The pack that was tapped, by its own size and code, to read their words against. */
  pack?: string;
  /** A limit on its label. The buyer sees it in the form, and it isn't part of the message. */
  note?: string;
  question: string;
  /** The box opens with their own search, so Remove leaves it alone. */
  typed?: boolean;
  /** A plain question to add with a tap, when the box holds only what was typed. */
  suggest?: string;
}

export interface Pack {
  size: string;
  code?: string;
  also?: string;
}

const SILVER = "Ultra San™ is not for silver or silver plate.";

function plainQuestion(p: Product, name?: string): string {
  if (name) return `Is ${p.models?.includes(name) ? `the ${name}` : name} available on Guam, and what does it cost?`;
  if (p.program) return p.program.replace(/\?$/, ", and what does it cost?");
  if (p.models) return `Which ${p.inAsk} do you have on Guam, and what do they cost?`;
  if (p.inAsk) return `What do you have on Guam for ${p.inAsk}, and what does it cost?`;
  return `${p.be ?? "Is"} ${p.name} available on Guam, and what ${p.be?.startsWith("Are") ? "do they" : "does it"} cost?`;
}

const asTyped = (typed: string, plain: string) => ({ question: typed.trim() ? typed : "", suggest: plain, typed: !!typed.trim() });

const codeIn = (typed: string, code = "") => !!code && typed.replace(/\D/g, " ").split(/\s+/).join("").includes(code.replace(/\D/g, ""));
/** What the search read in the words, when there are any: which of the row's names, and whether silver is part of it. */
export interface Heard {
  names: string[];
  silver: boolean;
}
/** The Ask button on a row, or one of its packs. With words typed, use the one in search.ts, which reads them. */
export function askAboutProduct(p: Product, typed = "", pack?: Pack, closest = false, { names, silver }: Heard = { names: [], silver: false }): AskAbout {
  // One thing named inside the row, like Lime-A-Way or a model, is what this is about.
  const inside = names.filter((says) => says !== p.name);
  const name = inside.length === 1 ? inside[0] : undefined;
  // Ecolab has printed this code for two packs. Tapped, its line on the message has both to confirm. Only typed, asking which is theirs to add.
  const two = pack ? (pack.also ? pack : undefined) : p.packs?.find((k) => k.also && codeIn(typed, k.code));
  const plain = pack?.also ? "What does the confirmed pack cost?" : two ? `Is ${two.code} the ${two.size} or the ${two.also} pack, and what does it cost?` : plainQuestion(p, name);
  const tapped = pack && (pack.code ? `${pack.size} (${pack.code})` : pack.size);
  return {
    title: `Ask about ${name ?? p.inAsk ?? p.name}`,
    item: p.id,
    about: [
      [closest && names.length === 0 ? "Closest item listed" : p.program ? "Program" : "Product", name && p.models ? `${name} dish machine` : (name ?? p.name)],
      ...(pack && tapped ? [["Pack", pack.also ? `Code ${pack.code} · Please confirm ${pack.size} or ${pack.also}` : tapped] satisfies [string, string]] : []),
    ],
    pack: tapped,
    note: [p.caution && `Label says: ${p.caution}`, p.id !== "ultra-san" && silver && SILVER].filter(Boolean).join(" ") || undefined,
    ...asTyped(typed, plain),
  };
}

export const askAboutStrips = (typed: string): AskAbout => ({
  title: "Ask about test strips",
  item: "strips",
  about: [["About", "Test strips"]],
  ...asTyped(typed, "Which test strips fit our sanitizer?"),
});

/** The whole request, with no item. Empty when nothing was typed. Price is offered only when there's something to buy. */
export const askAnything = (typed = "", priced = true): AskAbout => ({
  title: "Ask a question",
  about: [],
  question: typed.trim() ? typed : "",
  typed: !!typed.trim(),
  suggest: !typed.trim() ? "What do you have on Guam, and what does it cost?" : priced ? "What does this cost, and is it available on Guam?" : "Can you call me back about this?",
});

export const askAboutPad = (pad: Pad): AskAbout => ({
  title: `Ask about ${pad.inAsk}`,
  about: [pad.program ? ["Program", pad.program] : ["About", pad.name]],
  ...asTyped("", `What do you have on Guam for ${pad.inAsk}?`),
});

/** The number they tapped is in the question, where they can change it. Each reading keeps its own draft. */
export function askAboutReading(test: StripTest, reading: Reading): AskAbout {
  const read = amount(reading).replace(/\u00a0/g, " ");
  const question = `My ${test.strip.toLowerCase()} read ${read.replace(/^Over/, "over")}. What should I do?`;
  return {
    title: `Ask about ${read}`,
    about: [
      ["Test", `${test.place}, ${test.strip.toLowerCase()}`],
      ["Product", test.product],
    ],
    note: `Label says: ${test.caution}`,
    question,
    suggest: question,
  };
}
