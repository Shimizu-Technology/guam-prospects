import { fold } from "../../kit/search.ts";

/** The islands and villages, and which of our two offices a sentence names. Apart from the rest of the words, because every page needs it. */

export const list = (words: string) => new Set(words.trim().split(/\s+/));

const VILLAGES = list(
  "guam tumon tamuning dededo yigo mangilao barrigada hagatna agana sinajana chalan pago ordot asan maina piti agat santa rita sumay talofofo inarajan inalahan merizo malesso umatac humatak yona mongmong toto maite harmon anderson andersen afb malojloj ipan nimitz base navy naval airport gpo",
);
const SAIPAN = list("saipan garapan susupe cnmi capitol kagman kanoa roque tanapag koblerville dandan oleai gualo marpi");
export const EXPORTS = list("chuuk kosrae pohnpei");
export const ELSEWHERE = list("rota tinian palau koror yap majuro marshall marshalls kwajalein fsm hawaii honolulu manila philippines japan korea australia usa mainland island islands micronesia");
export const isPlace = (word: string) => VILLAGES.has(word) || SAIPAN.has(word) || EXPORTS.has(word) || ELSEWHERE.has(word);

/** Which of our two islands they named, by its own name or a village's. */
const ON_SAIPAN = /\b(?:saipan|garapan|susupe|cnmi|capitol hill|navy hill|kagman|96950|chalan (?:kanoa|piao|laulau)|san (?:roque|vicente|antonio|jose)|as lito|tanapag|koblerville|dandan|oleai|gualo rai|marpi)\b/g;
const ON_GUAM = new RegExp(`\\b(?:${[...VILLAGES].filter((v) => !["chalan", "pago", "santa", "rita", "base", "navy", "naval", "airport", "gpo", "toto", "anderson"].includes(v)).join("|")}|chalan pago|santa rita|micronesia mall|969(?:1[0-9]|2[0-9]|3[0-2]))\\b`);
export function placeIn(typed: string): "guam" | "saipan" | undefined {
  const text = fold(typed);
  const rest = text.replace(ON_SAIPAN, " ");
  const guam = ON_GUAM.test(rest);
  return rest !== text ? (guam ? undefined : "saipan") : guam ? "guam" : undefined;
}
const TURNED = "(?:no|not|dont|doesnt|didnt|cant|cannot|wont|never|nor|neither|without|except|instead of|rather than|other than|anywhere but|skip|avoid|isnt|arent|shouldnt|stop)";
/**
 * The office to have ready. With a "no" in the same breath as a place ("do not send this to Saipan", "Guam, not Saipan")
 * none is, and the form asks which.
 */
export function officeFor(typed: string): "guam" | "saipan" | undefined {
  const clauses = typed.toLowerCase().replace(/['’‘`]/g, "").split(/[,;.!?\n()]+/);
  const turned = (clause: string) => {
    const [no] = new RegExp(`\\b${TURNED}\\b.*`).exec(clause.replace(/\bno (?:rush|hurry|problem|later)\b/g, "")) ?? [];
    return no !== undefined && (placeIn(no) !== undefined || new RegExp(`\\b(?:no|not|never)(?: (?:please|thanks|this time|today|ok))?\\s*$`).test(clause) && placeIn(clause) !== undefined);
  };
  // "Saipan? No."
  const answered = clauses.some((clause, i) => placeIn(clause) !== undefined && /^\s*(?:no|nope|never|not)\b(?:\s+(?:thanks|please|this time|today|there))?\s*$/.test(clauses[i + 1] ?? ""));
  return answered || clauses.some(turned) ? undefined : placeIn(typed);
}
