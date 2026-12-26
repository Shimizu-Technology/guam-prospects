// Run: node --test src/sites/pacific-grocers/requests.test.mjs
// requests.json holds what a buyer types, what the tag should answer, and the message each office should get.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { answerTo, requestIn, sameAnswer, wordsFor } from "./answer.ts";
import { askAsTyped, askFor, messageFor, spokenLine } from "./ask.ts";
import { PUBLISHED_ITEMS } from "./data.ts";

const groups = JSON.parse(fs.readFileSync(new URL("./requests.json", import.meta.url), "utf8"));
const all = Object.values(groups).flat();

export function result(typed) {
  const answer = answerTo(typed, true);
  const draft = askFor(typed);
  const said = wordsFor(answer);
  return {
    typed,
    answer: answer.kind,
    items: "items" in answer ? answer.items.map((item) => item.id) : [],
    tag: `${said.lead} ${said.more}`.trim(),
    guam: draft.question ? messageFor("Guam", draft.about, draft.question, "") : "",
    saipan: draft.question ? spokenLine(draft.question) : "",
  };
}

for (const [name, requests] of Object.entries(groups)) {
  test(`${name} (${requests.length})`, () => {
    for (const expected of requests) assert.deepEqual(result(expected.typed), expected, expected.typed);
  });
}

test("the message to both offices keeps every word and number they typed", () => {
  for (const { typed, answer, guam, saipan } of all) {
    const { wanted, whole } = requestIn(typed);
    if (!whole) assert.ok(guam.includes(`Looking for: ${wanted}`), typed);
    if (answer !== "found") for (const message of [guam, saipan]) assert.ok(message.toLowerCase().includes((whole ? typed.replace(/[\s?]+$/, "") : wanted).toLowerCase()), typed);
    for (const number of typed.match(/\d+(?:\.\d+)?/g) ?? []) assert.ok(guam.includes(number), `${typed}: ${number}`);
  }
});

test("nothing they didn't type: no pack, no size of ours in place of theirs, no doubled question", () => {
  for (const { typed, answer, tag, guam } of all) {
    if (!/pa?c?k/i.test(typed) && answer !== "found") assert.ok(!/ask about an? \d+-pack/i.test(tag), typed);
    if (answer === "related") assert.ok(!guam.includes("Unit:"), typed);
    assert.ok(!/do you (?:carry|have) (?:do|how|what|can|is)\b/i.test(guam) && !/\?[,?]/.test(guam), guam);
    assert.ok(!/haven’t featured|isn’t one of|don’t carry/i.test(tag), tag);
  }
});

test("pressing Ask under an item takes the size they wrote along", () => {
  const clorox = PUBLISHED_ITEMS.find((item) => item.brand === "Clorox");
  assert.equal(askFor("Clorox 1 gallon", clorox).question, "Do you carry Clorox 1 gallon? I saw the 24 fl oz bottle on your site.");
  assert.deepEqual(askAsTyped("rice 50 lb"), { about: [["Looking for", "rice 50 lb"]], question: "Do you carry rice 50 lb, and how is it packed?" });
  assert.deepEqual(askFor("  "), { about: [] });
});

test("while they're still writing, the shelf waits", () => {
  for (const typed of ["", "t", "tr", "do you have", "need", "toilet", "fruit", "wat", "water", "pot", "vienna sausages 24", "vienna sausages 24 pa", "treet 5", "clorox 1 gal", "case of", "beef st"]) {
    const { kind } = answerTo(typed);
    assert.ok(kind === "writing" || (typed === "clorox 1 gal" && kind === "related"), `${typed}: ${kind}`);
  }
  assert.ok(sameAnswer(answerTo("beef stew"), answerTo("beef stew ")));
});
