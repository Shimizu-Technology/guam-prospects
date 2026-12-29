/** A double tap on something that goes away mustn't press what was behind it. */
import assert from "node:assert/strict";
import test from "node:test";
import { ignoreSameSpot } from "./sameSpot.ts";

function page() {
  const listening = new Set();
  let later;
  return {
    addEventListener: (type, listener, capture) => type === "click" && capture === true && listening.add(listener),
    removeEventListener: (type, listener, capture) => type === "click" && capture === true && listening.delete(listener),
    setTimeout: (run, ms) => (later = { run, ms }),
    later: () => later,
    /** True if the click gets through to the page. */
    click(clientX, clientY, detail = 1) {
      let through = true;
      let kept = true;
      for (const listener of listening) listener({ clientX, clientY, detail, preventDefault: () => (kept = false), stopPropagation: () => (through = false) });
      assert.equal(kept, through, "a stopped click never follows its link");
      return through;
    },
  };
}

test("a second tap in the same spot does nothing", () => {
  const on = page();
  ignoreSameSpot({ x: 358, y: 85 }, on);
  assert.equal(on.click(358, 85), false);
  assert.equal(on.click(350, 96, 2), false);
});
test("a tap anywhere else works at once", () => {
  const on = page();
  ignoreSameSpot({ x: 358, y: 85 }, on);
  assert.equal(on.click(358, 140), true);
  assert.equal(on.click(200, 85), true);
});
test("the keyboard is never held up", () => {
  const on = page();
  ignoreSameSpot({ x: 0, y: 0 }, on);
  assert.equal(on.click(0, 0, 0), true);
});
test("after about 400 ms the spot works again", () => {
  const on = page();
  ignoreSameSpot({ x: 358, y: 85 }, on);
  assert.equal(on.later().ms, 400);
  on.later().run();
  assert.equal(on.click(358, 85), true);
});
