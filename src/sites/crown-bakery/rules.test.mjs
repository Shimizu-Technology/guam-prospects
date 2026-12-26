// Run: node --test src/sites/crown-bakery/rules.test.mjs
// The bakery's rules, and proof that every place on the site that names a day says the same thing.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { after, test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true, include: [] } });
after(() => vite.close());
const load = (file) => vite.ssrLoadModule(`/src/sites/crown-bakery/${file}`);
const { rule, conflictLine, crossed } = await load("rules.ts");
const { CLOSES, CUTOFF, holidayOn, longDate, orderClock, orderClockAt, shortDate, weekday, weekdayIndex } = await load("order-clock.ts");
const say = await load("opening.ts");
const { question, CUSTOM } = await load("question.ts");
const { pages, custom } = await load("menu.ts");
const { SIZES, aboutSize } = await load("sizes.ts");
const { dayIn, dated } = await load("days.ts");
const { find } = await load("search.ts");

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
const conflict = (it, asked, at, more = {}) => rule({ item: it, day: asked, at: guam(at), ...more }).conflict;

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
  for (const it of [GERMAN, UBE_CHEESECAKE]) assert.deepEqual([today, today + 1, today + 2, today + 3].map((d) => conflict(it, d, M10, { size: NINE })), ["too-soon", "too-soon", "too-soon", null]);
  assert.deepEqual([conflict(CARROT, today, M10, { size: NINE }), conflict(CARROT, today + 1, M10, { size: EIGHT })], [null, "too-soon"]);
  assert.deepEqual([conflict(PULLMAN, today, M10), conflict(PULLMAN, today + 1, M10), conflict(PULLMAN, today + 1, "2027-01-11T15:00:00"), conflict(PULLMAN, today, "2027-01-11T20:00:00")], [null, null, "late", "closed"]);
  assert.deepEqual([conflict(BAGUETTE, today + 1, M10), conflict(BAGUETTE, today + 2, M10), conflict(BAGUETTE, today + 2, "2027-01-11T15:00:00")], ["too-soon", null, "check"]);
  assert.equal(conflict(MAPLE, today, M10), "not-made");
  assert.equal(conflict(MAPLE, day("2026-12-16"), "2026-12-16T20:01:00"), "closed");
  assert.equal(conflict(custom, today, M10, { photo: true }), "photo");
  assert.equal(conflict(custom, today + 1, M10), "notice");
  assert.equal(conflict(PULLMAN, day("2027-01-01"), "2026-12-31T10:00:00"), "holiday");
  assert.equal(conflict(UBE, day("2026-12-31"), "2026-12-30T21:00:00"), "eve");
  assert.equal(plain(conflictLine({ item: GERMAN, day: today, at: guam(M10) })), "German Chocolate Cake needs 3 days, any size, so Thursday, January 14 at the earliest.");
  assert.equal(plain(conflictLine({ item: MAPLE, day: day("2026-12-16"), at: guam("2026-12-16T20:01:00") })), "The shop has closed for today. The next day for maple bacon is Sunday, December 20.");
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

/** One moment: every surface on every page, for every item and size, against the one rule. */
function sweep(at, trouble) {
  const when = `${plain(longDate(at.today))} ${Math.floor(at.minutes / 60)}:${String(at.minutes % 60).padStart(2, "0")}`;
  const check = (ok, text) => ok || trouble.push(`${when}: ${text}`);
  const bread = rule({ item: say.BREAD, at });
  const { by, day: sure } = bread.promise;

  const surfaces = { ...say.opening(at), closing: say.closing(at), ticket: say.breadTicket(at, at).join(" ") };
  const everything = Object.values(surfaces).join(" ");
  // On the day itself and the eve, the page says to call before it says anything else.
  if (bread.holiday !== null || holidayOn(at.today + 1)) check(/call/i.test(surfaces.headline), surfaces.headline);
  if (bread.holiday !== null) check(!/guaranteed/i.test(everything) && /Call/.test(surfaces.closing) && /^Call first/.test(surfaces.ticket), everything);
  else {
    check(plain(surfaces.ticket).startsWith(`Guaranteed ${plain(shortDate(sure))}`), surfaces.ticket);
    check(plain(surfaces.closing).includes(`${named(sure, at)}’s bread`) && (by === at.today || /tomorrow for/.test(surfaces.closing)), surfaces.closing);
    if (!/call/i.test(surfaces.headline)) check(plain(surfaces.headline).includes(`${named(sure, at)}’s bread`), surfaces.headline);
  }
  if (!holidayOn(at.today)) check(!/^(?:It|That)’s [A-Z]/.test(surfaces.headline), surfaces.headline);
  if (at.minutes < 360 || at.minutes >= CLOSES) check(!/order now|open until/i.test(everything), everything);

  // The slider at this same time says the same as the page.
  const other = orderClockAt(at.today, at.minutes);
  const tried = say.tryAt(at, other);
  if (bread.holiday === null) check(plain(tried.headline).includes(`${named(sure, at)}’s bread`), tried.headline);
  check(!/sure of|you’re sure/i.test(`${tried.headline} ${tried.line}`), tried.headline);
  if (/guaranteed/i.test(`${tried.headline} ${tried.line}`)) check(bread.holiday === null && /by 2/.test(plain(tried.headline)), tried.headline);
  const [before, late] = say.sliderSides(at.today);
  const at2 = rule({ item: say.BREAD, at: orderClockAt(at.today, CUTOFF) });
  check(at2.holiday !== null ? before[1] === "Call first" : before[1] === weekday(at2.promise.day), before.join(" "));
  check(at.minutes <= CUTOFF || at.minutes >= CLOSES || (bread.holiday !== null ? late[1] === "Call first" : late[1] === weekday(sure)), late.join(" "));

  const firm = rule({ item: BAGUETTE, at });
  for (const shown of [at, other]) {
    const art = say.artisan(at, shown);
    check(art.day === firm.earliest, `artisan ${art.line}`);
    if (firm.holiday !== null) check(/call first/i.test(art.line + art.ticket.join(" ")), art.line);
    else check(art.ticket[0].endsWith(shortDate(firm.earliest)) && firm.check === /call to check/.test(art.ticket[1]) && firm.check === /call to check/.test(art.line), art.ticket.join(" "));
  }

  // The donut strip, the headline and the two sheets name the same days, with the same care.
  const week = say.donutWeek(at);
  const head = say.donutHeadline(at);
  const next = week.find(({ made }) => made);
  check(!!next.note === /call first/i.test(head.headline), `${next.note} / ${head.headline}`);
  check(head.headline.toLowerCase().includes(next.made.toLowerCase()), head.headline);
  for (const it of [MAPLE, UBE]) {
    const own = rule({ item: it, at }).donut;
    const cell = week.find(({ day: d }) => d === own.day);
    check(cell?.made?.toLowerCase() === it.name.toLowerCase() && !!cell.note === (own.holiday !== null), `${it.name} strip`);
    const sheet = question({ kind: "item", item: it }, at);
    check(daysIn(sheet.rows.map(([, v]) => v).join(" "), at).includes(own.day), `${it.name} sheet`);
    if (own.holiday !== null) check(sheet.rows.some(([l]) => l === "Call first") && /Are you open/.test(sheet.text), `${it.name} sheet has no caution`);
  }

  for (const { items } of Object.values(pages)) {
    for (const it of items) {
      const sheet = question({ kind: "item", item: it }, at);
      const rows = sheet.rows.map((row) => row.join(": ")).join("\n");
      const own = rule({ item: it, at });
      const kind = it.custom ? rule({ item: CUSTOM, at }) : own;
      check(sheet.rows.some(([label]) => label === "Call first") === (kind.holiday !== null || (own.donut?.holiday ?? null) !== null), `${it.full}: ${rows}`);
      check(/guaranteed/i.test(rows) === (it.lead === "next" && own.holiday === null), `${it.full} promises`);
      const says = daysIn(`${rows} ${sheet.text}`, at);
      const right = own.promise?.day ?? own.earliest ?? own.donut?.day;
      if (it.page === "breads" && own.holiday !== null) check(!/guaranteed|for pickup on/.test(rows + sheet.text), `${it.full} on a holiday: ${sheet.text}`);
      else if (says.length > 0) check(says.every((d) => d === right), `${it.full}: ${rows} | ${sheet.text}`);
      check(!/order now/i.test(rows), rows);
      // Their day, for today, tomorrow and the two after, at every size: the sheet and the search give the rule's own line.
      if (at.minutes % 180 === 0) {
        for (const size of it.about || it.custom ? [undefined, ...SIZES.map(({ name }) => name)] : [undefined]) {
          for (const [n, word] of ["today", "tomorrow"].entries()) {
            const typed = `${size ? plain(size).replace(" in", " inch").replace(" × ", "x") : ""} ${it.custom ? "photo cake" : it.full.replace(/ \(.*/, "")} ${word}`.trim();
            const asked = question({ kind: "item", item: it, typed }, at);
            const theirs = asked.when ? dayIn(asked.day ?? "", at)?.day : asked.asked;
            check(theirs === at.today + n, `${typed}: the sheet has ${asked.day ?? asked.asked}`);
            if (size) check(asked.size === size, `${typed}: size ${asked.size}`);
            const line = conflictLine({ item: asked.item, size: asked.size, photo: asked.photo, day: theirs, at });
            const direct = conflictLine({ item: it.custom || (it.group === "For a party" && !it.stocked) ? { ...CUSTOM, name: asked.item.name, notice: undefined } : { ...it, name: asked.item.name }, size, photo: it.custom, day: at.today + n, at });
            check(line === direct, `${typed}: ${line} / ${direct}`);
            if (it.notice && !it.notice.from) check(line, `${typed} has no caution`);
          }
        }
      }
    }
  }
}

test("every surface agrees, for every item, every half hour from December 23 to January 3 and through a plain week", () => {
  const trouble = [];
  const spans = [[day("2026-12-23"), day("2027-01-03")], [day("2027-01-11"), day("2027-01-17")]];
  let moments = 0;
  for (const [from, to] of spans) for (let d = from; d <= to; d++) for (let minutes = 0; minutes < 1440; minutes += 30) {
    sweep(orderClockAt(d, minutes), trouble);
    sweep(orderClockAt(d, minutes + 1), trouble);
    moments += 2;
  }
  assert.deepEqual([...new Set(trouble)].slice(0, 12), [], `${trouble.length} of ${moments} moments`);
});

test("the slider, at every five minutes of the day, for every real hour", () => {
  for (let hour = 0; hour < 24; hour++) {
    const now = orderClockAt(day("2027-01-13"), hour * 60 + 7);
    const on = say.sliderDay(now);
    for (let minutes = 360; minutes < CLOSES; minutes += 5) {
      const shown = orderClockAt(on, minutes);
      const { promise, check } = rule({ item: say.BREAD, at: shown });
      const said = plain(Object.values(say.tryAt(now, shown)).join(" "));
      assert.ok(said.includes(`${named(promise.day, now)}’s bread`), said);
      assert.equal(check, false);
      const ticket = plain(say.breadTicket(now, shown).join(" "));
      assert.match(ticket, new RegExp(`Guaranteed ${plain(shortDate(promise.day))} (?:if ordered|order) by 2`));
      const past = on === now.today && minutes < now.minutes;
      if (minutes > CUTOFF) assert.match(say.artisan(now, shown).ticket[1], /call to check/);
      if (minutes > CUTOFF && !past) assert.match(said, /That’s past 2\. Order by 2/);
    }
  }
});

test("the lines the graders caught", () => {
  for (const [at, wrong, right] of [["2026-12-24T21:00:00", "It’s Christmas", "Tomorrow is Christmas"], ["2026-12-31T21:00:00", "It’s New Year", "Tomorrow is New Year’s Day"]]) {
    const now = guam(at);
    assert.equal(say.holidayNote(say.callDay(now), now.today), right);
    assert.ok(!Object.values(say.opening(now)).join(" ").includes(wrong));
  }
  assert.deepEqual(Object.values(say.donutHeadline(guam("2026-12-30T21:00:00"))), ["Usually ube on Thursdays. Call first tomorrow.", "Friday is New Year’s Day."]);
  for (const eve of ["2026-12-24", "2026-12-31", "2027-07-20", "2026-11-25"]) assert.match(say.donutWeek(guam(`${eve}T11:00:00`))[0].note, /call first/i, eve);
  assert.equal(plain(say.opening(guam("2027-01-15T15:00:00")).headline), "Order by 2 tomorrow for Sunday’s bread.");
  assert.equal(plain(say.opening(guam("2027-01-11T05:45:00")).headline), "Order by 2 for tomorrow’s bread.");
});

test("a typed day is a real day", () => {
  const now = guam("2026-12-31T21:00:00"); // A Thursday, closed.
  const on = (text) => { const found = dayIn(text, now); return found?.day === undefined ? null : plain(longDate(found.day)); };
  assert.deepEqual(["today", "for tomorrow", "Friday", "thursday 3 pm", "wenesday", "Jan 15", "1/2", "by the 5th", "new year's eve", "christmas", "Thursday, December 31", "Friday January 1"].map(on), ["Thursday, December 31", "Friday, January 1", "Friday, January 1", "Thursday, January 7", "Wednesday, January 6", "Friday, January 15", "Saturday, January 2", "Tuesday, January 5", "Thursday, December 31", "Saturday, December 25", "Thursday, December 31", "Friday, January 1"]);
  assert.deepEqual(["every monday", "next friday", "monday and thursday", "this weekend", "7th birthday", "rye"].map(on), [null, null, null, null, null, null]);
  assert.equal(plain(dated("Tomorrow 3 pm", now)), "Friday, January 1, 3 pm");
  assert.equal(plain(dated("Pickup tomorrow morning", now)), "Pickup Friday, January 1, morning");
  assert.equal(dated("Saturday, 3 pm", now), "Saturday, 3 pm");
});

test("search answers a question about opening on a holiday with the holiday, and nothing else", () => {
  const eve = guam("2026-12-31T10:00:00");
  for (const page of Object.keys(pages)) {
    for (const query of ["are you open tomorrow?", "Are you open on New Year's Day", "holiday hours", "open jan 1?"]) {
      const { heading, rows, note } = find(page, query, eve);
      assert.deepEqual([rows.length, note], [0, undefined]);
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

test("a size on its own checks its day too", () => {
  const at = guam("2027-01-11T10:00:00");
  const asked = question({ ...aboutSize(SIZES[3]), typed: "cake for 70 tomorrow" }, at);
  assert.equal(conflictLine({ item: asked.item, size: asked.size, day: dayIn(asked.day, at).day, at }), "Cakes this size need advance notice, so ask how much.");
});
