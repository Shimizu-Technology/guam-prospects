// Runs every search in searches.ts against the list, the same way the page does.
//   node src/sites/luen-fung/searches.check.mjs          every search
//   node src/sites/luen-fung/searches.check.mjs "tapa"   shows the answer to one
import { build } from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(mkdtempSync(path.join(tmpdir(), "luen-fung-")), "search.mjs");
await build({
  stdin: {
    contents: `export { findLines } from "./find"; export { wordsFor } from "./sort"; export { SEARCHES } from "./searches"; export { default as catalog } from "./catalog.json";`,
    resolveDir: here,
    loader: "ts",
  },
  bundle: true,
  format: "esm",
  outfile: file,
});
const { findLines, wordsFor, SEARCHES, catalog } = await import(pathToFileURL(file).href);
rmSync(path.dirname(file), { recursive: true });
const all = catalog.items.map((item) => {
  const words = wordsFor(item);
  return { ...item, places: words.length ? words : ["rest"] };
});
const row = (l) => `${l.description} | ${l.brand} | ${l.packSize} | ${l.itemNumber}`;
const CLOSE = "Not the same, but close";

const asked = process.argv.slice(2);
if (asked.length > 0) {
  for (const typed of asked) {
    const { found, says, asides, tries } = findLines(all, typed);
    console.log(`\n${typed}\n  ${says}${tries.length ? `  (or: ${tries.join(", ")})` : ""}`);
    for (const l of found.slice(0, 5)) console.log(`    ${row(l)}`);
    for (const a of asides) console.log(`  ${a.title} (${a.lines.length})\n    ${a.lines.slice(0, 3).map(row).join("\n    ")}`);
  }
  process.exit(0);
}

const wrong = [];
for (const [typed, first, more = {}] of SEARCHES) {
  const { found, says, asides } = findLines(all, typed);
  const close = asides.find((a) => a.title === CLOSE);
  const others = asides.filter((a) => a !== close && a.title.startsWith("With "));
  const why = [];
  if (first && !(found[0] && first.test(row(found[0])))) why.push(`first is ${found[0] ? row(found[0]) : "nothing"}`);
  if (!first && found.length > 0) why.push(`should find nothing, found ${found.length}: ${row(found[0])}`);
  if (more.n !== undefined && found.length !== more.n) why.push(`${found.length} lines, not ${more.n}`);
  const odd = more.every && found.find((l) => !more.every.test(l.description) && !more.every.test(row(l)));
  if (odd) why.push(`has ${row(odd)}`);
  if (!(more.says ?? (first ? /^[\d,]+ items? for “/ : /^Nothing on the list for “/)).test(says)) why.push(`says "${says}"`);
  if (more.close ? !(close && more.close.test(row(close.lines[0]))) : !first && close)
    why.push(`close: ${close ? row(close.lines[0]) : "none"}`);
  if (!first && others.length > 0 && !(more.named && others.every((a) => a.lines.every((l) => more.named.test(row(l))))))
    why.push(`also: ${others[0].title}, ${row(others[0].lines[0])}`);
  if (why.length > 0) wrong.push(`${typed}\n    ${why.join("\n    ")}`);
}
const twice = SEARCHES.map(([t]) => t).filter((t, i, list) => list.indexOf(t) !== i);
if (twice.length > 0) wrong.push(`Written twice: ${twice.join(", ")}`);
console.log(wrong.length > 0 ? `${wrong.join("\n")}\n` : "", `${SEARCHES.length - wrong.length} of ${SEARCHES.length} searches right.`);
process.exit(wrong.length > 0 ? 1 : 0);
