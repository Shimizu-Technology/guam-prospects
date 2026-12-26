import { fold } from "../../kit/search.ts";
import { answerTo, gapTo, isAside, nameOf } from "./answer.ts";
import { type BranchInfo, type PublishedItem } from "./data.ts";
import { officeFor } from "./words.ts";

/**
 * Writes the message. What the buyer typed is the question, exactly, every time and every way in. Our own plain
 * question is only offered beside it. It's in the box from the start when they typed nothing and pressed a button.
 */
export interface AskDraft {
  /** Said over the form in place of the usual heading. */
  title?: string;
  /** The one item it's about, for the heading: "Ask Guam about Beef Stew". */
  subject?: string;
  about: [label: string, value: string][];
  /** What goes to the office. Left out when they still have to say what they need. */
  question?: string;
  /** Our plain question, for them to add with one tap when the box opens with their own words. Never added for them. It's here too when the box opens with it, so Remove can take it out. */
  suggest?: string;
  /** The question in the box is ours: they typed nothing. It leaves with the item it's about. */
  ours?: boolean;
  /** Already chosen when the button, or what they wrote, named the office. Otherwise the form asks. */
  office?: BranchInfo["id"];
}

/** The plain name. The brand goes with it when they wrote the brand, or picked the item off the shelf without a word. Its size never does. */
const plainName = (item: PublishedItem, typed: string) => (!typed.trim() || fold(typed).split(" ").includes(item.brand.toLowerCase()) ? nameOf(item) : item.short);
/** The item they picked, and what's different about ours when we could only come close. */
function rowsFor(item: PublishedItem, typed: string): AskDraft["about"] {
  const { near, size } = gapTo(typed, item);
  return [[near ? "Closest item shown" : "Item", plainName(item, typed)], ...(size ? [["Closest size shown", size] satisfies [string, string]] : [])];
}

const asTyped = (typed: string) => typed.trim() || undefined;
const SUGGEST = "What does this cost, and is it available now?";
const inStock = (item: PublishedItem) => `Do you have ${nameOf(item)} in stock? ${item.unitShown ? "How much is a case, and how many come in it?" : "What size is the can, and how much is a case?"}`;

/**
 * The ask for what's on the line right now. `item` is the product they pressed, if they did. Without one, there's
 * a row only when a single item answers every word they wrote.
 */
export function askFor(typed: string, item?: PublishedItem): AskDraft {
  const answer = answerTo(typed, true);
  const about = item ?? (answer.kind === "found" ? answer.items[0] : undefined);
  const plain = about && inStock(about);
  const question = asTyped(typed);
  return { subject: about?.short, about: about ? rowsFor(about, typed) : [], question: question ?? plain, ours: !question && about !== undefined, suggest: !question ? plain : isAside(answer) ? undefined : (plain ?? SUGGEST), office: officeFor(typed) };
}

/** For "Something else" and "Not the one you need?": their words, a neutral title, and nothing about the item they've passed over. */
export function askForAnother(typed: string): AskDraft {
  return { title: "Ask in your own words", about: [], question: asTyped(typed), office: officeFor(typed) };
}

/** With nothing to go on but the box in the sheet, what they write there is the message. */
export function askAsWritten(typed: string): AskDraft {
  return { about: [], question: asTyped(typed), office: officeFor(typed) };
}

export function makeBrandAsk(brand: PublishedItem["brand"]): AskDraft {
  const plain = `Do you carry other ${brand} products?`;
  return { subject: brand, about: [["Brand", brand]], question: plain, suggest: plain, ours: true };
}

export function makeOfficeAsk(branch: BranchInfo): AskDraft {
  return { about: [], office: branch.id };
}

/** Stands over the buyer's words in the message, so a bare "oxtail" reads as a question and the words stay theirs. */
export const LABEL = "Question from the website:";
/** Taken off, the item leaves the title, the rows, the message and the question we offer. */
export const withoutItem = (ask: AskDraft): AskDraft => ({ ...ask, subject: undefined, about: [], suggest: undefined });
/** The message as Guam's office would read it. */
export function messageFor(island: string, about: AskDraft["about"], question: string, from: string): string {
  return [`Office: ${island}`, ...about.map(([label, value]) => `${label}: ${value}`), "", LABEL, question, "", from].join("\n").trim();
}
