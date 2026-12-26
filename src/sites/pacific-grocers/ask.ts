import { fold } from "../../kit/search.ts";
import { PACKAGE } from "./amounts.ts";
import { answerTo } from "./answer.ts";
import { BRAND_GROUPS, type BranchInfo, type PublishedItem } from "./data.ts";
import { officeFor } from "./words.ts";

/**
 * Writes the message. There are only two: one short question about an item and nothing else, or what the
 * buyer typed, exactly as they typed it. Every button that asks comes through `askFor`.
 */
export interface AskDraft {
  /** The one item it's about, for the heading: "Ask Guam about Beef Stew". */
  subject?: string;
  about: [label: string, value: string][];
  /** What goes to the office. Left out when they still have to say what they need. */
  question?: string;
  /** Already chosen when the button, or what they wrote, named the office. Otherwise the form asks. */
  office?: BranchInfo["id"];
}

const nameOf = (item: PublishedItem) => `${item.brand} ${item.short}`;
const shown = (item: PublishedItem) => `${item.brand} ${item.name}${item.unitShown && `, ${item.unitShown}`}`;
const COUNTS = ["", "", "two", "three", "four", "five", "six"];
/** What we matched, on a row of its own. A whole brand is named once, not item by item. */
function row(items: PublishedItem[], label: string): AskDraft["about"] {
  const said = BRAND_GROUPS.flatMap(({ brand, items: all }) => {
    const here = items.filter((item) => item.brand === brand);
    return all.length > 1 && here.length === all.length ? [`${COUNTS[all.length] ?? all.length} ${brand} ${all[0]?.category === "Beverages" ? "drinks" : "items"}`] : here.map(shown);
  });
  return said.length > 0 ? [[label, said.join("; ")]] : [];
}

const HOW_MANY = String.raw`([1-9]\d{0,3})\s+(cases?|pallets?|cans?|bottles?)`;
const BEFORE = new RegExp(`^${HOW_MANY}\\s+(?:of\\s+)?(?=\\S)`, "i");
const AFTER = new RegExp(`[\\s,]+${HOW_MANY}$`, "i");
/**
 * The short question: only when all they wrote is words printed on this item, with at most one plain whole number and
 * its unit ("3 cases treet"). One word more, a slip in the spelling, a second amount, and it's null.
 */
function shortAsk(typed: string, item: PublishedItem): string | null {
  const text = typed.trim().replace(/[.?!\s]+$/, "");
  const amount = BEFORE.exec(text) ?? AFTER.exec(text);
  const [, count = "", unit = ""] = amount ?? [];
  const holder = unit.toLowerCase().replace(/s$/, "");
  if (amount && ((count === "1") === /s$/i.test(unit) || (/^(?:can|bottle)$/.test(holder) && PACKAGE[item.id]?.holder !== holder))) return null;
  const name = amount ? text.replace(amount[0], "") : text;
  const printed = fold(`${item.brand} ${item.name}`).split(" ");
  const words = fold(name).split(" ").filter(Boolean);
  if (!/^[\p{L}\s()'’-]*$/u.test(name) || new Set(words).size < words.length || (amount && words.length === 0)) return null;
  if (!words.every((word) => printed.includes(word) || printed.includes(word.replace(/e?s$/, "")) || printed.includes(word.replace(/s$/, "")))) return null;
  const thing = amount ? `${count} ${unit.toLowerCase()} of ${nameOf(item)}` : nameOf(item);
  return `Do you have ${thing} in stock? ${item.unitShown ? "How much is a case, and how many come in it?" : "What size is the can, and how much is a case?"}`;
}

/** What they typed, untouched. Nothing is ever added to it. */
const asTyped = (typed: string) => typed.trim() || undefined;

/** The ask for what's on the line right now. `item` is the product they pressed, if they did. Either way it starts from the same words. */
export function askFor(typed: string, item?: PublishedItem): AskDraft {
  const office = officeFor(typed);
  const answer = answerTo(typed, true);
  const items = item ? [item] : "items" in answer ? answer.items : [];
  const only = item ?? (answer.kind === "found" ? answer.items[0] : undefined);
  const about = row(items, only ? "Item" : "Seen on the site");
  return { subject: only?.short, about, question: (only && shortAsk(typed, only)) ?? asTyped(typed), office };
}

/** For "Something else" and "Not the one you need?": what they wrote, and which ones it isn't. */
export function askForAnother(typed: string): AskDraft {
  const answer = answerTo(typed, true);
  const items = "items" in answer ? answer.items : [];
  return { ...askFor(typed), subject: undefined, about: row(items, items.length > 1 ? "Not these" : "Not this one"), question: asTyped(typed) };
}

/** With nothing to go on but the box in the sheet, what they write there is the message. */
export function askAsWritten(typed: string): AskDraft {
  return { about: [], question: asTyped(typed), office: officeFor(typed) };
}

export function makeBrandAsk(brand: PublishedItem["brand"]): AskDraft {
  return { about: [["Brand", brand]], question: `Do you carry other ${brand} products?` };
}

export function makeOfficeAsk(branch: BranchInfo): AskDraft {
  return { about: [], office: branch.id };
}

/** Stands over the buyer's words in the message, so a bare "oxtail" reads as a question and the words stay theirs. */
export const LABEL = "Question from the website:";
/** The message as Guam's office would read it. */
export function messageFor(island: string, about: AskDraft["about"], question: string, from: string): string {
  return [`Office: ${island}`, ...about.map(([label, value]) => `${label}: ${value}`), "", LABEL, question, "", from].join("\n").trim();
}
