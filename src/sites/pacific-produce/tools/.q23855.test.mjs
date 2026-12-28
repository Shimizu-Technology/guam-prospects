/**
 * Checks what the food list answers. Run it from anywhere:
 *   node src/sites/pacific-produce/tools/find.test.mjs
 *
 * find.cases.txt: search = lines that match ~ close ones ^ flavor only. "-" means nothing at all.
 * hear.cases.txt: search = kind | lines that match ~ close ones.
 * no.cases.txt: ways to rule a food out.
 * orders.cases.txt: order = lines shown | what's named as not found.
 * unsure.cases.txt: sentences that turn X down without a "no". plain.cases.txt: orders that must never be taken for one.
 *   kind is foods, list, need, question or none.
 * The first match has to come first. An id can be cut short as long as it's still one item.
 */
import fs from "node:fs";
import { splitOrder } from "../../../kit/order.ts";
import { alsoAsked, missed, SEAFOOD_LINE } from "../say.ts";
import { makeFinder } from "../find.ts";

const items = JSON.parse(fs.readFileSync(new URL("../items.json", import.meta.url), "utf8"));
const read = (name) => fs.readFileSync(new URL(name, import.meta.url), "utf8").split("\n").filter((line) => line.trim() && !line.startsWith("//"));
const { find, hear, hearTyping, namesAnother } = makeFinder(items);
let count = 0;
const failed = [];
const check = (ok, text) => {
  count += 1;
  if (!ok) failed.push(text);
};
const ids = (list) => list.map((it) => it.id);
const idFor = (short) => {
  const exact = items.find((it) => it.id === short);
  const starts = items.filter((it) => it.id.startsWith(short));
  if (!exact && starts.length !== 1) throw new Error(`"${short}" is ${starts.length} items`);
  return (exact ?? starts[0]).id;
};
const PLAIN = new Set("broccoli-florets-frozen carrots-frozen cut-green-beans-frozen peas-frozen whole-kernel-corn-frozen mini-corn-on-the-cob brown-rice-enriched".split(" "));
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
const rows = (heard) => [...heard.matches, ...heard.near];
const reach = (text) => ids(rows(hear(text)));
const drawn = (heard) => [...rows(heard), ...(heard.exact ?? [])];
const rowText = (it) => `${it.name} ${it.says ?? ""} ${it.pack ?? ""}`;
const plainName = (it) => it.name.toLowerCase().replace(/ \(.*\)/, "").replace(/,.*| or .*/, "").replace("purée", "puree");
const sameFood = (it, x) => x.toLowerCase().split(/[^a-zé]+/).every((w) => new RegExp(`\\b${w.replace(/(?<=o|ch)es$|s$/, "")}(?:e?s)?\\b`).test(rowText(it).toLowerCase().replace("purée", "puree")));
/** Everything the buyer sees printed about one line. */

/* 57. Every sentence a two-part no builds: a record is only quoted the way a row prints it, and any other word is a real one, off a row or as the buyer typed it. */
{
  const wordsIn = (text) => text.toLowerCase().replace(/[’']/g, "'").match(/\p{L}[\p{L}'-]*/gu) ?? [];
  const ours = new Set(wordsIn(`the records list say don't what's in it and or ask pacific produce about other versions to confirm the version the brand not on this list it them you also asked for either way that we left out off be safe rest couldn't match whole request can still can't tell from here these come closest one's is one doesn't show where a food comes so do want no ${SEAFOOD_LINE}`));
  const onRows = new Set(items.flatMap((it) => wordsIn(`${it.name} ${it.says ?? ""} ${it.pack ?? ""} ${it.state ?? ""}`)));
  const bare = (text) => text.toLowerCase().replace(/[^a-z0-9%./]+/g, " ").trim();
  const records = new Set(items.flatMap((it) => {
    const parts = [it.name, it.says, it.pack].filter(Boolean);
    return [[it.name, it.pack], parts, [it.name, it.says, it.state, it.pack], [it.name, it.state, it.pack], [it.name]].flatMap((row) => [bare(row.filter(Boolean).join(" ")), bare(row.filter(Boolean).join(" ").replace("Luncheon meat", "Spam"))]);
  }).map((text) => text.replace(/\.$/, "")));
  const KINDS = "white,jasmine,green,red,fresh,frozen,canned,raw,precooked,smoked,sliced,whole,low salt,less salt,25% less salt,reduced sodium,low fat,lowfat,fat free,96% fat-free,no added sugar,in water,in oil,light syrup,in juice,lite,natural,extra lean,ready to eat,value pack,organic,large,mini,boneless".split(",");
  const SHAPES = ["X no A or B", "X, not A or B", "X no A and no B", "X, no A, no B"];
  const OTHERS = ["A X", "X, A only", "X, 2 cs A lobster", "X, no A lobster", "everything except A X", "A X but no B", "lobster not A or B, X"];
  let at = 0;
  for (const it of items) for (const food of [it.names[0], /luncheon/.test(it.id) ? "spam" : it.names.at(-1)]) for (let i = 0; i < 3; i += 1) {
    const [a, b] = [KINDS[at % KINDS.length], KINDS[(at * 7 + 5) % KINDS.length]];
    const text = (i < 2 ? SHAPES[at % SHAPES.length] : OTHERS[at % OTHERS.length]).replace("X", food).replace("A", a).replace("B", b);
    at += 1;
    if (a === b) continue;
    const heard = hear(text);
    const said = [...(heard.kind === "foods" ? [] : [missed(heard)]), ...alsoAsked(heard)];
    for (const line of said) {
      if (/^The records (?:say|list) “/.test(line)) for (const [, quoted] of line.matchAll(/“([^”]+)”/g)) check(records.has(bare(quoted).replace(/\.$/, "")), `"${text}" quotes a record nobody has: ${line}`);
      const theirs = new Set(wordsIn(text));
      const odd = wordsIn(line).filter((word) => !ours.has(word) && !onRows.has(word) && !theirs.has(word));
      check(odd.length === 0, `"${text}" is answered with ${odd.join(", ")}: ${line}`);
    }
  }
  for (const text of ["spam no lite or low fat", "spam not low sodium", "spam no 25% less salt or lite", "luncheon meat no low salt or low fat"]) check(/ lite or 25% less salt, 24 per case\.”/.test(missed(hear(text))), `"${text}" says ${missed(hear(text))}`);
  check(missed(hear("US fish sticks")) === "Ask Pacific Produce to confirm the origin.", "US fish sticks isn't one to confirm");
}

for (const text of failed.slice(0, 600)) console.log(`✗ ${text}`);
console.log(`${count - failed.length} of ${count} right`);
process.exit(failed.length > 0 ? 1 : 0);
