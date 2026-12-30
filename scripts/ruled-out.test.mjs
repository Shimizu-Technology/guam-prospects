// Run: node --test scripts/ruled-out.test.mjs
// Whatever a buyer ruled out in a search ("no Sprite") stays ruled out on every link and button, until they clear it.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { breadAt } from "../src/sites/american-bakery/address.ts";
import { onward, refused, wholeList } from "../src/sites/foremost/address.ts";
import { keep, kept, SEARCH } from "../src/sites/triple-j-five-star/kept.ts";

const site = (slug) => fileURLToPath(new URL(`../src/sites/${slug}/`, import.meta.url));
const pages = (slug) =>
  readdirSync(site(slug), { recursive: true })
    .filter((file) => /\.tsx?$/.test(file) && !/^(?:find|search|typing)\.ts$/.test(file))
    .map((file) => ({ file: `${slug}/${file}`, text: readFileSync(site(slug) + file, "utf8") }));
/** Every address a page gives a link or sends the browser to. */
const addresses = ({ file, text }) => [...text.matchAll(/\bto=(?:"([^"]*)"|\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\})|\bnavigate\(([^\n]*)/g)].map((m) => ({ file, to: (m[1] ?? m[2] ?? m[3]).trim() }));

test("Foremost: no Sprite, the whole list, Water, then Coca-Cola in the description", () => {
  const address = new URLSearchParams("q=no+Sprite&show=water&first=x");
  wholeList(address, "no Sprite", true);
  assert.equal(address.toString(), "no=no+Sprite");
  const no = refused(`?${address}&show=water`);
  assert.equal(onward("/foremost/products#coca-cola", no), "/foremost/products?no=no+Sprite#coca-cola");
});

test("Foremost: every kind of link keeps it, with the place", () => {
  const no = ["no Sprite", "water, not Dasani & co"];
  for (const to of ["/foremost", "/foremost/contact", "/foremost/products?show=dairy", "/foremost/products?q=Coke&first=can", "/foremost?offices=1", "/foremost/products?no=no+Sprite#foremost"]) {
    const next = new URL(onward(to, no, "saipan"), "https://x.test");
    const was = new URL(to, "https://x.test");
    assert.deepEqual(refused(next.search), no, to);
    assert.equal(next.searchParams.get("place"), "saipan");
    assert.equal(next.pathname + next.hash, was.pathname + was.hash);
    for (const [name, value] of was.searchParams) if (name !== "no") assert.equal(next.searchParams.get(name), value);
  }
  assert.equal(onward("/foremost/products#coca-cola", []), "/foremost/products#coca-cola");
});

test("Foremost: a later search adds to what they ruled out, and never brings it back", () => {
  const address = new URLSearchParams("no=no+Sprite&q=milk");
  wholeList(address, "milk", false);
  assert.deepEqual(address.getAll("no"), ["no Sprite"]);
  wholeList(address, "no Dasani", true);
  wholeList(address, "no Dasani", true);
  assert.deepEqual(address.getAll("no"), ["no Sprite", "no Dasani"]);
});

test("Foremost: no link or button goes around it", () => {
  const found = pages("foremost").flatMap(addresses);
  assert.ok(found.length > 15);
  for (const { file, to } of found) {
    // `next` is the live address with one thing changed, a number is a step back, and a bare word is a kind of product.
    if (/^-1\)|^[a-z-]+$|^(?:next|`\$\{pathname\}\?\$\{next\}`),/.test(to)) continue;
    assert.match(to, /^(?:keep|home)\(/, `${file}: ${to}`);
  }
});

test("American Bakery: links to the list keep the search that ruled something out", () => {
  assert.equal(breadAt("no brioche", "buns"), "/american-bakery/bread?q=no+brioche&show=buns");
  assert.equal(breadAt("", "rolls"), "/american-bakery/bread?show=rolls");
  assert.equal(breadAt(), "/american-bakery/bread");
  const found = pages("american-bakery").flatMap(addresses);
  assert.ok(found.length > 5);
  for (const { file, to } of found) assert.doesNotMatch(to, /american-bakery\/bread/, `${file}: ${to}`);
});

test("Triple J: the search is never in an address, and stays until it's cleared", () => {
  for (const { file, to } of pages("triple-j-five-star").flatMap(addresses)) assert.doesNotMatch(to, /\?/, `${file}: ${to}`);
  keep(SEARCH, "ribs, no Tyson");
  assert.equal(kept(SEARCH), "ribs, no Tyson");
  keep(SEARCH, "");
  assert.equal(kept(SEARCH), "");
});
