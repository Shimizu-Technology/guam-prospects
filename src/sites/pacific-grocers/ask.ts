import { nameOf, type BranchInfo, type PublishedItem } from "./data.ts";
import { officeFor } from "./places.ts";
import { reading } from "./reading.ts";

/**
 * Writes the message. What the buyer typed is the question, exactly, every time and every way in. Our own plain
 * question is only offered beside it, and the box opens empty when they typed nothing.
 */
export interface AskDraft {
  /** Said over the form in place of the usual heading. */
  title?: string;
  /** The one item it's about, for the heading: "Ask Guam about Beef Stew". */
  subject?: string;
  about: [label: string, value: string][];
  /** Their words. Left out when they still have to say what they need. */
  question?: string;
  /** Our plain question, for them to add with one tap. Never added for them, and Remove takes it out with the item. */
  suggest?: string;
  /** The item they picked, so the form can tell when what they write has moved on from it. */
  item?: string;
  /** Already chosen when the button, or what they wrote, named the office. Otherwise the form asks. */
  office?: BranchInfo["id"];
}

/**
 * The name and everything the listing prints under it, on every row, so the office never has to ask which one:
 * "Clorox Toilet Bowl Cleaner, with bleach, Rain Clean, 24 fl oz". Only a word that isn't a name loses its capital.
 */
export const fullName = (item: PublishedItem) => [nameOf(item), ...item.rest.replace(/\u00a0/g, " ").replace(/^(?:Pork|With|Fruit)\b/, (word) => word.toLowerCase()).split(" · ")].filter(Boolean).join(", ");
/** The item they picked. When what they wrote is another thing or another size, its name says it only comes close. */
function rowsFor(item: PublishedItem, typed: string): AskDraft["about"] {
  const { near, size } = reading().gapTo(typed, item);
  return [[near || size ? "Closest item shown" : "Item", fullName(item)]];
}

const asTyped = (typed: string) => typed.trim() || undefined;
const SUGGEST = "What does this cost, and is it available now?";
const inStock = (item: PublishedItem) => `Do you have ${nameOf(item)} in stock? ${item.unitShown ? "How much is a case, and how many come in it?" : "What size is the can, and how much is a case?"}`;

/**
 * The ask for what's on the line right now. `item` is the product they pressed, if they did. Without one, there's
 * a row only when a single item answers every word they wrote.
 */
export function askFor(typed: string, item?: PublishedItem): AskDraft {
  const { answerTo, isAside } = reading();
  const answer = answerTo(typed, true);
  const about = item ?? (answer.kind === "found" ? answer.items[0] : undefined);
  const plain = about && inStock(about);
  const question = asTyped(typed);
  return { subject: about?.short, about: about ? rowsFor(about, typed) : [], question, item: about?.id, suggest: !question ? plain : isAside(answer) ? undefined : (plain ?? SUGGEST), office: officeFor(typed) };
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
  return { subject: brand, about: [["Brand", brand]], suggest: `Do you carry other ${brand} products?` };
}

export function makeOfficeAsk(branch: BranchInfo): AskDraft {
  return { about: [], office: branch.id };
}

/** Stands over the buyer's words in the message, so a bare "oxtail" reads as a question and the words stay theirs. */
export const LABEL = "Question from the website:";
/** Taken off, the item leaves the title, the rows, the message and the question we offer. */
export const withoutItem = (ask: AskDraft): AskDraft => ({ ...ask, subject: undefined, about: [], suggest: undefined, item: undefined });
/** Where our question, once at `start`, is after they type, or -1 when they've changed it and it's theirs. The kit's AskSheet follows it the same way. */
export function follow(before: string, after: string, start: number, ours: string): number {
  if (start < 0) return -1;
  const { length } = ours;
  let same = 0;
  while (same < before.length && same < after.length && before[same] === after[same]) same++;
  if (same >= start + length) return start;
  let tail = 0;
  while (tail < before.length && tail < after.length && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++;
  if (before.length - tail <= start) return start + after.length - before.length;
  // A paste or autocorrect can change both sides at once. While ours was the only copy and it's still there whole, it's ours.
  return before.indexOf(ours) === before.lastIndexOf(ours) ? after.indexOf(ours) : -1;
}
/** The words without our question, wherever it sits among theirs. Every word of theirs stays, even the same sentence typed again. */
export function withoutOurs(text: string, start: number, length: number): string {
  if (start < 0) return text;
  const before = text.slice(0, start);
  const after = text.slice(start + length);
  if (!before.trim()) return after.trimStart();
  if (!after.trim()) return before.trimEnd();
  // "Hey—<ours>—thanks!", "Hey <ours>, thanks": no space where they had none, or before a comma.
  if (/^\s*[,.;:!?)\]”]/.test(after) || (/[^\s\p{L}\p{N},.;:!?)\]]$/u.test(before) && !/^\s/.test(after)) || (!/\s$/.test(before) && /^[^\s\p{L}\p{N}]/u.test(after))) return before.trimEnd() + after.trimStart();
  return /\n[ \t]*$/.test(before) || /^[ \t]*\n/.test(after) ? `${before.trimEnd()}\n${after.trimStart()}` : `${before.trimEnd()} ${after.trimStart()}`;
}
/** The message as Guam's office would read it. */
export function messageFor(island: string, about: AskDraft["about"], question: string, from: string): string {
  return [`Office: ${island}`, ...about.map(([label, value]) => `${label}: ${value}`), "", LABEL, question, "", from].join("\n").trim();
}
