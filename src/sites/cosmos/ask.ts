import { createContext, useContext } from "react";
import { fold } from "../../kit/search";
import { olderOf, run, type Found } from "./find";
import type { Brand, Posted } from "./names";

export interface Question {
  title: string;
  about: [label: string, value: string][];
  question: string;
}

export const AskContext = createContext<(question: Question) => void>(() => {});
export const useAsk = () => useContext(AskContext);

/** The most one request can hold, and what's said as it fills up. */
export const LIMIT = 300;
export const roomLeft = (text: string) => (text.length < LIMIT - 60 ? "" : text.length < LIMIT ? `Room for ${LIMIT - text.length} more characters.` : "That’s all this line holds. You can add more in the message.");

/* ---------- the message ---------- */

type Row = [label: string, value: string];

/** Every typed word can already be read in the rows, so nothing is lost by leaving the text out. A number only counts beside the same word. */
function covered(typed: string, rows: Row[]): boolean {
  const values = rows.map(([, value]) => value);
  if (values.some((value) => run(value) === run(typed))) return true;
  const shown = ` ${values.map(fold).join(" ")} `;
  const words = fold(typed).split(" ");
  return words.every((word, i) => (/^\d+$/.test(word) ? shown.includes(` ${word} ${words[i + 1] ?? "-"} `) || shown.includes(` ${words[i - 1] ?? "-"} ${word} `) : shown.includes(` ${word} `) || shown.includes(` ${word}s `)));
}
/** Sits above the buyer's text in the message. The form hides it, because its box is already labeled. */
const FROM: Row = ["Question from the website", ""];

/** Their words are the whole message, exactly as typed, whenever the rows don't already hold every one of them. */
function sheet(typed: string, rows: Row[], plain: string, title = rows[0] ? `Ask about ${rows[0][1]}` : "Ask a question"): Question {
  return typed && !covered(typed, rows) ? { title, about: [...rows, FROM], question: typed } : { title, about: rows, question: plain };
}

export const askBrand = (brand: Brand, typed = "") => sheet(typed, [["Brand", brand.name]], brand.last ? "Do you still carry this, and what does it cost?" : "Which products are in stock, and what do they cost?");
export const askItem = (brand: Brand, { name, size }: Posted, typed = "") =>
  sheet(typed, [["Brand", brand.name], ...(name === brand.name ? [] : [["Product", size ? `${name}, ${size}` : name] as Row])], brand.last ? "Do you still carry this, and how much is a case?" : "Is this in stock, and how much is a case?");
/** Only ever a full name from the old catalog, because the row says it was in there. */
export const askOlder = (name: string, typed = "") => sheet(typed, [["Older catalog", name]], "This was in an older catalog of yours. Do you still carry it?");
export const askText = (typed: string) => sheet(typed, [], "Which products are in stock, and what do they cost?");

export const askDisplay = (typed = "") => sheet(typed, [["About", "A display for our store"]], "Which brands could we put on display, and what would you need from us?", "Ask about a display");
/** From under one of the two drawn displays. */
export const askLike = (display: string): Question => ({ title: "Ask for one like this", about: [["About", `A display like ${display}`]], question: "Could we have one like this in our store, and what would you need from us?" });

/** The one button under an answer and the message behind it, the same wherever the text was typed. */
export function mainAsk(found: Found): { button: string; question: Question } {
  const { kind, brands, older, typed, posted, asked, missed } = found;
  const [brand] = brands;
  if (kind === "display") return { button: "Ask about a display", question: askDisplay(typed) };
  if (kind === "diet") return { button: "Ask Cosmos to check the label", question: askText(typed) };
  if (kind === "older" && older.length === 1 && !missed) return { button: "Ask about this one", question: askOlder(older[0]!, typed) };
  if (kind === "match" && brand && brands.length === 1 && older.every((name) => olderOf(brand).includes(name))) {
    const [item] = posted.get(brand.id) ?? [];
    return { button: `Ask about ${brand.name}`, question: item && asked.get(brand.id) === 1 && !missed ? askItem(brand, item, typed) : askBrand(brand, typed) };
  }
  return { button: "Ask Cosmos", question: askText(typed) };
}

/* ---------- what the page says about it ---------- */

const brief = (text: string) => (text.length > 34 ? `${text.slice(0, 32).replace(/\s+\S*$/, "")}…` : text);
const PART = "Part of that didn’t match. Ask and we’ll check.";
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

/** A count of what matched, or that nothing did. It never says what's in stock or what a thing is. */
export function status(found: Found): string {
  const { kind, brands, older, missed, read, typed } = found;
  const catalog = `${older.length} ${older.length === 1 ? "name" : "names"} from a 2014–2020 catalog.`;
  const part = missed ? ` ${PART}` : "";
  if (kind === "all") return "";
  if (kind === "older") return `${catalog}${part}`;
  const answer = said(found);
  if (answer) return `${answer.title}${/[.]$/.test(answer.title) ? "" : "."} ${answer.line}`;
  if (kind === "close" || read) return `Closest ${brands.length === 1 ? "match" : "matches"} for “${brief(typed)}”.${part}`;
  return `${brands.length} ${brands.length === 1 ? "brand matches" : "brands match"}.${older.length > 0 ? ` ${catalog}` : ""}${part}`;
}
/** Two words or more that name nothing, like "do you sell to restaurants", can still be sent. */
export const loose = ({ kind, typed }: Found) => kind === "all" && typed.includes(" ");
