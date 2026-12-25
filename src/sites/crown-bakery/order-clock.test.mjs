// Run: node --test src/sites/crown-bakery/order-clock.test.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { opening, sliderDay, sliderStart, tryAt } from "./opening.ts";
import { clockTime, doors, holidayOn, longDate as pageDate, nextDonut, orderClock, orderClockAt, relativeDay, shortDate, weekdayIndex } from "./order-clock.ts";

/** The page joins month and day with a no-break space; these tests read better without it. */
const longDate = (day) => pageDate(day).replace("\u00a0", " ");

/** Times are written as Guam wall-clock time. */
const guam = (text) => orderClock(new Date(`${text}+10:00`));
const dates = (text) => {
  const c = guam(text);
  return [c.phase, longDate(c.breadDay), longDate(c.artisanDay)];
};

test("before 2 pm: an order is guaranteed for the next day, artisan is ready in two", () => {
  assert.deepEqual(dates("2026-12-23T11:20:00"), ["before-cutoff", "Thursday, December 24", "Friday, December 25"]);
  assert.deepEqual(dates("2026-12-23T06:00:00"), ["before-cutoff", "Thursday, December 24", "Friday, December 25"]);
  assert.deepEqual(dates("2026-12-23T13:59:59"), ["before-cutoff", "Thursday, December 24", "Friday, December 25"]);
});

test("at and after 2 pm: the guaranteed day and the artisan day move on by one", () => {
  assert.deepEqual(dates("2026-12-23T14:00:00"), ["after-cutoff", "Friday, December 25", "Saturday, December 26"]);
  assert.deepEqual(dates("2026-12-23T19:59:59"), ["after-cutoff", "Friday, December 25", "Saturday, December 26"]);
});

test("while the shop is closed, an order counts for the next 2 pm", () => {
  assert.deepEqual(dates("2026-12-23T20:00:00"), ["after-close", "Friday, December 25", "Saturday, December 26"]);
  assert.deepEqual(dates("2026-12-23T23:59:59"), ["after-close", "Friday, December 25", "Saturday, December 26"]);
  // Midnight starts a new order day, so the answer doesn't move.
  assert.deepEqual(dates("2026-12-24T00:00:00"), ["before-open", "Friday, December 25", "Saturday, December 26"]);
  assert.deepEqual(dates("2026-12-24T05:59:59"), ["before-open", "Friday, December 25", "Saturday, December 26"]);
});

test("month, year and leap-day ends", () => {
  assert.deepEqual(dates("2026-11-30T09:00:00").slice(1), ["Tuesday, December 1", "Wednesday, December 2"]);
  assert.deepEqual(dates("2026-12-31T13:00:00").slice(1), ["Friday, January 1", "Saturday, January 2"]);
  assert.deepEqual(dates("2026-12-30T15:00:00").slice(1), ["Friday, January 1", "Saturday, January 2"]);
  assert.deepEqual(dates("2027-02-27T10:00:00").slice(1), ["Sunday, February 28", "Monday, March 1"]);
  assert.deepEqual(dates("2028-02-28T10:00:00").slice(1), ["Tuesday, February 29", "Wednesday, March 1"]);
});

test("a visitor elsewhere sees Guam's day, not theirs", () => {
  // 8:30 pm on December 22 in Los Angeles is 2:30 pm on December 23 on Guam.
  const fromLosAngeles = orderClock(new Date("2026-12-22T20:30:00-08:00"));
  assert.equal(fromLosAngeles.phase, "after-cutoff");
  assert.equal(longDate(fromLosAngeles.today), "Wednesday, December 23");
  assert.equal(longDate(fromLosAngeles.breadDay), "Friday, December 25");
});

test("the device's own time zone changes nothing", () => {
  const url = new URL("./order-clock.ts", import.meta.url).href;
  const script = `import(${JSON.stringify(url)}).then((m) => { const c = m.orderClock(new Date(Date.UTC(2026, 6, 31, 3, 59))); console.log(m.clockTime(c.minutes), m.longDate(c.breadDay), m.shortDate(c.artisanDay)); });`;
  const answers = ["Pacific/Guam", "America/New_York", "Pacific/Kiritimati", "Asia/Kolkata", "Pacific/Pago_Pago"].map((TZ) =>
    execFileSync(process.execPath, ["--no-warnings", "-e", script], { env: { ...process.env, TZ }, encoding: "utf8" }).trim().replace("\u00a0", " "),
  );
  assert.deepEqual([...new Set(answers)], ["1:59 pm Saturday, August 1 Sun 2"]);
});

test("words on the page", () => {
  const c = guam("2026-12-25T12:05:00");
  assert.equal(clockTime(c.minutes), "12:05 pm");
  assert.equal(clockTime(0), "12:00 am");
  assert.equal(relativeDay(c.breadDay, c.today), "tomorrow");
  assert.equal(relativeDay(c.artisanDay, c.today), "Sunday");
  assert.equal(shortDate(c.breadDay), "Sat 26");
  assert.equal(weekdayIndex(c.today), 5);
});

/** What the page says first, with ordinary spaces. */
const says = (text) => opening(guam(text)).sentence.replaceAll("\u00a0", " ");
const lead = (text) => opening(guam(text)).action;

test("the opening through one ordinary day", () => {
  assert.equal(says("2026-12-21T05:10:00"), "It’s 5:10 am. The shop opens at 6. Order by 2 to be sure of yours tomorrow.");
  assert.equal(says("2026-12-21T06:20:00"), "It’s 6:20 am. Most breads are in the shop. Order by 2 to be sure of yours tomorrow.");
  assert.equal(says("2026-12-21T13:58:00"), "It’s 1:58 pm. Most breads are in the shop. Order by 2 to be sure of yours tomorrow.");
  assert.equal(says("2026-12-21T14:01:00"), "It’s 2:01 pm. Most breads are in the shop until 8. Order now to be sure of yours Wednesday.");
  assert.equal(says("2026-12-21T19:00:00"), "It’s 7:00 pm. Most breads are in the shop until 8. Order now to be sure of yours Wednesday.");
  assert.equal(says("2026-12-21T22:30:00"), "It’s 10:30 pm. The shop opens at 6. Order by 2 tomorrow to be sure of yours Wednesday.");
});

test("the phone leads only while the shop is open", () => {
  assert.deepEqual(["05:10", "06:20", "19:59", "20:00", "22:30"].map((t) => lead(`2026-12-21T${t}:00`)), ["breads", "call", "call", "breads", "breads"]);
  assert.deepEqual(["05:59", "06:00", "19:59", "20:00"].map((t) => doors(guam(`2026-12-21T${t}:00`))), ["closed", "open", "open", "closed"]);
  assert.equal(doors(guam("2026-12-25T11:00:00")), "holiday");
});

test("around a big holiday the opening says to call, and never that the shop is closed", () => {
  assert.equal(says("2026-12-24T11:00:00"), "It’s 11:00 am. Most breads are in the shop. Tomorrow is Christmas, so call before you order.");
  assert.equal(says("2026-12-23T14:01:00"), "It’s 2:01 pm. Most breads are in the shop until 8. Friday is Christmas, so call before you order.");
  assert.equal(says("2026-12-24T22:30:00"), "It’s 10:30 pm. Tomorrow is Christmas, so call before you come.");
  assert.equal(says("2026-12-25T11:00:00"), "It’s 11:00 am on Christmas. Call before you come.");
  assert.equal(says("2026-12-23T11:00:00"), "It’s 11:00 am. Most breads are in the shop. Order by 2 to be sure of yours tomorrow.");
});

test("which days are big holidays", () => {
  const on = (text) => holidayOn(guam(`${text}T12:00:00`).today);
  assert.deepEqual(["2027-01-01", "2026-04-05", "2027-03-28", "2026-07-04", "2026-07-21", "2026-11-26", "2027-11-25"].map(on), [
    "New Year’s Day", "Easter Sunday", "Easter Sunday", "Independence Day", "Liberation Day", "Thanksgiving", "Thanksgiving",
  ]);
  assert.deepEqual(["2026-11-19", "2026-12-24", "2026-12-26", "2026-07-20"].map(on), [null, null, null, null]);
});

test("every time on the slider is still to come", () => {
  const range = (text) => {
    const now = guam(text);
    return [sliderDay(now) - now.today, clockTime(sliderStart(now))];
  };
  assert.deepEqual(range("2026-12-21T04:00:00"), [0, "6:00 am"]);
  assert.deepEqual(range("2026-12-21T11:02:00"), [0, "11:02 am"]);
  assert.deepEqual(range("2026-12-21T13:58:00"), [0, "1:58 pm"]);
  assert.deepEqual(range("2026-12-21T14:00:00"), [1, "6:00 am"]);
  assert.deepEqual(range("2026-12-21T22:30:00"), [1, "6:00 am"]);
});

test("the sentence for a time on the slider", () => {
  const now = guam("2026-12-21T22:30:00");
  const at = (clock, minutes) => tryAt(clock, orderClockAt(sliderDay(clock), minutes)).sentence;
  assert.equal(at(now, 13 * 60), "Order at 1:00 pm tomorrow to be sure of yours Wednesday.");
  assert.equal(at(now, 15 * 60), "Order at 3:00 pm tomorrow to be sure of yours Thursday.");
  assert.equal(at(guam("2026-12-21T11:00:00"), 15 * 60), "Order at 3:00 pm to be sure of yours Wednesday.");
  assert.equal(at(guam("2026-12-24T19:00:00"), 13 * 60), "Order at 1:00 pm on Christmas? Check the shop is open first.");
  assert.equal(at(guam("2026-12-23T11:00:00"), 15 * 60), "Order at 3:00 pm for Friday? That’s Christmas, so call first.");
});

test("a donut day is over when the shop closes", () => {
  const next = (text) => {
    const { name, day } = nextDonut(guam(text));
    return `${name}, ${shortDate(day)}`;
  };
  assert.equal(next("2026-12-22T19:59:00"), "Ube, Tue 22");
  assert.equal(next("2026-12-22T20:00:00"), "Maple bacon, Wed 23");
  assert.equal(next("2026-12-24T21:00:00"), "Maple bacon, Sun 27");
});
