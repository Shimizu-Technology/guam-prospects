import { createContext, useContext } from "react";
import { listOf, slips, type Answer } from "./find";
import { isQuestion } from "./hear";
import { BRANDS, type Brand, type Posted } from "./names";

export interface Question {
  title: string;
  about: [label: string, value: string][];
  question: string;
}

export const AskContext = createContext<(question: Question) => void>(() => {});
export const useAsk = () => useContext(AskContext);

/** A name Cosmos hasn't posted for a good while says so, on the page and in the message. */
const dated = (brand: string, question: string) => {
  const last = BRANDS.find(({ name }) => name === brand)?.last;
  return last ? `Your last ${brand} post is from ${last}. ${question.replace(/^Is it in/, "Is this still in").replace(/^Which products do you have in/, "Which do you still have in")}` : question;
};

export const askBrand = (brand: string): Question => ({
  title: `Ask about ${brand}`,
  about: [["Brand", brand]],
  question: dated(brand, "Which products do you have in, and what sizes can we order?"),
});

export const askItem = (brand: string, item: string, size?: string): Question => ({
  title: `Ask about ${brand}`,
  about: [
    ["Brand", brand],
    ["Product", size ? `${item}, ${size}` : item],
  ],
  question: dated(brand, size ? "Is it in, and can we order it by the case?" : "Is it in, what size is it, and can we order it by the case?"),
});

const CAN_YOU = "Do you carry this, or can you get it?";
/** A brand on the wall, and something Cosmos hasn't shown under it. */
const askWanted = (brand: string, wanted: string): Question => ({
  title: `Ask about ${brand}`,
  about: [
    ["Brand", brand],
    ["Looking for", wanted],
  ],
  question: CAN_YOU,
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
  question: `An older catalog of yours had ${names.length > 3 ? `${names.length} of these, ${names[0]} for one` : listOf(names)}. Do you still carry any?`,
});

export const askThing = (name: string): Question => ({
  title: `Ask about ${name}`,
  about: [["Looking for", name]],
  question: CAN_YOU,
});

/** "Shampoo", when several brands on the wall make it. */
const askWhich = (thing: string): Question => ({
  title: `Ask about ${thing}`,
  about: [["Looking for", thing]],
  question: "Which brands do you have in, and what sizes can we order?",
});

export const askDisplay = (what: string, brands: string): Question => ({
  title: "Ask about a display",
  about: [["About", what], ...(brands ? [["Brand", brands] as [string, string]] : [])],
  question: brands ? `Could we put ${brands} on display, and what would you need from us?` : "Which brands could we put on display, and what would you need from us?",
});
/** From under one of the two drawn displays. */
export const askLike = (display: string): Question => ({ title: "Ask for one like this", about: [["About", `A display like ${display}`]], question: "Could we have one like this in our store, and what would you need from us?" });
export const OUR_STORE = "A display for our store";

/** Nothing in it names a product, so the message is the buyer's own sentence. */
const askCosmos = (typed: string): Question => ({ title: "Ask Cosmos", about: [["About", "A question for Cosmos"]], question: typed });

const LONG = 24;
const about = (name: string, else_ = "it") => `Ask about ${name.length > LONG ? else_ : name.replace(/(\d) (?=[a-z]+$)/i, "$1\u00a0")}`;
/** "Kisses", from "Hershey's Kisses". */
const without = (brand: Brand | undefined, name: string) => (brand && name.startsWith(`${brand.name} `) ? name.slice(brand.name.length + 1) : name);
const named = (brand: Brand, item: Posted) => (item.name.includes(brand.name) || `${brand.name} ${item.name}`.length > 26 ? item.name : `${brand.name} ${item.name}`);

/** The one button under an answer and the message behind it, the same wherever the name was typed. */
export function mainAsk(found: Answer): { button: string; question: Question } {
  const main = pickAsk(found);
  return { ...main, question: inTheirWords(found, main.question) };
}

/** "Honey Nut Cheerios" stays in that order. Without the brand, "brownie mix" gets it in front. */
const fullName = (brand: Brand, name: string) => (name.toLowerCase().includes(brand.name.toLowerCase()) ? name : `${brand.name} ${name}`);

/** The most one request can hold, and what's said as it fills up. */
export const LIMIT = 300;
export const roomLeft = (text: string) => (text.length < LIMIT - 60 ? "" : text.length < LIMIT ? `Room for ${LIMIT - text.length} more characters.` : "That’s all this line holds. You can add more in the message.");

/** Fits on a button or in a line. */
export const brief = (text: string) => (text.length > 34 ? `${text.slice(0, 32).replace(/\s+\S*$/, "")}…` : text);
/** For "Not it?": the words as they came, before any spelling was put right. */
export function askAsTyped(found: Answer): Question {
  const question = askThing(found.thing);
  return found.spoken ? inTheirWords({ ...found, sure: false }, question) : question;
}

const plain = (text: string) =>
  text
    .normalize("NFD")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/(\d ?)(?:ounces?|gallons?|gal)\b/g, (all, amount: string) => amount + (all.includes("ga") ? "gallon" : "oz"))
    .replace(/[^a-z0-9. ]/g, "");
/** Whether every word of it can already be read in the message. */
function shows(question: Question, text: string): boolean {
  const words = plain(question.about.map(([, value]) => value).join(" "));
  const shown = words.replace(/[ .]/g, "");
  return plain(text)
    .split(" ")
    .every((word) => shown.includes(word.replace(/\.|s$/g, "")) || (word.length > 5 && words.split(" ").some((one) => slips(word, one) < 3)));
}

/**
 * Everything the buyer typed reaches Cosmos once. "Laundry soap" gets a line of its own, though the answer
 * is OMO. A whole sentence goes in the question, word for word, and only gets ours after it if it didn't ask one.
 */
function inTheirWords(found: Answer, question: Question): Question {
  const { kind, typed, spoken, diet, sure } = found;
  if (question.question === typed || !typed || (diet && !spoken && found.name.toLowerCase() === diet) || (kind === "all" && !spoken)) return question;
  if (spoken || !sure || diet) {
    if (!spoken && shows(question, typed)) return question;
    if (kind === "display" && typed.split(" ").length < 3) return question;
    if (isQuestion(typed)) {
      const old = question.question.startsWith("This was in an older") ? " It was in an older catalog of yours." : question.question.startsWith("An older catalog") ? ` ${question.question.replace(/ Do you still carry any\?$/, "")}` : "";
      return { ...question, question: `${typed}${old && !/[?!.]$/.test(typed) ? "." : ""}${old}` };
    }
    return { ...question, question: `${typed}${/[?!.]$/.test(typed) ? "" : "."} ${question.question}` };
  }
  // "Lipton", read from "liptn", has been said already.
  const wanted = found.read && found.brands.length === 1 && found.read === found.brands[0]?.name ? found.read : found.read || found.name;
  if (shows(question, wanted) || question.about.some(([label]) => label === "Looking for")) return question;
  return { ...question, about: [...question.about, ["Looking for", wanted]] };
}

function pickAsk(found: Answer): { button: string; question: Question } {
  const { kind, brands, older, name, wanted, typed, diet, pieces, sure } = found;
  const [brand] = brands;
  if (kind === "all") return typed && found.spoken ? { button: "Ask Cosmos", question: askCosmos(typed) } : { button: "Ask about the range", question: askThing("the brands you carry") };
  if (kind === "display") return { button: about(name ? `${name} on display` : "a display", "this display"), question: askDisplay(OUR_STORE, name) };
  if (diet) {
    const label = "Can you check the label for us, and is it in?";
    if (brand) return { button: `Ask about ${brand.name}`, question: { ...askBrand(brand.name), question: label } };
    if (name.toLowerCase() === diet && !/allerg|^(no|without|zero|low)\b|diabetic/.test(diet)) return { button: "Ask Cosmos to check", question: { ...askThing(name), question: `Which of your products are ${diet}?` } };
    return sure && name ? { button: "Ask Cosmos to check", question: { ...askThing(name), question: label } } : { button: "Ask Cosmos to check", question: askCosmos(typed) };
  }
  if (kind === "none") return sure && name ? { button: about(name), question: askThing(name) } : guessable(found) ? { button: about(name), question: askThing(name) } : { button: "Ask Cosmos", question: askCosmos(typed) };
  if (pieces && pieces.length > 1) {
    const each: Question = { title: "Ask about a few things", about: [["Looking for", name]], question: wanted ? "Do you have these in, or can you get them?" : "Which of these do you have in, and what sizes can we order?" };
    return { button: about(name, pieces.length === 2 ? "both" : `all ${pieces.length}`), question: { ...each, title: pieces.length === 2 ? "Ask about both" : `Ask about all ${pieces.length}` } };
  }
  if (kind === "principal" || !brand) {
    if (kind === "principal") return { button: about(name), question: askBrand(name) };
    const [only] = older;
    const same = older.find((one) => one.toLowerCase().replace(/[^a-z0-9]/g, "") === found.text.toLowerCase().replace(/[^a-z0-9]/g, "")) ?? (older.length === 1 ? only : undefined);
    if (same) return { button: about(same), question: askOlder(same) };
    return { button: about(name), question: askOlderOnes(name, older) };
  }
  if (kind === "item") {
    const [only] = older;
    if (only && older.length === 1) return { button: about(without(brand, only)), question: askOlder(only) };
    const whole = fullName(brand, name.includes(brand.name) ? name : wanted);
    return { button: about(whole.length > LONG ? wanted : whole), question: older.length > 1 ? askOlderOnes(whole, older) : askWanted(brand.name, wanted) };
  }
  const thing = found.read || name;
  if (brands.length > 1) return { button: about(thing), question: askWhich(thing) };
  const [item] = found.posted.get(brand.id) ?? [];
  if (item && found.asked.get(brand.id) === 1) return { button: `Ask about ${named(brand, item)}`, question: askItem(brand.name, item.name, item.size) };
  return { button: `Ask about ${brand.name}`, question: askBrand(brand.name) };
}
/** A word or two nobody here knows is most likely a product's name, so it's asked for by that name. */
const guessable = ({ name, business }: Answer) => Boolean(name) && !business && name.split(" ").length < 3;

const THIRD_PARTY = "The sales team can say if they can get it.";
/** What Cosmos has of it, in a line or two. */
export function answerLine(found: Answer): { title: string; line: string } {
  const { kind, brands, older, name, wanted, size, diet, business, pieces } = found;
  const [brand] = brands;
  const here = brand ? `${brand.name} is on the wall.` : "";
  if (diet) {
    const what = /allerg/.test(diet) ? "what’s safe for an allergy" : /^(no|without|zero|low)\b/.test(diet) ? `what’s in it` : `if ${brand ? "it’s" : "anything’s"} ${diet}`;
    return { title: here || "Can’t tell from here", line: `The wall can’t say ${what}. Ask Cosmos to check the label.` };
  }
  if (kind === "display") return { title: name ? `${name} on display` : "A display in your store", line: "Ask what it takes, and what you’d need." };
  if (kind === "none") return business && !found.sure ? { title: "Ask Cosmos", line: "Cosmos takes orders and delivery questions by phone and email." } : { title: "No match on this wall", line: `Ask Cosmos. ${THIRD_PARTY}` };
  if (kind === "principal") return { title: name, line: "Cosmos shows this brand on its home page without naming the products. Ask which it has." };
  if (kind === "older") return { title: "In an older catalog", line: `Cosmos listed ${older.length > 1 ? "these" : "this"} online some time between 2014 and 2020. Ask if ${older.length > 1 ? "they’re" : "it’s"} still around.` };
  if (kind === "item" && brand) {
    if (pieces && pieces.length > 1) return { title: here, line: `Ask about ${wanted.length > 30 ? "the rest" : wanted} too.` };
    if (older.length > 0) return { title: here, line: older.length === 1 ? `An older catalog (2014 to 2020) had ${older[0]}.` : "An older catalog (2014 to 2020) had these. Pick one to ask." };
    if (size) {
      const known = [...new Set(brand.posted.flatMap((item) => item.size ?? []))];
      return { title: here, line: known.length > 0 ? `Listed in ${listOf(known)}. Ask about ${size}.` : `No sizes are listed for it. Ask about ${size}.` };
    }
    return { title: here, line: `Ask about ${wanted}.` };
  }
  return { title: brand?.name ?? "", line: "" };
}
