import { ask as copy, type Pair } from "./copy";
import { line } from "./goods";
import type { Lang, Subject } from "./lang";

export type Route = "either" | "air" | "sea";

const plain = (pair: Pair, lang: Lang) => pair[lang].replaceAll("|", "");
const prompts = (lang: Lang) => copy.openingPrompts.map((prompt) => plain(prompt, lang));

/** What the message box opens with: the buyer's own text, word for word, or one plain question about a thing they picked. */
export function starter(subject: Subject, lang: Lang): string {
  if ("product" in subject) return "";
  if (subject.text) return subject.text;
  if ("topic" in subject) return subject.topic === "opening" ? [plain(copy.openingQuestion, lang), "", ...prompts(lang).map((prompt) => `${prompt} `)].join("\n") : "";
  const food = line(subject.lines[0]!).group === "food";
  if (subject.word) return plain(food ? copy.foodQuestion : copy.goodsQuestion, lang);
  return plain(food ? copy.foodLineQuestion : copy.goodsLineQuestion, lang);
}

/** What the inquiry is about, in the buyer's own words where they named the thing. */
export function about(subject: Subject, lang: Lang): string {
  if ("product" in subject) return subject.product.trim();
  if ("topic" in subject) return plain(subject.topic === "opening" ? copy.opening : copy.general, lang);
  const names = subject.lines.map((id) => plain(line(id).name, lang)).join(lang === "ja" ? "、" : ", ");
  if (!subject.word) return names;
  return lang === "ja" ? `${names}（${subject.word}）` : `${names} (${subject.word})`;
}

/**
 * Only what is on the form, with their words under a label of ours. A route nobody tapped, or a prompt
 * nobody filled in, stays out of it.
 */
export function message(subject: Subject, lang: Lang, form: { route: Route; text: string; business: string; reply: string }): string {
  const colon = lang === "ja" ? "：" : ": ";
  const blank = new Set(prompts(lang));
  const text = ("topic" in subject && subject.topic === "opening" ? form.text.split("\n").filter((row) => !blank.has(row.trim())).join("\n") : form.text).trim();
  return [
    `${plain("topic" in subject ? copy.matter : copy.item, lang)}${colon}${about(subject, lang)}`,
    ...(form.route === "either" ? [] : [`${plain(copy.routeLine, lang)}${colon}${plain(copy[form.route], lang)}`]),
    "",
    ...(text ? [plain(copy.fromSite, lang), text, ""] : []),
    form.business.trim(),
    form.reply.trim(),
  ].join("\n");
}
