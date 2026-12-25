/*
 * What each search should find and say, checked against searches.txt.
 *   node src/sites/cosmos/tests/searches.mjs            check every line
 *   node src/sites/cosmos/tests/searches.mjs "a,b,c"    print the answer for new searches
 * Each line: typed | kind | brands left standing | older names | the message's lines
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const { outputFiles } = await build({
  stdin: { contents: 'export { find } from "../find"; export { mainAsk } from "../ask";', resolveDir: here("."), loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  banner: { js: 'import { createRequire } from "node:module"; const require = createRequire("file:///");' },
});
const { find, mainAsk } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`);

function answer(typed) {
  const found = find(typed);
  const { about } = mainAsk(found, typed).question;
  const brands = found.kind === "all" ? "everything" : found.brands.map(({ name }) => name).join(", ");
  const older = found.older.length > 3 ? `${found.older.length} older` : found.older.join(", ");
  return [typed, found.kind + (found.read ? ` as ${found.read}` : ""), brands, older, about.map(([label, value]) => `${label}: ${value}`).join("; ")].join(" | ");
}

const asked = process.argv[2];
if (asked) {
  for (const typed of asked.split(",")) console.log(answer(typed.trim()));
} else {
  const lines = readFileSync(here("./searches.txt"), "utf8").split("\n").filter((line) => line && !line.startsWith("#"));
  const wrong = lines.filter((line) => answer(line.split(" | ")[0]) !== line);
  for (const line of wrong) console.error(`expected ${line}\n     got ${answer(line.split(" | ")[0])}\n`);
  console.log(`${lines.length - wrong.length} of ${lines.length} searches right`);
  if (wrong.length > 0) process.exitCode = 1;
}
