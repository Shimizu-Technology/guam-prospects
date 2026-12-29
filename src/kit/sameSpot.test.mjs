/** A double tap on something that goes away mustn't press what was behind it. */
import assert from "node:assert/strict";
import test from "node:test";
import { ignoreSameSpot } from "./sameSpot.ts";

/** The spot was tapped at 5000. */
function page(spot = { x: 358, y: 85 }) {
  const listening = { mousedown: new Set(), click: new Set() };
  let later;
  const on = {
    addEventListener: (type, listener, capture) => capture === true && listening[type].add(listener),
    removeEventListener: (type, listener, capture) => capture === true && listening[type].delete(listener),
    setTimeout: (run, ms) => (later = { run, ms }),
  };
  ignoreSameSpot(spot, on, 5000);
  /** True if a press, or the click after it, gets through to the page `after` ms. */
  const through = (type, clientX, clientY, after, detail) => {
    let on = true;
    let kept = true;
    for (const listener of listening[type]) listener({ clientX, clientY, detail, timeStamp: 5000 + after, preventDefault: () => (kept = false), stopPropagation: () => (on = false) });
    assert.equal(kept, on, "a stopped click never follows its link");
    return on;
  };
  return {
    listening,
    later: () => later,
    tap(x, y, after = 100, detail = 1) {
      const down = through("mousedown", x, y, after, detail);
      assert.equal(through("click", x, y, after, detail), down, "a press and its click go the same way");
      return down;
    },
  };
}

for (const after of [100, 250, 400, 450, 590])
  test(`a second tap in the same spot does nothing after ${after} ms, and one elsewhere works`, () => {
    const on = page();
    assert.equal(on.tap(358, 85, after), false);
    assert.equal(on.tap(350, 96, after, 2), false);
    assert.equal(on.tap(358, 140, after), true);
    assert.equal(on.tap(200, 85, after), true);
  });
test("the keyboard is never held up", () => {
  assert.equal(page({ x: 0, y: 0 }).tap(0, 0, 100, 0), true);
});
test("after 600 ms the spot works again", () => {
  assert.equal(page().tap(358, 85, 601), true);
});
test("it stops listening, but not before a late tap has come", () => {
  const on = page();
  assert.ok(on.later().ms > 600);
  on.later().run();
  assert.equal(on.listening.click.size + on.listening.mousedown.size, 0);
});
