// Run: node --test src/sites/crown-bakery/order-clock.test.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { artisan, breadTicket, cakeHoliday, callDay, closing, donutHeadline, doorsNote, opening, sliderDays, sliderRest, sliderSides, switchTo, tryAt } from "./opening.ts";
import { CLOSES, clockTime, CUTOFF, dayNumber, doors, holidayOn, holidayToday, LAST, longDate as pageDate, nextDonut, OPENS, orderClock, shortDate, sliderClock, weekdayIndex } from "./order-clock.ts";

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
  return [kicker, headline, line, ...sliderSides(sliderDays(now)[0]).map((side) => side.join(" ")), artisan(now).line].map(plain);
};
const inShop = "Or come in and see what’s on the shelves.";
const terms = "With a deposit. Artisan breads need two days.";

test("every state of an ordinary Tuesday", () => {
  const today = ["By 2 pm, pick up Wednesday", "After 2, pick up Thursday"];
  const tomorrow = ["By 2 pm, pick up Thursday", "After 2, pick up Friday"];
  assert.deepEqual(page("2026-12-15T05:30:00"), ["5:30 am. Opens at 6.", "Order by 2 to be sure of bread tomorrow.", terms, ...today, "Two days ahead: order today for Thursday."]);
  assert.deepEqual(page("2026-12-15T11:00:00"), ["11:00 am. Open until 8.", "Order by 2 to be sure of bread tomorrow.", terms, ...today, "Two days ahead: order now for Thursday."]);
  assert.deepEqual(page("2026-12-15T13:45:00"), ["1:45 pm. Open until 8.", "15 minutes left to be sure of bread tomorrow.", terms, ...today, "Two days ahead: order now for Thursday."]);
  assert.deepEqual(page("2026-12-15T14:00:00"), ["2:00 pm. Open until 8.", "Last minute to be sure of bread tomorrow.", terms, ...today, "Two days ahead: order now for Thursday."]);
  assert.deepEqual(page("2026-12-15T15:00:00"), ["3:00 pm. Open until 8.", "Too late to be sure of Wednesday. Order for Thursday.", terms, ...today, "Two days ahead, so Thursday at the earliest. It’s past 2, so call to check."]);
  assert.deepEqual(page("2026-12-15T22:00:00"), ["10:00 pm. Closed until 6 am.", "Order by 2 tomorrow to be sure of bread Thursday.", terms, ...tomorrow, "Two days ahead: order tomorrow for Friday."]);
});

test("the countdown runs for the last half hour", () => {
  const says = (time) => plain(opening(guam(`2026-12-15T${time}:00`)).headline);
  assert.equal(says("13:29"), "Order by 2 to be sure of bread tomorrow.");
  assert.equal(says("13:30"), "30 minutes left to be sure of bread tomorrow.");
  assert.equal(says("13:59"), "1 minute left to be sure of bread tomorrow.");
  assert.equal(says("14:01"), "Too late to be sure of Wednesday. Order for Thursday.");
});

test("around a big holiday every bread says to call, and nothing says the shop is closed for it", () => {
  const christmas = "Tomorrow is Christmas. Call to check pickup days.";
  const between = "Two days ahead, so Saturday at the earliest. Tomorrow is Christmas, so call first.";
  assert.deepEqual(page("2026-12-24T11:00:00"), ["11:00 am. Open until 8.", christmas, inShop, "By 2 pm, for Friday Call first", "After 2, for Saturday Call first", between]);
  assert.deepEqual(page("2026-12-24T15:00:00"), ["3:00 pm. Open until 8.", christmas, inShop, "By 2 pm, for Friday Call first", "After 2, for Saturday Call first", between]);
  assert.deepEqual(page("2026-12-31T11:00:00").slice(1, 5), ["Tomorrow is New Year’s Day. Call to check pickup days.", inShop, "By 2 pm, for Friday Call first", "After 2, for Saturday Call first"]);
  assert.deepEqual(page("2026-12-24T22:30:00").slice(0, 2), ["10:30 pm. Closed now.", "Tomorrow is Christmas. Call before you come."]);
  assert.deepEqual(page("2026-12-25T11:00:00").slice(0, 2), ["11:00 am on Christmas", "Call before you come."]);
  assert.deepEqual(page("2026-12-23T15:00:00").slice(0, 2), ["3:00 pm. Open until 8.", "Friday is Christmas. Call to check pickup days."]);
  assert.equal(page("2026-12-23T11:00:00").at(-1), "Two days ahead, so Friday at the earliest. That’s Christmas, so call first.");
  assert.equal(doorsNote(guam("2026-12-24T22:30:00")), "Closed now. Tomorrow is Christmas");
  assert.equal(doorsNote(guam("2026-12-25T11:00:00")), "Christmas today: call first");
  assert.equal(doorsNote(guam("2026-12-25T22:30:00")), "Closed now, opens at 6 am");
});

test("no order placed on, or running over, a big holiday is promised, whichever side of 2 pm it is", () => {
  const eves = ["2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-31", "2027-01-01", "2027-01-02"];
  for (const date of eves) {
    for (const time of ["05:30", "11:00", "14:00", "14:01", "19:59", "20:00", "23:00"]) {
      const now = guam(`${date}T${time}:00`);
      const tried = sliderDays(now).flatMap((day) => [OPENS, 8 * 60, CUTOFF, CUTOFF + 5, 16 * 60 + 40, LAST].map((m) => sliderClock(day, m)));
      for (const shown of [now, ...tried]) {
        const placed = shown.phase === "after-close" ? shown.today + 1 : shown.today;
        const over = (last) => Array.from({ length: last - placed + 1 }, (_, i) => placed + i).some((day) => holidayOn(day));
        const at = `${date} ${time}, ordering ${shortDate(shown.today)} ${clockTime(shown.minutes)}`;
        assert.equal(breadTicket(now, shown).join(" ").includes("Call first"), over(shown.breadDay), at);
        assert.equal(artisan(now, shown).ticket[0] === "Call first", over(placed + 2), at);
        if (shown !== now) {
          assert.equal(tryAt(now, shown).headline.includes("sure of bread"), !over(shown.breadDay), at);
          const side = sliderSides(shown.today)[shown.minutes > CUTOFF ? 1 : 0];
          assert.equal(side[1] === "Call first", over(shown.breadDay), at);
        }
      }
    }
  }
});

test("the case that slipped: Christmas Eve, trying Christmas afternoon", () => {
  const now = guam("2026-12-24T11:00:00");
  const christmasAfternoon = sliderClock(now.today + 1, 16 * 60 + 40);
  assert.equal(tryAt(now, christmasAfternoon).headline, "That’s Christmas. Call to check pickup days.");
  assert.deepEqual(breadTicket(now, christmasAfternoon), ["Call first", "Fri 25 is Christmas"]);
  assert.deepEqual(breadTicket(now, now), ["Call first", "Fri 25 is Christmas"]);
  assert.deepEqual(sliderSides(now.today + 1), [["By 2 pm, for Saturday", "Call first"], ["After 2, for Sunday", "Call first"]]);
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
  const ticket = (text) => {
    const now = guam(text);
    return breadTicket(now, now).map(plain);
  };
  assert.deepEqual(ticket("2026-12-15T11:00:00"), ["Guaranteed Wed 16", "order by 2"]);
  assert.deepEqual(ticket("2026-12-15T15:00:00"), ["Guaranteed Thu 17", "order by 2 tomorrow"]);
  assert.deepEqual(ticket("2026-12-15T22:00:00"), ["Guaranteed Thu 17", "order by 2 tomorrow"]);
  assert.deepEqual(artisan(guam("2026-12-15T11:00:00")).ticket, ["Earliest Thu 17", "if ordered today"]);
  assert.deepEqual(artisan(guam("2026-12-15T15:00:00")).ticket, ["Earliest Thu 17", "call to check"]);
});

test("the phone leads only while the shop is open", () => {
  const at = (time) => guam(`2026-12-21T${time}:00`);
  assert.deepEqual(["05:10", "06:20", "19:59", "20:00", "22:30"].map((t) => opening(at(t)).action), ["breads", "call", "call", "breads", "breads"]);
  assert.deepEqual(["05:59", "06:00", "19:59", "20:00"].map((t) => doors(at(t))), ["closed", "open", "open", "closed"]);
  assert.equal(doors(guam("2026-12-25T11:00:00")), "holiday");
  assert.deepEqual([opening(guam("2026-12-25T05:00:00")).action, opening(guam("2026-12-25T11:00:00")).action], ["breads", "call"]);
});

test("which days are big holidays", () => {
  const on = (text) => holidayOn(guam(`${text}T12:00:00`).today);
  assert.deepEqual(["2027-01-01", "2026-04-05", "2027-03-28", "2026-07-04", "2026-07-21", "2026-11-26", "2027-11-25"].map(on), [
    "New Year’s Day", "Easter Sunday", "Easter Sunday", "Independence Day", "Liberation Day", "Thanksgiving", "Thanksgiving",
  ]);
  assert.deepEqual(["2026-11-19", "2026-12-24", "2026-12-26", "2026-07-20"].map(on), [null, null, null, null]);
});

test("the slider rests on the real minute until the shop closes, then on tomorrow", () => {
  const rest = (text) => {
    const now = guam(text);
    const days = sliderDays(now);
    return [clockTime(sliderRest(now, days[0])), days.map((day) => day - now.today).join()];
  };
  assert.deepEqual(rest("2026-12-21T05:30:00"), ["6:00 am", "0,1"]);
  assert.deepEqual(rest("2026-12-21T11:02:00"), ["11:02 am", "0,1"]);
  assert.deepEqual(rest("2026-12-21T14:01:00"), ["2:01 pm", "0,1"]);
  assert.deepEqual(rest("2026-12-24T15:00:00"), ["3:00 pm", "0,1"]);
  assert.deepEqual(rest("2026-12-21T19:59:00"), ["7:59 pm", "0,1"]);
  assert.deepEqual(rest("2026-12-21T20:01:00"), ["6:00 am", "1,2"]);
});

test("the switch sets the same one time the knob does", () => {
  const press = (text, tab) => {
    const now = guam(text);
    const days = sliderDays(now);
    const to = switchTo(now, days[tab], sliderRest(now, days[0]));
    return to && `${shortDate(to.day)} ${clockTime(to.minutes)}`;
  };
  assert.deepEqual(["05:30", "11:00", "14:01", "20:01"].map((t) => press(`2026-12-15T${t}:00`, 0)), [null, null, null, null]);
  assert.deepEqual(["05:30", "11:00", "14:01", "20:01"].map((t) => press(`2026-12-15T${t}:00`, 1)), ["Wed 16 6:00 am", "Wed 16 11:00 am", "Wed 16 6:00 am", "Thu 17 6:00 am"]);
});

test("the headline, the tickets and the slider's side name the same day, on both tabs", () => {
  for (const date of ["2026-12-15", "2026-12-16", "2026-12-19", "2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01"]) {
    for (const time of ["05:30", "11:00", "13:45", "14:01", "15:00", "19:59", "20:01"]) {
      const now = guam(`${date}T${time}:00`);
      const days = sliderDays(now);
      for (const day of days) {
        const to = switchTo(now, day, sliderRest(now, days[0]));
        const shown = to ? sliderClock(to.day, to.minutes) : now;
        const minutes = to ? to.minutes : sliderRest(now, day);
        const [, answer] = sliderSides(day)[minutes > CUTOFF ? 1 : 0];
        const [ticket] = breadTicket(now, shown).map(plain);
        const { headline } = to ? tryAt(now, shown) : opening(now);
        const at = `${date} ${time} ${shortDate(day)}`;
        if (answer === "Call first") {
          assert.match(headline, /Call/, at);
          assert.match(breadTicket(now, shown).join(" "), /Call first/, at);
        } else {
          assert.ok(ticket.startsWith(`Guaranteed ${answer.slice(0, 3)} `), `${at}: ${ticket}`);
          assert.ok(headline.includes(answer) || (headline.includes("tomorrow") && shown.breadDay === now.today + 1), `${at}: ${headline}`);
        }
      }
    }
  }
});

test("the closing line keeps the hour", () => {
  const says = (text) => plain(closing(guam(text)));
  assert.equal(says("2026-12-15T11:00:00"), "Order by 2 to be sure of bread tomorrow.");
  assert.equal(says("2026-12-15T14:01:00"), "Order by 2 tomorrow to be sure of bread Thursday.");
  assert.equal(says("2026-12-15T20:01:00"), "Order by 2 tomorrow to be sure of bread Thursday.");
  assert.equal(says("2026-12-24T11:00:00"), "Call to check pickup days.");
});

test("a cake's notice counts toward a holiday", () => {
  const on = (text, notice) => {
    const day = cakeHoliday(guam(text), notice);
    return day === null ? null : holidayOn(day);
  };
  assert.deepEqual([on("2026-12-24T11:00:00"), on("2026-12-25T11:00:00"), on("2026-12-26T11:00:00")], ["Christmas", "Christmas", null]);
  assert.deepEqual([on("2026-12-22T11:00:00"), on("2026-12-22T11:00:00", 3), on("2026-12-20T11:00:00", 4)], [null, "Christmas", null]);
});

test("a time tried on the slider, and the tickets that follow it", () => {
  const says = (now, chosen) => [tryAt(now, chosen).kicker, tryAt(now, chosen).headline, ...breadTicket(now, chosen), ...artisan(now, chosen).ticket].map(plain);
  const now = guam("2026-12-15T11:00:00");
  assert.deepEqual(says(now, sliderClock(now.today, 18 * 60 + 25)), ["If you order at 6:25 pm", "You’re sure of bread Thursday.", "Guaranteed Thu 17", "if ordered at 6:25 pm", "Earliest Thu 17", "if ordered at 6:25 pm"]);
  assert.deepEqual(says(now, sliderClock(now.today, 12 * 60)), ["If you order at 12:00 pm", "You’re sure of bread tomorrow.", "Guaranteed Wed 16", "if ordered at 12:00 pm", "Earliest Thu 17", "if ordered at 12:00 pm"]);
  assert.deepEqual(says(now, sliderClock(now.today + 1, 10 * 60)), ["If you order at 10:00 am tomorrow", "You’re sure of bread Thursday.", "Guaranteed Thu 17", "if ordered Wed 10:00 am", "Earliest Fri 18", "if ordered Wed 10:00 am"]);
  assert.deepEqual(says(now, sliderClock(now.today, LAST)).slice(0, 5), ["If you order at 7:55 pm", "You’re sure of bread Thursday.", "Guaranteed Thu 17", "if ordered at 7:55 pm", "Earliest Thu 17"]);
});

test("a time that has gone by says so, and gives the next one", () => {
  const now = guam("2026-12-15T15:00:00");
  const early = tryAt(now, sliderClock(now.today, 13 * 60));
  assert.deepEqual([early.kicker, early.headline, early.line].map(plain), ["If you’d ordered at 1:00 pm", "You’d be sure of bread tomorrow.", "It’s 3:00 pm now, so order by 2 tomorrow for Thursday."]);
  const morning = guam("2026-12-15T11:00:00");
  const earlier = tryAt(morning, sliderClock(morning.today, 9 * 60));
  assert.deepEqual([earlier.headline, earlier.line].map(plain), ["You’d be sure of bread tomorrow.", "Still time: order by 2, with a deposit."]);
  assert.deepEqual(breadTicket(now, sliderClock(now.today, 13 * 60)).map(plain), ["Guaranteed Wed 16", "if you’d ordered at 1:00 pm"]);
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

test("the last order on the slider is 7:55, and 8 pm is closed", () => {
  assert.equal(clockTime(LAST), "7:55 pm");
  const at = guam("2026-12-27T11:00:00");
  // However far it's pushed, the time tried is one the shop is open.
  for (const minutes of [LAST, CLOSES, CLOSES + 30]) {
    const tried = sliderClock(at.today, minutes);
    assert.ok(tried.minutes < CLOSES);
    assert.equal(tried.phase, "after-cutoff");
  }
  const eight = guam("2026-12-27T20:00:00");
  assert.deepEqual([doors(eight), doorsNote(eight), opening(eight).kicker].map(plain), ["closed", "Closed now, opens at 6 am", "8:00 pm. Closed until 6 am."]);
  assert.deepEqual(sliderDays(eight), [eight.today + 1, eight.today + 2]);
  assert.equal(clockTime(sliderRest(guam("2026-12-27T19:59:00"), at.today)), "7:59 pm");
});

test("December 30 at 4 pm, slid back to the morning, doesn't promise New Year's Day", () => {
  const now = guam("2026-12-30T16:00:00");
  for (const minutes of [OPENS, 10 * 60, CUTOFF]) {
    const { headline, line } = tryAt(now, sliderClock(now.today, minutes));
    assert.equal(plain(headline), "You’d be sure of bread tomorrow.");
    assert.equal(plain(line), "It’s 4:00 pm now. Friday is New Year’s Day, so call to check pickup days.");
  }
});

test("no line on the slider ever promises pickup on a big holiday, for a year", () => {
  const start = guam("2026-06-01T12:00:00").today;
  for (let day = start; day < start + 400; day++) {
    for (const minutes of [11 * 60, 16 * 60]) {
      const now = { ...sliderClock(day, minutes) };
      for (const tried of [OPENS, 10 * 60, CUTOFF, 15 * 60, LAST]) {
        for (const on of sliderDays(now)) {
          const { headline, line } = tryAt(now, sliderClock(on, tried));
          const promised = /sure of bread (\S+)\./.exec(plain(headline))?.[1];
          const next = /for (\w+day)\.$/.exec(plain(line))?.[1];
          for (const name of [promised, next].filter(Boolean)) {
            const pickup = name === "tomorrow" ? day + 1 : name === "today" ? day : [1, 2, 3, 4, 5, 6, 7].map((n) => day + n).find((d) => longDate(d).startsWith(name));
            assert.equal(holidayOn(pickup), null, `${longDate(day)} ${clockTime(minutes)} tried ${clockTime(tried)}: ${headline} ${line}`);
          }
        }
      }
    }
  }
});

test("5 am on a holiday is before opening, and still a holiday", () => {
  const early = guam("2026-12-25T05:00:00");
  assert.deepEqual([doors(early), holidayToday(early), doorsNote(early)], ["closed", "Christmas", "Closed now. Today is Christmas"]);
  assert.deepEqual([opening(early).kicker, opening(early).headline, opening(early).action], ["5:00 am on Christmas", "Call before you come.", "breads"]);
  assert.equal(doors(guam("2026-12-25T06:00:00")), "holiday");
  assert.equal(holidayToday(guam("2026-12-25T20:00:00")), null);
});

test("December 31 at 9 pm, Home says to call first like Breads does", () => {
  const night = guam("2026-12-31T21:00:00");
  assert.equal(longDate(callDay(night)), "Friday, January 1");
  assert.equal(callDay(guam("2026-12-31T19:59:00")), null);
  assert.equal(longDate(callDay(guam("2027-01-01T05:00:00"))), "Friday, January 1");
  assert.equal(callDay(guam("2027-01-01T20:00:00")), null);
});

test("a custom cake's four days of notice reach New Year's Day from December 28", () => {
  const on = (text) => cakeHoliday(guam(text), 4);
  assert.deepEqual(["2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31"].map((d) => on(`${d}T11:00:00`) !== null), [false, true, true, true, true]);
});

test("donuts: made today on ordinary days, and only usually on or before a big holiday", () => {
  const says = (text) => {
    const { headline, note } = donutHeadline(guam(text));
    return [headline, note].filter(Boolean).join(" ");
  };
  assert.equal(says("2026-12-22T11:00:00"), "Ube is made today.");
  assert.equal(says("2026-12-26T11:00:00"), "Maple bacon is made tomorrow.");
  assert.equal(says("2026-12-25T11:00:00"), "Maple bacon is next, on Sunday.");
  assert.equal(says("2027-03-28T11:00:00"), "Usually maple bacon on Sundays. Call first today. Today is Easter Sunday.");
  assert.equal(says("2027-03-27T11:00:00"), "Usually maple bacon on Sundays. Call first tomorrow. Tomorrow is Easter Sunday.");
  assert.equal(says("2026-11-26T11:00:00"), "Usually ube on Thursdays. Call first today. Today is Thanksgiving.");
  assert.equal(says("2027-07-04T11:00:00"), "Usually maple bacon on Sundays. Call first today. Today is Independence Day.");
  assert.equal(says("2027-07-21T11:00:00"), "Usually maple bacon on Wednesdays. Call first today. Today is Liberation Day.");
  assert.equal(says("2026-12-31T11:00:00"), "Usually ube on Thursdays. Call first today. Tomorrow is New Year’s Day.");
  const start = guam("2026-06-01T12:00:00").today;
  for (let day = start; day < start + 800; day++) {
    const { headline } = donutHeadline(sliderClock(day, 11 * 60));
    if (holidayOn(day)) assert.doesNotMatch(headline, /made today/, longDate(day));
    if (holidayOn(day + 1)) assert.doesNotMatch(headline, /is made/, longDate(day));
  }
});

test("a date somebody types is the next one of those", () => {
  const from = guam("2026-12-26T11:00:00").today;
  const on = (date, month) => longDate(dayNumber(from, date, month));
  assert.deepEqual([on(30), on(26), on(2), on(1, 1), on(25, 12), on(31, 3)], ["Wednesday, December 30", "Saturday, December 26", "Saturday, January 2", "Friday, January 1", "Saturday, December 25", "Wednesday, March 31"]);
  assert.equal(dayNumber(from, 31, 2), undefined);
});
