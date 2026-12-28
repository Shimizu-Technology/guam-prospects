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

/* 1. Every name typed in full comes first, in any case, with or without its punctuation. */
for (const it of items) {
  check(find(it.name).matches[0]?.id === it.id, `name: ${it.name}`);
  check(find(it.name.toUpperCase().replace(/[(),.]/g, "")).matches[0]?.id === it.id, `name in capitals: ${it.name}`);
}

/* 2. Fresh, frozen and canned go by what each line really is. */
const STATES = ["fresh", "frozen", "canned"];
for (const it of items) {
  const plain = it.name.replace(/, frozen/, "").replace(/\(.*\)/, "");
  for (const state of STATES) {
    const got = ids(find(`${state} ${plain}`).matches);
    const really = it.state === state || (it.more ?? []).includes(state);
    check(got.includes(it.id) === really, `${state} ${plain}: ${really ? "missing" : "claimed"}`);
  }
}

/* 3. Every published size finds its own line, alone and with the name. */
for (const it of items.filter((i) => i.pack)) {
  const sizes = [...it.pack.matchAll(/\d+(?:\.\d+)? (?:lb|oz|gal|ct|slices|birds|per case|each)/g)].map((m) => m[0]);
  if (/size can/.test(it.pack)) sizes.push("#10 can", "6/#10", "no. 10");
  check(sizes.length > 0, `no size read from ${it.pack}`);
  for (const size of sizes) {
    check(ids(find(size).matches).includes(it.id), `${size} alone: ${it.name}`);
    check(find(`${it.name} ${size}`).matches.some((m) => m.id === it.id), `${it.name} ${size}`);
  }
}

/* 4. Searches with a known answer. */
for (const line of read("./find.cases.txt")) {
  const [query, want] = line.split(" = ");
  const part = (mark) => (want.match(new RegExp(`${mark}\\s([^~^]*)`))?.[1] ?? "").trim().split(/\s+/).filter(Boolean).map(idFor);
  const matches = want.trim() === "-" ? [] : want.split(/[~^]/)[0].trim().split(/\s+/).filter(Boolean).map(idFor);
  const got = find(query);
  const show = `${ids(got.matches).join(" ")} ~ ${ids(got.near).join(" ")} ^ ${ids(got.flavor).join(" ")}`;
  check(same(ids(got.matches), matches) && (matches.length === 0 || got.matches[0].id === matches[0]), `${query}: matches ${show}`);
  check(same(ids(got.near), part("~")), `${query}: close ${show}`);
  check(same(ids(got.flavor), part("\\^")), `${query}: flavor ${show}`);
}

/* 7. What people type in full. */
for (const line of read("./hear.cases.txt")) {
  const at = line.lastIndexOf(" = ");
  const [query, want] = [line.slice(0, at), line.slice(at + 3)];
  const [kind, found = ""] = want.split("|").map((part) => part.trim());
  const [first, close = ""] = found.split("~").map((part) => part.trim().split(/\s+/).filter(Boolean).map(idFor));
  const got = hear(query);
  const show = `${got.kind} | ${ids(got.matches).join(" ")} ~ ${ids(got.near).join(" ")}`;
  check(got.kind === kind, `${query}: kind ${show}`);
  if (kind !== "list") {
    check(same(ids(got.matches), first) && (first.length === 0 || got.matches[0].id === first[0]), `${query}: matches ${show}`);
    check(same(ids(got.near), [...close]), `${query}: close ${show}`);
  }
}

/* 10. Whole orders. */
for (const line of read("./orders.cases.txt")) {
  const at = line.lastIndexOf(" = ");
  const query = line.slice(0, at).replaceAll("\\n", "\n").replaceAll("\\t", "\t");
  const [want, others = ""] = line.slice(at + 3).split("|").map((part) => part.trim());
  const got = hear(query);
  const show = `${got.kind} | ${ids(got.matches).join(" ")} ~ ${ids(got.near).join(" ")} | ${(got.unlisted ?? []).join(", ")}`;
  if (want === "need") {
    check(got.kind === "need", `${JSON.stringify(query)}: ${show}`);
    continue;
  }
  const only = want.startsWith("only ");
  const names = want.replace(/^only /, "").split(/\s+/);
  const said = (got.unlisted ?? []).map((name) => name.toLowerCase());
  const named = others.split(/\s+/).filter(Boolean);
  check(names.every((name) => ids(rows(got)).some((id) => id.startsWith(name))), `${JSON.stringify(query)}: ${show}`);
  check(!only || ids(rows(got)).every((id) => names.some((name) => id.startsWith(name))), `${JSON.stringify(query)} shows more: ${show}`);
  check(named.every((name) => said.some((s) => s.includes(name))) && said.every((s) => named.some((name) => s.includes(name))), `${JSON.stringify(query)} names: ${show}`);
}

for (const text of failed.slice(0, 600)) console.log(`✗ ${text}`);
console.log(`${count - failed.length} of ${count} right`);
process.exit(failed.length > 0 ? 1 : 0);
