import type { Found } from "./find.ts";
import type { Product } from "./hours";
import type { Island } from "./island";
import { digits, list, SIZE, UNIT } from "./words.ts";

/** One question to MBI: what it's about, line by line, and the question itself. */
export interface Ask {
  title: string;
  about: [label: string, value: string][];
  question: string;
  /** Set when the visitor has already said which office they want. */
  island?: Island;
}

export const fullName = (p: Product): string => (p.brand && p.brand !== p.name ? `${p.brand} ${p.name}` : p.name);

/** A size stays on one line: "8 fl oz", "170 g". */
export const pack = (p: Product): string => (p.pack ?? "").replace(/(\d) (?=(?:fl|oz|g|kg|mL|L|pk|ct|pack|pieces|sticks|servings)\b)/g, "$1\u00a0").replace(/fl oz/g, "fl\u00a0oz").replace(/ × /g, "\u00a0×\u00a0");

/** The only words a message may drop. Never "no", "without", "for", "and", a price, a day, a place or a need. */
export const FILLER = new Set("a an the of please any some is are there in stock hi hello thanks".split(" ").map((w) => list(w)[0] ?? w));
/** Asking whether we have it. "I sell Anchor butter" says something else, so there every word stays. */
export const LEAD_IN =
  /\b(?:do|does|did) (?:you|u|mbi)(?: guys)? (?:have|carry|sell|stock|got)\b|\b(?:have|has) (?:you|mbi) got\b|\b(?:you|u) (?:have|got|carry|sell)\b|\b(?:can|could|may) (?:i|we) (?:get|buy|order|have)\b|\b(?:i|we)(?:[’']d| would)? (?:need|want|like)(?: to (?:buy|order|get))?\b|^\s*(?:need|want|buy|get|looking for)(?![’'\p{L}])/giu;

const QUANTITY = /(?<!\S)\d+(?:,\d{3})*\s*(?:cases?|cs|cartons?|boxes|box|bottles?|cans?|bags?|jars?|tubs?|pallets?|dozens?)(?=[\s,.?!]|$)/gi;
/** Marks that change what a number means: 2%, #10, 80/20, $5. */
const MARKS = /[#%$+@*<>=/~]/g;

/** Every word in it, with "and" kept and a size as one word: "16 oz" is "16oz". */
export const wordsIn = (text: string): string[] =>
  list(
    digits(text)
      .replace(SIZE, (_, n: string, unit: string) => ` ${String(Number(n)).replace(".", "point")}${UNIT[unit.toLowerCase()] ?? unit} `)
      .replace(/(\d)\.(\d)/g, "$1point$2")
      .replace(/&|\b(?:and|n)\b['’]?/gi, " plusand "),
  );

function without(words: string[], some: string[]): string[] {
  const rest = [...words];
  for (const word of some) {
    const at = rest.indexOf(word);
    if (at >= 0) rest.splice(at, 1);
  }
  return rest;
}

/** Goes through what was typed word by word. Whatever this product and its quantity don't say is `left`. */
export function account(p: Product, text: string, started = false): { left: string[]; kind?: string; quantity?: string } {
  const amounts = [...text.matchAll(QUANTITY)].map((m) => m[0]);
  const quantity = amounts.length === 1 ? amounts[0] : undefined;
  const typed = wordsIn((quantity ? text.replace(quantity, " ") : text).replace(LEAD_IN, " "));
  const name = wordsIn(fullName(p));
  // "3 pack and 8 pack" and "four sizes" don't say which one the buyer means.
  // A bare number is the buyer's own count, never the pack's: "10 ice cream cups" isn't "10 × 3.25 fl oz".
  const pack = p.pack && !/ and |sizes/.test(p.pack) ? wordsIn(p.pack).filter((w) => !/^\d+$/.test(w)) : [];
  let left = without(without(typed, name), pack);

  const whole = (p.kinds ?? []).filter((k) => wordsIn(k).every((w) => typed.includes(w)) && wordsIn(k).some((w) => left.includes(w)));
  const kinds = whole.filter((k) => !whole.some((other) => other !== k && ` ${wordsIn(other).join(" ")} `.includes(` ${wordsIn(k).join(" ")} `)));
  const kind = kinds.length === 1 ? kinds[0] : undefined;
  if (kind) left = without(left, wordsIn(kind));

  left = left.filter((w) => !FILLER.has(w));
  const last = typed.at(-1);
  if (started && last && left.length === 1 && left[0] === last && [...name, ...pack].some((w) => w.startsWith(last))) left = [];
  return { left: [...left, ...(text.match(MARKS) ?? [])], ...(kind && { kind }), ...(quantity && { quantity }) };
}

/** Stands above their words in the finished message, and is never part of the text they can edit. */
const FROM_SITE: [string, string] = ["Question from the website", ""];

/** Listed without cuts or kinds, so the question asks for them. */
const FRESH: Record<string, string> = {
  fish: "Which fish do you have in stock, and what’s the price?",
  poultry: "Which cuts of poultry do you have in stock, and what’s the price?",
  "us-beef": "Which cuts of US beef do you have in stock, and what’s the price?",
};

/**
 * A question about one listed product. If the product and a quantity say everything the buyer typed, it's a short
 * plain question. If one word is left over, the question is what they typed, untouched, with the product beside it.
 * `shown` is the one kind the picture shows, when they came from the picture.
 */
export function askAbout(p: Product, from?: Found, shown?: string): Ask {
  const similar = from?.like.includes(p) ?? false;
  const { left, kind, quantity } = account(p, from?.text ?? "", from?.started);
  const title = `Ask about ${p.brand || p.name === "US beef" ? fullName(p) : p.name.toLowerCase()}`;
  if (from && (similar || left.length > 0)) {
    return { title, about: [[similar ? "Closest listed" : "Product", [fullName(p), pack(p)].filter(Boolean).join(", ")], FROM_SITE], question: from.text };
  }
  const about: [string, string][] = [["Product", fullName(p)]];
  if (kind ?? shown) about.push(["Kind", kind ?? shown ?? ""]);
  else if (p.kinds) about.push(["Listed as", p.kinds.join(", ")]);
  if (p.pack) about.push(["Pack", pack(p)]);
  if (quantity) about.push(["Quantity", quantity]);
  return { title, about, question: FRESH[p.id] ?? "Is this in stock, and what’s the price?" };
}

/** Two things that go on one plate, in one question. */
export function askAboutBoth(label: string, a: Product, b: Product): Ask {
  return { title: `Ask about ${label.toLowerCase()}`, about: [["Products", `${fullName(a)}, and ${fullName(b)}`]], question: "Are both of these in stock, and what’s the price of each?" };
}

/** No product picked: what they typed is the whole message. */
export const askFor = (text: string): Ask => ({ title: "Ask a question", about: [FROM_SITE], question: text });
