// Run: node --test src/sites/mbi/find.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { CASES } from "./find.cases.mjs";
import { find } from "./find.ts";
import { askAbout, askFor, fullName } from "./message.ts";

const products = JSON.parse(fs.readFileSync(new URL("./products.json", import.meta.url), "utf8"));
const ids = (list) => list.map((p) => p.id).sort();
const lines = (ask) => [...ask.about.map(([label, value]) => `${label}: ${value}`), ask.question].join("\n");

test("every case names products that exist", () => {
  const known = new Set(products.map((p) => p.id));
  for (const [typed, found, like] of CASES) for (const id of [...found, ...like]) assert.ok(known.has(id), `${typed}: ${id}`);
  assert.ok(CASES.length >= 100, `${CASES.length} cases`);
  assert.equal(new Set(CASES.map(([typed]) => typed)).size, CASES.length);
});

for (const [typed, found, like, question, carries, respelled] of CASES) {
  test(`“${typed}”`, () => {
    const got = find(products, typed);
    assert.deepEqual({ found: ids(got.items), like: ids(got.like) }, { found: [...found].sort(), like: [...like].sort() });
    assert.equal(got.respelled, respelled === "respelled");
    const first = got.items[0] ?? got.like[0];
    if (!first) {
      assert.equal(lines(askFor(typed)), `Looking for: ${typed}\nDo you carry this, or something close to it?`);
      return;
    }
    const message = lines(askAbout(first, got));
    assert.ok(message.includes(`${got.items[0] ? "Product" : "Closest listed"}: ${fullName(first)}`), message);
    assert.ok(message.endsWith(question), message);
    assert.equal(message.startsWith(`Looking for: ${typed}\n`), carries, message);
  });
}

test("words for a whole kind of product find it", () => {
  for (const [query, id, least] of [["dairy", "anchor-uht-milk", 12], ["cleaning", "fabuloso-multi-purpose-cleaner", 5], ["drinks", "sunkist-premium-juice", 15], ["Fonterra", "anchor-pure-new-zealand-butter-unsalted", 8], ["snacks", "lays-potato-chips", 15], ["frozen", "fish", 15], ["baking", "white-king-bibingka-mix", 5], ["Frito-Lay", "cheetos-crunchy-flamin-hot", 4], ["Colgate-Palmolive", "softsoap-body-wash", 9]]) {
    const { items } = find(products, query);
    assert.ok(items.some((p) => p.id === id), query);
    assert.ok(items.length >= least, `${query}: ${items.length}`);
  }
});

test("every listed product is found by its own name", () => {
  for (const p of products) assert.ok(find(products, fullName(p)).items.includes(p), fullName(p));
});
