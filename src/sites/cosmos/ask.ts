import { createContext, useContext } from "react";
import type { Answer } from "./find";
import type { Brand, Posted } from "./names";

export interface Question {
  title: string;
  about: [label: string, value: string][];
  question: string;
}

export const AskContext = createContext<(question: Question) => void>(() => {});
export const useAsk = () => useContext(AskContext);

export const askBrand = (brand: string): Question => ({
  title: `Ask about ${brand}`,
  about: [["Brand", brand]],
  question: "Which products do you have in, and what sizes can we order?",
});

export const askItem = (brand: string, item: string, size?: string): Question => ({
  title: `Ask about ${brand}`,
  about: [
    ["Brand", brand],
    ["Product", size ? `${item}, ${size}` : item],
  ],
  question: size ? "Is it in, and can we order it by the case?" : "Is it in, what size is it, and can we order it by the case?",
});

/** A brand on the wall, and something Cosmos hasn't shown under it. */
const askWanted = (brand: string, wanted: string): Question => ({
  title: `Ask about ${brand}`,
  about: [
    ["Brand", brand],
    ["Looking for", wanted],
  ],
  question: "Do you carry this, or can you get it?",
});

/** Only ever a full name from the old catalog, because the message says it was in there. */
export const askOlder = (name: string): Question => ({
  title: `Ask about ${name}`,
  about: [["Product", name]],
  question: "This was in an older catalog of yours. Do you still carry it?",
});

/** Several full names from the old catalog. */
const askOlderOnes = (wanted: string, names: string[]): Question => ({
  title: `Ask about ${wanted}`,
  about: [["Looking for", wanted]],
  question: `An older catalog of yours had ${names.length > 3 ? `${names.length} of these, ${names[0]} for one` : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`}. Do you still carry any?`,
});

export const askThing = (name: string): Question => ({
  title: `Ask about ${name}`,
  about: [["Looking for", name.replace(/[“”]/g, "")]],
  question: "Do you carry this, or can you get it?",
});

/** "Shampoo", when several brands on the wall make it. */
const askWhich = (thing: string): Question => ({
  title: `Ask about ${thing}`,
  about: [["Looking for", thing]],
  question: "Which brands do you have in, and what sizes can we order?",
});

const LONG = 22;
/** Fits a button, or it's called "it". */
const short = (name: string) => (name.length > LONG ? "it" : name);
/** "Kisses", from "Hershey's Kisses". */
const without = (brand: Brand | undefined, name: string) => (brand && name.startsWith(`${brand.name} `) ? name.slice(brand.name.length + 1) : name);
const named = (brand: Brand, item: Posted) => (item.name.includes(brand.name) || `${brand.name} ${item.name}`.length > 26 ? item.name : `${brand.name} ${item.name}`);

/** The one button under an answer, the same wherever the name was typed. */
export function mainAsk(found: Answer, typed: string): { label: string; question: Question } {
  const main = pickAsk(found, typed);
  return { ...main, question: inTheirWords(found, main.question) };
}

/** "Honey Nut Cheerios" stays in that order. Without the brand, "brownie mix" gets it in front. */
const fullName = (brand: Brand, text: string, wanted: string) => {
  const at = text.toLowerCase().indexOf(brand.name.toLowerCase());
  return at < 0 ? `${brand.name} ${wanted}` : text.slice(0, at) + brand.name + text.slice(at + brand.name.length);
};

const plain = (text: string) =>
  text
    .normalize("NFD")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9. ]/g, "");
/** "Laundry soap" stays in the message, though the answer is OMO. The brand's own name isn't said twice. */
function inTheirWords(found: Answer, question: Question): Question {
  const wanted = found.brands.length === 1 && found.read === found.brands[0]?.name ? found.read : found.read || found.text;
  const shown = plain(question.about.map(([, value]) => value).join(" "));
  const run = shown.replace(/[ .]/g, "");
  const missing = plain(wanted)
    .split(" ")
    .some((word) => word && !run.includes(word.replace(/\.|s$/g, "")));
  if (!missing || found.kind === "all" || question.about.some(([label]) => label === "Looking for")) return question;
  return { ...question, about: [...question.about, ["Looking for", wanted]] };
}

function pickAsk(found: Answer, typed: string): { label: string; question: Question } {
  const { kind, brands, older, name, wanted } = found;
  const [brand] = brands;
  if (kind === "none") return { label: short(name), question: askThing(name) };
  if (kind === "principal" || !brand) {
    if (kind === "principal") return { label: name, question: askBrand(name) };
    const same = older.find((one) => one.toLowerCase().replace(/[^a-z0-9]/g, "") === typed.toLowerCase().replace(/[^a-z0-9]/g, "")) ?? (older.length === 1 ? older[0] : undefined);
    if (same) return { label: short(same), question: askOlder(same) };
    return { label: short(name), question: askOlderOnes(name.replace(/[“”]/g, ""), older) };
  }
  if (kind === "item") {
    const [only] = older;
    if (only && older.length === 1) return { label: short(without(brand, only)), question: askOlder(only) };
    return { label: short(wanted), question: older.length > 1 ? askOlderOnes(fullName(brand, found.text, wanted), older) : askWanted(brand.name, wanted) };
  }
  if (kind === "all") return { label: "the range", question: askThing("the brands you carry") };
  const thing = found.read || name.replace(/[“”]/g, "");
  if (brands.length > 1) return { label: short(thing), question: askWhich(thing) };
  const [item] = found.posted.get(brand.id) ?? [];
  if (item && found.asked.get(brand.id) === 1) return { label: named(brand, item), question: askItem(brand.name, item.name, item.size) };
  return { label: brand.name, question: askBrand(brand.name) };
}

/** What Cosmos has of it, in a line or two. */
export function answerLine(found: Answer): { title: string; line: string } {
  const { kind, brands, older, name, wanted } = found;
  const [brand] = brands;
  if (kind === "none") return { title: name.length > LONG ? "Not on the wall" : `No ${name} here`, line: "The sales team can tell you if they can get it." };
  if (kind === "principal") return { title: name, line: "Cosmos shows this brand on its home page without naming the products. Ask which it has." };
  if (kind === "older") return { title: "In an older catalog", line: `Cosmos listed ${older.length > 1 ? "these" : "this"} online some time between 2014 and 2020. Ask if ${older.length > 1 ? "they’re" : "it’s"} still around.` };
  if (kind === "item" && brand) {
    if (older.length === 0) return { title: `${brand.name} is here.`, line: `Ask about ${wanted}.` };
    return { title: `${brand.name} is here.`, line: older.length === 1 ? `An older catalog (2014 to 2020) had ${older[0]}.` : "An older catalog (2014 to 2020) had these. Pick one to ask." };
  }
  return { title: brand?.name ?? "", line: "" };
}
