// Run: node --test src/sites/mbi/guamTime.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { guamHour, tableHour } from "./guamTime.ts";

const at = (iso) => guamHour(new Date(iso));

test("Guam is ten hours ahead of UTC, winter and summer", () => {
  assert.equal(at("2026-01-15T00:00:00Z"), 10);
  assert.equal(at("2026-07-15T00:00:00Z"), 10);
});

test("the day rolls over at 14:00 UTC", () => {
  assert.equal(at("2026-12-25T13:59:59Z"), 23);
  assert.equal(at("2026-12-25T14:00:00Z"), 0);
});

test("the visitor's own time zone doesn't matter", () => {
  assert.equal(at("2026-12-25T07:30:00-08:00"), 1);
  assert.equal(at("2026-12-25T07:30:00+10:00"), 7);
});

test("every clock hour lands on one of the six tables", () => {
  const day = Array.from({ length: 24 }, (_, h) => tableHour(h)).join("");
  assert.equal(day, "555000111112223333444455");
});
