import { movedOn, search, soFar } from "../find";
import { LISTED as LINES, listed as line } from "../listed";
import { add, message, offer, ourQuestion, starter } from "../message";
import type { Lang, Subject } from "../lang";
import type { Route } from "../message";
import { CANT_TELL, NOT_SURE, EITHER, LEFT_OFF, ANY_NO, HOW_ONLY, INSIDE, LEAVE_OUT, LEAVE_OUT_ROMAJI, LEFTOVERS, MESSAGES, MISSPELLED_NO, NO_BRAND, NO_TRIO, NO_TRIO_WANTED, NOT_A_NO, NOT_THIS, ODD, ON_TAP, OPENINGS, OPENINGS_ENGLISH, ORDERS, ORDERS_ENGLISH, SAME, SEARCHES } from "./cases";
import { NOT_PLAIN, NOT_PLAIN_ENGLISH, NOT_PLAIN_WHOLE, PLAIN, PLAIN_ENGLISH, PLAIN_WHOLE, TOLD } from "./plain";
import { japanese } from "./japanese";
import { lists } from "./lists";
import { names } from "./names";
import { turned } from "./turned";
import { afterTheName, clearNo, pairs, polite } from "./pairs";
import { refused, shows } from "./refused";
import { outcome } from "./outcome";

let wrong = 0;
const counts: Record<string, number> = {};
/** Which of the parts this run does, for the long loops. The rest is quick and always runs. */
const [part = 0, parts = 1] = ((globalThis as { CHECK_PART?: string }).CHECK_PART ?? "0/1").split("/").map(Number);
const mine = (at: number) => at % parts === part;

function check(group: string, what: string, got: string, want: string) {
  counts[group] = (counts[group] ?? 0) + 1;
  if (got === want) return;
  wrong += 1;
  if (wrong <= 60) console.log(`${group}: ${what}\n  want ${JSON.stringify(want)}\n  got  ${JSON.stringify(got)}`);
}

/** Every way of asking after a search: each line it shows, and the general way in beside them. */
const asks = (query: string): Subject[] => {
  const { found, held = [], other } = search(query);
  return [...[...found, ...held].map(({ subject }) => subject), other];
};
const untouched = { route: "either" as Route, business: "Test Kitchen", reply: "chef@example.com" };
const LABEL = { en: "Question from the website:", ja: "お問い合わせ内容：" };
const ITEM = { en: "About: ", ja: "お問い合わせ品目：" };
const CLOSEST = { en: "Closest product line: ", ja: "最も近い品目：" };
const ROUTE = /Air or sea|By air|By sea|ご希望の輸送方法|^航空便$|^船便$/m;

/**
 * Whatever a buyer types is the question, letter for letter, in the draft and in the message. Beside it
 * stands only the line they tapped, under its own name, or as the closest one when that is all it is. The question on offer comes after their words, and only when tapped.
 */
/** A line that also covers something they turned down goes by what they asked for, with its own name after it unless that says it too. */
const titled = (subject: Subject, name: string, lang: Lang) => (!("as" in subject) || !subject.as ? name : subject.bare ? subject.as : lang === "ja" ? `${subject.as}（${name}）` : `${subject.as} (${name})`);
function problem(query: string): string | null {
  const typed = query.trim();
  for (const subject of asks(query)) {
    for (const lang of ["en", "ja"] as Lang[]) {
      const draft = starter(subject);
      if (draft !== typed) return `the draft is "${draft}"`;
      const item = "line" in subject ? `${(subject.close ? CLOSEST : ITEM)[lang]}${titled(subject, line(subject.line).name[lang].replaceAll("|", ""), lang)}\n\n` : "";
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

// A line tapped with nothing typed opens with an empty box. Our question is only offered, and names the line in Japanese.
for (const { subject } of search("").found) {
  for (const lang of ["en", "ja"] as Lang[]) {
    const draft = starter(subject);
    check("tapped lines", `${JSON.stringify(subject)} (${lang})`, String(draft === "" && ourQuestion(subject)![lang].length > 10 && !ourQuestion(subject)!.ja.includes("{") && !ROUTE.test(message(subject, lang, { ...untouched, text: draft }))), "true");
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
const isJapanese = (text: string) => /[\u3041-\u30ff\u3400-\u9fff]/.test(text);
for (const entry of LINES) {
  for (const word of [...[entry.name.en, entry.name.ja, entry.short.en, entry.short.ja].map((name) => name.replaceAll("|", "")), ...words(entry.words), ...words(entry.maybe), ...words(entry.attrs)]) {
    every.push(word);
    // In Japanese what may be on a line shows no card, and neither does a word for what they come in: japanese.ts has both.
    if (isJapanese(word) && (words(entry.maybe).includes(word) || /^(?:パック|骨抜き|粉末|液体)$/.test(word))) continue;
    check("generated searches", `"${word}" finds ${entry.id}`, String(ids(word).split(" ").includes(entry.id)), "true");
    for (const other of new Set([swap(word), back(word), wide(word), word.toUpperCase(), ` ${word}？`])) check("generated searches", `"${other}" like "${word}"`, ids(other), ids(word));
  }
}

// A food to leave out: list nothing, say so, and send the buyer's words. Sugar and salt are printed facts, not foods to avoid.
for (const entry of LINES) {
  if (entry.group !== "food" || !mine(LINES.indexOf(entry))) continue;
  for (const word of [...words(entry.words), ...words(entry.maybe)]) {
    // "Non-alcoholic" is no food to leave out.
    if (/^(?:sugar|salt|砂糖|塩|しお|さとう|non alcohol(?:ic)?|ノンアル(?:コール)?)$/i.test(word)) continue;
    for (const frame of LEAVE_OUT) {
      // Each word with the wording of its own language.
      if (/^[a-z' ]+$/i.test(word) !== /^[a-z{} ]+$/.test(frame)) continue;
      const query = frame.replace("{x}", word);
      const { found, diet, other } = search(query);
      // Japanese has no list of foods to avoid: any of these leaves no card, and the words go along.
      check("foods to leave out", `"${query}"`, `${found.length} ${isJapanese(word) || diet} ${"text" in other && other.text}`, `0 true ${query}`);
    }
  }
}

// The same exclusions in our letters: every food of ours that is typed that way.
for (const entry of LINES) {
  if (entry.group !== "food" || !mine(LINES.indexOf(entry))) continue;
  for (const word of [...words(entry.words), ...words(entry.maybe)]) {
    if (!/^[a-z' ]+$/i.test(word) || /^(?:sugar|salt|nashi|non alcohol(?:ic)?)$/.test(word)) continue;
    for (const frame of LEAVE_OUT_ROMAJI) {
      const query = frame.replace("{x}", word);
      const { found, diet } = search(query);
      // Udon that was ordered may stand there, without a word or a picture of what was turned down.
      const ordered = frame.startsWith("5 cases udon") ? "noodles" : frame.startsWith("gyoza") ? "frozen-foods" : "";
      const wrongly = found.filter(({ line, subject }) => line.id !== ordered || shows(line, subject, word));
      check("foods to leave out, in our letters", `"${query}"`, `${wrongly.length} ${found.length > 0 || diet}`, "0 true");
    }
  }
}

// An order of any two lines and something we don't have: both are listed, and the third is named.
const JOINS: [frame: string, stranger: string][] = [
  ["5 cases {a} 2 cases {b} 3 cases truffles", "3 cases truffles"], ["{a}, {b}, truffles", "truffles"], ["{a}\n{b}\ntruffles", "truffles"], ["{a} and {b} and truffles", "truffles"], ["{a} & {b} + truffles", "truffles"], ["{a} 5kg {b} 2kg truffles 1kg", "truffles 1kg"],
  ["{a}、{b}、松露", "松露"], ["{a}\n{b}\n松露", "松露"], ["{a}5箱 {b}3箱 松露1箱", "松露1箱"], ["{a} 5箱、{b} 3箱、松露 1箱", "松露 1箱"],
];
for (const a of LINES) {
  if (!mine(LINES.indexOf(a))) continue;
  for (const b of LINES) {
    if (a === b) continue;
    for (const [frame, stranger] of JOINS) {
      const typed = (entry: typeof a) => words(entry.words).find((word) => /[a-z]/.test(word) === /truffles/.test(frame) && ids(word) === entry.id);
      const [first, second] = [typed(a), typed(b)];
      if (!first || !second) continue;
      const query = frame.replace("{a}", first).replace("{b}", second);
      const { also = [], exact } = search(query);
      // In Japanese a thing we don't know leaves no card, and the same order without it shows both.
      if (isJapanese(stranger)) {
        check("whole orders", JSON.stringify(query), ids(query), "");
        const known = query.replace(new RegExp(`[、\\s]*${stranger}$`), "");
        check("whole orders", JSON.stringify(known), `${ids(known)} ${search(known).exact}`, `${[a.id, b.id].sort().join(" ")} true`);
        continue;
      }
      check("whole orders", JSON.stringify(query), `${ids(query)} ${exact} ${also.join("|")}`, `${[a.id, b.id].sort().join(" ")} true ${stranger}`);
    }
  }
}

// No search may stop the page, and none may lose a letter.
const LONG = `${Array.from({ length: 30 }, (_, i) => `${i + 1} cases of ${words(LINES[i % LINES.length]!.words)[i % 5]} for the banquet hall`).join(", ")}. Deliver before noon and no substitutions, and absolutely no peanuts`;
const odd = [...ODD, "あ".repeat(3000), "udon ".repeat(600), "𩸽".repeat(1500), "a".repeat(3000), "1 ".repeat(1500), "、".repeat(3000), LONG, LONG.repeat(3)];
for (const text of odd) {
  for (const query of [text, `udon ${text}`, `${text}うどん`, `${text} no ${text}`, `${text}\n${text}`]) {
    let wrongs: string | null;
    try {
      wrongs = problem(query);
    } catch (error) {
      wrongs = String(error);
    }
    check("odd characters and long orders", `"${query.slice(0, 40)}" (${query.length})`, String(wrongs), "null");
  }
}
check("odd characters and long orders", "a long order keeps its last words", String(LONG.length > 1200 && problem(LONG) === null && starter(asks(LONG)[0]!).endsWith("absolutely no peanuts")), "true");

// Part of a longer word isn't the thing: タコライス isn't rice.
for (const word of new Set(every)) {
  if (/[a-z]/i.test(word)) continue;
  for (const frame of INSIDE) {
    const query = frame.replace("{x}", word);
    // 醤油・味噌謎 is 醤油 and something unknown, which the page names.
    const { found, exact, also } = search(query);
    check("inside a longer word", `"${query}"`, found.length && exact && !also ? ids(query) : "", "");
  }
}

// Every line, every name on its card and everything in its picture, ruled out in every wording.
refused(check, mine);

// Not a plain search: nothing is shown, and nothing about it is said, until the buyer asks. An ordinary one is answered.
for (const [frames, items, want] of [
  [NOT_PLAIN, ["うどん", "タオル", "豆腐", "箸"], false],
  [NOT_PLAIN_ENGLISH, ["udon", "towels", "soy sauce", "bento boxes"], false],
  [PLAIN, ["うどん", "タオル", "豆腐", "箸"], true],
  [PLAIN_ENGLISH, ["udon", "towels", "soy sauce", "bento boxes"], true],
  [NOT_PLAIN_WHOLE, [""], false],
  [TOLD, [""], false],
  [PLAIN_WHOLE, [""], true],
] as [string[], string[], boolean][]) {
  for (const item of items) {
    for (const frame of frames) {
      const query = frame.replace("{x}", item);
      check(want ? "ordinary searches" : "not a plain search", `"${query}"`, String(search(query).found.length > 0), String(want));
    }
  }
}

// One of two things on the order ruled out, for every two lines, in each language. And every "leave out" again, asked politely.
pairs(check, mine);
// "Rice is the one I don't want. Udon please", "rice (skip), udon", "rice and udon are out".
afterTheName(check, mine);
// "Rice 5 bags, no nori", 味噌2ケース、醤油は不要: a plain order with one plain no, for every two things, on one card or two.
clearNo(check, mine);
// One line attached, then another asked for: only then does the form ask whether to keep the first.
const SWAP = ["actually I want the {b} instead", "not this one", "I changed my mind", "やっぱり{j}にします", "これじゃなくて、{j}をお願いします", "別のものにします", "make that 2 cs {b} only", "actually just {b}", "no {a}, {b} please", "sorry, {b} not {a}", "{b} instead", "change it to {b}", "やっぱり{j}だけお願いします", "{j}に変更してください", "{k}ではなく{j}をお願いします"];
const NO_SWAP = ["change it to 5 cases", "やっぱり5ケースにします", "do these come in 5 kg bags?", "for our {b} bowls", "and 2 cs {b}", "also {b} please", "{b} too", "no rush on the {b}", "2 cases a week", "{j}もお願いします", "週に2ケースです", "{j}と一緒に送ってください"];
names(check);
turned(check);
lists(check);
// "Udon, no soba, tofu and miso": asked once, and either answer settles it.
for (const [typed, items, unasked, yes] of EITHER) {
  check("either way", `${typed}: asks`, search(typed).either ?? "", items);
  check("either way", `${typed}: until then`, search(typed).found.map(({ line: { id } }) => id).join(" "), unasked);
  check("either way", `${typed}: yes`, search(typed, true).found.map(({ line: { id } }) => id).join(" "), yes);
  check("either way", `${typed}: no`, search(typed, false).found.map(({ line: { id } }) => id).join(" "), unasked);
}
for (const typed of ["no frozen udon, shelf-stable only", "no shelf-stable udon, frozen only"])
  check("no word of how it is kept", JSON.stringify(typed), search(typed).found.map(({ subject }) => ("brief" in subject && subject.brief ? "brief" : "says both")).join(" "), "brief");
for (const [typed, want] of LEFT_OFF) check("left off", JSON.stringify(typed), search(typed).off?.join(" | ") ?? "", want);
japanese(check, mine);
for (const [list, want] of [[CANT_TELL, "can't tell"], [NOT_SURE, "not sure"]] as const)
  for (const typed of list) {
    const { found, about } = search(typed);
    check("no cards in Japanese", JSON.stringify(typed), found.length ? "cards" : about ? "can't tell" : "not sure", want);
  }
for (const { id, short } of LINES)
  for (const [b, j, own] of [["rice", "米", "rice"], ["nori", "海苔", "seaweed"], ["chopsticks", "箸", "kitchen"]] as const) {
    if (id === own) continue;
    const say = (frame: string) => frame.replace("{b}", b).replace("{j}", j).replace("{a}", short.en.toLowerCase()).replace("{k}", short.ja.replaceAll("|", ""));
    for (const frame of SWAP) check("another line instead", `${id}: ${say(frame)}`, String(movedOn(id, say(frame))), "true");
    for (const frame of NO_SWAP) check("another line instead", `${id}: ${say(frame)}`, String(movedOn(id, say(frame))), "false");
  }
// Letter by letter, every listed name is on the page from its first letter to its last, and no message says otherwise.
const listedNames = new Set(LINES.flatMap(({ name, short, detail, words, maybe = "" }) => [...[name, short, detail].flatMap((pair) => (pair ? [pair.en, pair.ja] : [])).map((text) => text.replaceAll("|", "")), ...`${words},${maybe}`.split(",").map((word) => word.trim())]).filter(Boolean));
for (const name of listedNames) {
  // In Japanese what may be on a line shows no card, half typed or whole. 業務用・小売用 is a description.
  if (isJapanese(name) && (!search(name).found.length || name.startsWith("業務用・"))) continue;
  const letters = [...name];
  const steps = letters.map((_, i) => soFar(letters.slice(0, i + 1).join("")));
  check("letter by letter", JSON.stringify(name), steps.map(({ found, exact, also, no }, i) => (found.length && exact && !also && !no ? "" : letters.slice(0, i + 1).join(""))).filter(Boolean).join(" | "), "");
  const last = search(name).found[0]?.line.id;
  const on = steps.map(({ found }) => found.some(({ line }) => line.id === last));
  check("letter by letter", `${JSON.stringify(name)} keeps its line once it is there`, String(!last || !on.slice(on.indexOf(true)).includes(false)), "true");
}
// A no is a no while they type, too.
for (const query of [...ANY_NO, ...NOT_THIS].map(([text]) => text)) check("letter by letter", `"${query}" shows nothing more`, soFar(query).found.map(({ line: { id } }) => id).filter((id) => !search(query).found.some(({ line }) => line.id === id)).join(" "), "");
polite([...SEARCHES.filter(([, want]) => /diet|left out/.test(want)).map(([query]) => query), ...ANY_NO.map(([query]) => query), ...NOT_THIS.map(([query]) => query)], check);

// What was ruled out is never the answer.
for (const [query, never] of NOT_THIS) check("ruled out", `"${query}" without ${never}`, String(ids(query).split(" ").includes(never)), "false");

// A "no" in any wording lists nothing, or at least never what was ruled out, and the buyer's words still go along whole.
for (const [query, never] of ANY_NO) {
  check("any other no", `"${query}" without ${never}`, String(never === "*" ? search(query).found.length === 0 : !ids(query).split(" ").includes(never)), "true");
  check("any other no", `"${query}" keeps its words`, String(problem(query)), "null");
}
for (const query of HOW_ONLY) {
  const { left, off } = search(query);
  check("not frozen", `"${query}" is not left out`, `${left ? "left out" : ""}${(off ?? []).join(" ")}`, "");
}
for (const query of ["udon but not frozen tuna", "udon, not frozen tuna", "edamame or green onion but not frozen tuna"]) check("not frozen", `"${query}" says so`, (search(query).off ?? []).join(" "), "frozen tuna");
for (const [query, lines] of ON_TAP) check("on the tap", `"${query}"`, (search(query).held ?? [{ line: { id: "no held state" } }]).map(({ line: { id } }) => id).join(" "), lines);
for (const opening of OPENINGS_ENGLISH) for (const order of ORDERS_ENGLISH) check("who is writing", `"${opening}${order}"`, outcome(opening + order), outcome(order));
// In Japanese the same lines, or none when the opening isn't understood.
for (const opening of OPENINGS) for (const order of ORDERS) check("who is writing", `"${opening}${order}"`, ids(opening + order) || ids(order), ids(order));
// Said before a "no", it never brings back a line.
for (const [query] of [...ANY_NO, ...NOT_THIS])
  for (const opening of [OPENINGS[0]!, OPENINGS[17]!, OPENINGS_ENGLISH[0]!, OPENINGS_ENGLISH[4]!]) {
    const lines = (text: string) => { const { found, held = [] } = search(text); return [...found, ...held].map(({ line: { id } }) => id); };
    const alone = lines(query);
    check("who is writing", `"${opening}${query}" shows nothing more`, lines(opening + query).filter((id) => !alone.includes(id)).join(" "), "");
  }
for (const query of NOT_A_NO) check("any other no", `"${query}" asks for something`, String(search(query).found.length > 0), "true");

// The same with a letter missing from the food, in English: "no edammame", "without rammen for us".
for (const entry of LINES) {
  if (entry.group !== "food") continue;
  for (const word of [...words(entry.words), ...words(entry.maybe)]) {
    if (!/^[a-z]{5,}$/.test(word)) continue;
    for (const slip of [word.slice(0, 2) + word[1] + word.slice(2), word.slice(0, 3) + word.slice(4)]) {
      for (const frame of MISSPELLED_NO) {
        const query = frame.replace("{x}", slip);
        check("misspelled and ruled out", `"${query}" without ${entry.id}`, String(ids(query).split(" ").includes(entry.id)), "false");
      }
    }
  }
}

// "No A, B or C": every word of ours takes a turn in each place, with two from other lines.
const fill = (frame: string, parts: Record<string, string>) => Object.entries(parts).reduce((text, [name, word]) => text.replace(`{${name}}`, word), frame);
for (const latin of [true, false]) {
  const pool = LINES.flatMap(({ id, words: own }) => words(own).filter((word) => /^[a-z' ]+$/i.test(word) === latin && ids(word) === id && !/^(?:sugar|salt|砂糖|塩|なし|梨|nashi)$/.test(word)).map((word) => ({ id, word })));
  pool.forEach((one, i) => {
    if (!mine(i)) return;
    const trio = [one, pool[(i + 37) % pool.length]!, pool[(i + 83) % pool.length]!];
    const [a, b, c] = trio.map(({ word }) => word) as [string, string, string];
    for (const frame of NO_TRIO.filter((text) => /[a-z]{2}/.test(text) === latin)) {
      const query = fill(frame, { a, b, c });
      check("three ruled out", `"${query}"`, `${ids(query)} ${latin ? search(query).diet : search(query).no}`, " true");
    }
    const wanted = pool[(i + 131) % pool.length]!;
    if (trio.some(({ id }) => id === wanted.id)) return;
    for (const frame of NO_TRIO_WANTED.filter((text) => /[a-z]{2}/.test(text) === latin)) {
      const query = fill(frame, { a, b, c, d: wanted.word });
      const listed = ids(query).split(" ").filter(Boolean);
      check("three ruled out", `"${query}" lists nothing ruled out`, listed.filter((id) => id !== wanted.id).join(" "), "");
      check("three ruled out", `"${query}" keeps its words`, String(problem(query)), "null");
    }
  });
}
for (const [brands, products, frames] of NO_BRAND)
  for (const b of brands) for (const product of products) for (const frame of frames) {
    // Nothing, or what they asked for on a plain crate, with the maker named as left off.
    const read = search(fill(frame, { p: product, b }));
    const own = ids(product).split(" ");
    const fine = !read.found.length || (read.off?.includes(b) === true && read.found.every(({ line: { id }, subject }) => own.includes(id) && "crate" in subject && subject.crate === true));
    check("a maker ruled out", `"${fill(frame, { p: product, b })}"`, String(fine), "true");
  }

// The lost-words test, on the draft and the message, whichever way in.
const lost: string[] = [];
const keep = (query: string) => {
  counts["lost words"] = (counts["lost words"] ?? 0) + 1;
  const wrongs = problem(query);
  if (wrongs) lost.push(`${query}: ${wrongs}`);
};
for (const [at, word] of [...new Set(every)].entries()) {
  if (!mine(at)) continue;
  keep(word);
  for (const frame of LEFTOVERS) keep(frame.replace("{x}", word));
}
for (const [query] of SEARCHES) keep(query);
if (lost.length) {
  wrong += lost.length;
  console.log(`lost words: ${lost.length}\n  ${lost.slice(0, 60).join("\n  ")}`);
}

for (const { subject, route, ...want } of MESSAGES) {
  for (const lang of ["en", "ja"] as Lang[]) check("messages", `message (${lang})`, message(subject, lang, { route, text: starter(subject), business: "Test Kitchen", reply: "chef@example.com " }), want[lang]);
}
console.log(`${Object.entries(counts).map(([name, count]) => `${count} ${name}`).join(", ")}: ${wrong} wrong.`);
if (wrong) throw new Error("Search or message check failed.");
