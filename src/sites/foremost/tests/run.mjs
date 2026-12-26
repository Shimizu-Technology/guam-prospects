/**
 * Runs every search in searches.json against the product search and the inquiry it leads to.
 *   node src/sites/foremost/tests/run.mjs              check them all
 *   node src/sites/foremost/tests/run.mjs "skim milk"  show what one search gives
 */
import { readFileSync } from "node:fs";
import { createServer } from "vite";

const root = new URL("../../../../", import.meta.url).pathname;
const server = await createServer({ root, configFile: false, appType: "custom", logLevel: "error", server: { middlewareMode: true, watch: null, hmr: false }, optimizeDeps: { noDiscovery: true, include: [] } });
const { searchProducts } = await server.ssrLoadModule("/src/sites/foremost/find.ts");
const { sheetFor } = await server.ssrLoadModule("/src/sites/foremost/sheet.ts");

/** What the page says, its first row, and the inquiry a tap on that row (or on "Ask about") starts. */
function answer(search) {
  const { items, near, rival, flavor, say } = searchProducts(search, null);
  const kind = items.length === 0 ? "none" : rival ? "other brand" : flavor ? "flavor" : say ? "not listed" : near ? "close" : "match";
  const first = items[0]?.id ?? null;
  const sheet = sheetFor(first ?? `find:${search}`, undefined, search);
  const about = Object.fromEntries(sheet.about);
  return { search, kind, count: items.length, first, lookingFor: about["Looking for"] ?? null, question: sheet.question, to: sheet.contact.label };
}

const typed = process.argv.slice(2);
let failed = 0;
if (typed.length > 0) typed.forEach((search) => console.log(JSON.stringify(answer(search))));
else {
  const cases = JSON.parse(readFileSync(new URL("searches.json", import.meta.url), "utf8"));
  for (const want of cases) {
    const got = answer(want.search);
    const wrong = Object.keys(want).filter((key) => want[key] !== got[key]);
    if (wrong.length > 0) {
      failed += 1;
      console.log(`✗ ${want.search}: ${wrong.map((key) => `${key} is ${JSON.stringify(got[key])}, not ${JSON.stringify(want[key])}`).join("; ")}`);
    }
  }
  console.log(`${cases.length - failed} of ${cases.length} searches right`);
}
await server.close();
process.exit(failed > 0 ? 1 : 0);
