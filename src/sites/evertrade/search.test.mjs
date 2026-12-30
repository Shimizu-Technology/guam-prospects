/**
 * Searches with the answer and the message each should give. Run: node src/sites/evertrade/search.test.mjs
 * The expected answers are written here by hand from Evertrade's own item text, not read back from the code.
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const { outputFiles } = await build({
  stdin: { contents: 'export { search, askFor, askForPair, askAnyway, codesAsked, codesLeft, heading, sizeLeft } from "./search"; export { codeOf, noteOf } from "./lib"; export { RIMS, BY_NAME, ASK_WHICH, NO_LID, LID_NOTE, fitNote, listedFor, covers } from "./fit"; export { PAIRS, cupNamed, fitQuestion } from "./pairs";', resolveDir: here, loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  external: ["react"],
});
// React is only there for the page's hooks, which a search never touches.
const code = outputFiles[0].text.replace(/^import .* from "react";$/m, "const createContext = () => ({}), useContext = () => null;");
const { search: searched, askFor, askForPair, askAnyway, codesAsked, codesLeft, heading, sizeLeft, codeOf, noteOf, RIMS, BY_NAME, ASK_WHICH, NO_LID, LID_NOTE, fitNote, listedFor, covers, PAIRS, fitQuestion, cupNamed } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
/**
 * Every section but the last looks at what was matched, whether or not the page lists it at once.
 * `held` counts the sentences it stops to check, and the last section says which ones it must.
 */
const held = [];
let asked = 0;
function search(query, group) {
  const answer = searched(query, group);
  asked += 1;
  if (!answer.held) return answer;
  held.push(query);
  return answer.held;
}
const { items } = JSON.parse(readFileSync(`${here}data/items.json`, "utf8"));

/** Every word in the names on the list. */
const ON_LIST = new Set(items.flatMap((one) => one.title.toLowerCase().split(/[^a-z]+/)).map((word) => word.replace(/s$/, "")));
let count = 0;
const wrong = [];
const codes = (one) => (one.codes ?? []).map(([, c]) => c);
const flat = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const NOT_LISTED = "We didn't find that on Evertrade's online list, checked December 2026. Ask Evertrade.";
const PARTLY = "Nothing listed matches all of that. Ask Evertrade.";
/** A thing the list doesn't have. "Didn't find that" is said only when not one of its words is on the list. */
const MISSING_THING = [NOT_LISTED, PARTLY];
/** Where the list gives no material and one was ruled out. */
const NO_MATERIAL = /^(?:[A-Z][\w ″.-]* not listed: ask Evertrade|The list doesn't say (?:what (?:this is|these are) made of|what (?:color|size|shape) (?:this is|these are)|where (?:this was|these were) made)\. Ask Evertrade\.)$/;
/** What the page says when the list doesn't record the thing asked about. */
const NOT_SAID = /^(?:(?:The one|Both|All \d+) .+ listed (?:is|are) .+\. Ask Evertrade\.|The list doesn't say (?:which .+ have .+|these are .+)\. Ask Evertrade\.|The list doesn't name any .+\.|The list only has (?:this|these) with (?:its lid|their lids)\. Ask Evertrade\.|If it's for an allergy, ask Evertrade before you order\.)$/;
const UNREAD = "We couldn't match that wording. Ask Evertrade.";
const CANT_TELL = "We can't tell from here. Ask Evertrade.";
/** Every group a search shows, matches first. */
const groups = (answer) => [answer.found, answer.near, ...answer.more.map((part) => part.items), ...(answer.chart ? [answer.chart.sold, answer.chart.lids] : [])];
/** The answer, or the answer to each thing in an order. */
const answersIn = (answer) => (answer.parts ? answer.parts.map((part) => part.answer) : [answer]);
const rowsIn = (answer) => answersIn(answer).flatMap((one) => one.chart?.cups ?? []);
const everything = (answer) => answersIn(answer).flatMap((one) => [...groups(one).flat(), ...(one.chart?.cups ?? []).flatMap((cup) => [...cup.ids, ...cup.lids.flat()].map((id) => items.find((it) => it.id === id)))]);

/* ---------- One glass by its code ---------- */
// Three digits are a count or a size anywhere else. Beside the brand or the word glass they're that one glass.
for (const one of items.filter((each) => each.group === "glass")) {
  const [code] = codes(one);
  for (const typed of [code, `libbey ${code}`, `${code} libbey`, `${code} glass`, `glass ${code}`, `Libbey #${code}`, `libbey no. ${code}`, `libbey ${code} glass`, `libbey glass ${code}`, `do you have libbey ${code}?`, `2 dozen libbey ${code}`, `libbey ${code} ${one.title.toLowerCase()}`]) {
    count += 1;
    const answer = search(typed);
    if (answer.found.length !== 1 || answer.found[0].id !== one.id || answer.raw !== typed) wrong.push(`${typed}: ${answer.found.length} found`);
  }
}
for (const typed of ["shot glass no 5126", "libbey no 232", "no libbey 232"]) if (search(typed).found.length === 1) wrong.push(`${typed}: shows the one turned down`);
for (const typed of ["232 glasses", "232 libbey glasses"]) if (search(typed).found.length !== 36) wrong.push(`${typed} is how many, not which`);
for (const typed of ["libbey 232, libbey 159", "libbey 232 and libbey 159", "libbey 232, 159", "232 glass, 159 glass", "2 dozen libbey 232, 1 dozen libbey 159", "libbey 232\nlibbey 159"]) {
  const { raw, parts = [] } = search(typed);
  if (raw !== typed || parts.map((part) => part.answer.found.map((one) => codes(one)[0]).join()).join() !== "232,159") wrong.push(`${typed}: not one glass each`);
}

/* ---------- The question is what was typed ---------- */
// Typed exactly, every time, with the plain question offered beside it and never added.
function lost(raw, subject) {
  if (subject.question !== raw) return "the question isn't what was typed";
  return subject.suggest && subject.suggest !== raw ? "" : "no plain question to add";
}
/** Rows are the item as listed. Nothing on them is read out of the search. */
const ROWS = ["Item", "Closest item listed", "Size", "Color", "Comes in", "Sold as", "Code", "Listed note"];
const told = (subject) => [subject.name, ...subject.rows.map((row) => row.join(": ")), subject.question ?? ""].join(" | ");
/** True of every search, whatever it brings back. */
function rules(query, answer) {
  const bad = [];
  const raw = query.trim();
  for (const [own, one] of answersIn(answer).flatMap((each) => groups(each).flatMap((list) => list.slice(0, 2).map((it) => [each, it])))) for (const subject of ((first) => [first, ...(first.pick?.of.map((choice) => choice.subject) ?? [])])(askFor(one, own))) {
    const gone = lost(raw, subject);
    if (gone) bad.push(`${gone}: ${told(subject)}`);
    const { codes: _, ...plain } = { codes: 0, ...Object.fromEntries(subject.rows) };
    for (const [label, value] of Object.entries(plain)) if (!ROWS.includes(label) || (label !== "Comes in" && ![one.title, one.size, one.pack, one.detail].includes(value) && !(one.codes ?? []).flat().some((c) => value.includes(c.replace(/^[½⅓¼⅙⅑]/, (sign) => ({ "½": "1/2", "⅓": "1/3", "¼": "1/4", "⅙": "1/6", "⅑": "1/9" })[sign]))) && !/, as listed$/.test(value))) bad.push(`a row that isn't the item's: ${label}: ${value}`);
    if (/Do you carry|closest I found|Looking for:/i.test(told(subject))) bad.push(`rewritten: ${told(subject)}`);
  }
  const any = askAnyway(answer);
  if (any.title !== "Ask a question" || any.rows.length || lost(raw, any)) bad.push(`own question: ${told(any)}`);
  if (/\?\s*$/.test(raw) && any.question !== raw) bad.push(`added to a question: ${any.question}`);
  for (const one of answersIn(answer)) {
    if (one.head === NOT_LISTED && one.core.toLowerCase().split(/[^a-z]+/).some((word) => word.length > 3 && ON_LIST.has(word.replace(/s$/, "")))) bad.push("says it isn't found, though a word of it is on the list");
    const empty = !everything(one).length;
    if (empty && !one.go && ![NOT_LISTED, PARTLY, UNREAD, CANT_TELL].includes(one.head) && !NOT_SAID.test(one.head)) bad.push(`head "${one.head}"`);
    // Its own words never answer a question, and never quote a size back.
    for (const text of [one.head, one.say, one.nearTitle, ...one.more.map((part) => part.title)].filter(Boolean)) {
      if ((one.go && (text === one.head || text === one.say)) || NO_MATERIAL.test(text) || NOT_SAID.test(text)) continue;
      if (/\bfits?\b|\byes\b|\bno\.|(?:isn't|aren't|not|no \w+ is) listed|\bdiffer|same lid|\d ?(?:oz|mm)\b|[“"]/i.test(text)) bad.push(`says "${text}"`);
    }
    for (const list of groups(one)) if (new Set(list.map((each) => each.id)).size < list.length) bad.push("an item twice in one group");
    // Under each cup: every lid its listing gives, and no other. What was ruled out may be missing, and so may the kinds they didn't ask for.
    for (const cup of one.chart?.cups ?? []) {
      const shown = cup.lids.flat();
      for (const id of cup.ids) {
        const right = LISTED.get(id);
        for (const lid of shown) if (!right.includes(lid)) bad.push(`${codeOf(lid)} under ${codeOf(id)}`);
        if (!/\b(?:not|no|without|except|nothing|omit|avoid|free|out|skip|want|only|flat|dome|domed|sip|sippy|sipper|strawless|straw-less|straw|hole|slot|black|white|clear lids?)\b/i.test(raw)) for (const lid of right) if (!shown.includes(lid)) bad.push(`${codeOf(lid)} missing under ${codeOf(id)}`);
        if ((cup.mm ?? 0) !== rimOf(items.find((each) => each.id === id))) bad.push(`${codeOf(id)} at ${cup.mm} mm`);
      }
      for (const ids of [cup.ids, ...cup.lids]) {
        const subject = askForPair(ids, answer);
        if (lost(raw, subject)) bad.push(`${lost(raw, subject)}: ${told(subject)}`);
      }
    }
    if (one.chart && new Set(one.chart.cups.flatMap((cup) => cup.ids)).size < one.chart.cups.flatMap((cup) => cup.ids).length) bad.push("a cup twice");
  }
  return bad;
}

/** `found`: codes that must be found, in this order. `...` at the end allows more. "" is none. `near` and `more` likewise. `cups`: the chart's cups, by their first code. */
function check(query, { found, near, more, cups, lids, sold, left, head, go, n, none, message, never, parts, also }) {
  count += 1;
  const answer = search(query);
  const bad = rules(query, answer);
  const got = (list) => list.map((one) => codes(one)[0] ?? one.title);
  const same = (list, want) => {
    const parts = want.split(" ").filter(Boolean);
    const open = parts.at(-1) === "...";
    if (open) parts.pop();
    const mine = got(list);
    return parts.every((c, i) => mine[i] === c || codes(list[i] ?? {}).includes(c)) && (open || mine.length === parts.length);
  };
  const compare = (name, list, want) => {
    if (want !== undefined && !same(list, want)) bad.push(`${name} ${got(list).slice(0, 8).join(" ") || "nothing"}, not ${want || "nothing"}`);
  };
  compare("found", answer.found, found);
  compare("near", answer.near, near);
  if (more !== undefined) compare("more", answer.more[0]?.items ?? [], more);
  if (cups !== undefined && (answer.chart?.cups ?? []).map((cup) => codeOf(cup.ids[0])).join(" ") !== cups) bad.push(`cups ${(answer.chart?.cups ?? []).map((cup) => codeOf(cup.ids[0])).join(" ") || "none"}, not ${cups || "none"}`);
  if (lids !== undefined) compare("typed lid", answer.chart?.lids ?? [], lids);
  if (sold !== undefined && (answer.chart?.sold ?? []).flatMap((one) => codesAsked(one, answer).map(([, code]) => code)).join(" ") !== sold) bad.push(`sold with lids ${(answer.chart?.sold ?? []).map((one) => one.id)}`);
  if (left !== undefined && Boolean(answer.left) !== left) bad.push(left ? "nothing left over" : "called closest");
  if (n !== undefined && answer.found.length !== n) bad.push(`${answer.found.length} found, not ${n}`);
  if (head && head !== answer.head) bad.push(`head "${answer.head}"`);
  if (none && (![none].flat().includes(answer.head) || everything(answer).length)) bad.push(`not empty, or head "${answer.head}"`);
  if (go && !answer.go) bad.push("no link to contact");
  if (parts !== undefined && (answer.parts ?? []).map((part) => part.title).join("|") !== parts) bad.push(`parts ${(answer.parts ?? []).map((part) => part.title).join("|")}`);
  if (also !== undefined && (answer.also ?? []).join("|") !== also) bad.push(`also ${answer.also}`);
  if (message !== undefined && askAnyway(answer).question !== message) bad.push(`asks "${askAnyway(answer).question}"`);
  if (never && everything(answer).some((one) => codes(one).some((c) => never.includes(c)))) bad.push(`shows one of ${never.join(" ")}`);
  if (bad.length) wrong.push(`${query}\n    ${[...new Set(bad)].slice(0, 6).join("\n    ")}`);
}

/* ---------- 1. What the item text says goes with what ---------- */
// Read from the text of both items, not from the site's own table: the rim or the ounces printed on each side.
const lidRows = items.filter((one) => one.group === "lids");
const SOURCE = {
  // code: [rim, the ounces its text gives, what it goes on]
  "C-KC626TS": [98, [12, 24], "clear"], "C-KC626TS-NHU": [98, [12, 24], "clear"], "C-KC626TS-SH": [98, [12, 24], "clear"], "C-KDL626": [98, [14, 24], "clear"], "C-KDL626-NH": [98, [14, 24], "clear"],
  "C-H662TS-A": [92, [9, 12], "clear"], "C-H662TS-A-NH": [92, [9, 12], "clear"], "C-KC107TS": [107, [32, 32], "clear"], "C-KC107TS-SH": [107, [32, 32], "clear"], "C-KDL107": [107, [32, 32], "clear"],
  "C-KDL516": [90, [12, 20], "paper"], "C-KDL508": [0, [8, 8], "paper"], "C-KDL96-PP": [96, [8, 16], "gourmet"],
  "FP-PL200-PET": [0, [1, 2], "portion"], "FP-PL075-PET": [0, [1, 1], "portion"], "FP-PL400-PET": [0, [4, 4], "portion"], "SL9(662TP)": [0, [9, 9], "squat"], "12SL(L12STL)": [0, [12, 12], "foam"], "16SL": [0, [16, 16], "foam"],
  BL22CL: [0, [22, 22], "bowl"], BL32CL: [0, [32, 32], "bowl"], "6JL": [0, [4, 6], "container"], "12JL": [0, [12, 12], "container"], "20JL": [0, [8, 16], "container"], "48JL": [0, [32, 32], "container"],
};
for (const one of lidRows) if (!SOURCE[codes(one)[0]]) wrong.push(`${codes(one)[0]} is a lid this file doesn't cover`);
const KINDS = [["clear", /^Clear plastic cup/], ["paper", /^Paper cup/], ["squat", /^Squat plastic cup/], ["portion", /^Portion cup/], ["foam", /^Styrofoam cup/], ["bowl", /^Styrofoam food bowl/], ["gourmet", /^Gourmet food container/], ["container", /^Styrofoam food container/]];
const kindOf = (one) => KINDS.find(([, test]) => test.test(one.title))?.[0];
const ouncesOf = (one) => (one.size.replace("½", ".5").match(/[\d.]+/g) ?? []).map(Number);
const rimOf = (one) => Number(/(\d+) mm rim/.exec(one.detail ?? "")?.[1] ?? 0);
/** What the text of both items supports: the same rim or name, and ounces the lid is listed for. */
function supported(lid, cup) {
  const [rim, [from, to], kind] = SOURCE[lid];
  const oz = ouncesOf(cup);
  if (kind !== kindOf(cup) || kind === "container" || lid === "C-KDL508") return false;
  if (rim && rim !== rimOf(cup)) return false;
  if (kind === "gourmet") return [8, 10, 16].includes(oz[0]);
  if (kind === "portion" && oz[0] === 1) return lid === (codes(cup)[0].includes("TALL") ? "FP-PL075-PET" : "FP-PL200-PET");
  if (lid === "FP-PL075-PET") return false;
  return from <= Math.min(...oz) && Math.max(...oz) <= to;
}
const cupRows = items.filter((one) => kindOf(one));
/** The lids each cup's own text and the lid's text both support, by item. */
const BY_TITLE = { "6JL": [4, 6], "12JL": [12], "20JL": [8, 12, 16], "48JL": [32] };
const listedOn = (lid, cup) => {
  const mine = codes(lid)[0];
  if (kindOf(cup) === "container") return Boolean(BY_TITLE[mine]?.includes(ouncesOf(cup)[0]));
  if (mine === "C-KDL508") return kindOf(cup) === "paper" && ouncesOf(cup)[0] === 8;
  // One code, two listings: one for the squat 1 oz cup, one for the 2 oz.
  if (mine === "FP-PL200-PET") return kindOf(cup) === "portion" && codes(cup)[0] === (lid.title.includes("2 oz portion") ? "FP-P200-PP" : "FP-P100-PP");
  return supported(mine, cup);
};
const LISTED = new Map(cupRows.map((cup) => [cup.id, lidRows.filter((lid) => listedOn(lid, cup)).map((lid) => lid.id)]));

/* ---------- 2. Cups by code, and the ways to describe them ---------- */
for (const cup of cupRows) for (const query of [`${codes(cup)[0]} lid`, `lid for ${codes(cup)[0]}`, `what goes on ${codes(cup)[0]}`, `${codes(cup)[0]} with lids`, ...(codes(cup)[0].startsWith("C-") ? [`${codes(cup)[0].slice(2)} lid`] : [])]) check(query, { cups: codes(cup)[0], found: "", left: false });
const C98 = "C-KC12 C-KC16 C-KC20 C-KC24";
const HOT = "C-K512W C-K516W C-K520W C-K524W";
const TUBS = "FP-GFC8W FP-GFC10W FP-GFC16W";
for (const [query, cups, more = {}] of [
  ["Will a 98mm flat lid fit a 16oz clear cup or do I need 92mm?", "C-KC16"],
  ["my 92mm lid didn't fit, need a lid for a 16 oz clear cup", "C-KC16", { left: true }],
  ["98 mm cups with dome lids", "C-KC16 C-KC20 C-KC24 C-KC12"],
  ["90 mm cups with lids", HOT],
  ["do 12 oz and 16 oz clear cups use the same lid?", "C-KC12-S C-KC12 C-KC16"],
  ["is it the same lid for 12oz and 24oz clear cups", "C-KC12-S C-KC12 C-KC24"],
  ["same lid for 9 oz and 12 oz cups", "C-KC9 TP9R-Dart C-KC12-S C-KC12 C-K512W 12B12"],
  ["one lid for 9 oz and 12 oz cold cups", "C-KC9 TP9R-Dart C-KC12-S C-KC12"],
  ["does 12 oz plastic lid fit 12 oz paper cup", "C-K512W"],
  ["does 16 oz plastic lid fit 16 oz paper cup", "C-K516W"],
  ["does 12 oz plastic lid fit 12 oz hot cup", "C-K512W"],
  ["does 12 oz paper lid fit 12 oz plastic cup", "C-KC12-S C-KC12"],
  ["does 16 oz plastic lid fit 16 oz foam cup", "16B16"],
  ["does 12 oz clear lid fit 12 oz paper cup", "C-K512W"],
  ["does 16 oz clear lid fit 16 oz foam cup", "16B16"],
  ["lid for 8 oz hot cup", "C-K508W"],
  ["8 oz coffee cup lid", "C-K508W"],
  ["lid for 8 oz cup", "C-K508W 8B8"],
  ["C-KDL508 8oz hot cup", "C-K508W", { lids: "" }],
  ["C-K508 8 oz lid", "C-K508"],
  ["C-KC12-S with 12 oz hot cup lids", "C-KC12-S C-K512W"],
  ["lid for 12 oz microwavable container", "", { sold: "IM-FC1012B_CN IM-FC1012B_T", never: ["12JL", "20JL", "12FC20"] }],
  ["lids for 32 oz microwavable round container", "", { sold: "IM-FC4032B_CN", never: ["48JL"] }],
  ["paper cups with lids", "C-KDP2W C-K504W C-K508W C-K512W C-K516W C-K520W C-K524W"],
  ["12B12 12JL", "12B12", { lids: "12JL" }],
  ["C-KC12-S C-KC626TS", "C-KC12-S", { lids: "C-KC626TS" }],
  ["C-K516 C-H662TS-A", "C-K516", { lids: "C-H662TS-A" }],
  ["C-KC12 C-KDL626", "C-KC12", { lids: "C-KDL626" }],
  ["C-K524 C-KDL516", "C-K524", { lids: "C-KDL516 C-KDL516" }],
  ["FP-P100TALL-PP FP-PL200-PET", "FP-P100TALL-PP", { lids: "FP-PL200-PET FP-PL200-PET" }],
  ["lid for 14 oz cup", "C-KC12"],
  ["98mm lid on 12-14 oz cup", "C-KC12"],
  ["80mm lid", "C-K508W"],
  ["96mm lid for 16 oz cup", "C-KC16 C-K516W 16B16"],
  ["flat lid for 12 oz paper cup", "C-K512W", { left: true }],
  ["dome lid for 12 oz clear cup", "C-KC12-S C-KC12", { left: true }],
  ["black lid for 16 oz cold cup", "C-KC16", { left: true }],
  ["black lids for 16 oz coffee cups", "C-K516W", { left: false }],
  ["no hole lid for 32 oz cup", "C-KC32"],
  ["95 mm lid", TUBS, { left: true }],
  ["does a 90mm lid fit a 92mm cup", `C-KC9 C-KC12-S ${HOT}`],
  ["12 x 24oz coffee cups and lids", "C-K524W"],
  ["2 x 16oz foam cups and lids", "16B16"],
  ["12 & 16 oz clear cups and lids", "C-KC12-S C-KC12 C-KC16"],
  ["paper cups 8oz, 12oz, 16oz with lids", "C-K508W C-K512W C-K516W"],
  ["12 oz paper and 16 oz clear cups with lids", "C-K512W C-KC16"],
  ["which cups does C-KDL626 fit", "C-KC16 C-KC20 C-KC24"],
  ["C-KDL516 24 oz", "C-K524W C-KC24 24B16 24FC48", { lids: "C-KDL516 C-KDL516" }],
  ["C-KDL516 98mm lid", C98, { lids: "C-KDL516 C-KDL516" }],
  ["lid for 6 oz styrofoam cup", "6B6 6SJ12"],
  ["lid for 32 oz foam cup", "B32W 32FC48", { left: true }],
  ["lid for 12 oz gourmet container", "FP-GFC10W FP-GFC16W", { left: true }],
  ["lid for 10 oz gourmet container", "FP-GFC10W"],
  ["10 oz hot cup lid", "C-K508W C-K512W", { left: true }],
  ["deli container lids 16 oz", "FP-GFC16W 16FC20"],
  ["bowl lid", "B22W B32W"],
  ["iced coffee cup lids 16oz", "C-KC16"],
  ["styrofoam coffee cup lid 12 oz", "12B12 12FC20"],
  ["24oz coffee lid", "C-K524W"],
  ["16 oz karat cups with lids", "C-KC16 C-K516W 16B16", { left: true }],
  ["cups with lids 16 oz not styrofoam", "C-KC16 C-K516W"],
  ["souffle cups with lids 2oz", "FP-P200-PP"],
  ["tall portion cup lid", "FP-P100TALL-PP"],
  ["12oz stirofoam cup lidz", "12B12 12FC20"],
]) check(query, { cups, ...more, message: query });
for (const none of ["trash can lid", "pot lid", "tumbler lid", "gallon jar lid"]) check(none, { found: "", near: "", cups: "" });
// A shape or a color alone is the lids themselves.
check("dome lid no hole", { found: "C-KDL626-NH" });
check("black lids", { found: "C-KDL516" });
check("sipper lids", { found: "C-KC626TS-SH C-KC107TS-SH C-KDL508 C-KDL516 C-KDL516" });
check("steam table pan lid", { found: "", near: "5000AP" });
check("full pan lid", { found: "5000AP" });
for (const query of ["half pan cover", "1/3 pan lid", "half size foil pan lid"]) check(query, { found: "", near: "5000AP" });

/* ---------- 3. Every code, as listed and without its first letters ---------- */
for (const one of items) {
  for (const [label, whole] of one.codes ?? []) {
    // Exactly as printed first, then each code where one line prints two.
    for (const c of new Set([whole, ...whole.split(/, | or /)])) {
      for (const query of c.startsWith("C-") ? [c, c.slice(2)] : [c, ` ${c} `, c.toLowerCase()]) {
        count += 1;
        const answer = search(query);
        // Lids that share C-KDL516 and FP-PL200-PET come back together.
        const top = answer.found.findIndex((other) => other.id === one.id);
        const shared = answer.found.slice(0, Math.max(top, 0)).every((other) => codes(other).some((mine) => [mine, ...mine.split(/, | or /)].some((m) => flat(m) === flat(c))));
        const subject = top < 0 ? null : askFor(answer.found[top], answer);
        const message = subject ? told(subject) : "";
        // The message is about this one code, not every size of the item.
        const row = subject?.rows.find(([name]) => name === "Code")?.[1];
        if (top < 0 || !shared || (row !== whole && row !== `${label}: ${whole}`)) wrong.push(`${query}: ${top < 0 ? `didn't find ${one.title} ${label}` : !shared ? "another code came first" : `message: ${message}`}`);
      }
    }
  }
}

/* ---------- 5. Everything else that went wrong before ---------- */
check("4 inch box", { found: "", near: "SP-CHC5X2 SJ5 ..." });
check("8-inch boxes", { found: "KE-BHC88-1C KE-BHC88-3C SP-CHC8X2 TG1 ...", n: 5 });
check("libby", { n: 36 });
check("libbey", { n: 36 });
check("napkns", { found: "AD10000 KN-F137-1W ..." });
check("glvoes", { found: "FP-GV1006 FP-GL1016 PG ...", n: 6 });
check("stirofoam", { found: "6B6 8B8 ..." });
check("wet naps", { found: "IFS23805" });
check("sissors", { found: "", near: "" });
check("paper bag 8 lb", { found: "GB8B" });
check("trash bag 60 gallon", { found: "", near: "366022N ..." });
check("242406N", { found: "242406N", near: "242406N-BIO" });

/* ---------- 6. The ways people ask ---------- */
// Another size: theirs stays in the message, ours is only close.
check("10 inch hinged container", { found: "", near: "KE-BHC99-1C ..." });
check("14 oz foam cup", { found: "", near: "12B12 16B16 ..." });
check("3 gallon bag", { found: "", near: "171806N ..." });
check("64 oz cups", { found: "" });
check("10 inch tongs", { found: "", near: "3511EH ..." });
check("half pan 4 inch", { found: "" });
check("nitrile gloves medium", { found: "" });
check("55 gal black bags", { found: "" });
// Counts are how many, never which one.
check("2 cases of 9 oz cups", { found: "C-KC9 TP9R-Dart" });
check("12 pack tongs", { n: 12 });
check("1 dozen pint glass", { found: "1639HT" });
check("100 pcs forks", { found: "U2005W_UPC ..." });
check("24 gloves", { n: 6 });
check("500 cups", { found: "C-KC9 ..." });
// One pack, however it's written.
for (const q of ["clear cups 20 sleeves of 50", "clear cups 20x50", "clear cups 20 x 50", "clear cups 20 × 50", "clear cups 20/50", "clear cups 20 sleeves x 50"]) check(q, { found: "C-KC9 C-KC12 C-KC12-S C-KC16 C-KC20" });
for (const q of ["clear cups 1000 per case", "clear cups 1,000/cs", "clear cups case of 1000", "1000 ct/case clear cups"]) check(q, { found: "C-KC9 C-KC12 C-KC12-S C-KC16 C-KC20" });
check("clear cups 700 per case", { found: "", near: "C-KC9 ..." });
check("case of 1000 lids", { found: "C-KC626TS-SH ...", n: 18 });
check("straws 4 bags of 500", { found: "KE-C9300W" });
check("20 sleeves of 50", { found: "C-KC9 ..." });
check("toilet paper 96 rolls", { found: "KG046" });
check("16 oz clear cup lids 20 sleeves of 50", { cups: "C-KC16" });
check("12 x 200 foil", { found: "216" });
check("is there a black 10 inch hinged container I can get?", { found: "" });
check("#10 can", { found: "", near: "" });
// Units, spacing and plurals.
for (const q of ["33 gallon bags", "33gal bags", "33-gallon trash bag"]) check(q, { n: 4 });
for (const q of ["9x9 bagasse", '9" x 9" bagasse', "9 by 9 bagasse", "9 inch x 9 inch bagasse"]) check(q, { found: "KE-BHC99-1C KE-BHC99-3C" });
for (const q of ["tea spoon", "teaspoon", "teaspoons"]) check(q, { found: "5502 1602 ..." });
for (const q of ["paper towels", "papertowel"]) check(q, { n: 5 });
for (const q of ["1¼ oz disher", "1 1/4 oz disher", "1.25 oz disher"]) check(q, { found: "AL12630" });
check("KE-BHC99", { found: "KE-BHC99-1C KE-BHC99-3C" });
check("8 lb paper bag", { found: "GB8B" });
// Whole sentences.
for (const q of ["do you have tongs?", "how much are tongs", "price of tongs", "I need tongs please"]) check(q, { n: 12 });
check("need cups by Friday", { found: "C-KC9 ..." });
check("tongs, gloves", { n: 18 });
check("do you have a lid for a 16 oz clear cup?", { cups: "C-KC16", left: false });
check("which lid fits C-KC20", { cups: "C-KC20", left: false });
check("lids to match 9oz squat cups", { cups: "TP9R-Dart", left: false });
check("13 gallon kitchen bags", { n: 3 });
check("straw broom", { found: "" });
// The business, not an item.
check("do you have parking", { found: "", go: true });
check("do you deliver to dededo", { found: "", go: true });
check("delivery to tumon", { found: "", go: true });
check("are you hiring", { found: "", go: true });
check("what time do you open", { found: "", go: true });
check("can you fix my can opener", { found: "AL010 ...", go: true });
check("where are you located", { found: "", go: true });
// A claim matches only where the list makes it.
check("latex free gloves", { found: "FP-GV1006 PG GN103-BM ...", n: 4 });
check("powder free gloves", { found: "FP-GV1006 GN103-BM ...", n: 3 });
check("bpa free tumbler", { found: "" });
check("compostable plates", { found: "" });
check("compostable box", { found: "KE-BHC66-1C ..." });
check("gluten free", { found: "", near: "" });
check("halal gloves", { found: "" });
check("black gloves", { found: "" });
// Another maker's name.
check("solo cups", { found: "", near: "C-KC9 ..." });
check("dixie cups", { found: "", near: "C-KDP2W ..." });
check("saran wrap", { found: "", near: "121 MWL15" });
for (const brand of ["vitamix", "rubbermaid", "ziploc"]) check(brand, { found: "", near: "" });
check("cambro", { found: "TG6/133 ..." });
// Named by what it's for.
check("boba straw", { found: "C9060s" });
check("martini glass", { found: "8455" });
check("hotel pan", { found: "88002" });
check("half pan 6 inch deep", { found: "88002" });
check("deep fryer", { found: "", near: "CT84031" });
check("ketchup", { found: "", near: "1100 2101" });

/* ---------- 7. Things that aren't on the list ---------- */
// A word the list doesn't say is never passed off as a match, and what's offered is the nearest one listed.
for (const pan of ["5110", "5120AP", "5130AP", "5000AP", "5112", "5122AP", "5132PSS", "5132AP", "5248-25"]) check(pan, { found: pan });
check("paper bowl lid", { cups: "B22W B32W" });
check("lids for 20oz cold cups", { cups: "C-KC20", left: false });
check("lid for 1 oz souffle", { cups: "FP-P100-PP FP-P100TALL-PP", left: false });
check("heavy duty forks", { found: "", near: "U2005W_UPC ..." });
check("heavy duty scouring pad", { found: "3M86" });
check("scoop size 16", { found: "", near: "AL12612 AL12610 ..." });
check("half size foil pan lid", { found: "", near: "5000AP" });
check("dome lid no hole", { found: "C-KDL626-NH" });
check("33 gallon black bags", { found: "334016K-BIO" });
check("t-shirt bags medium", { n: 2 });
check("chopsticks", { found: "U9050" });
for (const thing of ("sterno|ladle|pizza box|dish soap|sanitizer|bleach|rice cooker|blender|wok|whisk|coffee filter|candles|tablecloth|ice scoop|trash can|sugar packets|shrimp|chairs|cake box|egg carton|pizza cutter|mop bucket|chafing fuel|wine opener|" +
  "peeler|baking tray|thermos|ice cooler|scissors|toilet brush|hand soap|cookie jar").split("|")) check(thing, { found: "", near: "", none: MISSING_THING });

/* ---------- 8. Every cup with every lid, said every way ---------- */
// The page's own table first: the chart and the search both read it.
for (const cup of cupRows) {
  const row = PAIRS.find((one) => one.ids.includes(cup.id));
  if (!row || row.lids.flat().sort().join() !== [...LISTED.get(cup.id)].sort().join()) wrong.push(`the pair table for ${codes(cup)[0]}: ${row?.lids.flat().map(codeOf)}`);
}
for (const lid of lidRows) if (BY_TITLE[codes(lid)[0]] && !/^(?:Listed two ways: its title says food container, its text says cup|Listed for (?:4J6 and 6J6|8SJ20, 12SJ20 and 16MJ20))\. Ask which\.$/.test(noteOf(lid))) wrong.push(`${codes(lid)[0]} says "${noteOf(lid)}"`);
/** The words for each kind of cup. */
const CALLED = {
  clear: ["clear cup", "plastic cup", "clear plastic cup", "cold cup", "iced coffee cup"],
  paper: ["paper cup", "hot cup", "coffee cup", "paper coffee cup"],
  foam: ["foam cup", "styrofoam cup"],
  squat: ["squat cup", "squat plastic cup"],
  portion: ["portion cup", "sauce cup", "souffle cup"],
  bowl: ["bowl", "foam bowl"],
  gourmet: ["gourmet container", "gourmet food container"],
  container: ["foam container", "styrofoam food container"],
};
/** Kinds a word may also bring: a plastic cup is a clear one or the squat one, and a foam container's lid may be sold as a cup's. */
const ALSO_KIND = { "plastic cup": ["squat"], "clear cup": ["squat"], "clear plastic cup": ["squat"], "cold cup": ["squat"], "iced coffee cup": ["squat"], "foam cup": ["container"], "styrofoam cup": ["container"], "squat cup": ["portion"], "squat plastic cup": ["portion"] };
const sweep = { searches: 0, listed: 0, unlisted: 0, wrongRows: 0 };
/** One search about one cup and maybe one lid. The cup has to be there with exactly its own lids, whatever was asked. */
function pairOne(query, cup, lid, called) {
  count += 1;
  sweep.searches += 1;
  const answer = search(query);
  const bad = rules(query, answer);
  sweep.wrongRows += bad.filter((one) => / under /.test(one)).length;
  const row = rowsIn(answer).find((one) => one.ids.includes(cup.id));
  if (!row) bad.push(`${codes(cup)[0]} isn't there: ${rowsIn(answer).map((one) => codeOf(one.ids[0])).join(" ")}`);
  if (lid) {
    const right = LISTED.get(cup.id).includes(lid.id);
    sweep[right ? "listed" : "unlisted"] += 1;
    if (row && row.lids.flat().includes(lid.id) !== right) bad.push(`${codes(lid)[0]} ${right ? "missing under" : "under"} ${codes(cup)[0]}`);
    if (!everything(answer).some((one) => codes(one)[0] === codes(lid)[0])) bad.push("the lid typed isn't shown");
  }
  if (called) for (const one of rowsIn(answer)) {
    const kind = kindOf(items.find((each) => each.id === one.ids[0]));
    if (kind !== kindOf(cup) && !ALSO_KIND[called]?.includes(kind)) bad.push(`a ${kind} one for ${called}`);
  }
  if (bad.length) wrong.push(`${query}\n    ${[...new Set(bad)].slice(0, 4).join("\n    ")}`);
}
for (const cup of cupRows) {
  const mine = codes(cup)[0];
  const tall = /tall/i.test(cup.title) ? "tall " : /squat/i.test(cup.title) && kindOf(cup) === "portion" ? "squat " : "";
  const size = cup.size.replace("–", "-");
  for (const called of CALLED[kindOf(cup)]) for (const query of [`lid for ${size} ${tall}${called}`, `${size} ${tall}${called}s with lids`, `${tall}${called} lids ${size}`, `what lid fits a ${size} ${tall}${called}?`, `3 x ${size} ${tall}${called}s and lids`, `do you have lids for the ${size} ${tall}${called}`]) pairOne(query, cup, null, called);
  if (rimOf(cup)) for (const query of [`${size} ${rimOf(cup)}mm cup lid`.replace("cup", /container/.test(cup.title) ? "container" : "cup"), `lids for ${rimOf(cup)} mm rim`]) pairOne(query, cup, null);
  for (const lid of lidRows) {
    const theirs = codes(lid)[0];
    for (const query of [`does ${theirs} fit ${mine}`, `${mine} ${theirs}`, `can I use ${theirs} on ${mine}?`, `${mine} with ${theirs}`]) pairOne(query, cup, lid);
    for (const called of CALLED[kindOf(cup)].slice(0, 3)) for (const query of [`does ${theirs} fit a ${size} ${tall}${called}`, `${theirs} for ${size} ${tall}${called}`]) pairOne(query, cup, lid, called);
    if (rimOf(cup)) pairOne(`${theirs} on a ${rimOf(cup)}mm rim`, cup, lid);
    // The lid in plain words: "will a 98mm flat lid fit a 16 oz clear cup".
    const style = /dome/i.test(lid.title) ? "dome lid" : /no hole/.test(lid.title) ? "flat lid with no hole" : /sipper/i.test(lid.title) ? "sipper lid" : "flat lid";
    const rim = /mm/.test(lid.size) ? `${lid.size} ` : "";
    pairOne(`will a ${rim}${style} fit a ${size} ${tall}${CALLED[kindOf(cup)][0]}`, cup, null, CALLED[kindOf(cup)][0]);
  }
  // Two cups in one question: each keeps its own lids.
  for (const other of cupRows) if (other.id > cup.id) {
    count += 1;
    sweep.searches += 1;
    const query = `do ${mine} and ${codes(other)[0]} use the same lid?`;
    const answer = search(query);
    for (const bad of rules(query, answer)) wrong.push(`${query}\n    ${bad}`);
    for (const one of [cup, other]) if (!rowsIn(answer).some((row) => row.ids.includes(one.id))) wrong.push(`${query}: ${codes(one)[0]} isn't there`);
  }
}
// A material of the lid never changes which cups were asked about.
for (const oz of [12, 16, 20, 24]) for (const [kind, words] of Object.entries({ clear: ["clear", "plastic", "cold"], paper: ["paper", "hot", "coffee"], foam: ["foam", "styrofoam"] })) for (const word of words) for (const lidWord of ["paper", "plastic", "hot", "foam", "clear"]) {
  const query = `does ${oz} oz ${lidWord} lid fit ${oz} oz ${word} cup`;
  count += 1;
  const answer = search(query);
  for (const bad of rules(query, answer)) wrong.push(`${query}\n    ${bad}`);
  if (oz === 20 && kind === "foam") continue;
  for (const row of rowsIn(answer)) {
    const mine = kindOf(items.find((one) => one.id === row.ids[0]));
    if (mine !== kind && !(kind === "foam" && mine === "container")) wrong.push(`${query}: a ${mine} cup`);
  }
  if (!rowsIn(answer).length) wrong.push(`${query}: no cups`);
}
// Every size from 1 to 40 oz and every rim, listed or not, in every kind of cup.
for (const kind of [...Object.values(CALLED).flat(), "cup", ""]) for (let oz = 1; oz <= 40; oz += 1) {
  const query = `lid for ${oz} oz ${kind}`.trim();
  count += 1;
  const answer = search(query);
  for (const bad of rules(query, answer)) wrong.push(`${query}\n    ${bad}`);
  if (!rowsIn(answer).length) wrong.push(`${query}: no cups`);
  const right = rowsIn(answer).some((row) => row.low <= oz && oz <= row.high);
  if (!right && !answer.left) wrong.push(`${query}: another size isn't called closest`);
}
const RIM_SIZES = [80, 90, 92, 96, 98, 107];
for (const a of RIM_SIZES) for (const b of RIM_SIZES) if (a !== b) for (const query of [`does a ${a}mm lid fit a ${b}mm cup`, `will ${a}mm lids work with ${b}mm cups?`]) {
  count += 1;
  const answer = search(query);
  for (const bad of rules(query, answer)) wrong.push(`${query}\n    ${bad}`);
  if (rowsIn(answer)[0]?.mm !== b) wrong.push(`${query}: ${rowsIn(answer)[0]?.mm} mm first`);
}
// The home page draws the same pairs.
for (const rim of RIMS) for (const cup of rim.cups) for (const lid of rim.lids) for (const id of cup.ids) if (covers(lid, cup) !== LISTED.get(id).includes(lid.id)) wrong.push(`home: ${codeOf(lid.id)} with ${codeOf(id)}`);
for (const lid of RIMS.flatMap((rim) => rim.lids)) if (codeOf(lid.id) === "C-KDL96-PP" && /8–16/.test(`${fitNote(lid, RIMS.find((rim) => rim.mm === 96))}`)) wrong.push("C-KDL96-PP says 8–16 oz");
if (ASK_WHICH.length !== 4 || NO_LID.length !== 6 || Object.keys(LID_NOTE).length !== 6 || listedFor({ from: 8, to: 8 }) !== "8 oz") wrong.push("the chart's other parts changed");
if (!/^Does /.test(fitQuestion(194, cupNamed([399, 400], "paper cup"), false))) wrong.push("the home page's question");

/* ---------- 8b. Whole orders ---------- */
const isKind = (kind, oz) => (one) => kindOf(one) === kind && (!oz || (Math.min(...ouncesOf(one)) <= oz && oz <= Math.max(...ouncesOf(one))));
const of = (group, test = /./) => (one) => one.group === group && test.test(`${one.title} ${one.size ?? ""} ${(one.codes ?? []).flat().join(" ")}`);
/** What to type, and what its first row or its cups have to be. */
const WANTS = [
  ...[12, 16, 20, 24, 32].map((oz) => [`${oz} oz clear cups`, isKind("clear", oz)]),
  ...[8, 12, 16, 24].flatMap((oz) => [[`${oz}oz coffee cups`, isKind("paper", oz)], [`${oz} oz paper cups with lids`, isKind("paper", oz)]]),
  ...[6, 12, 16].map((oz) => [`${oz} oz foam cups`, isKind("foam", oz)]),
  ["16oz clear cups and lids", isKind("clear", 16)],
  ["16 oz foam cups & lids", isKind("foam", 16)],
  ["12 and 16 oz clear cups", isKind("clear")],
  ["8, 12 and 16 oz paper cups", isKind("paper")],
  ["C-KC16", (one) => codes(one)[0] === "C-KC16"],
  ["C-KDL516", (one) => codes(one)[0] === "C-KDL516"],
  ["5112", (one) => codes(one)[0] === "5112"],
  ["8455 cocktail glasses", (one) => codes(one)[0] === "8455"],
  ["KE-BHC99-3C", (one) => codes(one)[0] === "KE-BHC99-3C"],
  ["9x9 clamshells", of("takeout", /^Hinged.* 9″/)],
  ["8 inch foam to go boxes", of("takeout", /^Hinged.*styrofoam.* 8″/)],
  ["33 gal trash bags", of("bags", /33 gal/)],
  ["55 gallon can liners", of("bags", /55 gal/)],
  ["large vinyl gloves", (one) => /[Vv]inyl gloves/.test(one.title)],
  ["nitrile gloves", (one) => /^Nitrile gloves/.test(one.title)],
  ["1/6 pans 6 inch deep", (one) => one.id === 406],
  ["half size foil pans", (one) => /^Aluminum pan, half/.test(one.title)],
  ["12 inch tongs", (one) => /^Tong/.test(one.title) && /12″/.test(one.size)],
  ["plastic forks", (one) => /^Plastic fork/.test(one.title)],
  ["toilet paper", (one) => /toilet tissue/i.test(one.title)],
  ["hairnets", (one) => /^Hair net/.test(one.title)],
  ["12 x 18 green cutting boards", (one) => /^Cutting board/.test(one.title)],
  ["#8 scoops", (one) => /^Disher/.test(one.title)],
  ["chopsticks", (one) => /[Cc]hopstick/.test(one.title)],
  ["16 oz pint glasses", (one) => one.group === "glass"],
];
const MISSING = ["bacon", "pizza boxes", "scented candles", "rice cookers", "sugar packets", "printer ink", "birthday cakes", "extension cords"];
const AMOUNTS = [(q) => `2 cases ${q}`, (q) => `3 cs ${q}`, (q) => `5 cases of ${q}`, (q) => `1 case of ${q}`, (q) => `4 x ${q}`, (q) => `10 boxes ${q}`];
const JOINS = [", ", "\n", " and ", " + ", " & ", "; ", " "];
let orders = 0;
let seed = 7;
const next = (n) => (seed = (seed * 48271) % 2147483647) % n;
for (let i = 0; i < Number(process.env.ORDERS ?? 500); i += 1) {
  const picked = [];
  while (picked.length < 3 + (i % 3)) {
    const one = WANTS[next(WANTS.length)];
    // Two of a kind side by side is one thing with two sizes, so every line here is a different thing.
    if (!picked.some(([text]) => text === one[0])) picked.push(one);
  }
  // "4 x 8 inch boxes" reads as a size to anyone, so that one says cases.
  const lines = picked.map(([text, test]) => ({ text: AMOUNTS[/^8 inch/.test(text) ? 0 : next(AMOUNTS.length)](text), test }));
  const missing = MISSING[next(MISSING.length)];
  lines.splice(next(lines.length + 1), 0, { text: `2 cases ${missing}`, missing });
  const query = `${i % 4 ? "" : "Hi, we need "}${lines.map(({ text }) => text).join(JOINS[i % JOINS.length])}${i % 5 ? "" : " by Friday"}`;
  count += 1;
  orders += 1;
  const answer = search(query);
  const bad = rules(query, answer);
  const parts = answer.parts ?? [];
  for (const { text, test, missing: gone } of lines) {
    if (gone) {
      if (!(answer.also ?? []).some((one) => one.includes(gone))) bad.push(`${gone} isn't named`);
      if (parts.some((part) => part.title.includes(gone))) bad.push(`${gone} brought rows back`);
      continue;
    }
    // "16 oz foam cups & lids" may stand before a line with only the cups.
    const part = parts.find((one) => one.title.includes(text) && !/^\s*&/.test(one.title.slice(one.title.indexOf(text) + text.length))) ?? parts.find((one) => one.title.includes(text));
    if (!part) bad.push(`"${text}" is lost: ${parts.map((one) => one.title).join(" | ")}`);
    else {
      const rows = part.answer.chart ? part.answer.chart.cups.map((cup) => items.find((one) => one.id === cup.ids[0])) : part.answer.found.slice(0, 1);
      if (!rows.length || !rows.every(test)) bad.push(`"${text}" got ${rows.map((one) => `${one.size} ${one.title}`).join(", ") || `only close: ${part.answer.near[0]?.title}`}`);
      if (/lids/.test(text) !== Boolean(part.answer.chart)) bad.push(`"${text}" ${part.answer.chart ? "became" : "isn't"} about lids`);
    }
  }
  if (parts.length !== lines.length - 1) bad.push(`${parts.length} parts for ${lines.length - 1} things`);
  if (askAnyway(answer).question !== query || askAnyway(answer).rows.length) bad.push("not sent whole");
  if (bad.length) wrong.push(`${JSON.stringify(query)}\n    ${[...new Set(bad)].slice(0, 5).join("\n    ")}`);
}
// And 500 more, each line any item on the list, by its own name and size or by its code.
for (let i = 0; i < Number(process.env.ORDERS ?? 500); i += 1) {
  const lines = [];
  while (lines.length < 3 + (i % 4)) {
    const one = items[next(items.length)];
    if (lines.some((line) => line.one === one || line.one.title === one.title)) continue;
    const [, code] = one.codes?.[next(one.codes.length)] ?? [];
    const plain = `${one.size && !/[,;–]| to /.test(one.size) ? `${one.size} ` : ""}${one.title.replace(/[,()]/g, "").replace(/ and | & /g, " ")}`;
    // A name that starts with its measurement needs its unit of count said, as anyone would.
    const text = code && next(3) === 0 && !/[ ,/&+]/.test(code) && /\d{3}/.test(code) ? code : plain;
    lines.push({ one, text: AMOUNTS[next(3)](text), code: text === code });
  }
  const missing = MISSING[next(MISSING.length)];
  lines.splice(next(lines.length + 1), 0, { text: `2 cases ${missing}`, missing });
  const query = lines.map(({ text }) => text).join(JOINS[i % JOINS.length]);
  count += 1;
  orders += 1;
  const answer = search(query);
  const bad = rules(query, answer);
  const parts = answer.parts ?? [];
  for (const { one, text, missing: gone } of lines) {
    if (gone) {
      if (!(answer.also ?? []).some((each) => each.includes(gone))) bad.push(`${gone} isn't named`);
      continue;
    }
    // "3 cs Dispenser napkin" is also the start of "3 cs Dispenser napkin tall fold".
    const part = parts.find((each) => each.title === text) ?? parts.find((each) => each.title.includes(text));
    if (!part) bad.push(`"${text}" is lost: ${parts.map((each) => each.title).join(" | ")}`);
    else if (!everything(part.answer).some((each) => each.id === one.id)) bad.push(`"${text}" got ${(part.answer.found[0] ?? part.answer.near[0])?.title}`);
  }
  if (parts.length !== lines.length - 1) bad.push(`${parts.length} parts for ${lines.length - 1} things`);
  if (askAnyway(answer).question !== query) bad.push("not sent whole");
  if (bad.length) wrong.push(`${JSON.stringify(query)}\n    ${[...new Set(bad)].slice(0, 5).join("\n    ")}`);
}
// Every line of a long order is kept, and so are its last words.
const long = `${WANTS.map(([text], i) => `${i + 1} cases ${text}`).join("\n")}\nNo substitutions, and nothing with latex please.`;
if (long.length < 900 || askAnyway(search(long)).question !== long) wrong.push("a long order is cut");
for (const [query, parts, also] of [
  ['Need 5 cases of 9x9 bagase clamshell 3 compartment, 3 cases 16oz clear cups with strawless sipper lids, and 2 cases of 33 gal black trash bags by Friday noon', "5 cases of 9x9 bagase clamshell 3 compartment|3 cases 16oz clear cups with strawless sipper lids|2 cases of 33 gal black trash bags"],
  ["10 cs styrofaom 12oz coffie cups + lids, 4 cs nitril gloves large, 6 cs 1/3 hotel pans 4in deep", "10 cs styrofaom 12oz coffie cups + lids|4 cs nitril gloves large|6 cs 1/3 hotel pans 4in deep"],
  ['Hi — need 3x 16oz clear cups (98mm?), 2 cases "no hole" flat lids, & 1 case 1/2 deep foil pans w/ covers', '3x 16oz clear cups (98mm?), 2 cases "no hole" flat lids|1 case 1/2 deep foil pans w/ covers'],
  ["2 cases 16oz clear cups, 1 case medium nitrile gloves, 3 cases forks", "2 cases 16oz clear cups|1 case medium nitrile gloves|3 cases forks"],
  ["5 cases bacon 2 cases C-KC16", "2 cases C-KC16", "bacon"],
  ["C-KC16 2 cases C-KC24 3 cases", "C-KC16 2 cases|C-KC24 3 cases"],
  ["2 cases 8oz, 3 cases 12oz paper cups", "2 cases 8oz|3 cases 12oz paper cups"],
  ["16 oz clear cups, 12 oz foam cups, lids", "16 oz clear cups|12 oz foam cups, lids"],
  ["delivery to Tumon and 3 cases of 9 oz cups", "3 cases of 9 oz cups", "delivery to Tumon"],
  ["nitrile gloves starting Monday, tongs", "nitrile gloves starting Monday|tongs"],
]) check(query, { parts, also: also ?? "", message: query });
check("8, 12 and 16 oz paper cups", { found: "C-K508W C-K508 C-K512W C-K512 C-K516W C-K516", left: false });
check("clear cups 12oz 16oz 20oz", { found: "C-KC12 C-KC12-S C-KC16 C-KC20 ...", left: false });
check('6 x 1/6 pans 6" deep', { found: "88002", left: false });
for (const query of ['6 x 1/6 pans 6" deep', "6 1/6 pans 6 inch deep"]) if (codesAsked(search(query).found[0], search(query)).map(([, code]) => code).join() !== "88166") wrong.push(`${query}: not 88166`);
for (const query of ["36 x 8455 cocktail glasses", "quote for 36 x 8455 cocktail glasses"]) check(query, { found: "8455", near: "", left: false });
check("10 16oz foam cups", { found: "16B16", left: false });
check("9x6 bagasse boxes x 5", { found: "KE-BHC96-1C" });
check("kebhc993c x 4", { found: "KE-BHC99-3C" });
check("9 inch and 12 inch tongs", { left: false });
if (codesAsked(search("red, green and yellow cutting boards").found[0], search("red, green and yellow cutting boards")).length !== 3) wrong.push("red, green and yellow boards aren't three codes");

/* ---------- 8c-0. Nothing typed can stop the page ---------- */
for (const odd of ["🍜", "🙏🏽", "👨‍👩‍👧", "🇬🇺", "𩸽", "𠮷", "%", "(((", "\\\\", "constructor", "__proto__", "toString", "hasOwnProperty", "a".repeat(3000), "ab-1-".repeat(600), "lid, ".repeat(600), "lid ".repeat(750), "1 ".repeat(1500), "16oz,".repeat(600), "x x x x x x x", "2 x", "/", "''", "½½½", "\n\n\n"]) for (const query of [odd, `${odd} lid`, `16 oz ${odd} cup lid`, `2 cases ${odd}, 3 cases C-KC16`, `${odd}\n16 oz clear cups`]) {
  count += 1;
  const from = process.cpuUsage(); // Its own working time, so a busy machine doesn't count against it.
  try {
    const answer = search(query);
    if (askAnyway(answer).question !== (query.trim() || undefined)) wrong.push(`${query.slice(0, 40)}: not sent as typed`);
    everything(answer).forEach((one) => askFor(one, answersIn(answer)[0]));
  } catch (error) {
    wrong.push(`${query.slice(0, 40)}: ${error.message}`);
  }
  const spent = process.cpuUsage(from).user / 1000;
  if (spent > 1500) wrong.push(`${query.slice(0, 40)}: ${Math.round(spent)} ms`);
}

/* ---------- 8c-1. What's ruled out is never shown ---------- */
const HAS = { latex: /latex/i, foam: /foam/i, styrofoam: /foam/i, plastic: /\bplastic\b/i, paper: /^(?!.*paper[- ]wrapped)(?=.*\bpaper\b)/i, bagasse: /bagasse/i, karat: /\bkarat\b/i, cambro: /cambro|camwear/i, black: /\bblack\b/i, clear: /\bclear\b/i, vinyl: /vinyl/i, dome: /dome/i };
let ruled = 0;
for (const [kind, words] of Object.entries({ gloves: ["latex", "vinyl"], cups: ["foam", "styrofoam", "plastic", "paper", "clear"], plates: ["foam", "bagasse", "paper"], "takeout boxes": ["styrofoam", "plastic", "bagasse"], "trash bags": ["black", "clear"], tumblers: ["Cambro", "clear"], napkins: ["Karat"], tongs: ["Cambro", "plastic"], straws: ["paper", "Karat"], "16 oz cups with lids": ["foam", "paper", "plastic", "dome", "black"], "lid for a 12 oz cup": ["styrofoam", "clear", "Karat"], "C-KC16 with lids": ["dome"] })) for (const word of words) {
  const has = (one) => HAS[word.toLowerCase()].test(one.title);
  for (const query of [`${kind}, nothing with ${word}`, `${kind} nothing with ${word}`, `${kind} omit ${word}`, `omit ${word} ${kind}`, `${kind}, avoid ${word}`, `avoid ${word}, ${kind}`, `${word}-free ${kind}`, `leave out ${word}, ${kind}`, `${kind} leave out ${word}`, `keep the ${word} out, ${kind}`, `${kind}, no ${word}`, `${kind}, not ${word}`, `${kind} without ${word}`, `${kind} but not ${word}`, `${kind}, skip ${word}`, `${kind}, don't want ${word}`, `2 cases ${kind} avoid ${word}, 3 cases C-KC16`, `2 cases ${kind}\n3 cases forks\nno ${word} please`]) {
    // "Omit dome 16 oz cups" isn't something anyone writes.
    if (/^omit/.test(query) && /lid/.test(kind)) continue;
    count += 1;
    ruled += 1;
    const answer = search(query);
    for (const bad of rules(query, answer)) wrong.push(`${query}\n    ${bad}`);
    const own = answer.parts ? answersIn(answer).filter((one) => !/^(?:3 cases )?(?:C-KC16|forks)$/.test(one.core.replace(/ not .*$/, ""))) : [answer];
    const shown = own.flatMap((one) => [...groups(one).flat(), ...(one.chart?.cups ?? []).flatMap((cup) => [...(word === "dome" || word === "black" ? [] : [cup.ids[0]]), ...(word === "dome" || word === "black" ? cup.lids.flat() : [])].map((id) => items.find((it) => it.id === id)))]);
    const slip = shown.find((one) => has(one) && !(word === "plastic" && !/plastic/i.test(one.title)));
    if (slip) wrong.push(`${query}: shows ${slip.title}`);
    if (askAnyway(answer).question !== query) wrong.push(`${query}: not sent as typed`);
  }
}
/* ---------- 8c-1b. A no, a limit or a wish said in passing ---------- */
for (const [query, never, atLeast] of [["gloves, none with powder", /latex|poly/i, 3], ["frying pans, no non stick coating", /non-stick/i, 0], ["trash bags no larger than 33 gallons", /4[05] gal|55 gal/i, 9], ["9x9 boxes, i don't want compartments", /3 compartments|foil|fork/i, 3], ["tongs that don't have plastic handles", /plastic/i, 5], ["paper cups, not the tiny 2 oz ones", /plastic/i, 11], ["straws but no bendy ones", /flexible/i, 7], ["forks, not disposable", /plastic|wooden|kit/i, 8], ["16 oz lids, none with a dome", /dome/i, 1], ["tongs not longer than 9 inches", /stainless/i, 4], ["black trash bags 33 gal 3 cs also clear ones 2 cs", /natural/i, 4], ["2 cutting boards red, 2 green, 1 yellow", /knife/i, 3], ["a mop bucket, 2 mop heads and a handle", /knife/i, 4], ["strainer, colander and a china cap", /bouffant|hat|shot/i, 2]]) {
  count += 1;
  const rows = answersIn(search(query)).flatMap((one) => [...groups(one).flat(), ...(one.chart?.cups ?? []).flatMap((cup) => cup.lids.flat().map((id) => items.find((it) => it.id === id)))]);
  const slip = rows.find((one) => never.test(`${one.title} ${one.size ?? ""}`));
  if (slip || rows.length < atLeast) wrong.push(`${query}: ${rows.length} rows${slip ? `, ${slip.title} among them` : ""}`);
}
/* ---------- 8c-1c. "Only" something the listing never says ---------- */
{
  const COLORS = /\b(?:red|green|blue|white|black|clear|yellow|brown|tan|cream|kraft|orange|purple|pink|gray|silver|gold|natural|color|colors|mustard|ketchup)\b/i;
  const MADE = /foam|plastic|paper|wood|bamboo|stick|steel|alumin|\btin\b|wire|glass|vinyl|nitrile|latex|poly|bagasse|nylon|cotton|rayon|rubber|silicone|pvc|\babs\b|napkin|tissue|foil/i;
  const rowsIn = (answer) => ({ sure: answersIn(answer).flatMap((one) => one.found.map(({ id }) => items.find((it) => it.id === id))), all: answersIn(answer).flatMap((one) => groups(one).flat().map(({ id }) => items.find((it) => it.id === id))) });
  for (const [group, names] of [["gloves", ["nitrile gloves", "poly gloves", "housekeeping gloves"]], ["tumblers", ["newport tumblers"]], ["tools", ["cambro tongs"]]])
    for (const name of names) {
      const words = name.replace(/s$/, "").split(" ");
      const mine = items.filter((one) => one.group === group && words.every((word) => new RegExp(`\\b${word}`, "i").test(one.title)));
      if (!mine.length) wrong.push(`${name}: names nothing in ${group}`);
      for (const [word, says] of [["large", (one) => /\b(?:XS|S|M|L|XL)\b|\d/.test(one.size ?? "")], ["green", (one) => COLORS.test(`${one.title} ${one.detail ?? ""} ${(one.codes ?? []).map(([label]) => label).join(" ")}`)], ["rubber", (one) => MADE.test(`${one.title} ${one.detail ?? ""}`)]])
        for (const typed of [`${name} ${word} only`, `${name}, ${word} only`]) {
          const open = mine.filter((one) => !says(one));
          if (!open.length || (word === "large" && group !== "gloves")) continue;
          count += 1;
          const { sure, all } = rowsIn(search(typed));
          if (open.some((one) => !all.includes(one) || sure.includes(one))) wrong.push(`${typed}: not set apart to ask about`);
        }
    }
  // Two refusals with nothing between them. The codes offered inside a row are held to them too.
  for (const [kind, words] of [["cutting boards", ["green", "red", "blue", "white", "yellow"]], ["trash bags", ["black", "clear", "natural"]], ["gloves", ["latex", "vinyl", "nitrile"]], ["cups", ["foam", "paper"]], ["tongs", ["red", "green", "plastic"]], ["aprons", ["black", "red", "vinyl"]], ["napkins", ["beverage", "dispenser", "dinner"]], ["tumblers", ["red", "blue", "clear"]], ["straws", ["black", "red", "giant"]], ["forks", ["salad", "plastic", "wooden"]]])
    for (const a of words) for (const b of words) if (a !== b) for (const typed of [`${kind}, no ${a} no ${b}`, `${kind} no ${a} no ${b}`, `${kind}, not ${a} not ${b}`, `${kind}, no ${a}, no ${b}`, `${kind} without ${a} no ${b}`]) {
      count += 1;
      const answer = search(typed);
      const banned = new RegExp(`\\b(?:${a}|${b})\\b`, "i");
      const bad = groups(answer).flat().find((one) => banned.test(one.title) || codesLeft(one, answer).some(([label]) => banned.test(label)));
      if (bad || (!groups(answer).flat().length && !/ listed (?:is|are) /.test(answer.head ?? ""))) wrong.push(`${typed}: ${bad ? `offers ${bad.title}` : `nothing shown, "${answer.head}"`}`);
    }
  // A bowl is round, a liner isn't a pan, and foil half pans are only close to steam table pans.
  for (const [typed, test, never, near] of [["containers 32 oz not round", null, /bowl|round/i, /Styrofoam food container/], ["containers with lids, not round", null, /bowl|round/i, /Styrofoam food container/], ["sheet pans full size", /liner/i, null, /liner/i], ["sheet pans", /liner/i, null, /liner/i], ["baking sheets half size", /liner/i, null, /liner/i], ["plates, anything but round", /plate/i, /^round/i, /paper plate/i], ["sheet pans half size, 2 cs forks", /liner/i, null, /liner/i], ["steam table pans half size", /Aluminum/, null, /Aluminum pan, half/], ["steam table pans half size, no aluminum", null, /Aluminum/, /Steam table/]]) {
    count += 1;
    const { sure, all } = rowsIn(search(typed));
    const slip = (test && sure.find((one) => test.test(one.title))) || (never && all.find((one) => never.test(one.title)));
    if (slip || !all.some((one) => near.test(one.title))) wrong.push(`${typed}: ${slip?.title ?? "the close ones are missing"}`);
  }
  count += 1;
  if (!/pizza cutter, bench scraper or whisk/.test(search("pizza cutter, bench scraper and a whisk").head)) wrong.push("pizza cutter, bench scraper and a whisk: not named");
}
/* ---------- 8c-2. Misspelled, with a second one after it, and inside an order ---------- */
/** Everything on the page for one search, or for the parts of an order that are about this kind of thing. */
const onPage = (answer) => answersIn(answer).flatMap((one) => [...groups(one).flat(), ...(one.chart?.cups ?? []).flatMap((cup) => [cup.ids[0], ...cup.lids.flat()].map((id) => items.find((it) => it.id === id)))]);
let slippedOut = 0;
for (const [kind, words] of Object.entries({
  gloves: [["latex", "latx"], ["latex", "latexx"], ["vinyl", "vynil"], ["vinyl", "vinly"]],
  cups: [["foam", "stryofoam"], ["foam", "styrofom"], ["foam", "styrafoam"], ["plastic", "plastc"], ["plastic", "plasitc"]],
  plates: [["foam", "stirofoam"], ["foam", "styrofaom"], ["bagasse", "bagase"]],
  "takeout boxes": [["foam", "stryofoam"], ["bagasse", "bagass"], ["plastic", "plastik"]],
  forks: [["wood", "wooden"], ["wood", "wood"], ["plastic", "plasic"]],
  napkins: [["karat", "karrat"]],
  "trash bags": [["black", "blck"], ["clear", "cleer"]],
}))
  for (const [word, typed] of words) {
    const has = (one) => (word === "wood" ? /wood/i : HAS[word]).test(one.title) && !(word === "plastic" && !/plastic/i.test(one.title));
    const other = word === "foam" ? "plastic" : "foam";
    for (const query of [`${kind} no ${typed}`, `${kind} no ${typed} for us`, `${kind} without ${typed} for me`, `${kind}, no ${typed} or ${other} for us`, `${kind} without ${other} or ${typed} for me`, `${kind} apart from ${typed}`, `${kind} besides ${typed}`, `${kind} other than ${typed} for us`, `no ${typed} ${kind} for us`, `2 cases ${kind} (no ${typed}), 3 cases tongs`, `2 cases ${kind} no ${typed} and 3 cases aprons`, `3 cases tongs, 2 cases ${kind} without ${typed} for Friday`, `${kind}, ${typed} not wanted`, `we can't have ${typed}, need ${kind}`, `${kind} -${word}`, `${kind}, ${word} is a problem here`]) {
      count += 1;
      slippedOut += 1;
      const answer = search(query);
      const slip = onPage(answer).find((one) => has(one) && !/tong|apron/i.test(one.title));
      if (slip) wrong.push(`${query}: shows ${slip.title}`);
      if (!onPage(answer).length && !answer.head && !answer.also) wrong.push(`${query}: nothing said`);
      if (askAnyway(answer).question !== query) wrong.push(`${query}: not sent as typed`);
    }
  }
for (const query of ["12 oz cups without lidds", "16 oz clear cups no lidds for us", "16 oz cups, lids not needed", "I don't need lids, just 16 oz cups"]) {
  count += 1;
  const rows = onPage(search(query));
  if (!rows.length || rows.some((one) => one.group === "lids")) wrong.push(`${query}: ${rows.length} rows, lids among them`);
}
// A "no" that can't be read lists nothing, offers nothing to open, and still sends every word.
for (const query of ["we hate foam plates", "gloves, my wife can't touch latex", "we're off foam, show me 16 oz cups", "napkins, karat not our thing", "plates, foam doesn't work for me", "gloves leaving latex aside", "12 oz cups, foam need not apply", "let's pass on foam, 12 oz cups", "steer clear of foam, takeout boxes", "gloves, latex would be a problem", "gloves, we had an issue with latex", "98mm lids, domes are useless to us", "tongs of any kind bar plastic", "forks, wood gives splinters so not that", "cups, styrofoam is illegal now", "customers complain about foam plates", "gloves with latex are a no", "no-foam takeout boxes", "we've banned foam cups", "gloves: latex = bad", "plates noo foam", "gloves -latex", "latex makes my crew itch, gloves", "napkins from anyone but karat", "paper cups please, the foam kind isn't welcome", "need bowls, foam is not an option", "trash bags 33 gal, clear won't do", "gloves, vinyl or nitrile, latex forbidden", "2 cs foam plates - no wait, not foam, bagasse", "don't give me plastic straws", "tumblers, cambro is too pricey, others?", "gloves allergic latex", "could i get cups that won't be foam", "86 the foam cups", "prefer paper over foam cups", "gloves munga latex", "stop sending foam plates", "nobody likes foam plates", "deli containers but the foam version is a hard pass", "hold off on foam cups", "our clinic bans latex so 4 boxes of gloves", "styrofoam plates are not what I want", "cups 16oz (foam = no)", "tired of plastic forks, what else", "tongs, plastic ones melt on us", "cambro stuff is off limits, need pitchers"]) for (const group of ["", "cups", "gloves"]) {
  count += 1;
  const answer = search(query, group);
  if (everything(answer).length || answer.chart || answer.parts || answer.go || answer.head !== CANT_TELL) wrong.push(`${query} (${group}): lists ${everything(answer).length}, "${answer.head}"`);
  if (askAnyway(answer).question !== query) wrong.push(`${query}: not sent as typed`);
}
// These have a "no" in them that rules nothing out.
for (const [query, code] of [["no rush, 3 cases tongs", "6TGS110"], ["No. 5112", "5112"], ["item no 5112", "5112"], ["gloves no powder", "FP-GV1006"], ["98 mm flat lid no hole", "C-KC626TS-NHU"], ["non stick frying pan", "SEW1020"], ["lids that won't leak, 12 oz hot cup", "C-KDL516"], ["if you don't have 12 oz clear cups, 16 oz clear cups", "C-KC16"], ["-tongs 2 cs\n-16 oz clear cups 3 cs", "C-KC16"], ["gloves, latex please", ""], ["cups, plastic is fine", ""], ["do you not have C-KC16", "C-KC16"]]) {
  count += 1;
  const rows = onPage(search(query));
  if (!rows.length || (code && !rows.some((one) => codes(one).includes(code)))) wrong.push(`${query}: ${rows.length} rows, no ${code}`);
}
// A no to something the list never names keeps what they asked for, as close, with a line about the part it can't answer.
for (const query of ["gloves no zorblax", "plates without zebra", "napkins, no fountain pens", "napkins but not scented", "aprons, no logo", "2 cs napkins, no fountain pens, 3 cs forks"]) {
  count += 1;
  const answer = search(query);
  const says = [answer.head, answer.say].join(" ");
  if (!onPage(answer).length || answer.found.length || !/The list doesn't say/.test(says)) wrong.push(`${query}: ${onPage(answer).length} rows, "${says}"`);
  if (askAnyway(answer).question !== query) wrong.push(`${query}: not sent as typed`);
}
{
  // Both kinds go, the two that say they're something else stay, and the one that doesn't say stands apart.
  count += 1;
  const answer = search("gloves that are neither latex nor vinyl");
  if (answer.found.length !== 2 || !answer.more.some((part) => / not listed/.test(part.title))) wrong.push(`gloves that are neither latex nor vinyl: ${answer.found.length} rows`);
  count += 1;
  if (!/^All 36 glasses listed are Libbey\./.test(search("glasses, no libby").head)) wrong.push(`glasses, no libby: "${search("glasses, no libby").head}"`);
}
for (const [query, never] of [["steak knives without wooden handle", /wood/i], ["every cup but foam", /foam/i], ["trash bags in any color but black", /black/i], ["plates nofoam", /foam/i], ["gloves nolatex", /latex/i], ["foamless cups", /foam/i], ["12oz cups w/o styro", /foam/i], ["bagasse-less boxes", /bagasse/i], ["bowls everything except styro", /foam/i], ["gloves but nothing latexy", /latex/i], ["16 oz clear cup lids minus domes", /dome/i], ["plates (absolutely no styrofome)", /foam/i], ["cups and lids 16oz no foam whatsoever", /foam/i], ["paper straws only, no plastic for us or karat", /plastic|karat/i], ["omit karat from napkins", /karat/i], ["napkins, any maker other then karat", /karat/i], ["plastic-free straws", /\bplastic/i], ["trash bags minus blak", /black/i], ["skip the vinyl, need aprons", /vinyl/i], ["avoid stirofoam or plastic cups for us", /foam|plastic/i], ["forks: exclude plastic, 4 cases; tongs: 2 cases", /plastic fork/i], ["takeout boxes that r not foam pls", /foam/i], ["trash bags, black ones only, no clears", /clear/i], ["lids for C-KC24 except the sipper", /sipper/i], ["cutting boards every color except red", /zzz/], ["12 oz hot cups no lids and 200 straws no paper", /^(?!.*wrapped).*paper.*straw/i], ["one of my cooks is allergic to latex, need gloves", /latex/i], ["cups except the paper n foam", /foam|paper/i], ["no clear and black trash bags", /clear|black/i], ["forks not made from plastic", /plastic/i], ["3 cs 16oz cups no foam and 2 cs forks no wood", /foam|wood/i]]) {
  count += 1;
  const rows = onPage(search(query));
  const slip = rows.find((one) => never.test(one.title));
  if (!rows.length || slip) wrong.push(`${query}: ${slip ? `shows ${slip.title}` : "nothing shown"}`);
}
// Codes ruled out, whatever follows them.
for (const query of ["cups, not C-KC16 or C-KC20 for us", "clear cups no C-KC16", "clear cups except C-KC16 for me", "2 cases clear cups not C-KC16, 3 cases tongs"]) {
  count += 1;
  if (onPage(search(query)).some((one) => codes(one).includes("C-KC16"))) wrong.push(`${query}: shows C-KC16`);
}
// Every word the list can't place still gets a way to ask, and never the whole list.
for (const word of ["hello", "the", "a", "please", "ok", "thanks", "2", "what", "zebra", "asdf", "?", "..."]) {
  count += 1;
  const answer = search(word);
  if (answer.found.length > 60 || (!everything(answer).length && !answer.head) || (everything(answer).length && !answer.left)) wrong.push(`${word}: ${answer.found.length} rows, "${answer.head}"`);
}

/* ---------- 8c. Every code with an amount, a date and a second code ---------- */
const ALL = items.flatMap((one) => (one.codes ?? []).map(([, code]) => ({ one, code }))).filter(({ code }) => !/[ ,/]/.test(code) && /\d/.test(code) && code.length > 3);
const holding = (answer, code) => everything(answer).some((one) => codes(one).some((c) => flat(c) === flat(code)));
for (const [i, { one, code }] of ALL.entries()) {
  const other = ALL[(i * 7 + 11) % ALL.length];
  for (const query of [`2 cases ${code}`, `${code} 2 cases by 1/12`, `${code} by 12/30`, `${code} for Friday`, `3 boxes of ${code}`, `10 ${code}`]) {
    count += 1;
    const answer = search(query);
    if (!holding(answer, code)) wrong.push(`${query}: ${code} isn't a match`);
    for (const bad of rules(query, answer)) wrong.push(`${query}\n    ${bad}`);
    if (/12|Friday/.test(query.replace(code, "")) && askFor(one, answer).question !== query) wrong.push(`${query}: the date isn't in "${askFor(one, answer).question}"`);
  }
  if (flat(other.code) === flat(code) || codes(one).includes(other.code)) continue;
  for (const query of [`3 cases ${code} and 2 cases ${other.code} for Friday`, `2 cases ${code} and 3 cases ${other.code} by 12/30`, `${code}, ${other.code}`]) {
    count += 1;
    const answer = search(query);
    if (!holding(answer, code) || !holding(answer, other.code)) wrong.push(`${query}: ${holding(answer, code) ? other.code : code} isn't a match`);
    if (!answer.order && !answer.parts) wrong.push(`${query}: no way to ask about all of it`);
    if (askAnyway(answer).question !== query || askAnyway(answer).rows.length) wrong.push(`${query}: sent as "${told(askAnyway(answer))}"`);
    for (const bad of rules(query, answer)) wrong.push(`${query}\n    ${bad}`);
  }
}
// One slip in a code: the right one is offered as close, and what was typed is what's sent.
let slipped = 0;
for (const { code } of ALL.filter((each) => /^[A-Z]+-?[A-Z\d-]+$/.test(each.code) && /\d/.test(each.code) && flat(each.code).length > 5)) {
  const last = code.length - 1;
  for (const typo of [code.slice(0, last - 1) + code[last] + code[last - 1], code.slice(0, 3) + code.slice(4)]) {
    if (flat(typo) === flat(code) || !/\d/.test(typo) || items.some((one) => codes(one).some((c) => flat(c).startsWith(flat(typo)) || c.split(/[()]|, | or |\//).some((part) => flat(part).startsWith(flat(typo)) || flat(typo) === flat(part.replace(/^[A-Z]+-/, "")))))) continue;
    count += 1;
    slipped += 1;
    const answer = search(typo);
    if (answer.found.length) wrong.push(`${typo}: called a match`);
    if (askAnyway(answer).question !== typo) wrong.push(`${typo}: sent as "${askAnyway(answer).question}"`);
    if (!answer.near.length || answer.nearTitle !== "Did you mean" || answer.near.length > 3) wrong.push(`${typo}: ${answer.nearTitle} ${answer.near.length}`);
  }
}

/* ---------- 8d. Everyday words are never read as a product ---------- */
const EVERYDAY = ("about above across after again against ago air almost alone along already always among animal another answer anything apart appear area around arrive article aunt autumn away baby back bad ball bank base bath beach bear beautiful become bed before began begin behind believe below " +
  "beside best better between beyond bird birth bit blood blow boat body bone book born borrow both bottom boy branch brave break breath bridge bright bring broke brother brought build built business busy call came camp captain care careful carry catch caught cause center central century certain chance change chapter character charge " +
  "child children choose church circle city claim class climb clock close clothes cloud coach coast cold collect college come common community company compare complete condition consider contain continue control correct cost could count country couple course cousin cover cross crowd cry current customer cut daily damage dance danger dark date daughter dead deal dear death " +
  "decide deep degree department depend describe desert design develop die differ different difficult dinner direct dirty discover discuss disease distance divide doctor dog dollar done door doubt down draw dream dress drive drop during dust duty each early earth east easy effect effort either electric else empty end enemy energy engine enjoy enough enter entire equal escape especially even evening " +
  "event ever every exact example except excite exercise expect explain eye face fact fail fair fall family famous far farm fast father favor fear feel feet fell felt few field fight figure fill final find finger finish fire first five floor flow flower fly follow force foreign forest forget form forward found four free fresh friend front fruit full fun funny future game garden gate gather gave general gentle girl give glad goes gone " +
  "government grand grass gray great ground group grow guess guest guide hair half hall hand happen happy hard hardly head health hear heard heart heat heavy held help here high hill history hold hole holiday home honest hope horse hospital hot hotel hour house however huge human hundred hurry hurt husband idea important inch include increase indeed inside instead interest island job join journey judge jump just keep kept key kill king kitchen " +
  "knee knew know known lack lady lake land language large last late later laugh law lay lead learn least leave led left leg lesson letter level life lift light likely limit line list listen little live local lonely long look lose loss lost loud love low lucky lunch machine made mail main major make man manner many map march mark market marry master match matter maybe mean measure meat medicine meet member memory mention method middle might mile military million mind mine minute miss mistake " +
  "modern moment money month moon moral morning most mother mountain mouth move movement much music must name narrow nation native nature near nearly necessary neck need neighbor neither never new news next nice night nine none noon normal north nose note nothing notice number object ocean offer office officer often old once open operate opinion opposite order ordinary original other ought outside over own owner page pain paint pair parent park part party pass past path patient pattern pause peace " +
  "people perfect perhaps period permit person phrase picture piece place plan planet plant play please plenty pocket point police poor popular position possible power practice prepare present president press pretty prevent price print private probably problem process produce product program promise proper protect proud prove provide public pull purpose push put quarter question quick quiet quite race rain raise ran range rather reach read ready real reason receive record region regular " +
  "relation remain remember repair repeat reply report represent require rest result return rich ride right ring rise river road rock room root rough round rule run rush sad safe sail salt same sand save saw say scale scene school science score sea search season second secret section see seed seem seen select self sell send sense sentence separate serious serve service settle seven several shade shall shape share sharp shelf shine ship shoe shoot shop shore shoulder shout show shut sick side sight sign silent similar simple since sing sister situation size skill skin sky sleep slept slow " +
  "smell smile smoke snow social society soft soil soldier solution solve someone son song soon sorry sort sound south space speak special speech speed spell spend spoke sport spread spring stage stairs stand star start state station stay steal step still stone stood stop store storm story strange stranger stream street strength strong student study subject success such sudden suffer suggest suit summer sun supply support suppose sure surface surprise sweet swim system table tail take talk tall taste taught teach teacher team tell temperature ten tent term test than thank their then theory there these they thick thin thing think third though thought thousand threw through throw thus tie tight till time tiny tire title " +
  "together told tomorrow tone tongue tonight took tool tooth top total touch toward town trade traffic train travel tree triangle trip trouble truck true trust truth try turn twenty twice type uncle under understand unit until upon use usual valley value various very view village visit voice vote wage wait walk wall want war warm wash waste watch water wave way weak wealth wear weather wedding week weight welcome well went west wheel where whether while white whole whose why wide wife wild win wind window winter wish within without woman women wonder wood word work world worry worse worst worth would write written wrong yard year yellow yes yesterday yet young").split(" ");
/** A match for one everyday word has that word, or its start, on the item or in its other names. */
const OTHER_NAMES = "bath cold cover duty hand hot hotel kitchen large lunch party service shop soft spring water yellow".split(" ");
let everyday = 0;
for (const word of new Set(EVERYDAY)) {
  count += 1;
  everyday += 1;
  const answer = search(word);
  for (const bad of rules(word, answer)) wrong.push(`${word}\n    ${bad}`);
  const stem = word.replace(/(?:es|s)$/, "");
  for (const one of [...answer.found, ...answer.near].slice(0, 1)) if (!`${one.title} ${one.size} ${one.detail} ${one.group}`.toLowerCase().includes(stem) && !OTHER_NAMES.includes(word)) wrong.push(`${word} became ${one.title}`);
}

/* ---------- 9. What's printed finds its own row ---------- */
for (const one of items) {
  for (const query of [one.title, one.size && `${one.title} ${one.size}`, one.size && `${one.size} ${one.title}`, one.detail && one.size && `${one.title} ${one.size}`, one.pack && !/Ask about/.test(one.pack) && `${one.title} ${one.pack}`].filter(Boolean)) {
    count += 1;
    const answer = search(query);
    if (!everything(answer).some((other) => other.id === one.id)) wrong.push(`${query}: its own row is missing`);
    for (const bad of rules(query, answer)) wrong.push(`${query}\n    ${bad}`);
  }
}

/* ---------- 10. No word is lost ---------- */
const LEFT = ["for 300 people", "every week", "by Friday", "and rice", "before 12/20", "not the cheap ones", "without holes", "price", "in Saipan", "wheat free", "halal", "no plastic", "delivered to Dededo", "same as last time"];
for (const [i, one] of items.entries()) {
  const name = one.title.toLowerCase().split(",")[0];
  for (const extra of [LEFT[i % LEFT.length], LEFT[(i * 5 + 3) % LEFT.length]]) {
    const query = `${name} ${extra}`;
    count += 1;
    const answer = search(query);
    for (const bad of rules(query, answer)) wrong.push(`${query}\n    ${bad}`);
    const first = answer.found[0] ?? answer.near[0];
    const sent = first ? askFor(first, answer) : askAnyway(answer);
    if (!sent.question?.includes(query)) wrong.push(`${query}: sends "${sent.question}"`);
  }
}

/* ---------- 11. Searches buyers might type, and what each should do ---------- */
const ask = (query, want) => check(query, { message: query, ...want });
ask("i need 2 cases of 16 oz clear cups with dome lids", { cups: "C-KC16", left: false });
ask("I need 500 clear 16 oz cups with lids", { cups: "C-KC16", left: false });
for (const query of ["9x9x3", "9x9x3 bagasse", "9x9x3 clamshell"]) ask(query, { found: "", near: "KE-BHC99-1C ..." });
for (const query of ["fiesta plates", "party plates"]) ask(query, { found: "", near: "KE-BPR06-1C ..." });
ask("to go boxes for fiesta", { found: "", near: "FP-FTG30K ..." });
for (const query of ["kelaguen container", "BBQ containers"]) ask(query, { found: "KE-BHC66-1C ..." });
ask("large vinyl gloves for kitchen prep", { found: "", near: "GE-Vinyl-L ..." });
ask("i need trash bags for 55 gallon cans", { found: "366022N ..." });
ask("glass #15651", { found: "15651" });
check("no. 5126", { found: "5126", message: "no. 5126" });
ask("32 oz cup w/ dome lid", { cups: "C-KC32" });
ask("forks and spoons", { found: "U2005W_UPC ...", never: ["CK-6PC"] });
check("tounges 12 inch", { found: "12TGS133 ..." });
ask("clening brush", { found: "", near: "4203 ..." });
ask("9 oz cup lid", { cups: "C-KC9 TP9R-Dart", never: ["C-KDL96-PP"] });
ask("lid for 12 oz 96mm", { left: true });
ask("lid for 96mm cup", { cups: TUBS });
ask("C-KC12 92mm", { found: "", near: "C-KC12" });
check("1/6 pan 6 deep", { found: "88002", message: "1/6 pan 6 deep" });
if (askFor(search("1/6 pan 6 deep").found[0], search("1/6 pan 6 deep")).pick?.of[0].code !== "88166") wrong.push("1/6 pan 6 deep doesn't list 88166 first");
ask("88164 6 deep", { found: "" });
ask("Can I get a price on 12 x 18 red cutting boards?", { found: "PER1218MR ..." });
check("paper straw", { found: "KE-C9451 KE-C9338 KE-C9300W", near: "C9091 C9125" });
ask("what fits the 8 oz paper hot cup", { cups: "C-K508W", left: false });
ask("10 oz clear cup", { found: "", near: "C-KC9 ..." });
ask("take out box", { found: "FP-FTG30K ..." });
for (const query of ["gloves for latex allergy"]) ask(query, { found: "", never: ["FP-GL1016", "PF-GL1019"] });
check("gluten free", { none: CANT_TELL });
check("XY-1234", { none: UNREAD });
check("2 cases of C-KC16", { found: "C-KC16", message: "2 cases of C-KC16" });

// Sixty requests written before looking at what each brings back. Every word has to reach the message.
for (const query of [
  "white plastic spoons 1000 count",
  "do you guys have any boba lids",
  "clear 20oz cup and flat lid",
  "aluminum half pans with covers",
  "chef hats",
  "wax paper",
  "small to-go containers for sauce",
  "kitchen shears",
  "bus tubs",
  "2 gallon water pitcher",
  "steak knives for 40 people",
  "yellow cutting board 18x24",
  "13 gallon trash bags white",
  "biodegradable straws",
  "gloves size small box of 100",
  "brown bags for lunch",
  "where can I park",
  "can i pay with credit card",
  "wine glasses 12 dozen",
  "beer mugs",
  "coffee cups with lids 12oz black",
  "soup containers 16oz with lids",
  "plastic wrap 18 inch",
  "tin foil heavy duty",
  "paper plates 9 inch 500 pcs",
  "bowls for ramen",
  "microwave safe containers",
  "ice cream scoop size 8",
  "stainless tongs 9 in",
  "thermometer for the freezer",
  "need a quote for 10 cases c-kc20 and 10 cases c-kc626ts",
  "napkins for bar",
  "white napkin 2 ply dinner",
  "styrofoam clamshell 3 comp",
  "plate lunch boxes",
  "8 inch foam box",
  "hair nets 100ct",
  "aprons disposable",
  "toilet paper for hotel",
  "paper towel dispenser",
  "can liners 55 gal 2 mil",
  "umbrella picks",
  "toothpicks individually wrapped",
  "grease trap cleaner",
  "mop heads",
  "red solo cups 16 oz",
  "wooden stir sticks",
  "12 inch frying pan",
  "mustard bottles",
  "shot glasses 1.5 oz",
  "forks heavy weight black",
  "spork",
  "FP-PL400",
  "KE-BHC96",
  "is C-KDL516 available in white",
  "lid for 22oz tumbler",
  "sip lid for iced coffee 16oz",
  "grocery bags with handles",
  "rubber gloves large for dishwashing",
  "do you carry anything halal certified",
]) check(query, {});
check("deli paper", { none: MISSING_THING });
check("margarita glass", { found: "" });
ask("can opener for #10 cans", { found: "", message: "can opener for #10 cans" });
for (const query of ["no lids, 12 oz foam cup", "12 oz foam cup without lids"]) ask(query, { found: "12B12" });
ask("small to-go containers for sauce", { found: "", near: "FP-P100-PP ..." });
check("where can I park", { found: "", go: true });
ask("toothpicks individually wrapped", { found: "", near: "77100 77090 ..." });
ask("red solo cups 16 oz", { found: "", near: "C-KC16 ..." });
ask("wooden stir sticks", { found: "", near: "C9101(Black) ..." });
ask("forks heavy weight black", { found: "", near: "U2005W_UPC ..." });
for (const query of ["lid for 22oz tumbler", "wax paper", "bus tubs"]) check(query, { none: MISSING_THING });
check("aluminum half pans with covers", { found: "5112 5122AP 5132PSS 5132AP", more: "5000AP" });
check("foil pans with lids", { more: "5000AP" });
ask("bags for bread", { found: "", near: "WPK2 ..." });
ask("bowls for ramen", { found: "B22W B32W ..." });
ask("grocery bags with handles", { found: "" });

/* ---------- 12. Sixty more, with what each should do ---------- */
for (const [query, want] of Object.entries({
  "20oz cold cup dome lid no straw hole": { cups: "C-KC20" },
  "can I put C-KC107TS on a 24oz": { cups: "C-KC24 C-K524W 24B16 24FC48", lids: "C-KC107TS" },
  "C-KDL107 and C-KC32": { parts: "C-KDL107|C-KC32" },
  "4 cases C-KC20, 4 cases C-KC626TS-SH": { parts: "4 cases C-KC20|4 cases C-KC626TS-SH" },
  "lids for 9oz and 16oz clear cups": { cups: "C-KC9 TP9R-Dart C-KC16", left: false },
  "black coffee lids 16 oz 3 cases": { cups: "C-K516W" },
  "does the 107 lid fit 24 oz cups": { cups: "C-KC24 C-K524W 24B16" },
  "flat lids for cold cups no hole": { cups: "C-KC9 C-KC12-S C-KC12 C-KC16 C-KC20 C-KC24 C-KC32 TP9R-Dart" },
  "souffle cups with lids 2oz": { cups: "FP-P200-PP" },
  "lid for 5 oz cup": { found: "", near: "" },
  "12oz foam cups and lids 5 cases": { cups: "12B12 12FC20" },
  "soup bowl 32 oz with cover": { cups: "B32W" },
  "C-KC16W": { found: "", near: "C-KC16 ..." },
  "KE-BHC88-2C": { found: "", near: "KE-BHC88-1C KE-BHC88-3C" },
  5132: { found: "5132AP 5132PSS" },
  U2005: { found: "U2005W_UPC" },
  "trash bags 40 x 48": { n: 3 },
  "can liners 33 gallon black 2 cases": { found: "334016K-BIO" },
  "55 gallon trash bags heavy duty": { found: "", near: "366022N ..." },
  "clear trash bags 45 gal": { found: "40462MLCLR" },
  "foil 18 x 500": { n: 1 },
  "aluminum foil 12 inch roll": { n: 1 },
  "heavy duty foil 24 inch": { n: 1 },
  "deep half pans foil 1 case": { found: "5132PSS 5132AP" },
  "full size foil pans shallow": { found: "5110" },
  "6 inch deep 1/3 pan": { found: "88002" },
  "perforated steam pan": { found: "88002" },
  "7 inch clamshells foam": { found: "", near: "TG1 TG3" },
  "hinged 3 compartment 9 inch foam": { found: "SJ93" },
  "bagasse 9x6": { found: "KE-BHC96-1C" },
  "11 inch to go box": { found: "", near: "KE-BHC99-1C ..." },
  "clear plastic clamshell 5 inch": { found: "SP-CHC5X2" },
  "black microwave container 38oz": { found: "IM-FC1038B_T" },
  "round microwavable container 32oz": { found: "IM-FC4032B_CN" },
  "boba straws black": { found: "", near: "C9060s" },
  "stirrers for coffee 1000": { n: 4 },
  "wrapped straws": { n: 5 },
  "nitrile gloves large 10 boxes": { found: "" },
  "vinyl gloves medium no powder": { found: "GE-Vinyl-M ..." },
  "XL gloves not latex": { found: "", never: ["PF-GL1019", "FP-GL1016"] },
  "cut resistant gloves": { found: "" },
  "hairnets black": { found: "HAIR-NET" },
  "cook apron with pockets": { found: "" },
  "12 inch red tongs": { n: 1 },
  "tongs 9 inch black 6 pcs": { n: 2 },
  "2 oz ladle": { none: MISSING_THING },
  "#8 scoop gray": { found: "AL1268" },
  "#16 disher": { found: "", near: "AL12612 ..." },
  "18x24 green cutting board": { n: 1 },
  "cutting board for chicken yellow": { found: "" },
  "10 inch non stick pan": { n: 1 },
  "chef knife 10 in": { n: 2 },
  "meat thermometer digital": { found: "DT84116 DT84117" },
  "libbey pint 16 oz": { found: "1639HT" },
  "wine glass 8 oz": { found: "", near: "8466 ..." },
  "beer mug 12oz 2 dozen": { found: "5309" },
  "paper towels roll for bathroom": { found: "", near: "JS-RTW750 ..." },
  "toilet paper 2ply by Dec 31": { found: "KG046" },
  "do you have straws, napkins and forks?": { found: "C9091 ...", never: ["CK-6PC"] },
})) ask(query, want);

/* ---------- 13. A hundred more, cups and lids first ---------- */
for (const [query, want] of Object.entries({
  "Our barista needs tops for the 16 ounce coffee cups": { cups: "C-K516W" },
  "what size lid do i need for 20oz iced latte cups": { cups: "C-KC20" },
  "are the lids for 16oz and 24oz cold cups interchangeable": { cups: "C-KC16 C-KC24" },
  "24 oz plastic cups + dome lids x 4 cases": { cups: "C-KC24" },
  "do the 90mm black lids go on 8oz coffee cups": { cups: "C-K508W" },
  "12oz soup cups with lids foam": { cups: "12FC20" },
  "32oz drink cups and lids for BBQ party": { cups: "C-KC32" },
  "clear cup 98mm rim which lids": { cups: C98 },
  "lids that fit both 12 and 20 oz paper cups": { cups: "C-K512W C-K520W" },
  "C-KC24 dome or flat?": { cups: "C-KC24" },
  "is there a lid for the 4 oz espresso cup": { cups: "C-K504W" },
  "2oz sauce cups and lids 5 cs": { cups: "FP-P200-PP" },
  "finadene cups with covers 4 oz": { cups: "FP-P400-PP" },
  "flat lid no straw slot 20 oz clear": { cups: "C-KC20" },
  "is 107mm the lid for 32oz?": { cups: "C-KC32 32FC48 B32W" },
  "styrofoam bowls and lids 22oz and 32oz": { cups: "B22W B32W" },
  "hot soup container w/ lid 16oz": { cups: "FP-GFC16W 16FC20" },
  "sippy lids for iced drinks 98mm": { cups: C98 },
  "need lids only 16 oz clear": { cups: "C-KC16" },
  "got 92 mm cups what lids do you have": { cups: "C-KC9 C-KC12-S" },
  "dart 12J12 lid": { found: "", near: "12B12" },
  "lid C-KDL516 for C-K520W?": { cups: "C-K520W", lids: "" },
  "9 ounce clear cups w lids 1000 pcs": { cups: "C-KC9 TP9R-Dart" },
  "20 oz paper cup lids white": { cups: "C-K520W" },
  "black dome lids 90 mm": { cups: HOT },
  "c-kc16 w/ lids strawless": { cups: "C-KC16" },
  "paper cups 4oz 8oz no lids": { found: "C-K504W C-K508W C-K508" },
  "1 oz jello shot cups with lids": { cups: "FP-P100-PP FP-P100TALL-PP" },
  "do you have lids for 10oz foam bowls": { cups: "B22W", left: true },
  "I have a box of 98 mm cups, what lids are there": { cups: C98 },
  "black lids for my 20 ounce hot cups pls": { cups: "C-K520W" },
  "12 oz paper coffee cup with sipper lid, 2 cases": { cups: "C-K512W" },
  "16 oz foam with straw slot lids": { cups: "16B16 16FC20" },
  "What lid is for C-KC12-S and what lid is for C-KC12": { cups: "C-KC12-S C-KC12" },
  "smoothie cups 24oz with dome": { cups: "C-KC24" },
  "clear lids 9oz": { cups: "C-KC9 TP9R-Dart" },
  "soup bowls w lids, 32 oz, 1 cs": { cups: "B32W" },
  "do 12oz hot lids fit 16oz hot cups": { cups: "C-K512W C-K516W" },
  "4 oz cups and lids": { cups: "C-K504W FP-P400-PP" },
  "where are the lids for 8oz foam cups": { cups: "8B8" },
  "deli tubs with lids 8oz 10oz": { cups: "FP-GFC8W 8FC20 FP-GFC10W" },
  "90mm lids 3 cases": { cups: HOT },
  "lid for microwave bowl 24 oz": { cups: "", sold: "IM-FC1024B_T IM-FC4024B_T" },
  "cold cup 20 oz no lid needed": { found: "C-KC20" },
  "espresso cups 4oz w/ lids": { cups: "C-K504W" },
  "is the 92mm lid ok for a 16 oz paper cup": { cups: "C-K516W" },
  "plastic cup 16oz + strawless lid + straw": { parts: "plastic cup 16oz + strawless lid|straw" },
  "foam or paper 12 oz cups with lids": { cups: "12B12 12FC20 C-K512W" },
  "TP9R-Dart C-H662TS-A": { cups: "TP9R-Dart", lids: "C-H662TS-A" },
  "FP-GFC16W C-KC626TS": { cups: "FP-GFC16W", lids: "C-KC626TS" },
  "lid for 8 oz paper cup": { cups: "C-K508W" },
  "8 oz paper cup lid": { cups: "C-K508W" },
  "5 cs C-KC20 5 cs C-KDL626 and 2 cs C9060s": { parts: "5 cs C-KC20|5 cs C-KDL626|2 cs C9060s" },
  "gloves med and lg vinyl, 3 bxs each": { found: "GE-Vinyl-M GN103-BM ..." },
  "4 cases 9x9 3 comp foam + 2 cs plastic forks + napkins": { parts: "4 cases 9x9 3 comp foam|2 cs plastic forks|napkins", also: "" },
  "sheet pan liners full size": { found: "PL1624" },
  "1/2 size 4 inch deep steam pans, 3 pcs": { found: "", near: "88002 5132PSS 5132AP" },
  "50 ft foil roll": { found: "", near: "216" },
  '18" film wrap 2 rolls': { n: 2 },
  "green handle disher": { found: "AL12612" },
  "sushi trays": { none: MISSING_THING },
  "black trash liners 33 gal, 2 cases; toilet tissue 4 cases; hand towels": { parts: "black trash liners 33 gal|toilet tissue 4 cases|hand towels", also: "" },
  "fryer thermometer": { found: "CT84122 CT84031" },
  "individually wrapped forks": { found: "", near: "U2005W_UPC ..." },
  '8" chef knives and cutting boards white': { parts: '8" chef knives|cutting boards white' },
  "paper sacks #8": { found: "GB8B" },
  "wood coffee stirrers": { found: "" },
  "hinged containers 6x6": { found: "KE-BHC66-1C SP-CHC6X3 SJ6" },
  "divided plates 3 compartment 10 inch": { found: "" },
  "plates 9 in, bowls 12 oz, cups 9 oz for 200 guests": { parts: "plates 9 in|bowls 12 oz|cups 9 oz" },
  "2 dz wine glasses 8.5 oz & 1 dz champagne flutes": { parts: "2 dz wine glasses 8.5 oz|1 dz champagne flutes" },
  "cheese shaker": { found: "802XPL" },
  "Need: 3 cs 8oz hot cups, 3 cs lids for them, 1 cs stirrers. Pickup Tuesday 10am. Thanks! - Joe's": { parts: "3 cs 8oz hot cups, 3 cs lids for them|1 cs stirrers", also: "Pickup Tuesday 10am" },
  "6 dozen pint glasses, 4 dozen wine glasses and a can opener": { parts: "6 dozen pint glasses|4 dozen wine glasses|a can opener", also: "" },
  "disposable aprons and sleeves": { also: "sleeves" },
  "9 inch paper plates 5 cases; 12 inch foil 2 rolls; cling wrap": { parts: "9 inch paper plates 5 cases|12 inch foil 2 rolls|cling wrap" },
  'hotel pan full size 4" deep x 6, 1/3 size 6" deep x 4': { parts: 'hotel pan full size 4" deep x 6|1/3 size 6" deep x 4' },
  "100 to go boxes 9 inch": { found: "KE-BHC99-1C ..." },
  "grill scraper and grill brick": { parts: "grill scraper|grill brick" },
  "#24 disher & #30 disher": { parts: "#24 disher|#30 disher" },
  "clear bags for produce": { found: "", near: "PR-11171.25 ..." },
  "2-ply dinner napkins white 3 cs, bev naps 2 cs": { parts: "2-ply dinner napkins white 3 cs|bev naps 2 cs", left: false },
  'Hafa adai! Can I get 20 cs of C-KC16 and 20 cs C-KDL626 delivered to Tumon on Monday? Also do you have any 12" pizza boxes?': { parts: "20 cs of C-KC16|20 cs C-KDL626 delivered to Tumon on Monday", also: '12" pizza boxes?' },
  "stirofoam clamshel 9x9": { found: "SJ91 SJ93" },
  "bagase box 9x9 3 comp": { found: "KE-BHC99-3C" },
  "hotel pan 1/3 6 deep": { found: "88002" },
  "cup 16 oz not styrofoam": { never: ["16B16"] },
  "C-KC626TZ": { found: "", near: "C-KC626TS ..." },
  "C-KC626TSSH": { found: "C-KC626TS-SH" },
  "10 cs 9x9 foam 3 comp, trash bags medium": { parts: "10 cs 9x9 foam 3 comp|trash bags medium" },
  "9x9 foam, 33 gal bags": { parts: "9x9 foam|33 gal bags" },
  "gloves, large": { n: 3 },
  "black, 33 gallon bags": { found: "334016K-BIO" },
  "2 cases small, 3 cases medium vinyl gloves": { parts: "2 cases small|3 cases medium vinyl gloves" },
  "2 cases 16 oz. Clear cups please. And 12 oz foam cups": { parts: "2 cases 16 oz. Clear cups|12 oz foam cups" },
})) ask(query, want);

/* ---------- 14. A "no" goes over everything, and a list needs no commas ---------- */
const lidsShown = (answer) => rowsIn(answer).flatMap((cup) => cup.lids.flat()).map(codeOf);
const expect = (query, right, why) => {
  count += 1;
  const answer = search(query);
  for (const bad of rules(query, answer)) wrong.push(`${query}\n    ${bad}`);
  if (!right(answer)) wrong.push(`${query}: ${why ?? "wrong"} (${answer.head ?? ""} ${onPage(answer).slice(0, 5).map((one) => one.title).join(" | ")})`);
};
// Every brand the first page links to finds that brand and nothing else.
const homePage = readFileSync(`${here}pages/Home.tsx`, "utf8");
const brands = JSON.parse(/\{(\["Libbey"[^\]]*\])\.map/.exec(homePage)[1]);
if (brands.length < 9) wrong.push("the brand links weren't read");
// Camwear is a line of Cambro's.
const OF_BRAND = { Libbey: (one) => one.group === "glass", Cambro: (one) => /cambro|camwear/i.test(one.title) };
for (const brand of brands) {
  const its = OF_BRAND[brand] ?? ((one) => new RegExp(`\\b${brand}\\b|\\d${brand}$`, "i").test(`${one.title} ${one.detail ?? ""} ${(one.codes ?? []).flat().join(" ")}`) || (brand === "3M" && codes(one).some((c) => c.startsWith("3M"))));
  expect(brand, (answer) => answer.found.length > 0 && answer.found.every(its) && items.filter(its).every((one) => answer.found.some((each) => each.id === one.id)), "isn't that brand, all of it");
  // Each of its products by name with the brand, and without it.
  for (const one of items.filter(its)) {
    const kind = one.title.split(/[ ,]/)[0].toLowerCase();
    expect(`${brand} ${one.title.replace(/,/g, "")}`, (answer) => onPage(answer).some((each) => each.id === one.id), "its own product is missing");
    // An item with several codes keeps the ones from other makers.
    if (codes(one).length < 2) expect(`${one.title.replace(/,/g, "")} not ${brand}`, (answer) => !onPage(answer).some((each) => each.id === one.id), `shows ${brand}`);
    expect(`${kind} no ${brand}`, (answer) => !onPage(answer).some((each) => its(each) && codesLeft(each, answer).some(([label]) => codes(each).length < 2 || label.includes(brand))), `shows ${brand}`);
  }
}
expect("Dart", (answer) => ["TP9R-Dart", "FP6DART"].every((c) => answer.found.some((one) => codes(one).includes(c))), "not both");
// The same thing under another name has the same answer.
const idsOf = (answer) => everything(answer).map((one) => one.id).sort((a, b) => a - b).join();
for (const [one, ...others] of [
  ["hinged containers no foam", "clamshells no foam", "clamshell no styrofoam", "non-foam clamshells", "clamshells but not foam", "foam-free clamshells", "nofoam clamshells"],
  ["9x9 clamshell no foam", "9x9 clamshell no styrofoam", "9x9 non-foam clamshell", "9x9 hinged container without foam"],
  ["cups no foam", "non-foam cups", "cups but not foam", "foamless cups", "non foam cups", "cups that aren't foam", "every cup but foam", "cups no styro"],
])
  for (const other of others) expect(other, (answer) => answer.found.length > 0 && idsOf(answer) === idsOf(search(one)), `isn't the answer to "${one}"`);
// After every group is put together, in every order and with every joint.
for (const joint of [", ", "\n", " and ", " & ", "; "])
  for (const lines of [["16 oz clear cups", "no dome lids", "napkins"], ["16 oz clear cups with lids", "napkins", "no dome lids"], ["napkins", "16 oz clear cups with lids", "no dome lids"], ["2 cs 16 oz clear cups with lids", "3 cs napkins", "no dome lids"], ["no dome lids", "16 oz clear cups with lids", "napkins"]])
    expect(lines.join(joint), (answer) => onPage(answer).some((one) => /napkin/i.test(one.title)) && onPage(answer).some((one) => codes(one).includes("C-KC16")) && !onPage(answer).some((one) => /dome/i.test(one.title)), "shows a dome lid, or loses a line");
for (const query of ["16 oz clear cups and lids without holes", "16 oz clear cups with no hole lids", "16 oz clear cups, lids without holes, napkins", "16 oz clear cup lids no hole"]) expect(query, (answer) => lidsShown(answer).length > 0 && rowsIn(answer).flatMap((cup) => cup.lids.flat()).every((id) => /no hole/i.test(items.find((one) => one.id === id).title)), "a lid with a hole");
// Three things ruled out at once, however they're joined.
const TRIOS = { "takeout boxes": ["foam", "plastic", "bagasse"], cups: ["foam", "plastic", "paper"], gloves: ["latex", "vinyl", "nitrile"], "cutting boards": ["red", "green", "blue"], tumblers: ["blue", "clear", "red"], tongs: ["plastic", "Cambro", "wood"], plates: ["foam", "paper", "plastic"], forks: ["plastic", "wood", "Karat"] };
for (const [kind, three] of Object.entries(TRIOS))
  for (const [a, b, c] of [three, [three[1], three[2], three[0]], [three[2], three[0], three[1]]])
    for (const said of [`no ${a}, ${b} or ${c}`, `no ${a}, ${b}, or ${c}`, `no ${a} or ${b} or ${c}`, `no ${a}, no ${b}, no ${c}`, `no ${a}, no ${b} and no ${c}`, `without ${a}, ${b} or ${c}`, `not ${a}, ${b} or ${c}`, `no ${a} no ${b} no ${c}`])
      for (const query of [`${kind} ${said}`, `${kind}, ${said}`, `2 cs ${kind}, ${said}\n3 cs scrub sponges`]) {
        const out = new RegExp(`\\b(?:${[a, b, c].join("|")})|${[a, b, c].includes("foam") ? "foam" : "zzz"}`, "i");
        expect(query, (answer) => !onPage(answer).some((one) => !/sponge/i.test(one.title) && (kind === "cutting boards" || kind === "tumblers" ? codes(one).length < 2 && out.test(one.title) : out.test(one.title.replace(/paper[- ]wrapped/g, "")))), "shows one of them");
      }
// A color ruled out leaves the others of the same board, in the row and in the question.
for (const query of ["cutting board no red", "cutting boards any color but red", "cutting board 18x24 not red"])
  expect(query, (answer) => {
    const boards = answer.found.filter((one) => /^Cutting board/.test(one.title) && codes(one).length > 1);
    return boards.length > 0 && boards.every((one) => codesLeft(one, answer).length > 0 && !codesLeft(one, answer).some(([label]) => label === "Red") && !(askFor(one, answer).pick?.of ?? []).some((choice) => choice.label === "Red"));
  }, "offers red, or loses the board");
expect("cutting board no red", (answer) => items.filter((one) => /^Cutting board,? ?m?/.test(one.title) && codes(one).length > 1).every((one) => answer.found.some((each) => each.id === one.id)), "a board that comes in other colors is missing");
// Material the list doesn't give is said, never passed off as an answer.
expect("cups no plastic", (answer) => answer.found.length > 0 && !onPage(answer).some((one) => /^Portion cup|plastic/i.test(one.title)), "a plastic cup");
expect("straws no plastic", (answer) => !answer.found.some((one) => /^(?:Stirrer|Flexible|Giant|Colossal) straw/.test(one.title)) && answer.more.some((part) => /^Material not listed/.test(part.title) && part.items.some((one) => /^Stirrer straw/.test(one.title))), "passes off a straw with no material");
expect("trash bags no plastic", (answer) => !answer.found.length && /doesn't say what these are made of/.test(answer.head), "answers for the list");
// A cold drink goes in a cold cup.
for (const drink of ["milk tea", "bubble tea", "boba", "iced tea", "iced coffee", "thai tea"]) expect(`${drink} cups 24 oz with dome lids`, (answer) => rowsIn(answer).map((cup) => codeOf(cup.ids[0])).join() === "C-KC24" && lidsShown(answer)[0] === "C-KDL626", "not C-KC24 with C-KDL626");
for (const drink of ["hot tea", "tea", "coffee", "latte"]) expect(`${drink} cups 16 oz with lids`, (answer) => rowsIn(answer).every((cup) => /^Paper cup/.test(items.find((one) => one.id === cup.ids[0]).title)), "not a hot cup");
// Lists with nothing between the lines.
for (const [query, parts, also] of [
  ["napkins straws", "napkins|straws"],
  ["plates forks napkins", "plates|forks|napkins"],
  ["paper towels toilet paper trash bags", "paper towels|toilet paper|trash bags"],
  ["tongs spatula ladle", "tongs|spatula", "ladle"],
  ["C-KC16 C-KDL626 SJ93", "C-KC16 C-KDL626|SJ93"],
  ["16 oz clear cups 9x9 boxes napkins", "16 oz clear cups|9x9 boxes|napkins"],
  ["1/6 hotel pans 33 gallon liners boba straws", "1/6 hotel pans|33 gallon liners|boba straws"],
  ["1/6 hotel pans, 33 gallon liners, boba straws", "1/6 hotel pans|33 gallon liners|boba straws"],
  ["gloves aprons hairnets", "gloves|aprons|hairnets"],
  ["trash bags foam plates 9x9 clamshells", "trash bags|foam plates|9x9 clamshells"],
  ["large vinyl gloves paper towels", "large vinyl gloves|paper towels"],
]) check(query, { parts, also: also ?? "", message: query });
// One thing with two kinds of word in it is still one thing.
for (const query of ["napkin dispenser", "steak knife", "cutting board rack", "coffee cup lids", "beer pitcher 60oz", "wine glass 8 oz", "sandwich bags", "steam table pan lid", "12-14 oz cold cups with lids", "can opener blade", "trash can liner", "knife holder", "glass pitcher"]) expect(query, (answer) => !answer.parts, "cut in two");
// Any two or three kinds, said in a row.
const ROW = ["napkins", "straws", "tongs", "plates", "forks", "gloves", "aprons", "hairnets", "toothpicks", "pitchers", "tumblers", "thermometers", "trash bags", "paper towels", "cutting boards", "16 oz clear cups", "9x9 boxes", "boba straws", "5112", "C-KC16"];
for (const [i, a] of ROW.entries()) for (const [j, b] of ROW.entries()) {
  if (i === j || (/straws/.test(a) && /straws/.test(b)) || (/^(?:16|C-KC16)/.test(a) && /^(?:16|C-KC16)/.test(b))) continue;
  const c = ROW[(i + j + 5) % ROW.length];
  const list = [a, b, ...(new Set([a, b, c]).size === 3 && !(/straws/.test(c) && /straws/.test(a + b)) && !(/16/.test(c) && /16/.test(a + b)) ? [c] : [])];
  expect(list.join(" "), (answer) => (answer.parts ?? []).map((part) => part.title).join("|") === list.join("|"), `cut as ${(search(list.join(" ")).parts ?? []).map((part) => part.title).join("|")}`);
}
// A pair the list doesn't confirm says so before its lids.
for (const code of ["4FC6", "6SJ12", "8FC20", "12FC20", "16FC20", "32FC48"]) expect(`${code} lids`, (answer) => rowsIn(answer).length === 1 && rowsIn(answer)[0].open === true, "looks confirmed");
for (const code of ["C-KC16", "C-K512W", "12B12", "FP-P200-PP"]) expect(`${code} lids`, (answer) => rowsIn(answer).length === 1 && !rowsIn(answer)[0].open, "looks unconfirmed");
expect("8 oz hot cup lid", (answer) => rowsIn(answer).every((cup) => cup.open && cup.mm === 80), "the rim looks confirmed");
for (const word of ["ketsup", "catsup", "ketchup"]) expect(`${word} bottle`, (answer) => answer.found.length === 2 && answer.found.every((one) => /ketchup/.test(one.title)), "not the two");
// "No" twenty-five more ways, written before looking.
for (const [query, never, some] of [
  ["16 oz cups any material except foam", /foam/i, /cup/i], ["plates, foam not accepted here", /foam/i, /plate/i], ["to go boxes, plastic not allowed on guam anymore", /plastic/i, /bagasse/i], ["gloves (non latex) large", /latex/i, /vinyl/i], ["NON-LATEX gloves medium", /latex/i, /vinyl/i],
  ["clamshells 9x9 no foam no plastic", /foam|plastic/i, /bagasse/i], ["cups no foam no paper", /foam|paper/i, /plastic/i], ["straws - no plastic please", /plastic/i, /paper/i], ["forks and spoons, no plastic", /plastic/i, /fork/i], ["trash bags 33 gal not clear", /clear/i, /black/i],
  ["no styro to go containers", /foam/i, /bagasse/i], ["12 oz cold cups lids no dome", /dome/i, /flat/i], ["lids 16 oz clear cup no hole no dome", /dome/i, /no hole/i], ["tongs no cambro, napkins", /cambro/i, /napkin/i], ["tumblers not blue or red", /blue|red/i, /tumbler/i],
  ["paper plates only no foam", /foam/i, /plate/i], ["plates that aren't foam", /foam/i, /plate/i], ["cups that are not plastic", /plastic/i, /paper/i], ["boxes w/out foam", /foam/i, /bagasse/i], ["gloves no powder no latex", /latex/i, /vinyl/i],
  ["napkins not karat, straws not karat", /karat/i, /straw/i], ["foam free clamshells", /foam/i, /bagasse/i], ["chef knife not red handle", /zzz/, /knife/i], ["cutting board not white or blue", /zzz/, /board/i], ["cutting boards any color but red", /zzz/, /board/i],
]) expect(query, (answer) => !onPage(answer).some((one) => never.test(one.title)) && onPage(answer).some((one) => some.test(one.title)), "shows one ruled out, or nothing");

/* ---------- 15. A number ruled out is gone too ---------- */
/** Numbers printed for one code of an item, read here from its own text: ounces, inches, rims, gallons, depth, compartments and counts. */
const FRACTIONS = { "½": 0.5, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 0.25, "¾": 0.75, "⅙": 1 / 6, "⅑": 1 / 9, "⅜": 0.375, "⅞": 0.875, "⅛": 0.125 };
const values = (text) => [...text.matchAll(/(\d[\d,]*(?:\.\d+)?)?([½⅓⅔¼¾⅙⅑⅜⅞⅛])?/g)].filter((hit) => hit[0]).map((hit) => Number((hit[1] ?? "0").replace(/,/g, "")) + (FRACTIONS[hit[2]] ?? 0));
function numbersOf(one, label = "") {
  // An item with a size beside each code says it there. One with colors shares its own size.
  const sized = /\d|[½⅓⅔¼¾⅙⅑]/.test(label);
  const size = sized ? label : (one.size ?? "");
  const out = {};
  const add = (unit, list) => (out[unit] = [...(out[unit] ?? []), ...list]);
  const range = /(\d+)–(\d+) (oz|gal)/.exec(size);
  if (range) add(range[3], Array.from({ length: range[2] - range[1] + 1 }, (_, i) => Number(range[1]) + i));
  else for (const unit of ["oz", "gal", "mm", "ft"]) if (new RegExp(`\\d[½⅓⅔¼¾]? ?${unit}\\b`).test(size)) add(unit, values(size.replace(/\d+ × /g, "")));
  if (/″/.test(size) && !/ft/.test(size)) add("inch", values(size.replace(/^[½⅓⅔¼⅙⅑]\s*(?:size)?,?\s+(?=\d)/, "")).filter((n) => n >= 0.25));
  const rim = /(\d+) mm rim/.exec(one.detail ?? "");
  if (rim) add("mm", [Number(rim[1])]);
  const walls = /(\d) compartment/.exec(one.title);
  if (walls) add("compartment", [Number(walls[1])]);
  const ply = /(\d)[- ]ply/.exec(one.title);
  if (ply) add("ply", [Number(ply[1])]);
  const mic = /(\d+) mic/.exec(one.title);
  if (mic) add("mic", [Number(mic[1])]);
  if (one.pack && /\d/.test(one.pack)) add("count", [...values(one.pack), ...[...one.pack.matchAll(/(\d+)(?: [a-z]+ of| ×|\/) ?(\d+)/g)].map((hit) => hit[1] * hit[2])]);
  return out;
}
const NUMBERED = [
  ["clear cups", /^Clear plastic cup/], ["paper cups", /^Paper cup/], ["foam cups", /^Styrofoam cup/], ["portion cups", /^Portion cup/], ["takeout boxes", /^(?:Hinged container|Fold-To-Go)/], ["9x9 boxes", /^Hinged container.*/, (one) => /^9″/.test(one.size)],
  ["trash bags", /^Trash bag/], ["tongs", /^Tong/], ["cutting boards", /^Cutting board/, (one) => /″/.test(one.size ?? "")], ["steam table pans", /^Steam table pan/], ["foil pans", /^Aluminum pan,/], ["frying pans", /^Frying pan/],
  ["libbey glasses", null, (one) => one.group === "glass"], ["pitchers", /^Pitcher/], ["tumblers", /^Tumbler/], ["squeeze bottles", /^Squeeze bottle/], ["straws", /straw/i, (one) => one.group === "straws"], ["napkins", /napkin/i, (one) => !/^Dispenser for/.test(one.title)],
  ["plates", /plate,|^Foam plate/], ["gloves", /gloves/i], ["dishers", /^Disher/], ["portioners", /^Food portioner/], ["paper towels", /paper towel/i, (one) => !/^Dispenser for/.test(one.title)], ["toilet paper", /toilet tissue/i], ["chef knives", /^(?:Chef's|Cook's) knife/], ["brown paper bags", /^Brown paper bag/],
];
const NO_SAID = [(n, u) => `no ${n} ${u}`, (n, u) => `not ${n} ${u}`, (n, u) => `without ${n}${u === "inch" ? '"' : ` ${u}`}`, (n, u) => `, no ${n}-${u}`, (n, u) => `except the ${n} ${u} ones`, (n, u) => `but not ${n} ${u}`, (n, u) => `no foam or ${n} ${u}`, (n, u) => `no ${n} ${u} or red`, (n, u) => `other than ${n} ${u} please`, (n, u) => `skip the ${n} ${u}`];
let refusedNumbers = 0;
for (const [name, title, more = () => true] of NUMBERED) {
  const its = items.filter((one) => (!title || title.test(one.title)) && more(one));
  if (!its.length) wrong.push(`${name}: nothing on the list to test`);
  const faces = its.flatMap((one) => (one.codes?.length ? one.codes : [["", ""]]).map(([label, c]) => ({ one, code: c, has: numbersOf(one, label) })));
  const all = new Set(faces.flatMap(({ has }) => Object.entries(has).flatMap(([unit, list]) => list.map((n) => `${unit}|${n}`))));
  for (const [i, key] of [...all].entries()) {
    const [unit, text] = key.split("|");
    const n = Number(text);
    const typed = String(Math.round(n * 1000) / 1000);
    if (unit !== "count" && n > 999) continue;
    const gone = (one, label) => (numbersOf(one, label)[unit] ?? []).some((have) => Math.abs(have - n) < 0.002);
    for (const say of unit === "count" ? [NO_SAID[i % 4], NO_SAID[4]] : NO_SAID) {
      const query = `${name} ${say(typed, unit)}`.replace(" ,", ",");
      refusedNumbers += 1;
      expect(query, (answer) => !onPage(answer).some((one) => codesLeft(one, answer).some(([label]) => gone(one, label)) || (!one.codes?.length && gone(one, ""))), `shows ${typed} ${unit}`);
      // What's left of the same kind is still there.
      const left = faces.some(({ one, has }) => !(has[unit] ?? []).some((have) => Math.abs(have - n) < 0.002) && !/foam|\bred\b/i.test(`${one.title} ${(one.codes ?? []).flat().join(" ")}`));
      if (left) expect(query, (answer) => onPage(answer).some((one) => its.some((each) => each.id === one.id)), "nothing left of it");
    }
  }
}
if (refusedNumbers < 1500) wrong.push(`only ${refusedNumbers} numbers were ruled out`);
// More ways to rule out a number, each with what has to go and what has to stay.
for (const [query, never, some] of [
  ...["no 3 compartment", "no 3-compartment", "no 3 comp", "no three compartment", "without the 3 compartment ones", "but not 3 compartment", "3 compartment not needed", "no compartments", "no dividers", "undivided"].map((no) => [`9x9 boxes ${no}`, /^(?:KE-BHC99-3C|SJ93)$/, /^(?:KE-BHC99-1C|SJ91)$/]),
  ["non 3-compartment 9x9 clamshells", /^(?:KE-BHC99-3C|SJ93)$/, /^SJ91$/], ["9x9 boxes no 1 compartment", /^(?:KE-BHC99-1C|SP-CHC9X3|SJ91)$/, /^SJ93$/], ["9x9 boxes no foam or 3 compartment", /^SJ|3C$/, /1C$/], ["9x9 boxes no 3 compartment or foam", /^SJ|3C$/, /1C$/],
  ["98mm cups no 12-14 oz", /^C-KC12$/, /^C-KC16$/], ["98mm cups no 12–14 oz", /^C-KC12$/, /^C-KC16$/], ["98mm cups no 12 to 14 ounce", /^C-KC12$/, /^C-KC16$/], ["98mm lids no 12-14 oz", /^C-KC12$/, /^C-KC16$/],
  ["1/3 pans no 6 inch deep", /^8816[^2]*6$/, /^88/], ["clear cups no 12, 16 or 20 oz", /^C-KC(?:12|16|20)/, /^C-KC24$/], ["clear cups no 12/16 oz", /^C-KC1[26]/, /^C-KC24$/],
  ["2 cs 9x9 boxes no 3 compartment, 3 cs tongs no 12 inch", /^(?:KE-BHC99-3C|SJ93)$/, /^SJ91$/],
]) expect(query, (answer) => { const shown = onPage(answer).flatMap((one) => codesLeft(one, answer).map(([, c]) => c)); return !shown.some((c) => never.test(c)) && shown.some((c) => some.test(c)); }, "shows what was ruled out, or nothing");
for (const [query, never] of [["gloves no XL", "X-Large"], ["gloves no large", "Large"], ["gloves no L or M", "Medium"]]) expect(query, (answer) => answer.found.length > 1 && !answer.found.some((one) => codesLeft(one, answer).some(([label]) => label === never)), `offers ${never}`);
// "No" beside a hole describes the lid that's wanted.
for (const no of ["no straw hole", "no hole", "without straw holes", "with no straw hole", "no hole for straw", "no straw slot", "no-hole", "not with a hole"]) expect(`98mm lids ${no}`, (answer) => lidsShown(answer).length > 1 && lidsShown(answer).every((c) => /-NHU?$/.test(c)), "a lid with a hole");
// A number that isn't a refusal.
for (const [query, found] of [["scoop no 8", "PM-ICD8"], ["disher no. 12", "PM-ICD12"]]) expect(query, (answer) => answer.found.length === 1 && /#(?:8|12)\b/.test(answer.found[0].title), `not ${found}`);

/* ---------- 16. A guess at a spelling says it's a guess ---------- */
for (const query of ["squegee", "squeegee", "squegees", "sqeegee", "ladel", "wisk", "colandar", "toastr", "blendor", "griter"]) expect(query, (answer) => !everything(answer).length && Boolean(answer.head), "shows a different kind of thing");
for (const query of ["napkings", "libby glasses", "9x9 bagase", "vinly glovs", "stryofoam cups", "thermometor", "cam bro pitcher", "aluminun half pan"]) expect(query, (answer) => answer.found.length > 0 && !answer.left, "a plain slip isn't read");
for (const query of ["napkins squegee", "squegee, napkins", "2 cs napkins, squegee"]) expect(query, (answer) => (answer.also ?? []).includes("squegee") && answer.found.every((one) => /napkin|cutlery/i.test(one.title)), "loses the squeegee");

/* ---------- 17. Sixty more, typed the way a kitchen here types them ---------- */
// The first thing shown, and the words the page may not call a match when the list doesn't say them.
for (const [query, first] of Object.entries({
  "hafa adai do you have bbq plates 3 compartment": /3 compartments/, "3 comp to go box foam 9 inch case": /styrofoam, 3 compartments/, "kelaguen cups 2oz with lids": /cup/, "red rice containers 16oz with lids": /container/, "saimin bowls with lids 24 oz": /Styrofoam/,
  "pancit trays foil half size": /tray|Aluminum pan, half/i, "lumpia trays": /tray/i, "clear cups 24oz for halo halo with dome lid": /^Clear plastic cup/, "shave ice cups and spoon straws": /cup|spoon/i, "boba straw fat ones": /^Colossal/, "plastic fork spoon knife sets wrapped": /^Cutlery kit/,
  "chopsticks wood": /chopsticks/, "toothpick individually wrapped": /cello wrap/, "napkins for table dispenser": /^Dispenser napkin/, "paper towel roll for bathroom": /towel roll/, "toilet tissue jumbo roll": /^Jumbo toilet/, "trash bag 55 gal heavy duty black": /^Trash bag/, "33x40 trash bags": /^Trash bag/,
  "grocery bags t shirt large": /^T-shirt bag/, "#8 brown paper bags": /^Brown paper bag/, "sandwich bags": /bag/i, "cling wrap 18 inch": /film wrap/, "tin foil 18 x 500": /^Aluminum foil/, "parchment paper full sheet": /^Parchment/, "hotel pan full size 4 inch deep": /^Steam table pan/, "third pan 6 inch": /^Steam table pan/,
  "perforated turner": /^Perforated turner/, "ice cream scoop #16": /^Disher/, "12 inch tongs stainless": /^Tong, stainless/, "chef knife 10in japan": /knife.*Japan/, "cutting boards green for vegetables": /^Cutting board/, "yellow cutting board for chicken 18x24": /^Cutting board/, "beer pitcher 60oz": /^Pitcher/,
  "water glasses libbey 12 oz": /glass|Collins/i, "wine glass 8 oz": /wine/i, "shot glasses tequila": /^Tequila/, "margarita glasses": /^Cocktail/, "pint glass 16oz": /^Pint/, "vinyl gloves large powder free": /inyl gloves/, "black nitrile gloves": /^Nitrile/, "hair nets": /^Hair net/, "aprons black bib": /^Bib apron/, 'oven mitts 17"': /mitts/,
  "grill brick and griddle screen": /^Gri/, "mop head and handle": /mop/, "walis tambo": /tambo/, "deck brush": /brush/i, "fryer thermometer": /fry thermometer/, "meat thermometer digital": /^Digital/, "can opener #1 blade": /blade/, "squeeze bottles 12oz mustard ketchup": /^Squeeze bottle/, "salt pepper shakers": /^Salt/, "cocktail shaker 30 oz": /^Cocktail shaker/,
  "noodle strainer": /^Noodle/, "steak knives": /steak knife/i, "soup spoons and forks windsor": /spoon|fork/i, "coffee cups 12oz lids sleeves stirrers": /^Paper cup/, "8oz foam cups 1000 ct": /^Styrofoam cup/, "C-KC20 C-KDL626 case price": /^Clear plastic cup/, "need 5 cs 9x9 bagasse clamshell 2 cs 16oz clear cup 98mm flat lid thursday": /bagasse/,
  "finadene cups": /^Portion cup/, baggase: /bagasse/, "cam bro pitcher": /^Pitcher.*Cambro/, CKC12S: /^Clear plastic cup/, "1/6 pan 6 inch": /^Steam table pan/, "napkins for Hågat": /napkin/i,
})) expect(query, (answer) => { const shown = onPage(answer)[0]; return shown !== undefined && first.test(shown.title); }, "not what was asked for");
expect("squeeze bottles 12oz mustard ketchup", (answer) => answer.found.length === 2 && /ketchup/.test(answer.found.map((one) => one.title).join()) && /mustard/.test(answer.found.map((one) => one.title).join()), "not one of each");
// Our own question is known from theirs, even when they type ours.
for (const query of ["C-KC16", "napkins", "What does this cost, and do you have it now?", "16 oz clear cups, napkins"]) {
  count += 1;
  const answer = search(query);
  const subjects = [askAnyway(answer), ...answer.found.slice(0, 2).map((one) => askFor(one, answer)), ...answersIn(answer).flatMap((one) => one.chart?.cups ?? []).slice(0, 2).map((cup) => askForPair(cup.ids, answer))];
  if (subjects.some((one) => one.typed !== true || (one.pick?.of ?? []).some((choice) => choice.subject.typed !== true))) wrong.push(`${query}: the search isn't marked as typed`);
}

/* ---------- 18. A sentence we may have misread lists nothing until they ask ---------- */
const NOT_GUESSED = "We may have read that wrong, so we haven't guessed.";
/** Nothing to see and nothing to open but their own question, word for word. */
const quiet = (answer) => !groups(answer).flat().length && !answer.parts && !answer.chart && !answer.title;
for (const query of [
  "foam plates went out with the last health inspection", "the vinyl gloves tear the second you put them on", "our toothpicks have been sitting there since March", "napkins got dropped by corporate", "gotta part ways with the foam cups", "latex gloves broke out my hands",
  "scratch what I said about tongs", "the bagasse boxes leak gravy all over", "karat napkins fell apart on us", "tell the driver to take the trash bags back", "the pitchers cracked, forget those", "straws belong in the past",
  "mayor says foam plates must end", "plastic forks snap too easily", "tired old steak knives, replace with anything", "we threw away the clamshells", "hairnets make my staff itch", "9x9 boxes were a disaster",
  "moving away from styrofoam cups", "please unsubscribe us from napkins", "aprons shrank after one wash", "chef knife rusted in a week", "I regret buying the squeeze bottles", "wife vetoed the tumblers",
  "stirrers never got used", "the dome lids pop off", "cutting boards warp in our dishwasher", "C-KC16 collapsed when filled", "our toilet paper is coming from Payless now", "the tongs are junk",
  "paper cups drip", "gloves smell funny", "don't bother with straws", "customers threw the wooden forks at us", "returning the 5112 pans", "owner despises parasols",
  "foam is on its way out, plates", "bus boys lost the trash bags so we stopped", "shot glasses shattered, not again", "swear off plastic wrap",
  "the tongs you sent rusted, haul them back", "we're over it with foam plates", "napkins again? hard pass", "my partner vetoed the clear cups", "tell the driver to leave the trash bags at the warehouse, not here",
  "i need the C-KC16 order voided", "can we get everything on the invoice minus the forks", "gloves can sit this one out", "would you mind pulling the straws from our order", "the health department flagged foam cups",
  "napkins were a mistake", "who still uses foam plates", "we've sworn off plastic straws", "let the cutting boards go to someone else", "i'd rather have anything than those foam boxes",
  "please scrap the paper towels", "the aprons aren't happening", "we switched from vinyl gloves last year", "return 3 cases of clear cups for me", "don't bother with the hair nets",
  "we have a mountain of napkins already", "is it too late to undo the tongs", "i regret ordering the squeeze bottles", "skip straws this month", "no more foil pans thx",
  "you don't have to add 16 oz clear cups", "C-KC16 got us in hot water", "I'd like the napkins scrubbed from the list", "can the 16 oz clear cups", "need 16 oz clear cups out of my walk-in", "do not under any circumstances ship C-KC16", "napkins no 11 trays", "foam cups 0",
]) {
  count += 1;
  const answer = searched(query);
  if (!quiet(answer) || !answer.head) wrong.push(`${query}: lists something`);
  if (askAnyway(answer).question !== query) wrong.push(`${query}: the question isn't what was typed`);
}
// Letters and signs we don't read.
for (const thing of ["napkins", "foam plates", "C-KC16", "98mm lids"]) for (const no of ["X なし", "Xなし", "なし X", "X 無し", "X 不要", "X いらない", "X 要りません", "X 없이", "X 👎", "👎 X", "X 🚫", "🚫 X", "X ❌", "❌ X", "X ⛔", "🙅 X", "X ☹"]) {
  const query = no.replace("X", thing);
  count += 1;
  if (!quiet(searched(query))) wrong.push(`${query}: lists something`);
}
for (const query of ["napkins 👍", "2 cs napkins 🙏", "C-KC16 ください", "napkins ありますか", "16 oz clear cups 🥤", "tongs ✅"]) {
  count += 1;
  if (!searched(query).found.length) wrong.push(`${query}: lists nothing`);
}
// Orders the way people text them. Nearly all are answered at once, and the rest take one more tap.
let closed = 0;
const CHATTY = [
  "hey do u guys have those 9x9 to go boxes, the white ones", "hi po, how much for one case of clear cups 16oz with dome lids", "my auntie is doing a nobena for 80 people, need foam plates and napkins", "we just opened a boba place in tamuning, looking for fat straws and 98mm cups",
  "sorry to bother, do you still sell the black nitrile gloves in medium", "can my husband pass by at 3 to grab 2 cases of trash bags", "its for my sons first birthday, small paper cups and napkins pls", "whats the biggest stock pot you guys carry",
  "ours broke this morning, need a can opener asap", "i run a food truck in dededo and need hinged boxes with 3 compartments", "do u have the same tongs like the ones at the buffet, 12 inch", "good morning ma'am, may i know the price of 8oz foam cups per case",
  "need hair nets for our new kitchen staff, maybe 2 boxes", "hafa! got any sixth pans 4 inch deep left", "for our softball team banquet saturday, 100 dinner napkins and foam plates", "does anyone there know which lid goes on a 16oz clear cup",
  "boss wants a new chef knife 10 inch, whats available", "my mom needs portion cups with lids for her finadene business", "hey its me again from the bakery, same parchment paper sheets please", "we go thru like 5 cases of paper towels a month, do you do delivery",
  "looking for a good scoop for rice, something sturdy", "just checking if you have mop heads and handles", "can i get a few squeeze bottles, the clear kind for sauces", "the health inspector told us to get color cutting boards, what do you have",
  "need aprons for 6 servers, black if possible", "quick question do you have libbey pint glasses", "hello, planning a wedding in june, need wine glasses for 150 guests", "do you guys have anything to keep soup hot, like a ladle and inserts",
  "my cousin said you sell cambro pitchers, how much", "i need aluminum foil the big roll, for the church fiesta", "is there a minimum order for bamboo chopsticks", "hi there! we're a small ramen shop and need noodle strainers",
  "got a big catering job friday, 200 cutlery kits and half size foil pans", "would love to see your steak knives if u have a dozen", "how fast can i get 3 cases of toilet paper to our office in hagatna", "trying to find a thermometer for the fryer",
  "what sizes do the frying pans come in", "im opening a cafe with my sister and we need paper cups 12oz with lids and stirrers", "school lunch program needs 1000 compartment plates", "anybody know if the 12 oz paper cups are good for hot coffee",
  "hii are u open today, i need 3 bundles of grocery bags", "good afternoon, may we ask for a quote on 50 cases of hinged boxes 8x8", "my dad owns a bbq stand by the beach and he needs foil and tongs", "running low on straws again, same ones as last month",
  "do u carry anything for shaved ice, like cups and spoon straws", "we ran out of large vinyl gloves, can u send 5 cases tomorrow", "whos the person to talk to about bulk toilet paper", "im looking at your cutting boards, do they come in yellow",
  "can someone help me find lids for 20oz foam cups", "hello po, magkano ang bamboo skewer", "our school is having a fair next week and we need 500 small napkins", "is the black apron cotton or plastic",
  "ok so i need 2 steam table pans full size and the lids", "random question but do you have hair nets in white", "my restaurant is in agat, can you bring over 4 cases of deli containers", "got kids coming over this weekend, need plastic forks and spoons",
  "wanna order some libbey wine glasses for my moms house", "whats your cheapest paper towel", "need it by wednesday, 10 rolls of film wrap 18 inch", "the lady on the phone gave me C-KC16, how many in a case",
  "hi its john from the hotel, send me the usual trash bags 33 gallon", "u guys have squeeze bottles for mayo and ketchup?", "which gloves are best for handling raw chicken", "do your clear cups fit a regular dome lid",
  "we do meal prep and need microwave safe containers with lids", "could you put aside 2 boxes of chef hats for me", "im new to this, what size pan fits in a half size steam table", "trying to stock our new bar, need shakers and jiggers and strainers",
  "grandpa wants a good knife for fish", "how thick are the 55 gallon trash bags", "we need mop heads for the village community center", "looking to buy a disher for ice cream, size 16 or 20",
  "do you have those little cups for soy sauce", "planning ahead for christmas, gonna need lots of foil trays", "hey can you check if FP-IMR16 is something you have", "need something to scrape the grill with",
  "2 pitchers and 12 tumblers for our office party", "do you deliver to andersen, we want 10 cases of 12oz foam cups", "the straws should be wrapped, 7.75 inch", "is it cheaper if i buy 20 cases of napkins",
  "yo do you have paper bags big enough for 2 plate lunches", "my barista keeps spilling so we want tighter lids for the 16oz clear cups", "we're redecorating and i'd like matching tan cutting boards", "can you squeeze in 5 cases of 9x9 boxes before the typhoon",
  "is the bagasse stuff ok in a microwave", "my nephew's rugby tryouts are saturday, need 60 cold cups", "got a voicemail from your office about my straws order", "how much is freight for 10 cases of foil pans to rota",
  "would the clear cups crack in the freezer", "hello i manage a dive shop and want paper towels every two weeks", "does the bib apron have pockets", "i'm comparing suppliers, whats your price on trash bags 40x48",
  "need forks that wont snap when eating steak", "im the new purchaser for a nursing home, we use lots of vinyl gloves", "do you have a catalog with all the libbey glasses", "which cutting board color is for seafood",
  "can i swing by after church for 2 boxes of hair nets", "we need steam table pans that fit a waring warmer", "our landlord wants us to use bigger trash bags, 55 gallon", "any deals on portion cups for a lemonade stand",
  "looking to restock tongs, spatulas and turners before the holidays", "my chef insists on japanese knives, 8 inch", "do the squeeze bottles leak", "i need whatever napkins fit a tall fold dispenser",
  "what's the difference between bagasse and foam boxes", "hoping you have wooden stirrers for our kombucha bar", "do 20oz hot cups come with sleeves", "we host trivia nights and break a lot of beer glasses",
  "please reserve 3 cases of toilet paper under the name reyes", "kitchen flooded last night so i need a mop and squeegee today", "i spoke to someone about dishers, they said size 8", "wondering if you stock compostable boxes for our zero waste fair",
  "will the 98mm lids fit starbucks cups", "we're a pop up doing birria tacos, need 3 compartment boxes", "i'd like to compare your 12 inch and 14 inch frying pans", "4 cs foam cups 8oz pls, tita said charge it to the church",
  "do you have anything like a pizza cutter or bench scraper", "how do i clean a grill brick", "send your best price for 50 cases of clear cups 16 oz", "are these wine glasses dishwasher safe",
  "our espresso machine finally came in, whats your price on 8oz paper cups", "sis can you hold 2 boxes of gloves for me til thursday", "planning a gender reveal, do you have pink napkins", "need foil pans for tita's lechon, half size pls",
  "do your tongs come in longer than 12 inches", "the kids keep asking for boba so i need the big straws", "got approved for a food permit, now shopping for hair nets and aprons", "is there a lid that fits the 32 oz clear cup",
  "want to surprise my staff with nice steak knives, got any", "how heavy is one case of toilet paper", "can you match the price i get on amazon for squeeze bottles", "we cater for construction crews, 400 lunches a day, need 9x9 foam boxes",
  "do you have paper cups without that plastic lining", "is saturday pickup possible for 3 cases of trash bags", "anyone there speak japanese? i need chopsticks", "our bartender quit so im the one ordering, need shot glasses",
  "what gauge are your steam table pans", "just moved to yona and starting a bakery, need parchment and piping bags", "do these napkins shed lint", "lola wants the brown paper bags, number 8",
  "could i see the frying pans in person first", "mahalo! need 50 plates by noon", "sending my cousin over for 2 cs of cling wrap", "we're low on dinner forks, the regal ones",
  "any idea when the black straws will arrive", "does the can opener come with a spare blade", "i coach little league and need 100 snow cone cups", "do you price match on nitrile gloves",
  "the oven mitts i got from you are great, need 4 more", "can i pay with check for 10 cases of paper towels", "got an email about new pitchers, how big are they", "trying to match my old cutting board, its 15x20 white",
  "need thermometers calibrated for haccp, which one", "whats the smallest amount of napkins i can buy", "we do shave ice at the night market, need 12oz foam cups", "my brother in law recommended you for bar supplies, looking for shakers",
  "is the ramen bowl microwavable", "for the memorial service we need 300 white dinner napkins", "how many straws come in a box, the wrapped ones", "bossman needs a mop bucket wringer and mop heads",
];
for (const query of CHATTY) {
  count += 1;
  if (searched(query).held) closed += 1;
}
if (closed > CHATTY.length / 7) wrong.push(`${closed} of ${CHATTY.length} everyday orders were held back`);
// Behind the button is only what read plainly on its own, and it still carries every word.
for (const [query, shows, hides] of [
  ["3 cases napkins, yeet the forks", "napkin", "fork|kit"], ["forks 2 cs, napkins, let's bin the straws", "fork", "straw"],
]) {
  count += 1;
  const { held: behind } = searched(query);
  const rows = behind ? everything(behind) : [];
  if (!rows.some((one) => new RegExp(shows, "i").test(one.title)) || rows.some((one) => new RegExp(hides, "i").test(one.title)) || lost(query, askFor(rows[0], behind))) wrong.push(`${query}: ${rows.length} rows behind the button`);
}
// When no piece is plain, there's no button.
for (const query of ["napkins can wait", "the napkins have to go", "yeet the napkins", "napkins in the trash", "we have foam plates covered", "napkins, forks, jettison all that", "napkins, forks and straws can wait", "napkins, not until Friday, wave off the forks", "2 cs napkins and forks can wait"]) {
  count += 1;
  const answer = searched(query);
  if (!quiet(answer) || answer.held) wrong.push(`${query}: something to show`);
}
for (const [query, hides] of [
  ["2 cs straws, the gloves are on their own", "glove"], ["trash bags 2 cs plus gloves, let the straws ride", "straw"], ["need 2 cs napkins and the forks we are swimming in", "fork"], ["1 cs gloves, straws? pfft", "straw"],
  ["bamboo chopsticks 2 cs. plastic forks, hah", "fork"], ["ladles and tongs, kitchen towels are handled", "towel"], ["tongs and aprons, mothball the hats", "hat"], ["cups 3 cs, lids got recalled", "lid"],
  ["2 cs dinner napkins, give the beverage napkins a rest", "beverage"], ["mop heads 2, brooms belong to the last owner", "broom"], ["2 cs parchment, foil pans are ancient history", "foil pan"],
]) {
  count += 1;
  const answer = searched(query);
  const rows = [...everything(answer), ...(answer.held ? everything(answer.held) : [])];
  if (rows.some((one) => one.title.toLowerCase().includes(hides))) wrong.push(`${query}: shows ${hides}`);
}
// "Only", "just" and "strictly" are about the whole request, on either side of a comma.
// What the listing leaves out stands apart, to ask about, and is never one that says it's something else.
const under = (word) => (answer) => !answer.held && answer.found.length > 0 && answersIn(answer).every((one) => [...one.found, ...(/ not listed: ask/.test(one.nearTitle ?? "") ? [] : one.near), ...one.more.filter((part) => !/ not listed: ask/.test(part.title)).flatMap((part) => part.items)].every((row) => word.test(row.title)));
for (const [query, word] of [
  ["cups, paper only", /^paper cup/i], ["gloves, nitrile only", /nitrile/i], ["plates, cups, paper only", /^paper/i], ["only paper, 12 oz cups", /^paper cup/i], ["strictly paper, 12 oz cups", /^paper cup/i],
  ["12 oz cups, just paper", /^paper cup/i], ["cups 12 oz, 16 oz, paper only", /^paper cup/i], ["forks and knives, strictly plastic", /^plastic/i], ["hinged boxes, only bagasse", /bagasse/i], ["only bagasse: plates, bowls", /bagasse/i],
  ["paper only please, cups and bowls", /^paper cup/i], ["cups and plates paper only", /^paper/i], ["12 oz cups, paper cups only", /^paper cup/i], ["plates, paper or bagasse only", /paper|bagasse/i], ["napkins, dinner only", /^dinner napkin/i],
  ["napkins, cups, foam only", /foam/i], ["straws, paper only", /paper (?:stir )?straw/i],
]) expect(query, under(word), "something outside the limit");
expect("napkins only", (answer) => !answer.held && answer.found.length === searched("napkins").found.length, "not all the napkins");
expect("only napkins, forks", (answer) => answer.parts?.length === 2, "not both");
expect("just need paper cups, napkins", (answer) => answer.parts?.length === 2 && answer.found.some((one) => /napkin/i.test(one.title)), "the napkins are gone");
expect("not only paper cups, forks too", (answer) => answer.found.some((one) => /^paper cup/i.test(one.title)), "the paper cups are gone");
// The list has powder free gloves by name. None say latex free, so it shows the ones listed in another material and says to ask about an allergy.
for (const query of ["latex free gloves", "latex-free gloves", "latex free powder free gloves"]) expect(query, (answer) => answer.found.length > 0 && !answer.found.some((one) => /latex/i.test(one.title)) && /allergy/.test(answer.say ?? ""), "not the gloves in another material, with a word about allergies");
for (const query of ["powder free gloves", "powder-free gloves", "gloves powder free"]) expect(query, (answer) => !answer.held && answer.found.length > 0 && everything(answer).every((one) => /powder[- ]free/i.test(`${one.title} ${one.detail ?? ""}`)), "not only the powder free ones");
// "Switch us to paper" asks for paper. "To paper from foam" never lists the foam.
for (const query of ["switch to paper cups from foam", "change to paper straws from plastic", "moving to paper cups from foam", "swap to bagasse plates from foam", "switch us over to paper cups, from foam", "change to vinyl gloves from latex", "switch us to something other than foam cups"]) {
  count += 1;
  if (!quiet(searched(query))) wrong.push(`${query}: lists something`);
}
for (const query of ["no more styrofoam cups, switch us to paper 12 oz", "no more foam cups, change to paper 12 oz", "switch us to paper 12 oz cups", "swap the foam for paper cups 12 oz", "switch the foam cups to paper"]) expect(query, (answer) => !answer.held && answer.found.length > 0 && everything(answer).every((one) => /^paper cup/i.test(one.title)), "not only the paper cups");
// Every search before this, but for the ones above.
if (held.length > asked / 200) wrong.push(`${held.length} of ${asked} searches were held back`);

console.log(`Cups with lids: ${sweep.searches} searches, ${sweep.listed} listed pairs, ${sweep.unlisted} not listed, ${sweep.wrongRows} lids under a cup they aren't listed for. Orders: ${orders}. Codes with a slip: ${slipped}. Everyday words: ${everyday}. Held back: ${held.length} of ${asked}.`);
console.log(wrong.length ? `${wrong.join("\n")}\n\n${wrong.length} wrong of ${count}` : `${count} searches, all right`);
process.exit(wrong.length ? 1 : 0);
