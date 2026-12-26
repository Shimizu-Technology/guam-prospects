#!/usr/bin/env node
/**
 * Prints what the search shows, in the form find.cases.txt uses.
 *
 *   node src/sites/triple-j-five-star/tools/ask.mjs "two-bone tomahawk" "5 cases of fries"
 *   node src/sites/triple-j-five-star/tools/ask.mjs < searches.txt
 */
import fs from "node:fs";
import { load } from "./load.mjs";
import { shows } from "./shows.mjs";

const { answer, done } = await load();
const asked = process.argv.length > 2 ? process.argv.slice(2) : fs.readFileSync(0, "utf8").split("\n").filter(Boolean);
for (const q of asked) console.log(`${q} | ${shows(answer(q))}`);
await done();
