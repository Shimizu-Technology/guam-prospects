/**
 * Checks what the search on /american-bakery/bread says. Run it with `npm run test:american-bakery`.
 *
 * `search.cases.txt` holds the expected answer for each search, one block each:
 *   » what is typed
 *   line the page says
 *   = matches          (every one, in order)
 *   ? question         (the message the main button starts with)
 *   ~ [heading] near   (every one, in order)
 *   r question         (the message a tapped match starts with, when it isn't the usual one)
 * The rules below it cover every bread by name, and every diet word.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const bundle = await build({
  stdin: { contents: `export { find } from "./search"; export { BREADS } from "./data";`, resolveDir: here, loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const { find, BREADS } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);

const names = (list) => list.map((b) => b.name).join(" | ");
const describe = (typed) => {
  const f = find(typed);
  return [
    `» ${typed}`,
    f.line,
    f.breads.length && `= ${names(f.breads)}`,
    f.ask && `? ${f.ask.question}`,
    f.closest.length && `~ [${f.heading}] ${names(f.closest)}`,
    f.rowQuestion && `r ${f.rowQuestion}`,
  ]
    .filter(Boolean)
    .join("\n");
};

if (process.argv[2] === "--show") {
  writeFileSync(1, `${process.argv.slice(3).map(describe).join("\n\n")}\n`);
  process.exit(0);
}

let count = 0;
const wrong = [];
const check = (typed, ok, why) => {
  count += 1;
  if (!ok) wrong.push(`${why}\n${describe(typed)}`);
};

/* Every search written down. */
for (const block of readFileSync(join(here, "search.cases.txt"), "utf8").trim().split(/\n{2,}/)) {
  const typed = block.split("\n")[0].slice(2);
  check(typed, describe(typed) === block.trim(), `Expected:\n${block}\nGot:`);
}

/* Every bread, by its own name, comes first and counts as a match. */
for (const b of BREADS) {
  for (const typed of [b.name, b.name.toLowerCase().replace(/,/g, "")]) {
    const f = find(typed);
    // "Pullman" and "Texas Toast" are each two loaves. The regular one is listed first.
    const first = f.breads[0]?.name.replace(/, Regular$/, "") === b.name || f.breads[0]?.name === b.name;
    check(typed, first && f.breads.includes(b) && !f.ask && / match(es)? “/.test(f.line), `“${b.name}” should come first:`);
  }
}

/* A diet word never shows a match, and always stays in the message. */
const DIET = ["halal", "kosher", "vegan", "vegetarian", "gluten free", "gluten-free", "dairy free", "egg free", "nut free", "sesame free", "sugar free"];
for (const need of DIET) {
  for (const typed of [need, `${need} bread`, `${need} sandwich bread`, `${need} hamburger buns`, `${need} pan de sal`, `pullman ${need}`, `do you have ${need} rolls?`]) {
    const f = find(typed);
    check(typed, f.breads.length === 0 && f.closest.length === 0 && f.line === "We can’t tell from here. Ask us." && f.ask?.question.toLowerCase().includes(need), `No match, and the message keeps “${need}”:`);
  }
}

if (wrong.length) {
  console.error(`${wrong.join("\n\n")}\n\n${wrong.length} of ${count} searches are wrong.`);
  process.exit(1);
}
console.log(`All ${count} searches say the right thing.`);
