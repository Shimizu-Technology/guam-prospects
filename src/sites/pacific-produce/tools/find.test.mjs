/**
 * Checks what the food list answers. Run it from anywhere:
 *   node src/sites/pacific-produce/tools/find.test.mjs
 *
 * Each line reads: search = lines that match ~ close ones ^ flavor only. The first match has to come first.
 * An id can be cut short as long as it's still one item. "-" means nothing at all.
 *
 * hear.cases.txt holds what people type in full. Each line reads: search = kind | first matches ~ close ones | food
 * kind is foods, list, need, question or blank. "only frozen" after the kind is the state the list has.
 */
import fs from "node:fs";
import { makeFinder } from "../find.ts";

const items = JSON.parse(fs.readFileSync(new URL("../items.json", import.meta.url), "utf8"));
const { find, adds, hear } = makeFinder(items);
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

/* 5. Everything printed on a line, and everything a kitchen calls it, finds that line from the page's own search box. */
const SMALL = new Set("a an and or of to in per with for case cases size sized each lb oz ct gal inch count can box sack package pack packs up on the".split(" "));
const lines = (heard) => ids([...heard.matches, ...heard.near, ...heard.flavor, ...(heard.also ?? [])]);
for (const it of items) {
  for (const name of [it.name, ...it.names]) {
    for (const text of [name, name.length > 2 ? `${name}s` : name, `do you have ${name}?`, `how much is a case of ${name}`, `need 5 cases of ${name} by Friday`, `${name} please`]) {
      const got = hear(text);
      check(got.kind === "foods" && ids(got.matches).includes(it.id), `"${text}" doesn't find ${it.name}`);
      if (name === it.name) check(got.matches[0]?.id === it.id, `"${text}" doesn't put ${it.name} first`);
      check(!/^(do|how|need)/.test(text) || got.sentence === text, `"${text}" isn't carried as typed`);
    }
  }
  const printed = `${it.name} ${it.pack ?? ""}`.toLowerCase().replace(/[^a-zé% -]/g, " ").split(/[\s-]+/).filter((w) => w.length > 2 && !SMALL.has(w));
  for (const word of printed) if (!["salt", "water", "eat"].includes(word)) check(lines(hear(word)).includes(it.id), `the printed word "${word}" doesn't find ${it.name}`);
  if (it.pack) {
    check(ids(hear(it.pack).matches).includes(it.id), `the printed size "${it.pack}" doesn't find ${it.name}`);
    check(hear(`${it.name} ${it.pack}`).matches[0]?.id === it.id, `"${it.name} ${it.pack}" isn't first`);
  }
}

/* 6. Diet words never bring up a food, whatever comes with them. */
const DIETS = ["gluten free", "gluten-free", "sugar free", "dairy free", "nut free", "peanut-free", "vegan", "vegetarian", "halal", "kosher", "organic", "keto", "fat free"];
for (const diet of DIETS) {
  check(hear(diet).kind === "need" && lines(hear(diet)).length === 0, `${diet} offers a food`);
  for (const it of items) {
    const got = hear(`${diet} ${it.names[0]}`);
    check(got.kind === "need" && lines(got).length === 0 && got.question.includes(diet), `${diet} ${it.names[0]} offers a food`);
  }
}

/* 7. What people type in full. */
for (const line of fs.readFileSync(new URL("./hear.cases.txt", import.meta.url), "utf8").split("\n")) {
  if (!line.trim() || line.startsWith("//")) continue;
  const [query, want] = line.split(" = ");
  const [kinds, rows = "", food] = want.split("|").map((part) => part.trim());
  const [kind, ...only] = kinds.split(" ");
  const [first, close = ""] = rows.split("~").map((part) => part.trim().split(/\s+/).filter(Boolean).map(idFor));
  const got = hear(query);
  const show = `${got.kind}${got.only ? ` only ${got.only}` : ""} | ${ids(got.matches).join(" ")} ~ ${ids(got.near).join(" ")} | ${got.food}`;
  check(got.kind === kind, `${query}: kind ${show}`);
  check((got.only ?? "") === only.slice(1).join(" "), `${query}: only ${show}`);
  if (kind !== "list") {
    check(same(ids(got.matches), first), `${query}: matches ${show}`);
    check(same(ids(got.near), [...close]), `${query}: close ${show}`);
  }
  if (food !== undefined) check(got.food === food && got.sentence === query && got.question === query, `${query}: food or sentence ${show}`);
}

/* 8. What the message carries. */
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
