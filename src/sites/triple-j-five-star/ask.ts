import { createContext, useContext } from "react";
import { CAB, type Item } from "./data";
import { read, type Piece, type Typed } from "./find";
import type { Island } from "./island";
import { KINDS, PRINTED, single } from "./words";

export interface Ask {
  title: string;
  /** The cut or brand they picked, as it's printed. Never anything they typed. */
  about: string | null;
  text: string;
  /** An island they typed in the search. */
  island?: Island | null;
}

export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);

const SIZES = "Which pack sizes, and at what price?";

/** The name in its printed spelling when they misspelled it. Otherwise their own word for it. */
const spelled = (p: Piece) => (p.meant && PRINTED.get(p.meant)?.toLowerCase()) || p.text;
const inKind = (p: Piece, brand: string) => p.words.every((w) => KINDS.some((k) => k.brands.includes(brand) && k.with.has(single(w))));

/**
 * What they want of this item, when every word they typed is part of it. Undefined as soon as one isn't,
 * and then nobody rewrites them.
 */
function thing(item: Item, words: Piece[]): string | undefined {
  // "Wings, nuggets" and "milk chocolate milk" are two things, and one sentence would run them together.
  if (words.some((p) => p.is.is === "comma") || words.filter((p) => p.is.is === "kind").length > 1) return undefined;
  const count = (...kinds: string[]) => words.filter((p) => kinds.includes(p.is.is)).length;
  if (item.kind === "cut") {
    const [only] = words;
    if (words.length === 1 && only?.is.is === "dish") {
      const { as, ids, near } = only.is;
      return as && [...ids, ...(near ?? [])].includes(item.id) ? `${item.said} for ${as}` : undefined;
    }
    const fits = words.every((p) => (p.is.is === "cut" ? p.is.ids[0] === item.id && !p.is.loose : ["spec", "beef", "steak", "cab"].includes(p.is.is)));
    if (!fits || count("cut") !== 1) return undefined;
    return words.map((p) => (p.is.is === "cut" && (p.meant || p.text.toLowerCase() === item.said.toLowerCase()) ? item.said : p.is.is === "cab" && /^cert/i.test(p.text) ? CAB : p.text)).join(" ");
  }
  if (item.id === "cab") return undefined;
  const named = words.filter((p) => p.is.is === "brand");
  const fits = words.every((p) => (p.is.is === "brand" ? p.is.id === item.id : p.is.is === "kind" || (named.length > 0 && ["beef", "steak"].includes(p.is.is)) || inKind(p, item.id)));
  if (!fits || named.length > 1) return undefined;
  if (named.length === 0) {
    const theirs = words.map(spelled).join(" ");
    if (count("kind") === 0) return undefined;
    // "Water from Hawaii Water" says it twice.
    return words.some((p) => item.short.toLowerCase().split(" ").includes(p.words.at(-1) ?? "")) ? theirs : `${theirs} from ${item.short}`;
  }
  if (words.length === 1) return item.itself;
  // "Saag's smoked" doesn't say what.
  if (words.every((p) => p.is.is === "brand" || (p.is.is !== "kind" && inKind(p, item.id) && !["beef", "steak"].includes(p.is.is)))) return undefined;
  // "Wings tyson" is said the other way round.
  return [item.short, ...words.filter((p) => p.is.is !== "brand").map(spelled)].join(" ");
}

/** The first line for something they picked without typing anything. */
function opening(item: Item): string {
  if (item.kind === "brand" && !item.itself) return `Which ${item.name} products do you have, in what pack sizes, and at what price?`;
  const [said, choice] = item.kind === "cut" ? [item.said, item.choice] : [item.itself, undefined];
  return ["Do you have " + said + "?", choice, SIZES].filter(Boolean).join(" ");
}

const ASKING = /[?？]|^(?:can|could|is|are|do|does|did|will|would|may i|may we|get|give|send|tell|show|quote|order|buy|please|pls)\b|\b(?:need|want|looking|how|what|when|where|which|who|why|you|kayo|magkano|meron|mayroon|guaha|kao)\b/i;
/** Their own text, exactly. A few words that don't ask anything get one line under them, always the same one. */
const theirs = (raw: string) => (raw && raw.split(/\s+/).length <= 5 && !ASKING.test(raw) ? `${raw}\nCan you help with this?` : raw);

/**
 * Two ways only. If every word is the item, how much of it, or a filler word, they get one short question.
 * If anything at all is left over, their text goes in exactly as they typed it.
 */
function message(item: Item, typed: Typed): string {
  if (!typed.raw) return opening(item);
  const said = typed.pieces.filter((p) => p.is.is !== "filler");
  const amounts = said.filter((p) => p.is.is === "quantity");
  const words = said.filter((p) => p.is.is !== "quantity");
  // An amount in the middle could belong to either side of it.
  const between = amounts.length === 1 && said[0] !== amounts[0] && said.at(-1) !== amounts[0];
  if (between || amounts.length > 1 || words.length === 0) return theirs(typed.raw);
  if (item.kind === "brand" && amounts.length === 0 && words.length === 1 && words[0]?.is.is === (item.id === "cab" ? "cab" : "brand") && (item.id === "cab" || (words[0].is as { id: string }).id === item.id)) return opening(item);
  const what = thing(item, words);
  if (!what) return theirs(typed.raw);
  const spec = words.some((p) => p.is.is === "spec");
  const choice = item.kind === "cut" && !spec ? item.choice : undefined;
  if (amounts.length === 0) return [`Do you have ${what}?`, choice, SIZES].filter(Boolean).join(" ");
  return [`I need ${amounts[0]?.text.replace(/ of$/i, "")} of ${what}.`, choice, "Which pack sizes do you have, and at what price?"].filter(Boolean).join(" ");
}

/** The question for a cut or brand they picked. */
export function askAbout(item: Item, typed: Typed = read("")): Ask {
  return { title: `Ask about ${item.kind === "cut" ? item.said : item.name}`, about: item.kind === "cut" ? `${item.name}, ${CAB}` : item.name, text: message(item, typed), island: typed.island };
}
/** Their own text and nothing else. */
export const askFor = (typed: Typed): Ask => ({ title: "Ask a question", about: null, text: theirs(typed.raw), island: typed.island });
export const ASK_ANYTHING: Ask = { title: "Ask sales", about: null, text: "" };

/** What the buyer has written so far. */
export interface Draft {
  about: string | null;
  /** What they opened with, so an untouched question can follow another pick. */
  start: string;
  text: string;
  business: string;
  reply: string;
}

/** Who is asking, so a buyer with three questions types it once. Gone when the page is, and never stored. */
let who = { business: "", reply: "" };
/** Each question they changed. It comes back only for the same item and the same search, so nothing they said about one thing turns up under another. */
const drafts = new Map<string, Pick<Draft, "about" | "start" | "text">>();
/** The Ask page has one form of its own, and leaving the page to look something up keeps it. */
export const ASK_PAGE = "page";
const keyFor = (about: string | null, start: string) => JSON.stringify([about, start]);
export function remember({ about, start, text, business, reply }: Draft, key = keyFor(about, start)) {
  who = { business, reply };
  drafts.set(key, { about, start, text });
}
export function draftOf({ about, text }: Ask, key = keyFor(about, text)): Draft {
  return { ...(drafts.get(key) ?? { about, start: text, text }), ...who };
}
