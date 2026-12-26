/**
 * Searches with the answer and the message each should give. Run: node src/sites/evertrade/search.test.mjs
 * The expected answers are written here by hand from Evertrade's own item text, not read back from the code.
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const { outputFiles } = await build({
  stdin: { contents: 'export { search, askFor, askAnyway } from "./search"; export { codeOf, subjectOf } from "./lib"; export { RIMS, BY_NAME, ASK_WHICH, NO_LID, fitNote, listedFor, covers } from "./fit"; export { fitQuestion } from "./lids"; export { cupNamed } from "./pairs";', resolveDir: here, loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  external: ["react"],
});
// React is only there for the page's hooks, which a search never touches.
const code = outputFiles[0].text.replace(/^import .* from "react";$/m, "const createContext = () => ({}), useContext = () => null;");
const { search, askFor, askAnyway, codeOf, subjectOf, RIMS, BY_NAME, ASK_WHICH, NO_LID, fitNote, listedFor, covers, fitQuestion, cupNamed } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
const { items } = JSON.parse(readFileSync(`${here}data/items.json`, "utf8"));

let count = 0;
const wrong = [];
const codes = (one) => (one.codes ?? []).map(([, c]) => c);
const flat = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const NOT_LISTED = "Not on the October 2024 list. Ask about it.";
const UNREAD = "We couldn't match that wording. Ask us.";
const CANT_TELL = "We can't tell from here. Ask us.";
/** Every group a search shows, matches first. */
const groups = (answer) => [answer.found, answer.near, ...answer.more.map((part) => part.items)];

/* ---------- The message keeps every word ---------- */
// Written on its own, not with the site's code: what was typed is in the message whole, or each word of it is on the item's rows.
const UNITS = [[/\b(?:ounces?|ozs?)\b\.?/g, "oz"], [/\b(?:gallons?|gals?)\b\.?/g, "gal"], [/\b(?:inch(?:es)?|in\b)|["”″]/g, "in"], [/\b(?:pounds?|lbs?)\b/g, "lb"]];
const PARTS = { "½": ".5", "¼": ".25", "¾": ".75", "⅔": ".667", "⅓": ".333", "⅙": "1/6", "⅑": "1/9" };
function bits(s) {
  let t = s.toLowerCase().replace(/\bno\. ?(?=\d)/g, "").replace(/\btounge/g, "tong").replace(/(\d),(?=\d{3})/g, "$1").replace(/(\d+) ?([½¼¾⅔⅓])/g, (_, n, f) => n + PARTS[f]).replace(/[½⅓¼]/g, (f) => ({ "½": "1/2", "⅓": "1/3", "¼": "1/4" })[f]).replace(/[⅔⅙⅑]/g, (f) => PARTS[f]).replace(/(\d+) (\d)\/([248])\b/g, (_, n, a, b) => String(Number(n) + a / b)).replace(/\bheavy[- ]duty/g, "heavyduty").replace(/\bc-fold/g, "cfold");
  for (const [test, unit] of UNITS) t = t.replace(test, ` ${unit} `);
  t = t.replace(/(\d)\s*(?:x|×|by)\s*(?=\d)/g, "$1 ").replace(/(\d)([a-z]+)\b/g, "$1 $2");
  return t.split(/[^a-z0-9./]+/).map((w) => w.replace(/^\.+(?!\d)|\.+$/g, "").replace(/(?<=[a-z]{3})(?:es|s|e)$/, "")).filter((w) => w && w !== "x" && w !== "by");
}
const FILLER = new Set("do you have carry sell stock got the a an any some please pls thank need i we want is there are looking hi hello of case box dozen pack roll bag piece carton sleeve in".split(" ").map((w) => w.replace(/(?<=[a-z]{3})e$/, "")));
const HELP = "\nCan you help with this?";
function lost(raw, subject) {
  const question = subject.question ?? "";
  if (question === raw || question === raw + HELP) return "";
  if (raw.includes(" ") && question.includes(raw)) return "typed words inside another sentence";
  const rows = subject.rows.map(([, value]) => value).join(" ; ");
  const has = new Set([...bits(rows), ...bits(rows.replace(/[-()]/g, " "))]);
  const gone = bits(raw).filter((w) => !FILLER.has(w) && !has.has(w) && !flat(rows).includes(flat(raw)));
  return gone.length ? `lost ${gone.join(", ")}` : "";
}
const told = (subject) => [subject.name, ...subject.rows.map((row) => row.join(": ")), subject.question ?? ""].join(" | ");
/** True of every search, whatever it brings back. */
function rules(query, answer) {
  const bad = [];
  const raw = query.trim();
  const firsts = groups(answer).flatMap((list) => list.slice(0, 2)).map((one) => askFor(one, answer));
  for (const subject of [...firsts, ...firsts.flatMap((one) => one.pick?.of.map((choice) => choice.subject) ?? [])]) {
    const gone = lost(raw, subject);
    if (gone) bad.push(`${gone}: ${told(subject)}`);
    if (/Do you carry|closest I found|Looking for:/i.test(told(subject))) bad.push(`rewritten: ${told(subject)}`);
  }
  const any = askAnyway(answer);
  if (any.title !== "Ask Evertrade" || any.rows.length || !(any.question === raw || any.question === raw + HELP)) bad.push(`own question: ${told(any)}`);
  if (/\?\s*$/.test(raw) && any.question !== raw) bad.push(`added to a question: ${any.question}`);
  const empty = groups(answer).every((list) => !list.length);
  if (empty && !answer.go && ![NOT_LISTED, UNREAD, CANT_TELL].includes(answer.head) && !/^No .*lid is (listed|confirmed) for/.test(answer.head ?? "")) bad.push(`head "${answer.head}"`);
  if (/doesn't say “|[“"]/.test(`${answer.head} ${answer.say}`)) bad.push(`typed words quoted back: ${answer.head} ${answer.say}`);
  for (const list of groups(answer)) if (new Set(list.map((one) => one.id)).size < list.length) bad.push("an item twice in one group");
  return bad;
}

/** `found`: codes that must match, in this order. `...` at the end allows more. "" is no match. `near` likewise, and `more` for the groups after it. */
function check(query, { found, near, more, head, say, go, n, none, message, never }) {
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
  if (n !== undefined && answer.found.length !== n) bad.push(`${answer.found.length} matches, not ${n}`);
  if (head && !(head instanceof RegExp ? head.test(answer.head ?? "") : head === answer.head)) bad.push(`head "${answer.head}"`);
  if (say && !say.test(answer.say ?? "")) bad.push(`says "${answer.say}"`);
  if (none && (answer.head !== none || groups(answer).some((list) => list.length))) bad.push(`not empty, or head "${answer.head}"`);
  if (go && !answer.go) bad.push("no link to contact");
  const first = answer.found[0] ?? answer.near[0];
  const sent = first ? askFor(first, answer) : askAnyway(answer);
  // `message` is the question, or null when the rows say it all.
  if (message !== undefined && (message === null ? sent.question !== subjectOf(first).question && sent.question !== undefined : sent.question !== message)) bad.push(`asks "${sent.question}"`);
  if (never && groups(answer).some((list) => got(list).some((c) => never.includes(c)))) bad.push(`shows one of ${never.join(" ")}`);
  if (bad.length) wrong.push(`${query}\n    ${bad.join("\n    ")}`);
}

/* ---------- 1. Every cup with "lid" added ---------- */
const CLEAR92 = "C-H662TS-A C-H662TS-A-NH";
const FLAT98 = "C-KC626TS C-KC626TS-NHU C-KC626TS-SH";
const DOME98 = "C-KDL626 C-KDL626-NH";
const L107 = "C-KC107TS C-KC107TS-SH C-KDL107";
const HOT90 = "C-KDL516 C-KDL516";
/** cup: [lids listed for it, lids to ask about] */
const CUPS = {
  "C-KC9": [CLEAR92, ""],
  "C-KC12-S": [CLEAR92, ""],
  "C-KC12": [FLAT98, DOME98],
  "C-KC16": [`${FLAT98} ${DOME98}`, ""],
  "C-KC20": [`${FLAT98} ${DOME98}`, ""],
  "C-KC24": [`${FLAT98} ${DOME98}`, ""],
  "C-KC32": [L107, ""],
  "C-K504W": ["", ""],
  "C-KDP2W": ["", ""],
  "C-K508W": ["", "C-KDL508"],
  "C-K508": ["", "C-KDL508"],
  "C-K512W": [HOT90, ""],
  "C-K512": [HOT90, ""],
  "C-K516W": [HOT90, ""],
  "C-K516": [HOT90, ""],
  "C-K520W": [HOT90, ""],
  "C-K520": [HOT90, ""],
  "C-K524W": ["", HOT90],
  "C-K524": ["", HOT90],
  "FP-P100-PP": ["FP-PL200-PET", ""],
  "FP-P100TALL-PP": ["FP-PL075-PET", ""],
  "FP-P200-PP": ["FP-PL200-PET", ""],
  "FP-P400-PP": ["FP-PL400-PET", ""],
  "TP9R-Dart": ["SL9(662TP)", ""],
  "6B6": ["", ""],
  "8B8": ["", ""],
  "12B12": ["12SL(L12STL)", ""],
  "16B16": ["16SL", ""],
  "24B16": ["", ""],
  "FP-GFC8W": ["C-KDL96-PP", ""],
  "FP-GFC10W": ["C-KDL96-PP", ""],
  "FP-GFC16W": ["C-KDL96-PP", ""],
  "4FC6": ["", "6JL"],
  "6SJ12": ["", "6JL"],
  "8FC20": ["", "20JL"],
  "12FC20": ["", "12JL 20JL"],
  "16FC20": ["", "20JL"],
  "24FC48": ["", ""],
  "32FC48": ["", "48JL"],
  B22W: ["BL22CL", ""],
  B32W: ["BL32CL", ""],
};
for (const [cup, [found, near]] of Object.entries(CUPS)) {
  const exact = new RegExp(`${cup}(?![A-Z0-9-])`);
  for (const query of [`${cup} lid`, `lid for ${cup}`, ...(cup.startsWith("C-") ? [`${cup.slice(2)} lid`] : [])]) check(query, { found, near });
}
const listed = items.filter((one) => one.group === "cups" || /food (container|bowl)/.test(one.title)).filter((one) => one.group !== "lids" && !/^Microwavable/.test(one.title));
for (const one of listed) if (!CUPS[codes(one)[0]]) wrong.push(`${codes(one)[0]} is a cup this file doesn't cover`);

/* ---------- 2. Every lid with the sizes it's listed for ---------- */
const only = (oz) => [new RegExp(`\\b${oz} oz`)];
for (const oz of [9, 12]) check(`${oz} oz clear cup lid`, { found: oz === 9 ? CLEAR92 : `${FLAT98} ${CLEAR92}` });
for (const oz of [14, 16, 20, 24]) check(`${oz} oz clear cup lid`, { found: `${FLAT98} ${DOME98}` });
check("32 oz clear cup lid", { found: L107, near: "" });
for (const oz of [12, 16, 20]) for (const word of ["hot", "coffee", "paper"]) check(`${oz}oz ${word} cup lid`, { found: HOT90, near: "" });
for (const word of ["hot", "coffee", "paper"]) {
  check(`8 oz ${word} cup lid`, { found: "C-KDL508" });
  check(`24 oz ${word} cup lid`, { found: "", near: HOT90, head: `No lid is listed for 24 oz ${word} cups` });
}
check("12 oz foam cup lid", { found: "12SL(L12STL)" });
check("16 oz styrofoam cup lid", { found: "16SL" });
check("22 oz bowl lid", { found: "BL22CL" });
check("32 oz bowl lid", { found: "BL32CL" });
check("9 oz squat cup lid", { found: "SL9(662TP)" });
check("4 oz portion cup lid", { found: "FP-PL400-PET" });
check("2 oz portion lids", { found: "FP-PL200-PET" });
for (const half of ["1.5", "1½", "1 1/2"]) check(`${half} oz portion lid`, { found: "FP-PL200-PET" });
check("1.5 oz lid", { found: "FP-PL200-PET" });
check("1 oz tall lid", { found: "FP-PL075-PET", near: "" });
check("1 oz squat lid", { found: "FP-PL200-PET" });
for (const [mm, found] of [[90, HOT90], [92, CLEAR92], [96, "C-KDL96-PP"], [98, `${FLAT98} ${DOME98}`], [107, L107]]) check(`${mm}mm lid`, { found });
check("80mm lid", { found: "", near: "C-KDL508", head: /^No lid is confirmed for an 80 mm rim$/ });
check("95 mm lid", { found: "", near: `${FLAT98} ...`, head: /^No lid/ });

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

/* ---------- 4. Lid searches that went wrong before ---------- */
check("paper cup lids", { found: `${HOT90} C-KDL508` });
check("lid for 24 oz paper cup", { found: "", near: HOT90 });
check("24oz coffee lid", { found: "", near: HOT90 });
check("lid for 9 oz clear cup", { found: CLEAR92 });
check("16 oz coffee lid", { found: HOT90 });
check("16 oz dome lid", { found: `${DOME98} ${HOT90}` });
check("24 oz dome lid", { found: DOME98, near: HOT90 });
check("12 oz dome lid", { found: HOT90, near: DOME98 });
check("C-KC12 dome lid", { found: "", near: FLAT98, more: DOME98, head: "No dome lid is listed for C-KC12" });
check("KC626TS", { found: "C-KC626TS" });
check("H662TS", { found: CLEAR92 });
check("20 ounce iced coffee cup lid", { found: `${FLAT98} ${DOME98}` });
check("white lid for 16oz paper cup", { found: "C-KDL516" });
check("16 oz white paper cup lid", { found: HOT90 });
check("tall portion cup lid", { found: "FP-PL075-PET" });
check("lids for 12-14 oz cups", { found: `${FLAT98} ${HOT90} ...` });
check("clear lid for coffee cup", { found: "", near: `${HOT90} C-KDL508` });
check("paper cold cup lid", { found: `${HOT90} C-KDL508` });
check("cold brew cup lids 16oz", { found: `${FLAT98} ${DOME98}` });
check("clear cup lid", { found: `${FLAT98} ...` });
check("clear lid", { found: `${FLAT98} ...` });
check("black lid 12 oz", { found: "C-KDL516" });
check("black lids for cold cups", { found: "", near: `${FLAT98} ...` });
check("lid", { found: `${FLAT98} ...` });
check("16 oz lid", { found: `${FLAT98} ${DOME98} ${HOT90} 16SL C-KDL96-PP 20JL` });
check("10 oz hot cup lid", { found: "" });
check("16 oz karat lids", { found: "", near: `${FLAT98} ...` });
check("sipper lid 32 oz", { found: "C-KC107TS-SH" });
check("deli container lids", { found: "C-KDL96-PP ..." });
for (const none of ["trash can lid", "pot lid", "tumbler lid"]) check(none, { found: "", near: "" });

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
check("case of 1000 lids", { found: `${FLAT98} ...` });
check("straws 4 bags of 500", { found: "KE-C9300W" });
check("20 sleeves of 50", { found: "C-KC9 ..." });
check("toilet paper 96 rolls", { found: "KG046" });
check("16 oz clear cup lids 20 sleeves of 50", { found: FLAT98 });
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
check("do you have a lid for a 16 oz clear cup?", { found: `${FLAT98} ${DOME98}` });
check("which lid fits C-KC20", { found: `${FLAT98} ${DOME98}` });
check("lids to match 9oz squat cups", { found: "SL9(662TP)" });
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
check("latex free gloves", { found: "" });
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
for (const cup of ["6SJ12", "4FC6", "8FC20", "12FC20", "16FC20", "32FC48"]) check(`${cup} lid`, { found: "", head: new RegExp(`^No lid is listed for ${cup}$`) });
for (const pan of ["5110", "5120AP", "5130AP", "5000AP", "5112", "5122AP", "5132PSS", "5132AP", "5248-25"]) check(pan, { found: pan });
check("paper bowl lid", { found: "", near: "BL22CL BL32CL" });
check("bowl lid", { found: "BL22CL BL32CL" });
check("heavy duty forks", { found: "", near: "U2005W_UPC ..." });
check("heavy duty scouring pad", { found: "3M86" });
check("scoop size 16", { found: "", near: "AL12612 AL12610 ..." });
check("half size foil pan lid", { found: "", near: "5000AP" });
check("lids for 20oz cold cups", { found: "C-KC626TS ...", n: 5 });
check("lid for 1 oz souffle", { found: "FP-PL200-PET FP-PL075-PET" });
check("dome lid no hole", { found: "C-KDL626-NH" });
check("33 gallon black bags", { found: "334016K-BIO" });
check("t-shirt bags medium", { n: 2 });
check("chopsticks", { found: "U9050" });
for (const thing of ("sterno|ladle|pizza box|dish soap|sanitizer|bleach|rice cooker|blender|wok|whisk|coffee filter|candles|tablecloth|ice scoop|trash can|sugar packets|shrimp|chairs|cake box|egg carton|pizza cutter|mop bucket|chafing fuel|wine opener|" +
  "peeler|baking tray|thermos|ice cooler|scissors|toilet brush|hand soap|cookie jar").split("|")) check(thing, { found: "", near: "", none: NOT_LISTED });

/* ---------- 8. No page, heading or message pairs a lid with a size the source doesn't list ---------- */
// Read straight from the item text, not from the site's own tables: the rim or the ounces printed on each side.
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
const nameOf = { clear: "clear cup", paper: "paper cup", squat: "squat cup", portion: "portion cup", foam: "foam cup", bowl: "bowl", gourmet: "gourmet container", container: "styrofoam container" };
for (const cup of cupRows) {
  const mine = codes(cup)[0];
  for (const lid of lidRows) {
    const theirs = codes(lid)[0];
    const right = supported(theirs, cup);
    // The home page, the wall chart and a question from either.
    const rim = RIMS.find((one) => one.cups.some((c) => c.ids.includes(cup.id)));
    if (rim) {
      const shown = rim.lids.find((l) => l.ids.includes(lid.id));
      const at = rim.cups.find((c) => c.ids.includes(cup.id));
      const sure = Boolean(shown && !shown.noRim && covers(shown, at));
      if (sure !== right) wrong.push(`chart: ${theirs} for ${mine} is ${sure}, not ${right}`);
      if (shown && !right && !/^Does /.test(fitQuestion(lid.id, cupNamed(at.ids, "cup"), sure))) wrong.push(`question: ${theirs} for ${mine}`);
    } else {
      const pair = BY_NAME.flatMap((set) => set.pairs).find((one) => one.cups.includes(cup.id));
      if ((pair?.lids.some((id) => codeOf(id) === theirs) ?? false) !== right) wrong.push(`chart by name: ${theirs} for ${mine}`);
    }
    count += 1;
    // Asked straight out, by code.
    const answer = search(`does ${theirs} fit ${mine}`);
    if (answer.found.some((one) => one.id === lid.id) !== right) wrong.push(`does ${theirs} fit ${mine}: ${answer.found.length ? "matched" : "not matched"}`);
  }
  // Every way of asking for this cup's lid brings back only lids its text supports.
  const oz = cup.size.replace(/ (tall|squat)$/, "");
  const some = (lid) => cupRows.some((one) => kindOf(one) === kindOf(cup) && ouncesOf(one).some((n) => ouncesOf(cup).includes(n)) && supported(codes(lid)[0], one));
  for (const query of [`${mine} lid`, `lid for ${mine}`, `what lid fits ${mine}`, `lid for ${oz} ${nameOf[kindOf(cup)]}`, `${oz} ${nameOf[kindOf(cup)]} lids`, `dome lid for ${oz} ${nameOf[kindOf(cup)]}`, `flat lid ${oz} ${nameOf[kindOf(cup)]}`, `${mine} with lids`]) {
    count += 1;
    const answer = search(query);
    for (const bad of rules(query, answer)) wrong.push(`${query}\n    ${bad}`);
    const byCode = query.includes(mine);
    for (const lid of answer.found.filter((one) => one.group === "lids")) {
      const listedFor8 = codes(lid)[0] === "C-KDL508" && kindOf(cup) === "paper" && /no rim/.test(answer.say ?? "");
      const askWhich = kindOf(cup) === "container" && SOURCE[codes(lid)[0]][2] === "container" && !byCode;
      if (!listedFor8 && !askWhich && !(byCode ? supported(codes(lid)[0], cup) : some(lid))) wrong.push(`${query}: matched ${codes(lid)[0]}`);
      if (askWhich && !new RegExp(`\\b${ouncesOf(cup)[0]}\\b`).test(lid.size)) wrong.push(`${query}: matched ${codes(lid)[0]}`);
    }
    // The 96 mm lid never shows for a cup, or for another size of container.
    if (kindOf(cup) !== "gourmet" && kindOf(cup) !== "container" && groups(answer).flat().some((one) => codes(one)[0] === "C-KDL96-PP")) wrong.push(`${query}: shows C-KDL96-PP`);
  }
}
// Every size from 1 to 40 oz, for every kind of cup, listed or not.
for (let oz = 1; oz <= 40; oz += 1) {
  for (const [kind, name] of [...Object.entries(nameOf), ["", "cup"], ["", ""]]) {
    count += 1;
    const query = `lid for ${oz} oz ${name}`.trim();
    const answer = search(query);
    for (const bad of rules(query, answer)) wrong.push(`${query}\n    ${bad}`);
    for (const lid of answer.found) {
      const [, [from, to], goes] = SOURCE[codes(lid)[0]];
      const sizes = codes(lid)[0] === "C-KDL96-PP" ? [8, 10, 16] : codes(lid)[0] === "20JL" ? [8, 12, 16] : codes(lid)[0] === "6JL" ? [4, 6] : null;
      if (!(sizes ? sizes.includes(oz) : from <= oz && oz <= to)) wrong.push(`${query}: matched ${codes(lid)[0]}`);
      if (kind && goes !== kind && !(kind === "squat" && goes === "portion")) wrong.push(`${query}: matched ${codes(lid)[0]}, a ${goes} lid`);
      if (name === "cup" && /gourmet|container|bowl/.test(goes)) wrong.push(`${query}: matched ${codes(lid)[0]}, not a cup's lid`);
    }
    if (/cup/.test(name) && groups(answer).flat().some((one) => codes(one)[0] === "C-KDL96-PP")) wrong.push(`${query}: shows C-KDL96-PP`);
    // "Several kinds" needs two listed cups of that size.
    if (/Several kinds/.test(answer.say ?? "") && new Set(cupRows.filter((one) => /cup/i.test(one.title) && ouncesOf(one).some((n) => n === oz)).map(kindOf)).size < 2) wrong.push(`${query}: "${answer.say}"`);
  }
}
for (const lid of RIMS.flatMap((rim) => rim.lids)) if (codeOf(lid.id) === "C-KDL96-PP" && /8–16/.test(`${fitNote(lid, RIMS.find((rim) => rim.mm === 96))}`)) wrong.push("C-KDL96-PP says 8–16 oz");
if (ASK_WHICH.length !== 4 || NO_LID.length !== 6 || listedFor({ from: 8, to: 8 }) !== "8 oz") wrong.push("the chart's other parts changed");

/* ---------- 9. What's printed finds its own row ---------- */
for (const one of items) {
  for (const query of [one.title, one.size && `${one.title} ${one.size}`, one.size && `${one.size} ${one.title}`, one.detail && one.size && `${one.title} ${one.size}`, one.pack && !/Ask about/.test(one.pack) && `${one.title} ${one.pack}`].filter(Boolean)) {
    count += 1;
    const answer = search(query);
    if (!answer.found.some((other) => other.id === one.id) && !groups(answer).flat().some((other) => other.id === one.id)) wrong.push(`${query}: its own row is missing`);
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
const FLATS12 = `${FLAT98} ${CLEAR92}`;
const TUBS = "FP-GFC8W FP-GFC10W FP-GFC16W";
const typed = (query) => ({ message: /\?$|^(i|can|does|what|need)\b/i.test(query) || query.split(" ").length > 9 ? query : `${query}${HELP}` });
const ask = (query, want) => check(query, { ...typed(query), ...want });
ask("i need 2 cases of 16 oz clear cups with dome lids", { found: "C-KC16 ...", near: DOME98 });
ask("I need 500 clear 16 oz cups with lids", { found: "C-KC16 ...", near: `${FLAT98} ${DOME98}` });
for (const query of ["9x9x3", "9x9x3 bagasse", "9x9x3 clamshell"]) ask(query, { found: "", near: "KE-BHC99-1C ...", say: /^The height isn't listed\.$/ });
for (const query of ["fiesta plates", "party plates"]) ask(query, { found: "", near: "KE-BPR06-1C ..." });
ask("to go boxes for fiesta", { found: "", near: "FP-FTG30K ..." });
for (const query of ["kelaguen container", "BBQ containers"]) ask(query, { found: "", near: "KE-BHC66-1C ..." });
ask("large vinyl gloves for kitchen prep", { found: "", near: "GE-Vinyl-L ..." });
ask("i need trash bags for 55 gallon cans", { found: "366022N ..." });
ask("glass #15651", { found: "15651" });
check("no. 5126", { found: "5126", message: null });
ask("32 oz cup w/ dome lid", { found: "C-KC32", near: "C-KDL107" });
ask("forks and spoons", { found: "U2005W_UPC ...", never: ["CK-6PC"] });
ask("does C-KC626TS fit C-KC12-S", { found: "", near: CLEAR92, say: /98 mm.*92 mm/ });
check("tounges 12 inch", { found: "12TGS133 ..." });
ask("clening brush", { found: "", near: "4203 ..." });
ask("9 oz cup lid", { found: `${CLEAR92} SL9(662TP)`, never: ["C-KDL96-PP"], say: /^Several kinds of 9 oz/ });
ask("Lid for 12 oz cup", { found: `${FLATS12} ...`, never: ["C-KDL96-PP", "12JL", "20JL"], say: /^Several kinds of 12 oz/ });
for (const oz of [10, 15]) ask(`${oz} oz cup lid`, { found: "", head: `No ${oz} oz cup is listed` });
ask("Lid for 8 oz paper cup", { found: "C-KDL508", say: /no rim for C-KDL508/ });
for (const oz of [9, 12, 14]) ask(`lid for ${oz} oz gourmet container`, { found: "", near: TUBS, never: ["C-KDL96-PP", "12JL", "20JL"], head: `No lid is listed for ${oz} oz gourmet containers` });
for (const oz of [8, 10, 16]) ask(`lid for ${oz} oz gourmet container`, { found: "C-KDL96-PP", near: "" });
ask("lid for 12-14 oz gourmet container", { found: "", near: TUBS });
ask("lid for 12 oz 96mm", { found: "", near: `${FLATS12} ...`, never: ["C-KDL96-PP"] });
ask("lid for 96mm cup", { found: "", never: ["C-KDL96-PP"], say: /gourmet food containers/ });
for (const query of ["dome lid for 12 oz clear cup", "lid for 12 oz plastic cup dome"]) ask(query, { found: "", near: FLATS12, more: DOME98, head: /^No dome lid is listed for 12 oz/ });
ask("lid for 32 oz foam cup", { found: "", near: "48JL", head: "48JL is listed two ways", say: /title says food container.*text says cup/ });
ask("lid for 24 oz cup", { found: `${FLAT98} ${DOME98}`, near: HOT90, say: /No lid is listed for the 24 oz paper and styrofoam cups/ });
ask("lid for C-KC12 92mm", { found: "", near: FLAT98, more: "C-KC12-S", say: /12–14 oz, 98 mm.*C-KC12-S/ });
ask("C-KC12 92mm", { found: "", near: "C-KC12", more: "C-KC12-S C-KC9", say: /12–14 oz, 98 mm/ });
check("1/6 pan 6 deep", { found: "88002", message: null });
if (askFor(search("1/6 pan 6 deep").found[0], search("1/6 pan 6 deep")).rows.find(([label]) => label === "Code")?.[1] !== "88166") wrong.push("1/6 pan 6 deep isn't 88166");
ask("88164 6 deep", { found: "", say: /88164 as ⅙, 4″ deep/ });
ask("Can I get a price on 12 x 18 red cutting boards?", { found: "PER1218MR ..." });
check("paper straw", { found: "KE-C9451 KE-C9338 KE-C9300W", near: "C9091 C9125" });
ask("what fits the 8 oz paper hot cup", { found: "C-KDL508" });
ask("10 oz clear cup", { found: "", near: "C-KC9 ..." });
ask("take out box", { found: "FP-FTG30K ..." });
for (const query of ["latex free gloves", "gloves for latex allergy", "gloves not latex"]) ask(query, { found: "", never: ["FP-GL1016", "PF-GL1019"], say: /^We can't tell from here/ });
check("gluten free", { none: CANT_TELL });
check("XY-1234", { none: UNREAD });
check("2 cases of C-KC16", { found: "C-KC16", message: null });
if (!askFor(search("2 cases of C-KC16").found[0], search("2 cases of C-KC16")).rows.some((row) => row.join() === "Quantity,2 cases")) wrong.push("2 cases of C-KC16: no quantity row");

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
check("deli paper", { none: NOT_LISTED });
check("margarita glass", { found: "" });
ask("can opener for #10 cans", { found: "", message: "can opener for #10 cans\nCan you help with this?" });
for (const query of ["no lids, 12 oz foam cup", "12 oz foam cup without lids"]) ask(query, { found: "12B12" });
ask("small to-go containers for sauce", { found: "", near: "FP-P100-PP ..." });
check("where can I park", { found: "", go: true });
ask("toothpicks individually wrapped", { found: "", near: "77100 77090 ..." });
ask("red solo cups 16 oz", { found: "", near: "C-KC16 ..." });
ask("wooden stir sticks", { found: "", near: "C9101(Black) ..." });
ask("forks heavy weight black", { found: "", near: "U2005W_UPC ..." });
for (const query of ["lid for 22oz tumbler", "wax paper", "bus tubs"]) check(query, { none: NOT_LISTED });
check("aluminum half pans with covers", { near: "5000AP" });
check("foil pans with lids", { near: "5000AP" });
ask("bags for bread", { found: "", near: "WPK2 ..." });
ask("bowls for ramen", { found: "B22W B32W ..." });
ask("grocery bags with handles", { found: "" });

console.log(wrong.length ? `${wrong.join("\n")}\n\n${wrong.length} wrong of ${count}` : `${count} searches, all right`);
process.exit(wrong.length ? 1 : 0);
