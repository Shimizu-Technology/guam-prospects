/** A double tap is one tap, and two quick taps on two buttons are two. */
import assert from "node:assert/strict";
import test from "node:test";
import { guardTaps } from "./oneTap.ts";

/** A page of boxes. The last one added is on top. */
function page() {
  const boxes = [];
  const listeners = { pointercancel: [], beforeinput: [], keydown: [], mousedown: [], click: [] };
  const at = (x, y) => boxes.findLast((b) => !b.gone && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) ?? null;
  return {
    addEventListener: (type, run) => listeners[type].push(run),
    removeEventListener: (type, run) => listeners[type].splice(listeners[type].indexOf(run), 1),
    elementFromPoint: at,
    add(text, x, y, w = 120, h = 44, more = {}) {
      const box = { x, y, w, h, innerText: text, open: null, closest: () => box, matches: (what) => what !== ":disabled" || !!box.disabled, getAttribute: () => box.open, getBoundingClientRect: () => ({ left: box.x, top: box.y }), ...more };
      boxes.push(box);
      return box;
    },
    listening: () => Object.values(listeners).flat().length,
    /** A swipe is "pointercancel": the browser takes the finger to scroll with. */
    happens: (type) => listeners[type].forEach((run) => run({})),
    /** The words of what the tap pressed, or null if it was held back. */
    tap(x, y, timeStamp, detail = 1, target = at(x, y)) {
      let through = true;
      const e = { clientX: x, clientY: y, timeStamp, detail, target, preventDefault() {}, stopImmediatePropagation: () => (through = false) };
      for (const run of listeners.click) run(e);
      return through ? (target?.innerText ?? "") : null;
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
test("a button that changed its words doesn't take the same double tap", () => {
  const p = page();
  guardTaps(p);
  const turn = p.add("See it raw", 200, 560);
  assert.equal(p.tap(260, 580, 1000), "See it raw");
  turn.innerText = "See the chefs";
  assert.equal(p.tap(260, 580, 1100), null);
  assert.equal(p.tap(260, 580, 1700), "See the chefs");
});
test("a neighbor that only changed its words counts", () => {
  const p = page();
  guardTaps(p);
  p.add("日本語", 288, 35, 44);
  const menu = p.add("Menu", 334, 35, 44);
  assert.equal(p.tap(317, 57, 1000), "日本語");
  menu.innerText = "メニュー";
  assert.equal(p.tap(348, 57, 1150), "メニュー");
  menu.open = "true";
  assert.equal(p.tap(348, 57, 1300), null, "but not once it has opened");
});
test("what a swipe brought under the finger counts", () => {
  const p = page();
  guardTaps(p);
  const greens = p.add("Vegetables", 20, 300);
  const rice = p.add("Rice", 150, 300);
  assert.equal(p.tap(80, 320, 1000), "Vegetables");
  p.happens("pointercancel");
  greens.x -= 130;
  rice.x -= 130;
  assert.equal(p.tap(80, 320, 1500), "Rice");
});
test("a tap after a letter or a key counts", () => {
  for (const type of ["beforeinput", "keydown"]) {
    const p = page();
    guardTaps(p);
    p.add("", 20, 100, 350);
    assert.equal(p.tap(350, 120, 1000), "");
    p.add("Clear search", 330, 100, 40);
    assert.equal(p.tap(350, 120, 1200), null, "the × that came under a double tap does nothing");
    p.happens(type);
    assert.equal(p.tap(350, 120, 1500), "Clear search");
  }
});
test("a tap that pressed nothing doesn't hold back the next", () => {
  const p = page();
  guardTaps(p);
  assert.equal(p.tap(80, 320, 1000), "", "blank page, or a control that's inert");
  const fish = p.add("Fish", 20, 300);
  assert.equal(p.tap(80, 320, 1500), "Fish");
  fish.disabled = true;
  fish.innerText = "One moment";
  p.tap(80, 320, 3000);
  fish.disabled = false;
  fish.innerText = "Fish";
  assert.equal(p.tap(80, 320, 3400), "Fish");
  fish.gone = true;
  p.tap(80, 320, 3500);
  p.add("Rice", 20, 300);
  assert.equal(p.tap(80, 320, 3700), null, "and what slid in after a real tap still waits");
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
