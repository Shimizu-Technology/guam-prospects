/**
 * Searches with the answer and the message each should give. Run: node src/sites/evertrade/search.test.mjs
 * The expected answers are written here by hand from Evertrade's own item text, not read back from the code.
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const { outputFiles } = await build({
  stdin: { contents: 'export { search, askFor, askAnyway } from "./search"; export { codeOf } from "./lib";', resolveDir: here, loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  external: ["react"],
});
// React is only there for the page's hooks, which a search never touches.
const code = outputFiles[0].text.replace(/^import .* from "react";$/m, "const createContext = () => ({}), useContext = () => null;");
const { search, askFor, askAnyway } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
const { items } = JSON.parse(readFileSync(`${here}data/items.json`, "utf8"));

let count = 0;
const wrong = [];
const codes = (one) => (one.codes ?? []).map(([, c]) => c);
const text = (subject) => [subject.name, ...subject.rows.map((row) => row.join(": ")), subject.question ?? "What does it cost, and do you have it now?"].join(" | ");
/** 1½, 1 1/2 and 1.5 are one number. */
const plain = (s) => s.replace(/(\d),(?=\d{3})/g, "$1").replace(/(\d) ?½|(\d) 1\/2/g, "$1$2.5").replace(/(\d) ?¼|(\d) 1\/4/g, "$1$2.25");
const flat = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** `found`: codes that must match, in this order. `...` at the end allows more. "" is no match. `near` likewise. */
function check(query, { found, near, says = [], never = [], head, go, n }) {
  count += 1;
  const answer = search(query);
  const bad = [];
  const got = (list) => list.map((one) => codes(one)[0] ?? one.title);
  const same = (list, want) => {
    const parts = want.split(" ").filter(Boolean);
    const open = parts.at(-1) === "...";
    if (open) parts.pop();
    const mine = got(list);
    return parts.every((c, i) => mine[i] === c || codes(list[i] ?? {}).includes(c)) && (open || mine.length === parts.length);
  };
  if (found !== undefined && !same(answer.found, found)) bad.push(`found ${got(answer.found).slice(0, 6).join(" ") || "nothing"}, not ${found || "nothing"}`);
  if (near !== undefined && !same(answer.near, near)) bad.push(`near ${got(answer.near).slice(0, 6).join(" ") || "nothing"}, not ${near || "nothing"}`);
  if (n !== undefined && answer.found.length !== n) bad.push(`${answer.found.length} matches, not ${n}`);
  if (head && !head.test(answer.head ?? "")) bad.push(`head "${answer.head}"`);
  if (go && !answer.go) bad.push("no link to contact");
  // The message for the first match. With none, the question in the buyer's own words comes first.
  const first = answer.found[0];
  const message = text(first ? askFor(first, answer) : askAnyway(answer));
  for (const want of [says].flat()) if (!(want instanceof RegExp ? want.test(message) : message.includes(want))) bad.push(`message lacks ${want}: ${message}`);
  for (const not of [never].flat()) if (not.test(message)) bad.push(`message has ${not}: ${message}`);
  // True of every search: a match never says there isn't one, what was typed stays, and no question sits inside another.
  if (!first && (!/^(No |Couldn't match|Order|Open|In |Call|Ask)/.test(answer.head ?? "") || /not on|isn't on/.test(answer.head))) bad.push(`head "${answer.head}"`);
  if (!first && !flat(message).includes(flat(answer.core))) bad.push(`own words missing: ${message}`);
  const { rows, question = "" } = first ? askFor(first, answer) : askAnyway(answer);
  if (answer.core.split(" ").length > 3 && flat(rows.join(" ") + question).split(flat(answer.core)).length > 2) bad.push(`said twice: ${message}`);
  if (/[“"]/.test(answer.head ?? "") || answer.parts?.some((part) => flat(query).includes(flat(part.title)) && !items.some((one) => one.group === part.title))) bad.push(`typed words in a heading: ${answer.head}`);
  if (/Do you carry “(do|can|what|how|is|are)\b/i.test(message)) bad.push(`nested question: ${message}`);
  for (const size of plain(query).match(/\d+(?:\.\d+)?/g) ?? []) if (!plain(message).includes(size)) bad.push(`message lost ${size}: ${message}`);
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
  for (const query of [`${cup} lid`, `lid for ${cup}`, ...(cup.startsWith("C-") ? [`${cup.slice(2)} lid`] : [])]) check(query, { found, near, says: exact });
}
const listed = items.filter((one) => one.group === "cups" || /food (container|bowl)/.test(one.title)).filter((one) => one.group !== "lids" && !/^Microwavable/.test(one.title));
for (const one of listed) if (!CUPS[codes(one)[0]]) wrong.push(`${codes(one)[0]} is a cup this file doesn't cover`);

/* ---------- 2. Every lid with the sizes it's listed for ---------- */
const only = (oz) => [new RegExp(`\\b${oz} oz`)];
for (const oz of [9, 12]) check(`${oz} oz clear cup lid`, { found: oz === 9 ? CLEAR92 : `${FLAT98} ${CLEAR92}`, says: only(oz), never: [/24 oz cl|16 oz cl/] });
for (const oz of [14, 16, 20, 24]) check(`${oz} oz clear cup lid`, { found: `${FLAT98} ${DOME98}`, says: [`for ${oz} oz clear cups`, "C-KC626TS"] });
check("32 oz clear cup lid", { found: L107, near: "", says: "Do you have C-KC107TS for 32 oz clear cups" });
for (const oz of [12, 16, 20]) for (const word of ["hot", "coffee", "paper"]) check(`${oz}oz ${word} cup lid`, { found: HOT90, near: "", says: `for ${oz} oz ${word} cups`, never: /24 oz/ });
for (const word of ["hot", "coffee", "paper"]) {
  check(`8 oz ${word} cup lid`, { found: "C-KDL508", says: `for 8 oz ${word} cups` });
  check(`24 oz ${word} cup lid`, { found: "", near: HOT90, says: `24 oz ${word} cup lid`, head: /^No lid is listed for a 24 oz/, never: /C-KDL508/ });
}
check("12 oz foam cup lid", { found: "12SL(L12STL)", says: "for 12 oz foam cups" });
check("16 oz styrofoam cup lid", { found: "16SL", says: "for 16 oz styrofoam cups" });
check("22 oz bowl lid", { found: "BL22CL", says: "for 22 oz bowls" });
check("32 oz bowl lid", { found: "BL32CL", says: "for 32 oz bowls" });
check("9 oz squat cup lid", { found: "SL9(662TP)", says: "for 9 oz squat cups" });
check("4 oz portion cup lid", { found: "FP-PL400-PET", says: "for 4 oz portion cups" });
check("2 oz portion lids", { found: "FP-PL200-PET", says: ["Lid for 2 oz portion cup", "for 2 oz portion cups"] });
for (const half of ["1.5", "1½", "1 1/2"]) check(`${half} oz portion lid`, { found: "FP-PL200-PET", says: "for 1½ oz portion cups" });
check("1.5 oz lid", { found: "FP-PL200-PET", says: "for 1½ oz cups" });
check("1 oz tall lid", { found: "FP-PL075-PET", near: "", says: "FP-PL075-PET for 1 oz tall cups", never: /PL200/ });
check("1 oz squat lid", { found: "FP-PL200-PET", says: "Does not fit the 1 oz tall portion cup" });
for (const [mm, found] of [[90, HOT90], [92, CLEAR92], [96, "C-KDL96-PP"], [98, `${FLAT98} ${DOME98}`], [107, L107]]) check(`${mm}mm lid`, { found, says: `with a ${mm} mm rim` });
check("80mm lid", { found: "", near: "C-KDL508", says: "80mm lid", head: /^No lid is confirmed for an 80 mm rim$/ });
check("95 mm lid", { found: "", near: `${FLAT98} ...`, head: /^No lid/, says: "95 mm lid" });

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
        const message = subject ? text(subject) : "";
        // The message is about this one code, not every size of the item.
        const row = subject?.rows.find(([name]) => name === "Code")?.[1];
        if (top < 0 || !shared || (row !== whole && row !== `${label}: ${whole}`)) wrong.push(`${query}: ${top < 0 ? `didn't find ${one.title} ${label}` : !shared ? "another code came first" : `message: ${message}`}`);
      }
    }
  }
}

/* ---------- 4. Lid searches that went wrong before ---------- */
check("paper cup lids", { found: `${HOT90} C-KDL508`, says: "for paper cups" });
check("lid for 24 oz paper cup", { found: "", near: HOT90, says: "lid for 24 oz paper cup" });
check("24oz coffee lid", { found: "", near: HOT90, says: "24oz coffee lid" });
check("lid for 9 oz clear cup", { found: CLEAR92, says: "for 9 oz clear cups" });
check("16 oz coffee lid", { found: HOT90, says: "for 16 oz coffee cups", never: /24/ });
check("16 oz dome lid", { found: `${DOME98} ${HOT90}`, says: "C-KDL626 for 16 oz cups", never: /12–14 oz/ });
check("24 oz dome lid", { found: DOME98, near: HOT90, says: "for 24 oz cups" });
check("12 oz dome lid", { found: HOT90, near: DOME98, says: "for 12 oz cups" });
check("C-KC12 dome lid", { found: "", near: DOME98, says: ["Which dome lid fits C-KC12"], head: /No dome lid is listed for C-KC12/ });
check("KC626TS", { found: "C-KC626TS", says: "C-KC626TS" });
check("H662TS", { found: CLEAR92 });
check("20 ounce iced coffee cup lid", { found: `${FLAT98} ${DOME98}`, says: "for 20 oz iced coffee cups" });
check("white lid for 16oz paper cup", { found: "C-KDL516", says: "C-KDL516 in white for 16 oz paper cups" });
check("16 oz white paper cup lid", { found: HOT90, says: "for 16 oz white paper cups" });
check("tall portion cup lid", { found: "FP-PL075-PET", says: "for tall portion cups" });
check("lids for 12-14 oz cups", { found: `${FLAT98} ${HOT90} ...`, says: "for 12–14 oz cups" });
check("clear lid for coffee cup", { found: "", near: `${HOT90} C-KDL508`, says: "clear lid for coffee cup" });
check("paper cold cup lid", { found: `${HOT90} C-KDL508`, never: /KC626/ });
check("cold brew cup lids 16oz", { found: `${FLAT98} ${DOME98}`, says: "16 oz cold brew cups" });
check("clear cup lid", { found: `${FLAT98} ...`, says: "for clear cups" });
check("clear lid", { found: `${FLAT98} ...`, never: /clear cups/ });
check("black lid 12 oz", { found: "C-KDL516", says: ["black", "12 oz"] });
check("black lids for cold cups", { found: "", near: `${FLAT98} ...`, says: "black lids for cold cups" });
check("lid", { found: `${FLAT98} ...` });
check("16 oz lid", { found: `${FLAT98} ${DOME98} ${HOT90} 16SL C-KDL96-PP 20JL`, says: "16 oz" });
check("10 oz hot cup lid", { found: "", says: "10 oz hot cup lid" });
check("16 oz karat lids", { found: "", near: `${FLAT98} ...`, says: "16 oz karat lids" });
check("sipper lid 32 oz", { found: "C-KC107TS-SH", says: "for 32 oz cups" });
check("deli container lids", { found: "C-KDL96-PP ..." });
for (const none of ["trash can lid", "pot lid", "tumbler lid"]) check(none, { found: "", near: "", says: none });

/* ---------- 5. Everything else that went wrong before ---------- */
check("4 inch box", { found: "", near: "SP-CHC5X2 SJ5 ...", says: "4 inch box" });
check("8-inch boxes", { found: "KE-BHC88-1C KE-BHC88-3C SP-CHC8X2 TG1 ...", n: 5 });
check("libby", { n: 36 });
check("libbey", { n: 36 });
check("napkns", { found: "AD10000 KN-F137-1W ..." });
check("glvoes", { found: "FP-GV1006 FP-GL1016 PG ...", n: 6 });
check("stirofoam", { found: "6B6 8B8 ..." });
check("wet naps", { found: "IFS23805", says: "wet naps" });
check("sissors", { found: "", near: "", says: "sissors" });
check("paper bag 8 lb", { found: "GB8B", says: "8 lb" });
check("trash bag 60 gallon", { found: "", near: "366022N ...", says: "trash bag 60 gallon" });
check("242406N", { found: "242406N", near: "242406N-BIO", says: "What are the dimensions of 242406N", never: /24 × 24/ });

/* ---------- 6. The ways people ask ---------- */
// Another size: theirs stays in the message, ours is only close.
check("10 inch hinged container", { found: "", near: "KE-BHC99-1C ...", says: "10 inch hinged container" });
check("14 oz foam cup", { found: "", near: "12B12 16B16 ...", says: "14 oz foam cup" });
check("3 gallon bag", { found: "", near: "171806N ...", says: "3 gallon bag" });
check("64 oz cups", { found: "", says: "64 oz cups" });
check("10 inch tongs", { found: "", near: "3511EH ...", says: "10 inch tongs" });
check("half pan 4 inch", { found: "", says: "half pan 4 inch" });
check("nitrile gloves medium", { found: "", says: "nitrile gloves medium" });
check("55 gal black bags", { found: "", says: "55 gal black bags" });
// Counts are how many, never which one.
check("2 cases of 9 oz cups", { found: "C-KC9 TP9R-Dart", says: "2 cases of 9 oz cups" });
check("12 pack tongs", { n: 12, says: "12 pack tongs" });
check("1 dozen pint glass", { found: "1639HT", says: "1 dozen pint glass" });
check("100 pcs forks", { found: "U2005W_UPC ...", says: "100 pcs forks" });
check("24 gloves", { n: 6, says: "24 gloves" });
check("500 cups", { found: "C-KC9 ...", says: "500 cups" });
// One pack, however it's written.
for (const q of ["clear cups 20 sleeves of 50", "clear cups 20x50", "clear cups 20 x 50", "clear cups 20 × 50", "clear cups 20/50", "clear cups 20 sleeves x 50"]) check(q, { found: "C-KC9 C-KC12 C-KC12-S C-KC16 C-KC20", says: "20" });
for (const q of ["clear cups 1000 per case", "clear cups 1,000/cs", "clear cups case of 1000", "1000 ct/case clear cups"]) check(q, { found: "C-KC9 C-KC12 C-KC12-S C-KC16 C-KC20", says: "1,000 per case" });
check("clear cups 700 per case", { found: "", near: "C-KC9 ...", says: "clear cups 700 per case" });
check("case of 1000 lids", { found: `${FLAT98} ...`, says: "1,000 per case" });
check("straws 4 bags of 500", { found: "KE-C9300W", says: "4 bags of 500" });
check("20 sleeves of 50", { found: "C-KC9 ...", never: /°F/ });
check("toilet paper 96 rolls", { found: "KG046", says: "96 rolls" });
check("16 oz clear cup lids 20 sleeves of 50", { found: FLAT98, says: "20 sleeves of 50" });
check("12 x 200 foil", { found: "216", says: "12 × 200" });
check("is there a black 10 inch hinged container I can get?", { found: "", says: "Is there a black 10 inch hinged container I can get?" });
check("#10 can", { found: "", near: "", says: "#10 can" });
// Units, spacing and plurals.
for (const q of ["33 gallon bags", "33gal bags", "33-gallon trash bag"]) check(q, { n: 4, says: "33 gal" });
for (const q of ["9x9 bagasse", '9" x 9" bagasse', "9 by 9 bagasse", "9 inch x 9 inch bagasse"]) check(q, { found: "KE-BHC99-1C KE-BHC99-3C" });
for (const q of ["tea spoon", "teaspoon", "teaspoons"]) check(q, { found: "5502 1602 ..." });
for (const q of ["paper towels", "papertowel"]) check(q, { n: 5 });
for (const q of ["1¼ oz disher", "1 1/4 oz disher", "1.25 oz disher"]) check(q, { found: "AL12630" });
check("KE-BHC99", { found: "KE-BHC99-1C KE-BHC99-3C" });
check("8 lb paper bag", { found: "GB8B" });
// Whole sentences.
for (const q of ["do you have tongs?", "how much are tongs", "price of tongs", "I need tongs please"]) check(q, { n: 12, never: /do you have tongs/i });
check("need cups by Friday", { found: "C-KC9 ...", says: "by Friday" });
check("tongs, gloves", { n: 18 });
check("do you have a lid for a 16 oz clear cup?", { found: `${FLAT98} ${DOME98}`, says: "for 16 oz clear cups" });
check("which lid fits C-KC20", { found: `${FLAT98} ${DOME98}`, says: "for C-KC20" });
check("lids to match 9oz squat cups", { found: "SL9(662TP)", says: "for 9 oz squat cups" });
check("13 gallon kitchen bags", { n: 3, says: "13 gallon kitchen bags" });
check("straw broom", { found: "", says: "straw broom" });
// The business, not an item.
check("do you have parking", { found: "", go: true, says: "parking" });
check("do you deliver to dededo", { found: "", go: true, says: "Do you deliver to dededo?" });
check("delivery to tumon", { found: "", go: true, says: "delivery to tumon" });
check("are you hiring", { found: "", go: true, says: "Are you hiring?" });
check("what time do you open", { found: "", go: true, says: "What time do you open?" });
check("can you fix my can opener", { found: "AL010 ...", go: true, says: "Can you fix my can opener?" });
check("where are you located", { found: "", go: true });
// A claim matches only where the list makes it.
check("latex free gloves", { found: "", says: "latex free gloves" });
check("powder free gloves", { found: "FP-GV1006 GN103-BM ...", n: 3 });
check("bpa free tumbler", { found: "", says: "bpa free tumbler" });
check("compostable plates", { found: "", says: "compostable plates" });
check("compostable box", { found: "KE-BHC66-1C ..." });
check("gluten free", { found: "", near: "", says: "gluten free" });
check("halal gloves", { found: "", says: "halal gloves" });
check("black gloves", { found: "", says: "black gloves" });
// Another maker's name.
check("solo cups", { found: "", near: "C-KC9 ...", says: "solo cups" });
check("dixie cups", { found: "", near: "C-KDP2W ...", says: "dixie cups" });
check("saran wrap", { found: "", near: "121 MWL15", says: "saran wrap" });
for (const brand of ["vitamix", "rubbermaid", "ziploc"]) check(brand, { found: "", near: "", says: brand });
check("cambro", { found: "TG6/133 ..." });
// Named by what it's for.
check("boba straw", { found: "C9060s" });
check("martini glass", { found: "8455" });
check("hotel pan", { found: "88002", says: "hotel pan" });
check("half pan 6 inch deep", { found: "88002", says: "88126" });
check("deep fryer", { found: "", near: "CT84031", says: "deep fryer" });
check("ketchup", { found: "", near: "1100 2101", says: "ketchup" });

/* ---------- 7. Things that aren't on the list ---------- */
// A word the list doesn't say is never passed off as a match, and what's offered is the nearest one listed.
/** The question sent about the first thing offered as close. */
function asks(query, want) {
  count += 1;
  const answer = search(query);
  const question = askFor(answer.near[0], answer).question ?? "";
  if (question !== want) wrong.push(`${query}: asks "${question}", not "${want}"`);
}
asks("compostable cups", "Is there a compostable version of C-KC9? What does it cost?");
asks("is there a compostable cup", "Is there a compostable cup? The closest I found is C-KC9.");
asks("compostable plate", "Is KE-BPR06-1C compostable? What does it cost?");
for (const cup of ["6SJ12", "4FC6", "8FC20", "12FC20", "16FC20", "32FC48"]) check(`${cup} lid`, { found: "", head: new RegExp(`^No lid is listed for ${cup}$`), says: cup });
for (const pan of ["5110", "5120AP", "5130AP", "5000AP", "5112", "5122AP", "5132PSS", "5132AP", "5248-25"]) check(pan, { found: pan, says: /Sold as: Sold each, (25|50|100) per case/ });
check("paper bowl lid", { found: "", near: "BL22CL BL32CL" });
check("bowl lid", { found: "BL22CL BL32CL" });
check("heavy duty forks", { found: "", near: "U2005W_UPC ..." });
check("heavy duty scouring pad", { found: "3M86" });
check("scoop size 16", { found: "", near: "AL12612 AL12610 ..." });
check("half size foil pan lid", { found: "", near: "5000AP" });
check("lids for 20oz cold cups", { found: "C-KC626TS ...", n: 5, says: "20 oz cold cups" });
check("lid for 1 oz souffle", { found: "FP-PL200-PET FP-PL075-PET" });
check("dome lid no hole", { found: "C-KDL626-NH" });
check("33 gallon black bags", { found: "334016K-BIO" });
check("t-shirt bags medium", { n: 2 });
check("chopsticks", { found: "U9050" });
for (const thing of ("sterno|ladle|pizza box|dish soap|sanitizer|bleach|rice cooker|blender|wok|whisk|coffee filter|candles|tablecloth|ice scoop|trash can|sugar packets|shrimp|chairs|cake box|egg carton|pizza cutter|mop bucket|chafing fuel|wine opener|" +
  "peeler|baking tray|thermos|ice cooler|scissors|toilet brush|hand soap|cookie jar").split("|")) check(thing, { found: "", near: "", says: `Do you carry “${thing}”?`, head: /^Couldn't match that wording$/ });

console.log(wrong.length ? `${wrong.join("\n")}\n\n${wrong.length} wrong of ${count}` : `${count} searches, all right`);
process.exit(wrong.length ? 1 : 0);
