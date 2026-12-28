import { ask as copy, type Pair } from "./copy";
import { line } from "./goods";
import type { Lang, Subject } from "./lang";

export type Route = "either" | "air" | "sea";

const plain = (pair: Pair, lang: Lang) => pair[lang].replaceAll("|", "");

/** What the message box opens with: whatever the buyer typed, word for word, or one plain question about a line they tapped without typing. Empty for anything else. */
export function starter(subject: Subject, lang: Lang): string {
  if ("product" in subject) return "";
  if (subject.text) return subject.text;
  return "topic" in subject ? "" : plain(ourQuestion(subject)!, lang);
}

/** Our plain question for this: what the box opens with for a line tapped by itself, and otherwise what is offered under it. */
export function ourQuestion(subject: Subject): Pair | null {
  if ("line" in subject && !subject.text) return line(subject.line).group === "food" ? copy.foodLineQuestion : copy.goodsLineQuestion;
  if ("topic" in subject && subject.topic === "opening" && !subject.text) return copy.openingQuestion;
  return offerPair(subject);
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
  const name = plain(line(subject.line).name, lang);
  // "Udon, no soba": Udon (Noodles).
  if (subject.as) return subject.bare ? subject.as : lang === "ja" ? `${subject.as}（${name}）` : `${subject.as} (${name})`;
  return name;
}

/** What stands before it. A line that only came close says so, or it would seem to correct what they typed. */
export const label = (subject: Subject) => ("topic" in subject ? copy.matter : "line" in subject && subject.close ? copy.closest : "product" in subject ? copy.named : copy.item);

/** Only what is on the form: everything in the box exactly as it is, under a label of ours. A route nobody tapped stays out of it. */
export function message(subject: Subject, lang: Lang, form: { route: Route; text: string; business: string; reply: string }): string {
  const colon = lang === "ja" ? "：" : ": ";
  const text = form.text.trim() && form.text;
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
