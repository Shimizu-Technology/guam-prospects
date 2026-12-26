import { createContext, useContext } from "react";
import { CAB, itemById, type Cut, type Item } from "./data";
import { inOrder, plainly, purposed, read, type Typed, type Want } from "./find";
import type { Island } from "./island";

export interface Ask {
  title: string;
  /** What the question is about, or null when the buyer hasn't said yet. */
  item: string | null;
  question?: string;
  /** An island they typed in the search. */
  island?: Island | null;
}

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** Things made one at a time, so the question says "for tacos". */
const MEALS = /\b(?:sandwich|taco|burrito|quesadilla|fajita|skewer|kebab|kabob|gyro|sub|wrap|salad|cheesesteak|appetizer|curry bowl)$/i;
const holds = (inside: string, word: string) => ` ${inside.toLowerCase()} `.includes(` ${word.toLowerCase()} `);

/** What's left to settle: the choice only this cut has, then pack and price. Anything they've said already isn't asked again. */
function rest(typed: Typed, want: Want | undefined, item?: Cut): string {
  const bones = (want?.what ?? []).flatMap((p) => (p.is.is === "spec" ? [p.is.say] : []));
  const settled = item?.id === "tomahawk" ? bones.some((b) => /^\w+-bone$/.test(b)) : bones.some((b) => /bone|flanken/.test(b));
  const lines = [
    !settled && item?.choice,
    !typed.price && (want?.packed === "pack" ? "At what price?" : want?.packed ? "How is that packed, and at what price?" : "Which pack sizes, and at what price?"),
    typed.counts.length > 0 && `I need ${typed.counts.join(" and ")}.`,
    typed.when && `I need it ${typed.when}.`,
    typed.service.length > 0 && `I’m also asking about ${typed.service.join(" and ").toLowerCase()}.`,
  ];
  return lines.filter(Boolean).join(" ");
}
/** One plain sentence about the thing, with the price in it when that's what they came for. */
const about = (typed: Typed, thing: string, packed: Want["packed"] = "") =>
  typed.price ? `What’s the price of ${thing}${packed === "pack" ? "" : packed ? ", and how is that packed" : ", and which pack sizes do you have"}?` : `Do you have ${thing}?`;

/** The words around a cut's name: "two-bone", "10 lb", "for tacos". */
function wordsAround(want: Want, cut: Cut) {
  const at = want.what.findIndex((p) => p.is.is === "cut" || p.is.is === "dish" || p.is.is === "part");
  const side = (from: number, to: number) =>
    want.what
      .slice(from, to < 0 ? undefined : to)
      .filter((p) => p.is.is === "plain" || p.is.is === "unknown")
      .map((p) => p.text);
  const specs = want.what.flatMap((p) => (p.is.is === "spec" || p.is.is === "grade" ? [p.is.say] : p.is.is === "diet" ? [p.text.toLowerCase()] : []));
  const label = want.what.find((p) => p.is.is === "cab");
  if (label && at >= 0) specs.push(/^c/i.test(label.text) ? CAB : label.text);
  const dish = want.what.map((p) => p.is).find((s) => s.is === "dish" || (s.is === "cut" && s.as && s.ids[0] === cut.id));
  const called = dish && "as" in dish ? dish.as : undefined;
  const steaks = want.what.some((p) => p.is.is === "steak") ? "steaks" : undefined;
  const cook = want.what.some((p) => p.is.is === "use") ? want.what.filter((p) => p.is.is === "use" || p.is.is === "other").map((p) => p.text).join(" ") : undefined;
  const meal = called ?? cook ?? steaks;
  const use = [meal && `for ${meal}`, want.use].filter(Boolean).join(", ");
  return { before: [...specs, ...side(0, at)], after: at < 0 ? [] : side(at + 1, -1), use };
}

function askCut(cut: Cut, typed: Typed, want: Want | undefined): Pick<Ask, "item" | "question"> {
  const line = (...more: string[]) => [cut.name, CAB, ...more].filter(Boolean).join(", ");
  if (!want) return { item: line(), question: `Do you have ${cut.said}? ${rest(typed, want, cut)}` };
  const main = want.what.find((p) => p.is.is === "cut") ?? want.what.find((p) => p.is.is === "dish");
  const called = main && "ids" in main.is ? (main.is.ids ?? []) : [];
  const general = !main;
  const same = general || (main.is.is === "dish" ? called.includes(cut.id) : called[0] === cut.id || (called.includes(cut.id) && want.what.length === 1));
  const other = want.close.includes(cut.id) || want.related.includes(cut.id) ? main !== undefined || want.close.includes(cut.id) : !same || want.what.some((p) => p.is.is === "brand" && p.is.id !== "cab");
  if (other) {
    const theirs = plainly(want);
    return { item: line(theirs), question: `I’m looking for ${theirs}. ${about(typed, cut.said, want.packed)} ${rest(typed, want, cut)}` };
  }
  const { before, after, use } = wordsAround(want, cut);
  const words = [...before.filter((b) => b !== CAB), ...after];
  const thing = [...before, cut.said, ...after].join(" ") + sized(want.sizes);
  return { item: line(...words, ...want.sizes, use), question: `${about(typed, purposed(thing, want, use), want.packed)} ${rest(typed, want, cut)}` };
}
const sized = (sizes: string[]) => sizes.map((s) => (/^(by the |per )?cases?$/i.test(s) ? " by the case" : `, ${s}`)).join("");

function askBrand(item: Exclude<Item, Cut>, typed: Typed, want: Want | undefined): Pick<Ask, "item" | "question"> {
  const product = inOrder((want?.what ?? []).filter((p) => !(p.is.is === "brand" && p.is.id === item.id) && p.is.is !== "part" && !(item.id === "cab" && p.is.is === "cab"))).join(" ");
  const kept = product.split(" ").filter((w) => w && !(item.id === "hawaii-water" ? /^(water|bottled)$/i.test(w) : item.id === "cab" && /^beef$/i.test(w))).join(" ");
  const sizes = want?.sizes ?? [];
  const use = want?.use ?? "";
  const item_ = [item.name, kept && !holds(item.name, kept) ? kept : "", ...sizes, use].filter(Boolean).join(", ");
  const tail = purposed(sized(sizes), { sizes, packed: want?.packed ?? "" }, use);
  if (!kept && !item.itself && !tail && !typed.price) {
    const more = rest(typed, { ...(want as Want), what: [], packed: "" }).replace(/^Which pack sizes, and at what price\? ?/, "");
    return { item: item_, question: `Which ${item.name} products do you have, in what pack sizes, and at what price? ${more}`.trim() };
  }
  const join = tail && !tail.startsWith(",") && !tail.startsWith(" ") ? " " : "";
  const thing = !kept ? (item.itself ?? `${item.name} products`) : item.id === "hawaii-water" ? `${item.name}, ${kept}` : `${item.short} ${kept}`;
  return { item: item_, question: `${about(typed, thing + join + tail, want?.packed)} ${rest(typed, want)}` };
}

/** The question for a cut or brand they picked, carrying everything they typed about it. */
export function askAbout(item: Item, typed: Typed = read("")): Ask {
  // "Tyson, Tyson chicken wings": the fuller one is the question.
  const want = typed.wants.filter((w) => [...w.named, ...w.related, ...w.close, ...w.cook].includes(item.id)).sort((a, b) => b.what.length - a.what.length)[0];
  const { item: line, question } = item.kind === "cut" ? askCut(item, typed, want) : askBrand(item, typed, want);
  return { title: `Ask about ${item.kind === "cut" ? item.said : item.name}`, item: line, question: question?.trim(), island: typed.island };
}

/** The question for exactly what they typed. */
const ASKING = /^(who|when|where|why|how|what)\b/i;
export function askFor(typed: Typed): Ask {
  const wants = typed.wants.filter((w) => w.what.length > 0);
  const what = wants.flatMap((w) => w.what);
  const said = wants.map(plainly);
  const things = said.length > 1 ? `${said.slice(0, -1).join(", ")} and ${said.at(-1)}` : (said[0] ?? "");
  const island = typed.island;
  const line = typed.service.length > 0 || !things ? typed.raw : [things, ...typed.counts].join(", ");
  const thing = things.replace(/, (by the |per )?cases?$/i, " by the case");
  const packed = wants.map((w) => w.packed).find(Boolean) ?? "";
  const tail = rest(typed, { ...(wants[0] as Want), what, packed });
  let question: string;
  const sizes = typed.wants.flatMap((w) => w.sizes);
  if (what.length === 0 && sizes.length > 0 && typed.service.length === 0) question = `What do you have in ${sizes.join(", ")}, and at what price?`;
  else if (!things || ASKING.test(typed.raw) && what.every((p) => p.is.is === "unknown") && !typed.price || (typed.service.length > 0 && what.every((p) => p.is.is === "unknown" || p.is.is === "plain"))) {
    // A question for the office. If they wrote one, it stays exactly as it is.
    const whole = /^(what|when|where|who|how|why|can|could|do|does|are|is|will|would)\b/i.test(typed.raw);
    question = whole ? `${capital(typed.raw).replace(/\bi\b/g, "I").replace(/[?.!\s]+$/, "")}?` : `Can you help with ${typed.raw.replace(/[?.!\s]+$/, "")}?`;
  } else if (what.every((p) => p.is.is === "spec" || p.is.is === "grade" || p.is.is === "diet" || p.is.is === "plain")) question = `What do you have that’s ${thing}, in which pack sizes, and at what price?`;
  else if (what.some((p) => p.is.is === "use") && wants.length === 1 && !typed.price && !wants[0]?.named.length) question = `What do you have for ${thing.replace(MEALS, (meal) => (meal.endsWith("h") ? `${meal}es` : `${meal}s`))}, in which pack sizes, and at what price? ${tail.replace(/^(Which|How is that) pack[^?]*\? ?/, "")}`;
  else question = `${about(typed, thing, packed)} ${tail}`;
  return { title: "Ask sales", item: line, question: question.trim(), island };
}
export const ASK_ANYTHING: Ask = { title: "Ask sales", item: null };

/** The question a line on the Ask page calls for, whether it was picked or typed. */
export function questionFor(line: string): string {
  if (!line.trim()) return "";
  // A picked cut reads "Tomahawk, Certified Angus Beef®". The label isn't a second thing they asked for.
  const typed = read(line.replace(`, ${CAB}`, ""));
  const named = typed.wants.length === 1 ? typed.wants[0]?.named[0] : undefined;
  const main = typed.wants[0]?.what.some((p) => p.is.is === "cut" || p.is.is === "dish" || p.is.is === "brand");
  return (named && main ? askAbout(itemById(named), typed) : askFor(typed)).question ?? "";
}

/** What the buyer has written so far. Kept above the form, so going back from the preview loses nothing. */
export interface Draft {
  item: string;
  /** Null until they change it. Until then the question follows the item. */
  text: string | null;
  /** The question a search or a picked item came with. */
  ready?: string;
  business: string;
  reply: string;
}
/** The island is never in here. It has its own line in the message, so switching it can't leave an old one behind. */
export const textOf = (draft: Draft) => draft.text ?? draft.ready ?? questionFor(draft.item);

/** Who is asking, so a buyer with three questions types it once. Gone when the page is, and never stored. */
let who = { business: "", reply: "" };
export const rememberWho = ({ business, reply }: Draft) => void (who = { business, reply });
export const draftOf = (ask: Ask): Draft => ({ item: ask.item ?? "", text: null, ready: ask.question, ...who });
