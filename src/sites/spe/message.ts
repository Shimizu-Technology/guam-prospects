import { ask as copy, type Pair } from "./copy";
import { line } from "./goods";
import type { Lang, Subject } from "./lang";

export type Route = "either" | "air" | "sea";

const plain = (pair: Pair, lang: Lang) => pair[lang].replaceAll("|", "");
const prompts = (lang: Lang) => copy.openingPrompts.map((prompt) => plain(prompt, lang));

/** What the message box opens with: whatever the buyer typed, word for word, or one plain question about a line they tapped without typing. */
export function starter(subject: Subject, lang: Lang): string {
  if ("product" in subject) return "";
  if (subject.text) return subject.text;
  if ("topic" in subject) return subject.topic === "opening" ? [plain(copy.openingQuestion, lang), "", ...prompts(lang).map((prompt) => `${prompt} `)].join("\n") : "";
  return plain(line(subject.line).group === "food" ? copy.foodLineQuestion : copy.goodsLineQuestion, lang);
}

/** A plain question to offer under the buyer's own words. It goes in only when they tap it. */
export function offerPair(subject: Subject): Pair | null {
  if (!("text" in subject) || !subject.text) return null;
  const kind = "line" in subject ? line(subject.line).group : subject.offer;
  return kind ? (kind === "food" ? copy.foodQuestion : copy.goodsQuestion) : null;
}
export function offer(subject: Subject, lang: Lang): string | null {
  const pair = offerPair(subject);
  return pair && plain(pair, lang);
}
export const add = (text: string, question: string) => [text.trimEnd(), question].filter(Boolean).join("\n");

/** What the inquiry is about: only what they tapped, or the product name they entered. Nothing for a search sent as it stands, which speaks for itself. */
export function about(subject: Subject, lang: Lang): string {
  if ("product" in subject) return subject.product.trim();
  if ("topic" in subject) return subject.text ? "" : plain(subject.topic === "opening" ? copy.opening : copy.general, lang);
  return plain(line(subject.line).name, lang);
}

/** What stands before it. A line that only came close says so, or it would seem to correct what they typed. */
export const label = (subject: Subject) => ("topic" in subject ? copy.matter : "line" in subject && subject.close ? copy.closest : copy.item);

/**
 * Only what is on the form, with their words under a label of ours. A route nobody tapped, or a prompt
 * nobody filled in, stays out of it.
 */
export function message(subject: Subject, lang: Lang, form: { route: Route; text: string; business: string; reply: string }): string {
  const colon = lang === "ja" ? "：" : ": ";
  const blank = new Set(prompts(lang));
  const text = ("topic" in subject && subject.topic === "opening" ? form.text.split("\n").filter((row) => !blank.has(row.trim())).join("\n") : form.text).trim();
  const item = about(subject, lang);
  return [
    ...(item ? [`${plain(label(subject), lang)}${colon}${item}`] : []),
    ...(form.route === "either" ? [] : [`${plain(copy.routeLine, lang)}${colon}${plain(copy[form.route], lang)}`]),
    ...(item || form.route !== "either" ? [""] : []),
    ...(text ? [plain(copy.fromSite, lang), text, ""] : []),
    form.business.trim(),
    form.reply.trim(),
  ].join("\n");
}
