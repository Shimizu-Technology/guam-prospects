import { createContext, useContext } from "react";
import { olderOf, type Found } from "./find";
import type { Brand, Posted } from "./names";

export interface Question {
  title: string;
  about: [label: string, value: string][];
  question: string;
  /** Above the buyer's own text in the message. */
  label?: string;
  /** Our plain question, which they can add with a tap. */
  suggest?: string;
}

export const AskContext = createContext<(question: Question) => void>(() => {});
export const useAsk = () => useContext(AskContext);

/** The most one request can hold, and what's said as it fills up. */
export const LIMIT = 300;
export const roomLeft = (text: string) => (text.length < LIMIT - 60 ? "" : text.length < LIMIT ? `Room for ${LIMIT - text.length} more characters.` : "That’s all this line holds. You can add more in the message.");

/* ---------- the message ---------- */

type Row = [label: string, value: string];

/** Whatever they typed is the question, exactly, with ours offered under it. When they only tapped, it starts with ours. */
const sheet = (typed: string, rows: Row[], ours: string, title = rows[0] ? `Ask about ${rows[0][1]}` : "Ask a question"): Question =>
  typed ? { title, about: rows, question: typed, label: "Question from the website:", suggest: ours } : { title, about: rows, question: ours };

export const askBrand = (brand: Brand, typed = "") => sheet(typed, [["Brand", brand.name]], brand.last ? "Do you still carry this, and what does it cost?" : "Which products are in stock, and what do they cost?");
export const askItem = (brand: Brand, item: Posted, typed = "") =>
  sheet(typed, [["Brand", brand.name], ...(item.name === brand.name ? [] : [["Product", item.size ? `${item.name}, ${item.size}` : item.name] as Row])], brand.last ? "Do you still carry this, and how much is a case?" : "Is this in stock, and how much is a case?");
/** Only ever a full name from the old catalog, because the row says it was in there. */
export const askOlder = (name: string, typed = "") => sheet(typed, [["Older catalog", name]], "This was in an older catalog of yours. Do you still carry it?");
export const askText = (typed: string, ours = "What’s in stock, and what does it cost?") => sheet(typed, [], ours);
export const askDisplay = (typed = "") => sheet(typed, [["About", "A display for our store"]], "Which brands could we put on display, and what would you need from us?", "Ask about a display");
/** From under one of the two drawn displays. */
export const askLike = (display: string): Question => ({ title: "Ask for one like this", about: [["About", `A display like ${display}`]], question: "Could we have one like this in our store, and what would you need from us?" });

/** The one button under an answer and the message behind it, the same wherever the text was typed. It only names a brand when that's all they asked about. */
export function mainAsk({ kind, brands, older, typed, missed, picked }: Found): { button: string; question: Question } {
  const [brand] = brands;
  if (kind === "display") return { button: "Ask about a display", question: askDisplay(typed) };
  if (kind === "diet") return { button: "Ask Cosmos to check the label", question: askText(typed, "Could you check the label and tell me what it says?") };
  if (kind === "older" && older.length === 1 && !missed) return { button: "Ask about this one", question: askOlder(older[0]!, typed) };
  if (kind === "match" && brand && brands.length === 1 && (picked || (!missed && older.every((name) => olderOf(brand).includes(name))))) return { button: `Ask about ${brand.name}`, question: askBrand(brand, typed) };
  // Hours and delivery don't have a price.
  return { button: "Ask Cosmos", question: kind === "service" || kind === "all" ? askText(typed, "What would you need from us to order?") : askText(typed) };
}

/* ---------- what the page says about it ---------- */

export const DATED = (years: string) => `Cosmos posted these in ${years}. Ask if they still carry them.`;

/** When no pack answers it: a heading and one line. */
export function said({ kind, brands, older }: Found): { title: string; line: string } | undefined {
  if (kind === "none") return { title: "We couldn’t match that wording.", line: "Ask us." };
  if (kind === "diet") return { title: "We can’t tell from here.", line: "Ask us." };
  if (kind === "service") return { title: "Ask Cosmos", line: "Cosmos takes orders, product questions and delivery questions by phone and email." };
  if (kind === "principal") return { title: "It’s on Cosmos’s home page", line: "The page shows the name without the products. Ask which it has." };
  if (kind === "display") return { title: "A display in your store", line: brands.length > 0 ? "Ask what it takes." : "Ask which brands could go on display, and what it takes." };
  if (kind === "older") return { title: "In an older catalog", line: `Cosmos listed ${older.length > 1 ? "these" : "this"} online some time between 2014 and 2020. Ask if ${older.length > 1 ? "they’re" : "it’s"} still around.` };
  return undefined;
}

/** How many there are when every word was understood. Otherwise, that these come closest and nothing they typed is lost. */
export function status(found: Found): string {
  const { kind, brands, older, left, read } = found;
  if (kind === "all") return "";
  const answer = kind === "older" ? undefined : said(found);
  if (answer) return `${answer.title}${/[.]$/.test(answer.title) ? "" : "."} ${answer.line}`;
  const catalog = older.length > 0 ? `${older.length} ${older.length === 1 ? "name" : "names"} from a 2014–2020 catalog.` : "";
  const close = kind === "close" || left || read;
  const count = kind === "older" || close ? "" : `${brands.length} ${brands.length === 1 ? "brand" : "brands"}.`;
  const closest = close ? `${brands.length + older.length === 1 ? "This comes" : "These come"} closest.` : "";
  return [count, closest, close ? "Your question goes as you typed it." : "", catalog].filter(Boolean).join(" ");
}
/** Two words or more that name nothing, like "do you sell to restaurants", can still be sent. */
export const loose = ({ kind, typed }: Found) => kind === "all" && typed.includes(" ");
