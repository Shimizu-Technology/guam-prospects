// Run: node --test src/sites/crown-bakery/order-clock.test.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { artisan, breadTicket, opening, sliderDay, sliderSides, sliderStart, tryAt } from "./opening.ts";
import { clockTime, doors, holidayOn, longDate as pageDate, nextDonut, orderClock, orderClockAt, shortDate, weekdayIndex } from "./order-clock.ts";

/** The page joins some words with a no-break space; these tests read better without it. */
const plain = (text) => text.replaceAll("\u00a0", " ");
const longDate = (day) => plain(pageDate(day));

/** Times are written as Guam wall-clock time. */
const guam = (text) => orderClock(new Date(`${text}+10:00`));
const bread = (text) => {
  const c = guam(text);
  return [c.phase, longDate(c.breadDay)];
};

test("up to and including 2:00 pm, bread is guaranteed for the next day", () => {
  for (const time of ["06:00:00", "11:20:00", "13:59:59", "14:00:00", "14:00:59"]) {
    assert.deepEqual(bread(`2026-12-21T${time}`), ["before-cutoff", "Tuesday, December 22"], time);
  }
});

test("from 2:01 pm, an order counts for the next 2 pm", () => {
  assert.deepEqual(bread("2026-12-21T14:01:00"), ["after-cutoff", "Wednesday, December 23"]);
  assert.deepEqual(bread("2026-12-21T19:59:59"), ["after-cutoff", "Wednesday, December 23"]);
  assert.deepEqual(bread("2026-12-21T20:00:00"), ["after-close", "Wednesday, December 23"]);
  assert.deepEqual(bread("2026-12-21T23:59:59"), ["after-close", "Wednesday, December 23"]);
  // Midnight starts a new order day, so the answer doesn't move.
  assert.deepEqual(bread("2026-12-22T00:00:00"), ["before-open", "Wednesday, December 23"]);
  assert.deepEqual(bread("2026-12-22T05:59:59"), ["before-open", "Wednesday, December 23"]);
});

test("month, year and leap-day ends", () => {
  const days = (text) => [longDate(guam(text).breadDay), longDate(artisan(guam(text)).day)];
  assert.deepEqual(days("2026-11-30T09:00:00"), ["Tuesday, December 1", "Wednesday, December 2"]);
  assert.deepEqual(days("2026-12-31T13:00:00"), ["Friday, January 1", "Saturday, January 2"]);
  assert.deepEqual(days("2026-12-30T15:00:00"), ["Friday, January 1", "Friday, January 1"]);
  assert.deepEqual(days("2027-02-27T10:00:00"), ["Sunday, February 28", "Monday, March 1"]);
  assert.deepEqual(days("2028-02-28T10:00:00"), ["Tuesday, February 29", "Wednesday, March 1"]);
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
  const script = `import(${JSON.stringify(url)}).then((m) => { const c = m.orderClock(new Date(Date.UTC(2026, 6, 31, 3, 59))); console.log(m.clockTime(c.minutes), m.longDate(c.breadDay), m.shortDate(c.orderDay)); });`;
  const answers = ["Pacific/Guam", "America/New_York", "Pacific/Kiritimati", "Asia/Kolkata", "Pacific/Pago_Pago"].map((TZ) =>
    plain(execFileSync(process.execPath, ["--no-warnings", "-e", script], { env: { ...process.env, TZ }, encoding: "utf8" }).trim()),
  );
  assert.deepEqual([...new Set(answers)], ["1:59 pm Saturday, August 1 Fri 31"]);
});

test("words on the page", () => {
  const c = guam("2026-12-25T12:05:00");
  assert.equal(clockTime(c.minutes), "12:05 pm");
  assert.equal(clockTime(0), "12:00 am");
  assert.equal(shortDate(c.breadDay), "Sat 26");
  assert.equal(weekdayIndex(c.today), 5);
});

/** Kicker, headline, line under it, the slider's two sides, and the artisan line. */
const page = (text) => {
  const now = guam(text);
  const { kicker, headline, line } = opening(now);
  return [kicker, headline, line, ...sliderSides(sliderDay(now)).map((side) => side.join(" ")), artisan(now).line].map(plain);
};

test("every state of an ordinary Tuesday", () => {
  const inShop = "Most breads are in the shop now.";
  const today = ["By 2 pm, pick up Wednesday", "After 2, pick up Thursday"];
  assert.deepEqual(page("2026-12-15T05:30:00"), ["5:30 am. Opens at 6.", "Order by 2 for bread tomorrow.", "Most breads are in the shop every day.", ...today, "Two days ahead: order today for Thursday."]);
  assert.deepEqual(page("2026-12-15T11:00:00"), ["11:00 am. Open until 8.", "Order by 2 for bread tomorrow.", inShop, ...today, "Two days ahead: order now for Thursday."]);
  assert.deepEqual(page("2026-12-15T13:40:00"), ["1:40 pm. Open until 8.", "20 minutes left to order for tomorrow.", inShop, ...today, "Two days ahead: order now for Thursday."]);
  assert.deepEqual(page("2026-12-15T14:00:00"), ["2:00 pm. Open until 8.", "Last minute to order for tomorrow.", inShop, ...today, "Two days ahead: order now for Thursday."]);
  assert.deepEqual(page("2026-12-15T15:00:00"), ["3:00 pm. Open until 8.", "Order now for bread Thursday.", inShop, ...today, "Two days ahead, so Thursday at the earliest. It’s past 2, so call to check."]);
  assert.deepEqual(page("2026-12-15T22:00:00"), [
    "10:00 pm. Closed until 6 am.", "Order by 2 tomorrow for bread Thursday.", "Most breads are in the shop every day.",
    "By 2 pm, pick up Thursday", "After 2, pick up Friday", "Two days ahead: order tomorrow for Friday.",
  ]);
});

test("the countdown runs for the last half hour", () => {
  const says = (time) => plain(opening(guam(`2026-12-15T${time}:00`)).headline);
  assert.equal(says("13:29"), "Order by 2 for bread tomorrow.");
  assert.equal(says("13:30"), "30 minutes left to order for tomorrow.");
  assert.equal(says("13:59"), "1 minute left to order for tomorrow.");
  assert.equal(says("14:01"), "Order now for bread Thursday.");
});

test("around a big holiday every bread says to call, and nothing says the shop is closed for it", () => {
  const christmas = "Tomorrow is Christmas. Call before you order.";
  const between = "Two days ahead, so Saturday at the earliest. Tomorrow is Christmas, so call first.";
  const inShop = "Most breads are in the shop now.";
  const sides = ["By 2 pm, for Friday Call first", "After 2, for Saturday Call first"];
  assert.deepEqual(page("2026-12-24T11:00:00"), ["11:00 am. Open until 8.", christmas, inShop, ...sides, between]);
  assert.deepEqual(page("2026-12-24T15:00:00"), ["3:00 pm. Open until 8.", christmas, inShop, ...sides, between]);
  assert.deepEqual(page("2026-12-31T11:00:00"), [
    "11:00 am. Open until 8.", "Tomorrow is New Year’s Day. Call before you order.", inShop, ...sides, between.replace("Christmas", "New Year’s Day"),
  ]);
  assert.deepEqual(page("2026-12-24T22:30:00").slice(0, 2), ["10:30 pm. Closed now.", "Tomorrow is Christmas. Call before you come."]);
  assert.deepEqual(page("2026-12-25T11:00:00").slice(0, 2), ["11:00 am on Christmas", "Call before you come."]);
  assert.deepEqual(page("2026-12-23T15:00:00").slice(0, 2), ["3:00 pm. Open until 8.", "Friday is Christmas. Call before you order."]);
  assert.equal(page("2026-12-23T11:00:00").at(-1), "Two days ahead, so Friday at the earliest. That’s Christmas, so call first.");
  assert.deepEqual(breadTicket(guam("2026-12-24T15:00:00"), guam("2026-12-24T15:00:00")), ["Call first", "Fri 25 is Christmas"]);
});

test("artisan bread is never counted three days from the order", () => {
  for (let day = 1; day <= 31; day++) {
    for (const time of ["05:30", "11:00", "14:00", "14:01", "19:59", "20:00", "23:30"]) {
      const now = guam(`2026-12-${String(day).padStart(2, "0")}T${time}:00`);
      const ordered = now.phase === "after-close" ? now.today + 1 : now.today;
      assert.equal(artisan(now).day - ordered, 2);
    }
  }
});

test("tickets carry their condition", () => {
  const ticket = (text) => breadTicket(guam(text), guam(text)).map(plain);
  assert.deepEqual(ticket("2026-12-15T11:00:00"), ["Ready Wed 16", "if ordered by 2"]);
  assert.deepEqual(ticket("2026-12-15T15:00:00"), ["Ready Thu 17", "if ordered by 2 tomorrow"]);
  assert.deepEqual(ticket("2026-12-15T22:00:00"), ["Ready Thu 17", "if ordered by 2 tomorrow"]);
  assert.deepEqual(artisan(guam("2026-12-15T11:00:00")).ticket, ["Ready Thu 17", "if ordered today"]);
  assert.deepEqual(artisan(guam("2026-12-15T15:00:00")).ticket, ["From Thu 17", "call to check"]);
});

test("the phone leads only while the shop is open", () => {
  const at = (time) => guam(`2026-12-21T${time}:00`);
  assert.deepEqual(["05:10", "06:20", "19:59", "20:00", "22:30"].map((t) => opening(at(t)).action), ["breads", "call", "call", "breads", "breads"]);
  assert.deepEqual(["05:59", "06:00", "19:59", "20:00"].map((t) => doors(at(t))), ["closed", "open", "open", "closed"]);
  assert.equal(doors(guam("2026-12-25T11:00:00")), "holiday");
});

test("which days are big holidays", () => {
  const on = (text) => holidayOn(guam(`${text}T12:00:00`).today);
  assert.deepEqual(["2027-01-01", "2026-04-05", "2027-03-28", "2026-07-04", "2026-07-21", "2026-11-26", "2027-11-25"].map(on), [
    "New Year’s Day", "Easter Sunday", "Easter Sunday", "Independence Day", "Liberation Day", "Thanksgiving", "Thanksgiving",
  ]);
  assert.deepEqual(["2026-11-19", "2026-12-24", "2026-12-26", "2026-07-20"].map(on), [null, null, null, null]);
});

test("the slider stays on today, at the real time, until the shop closes", () => {
  const range = (text) => {
    const now = guam(text);
    return [sliderDay(now) - now.today, clockTime(sliderStart(now, sliderDay(now)))];
  };
  assert.deepEqual(range("2026-12-21T05:30:00"), [0, "6:00 am"]);
  assert.deepEqual(range("2026-12-21T11:02:00"), [0, "11:02 am"]);
  assert.deepEqual(range("2026-12-21T15:00:00"), [0, "3:00 pm"]);
  assert.deepEqual(range("2026-12-21T19:59:00"), [0, "7:59 pm"]);
  assert.deepEqual(range("2026-12-21T22:30:00"), [1, "6:00 am"]);
});

test("a time tried on the slider", () => {
  const says = (now, chosen) => [tryAt(now, chosen).kicker, tryAt(now, chosen).headline, artisan(now, chosen).line].map(plain);
  const now = guam("2026-12-15T11:00:00");
  assert.deepEqual(says(now, orderClockAt(now.today, 15 * 60)), ["If you order at 3:00 pm", "Pick up your bread Thursday.", "Two days ahead, so Thursday at the earliest. That’s past 2, so call to check."]);
  assert.deepEqual(says(now, orderClockAt(now.today, 12 * 60)), ["If you order at 12:00 pm", "Pick up your bread tomorrow.", "Two days ahead: order then for Thursday."]);
  assert.deepEqual(says(now, orderClockAt(now.today + 1, 10 * 60)), ["If you order at 10:00 am tomorrow", "Pick up your bread Thursday.", "Two days ahead: order tomorrow for Friday."]);
  const eve = guam("2026-12-23T11:00:00");
  assert.equal(says(eve, orderClockAt(eve.today, 15 * 60))[1], "Friday is Christmas. Call before you order.");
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
