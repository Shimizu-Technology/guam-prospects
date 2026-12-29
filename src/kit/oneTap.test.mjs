/** A double tap is one tap, and two quick taps on two buttons are two. */
import assert from "node:assert/strict";
import test from "node:test";
import { guardTaps } from "./oneTap.ts";

/** A page of boxes. The last one added is on top. */
function page() {
  const boxes = [];
  const listeners = { mousedown: [], click: [] };
  const at = (x, y) => boxes.findLast((b) => !b.gone && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) ?? null;
  return {
    addEventListener: (type, run) => listeners[type].push(run),
    removeEventListener: (type, run) => listeners[type].splice(listeners[type].indexOf(run), 1),
    elementFromPoint: at,
    add(text, x, y, w = 120, h = 44, more = {}) {
      const box = { x, y, w, h, textContent: text, open: null, closest: () => box, matches: () => true, getAttribute: () => box.open, getBoundingClientRect: () => ({ left: box.x, top: box.y }), ...more };
      boxes.push(box);
      return box;
    },
    listening: () => listeners.click.length + listeners.mousedown.length,
    /** The words of what the tap pressed, or null if it was held back. */
    tap(x, y, timeStamp, detail = 1, target = at(x, y)) {
      let through = true;
      const e = { clientX: x, clientY: y, timeStamp, detail, target, preventDefault() {}, stopImmediatePropagation: () => (through = false) };
      for (const run of listeners.click) run(e);
      return through ? (target?.textContent ?? "") : null;
    },
  };
}

test("a second tap doesn't press what came under the finger", () => {
  const p = page();
  guardTaps(p);
  const more = p.add("Show 9 more", 20, 300);
  assert.equal(p.tap(80, 320, 1000), "Show 9 more");
  more.gone = true;
  p.add("French Rolls", 20, 300);
  assert.equal(p.tap(82, 322, 1200), null);
  assert.equal(p.tap(82, 322, 1300), null, "nor does a third");
  assert.equal(p.tap(82, 322, 1700), "French Rolls", "after a moment it works, however often they tapped");
});
test("two buttons side by side both count", () => {
  const p = page();
  guardTaps(p);
  p.add("Coca-Cola", 200, 290, 100);
  p.add("Foremost", 95, 290, 100);
  assert.equal(p.tap(210, 308, 1000), "Coca-Cola");
  assert.equal(p.tap(180, 308, 1145), "Foremost");
});
test("a neighbor that slid under the finger doesn't count", () => {
  const p = page();
  guardTaps(p);
  p.add("Menu", 300, 60, 80);
  const row = p.add("Call", 300, 110, 80);
  p.tap(340, 80, 1000);
  row.y = 60;
  assert.equal(p.tap(340, 80, 1200), null);
});
test("an arrow takes every tap, and what opened doesn't shut again", () => {
  const p = page();
  guardTaps(p);
  const next = p.add("Next", 300, 400, 60);
  assert.equal(p.tap(330, 420, 1000), "Next");
  assert.equal(p.tap(330, 420, 1150), "Next");
  next.gone = true;
  const pies = p.add("Pies", 20, 400, 300);
  pies.open = "false";
  assert.equal(p.tap(330 - 60, 420, 5000), "Pies");
  pies.open = "true";
  assert.equal(p.tap(330 - 60, 420, 5200), null);
});
test("a label's click on its own box goes through, and so does the keyboard", () => {
  const p = page();
  guardTaps(p);
  const box = p.add("", 20, 500, 20, 20);
  p.add("Delivery", 60, 500, 100, 44, { control: box });
  assert.equal(p.tap(80, 520, 1000), "Delivery");
  assert.equal(p.tap(80, 520, 1000, 1, box), "");
  const late = p.add("Ask", 60, 500);
  assert.equal(p.tap(0, 0, 1050, 0, late), "Ask");
});
test("it stops listening when the site is left", () => {
  const p = page();
  guardTaps(p)();
  assert.equal(p.listening(), 0);
});
