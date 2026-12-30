// Run: node --test scripts/ask-again.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { APART, askAgain, MOST } from "../src/kit/askAgain.ts";

/** A clock moved by hand, and a server that says no until it's told otherwise. */
function setUp({ works = () => false } = {}) {
  let now = 0;
  let next = 1;
  let signal = true;
  const timers = new Map();
  const asks = [];
  const again = askAgain(
    (pictures, address) => {
      asks.push({ at: now, address, pictures: pictures.length });
      for (const picture of pictures) (works(now) ? again.arrived : again.failed)(picture, address);
    },
    { now: () => now, later: (run, ms) => (timers.set(next, { at: now + ms, run }), next++), cancel: (timer) => timers.delete(timer), online: () => signal },
  );
  const pass = (ms) => {
    const end = now + ms;
    for (;;) {
      const [id, due] = [...timers].filter(([, each]) => each.at <= end).sort((a, b) => a[1].at - b[1].at)[0] ?? [];
      if (!due) break;
      timers.delete(id);
      now = due.at;
      due.run();
    }
    now = end;
  };
  return { again, asks, pass, timers, signal: (on) => ((signal = on), on && again.online()) };
}
const gaps = (asks) => asks.slice(1).map((each, i) => each.at - asks[i].at);

test("a signal that comes and goes never brings a burst of requests", () => {
  const { again, asks, pass, signal } = setUp();
  again.failed("a", "/treet.avif");
  for (let i = 0; i < 30; i++) {
    signal(false);
    pass(200);
    signal(true);
    pass(250);
  }
  assert.ok(gaps(asks).every((gap) => gap >= APART), JSON.stringify(asks));
  assert.ok(asks[0].at >= APART);
  pass(600_000);
  for (let i = 0; i < 50; i++) (signal(true), pass(10_000));
  assert.equal(asks.length, MOST);
});

test("one address shown in several places is one request, with one timer", () => {
  const { again, asks, timers, pass } = setUp({ works: () => true });
  for (const picture of ["a", "b", "c"]) again.failed(picture, "/treet.avif");
  assert.equal(timers.size, 1);
  again.online();
  assert.equal(timers.size, 1);
  pass(60_000);
  assert.deepEqual(asks.map((each) => each.pictures), [3]);
  assert.equal(timers.size, 0);
});

test("with no signal nothing is asked for or used up, and it comes back by itself", () => {
  const { again, asks, pass, signal } = setUp({ works: () => true });
  signal(false);
  again.failed("a", "/treet.avif");
  pass(600_000);
  assert.equal(asks.length, 0);
  signal(true);
  pass(0);
  assert.equal(asks.length, 1);
});

test("a picture that arrives starts the count over, and another address has its own", () => {
  const { again, asks, pass } = setUp({ works: (now) => now > 5_000 });
  again.failed("a", "/one.avif");
  again.failed("b", "/two.avif");
  pass(60_000);
  assert.equal(asks.filter((each) => each.address === "/one.avif").length, 2);
  assert.equal(asks.filter((each) => each.address === "/two.avif").length, 2);
  again.failed("a", "/one.avif");
  pass(60_000);
  assert.equal(asks.filter((each) => each.address === "/one.avif").length, 3);
});

test("nothing is left running once it's stopped", () => {
  const { again, asks, pass, timers } = setUp();
  again.failed("a", "/treet.avif");
  again.stop();
  assert.equal(timers.size, 0);
  pass(60_000);
  assert.equal(asks.length, 0);
});
