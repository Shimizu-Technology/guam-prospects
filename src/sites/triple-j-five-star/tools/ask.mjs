#!/usr/bin/env node
/** Prints what the search shows and what the message says for anything given: node tools/ask.mjs "two-bone tomahawk" */
import { load } from "./load.mjs";
const { answer, done } = await load();
for (const q of process.argv.slice(2)) console.log(answer(q));
await done();
