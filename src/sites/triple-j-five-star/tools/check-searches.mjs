#!/usr/bin/env node
/**
 * Runs every search in find.cases.txt and compares what shows, and the message it would send.
 *
 *   node src/sites/triple-j-five-star/tools/check-searches.mjs
 *
 * Each line is: what was typed | what shows | the message for the first result, or for their own words.
 * "=" is a match, "+" a name to ask about, "cook" a cut for their dish, "near" is not the same but close,
 * and "none" says why: absent, rival, service or lost.
 */
import fs from "node:fs";
import path from "node:path";
import { load } from "./load.mjs";

const { answer, questionFor, done } = await load();
const file = path.resolve(import.meta.dirname, "../find.cases.txt");
const cases = fs.readFileSync(file, "utf8").split("\n").filter((line) => line && !line.startsWith("#"));
export const shows = (a) => [a.match && `= ${a.match}`, a.ask && `+ ${a.ask}`, a.why && `none ${a.why}`, a.cook && `cook ${a.cook}`, a.close && `near ${a.close}`, a.diet && `need ${a.diet}`, a.island && `on ${a.island}`].filter(Boolean).join("; ");

let failed = 0;
const fail = (query, what, wanted, got) => {
  failed += 1;
  console.log(`✗ ${query}: ${what}\n    wanted ${wanted}\n    got    ${got}`);
};
for (const line of cases) {
  const [query, wanted, message] = line.split(" | ");
  const a = answer(query);
  if (shows(a) !== wanted) fail(query, "shows", wanted, shows(a));
  if (a.message !== message) fail(query, "message", message, a.message);
  // Whatever they pick, the island stays out of the question and nothing half-built gets through.
  const ids = [a.match, a.ask, a.cook, a.close].filter(Boolean).join(" ").split(" ").filter(Boolean);
  for (const text of [a.theirs, ...ids.map((id) => a.pick(id).question), questionFor(a.about ?? "")]) {
    if (!text || /Guam|Saipan|undefined|null|\s,|\s\?|\s\s|, ,|\?\?/.test(text)) fail(query, "message reads wrong", "a clean sentence with no island", text);
  }
}
console.log(`${cases.length} searches, ${failed} ${failed === 1 ? "problem" : "problems"}`);
await done();
process.exit(failed > 0 ? 1 : 0);
