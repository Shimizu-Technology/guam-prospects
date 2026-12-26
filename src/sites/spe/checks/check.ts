import { search } from "../find";
import { LINES, line } from "../goods";
import { add, message, offer, starter } from "../message";
import type { Lang, Subject } from "../lang";
import type { Route } from "../message";
import { INSIDE, LEAVE_OUT, LEFTOVERS, MESSAGES, NOT_THIS, SAME, SEARCHES } from "./cases";
import { outcome } from "./outcome";

let wrong = 0;
const counts: Record<string, number> = {};
function check(group: string, what: string, got: string, want: string) {
  counts[group] = (counts[group] ?? 0) + 1;
  if (got === want) return;
  wrong += 1;
  if (wrong <= 60) console.log(`${group}: ${what}\n  want ${JSON.stringify(want)}\n  got  ${JSON.stringify(got)}`);
}

/** Every way of asking after a search: each line it shows, and the general way in beside them. */
const asks = (query: string): Subject[] => {
  const { found, other } = search(query);
  return [...found.map(({ subject }) => subject), other];
};
const untouched = { route: "either" as Route, business: "Test Kitchen", reply: "chef@example.com" };
const LABEL = { en: "Question from the website:", ja: "ウェブサイトからのお問い合わせ：" };
const ITEM = { en: "About: ", ja: "お問い合わせ品目：" };
const ROUTE = /Air or sea|By air|By sea|輸送のご希望|^航空便$|^船便$/m;

/**
 * Whatever a buyer types is the question, letter for letter, in the draft and in the message. Beside it
 * stands only the line they tapped, under its own name. The question on offer comes after their words, and only when tapped.
 */
function problem(query: string): string | null {
  const typed = query.trim();
  for (const subject of asks(query)) {
    for (const lang of ["en", "ja"] as Lang[]) {
      const draft = starter(subject, lang);
      if (draft !== typed) return `the draft is "${draft}"`;
      const item = "line" in subject ? `${ITEM[lang]}${line(subject.line).name[lang].replaceAll("|", "")}\n\n` : "";
      const whole = (text: string) => `${item}${LABEL[lang]}\n${text}\n\nTest Kitchen\nchef@example.com`;
      const sent = message(subject, lang, { ...untouched, text: draft });
      if (sent !== whole(typed)) return `something was added: ${sent}`;
      const more = offer(subject, lang);
      if (more && message(subject, lang, { ...untouched, text: add(draft, more) }) !== whole(`${typed}\n${more}`)) return "the question on offer changed their words";
      if (item && !more) return "no question on offer";
    }
  }
  return null;
}

// A line tapped with nothing typed opens with the plain question, and no route.
for (const { subject } of search("").found) {
  for (const lang of ["en", "ja"] as Lang[]) {
    const draft = starter(subject, lang);
    check("tapped lines", `${JSON.stringify(subject)} (${lang})`, String(draft.length > 10 && offer(subject, lang) === null && !ROUTE.test(message(subject, lang, { ...untouched, text: draft }))), "true");
  }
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
    if (/^(?:sugar|salt|砂糖|塩|しお|さとう)$/i.test(word)) continue;
    for (const frame of LEAVE_OUT) {
      // Each word with the wording of its own language.
      if (/^[a-z' ]+$/i.test(word) !== /^[a-z{} ]+$/.test(frame)) continue;
      const query = frame.replace("{x}", word);
      const { found, diet, other } = search(query);
      check("foods to leave out", `"${query}"`, `${found.length} ${diet} ${"text" in other && other.text}`, `0 true ${query}`);
    }
  }
}

// Part of a longer word isn't the thing: タコライス isn't rice.
for (const word of new Set(every)) {
  if (/[a-z]/i.test(word)) continue;
  for (const frame of INSIDE) {
    const query = frame.replace("{x}", word);
    const { found, exact } = search(query);
    check("inside a longer word", `"${query}"`, found.length && exact ? ids(query) : "", "");
  }
}

// What was ruled out is never the answer.
for (const [query, never] of NOT_THIS) check("ruled out", `"${query}" without ${never}`, String(ids(query).split(" ").includes(never)), "false");

// The lost-words test, on the draft and the message, whichever way in.
const lost: string[] = [];
const keep = (query: string) => {
  counts["lost words"] = (counts["lost words"] ?? 0) + 1;
  const wrongs = problem(query);
  if (wrongs) lost.push(`${query}: ${wrongs}`);
};
for (const word of new Set(every)) {
  keep(word);
  for (const frame of LEFTOVERS) keep(frame.replace("{x}", word));
}
for (const [query] of SEARCHES) keep(query);
if (lost.length) {
  wrong += lost.length;
  console.log(`lost words: ${lost.length}\n  ${lost.slice(0, 60).join("\n  ")}`);
}

for (const { subject, route, ...want } of MESSAGES) {
  for (const lang of ["en", "ja"] as Lang[]) check("messages", `message (${lang})`, message(subject, lang, { route, text: starter(subject, lang), business: "Test Kitchen", reply: "chef@example.com " }), want[lang]);
}
console.log(`${Object.entries(counts).map(([name, count]) => `${count} ${name}`).join(", ")}: ${wrong} wrong.`);
if (wrong) throw new Error("Search or message check failed.");
