/** node src/sites/foremost/tests/show.mjs "skim milk" "do you have sprite"   (or a file of searches, one a line) */
import { existsSync, readFileSync } from "node:fs";
import { answer, done } from "./load.mjs";
const typed = process.argv.slice(2).flatMap((a) => (existsSync(a) ? readFileSync(a, "utf8").split("\n").filter(Boolean) : [a]));
for (const search of typed) {
  const g = answer(search);
  console.log([g.search, `${g.kind} ${g.count}+${g.close}`, g.first ?? "-", g.places && `@${g.places}`, g.title, g.amount && `x ${g.amount}`, g.question === g.search ? "AS TYPED" : g.question, g.to.replaceAll("Foremost Foods", "FF"), g.say?.slice(0, 60)].filter(Boolean).join(" | "));
}
await done(0);
