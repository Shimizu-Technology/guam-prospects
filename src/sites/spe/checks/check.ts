import { search } from "../find";
import { LINES } from "../goods";
import { message, starter } from "../message";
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
const ROUTE = /Air or sea|By air|By sea|輸送のご希望|^航空便$|^船便$/m;

/**
 * Nothing a buyer types may go missing or change. Either the draft and the finished message are their
 * text, word for word, or the search was a bare name and the name is on the item's row.
 */
function problem(query: string, more: boolean): string | null {
  const typed = query.trim();
  for (const subject of asks(query)) {
    for (const lang of ["en", "ja"] as Lang[]) {
      const draft = starter(subject, lang);
      const sent = message(subject, lang, { ...untouched, text: draft });
      const [row = "", ...rest] = sent.split("\n");
      if ("text" in subject && subject.text !== undefined) {
        if (draft !== typed) return `the draft is "${draft}"`;
        if (rest.join("\n") !== `\n${LABEL[lang]}\n${typed}\n\nTest Kitchen\nchef@example.com`) return `something was added: ${sent}`;
        if (row.includes(typed) && typed.length > 8) return "their words are on the item's row too";
        continue;
      }
      if (more) return `a request became a standard question: ${sent}`;
      if (ROUTE.test(sent)) return "a route nobody tapped";
      const own = "lines" in subject && LINES.filter(({ id }) => subject.lines.includes(id)).some(({ name }) => [name.en, name.ja].some((text) => flat(text) === flat(typed)));
      if (!own && !row.includes(typed)) return `the name is missing: ${row}`;
    }
  }
  return null;
}
const flat = (text: string) => text.replaceAll("|", "").normalize("NFKC").toLowerCase().replace(/\s*(?:&|,|\band\b)\s*/g, " ").trim();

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
const group = new Set(["food", "ingredient", "grocery", "食品", "食材", "食料品", "supply", "supplies", "good", "goods", "nonfood", "用品", "備品", "日用品", "厨房用品・日用品"]);
const lost: string[] = [];
const keep = (query: string, more: boolean) => {
  counts["lost words"] = (counts["lost words"] ?? 0) + 1;
  const wrongs = problem(query, more);
  if (wrongs) lost.push(`${query}: ${wrongs}`);
};
for (const word of new Set(every)) {
  if (!group.has(word.toLowerCase())) keep(word, false);
  for (const frame of LEFTOVERS) keep(frame.replace("{x}", word), true);
}
for (const [query, want] of SEARCHES) if (!group.has(query.toLowerCase())) keep(query, !want.endsWith("short"));
if (lost.length) {
  wrong += lost.length;
  console.log(`lost words: ${lost.length}\n  ${lost.slice(0, 60).join("\n  ")}`);
}

for (const { subject, route, ...want } of MESSAGES) {
  for (const lang of ["en", "ja"] as Lang[]) check("messages", `message (${lang})`, message(subject, lang, { route, text: starter(subject, lang), business: "Test Kitchen", reply: "chef@example.com " }), want[lang]);
}
console.log(`${Object.entries(counts).map(([name, count]) => `${count} ${name}`).join(", ")}: ${wrong} wrong.`);
if (wrong) throw new Error("Search or message check failed.");
