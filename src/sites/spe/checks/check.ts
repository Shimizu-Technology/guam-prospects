import { search } from "../find";
import { LINES } from "../goods";
import { about, message, starter } from "../message";
import type { Lang, Subject } from "../lang";
import { LEAVE_OUT, LEFTOVERS, MESSAGES, SAME, SEARCHES } from "./cases";
import { outcome } from "./outcome";

let wrong = 0;
const counts: Record<string, number> = {};
function check(group: string, what: string, got: string, want: string) {
  counts[group] = (counts[group] ?? 0) + 1;
  if (got === want) return;
  wrong += 1;
  if (wrong <= 60) console.log(`${group}: ${what}\n  want ${JSON.stringify(want)}\n  got  ${JSON.stringify(got)}`);
}

/** Every way of asking after a search: each line it shows, and the by-name option beside them. */
const asks = (query: string): Subject[] => {
  const { found, other } = search(query);
  return [...found.map(({ line, word, sized, text, brief }) => ({ line: line.id, word, sized, text, brief })), other];
};
const preview = (subject: Subject, lang: Lang) => message(subject, lang, { route: "either", text: starter(subject, lang), business: "Test Kitchen", reply: "chef@example.com" });

/** Written apart from the finder's own list: these may go missing from the two ends of a search, and nothing else may. */
const FILLER =
  /^(?:do|does|you|have|has|got|carry|sell|the|an?|any|some|please|need|want|i|we|is|are|there|of|hi|hello|thanks?|すみません|こんにちは|はありますか|ありますか|がありますか|を探しています|探しています|を探してます|が欲しいです|がほしいです|が欲しい|がほしい|が必要です|をお願いします|お願いします|をください|を下さい|ください|下さい|ですか|です|は|が|を|の|も|か|ある|あります)$/i;
const name = (text: string) => flat(text).trim().replace(/\s*[&,]\s*/g, " and ");
const flat = (text: string) => text.normalize("NFKC").toLowerCase();
/** The whole search, or the whole search with nothing but filler taken off its ends. */
function kept(query: string, written: string): boolean {
  if (written.includes(query.trim())) return true;
  const inside = flat(written);
  const parts = flat(query).match(/[a-z0-9'’]+|[^a-z0-9'’]/g) ?? [];
  const filler = (some: string[]) => {
    const rest = some.join("").replace(/[\s?!.,;:。、？！]+/g, " ").trim();
    return rest === "" || rest.split(" ").every((word) => FILLER.test(word)) || FILLER.test(rest.replaceAll(" ", ""));
  };
  for (let from = 0; from < parts.length && filler(parts.slice(0, from)); from += 1) {
    for (let to = parts.length; to > from; to -= 1) {
      if (filler(parts.slice(to)) && inside.includes(parts.slice(from, to).join("").trim())) return true;
    }
  }
  return false;
}

for (const [query, want] of SEARCHES) check("searches", `"${query}"`, outcome(query), want);

// The same thing in kanji, kana, romaji and English leads to the same place.
const ids = (query: string) => search(query).found.map(({ line }) => line.id).sort().join(" ");
for (const words of SAME) for (const word of words) check("same thing, other script", `"${word}" like "${words[0]}"`, ids(word), ids(words[0]!));

// Every word on the list, and every product line's own names, typed the other ways a keyboard can type them.
const swap = (text: string) => text.replace(/[\u3041-\u3096]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
const back = (text: string) => text.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const wide = (text: string) => text.replace(/[!-~]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0xfee0)).replaceAll(" ", "\u3000");
const words = (text = "") => text.split(",").map((word) => word.trim()).filter(Boolean);
const every: string[] = [];
for (const entry of LINES) {
  for (const word of [...[entry.name.en, entry.name.ja, entry.short.en, entry.short.ja].map((name) => name.replaceAll("|", "")), ...words(entry.words), ...words(entry.maybe), ...words(entry.attrs)]) {
    every.push(word);
    check("generated searches", `"${word}" finds ${entry.id}`, String(ids(word).split(" ").includes(entry.id)), "true");
    for (const other of new Set([swap(word), back(word), wide(word), word.toUpperCase(), ` ${word}？`])) check("generated searches", `"${other}" like "${word}"`, ids(other), ids(word));
  }
}

// A food to leave out: list nothing, say so, and send the buyer's words. Sugar and salt are printed facts, not foods to avoid.
for (const entry of LINES) {
  if (entry.group !== "food") continue;
  for (const word of [...words(entry.words), ...words(entry.maybe)]) {
    if (/^(?:sugar|salt)$/i.test(word)) continue;
    for (const frame of LEAVE_OUT) {
      // Each word with the wording of its own language.
      if (/^[a-z ]+$/i.test(word) !== /^[a-z{} ]+$/.test(frame)) continue;
      const query = frame.replace("{x}", word);
      const { found, diet, other } = search(query);
      check("foods to leave out", `"${query}"`, `${found.length} ${diet} ${"text" in other && other.text}`, `0 true ${query}`);
    }
  }
}

// Nothing a buyer types may go missing: the draft and the finished message both carry it.
const lost: string[] = [];
const group = new Set(["food", "ingredient", "grocery", "食品", "食材", "食料品", "supply", "supplies", "good", "goods", "nonfood", "用品", "備品", "日用品"]);
const tryAll = (query: string) => {
  counts["lost words"] = (counts["lost words"] ?? 0) + 1;
  // A question or a request stands alone. A few words get the one fixed line, and only that line.
  const asked = /[?？]|\b(?:how|what|do you|need|want|please)\b|(?:ます|ください|たいです)$/i.test(query);
  for (const subject of asks(query)) {
    for (const lang of ["en", "ja"] as Lang[]) {
      // Typing a line's own name in the other language still names that line.
      if ("line" in subject && !subject.word && !subject.text && (["en", "ja"] as Lang[]).some((either) => name(about(subject, either)) === name(query))) continue;
      const draft = "product" in subject ? `${subject.product}\n${starter(subject, lang)}` : `${about(subject, lang)}\n${starter(subject, lang)}`;
      if (!kept(query, draft) || !kept(query, preview(subject, lang))) return void lost.push(query);
      if ("text" in subject && subject.text && asked && starter(subject, lang) !== query.trim()) return void lost.push(`${query} (something was added)`);
      if ("line" in subject && subject.sized && /What sizes|入数/.test(draft)) return void lost.push(`${query} (asks for sizes again)`);
    }
  }
};
for (const word of new Set(every)) for (const frame of ["{x}", ...LEFTOVERS]) if (!(frame === "{x}" && group.has(word.toLowerCase()))) tryAll(frame.replace("{x}", word));
for (const [query] of SEARCHES) if (!search(query).found.every(({ word, text }) => word === undefined && text === undefined) || search(query).found.length < 5) tryAll(query);
if (lost.length) {
  wrong += lost.length;
  console.log(`lost words: ${lost.length}\n  ${lost.slice(0, 60).join("\n  ")}`);
}

for (const { subject, route, ...want } of MESSAGES) {
  for (const lang of ["en", "ja"] as Lang[]) {
    check("messages", `message (${lang})`, message(subject, lang, { route, text: starter(subject, lang), business: "Test Kitchen", reply: "chef@example.com " }), want[lang]);
  }
}
console.log(`${Object.entries(counts).map(([name, count]) => `${count} ${name}`).join(", ")}: ${wrong} wrong.`);
if (wrong) throw new Error("Search or message check failed.");
