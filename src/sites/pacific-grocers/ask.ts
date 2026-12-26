import { answerTo, questionFor, requestIn } from "./answer.ts";
import { type BranchInfo, type PublishedItem } from "./data.ts";

export interface AskDraft {
  /** What it's about, for the heading: "Ask Guam about Beef Stew". */
  subject?: string;
  about: [label: string, value: string][];
  /** The question a buyer would ask. Left out when they still have to say what they need. */
  question?: string;
  /** Already chosen when the button named the office. Otherwise the form asks. */
  office?: BranchInfo["id"];
}

const shown = (item: PublishedItem) => `${item.brand} ${item.name}${item.unitShown && `, ${item.unitShown}`}`;

function makeItemAsk(item: PublishedItem): AskDraft {
  return {
    subject: item.short,
    about: [["Brand", item.brand], ["Item", item.name], ...(item.unitShown ? ([["Unit", item.unitShown]] as [string, string][]) : [])],
    question: item.unitShown
      ? `Do you have ${item.brand} ${item.name} in stock, and how many come in a case?`
      : `Do you have ${item.brand} ${item.name} in stock? What size is the can, and how many come in a case?`,
  };
}

/**
 * The ask for what's on the line right now. `item` is the product they pressed Ask under, if they did.
 * Whatever they typed stays in the message, and a size of ours never replaces the one they wrote.
 */
export function askFor(typed: string, item?: PublishedItem): AskDraft {
  const { wanted, whole } = requestIn(typed);
  if (!wanted) return item ? makeItemAsk(item) : { about: [] };
  const answer = answerTo(typed, true);
  const theirs = "items" in answer && (!item || answer.items.includes(item)) ? answer.items : [];
  const only = item ?? (theirs.length === 1 ? theirs[0] : undefined);
  // A whole question says it all by itself.
  const looking: AskDraft["about"] = whole ? [] : [["Looking for", wanted]];
  if (item && theirs.length === 0) return makeItemAsk(item);
  if (only && answer.kind !== "related") {
    const plain = makeItemAsk(only);
    return { ...plain, about: [...looking, ...plain.about], question: whole ? questionFor(typed) : plain.question };
  }
  if (only) return { subject: only.short, about: [...looking, ["Seen on the site", shown(only)]], question: questionFor(typed) };
  return { about: looking, question: questionFor(typed) };
}

/** Exactly what they typed, for "Something else" and "Not the vienna you need?". */
export function askAsTyped(typed: string): AskDraft {
  const { wanted, whole } = requestIn(typed);
  return wanted ? { about: whole ? [] : [["Looking for", wanted]], question: questionFor(typed) } : { about: [] };
}

export function makeBrandAsk(brand: PublishedItem["brand"]): AskDraft {
  return { subject: `other ${brand} products`, about: [["Brand", brand]], question: `Do you carry other ${brand} products, and how are they packed?` };
}

export function makeOfficeAsk(branch: BranchInfo): AskDraft {
  return { about: [], office: branch.id };
}

/** The message as Guam's office would read it. */
export function messageFor(island: string, about: AskDraft["about"], question: string, from: string): string {
  return [`Office: ${island}`, ...about.map(([label, value]) => `${label}: ${value}`), "", question, "", from].join("\n").trim();
}

/** The same question, said on the phone to Saipan. */
export function spokenLine(question: string): string {
  return `Hi, ${question.trim().replace(/^(?:Do|Does|Did|Can|Could|Would|Will|Is|Are|Have|How|What|When|Where|Which|Who|Why|Got)\b/, (word) => word.toLowerCase())}`;
}
