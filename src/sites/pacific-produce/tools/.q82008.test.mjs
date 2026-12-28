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
import { makeFinder } from "../find.ts";

const items = JSON.parse(fs.readFileSync(new URL("../items.json", import.meta.url), "utf8"));
const read = (name) => fs.readFileSync(new URL(name, import.meta.url), "utf8").split("\n").filter((line) => line.trim() && !line.startsWith("//"));
const { find, hear, namesAnother } = makeFinder(items);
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

/* 52. A list headed "Not this week:" or "Removed:" is never shown, on one line or under it, and a trait refused at the end covers every food. */
{
  const HEADS = ["not this week", "not today", "86 list", "86", "cancelled items", "canceled", "removed", "returns", "out", "banned items", "out of stock"];
  for (const [i, it] of items.entries()) {
    const name = it.names[0];
    const other = items[(i + 31) % items.length];
    const theirs = [...hear(name).matches, ...hear(name).near];
    for (const head of HEADS) for (const text of [`${head}: ${name}`, `${head}: 2 cs ${name}, ${other.names[0]}`, `${head}:\n${name}\n${other.names[0]}`]) check(!drawn(hear(text)).length, `${JSON.stringify(text)} shows ${ids(drawn(hear(text)))}`);
    const want = theirs.some((row) => /carrot/i.test(row.name)) || /carrot|vegetable/.test(name) ? "raisins" : "carrots";
    // "No sugar" may be a diet, so it stays with a person.
    if (theirs.some((row) => hear(want).matches.includes(row)) || /sugar/.test(name)) continue;
    for (const text of [`not this week: ${name}. need ${want}`, `Removed:\n${name}\n\nThis week:\n${want}`]) {
      const seen = drawn(hear(text));
      check(!seen.some((row) => theirs.includes(row)) && hear(want).matches.every((row) => seen.includes(row)), `${JSON.stringify(text)} shows ${ids(seen)}`);
    }
  }
  const FRESH = ["carrots", "broccoli", "celery", "bananas", "tomatoes", "pears", "green cabbage"];
  for (const [i, A] of FRESH.entries()) for (const state of ["frozen", "canned"]) for (const text of ["A, B and C all non W", "A, B, C, everything non W", "A and B both without W", "A, B (no W)", "A, B and C, all not W"]) {
    const said = text.replace("A", A).replace("B", FRESH[(i + 1) % 7]).replace(/C(?=[ ,])/, FRESH[(i + 3) % 7]).replace("W", state);
    const seen = drawn(hear(said));
    check(seen.length > 0 && seen.every((row) => row.state !== state), `${JSON.stringify(said)} shows ${ids(seen)}`);
  }
}

/* 53. One food swapped in for another, all ways round, with amounts and a third food. "Why is there no X" wants it. "No X, just X" by another name lists nothing. */
{
  const NAMES = "bacon,romaine,celery,bananas,macaroni,popcorn,carrots,potatoes,kiwi,pears,cauliflower,green cabbage,chicken thighs,turkey roll,cornstarch,grapes,orange juice,tomato puree,chili with beans,raisins".split(",");
  const own = new Map(NAMES.map((name) => [name, ids(rows(hear(name)))]));
  const apart = (a, b) => !own.get(a).some((id) => own.get(b).includes(id)) && !a.split(" ").some((w) => b.split(" ").includes(w));
  const SWAPS = ["swap B in for the A", "swap in B for A", "sub in B for A", "switch B in for A", "substitute A with B", "sub A with B", "swap A for B", "replace A with B", "not A but B"];
  const FORMS = [
    ...SWAPS.flatMap((form) => [[form, "B", "A"], [`${form} please`, "B", "A"], [`2 cs C, ${form}`, "BC", "A"], [`${form}, 2 cs C`, "BC", "A"]]),
    ...["swap 2 cs B in for the A", "substitute 2 cs A with 2 cs B", "sub 2 cs A with 3 cs B", "substitute B for A", "2 cs A, scratch the A, get B instead", "already have A. looking for B", "A is a no this week, 3 cs B", "returning 2 cs A, need B"].map((form) => [form, "B", "A"]),
    ...["why is there no B", "how come no B", "you have no B?", "you don't have any B?"].map((form) => [form, "B", ""]),
    ...["86 list: A, B", "86 list: lobster, B"].map((form) => [form, "", "AB"]),
    ...["2 cs A, 3 cs B, no fries", "2 cs A and B, skip the fries", "2 cs A, 3 cs B, no milk this week", "need sum A n B 4 da weekend"].map((form) => [form, "AB", ""]),
  ];
  for (const [form, wanted, refused] of FORMS)
    for (const [i, A] of NAMES.entries()) {
      const [B, C] = [NAMES[(i + 3) % NAMES.length], NAMES[(i + 11) % NAMES.length]];
      if (!apart(A, B) || !apart(A, C) || !apart(B, C)) continue;
      const food = { A, B, C };
      const text = form.replace(/\b[ABC]\b/g, (letter) => food[letter]);
      const got = hear(text);
      const seen = ids(rows(got));
      for (const letter of wanted) check(got.kind === "foods" && !got.unsure && own.get(food[letter]).some((id) => seen.includes(id)), `${JSON.stringify(text)} loses ${food[letter]}: ${got.kind}`);
      for (const letter of refused) check(!own.get(food[letter]).some((id) => seen.includes(id)), `${JSON.stringify(text)} shows ${food[letter]}`);
    }
  // Two of our own words for the same rows, unless the second says which kind.
  for (const it of items) for (const a of it.names) for (const b of it.names) {
    if (a === b || a.split(" ").every((w) => b.includes(w.replace(/s$/, "")))) continue;
    const [first, second] = [ids(hear(a).matches), ids(hear(b).matches)];
    if (first.length === 0 || first.join() !== second.join()) continue;
    const got = hear(`no ${a}, just ${b}`);
    check(rows(got).length === 0 && !got.leftOut?.length, `"no ${a}, just ${b}" shows ${ids(rows(got))}`);
  }
}

for (const text of failed.slice(0, 600)) console.log(`✗ ${text}`);
console.log(`${count - failed.length} of ${count} right`);
process.exit(failed.length > 0 ? 1 : 0);
