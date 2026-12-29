// Run: node --test src/sites/crown-bakery/rules.test.mjs
// The bakery's rules, and proof that every place on the site that names a day says the same thing.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { after, test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true, include: [] } });
after(() => vite.close());
const load = (file) => vite.ssrLoadModule(`/src/sites/crown-bakery/${file}`);
const { rule, holidayLine, limitLines, crossed } = await load("rules.ts");
const { CLOSES, CUTOFF, holidayOn, longDate, orderClock, orderClockAt, shortDate, weekday, weekdayIndex } = await load("order-clock.ts");
const say = await load("opening.ts");
const { question, cautions, message } = await load("question.ts");
const { pages, custom } = await load("menu.ts");
const { SIZES, aboutSize } = await load("sizes.ts");
const { dayIn } = await load("days.ts");
const { find } = await load("search.ts");
const drafts = await load("draft.ts");

const plain = (text) => text.replace(/\u00a0/g, " ").replace(/\u2060/g, "");
const guam = (text) => orderClock(new Date(`${text}+10:00`));
const day = (text) => guam(`${text}T12:00:00`).today;
const item = (page, full) => pages[page].items.find((it) => it.full === full);
const PULLMAN = item("breads", "Pullman White");
const BAGUETTE = item("breads", "French Baguette");
const GERMAN = item("cakes", "German Chocolate Cake");
const UBE_CHEESECAKE = item("cakes", "Ube Cheesecake");
const CHEESECAKE = item("cakes", "Cheesecake");
const CARROT = item("cakes", "Carrot Cake");
const MAPLE = item("donuts", "Maple Bacon");
const UBE = item("donuts", "Ube (with Ube Cream or Toasted Coconut)");
const [NINE, EIGHT, TWELVE, EIGHTEEN] = SIZES.map(({ name }) => name);
/** Everything in the way of a day, by kind. */
const kinds = (it, asked, at, more = {}) => rule({ item: it, day: asked, at: guam(at), ...more }).limits.map(({ kind }) => kind).join(" ");
const lines = (it, asked, at, more = {}) => limitLines([it], { day: asked, at: guam(at), ...more }).map(plain);

test("the promise: by 2:00 pm for the next day, from 2:01 for the day after", () => {
  const promise = (at) => Object.values(rule({ item: PULLMAN, at: guam(at) }).promise).map((d) => plain(longDate(d)));
  assert.deepEqual(promise("2027-01-11T06:00:00"), ["Monday, January 11", "Tuesday, January 12"]);
  assert.deepEqual(promise("2027-01-11T14:00:59"), ["Monday, January 11", "Tuesday, January 12"]);
  assert.deepEqual(promise("2027-01-11T14:01:00"), ["Tuesday, January 12", "Wednesday, January 13"]);
  assert.deepEqual(promise("2027-01-11T23:59:00"), ["Tuesday, January 12", "Wednesday, January 13"]);
  // Midnight starts a new order day, so the answer doesn't move.
  assert.deepEqual(promise("2027-01-12T00:00:00"), ["Tuesday, January 12", "Wednesday, January 13"]);
});

test("only standard bread has a promise", () => {
  for (const [page, { items }] of Object.entries(pages)) for (const it of items) assert.equal(!!rule({ item: it, at: guam("2027-01-11T10:00:00") }).promise, page === "breads" && it.lead === "next", it.full);
});

test("artisan is two days from the day it's ordered, and past 2 it's one to check", () => {
  const at = (text) => rule({ item: BAGUETTE, at: guam(text) });
  assert.deepEqual([at("2027-01-11T10:00:00").earliest, at("2027-01-11T10:00:00").check], [day("2027-01-13"), false]);
  assert.deepEqual([at("2027-01-11T15:00:00").earliest, at("2027-01-11T15:00:00").check], [day("2027-01-13"), true]);
  assert.deepEqual([at("2027-01-11T20:00:00").earliest, at("2027-01-11T20:00:00").check], [day("2027-01-14"), false]);
});

test("cake notice follows the flavor and the size", () => {
  const at = guam("2027-01-11T10:00:00");
  const notice = (it, size) => rule({ item: it, size, at }).notice;
  assert.deepEqual([NINE, EIGHT, EIGHTEEN].map((s) => notice(GERMAN, s)), [3, 3, 3]);
  assert.deepEqual([undefined, NINE, EIGHT, TWELVE].map((s) => notice(CARROT, s)), [null, null, 3, 3]);
  assert.deepEqual([NINE, TWELVE].map((s) => notice(CHEESECAKE, s)), [null, 4]);
  assert.equal(notice(item("cakes", "Chiffon Cake"), EIGHT), null);
});

test("a day that can't work is named with the bakery's rule, and one that can isn't", () => {
  const today = day("2027-01-11");
  const M10 = "2027-01-11T10:00:00";
  for (const it of [GERMAN, UBE_CHEESECAKE]) assert.deepEqual([today, today + 1, today + 2, today + 3].map((d) => kinds(it, d, M10, { size: NINE })), ["too-soon", "too-soon", "too-soon", ""]);
  assert.deepEqual([kinds(CARROT, today, M10, { size: NINE }), kinds(CARROT, today + 1, M10, { size: EIGHT })], ["notice", "too-soon"]);
  assert.deepEqual([kinds(PULLMAN, today, M10), kinds(PULLMAN, today + 1, M10), kinds(PULLMAN, today + 1, "2027-01-11T15:00:00"), kinds(PULLMAN, today, "2027-01-11T20:00:00")], ["", "", "late", "closed"]);
  assert.deepEqual([kinds(BAGUETTE, today + 1, M10), kinds(BAGUETTE, today + 2, M10), kinds(BAGUETTE, today + 2, "2027-01-11T15:00:00")], ["too-soon", "", "check"]);
  assert.equal(kinds(MAPLE, today, M10), "not-made");
  assert.equal(kinds(MAPLE, day("2026-12-16"), "2026-12-16T20:01:00"), "closed not-made");
  assert.equal(kinds(custom, today + 1, M10, { photo: true }), "notice photo");
  assert.equal(kinds(PULLMAN, day("2027-01-01"), "2026-12-31T10:00:00"), "holiday");
  assert.equal(kinds(UBE, day("2026-12-31"), "2026-12-30T21:00:00"), "holiday");
});

test("two limits at once are both said, and a holiday is never guaranteed", () => {
  const NEW_YEAR = "Friday, January 1 is New Year’s Day. The shop is open most holidays, so call first.";
  assert.deepEqual(lines(GERMAN, day("2027-01-01"), "2026-12-31T10:00:00"), [NEW_YEAR, "Any size needs 3 days, so Sunday, January 3 at the earliest."]);
  assert.deepEqual(lines(PULLMAN, day("2026-12-31"), "2026-12-30T15:00:00"), [NEW_YEAR, "Thursday’s guarantee has passed."]);
  assert.deepEqual(lines(BAGUETTE, day("2026-12-30"), "2026-12-29T20:30:00"), [NEW_YEAR, "Artisan breads take two days, so Friday, January 1 at the earliest."]);
  assert.deepEqual(lines(UBE, day("2026-12-30"), "2026-12-29T20:30:00"), ["Made on Tuesday and Thursday, not Wednesday. Next is Thursday, December 31.", NEW_YEAR]);
});

test("a size nobody picked isn't said to need days", () => {
  const monday = day("2026-12-28");
  assert.deepEqual(lines(CARROT, monday, "2026-12-26T17:41:00"), ["Sizes from 8 × 12 need 3 days, so Tuesday, December 29 at the earliest."]);
  assert.deepEqual(lines(CARROT, monday, "2026-12-26T17:41:00", { size: TWELVE }), ["This size needs 3 days, so Tuesday, December 29 at the earliest."]);
  assert.deepEqual(lines(CARROT, monday, "2026-12-26T17:41:00", { size: NINE }).map(plain), ["Ask about availability for the 9-inch round."]);
});

test("2 pm and closing are passed only when they really are", () => {
  const over = (a, b) => crossed(guam(a), guam(b));
  assert.equal(over("2027-01-11T11:00:00", "2027-01-11T11:00:00"), null);
  assert.equal(over("2027-01-11T14:00:00", "2027-01-11T14:00:30"), null);
  assert.equal(over("2027-01-11T13:59:00", "2027-01-11T14:01:00"), "cutoff");
  assert.equal(over("2027-01-11T15:00:00", "2027-01-11T19:59:00"), null);
  assert.equal(over("2027-01-11T19:59:00", "2027-01-11T20:00:00"), "closing");
  assert.equal(over("2027-01-11T21:00:00", "2027-01-12T05:00:00"), null);
  assert.equal(over("2027-01-11T21:00:00", "2027-01-12T14:01:00"), "cutoff");
});

/** Every weekday-and-date in a text, as a day near this time. */
function daysIn(text, at) {
  const long = [...plain(text).matchAll(/(?:Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day, [A-Z][a-z]+ \d{1,2}/g)].map((m) => m[0]);
  return long.map((name) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => at.today + n).find((d) => plain(longDate(d)) === name));
}
const named = (d, at) => (d === at.today ? "today" : d === at.today + 1 ? "tomorrow" : weekday(d));

/** The bakery's rules worked out again here, from the published words and a calendar, so the site is checked against something else. */
function truth(it, { size, day: asked, at }) {
  const placed = at.minutes < CLOSES ? at.today : at.today + 1;
  const order = at.minutes <= CUTOFF ? at.today : at.today + 1;
  const large = size && !size.startsWith("9");
  const needs = it.lead === "artisan" ? 2 : it.notice ? (it.notice.from && size && !large ? 0 : it.notice.days) : 0;
  const slow = it.lead === "next" ? (at.minutes > CUTOFF && at.minutes < CLOSES ? 2 : 1) : needs || (it.custom || size?.startsWith("18") ? 4 : 0);
  let next = placed;
  if (it.days) while (!it.days.includes(weekdayIndex(next))) next++;
  const first = it.lead === "next" ? order + 1 : it.days ? next : placed + slow;
  const made = !it.days || it.days.includes(weekdayIndex(asked ?? next));
  const near = (pickup) => { for (let d = Math.min(pickup, Math.max(placed, pickup - slow)); d <= pickup + 1; d++) if (holidayOn(d)) return d; return null; };
  const late = it.lead === "next" && asked > at.today && asked < first;
  const early = needs > 0 && asked < placed + needs;
  const closed = asked === at.today && at.minutes >= CLOSES;
  const proposed = asked === undefined ? [first] : [asked, ...(late ? [first] : []), ...(early ? [placed + needs] : []), ...(it.days && (!made || closed) ? [next] : [])];
  return { first, order, placed, needs, late, early, made, closed, holiday: proposed.map(near).find((h) => h !== null) ?? null };
}
/** A line that names its item, without the name. */
const bare = (line) => plain(line).replace(/^[A-Z][^.:]*?: (?=[a-z])/, "").replace(/^./, (c) => c.toUpperCase());

/** The times the three reports used, and both sides of each change on the clock from December 29 to January 2. */
const MOMENTS = [
  ..."2026-12-26T10:00 2026-12-26T11:05 2026-12-26T13:45 2026-12-26T14:00 2026-12-26T14:01 2026-12-26T17:30 2026-12-26T17:41 2026-12-26T19:59 2026-12-26T20:00 2026-12-26T20:30 2027-01-12T10:30 2027-01-12T14:00 2027-01-12T14:01 2027-01-13T17:30 2027-01-13T20:00 2027-01-13T21:15 2027-01-14T05:15 2027-07-04T10:30 2027-11-25T10:30".split(" ").map((at) => guam(`${at}:00`)),
  ...[0, 1, 2, 3, 4].flatMap((d) => [0, 359, 360, 630, 840, 841, 900, 1199, 1200, 1230].map((minutes) => orderClockAt(day("2026-12-29") + d, minutes))),
];
const FIVE = [[PULLMAN], [BAGUETTE], [UBE], [GERMAN], [item("cakes", "Chiffon Cake"), EIGHTEEN], [CARROT, TWELVE], [CARROT]];

test("one date rule: search, the item's sheet, the general sheet and Preview agree with the calendar, for every day asked", () => {
  let checks = 0;
  for (const at of MOMENTS) for (const [it, size] of FIVE) for (let n = 0; n <= 6; n++) {
    const asked = at.today + n;
    const words = n === 0 ? "today" : n === 1 ? "tomorrow" : plain(longDate(asked));
    const typed = `${size ? `${plain(size).replace(" × ", "x").replace(" in", "")} ` : ""}${it.full.replace(/ \(.*/, "")} ${words}`;
    const where = `${plain(longDate(at.today))} ${at.minutes}: ${typed}`;
    const { rows, dates } = find(it.page, typed, at);
    assert.ok(rows.includes(it), where);
    const about = { kind: "item", item: it, typed };
    const sheet = cautions(about, at, { question: typed });
    const general = cautions({ kind: "search", page: it.page, words: typed }, at, { question: typed });
    // Preview prints the same lines, and nothing of ours is in the message.
    assert.equal(message(question(about, at), { question: typed, name: "Ana", reply: "1" }), `${question(about, at).title.replace("Ask about", "About")}\n\nQuestion from the website:\n${typed}\n\nAna · 1`);
    // Tapped fields say it too: the same day and size, with no words typed.
    if (question(about, at).when) assert.deepEqual(cautions({ kind: "item", item: it }, at, { question: question({ kind: "item", item: it }, at).text, day: words, size }), sheet, where);
    assert.deepEqual(general, dates, where);
    const right = truth(it, { size, day: asked, at });
    for (const line of sheet) assert.ok(dates.some((other) => bare(other) === plain(line)), `${where}: ${line} / ${dates}`);
    const said = sheet.map(plain).join(" ");
    checks++;
    assert.equal(said.includes("so call first"), right.holiday !== null, `${where}: ${said}`);
    if (right.holiday !== null) assert.ok(said.includes(plain(holidayLine(right.holiday))), `${where}: ${said}`);
    // The only day ever called guaranteed is the promised one, and never one on or next to a big holiday.
    const sure = /deposit by 2 pm \w+day for (\w+day)\./.exec(said)?.[1];
    if (sure) assert.ok(sure === longDate(right.first).split(",")[0] && ![-1, 0, 1].some((d) => holidayOn(right.first + d)), `${where}: ${said}`);
    assert.equal(/at the earliest/.test(said), right.early, `${where}: ${said}`);
    if (right.early) assert.ok(said.includes(`${right.needs === 2 ? "two" : right.needs} days, so ${plain(longDate(right.placed + right.needs))} at the earliest`), `${where}: ${said}`);
    assert.equal(/day’s guarantee has passed/.test(said), !!right.late, `${where}: ${said}`);
    if (right.late && right.holiday === null) assert.ok(sure === longDate(right.first).split(",")[0], `${where}: ${said}`);
    assert.equal(/Made on/.test(said), !!it.days && (!right.made || right.closed), `${where}: ${said}`);
    assert.equal(/has closed/.test(said), right.closed, `${where}: ${said}`);
  }
  assert.ok(checks > 1500, String(checks));
});

test("with no day asked: the headline, footer, slider, tickets, strip, sheets and pages agree with the calendar", () => {
  for (const at of MOMENTS) {
    const where = `${plain(longDate(at.today))} ${at.minutes}`;
    const bread = truth(PULLMAN, { at });
    const open = say.opening(at);
    const page = plain([...Object.values(open), say.closing(at), say.tryAt(at, at), say.pickupAt(at), ...say.breadTicket(at, at)].join(" "));
    if (bread.holiday !== null) {
      assert.doesNotMatch(page, /guaranteed|pickup:/i, where);
      for (const text of [open.rule, say.closing(at), say.tryAt(at, at), say.pickupAt(at), say.breadTicket(at, at)[0]]) assert.match(text, /call/i, where);
    } else {
      const promise = `${weekday(bread.first)} pickup`;
      for (const text of [say.closing(at), say.tryAt(at, at), say.pickupAt(at), say.promiseTerms(at), ...(/Call/.test(open.rule) ? [] : [open.rule])]) assert.ok(plain(text).includes(promise), `${where}: ${text}`);
      for (const text of [say.closing(at), say.promiseTerms(at)]) assert.ok(plain(text).includes(`by 2 pm ${bread.order === at.today ? "today" : weekday(bread.order)}`), `${where}: ${text}`);
      assert.equal(plain(say.breadTicket(at, at)[0]), `Guaranteed ${plain(shortDate(bread.first))}`);
    }
    const firm = truth(BAGUETTE, { at });
    const art = say.artisan(at);
    assert.equal(art.day, firm.first);
    assert.equal(art.ticket[0], firm.holiday === null ? `Earliest ${shortDate(firm.first)}` : "Call first", where);
    const ube = truth(UBE, { at });
    const { days: week, lines: notes } = say.donutWeek(at);
    const cell = week.find((one) => one.day === ube.first);
    assert.deepEqual([cell.made, cell.call], ["Ube", ube.holiday !== null], where);
    // The holiday and the day before it are both marked, and one line says why.
    for (const one of week) assert.equal(one.call, holidayOn(one.day) !== null || holidayOn(one.day + 1) !== null, where);
    assert.equal(notes.length > 0, week.some(({ call }) => call), where);
    const first = week.find(({ made }) => made);
    assert.equal(/Call first/.test(say.donutHeadline(at)), first.call, where);
    for (const [it, size] of FIVE) {
      const about = { kind: "item", item: it };
      const sheet = question(about, at);
      const right = truth(it, { at, size });
      const lines = cautions(about, at, { question: sheet.text, size }).map(plain);
      assert.deepEqual(lines, right.holiday === null ? [] : [plain(holidayLine(right.holiday))], `${where} ${it.full}`);
      const rows = plain(`${sheet.rows.flat().join(" ")} ${sheet.offers.join(" ")}`);
      if (right.holiday !== null) assert.doesNotMatch(rows, /guaranteed/, where);
      else if (it.lead === "next") assert.ok(rows.includes(`${weekday(right.first)} pickup Order with a deposit`) && rows.includes(plain(longDate(right.first))), `${where}: ${rows}`);
      else if (it.lead === "artisan" || it.days) assert.ok(rows.includes(plain(longDate(right.first))), `${where}: ${rows}`);
    }
    // The general sheet for bread carries the same caution.
    assert.equal(cautions({ kind: "search", page: "breads", words: "naan" }, at, { question: "naan" }).length > 0, bread.holiday !== null, where);
  }
});

test("every item, at every one of those times, never promises a day it can't", () => {
  for (const at of MOMENTS) for (const { items } of Object.values(pages)) for (const it of items) {
    // Cupcake cakes and cake pops are decorated to order, like a custom cake.
    const { holiday } = truth({ ...it, custom: it.custom || (it.group === "For a party" && !it.stocked) }, { at });
    const about = { kind: "item", item: it };
    const sheet = question(about, at);
    const all = plain(`${sheet.rows.flat().join(" ")} ${sheet.text} ${sheet.offers.join(" ")} ${cautions(about, at, { question: sheet.text }).join(" ")}`);
    assert.equal(/so call first/.test(all), holiday !== null, `${it.full} ${at.minutes}: ${all}`);
    assert.equal(/guaranteed/.test(all), it.lead === "next" && holiday === null, all);
  }
});

test("the slider, at every five minutes of the day, for every real hour", () => {
  for (let hour = 0; hour < 24; hour++) {
    const now = orderClockAt(day("2027-01-13"), hour * 60 + 7);
    const on = say.sliderDay(now);
    for (let minutes = 360; minutes < CLOSES; minutes += 5) {
      const shown = orderClockAt(on, minutes);
      const { promise } = rule({ item: say.BREAD, at: shown });
      const said = plain(say.tryAt(now, shown));
      const past = on === now.today && minutes < now.minutes;
      const gone = past && now.minutes > CUTOFF && minutes <= CUTOFF;
      if (gone) assert.match(said, /^Orders in by 2 are for tomorrow\. It’s .* now, so yours is for Friday\.$/);
      else assert.ok(said.includes(`${weekday(promise.day)} pickup: order bread by 2 pm`), said);
      assert.match(plain(say.breadTicket(now, shown).join(" ")), new RegExp(`Guaranteed ${plain(shortDate(promise.day))} (?:if ordered|order) by 2`));
      if (minutes > CUTOFF) assert.match(say.artisan(now, shown).ticket[1], /call to check/);
      if (minutes > CUTOFF && !past) assert.match(said, /^That’s past 2\. /);
    }
  }
});

test("a big holiday from the day of the order to the day after pickup always says to call, everywhere", () => {
  const { formFor } = drafts;
  const holidays = Array.from({ length: 400 }, (_, n) => day("2026-12-20") + n).filter((d) => holidayOn(d));
  assert.ok(holidays.length >= 7, String(holidays.length));
  for (const holiday of holidays) for (const d of [-3, -2, -1, 0, 1]) for (const minutes of [300, 600, 840, 841, 900, 1199, 1200, 1290]) {
    const at = orderClockAt(holiday + d, minutes);
    const where = `${plain(longDate(holiday))} ${d} ${minutes}`;
    const placed = minutes < CLOSES ? at.today : at.today + 1;
    const pickup = (minutes <= CUTOFF ? at.today : at.today + 1) + 1;
    const near = Array.from({ length: pickup + 1 - placed + 1 }, (_, i) => placed + i).some((one) => holidayOn(one) !== null);
    const open = say.opening(at);
    const sheet = formFor({ kind: "item", item: PULLMAN }, {}, at);
    const said = { ticket: say.breadTicket(at, at).join(" "), footer: say.closing(at), sheet: [...sheet.about.rows.flat(), ...sheet.offers, ...sheet.notes].join(" "), home: `${open.rule} ${open.line}` };
    assert.equal(open.headline, "Fresh bread, baked daily in Barrigada.", where);
    for (const [place, text] of Object.entries(said)) {
      if (near) assert.ok(/call|close/i.test(text) && !/guaranteed|it’s guaranteed/i.test(text), `${where}, ${place}: ${text}`);
      assert.doesNotMatch(text, /open today\? If not/i, where);
    }
    if (!near) assert.match(said.ticket, /Guaranteed/, where);
    // And at every place on the slider.
    const on = say.sliderDay(at);
    // It starts on the first day that says something, and stays on today while any time on it does.
    const clear = (from, to) => say.breadTicket(at, orderClockAt(from, to))[0] !== "Call first";
    assert.ok([360, 840, 1195].some((to) => clear(on, to)), where);
    for (let from = placed; from < on; from++) assert.ok(![360, 840, 841, 1195].some((to) => clear(from, to)), where);
    for (let to = 360; to < CLOSES; to += 15) {
      const shown = orderClockAt(on, to);
      const ready = (to <= CUTOFF ? on : on + 1) + 1;
      const close = Array.from({ length: ready + 1 - on + 1 }, (_, i) => on + i).some((one) => holidayOn(one) !== null);
      assert.equal(/Call first/.test(say.breadTicket(at, shown)[0]), close, `${where}, slider ${to}`);
      assert.equal(/Call to check/i.test(say.tryAt(at, shown)), close || /call to check/i.test(say.tryAt(at, shown)), where);
      if (close) assert.doesNotMatch(say.tryAt(at, shown), /pickup: order/, `${where}, slider ${to}`);
    }
  }
});

test("a sheet opened with the slider moved is about now, says so, and offers the other day", () => {
  const { formFor } = drafts;
  const now = guam("2027-01-10T21:00:00"); // Sunday night. The slider is on Monday.
  const { about, words, offers } = formFor({ kind: "item", item: PULLMAN }, {}, now, orderClockAt(now.today + 1, 16 * 60 + 25));
  const rows = Object.fromEntries(about.rows.map(([label, value]) => [plain(label), plain(value)]));
  assert.match(rows["Ordering now"], /^Tuesday pickup\. Order with a deposit by 2 pm Monday/);
  assert.match(rows["Ordering tomorrow at 4:25 pm"], /^Wednesday pickup\. Order with a deposit by 2 pm Tuesday/);
  assert.equal(words, "");
  assert.deepEqual(offers.map(plain), ["What does it cost, and do I need to order ahead?", "Can I order this for pickup on Tuesday, January 12?", "Can I order this for pickup on Wednesday, January 13?"]);
  // Earlier today can't be ordered any more, so only now is on the sheet.
  const late = guam("2027-01-11T15:00:00");
  assert.deepEqual(formFor({ kind: "item", item: PULLMAN }, {}, late, orderClockAt(late.today, 600)).about.rows.filter(([label]) => /Ordering/.test(label)).length, 1);
  assert.deepEqual(question({ kind: "item", item: BAGUETTE }, late).rows.find(([label]) => label === "Order"), ["Order", "Two days ahead. Ask about the deposit"]);
});

test("the lines the graders caught", () => {
  for (const [at, wrong, right] of [["2026-12-24T21:00:00", "It’s Christmas", "Tomorrow is Christmas"], ["2026-12-31T21:00:00", "It’s New Year", "Tomorrow is New Year’s Day"]]) {
    const now = guam(at);
    assert.equal(say.holidayNote(say.callDay(now), now.today), right);
    assert.ok(!Object.values(say.opening(now)).join(" ").includes(wrong));
  }
  assert.equal(say.donutHeadline(guam("2026-12-30T21:00:00")), "Usually ube on Thursdays. Call first tomorrow.");
  assert.deepEqual(say.donutWeek(guam("2026-12-26T17:41:00")).lines.map(plain), ["Fri is New Year’s Day: call first Thu and Fri."]);
  const late = say.opening(guam("2026-12-26T17:41:00"));
  assert.deepEqual([late.headline, late.rule, late.line].map(plain), ["Fresh bread, baked daily in Barrigada.", "Monday pickup: order bread by 2 pm Sunday.", "Most varieties are in the shop. A deposit guarantees yours. Artisan takes two days."]);
  assert.equal(plain(late.kicker), "5:41 pm. Open until 8.");
  assert.equal(plain(say.opening(guam("2027-01-11T05:45:00")).rule), "Tuesday pickup: order bread by 2 pm today.");
  // The holiday is in the small line and over the shelf, and the slider starts past it.
  const eve = guam("2026-12-29T10:00:00");
  assert.equal(say.artisan(eve).line, `Earliest ${longDate(day("2026-12-31"))}. Call first, it’s New Year’s Eve.`);
  assert.deepEqual(say.artisan(eve).ticket.map(plain), ["Call first", "for Thu 31"]);
  const near = guam("2026-12-30T10:00:00");
  assert.deepEqual([say.opening(near).rule, say.opening(near).line], ["Call to check pickup days.", "Tomorrow is New Year’s Eve, and Friday is New Year’s Day. The shop is open most holidays."]);
  // Breads and Visit give the same artisan day as Home.
  assert.equal(say.artisanLine(near), `Friday is New Year’s Day, so call first. After the holiday, the earliest is ${longDate(day("2027-01-04"))}.`);
  assert.equal(say.sliderDay(near), day("2027-01-02"));
  assert.equal(plain(say.tryLine(near)), "Order by 2 pm Saturday, pick up Sunday. Before that, call first: Friday is New Year’s Day.");
  assert.match(plain(say.tryLine(guam("2026-12-31T10:00:00"))), /call first: tomorrow is New Year’s Day\.$/);
  assert.doesNotMatch(say.breadTicket(near, near).join(" "), /New Year/);
});

test("the three scallops on Home: the next order, and the days it's for", () => {
  const scallops = (at) => Object.values(say.nextPickup(guam(at))).map((d) => d && plain(shortDate(d)));
  // An ordinary week, on both sides of 2 pm: the same days as the promise in the headline over them.
  assert.deepEqual(scallops("2027-01-11T10:00:00"), [day("2027-01-11"), day("2027-01-12"), day("2027-01-13")].map((d) => plain(shortDate(d))));
  assert.deepEqual(scallops("2027-01-11T15:00:00"), [day("2027-01-12"), day("2027-01-13"), day("2027-01-14")].map((d) => plain(shortDate(d))));
  // Near a big holiday they start past it, on the day the bakery's rule is clear again.
  assert.deepEqual(scallops("2026-12-30T10:00:00"), [day("2027-01-02"), day("2027-01-03"), day("2027-01-04")].map((d) => plain(shortDate(d))));
  // Any hour of the year: never a big holiday, and never sooner than the rule allows.
  for (let on = day("2026-12-20"); on < day("2027-12-31"); on++) {
    for (const minutes of [300, 600, 841, 1230]) {
      const at = orderClockAt(on, minutes);
      const { by, day: ready, artisan } = say.nextPickup(at);
      const { holiday, promise } = rule({ item: PULLMAN, at });
      if (holiday === null) assert.deepEqual({ by, day: ready }, promise);
      assert.ok(by >= on && ready === by + 1 && !holidayOn(by) && !holidayOn(ready), `${longDate(on)} ${minutes}`);
      assert.ok(artisan === null || say.breadHoliday(at) === null && say.artisan(at).holiday === null || say.artisanLine(at).endsWith(`the earliest is ${longDate(artisan)}.`), `${longDate(on)} ${minutes}: ${say.artisanLine(at)}`);
      if (artisan !== null) assert.ok(artisan >= by + 2 && !holidayOn(artisan), `${longDate(on)} ${minutes}`);
    }
  }
});

test("a typed day is a real day", () => {
  const now = guam("2026-12-31T21:00:00"); // A Thursday, closed.
  const on = (text) => { const found = dayIn(text, now); return found?.day === undefined ? null : plain(longDate(found.day)); };
  assert.deepEqual(["today", "for tomorrow", "Friday", "thursday 3 pm", "wenesday", "Jan 15", "1/2", "by the 5th", "new year's eve", "christmas", "Thursday, December 31", "Friday January 1"].map(on), ["Thursday, December 31", "Friday, January 1", "Friday, January 1", "Thursday, January 7", "Wednesday, January 6", "Friday, January 15", "Saturday, January 2", "Tuesday, January 5", "Thursday, December 31", "Saturday, December 25", "Thursday, December 31", "Friday, January 1"]);
  assert.deepEqual(["every monday", "next friday", "next fri", "next week friday", "monday and thursday", "this weekend", "7th birthday", "rye", "my mom's 30th", "for her 21st", "sister's 12th", "70th", "my dads 60th"].map(on), Array(13).fill(null));
});

test("search answers a question about opening on a holiday with the holiday, and nothing else", () => {
  const eve = guam("2026-12-31T10:00:00");
  for (const page of Object.keys(pages)) {
    for (const query of ["are you open tomorrow?", "Are you open on New Year's Day", "holiday hours", "open jan 1?"]) {
      const { heading, rows, notes } = find(page, query, eve);
      assert.deepEqual([rows.length, notes], [0, []]);
      if (!/holiday hours/.test(query)) assert.match(plain(heading), /^Tomorrow is New Year’s Day\. The shop is open most holidays, so call first\.$/);
    }
  }
});

test("Easter and Thanksgiving, for years ahead", () => {
  const easters = ["2026-04-05", "2027-03-28", "2028-04-16", "2029-04-01", "2030-04-21"];
  assert.deepEqual(easters.map((d) => holidayOn(day(d))), easters.map(() => "Easter Sunday"));
  for (const d of ["2026-11-26", "2027-11-25", "2028-11-23"]) assert.deepEqual([holidayOn(day(d)), weekdayIndex(day(d))], ["Thanksgiving", 4]);
});

test("Guam's clock is the same on a device set anywhere", () => {
  const at = "2026-12-22T01:20:00+10:00";
  const script = `import { orderClock } from ${JSON.stringify(new URL("./order-clock.ts", import.meta.url).href)}; console.log(JSON.stringify(orderClock(new Date(${JSON.stringify(at)}))))`;
  const run = (TZ) => JSON.parse(execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", script], { env: { ...process.env, TZ } }).toString());
  const seen = ["Pacific/Guam", "America/Los_Angeles", "Asia/Tokyo", "Europe/London", "UTC"].map(run);
  for (const one of seen) assert.deepEqual(one, seen[0]);
  assert.deepEqual([seen[0].minutes, seen[0].phase], [80, "before-open"]);
});

test("a size on its own checks its day too, and a photo's rule is said whenever the day is close", () => {
  const at = guam("2027-01-11T10:00:00");
  const typed = "cake for 70 tomorrow";
  assert.deepEqual(cautions({ ...aboutSize(SIZES[3]), typed }, at, { question: typed }).map(plain), ["This size needs advance notice, so ask how much."]);
  const PHOTO = /^For a photo cake, send the order and the picture at least 24 hours ahead\. Some flavors and sizes need longer\. A same-day print may be possible for a rush fee, if there’s staff for it\.$/;
  for (const words of ["photo cake today", "photo cake by tomorrow morning", "photo cake wednesday"]) {
    assert.ok(find("cakes", words, at).dates.some((line) => PHOTO.test(line)), words);
    assert.ok(cautions({ kind: "item", item: custom, typed: words }, at, { question: words }).some((line) => PHOTO.test(line)), words);
  }
});
