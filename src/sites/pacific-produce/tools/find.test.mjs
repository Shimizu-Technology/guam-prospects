/**
 * Checks what the food list answers. Run it from anywhere:
 *   node src/sites/pacific-produce/tools/find.test.mjs
 *
 * Each line reads: search = lines that match ~ close ones ^ flavor only. The first match has to come first.
 * An id can be cut short as long as it's still one item. "-" means nothing at all.
 */
import fs from "node:fs";
import { makeFinder } from "../find.ts";

const items = JSON.parse(fs.readFileSync(new URL("../items.json", import.meta.url), "utf8"));
const { find, adds } = makeFinder(items);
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
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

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
const CASES = fs.readFileSync(new URL("./find.cases.txt", import.meta.url), "utf8");
for (const line of CASES.split("\n")) {
  if (!line.trim() || line.startsWith("//")) continue;
  const [query, want] = line.split(" = ");
  const part = (mark) => (want.match(new RegExp(`${mark}\\s([^~^]*)`))?.[1] ?? "").trim().split(/\s+/).filter(Boolean).map(idFor);
  const matches = want.trim() === "-" ? [] : want.split(/[~^]/)[0].trim().split(/\s+/).filter(Boolean).map(idFor);
  const got = find(query);
  const show = `${ids(got.matches).join(" ")} ~ ${ids(got.near).join(" ")} ^ ${ids(got.flavor).join(" ")}`;
  check(same(ids(got.matches), matches) && (matches.length === 0 || got.matches[0].id === matches[0]), `${query}: matches ${show}`);
  check(same(ids(got.near), part("~")), `${query}: close ${show}`);
  check(same(ids(got.flavor), part("\\^")), `${query}: flavor ${show}`);
}

/* 5. What the message carries. */
const by = (short) => items.find((it) => it.id === idFor(short));
check(find("18 lb turkey").confirm[0]?.id === idFor("whole-turkey"), "18 lb turkey asks to confirm");
check(find("16 to 20 lb turkey").confirm.length === 0, "the published range needs no confirming");
check(find("sliced ham").unsaid.includes("sliced"), "sliced ham says what isn't listed");
check(adds("ham", by("pullman")) === false, "ham adds nothing to Pullman ham");
check(adds("baken", by("bacon")) === false, "a slip of the keyboard isn't carried");
check(adds("10 lb ham", by("pullman")) === true, "a size is carried");
check(adds("spam", by("luncheon")) === true, "another name is carried");
check(find("").matches.length === items.length && find("  ").matches.length === items.length, "an empty search is the whole list");

for (const text of failed) console.log(`✗ ${text}`);
console.log(`${count - failed.length} of ${count} right`);
process.exit(failed.length > 0 ? 1 : 0);
