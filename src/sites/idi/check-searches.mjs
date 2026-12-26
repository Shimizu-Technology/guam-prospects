/** Runs every search in searches.txt and checks the matches, the near misses, where it points, and the message. `node src/sites/idi/check-searches.mjs [file]` */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const { outputFiles } = await build({
  stdin: { contents: 'export * from "./find"; export * from "./asks"; export { BREADS, sheetById } from "./data";', resolveDir: here, loader: "ts" },
  bundle: true,
  format: "esm",
  write: false,
});
const { find, askBread, askLoaf, askSheet, askWord, BREADS, sheetById } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);

const lists = { none: [] };
const names = (text) =>
  text
    .split(";")
    .map((n) => n.trim())
    .filter(Boolean)
    .flatMap((n) => (n.startsWith("*") ? (lists[n.slice(1)] ?? [`no list ${n}`]) : [n]));
const same = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

let right = 0;
let total = 0;
for (const line of readFileSync(process.argv[2] ?? join(here, "searches.txt"), "utf8").split("\n")) {
  if (!line.trim() || line.startsWith("#")) continue;
  if (line.startsWith("* ")) {
    const [name, list] = line.slice(2).split("=");
    lists[name.trim()] = names(list);
    continue;
  }
  const [typed, match = "", close = "", where = ""] = line.split("|").map((s) => s.trim());
  const flavor = match.startsWith("in name:");
  const got = find(typed);
  const wrong = [];
  const items = got.items.map((b) => b.name);
  const near = got.near.map((b) => b.name);
  if (!same(items, names(match.replace("in name:", "")))) wrong.push(`matches: ${items.join("; ") || "none"}`);
  if (got.items.length > 0 && got.flavor !== flavor) wrong.push(`flavor: ${got.flavor}`);
  if (!same(near, names(close))) wrong.push(`close: ${near.join("; ") || "none"}`);
  if ((got.where ?? "") !== where) wrong.push(`points to: ${got.where ?? "sales"}`);
  // Whatever they press, the message keeps their words unless the item says it all.
  const asks = [
    ...got.near.map((b) => askBread(b, got.wanted)),
    ...(got.items.length === 0 || got.flavor ? [got.where === "bakery" ? askLoaf(got.wanted) : askWord(got.wanted), askSheet(sheetById(got.where === "bakery" ? "lechef" : (got.where ?? "produce")), got.wanted)] : []),
    ...(got.detail ? got.items.map((b) => askBread(b, got.wanted)) : []),
  ];
  if (asks.some((a) => !a.question.includes(got.wanted) || !/[.?]$/.test(a.question))) wrong.push("a message lost what was typed");
  total += 1;
  if (wrong.length === 0) right += 1;
  else console.log(`✗ ${typed}\n    ${wrong.join("\n    ")}`);
}
console.log(`${right} of ${total} searches right, over ${BREADS.length} items`);
if (right < total) process.exitCode = 1;
