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
const { find, hear } = makeFinder(items);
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
/** Everything the buyer sees printed about one line. */
const rowText = (it) => `${it.name} ${it.says ?? ""} ${it.pack ?? ""}`;

/* 16. A sentence that isn't a plain search or order shows no row until they ask. These are ours and every one the kit keeps. */
const kitCheck = fs.readFileSync(new URL("../../../../scripts/plain-check.mjs", import.meta.url), "utf8");
const NOT_PLAIN = Function(`return ${/NOT_PLAIN = (\[[\s\S]*?\n\]);/.exec(kitCheck)[1]}`)();
for (const wording of [...read("./unsure.cases.txt"), ...NOT_PLAIN]) {
  for (const name of ["bananas", "celery", "bacon", "tuna", "macaroni", "popcorn"]) {
    for (const text of [wording.replaceAll("X", name), `2 cs tomatoes, ${wording.replaceAll("X", name)}`]) {
      const got = hear(text);
      check(got.unsure || !rows(got).some((it) => it.name.toLowerCase().includes(name.replace(/s$/, ""))), `"${text}" offers ${name}`);
    }
  }
}
for (const line of read("./plain.cases.txt")) {
  const got = hear(line.replaceAll("\\n", "\n"));
  check(got.kind === "foods" && !got.unsure, `"${line}" waits on ${got.unsure ?? got.kind}`);
  // Nothing on the list is ever said not to be on it.
  for (const name of got.unlisted ?? []) check(!hear(name).exact?.length, `"${line}" says ${name} isn't on the list`);
}
// A food nobody here knows is still named, and a word about the party isn't.
check(hear("2 cs bacon, kangkong").unlisted?.join() === "kangkong", "kangkong isn't named");
check(!hear("2 cs bacon, 1 cs celery for the tournament, maybe").unlisted?.length, "a tournament is named as a food");
/* It stays quiet on plain ones: under 2 in 100. */
const plainOnes = ["./hear.cases.txt", "./orders.cases.txt", "./find.cases.txt"].flatMap((file) => read(file).map((line) => [line.slice(0, line.lastIndexOf(" = ")).replaceAll("\\n", "\n").replaceAll("\\t", "\t"), line]).filter(([, line]) => !/= (?:need|none|question|list)/.test(line)).map(([query]) => query)).map((query) => [query, hear(query)]).filter(([, got]) => got.kind === "foods");
const loud = plainOnes.filter(([, got]) => got.unsure);
check(loud.length / plainOnes.length < 0.02, `${loud.length} of ${plainOnes.length} plain searches wait: ${loud.map(([query]) => query).join(" | ")}`);

for (const text of failed.slice(0, 80)) console.log(`✗ ${text}`);
console.log(`${count - failed.length} of ${count} right`);
process.exit(failed.length > 0 ? 1 : 0);
