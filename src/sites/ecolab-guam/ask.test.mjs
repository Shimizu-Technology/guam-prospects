// The search page and its question sheet in a real browser: what the buyer typed is what the
// message says and nothing more, each request keeps its own draft, and the address follows without getting in the way.
// Run: npm run test:ecolab
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { chromium, webkit } from "playwright";
import { createServer } from "vite";
import { PRODUCTS } from "./data.ts";

const browsers = {};
let server;
let base = process.env.BASE_URL;

before(async () => {
  if (!base) {
    process.env.HELD_PREVIEW = "1";
    server = await createServer({ server: { host: "127.0.0.1", port: Number(process.env.SHOTS_PORT ?? 4317), strictPort: false }, logLevel: "error" });
    await server.listen();
    base = server.resolvedUrls.local[0].replace(/\/$/, "");
  }
  browsers.chromium = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
  browsers.webkit = await webkit.launch();
});
after(async () => {
  await Promise.all(Object.values(browsers).map((b) => b.close()));
  await server?.close();
});

const products = (q) => `${base}/ecolab-guam/products${q ? `?q=${encodeURIComponent(q)}` : ""}`;
async function open(engine, url, width = 390) {
  const page = await browsers[engine].newPage({ viewport: { width, height: 844 }, hasTouch: width < 1000 });
  page.setDefaultTimeout(8000);
  await page.goto(url, { waitUntil: "load" });
  return page;
}
const box = (page) => page.locator("#product-search");
const question = (page) => page.getByLabel("Your question");
const search = (page, typed) => box(page).fill(typed);
const heading = (page) => page.locator(".eg-results h2").first();
async function fillIn(page) {
  await page.getByLabel("Your business").fill("Test Kitchen");
  await page.getByLabel("Phone or email for the reply").fill("555-0100");
}
async function preview(page) {
  await page.getByRole("button", { name: "Preview message" }).click();
  return page.locator(".kit-message").innerText();
}
/** Closes the sheet the way a slip does: the Back button or Escape. */
async function close(page) {
  await page.keyboard.press("Escape");
  await page.locator(".kit-panel").waitFor({ state: "detached" });
}
/** Always on the page: a line for each way it can reach someone, in the labels' own terms. */
const SAFETY =
  "Never mix chemicals. Use water only. Eyes Rinse slowly and gently with water for 15 to 20 minutes. Take out contact lenses after the first 5. Skin or clothes Take off contaminated clothing. Rinse skin right away with plenty of water for 15 to 20 minutes. Swallowed Ultra San™ and Oasis™ 146 labels: don’t induce vomiting unless a poison control center or doctor tells you to. Breathed in Get to fresh air. Then call the label’s emergency line, 1-800-328-0026, or 911.";
const UNSURE = "We may have read that wrong, so we haven’t guessed.";
const squash = (text) => text.replace(/\s+/g, " ");

// The search, the button that opens its sheet, and the rows the sheet shows. Nothing else is worked out from the words.
const WHOLE = "Review my question";
const REQUESTS = [
  ["Need 2 cs 6117781 delivered to Agat by Wed", "Ask about Oasis™ 146 Multi-Quat Sanitizer", ["Product"]],
  ["need oasis 146 1 gal", "Ask about Oasis™ 146 Multi-Quat Sanitizer", ["Product"]],
  ["Oasis 146 64 oz", WHOLE, []],
  ["oaisis 146", "Ask about Oasis™ 146 Multi-Quat Sanitizer", ["Product"]],
  ["6113961", "Ask about Ultra San™", ["Product"]],
  ["2.5 gal orange force and stainless spray", WHOLE, []],
  ["I need a quote for hand soap, floor cleaner and oasis 146 for my cafe in tamuning", WHOLE, []],
  ["4 cases of oasis 146 and 2 pails ultra san delivered to tumon by friday", "Ask about Ultra San™", ["Product"]],
  ["sliver sanitizer for the banquet", "Ask about hand dishwashing", ["Closest item listed"]],
  ["live roaches & heat damage, no data", WHOLE, []],
  ["can i mix bleach with vinegar", WHOLE, []],
  ["es-2000 wont drain, water on floor", "Ask about dish machines", ["Product"]],
  ["test strips for Oasis 146 by Friday", "Ask about test strips", ["About"]],
  ["  two lines,\n  spaces kept  ", WHOLE, []],
  ["clorox", "Ask about Ultra San™", ["Closest item listed"]],
  ["Harmon", WHOLE, []],
  ["消毒液", WHOLE, []],
  ["세제 있어요?", WHOLE, []],
  ["??!🧽", WHOLE, []],
  ["Ecolab product", WHOLE, []],
  ["2", WHOLE, []],
  ["👨‍👩‍👧 𩸽 𠮷 % ((( \\ __proto__", WHOLE, []],
  ["constructor", WHOLE, []],
  [`${"3 cases napkins, 2 boxes gloves, ".repeat(40)}4 cases orange force, NO substitutes, call before 6 am`, WHOLE, []],
  ["x".repeat(3000), WHOLE, []],
  ["forklift parts “today” 5'6\"", WHOLE, []],
];

for (const engine of ["chromium", "webkit"]) {
  describe(engine, { concurrency: 2 }, () => {
    for (const [typed, button, rows] of REQUESTS) {
      test(`"${typed.slice(0, 60)}" is sent as typed`, async () => {
        const page = await open(engine, products());
        await search(page, typed);
        assert.doesNotMatch(await page.locator(".eg-results").innerText(), /\bmatch(?:es)?\b(?! that wording)/i, "no result claims to be a match");
        await page.getByRole("button", { name: button, exact: true }).first().click();
        assert.equal(await question(page).inputValue(), typed);
        assert.equal(await page.locator(".kit-suggest").count(), 1, "a plain question is offered");
        assert.deepEqual(await page.locator(".kit-rows dt").allInnerTexts(), [...rows, "Goes to"]);
        await fillIn(page);
        const message = await preview(page);
        assert.ok(message.includes(`Question from the website:\n${typed}\n`), message);
        assert.doesNotMatch(message, /^(?:Pack|Quantity|How many|Size|Date|Need|Model):/m);
        await page.close();
      });
    }

    for (const width of [320, 390, 1280]) {
      test(`a sentence we may have read wrong shows nothing until it's asked for, at ${width}`, async () => {
        for (const [typed, row] of [["orange force and i broke up", "orange-force"], ["we outlawed bleach for the counters", "oasis-146"]]) {
          const page = await open(engine, products(typed), width);
          const show = page.getByRole("button", { name: "Show what we matched" });
          await show.waitFor();
          assert.equal(await page.locator(".eg-results-head h2").innerText(), UNSURE);
          assert.equal(await page.locator(".eg-never").count(), 1, "the safety block stays");
          assert.equal(await page.locator(".eg-row, .eg-strips, .eg-found, .eg-heads-up").count(), 0);
          const said = `${await page.locator(".eg-results").innerText()} ${await page.locator("[role=status]").innerText()}`.replace(squash(SAFETY), "");
          assert.doesNotMatch(squash(said).replace("Ultra San™ and Oasis™ 146 labels", ""), /orange force|ultra san|oasis|sanitizer|\b\d+ items?\b|closest/i, "no product, category or count");
          assert.ok((await page.locator("[role=status]").innerText()).includes(UNSURE));

          await page.getByRole("button", { name: WHOLE }).click();
          assert.equal(await question(page).inputValue(), typed);
          assert.deepEqual(await page.locator(".kit-rows dt").allInnerTexts(), ["Goes to"]);
          await fillIn(page);
          assert.ok((await preview(page)).includes(`Question from the website:\n${typed}\n`));
          await close(page);

          await show.click();
          await page.locator(`#${row}`).waitFor();
          assert.equal(await show.count(), 0);
          assert.equal(await page.evaluate(() => document.activeElement?.tagName), "H2", "the keyboard goes on from the heading");
          // One more letter is a new search.
          await box(page).evaluate((el) => (el.focus(), el.setSelectionRange(el.value.length, el.value.length)));
          await box(page).pressSequentially(" x");
          await show.waitFor();
          assert.equal(await page.locator(".eg-row").count(), 0);
          await box(page).press("Backspace");
          await box(page).press("Backspace");
          await page.waitForTimeout(100);
          assert.equal(await page.locator(".eg-row").count(), 0, "and it doesn't come back by itself");
          await search(page, "orange force");
          await page.locator("#orange-force").waitFor();
          assert.equal(await show.count(), 0);
          await page.close();
        }
      });
    }

    test("an accident shows what to do, however it's worded", async () => {
      const page = await open(engine, products());
      for (const typed of ["bleach got in my eye and i never want it again", "swallowed ultra san, done with this stuff"]) {
        await search(page, typed);
        await page.locator(".eg-never[data-hurt]").waitFor();
        assert.equal(await page.getByRole("button", { name: "Show what we matched" }).count(), 0);
        assert.equal(await page.getByText(UNSURE).count(), 0);
        assert.equal(await page.locator(".eg-row").count(), 0);
        assert.ok(await page.getByRole("link", { name: "Call 911" }).isVisible());
      }
      await page.close();
    });

    test("the first aid never waits for the search, and words typed while it loads are kept", async () => {
      for (const width of [390, 1280]) {
        const page = await open(engine, "about:blank", width);
        let arrive = "fail";
        await page.route(/\/search(?:-[\w-]+)?\.(?:ts|js)/, (route) => (arrive === "fail" ? route.abort() : route.continue()));
        await page.goto(products(), { waitUntil: "load" });
        await page.locator(".eg-group .eg-row").last().waitFor();
        assert.equal(await page.locator(".eg-group .eg-row").count(), PRODUCTS.length, "every product is there without it");
        for (const [typed, shows] of [["bleach in my eyes", ".eg-never[data-hurt]"], ["we mixed bleach and vinegar", ".eg-never[data-hurt]"], ["spilled bleach on the floor", "[data-need=spill]"], ["can i mix bleach with ammonia", "[data-need=mix]"]]) {
          await search(page, typed);
          await page.locator(shows).waitFor({ timeout: 2000 });
          assert.ok((await page.locator(".eg-results").innerText()).includes("911"));
          assert.equal(await page.locator(".eg-row").count(), 0, typed);
        }
        await search(page, "2 cs orange force for Friday");
        await page.getByText("The search didn’t load. You can still ask.").first().waitFor();
        assert.equal(await page.locator(".eg-row").count(), 0);
        await page.getByRole("button", { name: WHOLE }).click();
        assert.equal(await question(page).inputValue(), "2 cs orange force for Friday");
        await close(page);
        // The signal is back: the next letter fetches it, and nothing typed is lost.
        arrive = "yes";
        await box(page).pressSequentially("!");
        await page.locator("#orange-force").waitFor();
        assert.equal(await box(page).inputValue(), "2 cs orange force for Friday!");
        await page.close();
      }
    });

    test("words typed before a slow search arrives get their results when it does", async () => {
      const page = await open(engine, "about:blank");
      let let_go;
      const held = new Promise((r) => (let_go = r));
      await page.route(/\/search(?:-[\w-]+)?\.(?:ts|js)/, async (route) => (await held, route.continue()));
      await page.goto(products(), { waitUntil: "load" });
      await box(page).pressSequentially("orange force pri");
      await page.getByRole("heading", { name: "Searching…" }).waitFor();
      let_go();
      await box(page).pressSequentially("ce");
      await page.locator("#orange-force").waitFor();
      assert.equal(await box(page).inputValue(), "orange force price");
      await page.getByRole("button", { name: "Ask about Orange Force (Oasis™ 137)", exact: true }).click();
      assert.equal(await question(page).inputValue(), "orange force price");
      await page.close();
    });

    test("Enter pressed before the search arrives still counts, unless more was typed", async () => {
      for (const more of ["", "9"]) {
        const page = await open(engine, "about:blank", 1280);
        let let_go;
        const held = new Promise((r) => (let_go = r));
        await page.route(/\/search(?:-[\w-]+)?\.(?:ts|js)/, async (route) => (await held, route.continue()));
        await page.goto(products(), { waitUntil: "load" });
        await search(page, "6117718");
        await box(page).press("Enter");
        if (more) await box(page).pressSequentially(more);
        let_go();
        if (more) {
          await page.locator("[data-waiting]").waitFor({ state: "detached" });
          assert.equal(await page.locator(".kit-panel").count(), 0);
        } else {
          await question(page).waitFor();
          assert.equal(await question(page).inputValue(), "6117718");
        }
        await page.close();
      }
    });

    test("a pack that was tapped is on the message, and only that one", async () => {
      const page = await open(engine, products("need oasis 146 1 gal"));
      await page.getByRole("button", { name: "Ask about Oasis™ 146 Multi-Quat Sanitizer, 6 × 64 oz, code 6102194" }).click();
      assert.equal(await question(page).inputValue(), "need oasis 146 1 gal");
      await fillIn(page);
      const message = squash(await preview(page));
      assert.match(message, /Pack: 6 × 64 oz \(6102194\) /);
      assert.doesNotMatch(message, /4 × 1 gal|2 × 64 oz|which one|also prints/i, "what Ecolab prints stays on the page");
      await page.close();
    });

    test("which of the two printed packs it is, is a question to add with a tap", async () => {
      for (const [code, size, line] of [
        ["6102194", "6 × 64 oz", "Is 6102194 the 6 × 64 oz or the 2 × 64 oz pack, and what does it cost?"],
        ["6117781", "4 × 1 gal", "Is 6117781 the 4 × 1 gal or the 1 gal pack, and what does it cost?"],
      ]) {
        const page = await open(engine, products());
        assert.match(await page.locator("#oasis-146 .eg-packs > p").last().innerText(), new RegExp(`${code} is ${size} or`));
        await page.getByRole("button", { name: `Ask about Oasis™ 146 Multi-Quat Sanitizer, ${size}, code ${code}` }).click();
        assert.equal(await question(page).inputValue(), "");
        assert.ok((await page.locator(".kit-suggest").innerText()).includes(line));
        await page.locator(".kit-suggest").click();
        assert.equal(await question(page).inputValue(), line);
        await fillIn(page);
        assert.ok(squash(await preview(page)).includes(line));
        await page.close();
      }
    });

    test("a pack they said no to can't be tapped", async () => {
      const page = await open(engine, products("Oasis 146 except 6117781"));
      await page.locator("#oasis-146").waitFor();
      const codes = await page.locator("#oasis-146 .eg-packs b").allInnerTexts();
      assert.deepEqual(codes.sort(), ["6100536", "6102194", "6117718"]);
      assert.doesNotMatch(await page.locator("#oasis-146").innerText(), /6117781/);
      await page.close();
    });

    test("the limit on the label is in the form, and not in the message", async () => {
      const page = await open(engine, products("ultra san for 2 machines"));
      await page.getByRole("button", { name: "Ask about Ultra San™", exact: true }).click();
      const limit = () => page.evaluate(() => getComputedStyle(document.querySelector(".kit-rows"), "::after").content);
      assert.match(await limit(), /Label says: For automatic dispensing systems\. Not for silver or silver plate\./);
      await page.getByRole("button", { name: /^Remove .* from the message$/ }).click();
      assert.equal(await limit(), "none", "it goes with the item");
      await page.getByRole("button", { name: /^Put back/ }).click();
      await fillIn(page);
      assert.doesNotMatch(await preview(page), /label|silver/i);
      await page.close();
    });

    test("a plain question is offered, and is added only with a tap", async () => {
      const plain = "Is Oasis™ 146 Multi-Quat Sanitizer available on Guam, and what does it cost?";
      const page = await open(engine, products("oasis 146"));
      const ask = page.getByRole("button", { name: "Ask about Oasis™ 146 Multi-Quat Sanitizer", exact: true });
      await ask.click();
      assert.equal(await question(page).inputValue(), "oasis 146");
      await page.locator(".kit-suggest").click();
      assert.equal(await question(page).inputValue(), `oasis 146\n${plain}`);
      assert.equal(await page.locator(".kit-suggest").count(), 0);
      await close(page);
      // Nothing typed: the box opens with it.
      await page.getByRole("button", { name: "Clear" }).click();
      await ask.click();
      assert.equal(await question(page).inputValue(), plain);
      assert.equal(await page.locator(".kit-suggest").count(), 0);
      await page.close();
    });

    test("the whole request can be sent before any one item in it", async () => {
      const page = await open(engine, products("hand soap, floor cleaner and oasis 146"));
      await page.locator(".eg-row").first().waitFor();
      const names = await page.locator(".eg-results button").evaluateAll((all) => all.map((b) => b.getAttribute("aria-label") ?? b.innerText));
      assert.equal(names[0], WHOLE);
      assert.equal(await page.locator(".eg-row").count(), 3);
      await page.close();
    });

    test("a blank search asks an empty question, with ours to add", async () => {
      const page = await open(engine, `${base}/ecolab-guam/contact`);
      await page.getByRole("button", { name: "Ask about something else" }).click();
      assert.equal(await question(page).inputValue(), "");
      await page.locator(".kit-suggest").click();
      assert.equal(await question(page).inputValue(), "What do you have on Guam, and what does it cost?");
      await page.close();
    });

    test("the item tapped comes off the message, and goes back", async () => {
      const page = await open(engine, products("orange force for 3 kitchens"));
      await page.getByRole("button", { name: "Ask about Orange Force (Oasis™ 137)", exact: true }).click();
      await page.getByRole("button", { name: /^Remove .* from the message$/ }).click();
      await fillIn(page);
      const without = await preview(page);
      assert.doesNotMatch(without, /Product:/);
      assert.ok(without.includes("orange force for 3 kitchens"));
      await page.getByRole("button", { name: "Edit" }).click();
      await page.getByRole("button", { name: /^Put back/ }).click();
      assert.match(await preview(page), /Product: Orange Force/);
      await page.close();
    });

    test("our plain question leaves with the item, and comes back with it", async () => {
      const plain = "Is SMARTPOWER™ available on Guam, and what does it cost?";
      const page = await open(engine, products());
      await page.getByRole("button", { name: "Ask about SMARTPOWER™", exact: true }).click();
      assert.equal(await question(page).inputValue(), plain);
      await page.getByRole("button", { name: /^Remove .* from the message$/ }).click();
      assert.equal(await question(page).inputValue(), "");
      await page.getByRole("button", { name: /^Put back/ }).click();
      assert.equal(await question(page).inputValue(), plain);
      await page.close();
    });

    test("our question leaves from wherever it sits, and their words around it stay", async () => {
      const plain = "Is SMARTPOWER™ available on Guam, and what does it cost?";
      const page = await open(engine, products());
      await page.getByRole("button", { name: "Ask about SMARTPOWER™", exact: true }).click();
      await question(page).press("ControlOrMeta+ArrowUp");
      await question(page).press("Home");
      await question(page).pressSequentially("Hi, for our kitchen. ");
      await question(page).press("ControlOrMeta+ArrowDown");
      await question(page).press("End");
      await question(page).pressSequentially(" Please call Monday.");
      const all = `Hi, for our kitchen. ${plain} Please call Monday.`;
      assert.equal(await question(page).inputValue(), all);
      await page.getByRole("button", { name: /^Remove .* from the message$/ }).click();
      assert.equal(await question(page).inputValue(), "Hi, for our kitchen. Please call Monday.");
      await page.getByRole("button", { name: /^Put back/ }).click();
      assert.equal(await question(page).inputValue(), all, "once");
      await fillIn(page);
      assert.ok((await preview(page)).includes(all));
      await page.close();
    });

    test("their own words stay on Remove, even when they typed ours word for word", async () => {
      const typed = "Is Ultra San™ available on Guam, and what does it cost?";
      const page = await open(engine, products(typed));
      await page.getByRole("button", { name: "Ask about Ultra San™", exact: true }).first().click();
      await page.getByRole("button", { name: /^Remove .* from the message$/ }).click();
      assert.equal(await question(page).inputValue(), typed);
      await page.getByRole("button", { name: /^Put back/ }).click();
      assert.equal(await question(page).inputValue(), typed);
      await page.close();
    });

    test("tapping Ask again after Remove and a close brings the product back, with their words", async () => {
      for (const typed of ["", "orange force for 3 kitchens"]) {
        const page = await open(engine, products(typed));
        const ask = page.getByRole("button", { name: "Ask about Orange Force (Oasis™ 137)", exact: true });
        await ask.click();
        await question(page).press("ControlOrMeta+ArrowDown");
        await question(page).press("End");
        await question(page).pressSequentially(" Call after 3.");
        await page.getByRole("button", { name: /^Remove .* from the message$/ }).click();
        const words = await question(page).inputValue();
        assert.ok(words.endsWith("Call after 3."), words);
        await close(page);
        await ask.click();
        assert.equal(await page.locator(".kit-rows [data-remove] dd").first().innerText(), "Orange Force (Oasis™ 137)");
        assert.equal(await question(page).inputValue(), words);
        await fillIn(page);
        const message = await preview(page);
        assert.match(message, /Product: Orange Force/);
        assert.ok(message.includes(words));
        await page.close();
      }
    });

    test("an edited question goes along to the next item from the same search, until it's done with", async () => {
      const page = await open(engine, products("degreaser and delimer for 2 kitchens"));
      const first = page.getByRole("button", { name: "Ask about Orange Force (Oasis™ 137)", exact: true });
      const second = page.locator("#hand-dishwashing .eg-ask");
      await first.click();
      await question(page).fill("degreaser and delimer for 2 kitchens, by Friday");
      await close(page);
      await second.click();
      assert.equal(await question(page).inputValue(), "degreaser and delimer for 2 kitchens, by Friday");
      // Our question for one item isn't carried to another.
      await page.locator(".kit-suggest").click();
      await close(page);
      await first.click();
      assert.equal(await question(page).inputValue(), "degreaser and delimer for 2 kitchens, by Friday");
      await fillIn(page);
      await preview(page);
      await page.getByRole("button", { name: "Done" }).click();
      await page.locator(".kit-panel").waitFor({ state: "detached" });
      await second.click();
      assert.equal(await question(page).inputValue(), "degreaser and delimer for 2 kitchens");
      await page.close();
    });

    test("tap, type, Remove, Put back and Preview, in every order, lose no word and add none", async () => {
      const OPS = ["add", "type", "remove", "back", "preview"];
      const orders = OPS.flatMap(function next(first, _, all = OPS) {
        const rest = all.filter((x) => x !== first);
        return rest.length === 0 ? [[first]] : rest.flatMap((x) => next(x, 0, rest).map((o) => [first, ...o]));
      });
      assert.equal(orders.length, 120);
      const plain = "Is Orange Force (Oasis™ 137) available on Guam, and what does it cost?";
      const page = await open(engine, products());
      for (const [n, order] of orders.entries()) {
        if (engine === "webkit" && n % 4) continue;
        const typed = `orange force ${n + 200} please`;
        const at = `${n}: ${order}`;
        await search(page, typed);
        await page.getByRole("button", { name: "Ask about Orange Force (Oasis™ 137)", exact: true }).click();
        if (n === 0) await fillIn(page);
        let words = typed;
        let on = true;
        let ours = false;
        let typedSince = false;
        for (const op of order) {
          const add = page.getByRole("button", { name: /^Add/ });
          // It's about the item, so it isn't offered while the item is off.
          if (op === "add") assert.equal(await add.count(), on ? 1 : 0, at);
          if (op === "add" && on) {
            await add.click();
            ours = true;
          }
          if (op === "type") {
            // In front of it, then behind it, the way anyone types.
            await question(page).fill(`Hi. ${await question(page).inputValue()}`);
            await question(page).fill(`${await question(page).inputValue()} Thanks.`);
            words = `Hi. ${words} Thanks.`;
            typedSince = true;
          }
          if (op === "remove") {
            await page.getByRole("button", { name: /^Remove .* from the message$/ }).click();
            on = false;
            typedSince = false;
          }
          if (op === "back" && !on) {
            await page.getByRole("button", { name: /^Put back/ }).click();
            on = true;
            // Typed in since: the box is left as they have it, and ours is offered again.
            if (ours && typedSince) {
              ours = false;
              assert.ok((await add.innerText()).includes(plain), at);
            }
          }
          const box = await question(page).inputValue();
          const theirs = squash(box.replace(plain, " ")).trim();
          assert.equal(theirs, words, `${at}, after ${op}`);
          assert.equal(box.split(plain).length - 1, on && ours ? 1 : 0, `${at}, after ${op}: ${box}`);
          if (op === "preview") {
            const message = await preview(page);
            assert.ok(message.includes(`Question from the website:\n${box}\n`), `${at}: ${message}`);
            assert.equal(/Product: Orange Force/.test(message), on, at);
            await page.getByRole("button", { name: "Edit" }).click();
          }
        }
        await close(page);
      }
      await page.close();
    });

    test("a no it can't read lists nothing, offers no way round it, and goes as typed", async () => {
      const typed = "sanitizer but please hold the bleech";
      const page = await open(engine, products(typed));
      await page.getByRole("heading", { name: "We can’t tell from here. Ask us." }).waitFor();
      assert.equal(await page.locator(".eg-row, .eg-strips, .eg-jump").count(), 0);
      assert.equal(await page.getByRole("button", { name: "Show everything" }).count(), 0);
      assert.equal(await page.locator(".eg-never").count(), 1);
      await page.getByRole("button", { name: WHOLE }).click();
      assert.equal(await question(page).inputValue(), typed);
      await page.close();
    });

    test("Enter searches, Shift and Enter starts a line, and the box grows to hold an order", async () => {
      const page = await open(engine, products());
      const tall = () => box(page).evaluate((el) => el.clientHeight);
      const one = await tall();
      await box(page).pressSequentially("2 ultra san");
      await box(page).press("Shift+Enter");
      await box(page).pressSequentially("3 orange force");
      await box(page).press("Shift+Enter");
      await box(page).pressSequentially("eggs");
      await box(page).press("Enter");
      assert.equal(await box(page).inputValue(), "2 ultra san\n3 orange force\neggs");
      assert.ok((await tall()) > one + 20, "taller");
      assert.equal(await box(page).evaluate((el) => el.scrollHeight <= el.clientHeight + 4), true, "nothing is hidden");
      assert.equal(await page.locator(".eg-row").count(), 2);
      assert.ok(await page.getByText("Also in your question: eggs.").isVisible());
      await page.getByRole("button", { name: "Clear" }).click();
      assert.equal(await tall(), one);
      await page.close();
    });

    test("the safety lines are above the results, whatever is typed", async () => {
      const page = await open(engine, products());
      const block = page.locator(".eg-never");
      for (const typed of ["", "bleach", "hello", "4 cases of oasis 146 and 2 pails ultra san", "🍜", "bleach and ammonia"]) {
        await search(page, typed);
        assert.equal(
          squash(await block.innerText()),
          SAFETY,
          typed,
        );
        assert.equal(await block.locator("a[href='tel:+18003280026']").count(), 1);
        const { top, row } = await page.evaluate(() => ({ top: document.querySelector(".eg-never").getBoundingClientRect().bottom, row: document.querySelector(".eg-row")?.getBoundingClientRect().top ?? Infinity }));
        assert.ok(top <= row, "above the rows");
      }
      await page.close();
    });

    test("two chemicals get the warning first and nothing to buy", async () => {
      const page = await open(engine, products("mix bleach and Sink & Surface"));
      assert.equal(await heading(page).innerText(), "Don’t mix them.");
      assert.equal(await page.locator(".eg-row, .eg-strips").count(), 0);
      assert.equal(await page.getByRole("button", { name: WHOLE }).count(), 1, "the question can still go");
      await search(page, "Ultra San + Lime-A-Way");
      assert.equal(await page.locator(".eg-heads-up").count(), 0, "an order is only an order");
      assert.equal(await page.locator(".eg-row").count(), 2);
      await page.close();
    });

    test("someone hurt sees the steps for how it reached them, 911, the label's line, then Harmon, and nothing to buy", async () => {
      for (const [typed, from, step] of [
        ["I accidentally mixed bleach and Lime-A-Way", "Breathed in", /fresh air/],
        ["Got ultra san in my eye", "Eyes", /Hold the eye open\. Rinse slowly and gently with water for 15 to 20 minutes\./],
        ["bleach splashed on skin", "Skin or clothes", /Take off contaminated clothing\. Rinse skin right away with plenty of water for 15 to 20 minutes\./],
        ["drank oasis 146", "Swallowed", /Don’t induce vomiting unless a poison control center or doctor tells you to\./],
        ["swallowed sink and surface", "Swallowed", /^Swallowed Call right away\.$/],
        ["Can't breathe", "Breathed in", /fresh air/],
      ]) {
        const page = await open(engine, products(typed));
        const block = page.locator(".eg-never[data-hurt]");
        await block.waitFor();
        assert.equal(await block.locator("dt").first().innerText(), from);
        assert.match(squash(await block.locator("dl").innerText()), step);
        const calls = await block.locator(".eg-button, .eg-actions ~ p a").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
        assert.deepEqual(calls, ["tel:911", "tel:+18003280026", "tel:+16716485221"]);
        assert.equal(await page.locator(".eg-row, .eg-strips, .eg-heads-up").count(), 0);
        assert.equal(await page.getByRole("button", { name: WHOLE }).count(), 0);
        // No form on the screen. A small link under the calls still takes a question.
        assert.equal(await page.locator(".kit-panel").count(), 0);
        const link = block.getByRole("button", { name: "Ask Harmon a question" });
        const [linkTop, callTop] = await Promise.all([link, block.locator(".eg-actions")].map(async (l) => (await l.boundingBox()).y));
        assert.ok(linkTop > callTop, "under the calls");
        await link.click();
        assert.equal(await question(page).inputValue(), typed);
        await page.close();
      }
    });

    test("a spill gets the label's words, the emergency line, then Harmon, and a way to ask", async () => {
      for (const [typed, line] of [
        ["Bleach spilled on floor", undefined],
        ["spilled ultra san", "The Ultra San™ label says: “In case of spill, flood area with large quantities of water.”"],
        ["spilled oasis 146", "Its label has no line for a spill."],
      ]) {
        const page = await open(engine, products(typed));
        const card = page.locator(".eg-heads-up");
        assert.equal(await heading(page).innerText(), "Spilled? Follow the product’s label and safety data sheet.");
        const said = await card.innerText();
        if (line) assert.ok(said.includes(line), said);
        else assert.doesNotMatch(said, /label (?:says|has)|water|mop|rinse/i, "no advice of our own");
        const calls = await card.locator("a").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
        assert.deepEqual(calls, ["tel:+18003280026", "tel:+16716485221"]);
        assert.equal(await page.locator(".eg-row, .eg-strips").count(), 0);
        await page.getByRole("button", { name: WHOLE }).click();
        assert.equal(await question(page).inputValue(), typed);
        await page.close();
      }
    });

    test("asking for the emergency number leads with 911 and the label's line", async () => {
      const page = await open(engine, products("I need the emergency number"));
      await page.locator(".eg-heads-up").waitFor();
      const calls = await page.locator(".eg-heads-up a").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
      assert.deepEqual(calls, ["tel:911", "tel:+18003280026", "tel:+16716485221"]);
      await page.close();
    });

    test("Back right after a tap lands on the form or the results, never a blank page", async () => {
      for (const wait of [20, 50, 300, 750]) {
        const page = await open(engine, products());
        await search(page, "orange force");
        await page.getByRole("button", { name: "Ask about Orange Force (Oasis™ 137)", exact: true }).click();
        await page.waitForTimeout(wait);
        await page.goBack({ waitUntil: "commit" }).catch(() => {});
        await page.waitForTimeout(700);
        assert.equal(new URL(page.url()).pathname, "/ecolab-guam/products", `${wait} ms`);
        assert.equal(await box(page).inputValue(), "orange force", `${wait} ms`);
        const form = await question(page).isVisible().catch(() => false);
        if (form) assert.equal(await question(page).inputValue(), "orange force");
        else assert.equal(await page.locator(".eg-row").count(), 1, `${wait} ms`);
        await page.close();
      }
    });

    test("a draft belongs to the request it was written for", async () => {
      const page = await open(engine, products());
      await search(page, "orange force for 3 kitchens");
      await page.getByRole("button", { name: "Ask about Orange Force (Oasis™ 137)", exact: true }).click();
      await question(page).fill("My own words about orange force");
      await fillIn(page);
      await preview(page);
      await close(page);

      // Another request for the same thing starts with its own words.
      await search(page, "orange force price in Yigo");
      await page.getByRole("button", { name: "Ask about Orange Force (Oasis™ 137)", exact: true }).click();
      assert.equal(await question(page).inputValue(), "orange force price in Yigo");
      assert.equal(await page.getByLabel("Your business").inputValue(), "Test Kitchen", "who is asking is typed once");
      await close(page);

      // The first one is still there after an accidental close.
      await search(page, "orange force for 3 kitchens");
      await page.getByRole("button", { name: "Ask about Orange Force (Oasis™ 137)", exact: true }).click();
      assert.equal(await question(page).inputValue(), "My own words about orange force");

      // Done with it means done with it.
      await preview(page);
      await page.getByRole("button", { name: "Done" }).click();
      await page.locator(".kit-panel").waitFor({ state: "detached" });
      await page.getByRole("button", { name: "Ask about Orange Force (Oasis™ 137)", exact: true }).click();
      assert.equal(await question(page).inputValue(), "orange force for 3 kitchens");
      await page.close();
    });

    test("Edit goes back to the same words", async () => {
      const page = await open(engine, products("bleach for 2 machines"));
      await page.getByRole("button", { name: "Ask about Ultra San™", exact: true }).click();
      await question(page).fill("Changed words");
      await fillIn(page);
      await preview(page);
      await page.getByRole("button", { name: "Edit" }).click();
      assert.equal(await question(page).inputValue(), "Changed words");
      await page.close();
    });

    test("a misspelled search opens in a fresh tab, as typed", async () => {
      const page = await open(engine, products("clorine for the dishwahser"));
      assert.equal(await box(page).inputValue(), "clorine for the dishwahser");
      assert.equal(await page.locator(".eg-row h3").first().innerText(), "Ultra San™");
      await page.close();
    });

    test("Clear empties the box and keeps you in it", async () => {
      const page = await open(engine, products("bleach"));
      await page.getByRole("button", { name: "Clear" }).click();
      assert.equal(await box(page).inputValue(), "");
      assert.equal(await box(page).evaluate((el) => el === document.activeElement), true);
      assert.equal(await page.locator(".eg-group").count() > 0, true);
      await page.close();
    });

    test("Enter on a whole code opens its question", async () => {
      const page = await open(engine, products(), 1280);
      await search(page, "6117718");
      await box(page).press("Enter");
      await question(page).waitFor();
      assert.equal(await question(page).inputValue(), "6117718");
      await page.close();
    });

    test("the address isn't written letter by letter, and is there by the time a sheet opens", async () => {
      const page = await open(engine, products());
      await page.evaluate(() => {
        window.writes = 0;
        for (const name of ["replaceState", "pushState"]) {
          const real = history[name].bind(history);
          history[name] = (...args) => ((window.writes += 1), real(...args));
        }
      });
      await box(page).pressSequentially("orange force price", { delay: 20 });
      assert.ok((await page.evaluate(() => window.writes)) <= 2, "written once or twice, not 18 times");
      await page.getByRole("button", { name: "Ask about Orange Force (Oasis™ 137)", exact: true }).click();
      await question(page).waitFor();
      assert.equal(new URL(page.url()).searchParams.get("q"), "orange force price");
      await page.reload();
      assert.equal(await box(page).inputValue(), "orange force price");
      await page.close();
    });

    test("asking about a reading opens with the one tapped, and each keeps its own draft", async () => {
      const page = await open(engine, `${base}/ecolab-guam/`);
      const ask = page.getByRole("button", { name: "Ask about this reading" });
      const tap = (n) => page.locator(".eg-band").nth(n).click();
      await tap(3);
      await ask.click();
      assert.equal(await question(page).inputValue(), "My chlorine strip read 100 ppm. What should I do?");
      await question(page).fill("My own words about 100");
      await close(page);
      await tap(5);
      await ask.click();
      assert.equal(await question(page).inputValue(), "My chlorine strip read Over 200 ppm. What should I do?");
      await fillIn(page);
      const message = await preview(page);
      assert.match(message, /Over 200 ppm/);
      assert.doesNotMatch(message, /My own words|Label says|low-temp dish machines with/);
      await close(page);
      await tap(3);
      await ask.click();
      assert.equal(await question(page).inputValue(), "My own words about 100");
      await page.close();
    });
  });
}
