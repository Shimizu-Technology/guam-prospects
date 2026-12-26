import { find } from "../find";
import { about, message, starter } from "../message";
import type { Lang } from "../lang";
import { MESSAGES, SEARCHES } from "./cases";

let wrong = 0;
function expect(what: string, got: string, want: string) {
  if (got === want) return;
  wrong += 1;
  console.log(`${what}\n  want ${JSON.stringify(want)}\n  got  ${JSON.stringify(got)}`);
}

for (const [query, lines, english, japanese] of SEARCHES) {
  const found = find(query);
  const ids = found.map((entry) => entry.line.id + (entry.maybe ? "?" : "")).join(" ");
  const all = found.length > 4 && found.every((entry) => !entry.word) ? `all ${found.every((entry) => entry.line.group === "food") ? "food" : "supplies"}` : "";
  expect(`"${query}" leads to`, all || ids || "nothing", lines);
  const first = found[0];
  const subject = first ? { line: first.line.id, word: first.word } : { product: query };
  expect(`"${query}" asks about (en)`, about(subject, "en"), english);
  expect(`"${query}" asks about (ja)`, about(subject, "ja"), japanese);
}
for (const { subject, route, ...want } of MESSAGES) {
  for (const lang of ["en", "ja"] as Lang[]) {
    expect(`message (${lang})`, message(subject, lang, { route, text: starter(subject, lang), business: "Test Kitchen", reply: "chef@example.com " }), want[lang]);
  }
}
console.log(`${SEARCHES.length} searches and ${MESSAGES.length * 2} messages checked, ${wrong} wrong.`);
if (wrong) throw new Error("Search or message check failed.");
