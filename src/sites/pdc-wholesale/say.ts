import { fullName, type Item } from "./data";
import { hasSize, readSizes } from "./sizes";
import { stem } from "./words";

/**
 * What the buyer typed always reaches PDC. A search that is only an item, and at most one plain amount,
 * becomes a short question. When any other word is in it (a day, a second item, "without bones"), their
 * text is the message, exactly as typed, with the item they picked in a row of its own.
 */

/** Ways of asking that say nothing about what's wanted. Whole phrases, so "chicken stock" keeps its stock. */
const OPENING =
  /^(?:(?:hi|hello|hey|hafa adai)(?: there| pdc)? )?(?:(?:(?:do|can|could|would|will) (?:you|u|we|i|pdc)(?: guys)?(?: please)?(?: (?:have|carry|sell|stock|quote|get|order|buy))?|(?:i|we)(?:m| am| are|re| would|d)? (?:need|want|like)(?: to (?:order|buy|get))?|need|want|please|get|order|(?:is|are)(?: there)?)(?: me| us)?(?= |$) ?)+/;
const CLOSING = /(?: (?:please|pls|thanks|thank you|in stock|available|do (?:you|u) (?:have|carry|sell)))+$/;
const SMALL = new Set(["a", "an", "the", "of", "some", "any"]);
const UNITS: Record<string, string> = { lbs: "lb", pound: "lb", pounds: "lb", ounce: "oz", ounces: "oz", count: "ct", liter: "l", liters: "l", grams: "g", gram: "g" };

/** Lowercase, no accents, and signs written one way. */
const plain = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’‘`™®]/g, "").replace(/×/g, "x").replace(/[–—]/g, "-").replace(/&/g, " and ")
    .replace(/(\d)\s*["”]/g, "$1 in ").replace(/(\d)\s*#/g, "$1 lb ").replace(/(\d)\s*([x/-])\s*(?=\d)/g, "$1$2").replace(/[.!?]+(?=\s|$)/g, " ").replace(/\s+/g, " ").trim();
/** Every word, number and sign. A comma counts when something comes after it: that may be a second item. */
const tokens = (text: string) =>
  (text.match(/\d+(?:\.\d+)?(?:[x/-]\d+(?:\.\d+)?)*|\p{L}+|,(?=\s*[\p{L}\d])|[^\s\p{L}\d.,!?'"()\-:_*]/gu) ?? []).map((word) => UNITS[word] ?? stem(word));

/** The words in a search that aren't in what's already on the message. Twice typed has to be there twice. */
export function leftOver(typed: string, there: string): string[] {
  const has = tokens(plain(there));
  const joined = new Set(has.map((word, i) => word + (has[i + 1] ?? "")));
  const said = tokens(plain(typed).replace(OPENING, "").replace(CLOSING, "")).filter((word) => !SMALL.has(word));
  const missing: string[] = [];
  const take = (word: string) => {
    const at = has.indexOf(word);
    if (at >= 0) has.splice(at, 1);
    return at >= 0;
  };
  for (let i = 0; i < said.length; i += 1) {
    const word = said[i] ?? "";
    if (take(word)) continue;
    // "Rib eye" is "ribeye" on the list, and the other way round.
    if (joined.has(word) || (said[i + 1] && take(word + said[i + 1]) && (i += 1))) continue;
    missing.push(word);
  }
  return missing;
}

const COUNTED = "cases?|cs|box(?:es)?|bags?|sacks?|cans?|bottles?|trays?|cartons?|tubs?|jars?|heads?|bunch(?:es)?|crates?|pallets?";
const WEIGHED = "lbs?|pounds?|kgs?|kilos?";
/** One plain whole number and its unit. Never part of a range, a fraction, a price or a date. */
const AMOUNT = new RegExp(`(?<![\\d.,/$@#+x×–-]\\s?)(?<!\\b(?:or|to|under|over|than|about|around|least|most|half|and)\\s)\\b\\d+\\s*(?:${COUNTED}|${WEIGHED})\\b(?!\\s*(?:or|to|-|–|/)\\s*\\d)(?!\\s*(?:or (?:more|less)|minimum))`, "gi");

export interface Said {
  /** "5 cases", as typed. */
  amount?: string;
  /** Their own text, when a short question would leave something out. */
  text?: string;
}
/** How much of a search fits on this item's own rows. */
export function read(typed: string, item?: Item): Said {
  const text = typed.trim();
  if (!text) return {};
  if (!item) return { text };
  // "California or Mexico" on the listing doesn't say which one they asked for.
  const either = /(\w+) or (\w+)/i.exec(item.name)?.slice(1).filter((one) => new RegExp(`\\b${one}\\b`, "i").test(text));
  if (either?.length === 1) return { text };
  const there = `${fullName(item)} ${item.pack}`;
  const covers = (part: string) => leftOver(part, there).length === 0 && readSizes(part).sizes.every((size) => hasSize(there, size) === "each");
  const [amount, second] = [...text.matchAll(AMOUNT)];
  // "10 cases" is how many they want, even of an item printed as "10+ Cases". "40 lb" may just be the pack.
  const counted = amount && !new RegExp(`(?:${WEIGHED})$`, "i").test(amount[0]);
  if (!counted && covers(text)) return {};
  if (!amount || second) return { text };
  const rest = `${text.slice(0, amount.index)} ${text.slice(amount.index + amount[0].length)}`;
  // "Wings 40 lb" may be the pack. "40 lb of wings" is how much they want.
  if (!counted && leftOver(text.slice(0, amount.index), "").length > 0) return { text };
  return covers(rest) ? { amount: amount[0] } : { text };
}
