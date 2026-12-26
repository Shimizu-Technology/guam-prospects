import { fold } from "../../kit/search.ts";
import { type Amount } from "./amounts.ts";
import { answerTo, isQuestion, requestIn, type Request } from "./answer.ts";
import { BRAND_GROUPS, type BranchInfo, type PublishedItem } from "./data.ts";
import { FILLER, GREETING, isContext, NEUTRAL, REQUEST } from "./words.ts";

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
function row(items: PublishedItem[], label = "Seen on the site"): AskDraft["about"] {
  const said = BRAND_GROUPS.flatMap(({ brand, items: all }) => {
    const here = items.filter((item) => item.brand === brand);
    return all.length > 1 && here.length === all.length ? [`${COUNTS[all.length] ?? all.length} ${brand} ${all[0]?.category === "Beverages" ? "drinks" : "items"}`] : here.map(shown);
  });
  return said.length > 0 ? [[label, said.join("; ")]] : [];
}

/** What an office needs to answer about the price. An item we've shown without a size gets asked for one. */
function priceOf(items: PublishedItem[], asks: number, amounts: Amount[]): string {
  if (asks > 1) return "How much is a case of each?";
  if (items.length === 1 && !items[0]?.unitShown && !amounts.some((a) => a.kind === "size")) return "What size is the can, and how much is a case?";
  return amounts.some((a) => a.kind === "case-of") ? "How much is a case?" : "How much is a case, and how many come in it?";
}

/** Under a few bare words, "oxtail" or "gluten free snacks". Always this line, whatever they typed, so it can't be wrong. */
export const HELP = "Can you help with this?";
/** What they typed, untouched. A question or a request already says what it wants, so nothing is added to it. */
export function asTyped(typed: string): string {
  const text = typed.trim();
  return text.split(/\s+/).length > 6 || isQuestion(text) || REQUEST.test(text) ? text : `${text}\n${HELP}`;
}

const inStock = (thing: string) => `Do you have ${thing} in stock?`;
function makeItemAsk(item: PublishedItem, amounts: Request["named"][number]["amounts"] = []): AskDraft {
  const thing = [nameOf(item), ...amounts.map((a) => a.typed)].join(", ");
  return {
    subject: item.short,
    about: row([item], "Item"),
    question: `${inStock(amounts.length > 0 ? `${thing},` : thing)} ${priceOf([item], 1, amounts.flatMap((a) => a.amounts))}`,
  };
}

/** Which of the words they wrote aren't printed on the item: none, only misspelled ones, or others. */
function unprinted({ tokens, typed }: Request, item: PublishedItem): "none" | "slips" | "others" {
  const printed = new Set(fold(nameOf(item)).split(" "));
  const wrote = tokens.filter((t) => t.role === "known" || t.role === "neutral");
  if (wrote.some((t) => t.role === "neutral" || !t.words.every((word) => printed.has(word)))) return "others";
  const plain = new Set(fold(typed.replace(/[-/]/g, " ")).split(" "));
  return wrote.some((t) => t.slipped || !t.words.every((word) => plain.has(word) || plain.has(`${word}s`) || plain.has(`${word}es`))) ? "slips" : "none";
}

/**
 * The ask for what's on the line right now. `item` is the product they pressed Ask under, if they did.
 * With every word accounted for, it's one short question. With any word left over, it's what they
 * typed, exactly as they typed it, and what we matched goes on its own row.
 */
export function askFor(typed: string, item?: PublishedItem): AskDraft {
  const request = requestIn(typed);
  const { core, named, whole } = request;
  const office = request.saipan ? ("saipan" as const) : undefined;
  const answer = answerTo(typed, true);
  const items = "items" in answer ? answer.items : [];
  if (item) {
    const run = named.find((r) => r.items.includes(item));
    // Their words are about this one alone only when it's the one thing they named, in a size we've shown.
    if (!run || !items.includes(item) || named.length > 1 || answer.kind === "related") return { ...makeItemAsk(item, answer.kind === "related" ? [] : run?.amounts), office };
    if (!whole) return { subject: item.short, about: row([item], "Item"), question: asTyped(request.typed), office };
    return { ...makeItemAsk(item, run.amounts), office };
  }
  if (!core) return { about: [], office };
  if (!whole) return { about: row(items), question: asTyped(request.typed), office };
  if (isBrand(request) && items.length > 1 && items[0]) return { ...makeBrandAsk(items[0].brand, `Which ${items[0].brand} products do you have in stock?`), office };

  const amounts = named.flatMap((run) => run.amounts);
  const only = items.length === 1 && named.length === 1 ? items[0] : undefined;
  const missing = only ? unprinted(request, only) : "others";
  const flat = amounts.flatMap((a) => a.amounts);
  const units = new Set(items.map((each) => each.unitShown));
  const [unit] = units;
  const seen = answer.kind === "related" && units.size === 1 && unit ? ` I saw the ${unit} on your site.` : "";
  const wrote: AskDraft["about"] = missing === "slips" ? [["You wrote", request.typed]] : [];
  if (only && missing !== "others") {
    const plain = makeItemAsk(only, amounts);
    return { ...plain, about: [...wrote, ...row([only], answer.kind === "related" ? undefined : "Item")], question: `${plain.question}${seen}`, office };
  }
  return { subject: only?.short, about: row(items, only && answer.kind !== "related" ? "Item" : undefined), question: `${inStock(core)} ${priceOf(items, named.length, flat)}${seen}`, office };
}

/** Nothing but a brand's name. */
const isBrand = ({ whole, named, tokens }: Request) => whole && !tokens.some((t) => t.role === "neutral") && named.length === 1 && named[0]?.words.size === 1 && named[0].amounts.length === 0 && named[0].words.has(named[0].items[0]?.brand.toLowerCase() ?? "");

/** For "Something else" and "Not the vienna you need?": what they wrote, and which ones it isn't. */
export function askForAnother(typed: string): AskDraft {
  const request = requestIn(typed);
  const { core, named, whole, typed: all, saipan } = request;
  const [run] = named;
  if (!run) return askFor(typed);
  const office = saipan ? ("saipan" as const) : undefined;
  const brand = run.items[0]?.brand;
  if (brand && isBrand(request)) return { ...makeBrandAsk(brand), office };
  const about = row(run.items, run.items.length > 1 ? "Not these" : "Not this one");
  if (whole && named.length === 1 && run.amounts.length === 0) return { about, question: `Do you have any other ${core}? I saw ${run.items.length === 1 ? "one" : `the ${run.items.length === 2 ? "two" : run.items.length}`} on your site.`, office };
  return { about, question: asTyped(all), office };
}

/** With nothing to go on but the box in the sheet, what they write there is the message. */
export function askAsWritten(typed: string): AskDraft {
  const text = typed.trim();
  return text ? { about: [], question: asTyped(text) } : { about: [] };
}

export function makeBrandAsk(brand: PublishedItem["brand"], question = `Do you carry other ${brand} products?`): AskDraft {
  return { about: [["Brand", brand]], question };
}

export function makeOfficeAsk(branch: BranchInfo): AskDraft {
  return { about: [], office: branch.id };
}

/** The message as Guam's office would read it. */
export function messageFor(island: string, about: AskDraft["about"], question: string, from: string): string {
  return [`Office: ${island}`, ...about.map(([label, value]) => `${label}: ${value}`), "", question, "", from].join("\n").trim();
}

/** Common goods, so "Rice, 50 lb" isn't read out as if Rice were a name. */
const GOODS = new Set(
  "rice egg eggs milk water sugar flour salt pepper oil bread butter cheese chicken beef pork fish shrimp meat meats sausage coffee tea juice soda beer ice paper plastic foam napkins cups plates gloves frozen fresh canned bottled fruit vegetable vegetables cooking soy vinegar noodles beans corn tomato tomatoes onion onions potato potatoes garlic lemon lemonade watermelon mango toilet bleach cleaner bowl dish trash hot cold potted luncheon lunch premium original".split(" "),
);
/** The same question, said on the phone to Saipan. Only the first letter changes, and only when it isn't a name. */
export function spokenLine(question: string): string {
  const said = question.trim().replace(/([.!?])?\s*\n+\s*/g, (_, end = ".") => `${end} `);
  if (GREETING.test(said)) return said;
  const first = /^\p{Lu}[\p{Ll}'’]*/u.exec(said)?.[0] ?? "";
  const word = fold(first);
  const plain = word !== "i" && word !== "im" && word !== "ive" && word !== "id" && word !== "saipan" && word !== "guam" && (FILLER.has(word) || NEUTRAL.has(word) || GOODS.has(word) || isPlain(word));
  return `Hi, ${plain ? said.charAt(0).toLowerCase() + said.slice(1) : said}`;
}
const DAYS = /^(?:mon|tue|wed|thu|fri|sat|sun|christmas|thanksgiving)/;
const PLACES = /^(?:chuuk|kosrae|pohnpei|tumon|tamuning|dededo|yigo|mangilao|barrigada|hagatna|agana|agat|santa|rota|tinian|palau|harmon|merizo)/;
const isPlain = (word: string) => isContext(word) && !DAYS.test(word) && !PLACES.test(word);

