import { answerTo, nameOf } from "./answer.ts";
import { BRAND_GROUPS, type BranchInfo, type PublishedItem } from "./data.ts";
import { officeFor } from "./words.ts";

/**
 * Writes the message. What the buyer typed is the question, exactly, every time and every way in. Our own plain
 * question is only offered beside it. It's in the box from the start when they typed nothing and pressed a button.
 */
export interface AskDraft {
  /** The one item it's about, for the heading: "Ask Guam about Beef Stew". */
  subject?: string;
  about: [label: string, value: string][];
  /** What goes to the office. Left out when they still have to say what they need. */
  question?: string;
  /** Our plain question, for them to add with one tap when the box opens with their own words. Never added for them. */
  suggest?: string;
  /** Already chosen when the button, or what they wrote, named the office. Otherwise the form asks. */
  office?: BranchInfo["id"];
}

const shown = (item: PublishedItem) => `${item.brand} ${item.name}${item.unitShown && `, ${item.unitShown}`}`;
const COUNTS = ["", "", "two", "three", "four", "five", "six"];
/** A whole brand is named once, not item by item. */
function row(items: PublishedItem[], label: string): AskDraft["about"] {
  const said = BRAND_GROUPS.flatMap(({ brand, items: all }) => {
    const here = items.filter((item) => item.brand === brand);
    return all.length > 1 && here.length === all.length ? [`${COUNTS[all.length] ?? all.length} ${brand} ${all[0]?.category === "Beverages" ? "drinks" : "items"}`] : here.map(shown);
  });
  return said.length > 0 ? [[label, said.join("; ")]] : [];
}

const asTyped = (typed: string) => typed.trim() || undefined;
const SUGGEST = "What does this cost, and is it available now?";
const inStock = (item: PublishedItem) => `Do you have ${nameOf(item)} in stock? ${item.unitShown ? "How much is a case, and how many come in it?" : "What size is the can, and how much is a case?"}`;

/**
 * The ask for what's on the line right now. `item` is the product they pressed, if they did. Without one, there's
 * a row only when a single item answers every word they wrote.
 */
export function askFor(typed: string, item?: PublishedItem): AskDraft {
  const answer = item ? undefined : answerTo(typed, true);
  const about = item ?? (answer?.kind === "found" ? answer.items[0] : undefined);
  const plain = about && inStock(about);
  const question = asTyped(typed);
  return { subject: about?.short, about: about ? row([about], "Item") : [], question: question ?? plain, suggest: question && (plain ?? SUGGEST), office: officeFor(typed) };
}

/** For "Something else" and "Not the one you need?": what they wrote, and the ones they've just said it isn't. */
export function askForAnother(typed: string): AskDraft {
  const answer = answerTo(typed, true);
  const items = "items" in answer ? answer.items : [];
  return { about: row(items, items.length > 1 ? "Not these" : "Not this one"), question: asTyped(typed), suggest: asTyped(typed) && SUGGEST, office: officeFor(typed) };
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
