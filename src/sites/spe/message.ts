import { ask as copy, type Pair } from "./copy";
import { line } from "./goods";
import type { Lang, Subject } from "./lang";

export type Route = "either" | "air" | "sea";

const plain = (pair: Pair, lang: Lang) => pair[lang].replaceAll("|", "");

/** The question the form opens with. It fits what was asked about: a whole line, one thing in it, or a product by name. */
export function starter(subject: Subject, lang: Lang): string {
  if ("product" in subject) return plain(copy.nameQuestion, lang);
  if ("topic" in subject) return subject.topic === "opening" ? plain(copy.openingQuestion, lang) : "";
  const food = line(subject.line).group === "food";
  if (subject.word) return plain(food ? copy.foodQuestion : copy.goodsQuestion, lang);
  return plain(food ? copy.foodLineQuestion : copy.goodsLineQuestion, lang);
}

/** What the inquiry is about, in the buyer's own words where they typed any. */
export function about(subject: Subject, lang: Lang): string {
  if ("product" in subject) return subject.product.trim();
  if ("topic" in subject) return plain(subject.topic === "opening" ? copy.opening : copy.general, lang);
  const name = plain(line(subject.line).name, lang);
  if (!subject.word) return name;
  return lang === "ja" ? `${name}（${subject.word}）` : `${name} (${subject.word})`;
}

/** Only what the buyer typed or chose. An untouched air-or-sea choice stays out of it. */
export function message(subject: Subject, lang: Lang, form: { route: Route; text: string; business: string; reply: string }): string {
  const colon = lang === "ja" ? "：" : ": ";
  return [
    `${plain("topic" in subject ? copy.matter : copy.item, lang)}${colon}${about(subject, lang)}`,
    ...("topic" in subject || form.route === "either" ? [] : [`${plain(copy.routeLine, lang)}${colon}${plain(copy[form.route], lang)}`]),
    "",
    form.text.trim(),
    "",
    form.business.trim(),
    form.reply.trim(),
  ].join("\n");
}
