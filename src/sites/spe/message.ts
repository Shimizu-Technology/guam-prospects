import { ask as copy, type Pair } from "./copy";
import { line } from "./goods";
import type { Lang, Subject } from "./lang";

export type Route = "either" | "air" | "sea";

const plain = (pair: Pair, lang: Lang) => pair[lang].replaceAll("|", "");
const prompts = (lang: Lang) => copy.openingPrompts.map((prompt) => plain(prompt, lang));

/** What the message box opens with: the buyer's own text when a search left anything over, or one plain question. */
export function starter(subject: Subject, lang: Lang): string {
  if ("product" in subject) return plain(copy.help, lang);
  if (subject.text) return subject.brief ? `${subject.text}\n${plain(copy.help, lang)}` : subject.text;
  if ("topic" in subject) return subject.topic === "opening" ? [plain(copy.openingQuestion, lang), "", ...prompts(lang).map((prompt) => `${prompt} `)].join("\n") : "";
  const food = line(subject.line).group === "food";
  if (subject.sized) return plain(copy.sizedQuestion, lang);
  if (subject.word) return plain(food ? copy.foodQuestion : copy.goodsQuestion, lang);
  return plain(food ? copy.foodLineQuestion : copy.goodsLineQuestion, lang);
}

/** What the inquiry is about, in the buyer's own words where they named the thing. */
export function about(subject: Subject, lang: Lang): string {
  if ("product" in subject) return subject.product.trim();
  if ("topic" in subject) return plain(subject.topic === "opening" ? copy.opening : copy.general, lang);
  const name = plain(line(subject.line).name, lang);
  if (!subject.word) return name;
  return lang === "ja" ? `${name}（${subject.word}）` : `${name} (${subject.word})`;
}

/** Only what is on the form. A route nobody chose, or a prompt nobody filled in, stays out of it. */
export function message(subject: Subject, lang: Lang, form: { route: Route; text: string; business: string; reply: string }): string {
  const colon = lang === "ja" ? "：" : ": ";
  const blank = new Set(prompts(lang));
  const text = "topic" in subject && subject.topic === "opening" ? form.text.split("\n").filter((row) => !blank.has(row.trim())).join("\n") : form.text;
  return [
    `${plain("topic" in subject ? copy.matter : copy.item, lang)}${colon}${about(subject, lang)}`,
    ...("topic" in subject || form.route === "either" ? [] : [`${plain(copy.routeLine, lang)}${colon}${plain(copy[form.route], lang)}`]),
    "",
    text.trim(),
    "",
    form.business.trim(),
    form.reply.trim(),
  ].join("\n");
}
