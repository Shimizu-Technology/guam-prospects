// Run: node --test src/sites/crown-bakery/order-clock.test.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { clockTime, longDate as pageDate, orderClock, relativeDay, shortDate, weekdayIndex } from "./order-clock.ts";

/** The page joins month and day with a no-break space; these tests read better without it. */
const longDate = (day) => pageDate(day).replace("\u00a0", " ");

/** Times are written as Guam wall-clock time. */
const guam = (text) => orderClock(new Date(`${text}+10:00`));
const dates = (text) => {
  const c = guam(text);
  return [c.phase, longDate(c.breadDay), longDate(c.artisanDay)];
};

test("before 2 pm: bread the next day, artisan in two days", () => {
  assert.deepEqual(dates("2026-12-23T11:20:00"), ["before-cutoff", "Thursday, December 24", "Friday, December 25"]);
  assert.deepEqual(dates("2026-12-23T06:00:00"), ["before-cutoff", "Thursday, December 24", "Friday, December 25"]);
  assert.deepEqual(dates("2026-12-23T13:59:59"), ["before-cutoff", "Thursday, December 24", "Friday, December 25"]);
});

test("at and after 2 pm: everything moves one day", () => {
  assert.deepEqual(dates("2026-12-23T14:00:00"), ["after-cutoff", "Friday, December 25", "Saturday, December 26"]);
  assert.deepEqual(dates("2026-12-23T19:59:59"), ["after-cutoff", "Friday, December 25", "Saturday, December 26"]);
});

test("while the shop is closed", () => {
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
