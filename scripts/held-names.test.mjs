import assert from "node:assert/strict";
import test from "node:test";
import { fontNamesFrom, slugInPath, slugInText } from "./held-names.mjs";

const fonts = fontNamesFrom({ dependencies: { "@fontsource-variable/special-gothic": "1", react: "19" } });

test("a short held slug on its own is found in text", () => {
  for (const text of ["spe", '{"slug":"spe"}', 'href="/spe/"', "/assets/spe/hero.webp", "spe-hero", "spe_hero"]) {
    assert.equal(slugInText("spe", text), true, text);
  }
});

test("the same letters inside a word are not", () => {
  for (const text of ["special", "Special Gothic, specimen", "respect", "aspect-ratio", "inspect"]) {
    assert.equal(slugInText("spe", text), false, text);
  }
  assert.equal(slugInText("idi", "bidirectional"), false);
});

test("a longer slug is found anywhere in text", () => {
  for (const text of ["luen-fung", "xluen-fungx"]) assert.equal(slugInText("luen-fung", text), true, text);
  assert.equal(slugInText("foremost", '{"slug":"foremost"}'), true);
  assert.equal(slugInText("foremost", "xforemostx"), true);
});

test("the kit's own brand list is let through, and nothing else in the same file", () => {
  assert.equal(slugInText("foremost", "red bull|foremost|meadow gold"), false);
  assert.equal(slugInText("foremost", 'red bull|foremost|meadow gold";go("/foremost/")'), true);
});

test("a path counts any run of letters, except in a name we know", () => {
  for (const file of ["dist/spe/index.html", "dist/assets/speCatalog-a1.js", "dist/assets/special-a1.js", "dist/licenses/spe/OFL.txt"]) {
    assert.equal(slugInPath("spe", file, fonts), true, file);
  }
  assert.equal(slugInPath("spe", "dist/assets/special-gothic-latin-a1.woff2", fonts), false);
  assert.equal(slugInPath("spe", "dist/spe/special-gothic-latin-a1.woff2", fonts), true);
  assert.equal(slugInPath("spe", "dist/assets/specialty-a1.svg", ["specialty"]), false);
  assert.equal(slugInPath("spe", "dist/assets/specialty-a1.svg", ["catalog"]), true);
  assert.equal(slugInPath("spe", "dist/assets/hero-spe-a1.svg", ["hero-spe"]), true);
});
