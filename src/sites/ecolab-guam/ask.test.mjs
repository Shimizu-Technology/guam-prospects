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
/** Typed, and left to stand for a moment: a search that finds nothing only says so then. */
const search = async (page, typed) => {
  await box(page).fill(typed);
  await page.waitForTimeout(850);
};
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
/** The whole box, in the labels' own terms, with the CDC's line apart. The bar shows, and the rest is a tap away. */
const BAR = "Never mix chemicals. Mix only with water.";
const SHORT_BAR = `${BAR} Call 911 1-800-328-0026 First aid steps`;
const STEPS =
  "From the Ultra San™, Oasis™ 146 and Sink & Surface labels: Eyes Hold the eye open. Rinse slowly and gently with water for 15 to 20 minutes. Take out contact lenses after the first 5, then keep rinsing. Call a poison control center or doctor for treatment advice. Skin or clothes Take off contaminated clothing. Rinse skin right away with plenty of water for 15 to 20 minutes. Call a poison control center or doctor for treatment advice. Swallowed (Ultra San™, Oasis™ 146) Call a poison control center or doctor for treatment advice. Don’t induce vomiting unless they tell you to. 1-800-328-0026 is the labels’ emergency medical information line. In an emergency, call 911. Breathed in Get to fresh air. Call 911. That’s the CDC’s advice for chlorine gas, not from these labels.";
const COULD_BE = "Did someone swallow it, breathe it in or get it on them? Do this first.";
const PRODUCT_WORDS = /orange force|ultra san|oasis|sanitizer|\b\d+ items?\b|closest/i;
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
        assert.doesNotMatch(await page.locator(".eg-results").innerText(), /(?<!Closest )\bmatch(?:es)?\b(?! that wording)/i, "no result claims to be a match");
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
        for (const [typed, row] of [["orange force and i broke up", "orange-force"], ["its been wild so just one case of blue towels this month thanks", "blue-towel"]]) {
          const page = await open(engine, products(typed), width);
          const show = page.getByRole("button", { name: "Show what we matched" });
          await show.waitFor();
          assert.equal(await page.locator(".eg-results-head h2").innerText(), UNSURE);
          assert.equal(await page.locator(".eg-never").count(), 1, "the safety block stays");
          assert.equal(await page.locator(".eg-row, .eg-strips, .eg-found, .eg-heads-up").count(), 0);
          const said = `${await page.locator(".eg-results").innerText()} ${await page.locator("[role=status]").innerText()}`.replaceAll("\n", " ").replace(/\s+/g, " ");
          assert.doesNotMatch(said, PRODUCT_WORDS, "no product, category or count");
          assert.ok((await page.locator("[role=status]").innerText()).includes(UNSURE));

          await page.getByRole("button", { name: WHOLE }).click();
          assert.equal(await question(page).inputValue(), typed);
          assert.deepEqual(await page.locator(".kit-rows dt").allInnerTexts(), ["Goes to"]);
          await fillIn(page);
          assert.ok((await preview(page)).includes(`Question from the website:\n${typed}\n`));
          await close(page);

          await show.click();
          await page.locator(`#${row}`).waitFor();
          assert.equal(await page.locator(".eg-results-head h2").innerText(), "Closest matches");
          assert.equal(await page.locator(".eg-row").count(), 1);
          assert.equal(await show.count(), 0);
          assert.equal(await page.evaluate(() => document.activeElement?.tagName), "H2", "the keyboard goes on from the heading");
          // One more letter is a new search.
          await box(page).evaluate((el) => (el.focus(), el.setSelectionRange(el.value.length, el.value.length)));
          await box(page).pressSequentially(" y");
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

    test("the button never brings back what they may have ruled out, and isn't there when nothing else was asked for", async () => {
      for (const width of [390, 1280]) {
        const page = await open(engine, products(), width);
        const show = page.getByRole("button", { name: "Show what we matched" });
        for (const typed of ["we outlawed bleach for the counters", "last time you sent ultra san, hand soap", "park the bleach for this year", "hand soap, no triclosan", "bleach. cancel that"]) {
          await search(page, typed);
          await page.locator("[data-unsure], .eg-results-head").first().waitFor();
          await page.waitForTimeout(60);
          assert.equal(await show.count(), 0, typed);
          assert.equal(await page.locator(".eg-row, .eg-strips").count(), 0, typed);
          assert.equal(await page.getByRole("button", { name: WHOLE }).count(), 1, typed);
        }
        for (const [typed, gone, rows] of [["bleach only, orange force can wait", /orange force/i, ["ultra-san"]], ["blue towels please, bleach was terrible last time", /ultra san|bleach/i, ["blue-towel"]], ["orange force, we still have oasis 146", /oasis™ 146/i, ["orange-force"]]]) {
          await search(page, typed);
          await show.click();
          await page.locator(".eg-row").first().waitFor();
          assert.deepEqual(await page.locator(".eg-row").evaluateAll((all) => all.map((r) => r.id)), rows, typed);
          // It may say what it left out, and nothing else about it.
          assert.doesNotMatch(await page.locator(".eg-results-head, .eg-found").allInnerTexts().then((t) => t.join(" ").replace(/We left out [^.]*\./g, "")), gone, typed);
          await page.locator(".eg-ask").first().click();
          assert.equal(await question(page).inputValue(), typed);
          await fillIn(page);
          const top = (await preview(page)).split("Question from the website:")[0];
          assert.doesNotMatch(top, gone, `${typed}: ${top}`);
          await close(page);
        }
        await page.close();
      }
    });

    test("asking what there is shows the whole list, with a way to ask and to call above it", async () => {
      for (const width of [360, 1280]) {
        const page = await open(engine, products("what do you sell"), width);
        await page.getByRole("heading", { name: "Everything we list" }).waitFor();
        assert.equal(await page.locator(".eg-row").count(), PRODUCTS.length);
        const top = await page.locator(".eg-row").first().boundingBox();
        for (const way of [page.getByRole("button", { name: WHOLE }), page.locator(".eg-results-head a[href='tel:+16716485221']")]) assert.ok((await way.boundingBox()).y < top.y);
        await page.getByRole("button", { name: "Ask about Orange Force (Oasis™ 137)", exact: true }).click();
        assert.equal(await question(page).inputValue(), "what do you sell");
        await page.close();
      }
    });

    test("a pack that's ruled out is nowhere: not on the row, in the question offered, or in the message", async () => {
      for (const [typed, code] of [["Oasis 146 no 6117-781", "6117781"], ["Oasis 146 no 6117 781", "6117781"], ["Oasis 146, 64 ounce bottles only", "6117781"], ["bar mats, no strips", "92972074"], ["dishwasher sanitizer no 5 gal", "6113961"]]) {
        const page = await open(engine, products(typed));
        await page.locator(".eg-row").first().waitFor();
        assert.ok(!(await page.locator(".eg-results").innerText()).includes(code), typed);
        assert.equal(await page.locator("[data-typed]").count(), 0, typed);
        assert.equal(await page.locator(".eg-packs:not(:has(button)):not(:has(p))").count(), 0, "no empty row");
        await page.locator(".eg-ask").first().click();
        assert.ok(!(await page.locator(".kit-suggest").innerText()).includes(code), typed);
        await page.locator(".kit-suggest").click();
        await fillIn(page);
        const said = (await preview(page)).replace(typed, "");
        assert.ok(!said.replace(/\D/g, "").includes(code), said);
        await page.close();
      }
      const page = await open(engine, products("dishwasher sanitizer no 5 gal"));
      await page.getByText("The size we list is the one you don’t want. Ask Harmon about other sizes.").waitFor();
      await page.close();
    });

    test("advice never names an item they said no to", async () => {
      const page = await open(engine, products(), 1280);
      for (const [typed, gone] of [["sanitizer for tables, no oasis 146", /oasis/i], ["third sink sanitizer without quat", /oasis/i], ["silver sanitizer, no bleach", /ultra san/i], ["counter spray no bleach", /ultra san/i]]) {
        await search(page, typed);
        await page.locator(".eg-results-head").waitFor();
        await page.waitForTimeout(60);
        const said = (await page.locator(".eg-heads-up, .eg-results-head, .eg-found").allInnerTexts()).join(" ");
        // It's named once, as what was left out, and nowhere else.
        const out = /We left out .*?\.(?=\s|$)/;
        assert.match(said.match(out)?.[0] ?? "", gone, typed);
        assert.doesNotMatch(said.replace(out, ""), gone, typed);
        assert.doesNotMatch(await page.locator("[role=status]").innerText(), gone, typed);
      }
      await page.close();
    });

    test("an accident shows what to do, however it's worded", async () => {
      const page = await open(engine, products());
      for (const typed of ["bleach got in my eye and i never want it again", "swallowed ultra san, done with this stuff", "kid ate a dish tablet"]) {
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
        await page.locator("[data-waiting]").waitFor({ state: "detached" });
        await page.waitForTimeout(100);
        assert.equal(await page.locator(".kit-panel").count(), 0);
        assert.equal(await page.locator(".eg-row").count(), more ? 0 : 1);
        // As far up as so short a page goes, unless more was typed.
        const [down, most] = await page.evaluate(() => [window.scrollY, document.documentElement.scrollHeight - window.innerHeight]);
        assert.ok(more ? down === 0 : most <= 0 || down > 0, `${more}: ${down} of ${most}`);
        await page.close();
      }
    });

    test("a pack that was tapped is on the message, and only that one", async () => {
      const page = await open(engine, products("need oasis 146 1 gal"));
      await page.getByRole("button", { name: "Ask about Oasis™ 146 Multi-Quat Sanitizer, 6 × 64 oz, code 6102194" }).click();
      assert.equal(await question(page).inputValue(), "need oasis 146 1 gal");
      await fillIn(page);
      const message = squash(await preview(page));
      assert.match(message, /Pack: Code 6102194 · Please confirm 6 × 64 oz or 2 × 64 oz /);
      assert.doesNotMatch(message, /4 × 1 gal|6117781|which one|also prints/i);
      await page.close();
    });

    test("a code printed for two packs has both sizes on the message, and its price is a question to add with a tap", async () => {
      for (const [code, size, line] of [
        ["6102194", "6 × 64 oz", "Code 6102194 · Please confirm 6 × 64 oz or 2 × 64 oz"],
        ["6117781", "4 × 1 gal", "Code 6117781 · Please confirm 4 × 1 gal or 1 gal"],
      ]) {
        const page = await open(engine, products());
        // On its own button, before it's tapped.
        assert.match(squash(await page.locator("#oasis-146 .eg-packs button", { hasText: code }).innerText()), /Also printed for (?:2 × 64 oz|1 gal)\. Confirm with Harmon\./);
        await page.getByRole("button", { name: `Ask about Oasis™ 146 Multi-Quat Sanitizer, ${size}, code ${code}` }).click();
        assert.equal(await question(page).inputValue(), "");
        const cost = "What does the confirmed pack cost?";
        assert.ok((await page.locator(".kit-suggest").innerText()).includes(cost));
        await page.locator(".kit-suggest").click();
        assert.equal(await question(page).inputValue(), cost);
        await fillIn(page);
        const message = squash(await preview(page));
        assert.ok(message.includes(`Pack: ${line}`) && message.includes(cost), message);
        if (process.env.SNAP) await page.screenshot({ path: `${process.env.SNAP}/${engine}-${code}.png` });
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
      const limit = () => page.locator(".eg-limit").allInnerTexts().then((said) => said.join(" "));
      assert.match(await limit(), /Label says: For automatic dispensing systems\. Not for silver or silver plate\./);
      await page.getByRole("button", { name: /^Remove .* from the message$/ }).click();
      assert.equal(await limit(), "", "it goes with the item");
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
      // Nothing typed: the box opens empty, whatever was tapped.
      await page.getByRole("button", { name: "Clear" }).click();
      for (const row of [ask, page.locator("#ultra-san .eg-packs button"), page.locator("#floor-care .eg-ask"), page.locator("#dry-wipe .eg-packs button").last()]) {
        await row.click();
        assert.equal(await question(page).inputValue(), "");
        assert.equal(await page.locator(".kit-suggest").count(), 1);
        await close(page);
      }
      await page.close();
    });

    test("the whole request can be sent before any one item in it", async () => {
      const page = await open(engine, products("hand soap, floor cleaner and oasis 146"));
      await page.locator(".eg-row").first().waitFor();
      const names = await page.locator(".eg-results button:not(.eg-never *)").evaluateAll((all) => all.map((b) => b.getAttribute("aria-label") ?? b.innerText));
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
      await page.locator(".kit-suggest").click();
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
      await page.locator(".kit-suggest").click();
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

    test("words that move on to another item ask which one the message is about", async () => {
      for (const [choice, about] of [["Keep it", true], ["Remove it", false]]) {
        for (const typed of ["", "orange force"]) {
          const page = await open(engine, products(typed));
          await page.getByRole("button", { name: "Ask about Orange Force (Oasis™ 137)", exact: true }).click();
          await question(page).fill("make that 2 cs oasis 146 only");
          await fillIn(page);
          await page.waitForTimeout(400);
          await page.getByRole("button", { name: "Preview message" }).click();
          await page.getByText("Still asking about Orange Force (Oasis™ 137)?").waitFor();
          assert.equal(await page.locator(".kit-message").count(), 0);
          await page.getByRole("button", { name: choice, exact: true }).click();
          const message = await page.locator(".kit-message").innerText();
          assert.equal(/orange force/i.test(message), about, message);
          assert.ok(message.includes("make that 2 cs oasis 146 only"));
          await page.close();
        }
      }
      // Taken off, put back, and then turned down in new words: it asks again.
      const back = await open(engine, products("orange force"));
      await back.getByRole("button", { name: "Ask about Orange Force (Oasis™ 137)", exact: true }).click();
      await question(back).fill("make that 2 cs oasis 146 only");
      await fillIn(back);
      await back.waitForTimeout(400);
      await back.getByRole("button", { name: "Preview message" }).click();
      await back.getByRole("button", { name: "Remove it", exact: true }).click();
      await back.getByRole("button", { name: "Edit" }).click();
      await back.getByRole("button", { name: /^Put back/ }).click();
      await question(back).fill("no orange force please");
      await back.getByRole("button", { name: "Preview message" }).click();
      await back.getByText("Still asking about Orange Force (Oasis™ 137)?").waitFor();
      assert.equal(await back.locator(".kit-message").count(), 0);
      await back.close();
      // More of the same, or another beside it, is no reason to ask.
      const page = await open(engine, products("orange force"));
      await page.getByRole("button", { name: "Ask about Orange Force (Oasis™ 137)", exact: true }).click();
      await question(page).fill("2 cs orange force, and add blue towels");
      await fillIn(page);
      assert.match(await preview(page), /Product: Orange Force/);
      await page.close();
    });

    test("the pack they tapped is the one it asks about, and first aid comes before that", async () => {
      const page = await open(engine, products("oasis 146"));
      await page.getByRole("button", { name: /^Ask about Oasis.*15 gal/ }).first().click();
      await question(page).fill("no 15 gal, just the 2.5 gal");
      await fillIn(page);
      await page.waitForTimeout(400);
      const go = page.getByRole("button", { name: "Preview message" });
      await go.click();
      await page.getByText("Still asking about Oasis™ 146 Multi-Quat Sanitizer?").waitFor();
      await question(page).fill("can I get the 15 gal");
      await go.click();
      await page.locator(".kit-message").waitFor();
      await page.getByRole("button", { name: "Edit" }).click();
      await question(page).fill("never mind the oasis 146, splash in the eye from ultra san");
      await go.click();
      await page.getByText("Get help first.").waitFor();
      const sure = page.locator(".eg-sure");
      assert.match(await sure.innerText(), /Hold the eye open/);
      assert.deepEqual(await sure.locator("a").evaluateAll((all) => all.map((a) => a.getAttribute("href"))), ["tel:911", "tel:+18003280026"]);
      assert.equal(await page.getByText("Still asking about").count(), 0);
      if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
      await page.getByRole("button", { name: "Go on to my message" }).click();
      await page.getByText("Still asking about Oasis™ 146 Multi-Quat Sanitizer?").waitFor();
      await page.close();
    });

    for (const width of [390, 1280]) {
      test(`a tap on an old row as the words change never asks for what they refuse, at ${width}`, async () => {
        const items = [["bleach", "Ask about Ultra San™"], ["oasis 146", "Ask about Oasis™ 146 Multi-Quat Sanitizer"], ["orange force", "Ask about Orange Force (Oasis™ 137)"]];
        for (const [item, name] of items) {
          for (const next of [`${item} no ${item}`, `no ${item}`, `${item}, no ${item}, just blue towels`, "bar mats"]) {
            const page = await open(engine, products(), width);
            await search(page, item);
            const old = page.getByRole("button", { name, exact: true }).first();
            await old.waitFor();
            const button = await old.elementHandle();
            // The words go in at once and the tap is right behind them on the very same button, with no wait and no Enter.
            const more = next.startsWith(item) ? next.slice(item.length) : next;
            await box(page).evaluate((el, from) => (el.focus({ preventScroll: true }), el.setSelectionRange(from, el.value.length)), next.startsWith(item) ? item.length : 0);
            await Promise.all([page.keyboard.insertText(more), button.evaluate((el) => el.click())]);
            await page.waitForTimeout(100);
            assert.equal(await box(page).inputValue(), next);
            assert.equal(await old.count(), 0, `${next}: the old row is gone`);
            // Whatever was under the finger by then, the message isn't about the old one.
            if ((await page.locator(".kit-panel").count()) === 0) await page.getByRole("button", { name: WHOLE }).click();
            assert.equal(await question(page).inputValue(), next);
            await fillIn(page);
            assert.ok(!(await preview(page)).includes(name.replace("Ask about ", "")), next);
            await page.close();
          }
        }
        // The words are still being typed and the search hasn't arrived: no row at all, and a question can be asked.
        const page = await browsers[engine].newPage({ viewport: { width, height: 844 } });
        page.setDefaultTimeout(8000);
        await page.route(/\/search[.\-\w]*\.(?:ts|js)/, () => {});
        await page.goto(products(), { waitUntil: "load" });
        await page.locator(".eg-row").first().waitFor();
        await search(page, "no bleach");
        assert.equal(await page.locator(".eg-row").count(), 0);
        await page.getByRole("button", { name: WHOLE }).click();
        assert.equal(await question(page).inputValue(), "no bleach");
        await page.close();
      });
    }

    test("words the search can't read leave the page up, with the words kept and Ask ready", async () => {
      const page = await browsers[engine].newPage({ viewport: { width: 390, height: 844 } });
      page.setDefaultTimeout(8000);
      await page.addInitScript(() => {
        const plain = String.prototype.normalize;
        String.prototype.normalize = function (form) {
          if (this.includes("zzbreak")) throw new Error("test");
          return plain.call(this, form);
        };
      });
      await page.goto(products(), { waitUntil: "load" });
      await search(page, "2 cs oasis zzbreak");
      await page.waitForTimeout(500);
      assert.equal(await page.getByText("This page stopped working.").count(), 0);
      assert.equal(await box(page).inputValue(), "2 cs oasis zzbreak");
      await page.locator(".eg-results").getByRole("button", { name: WHOLE }).first().click();
      assert.equal(await question(page).inputValue(), "2 cs oasis zzbreak");
      assert.match(await page.locator('link[rel="icon"]').getAttribute("href"), /b5a8c8/);
      await page.close();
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
      const typed = "hand soap, no triclosan";
      const page = await open(engine, products(typed));
      await page.getByRole("heading", { name: "We can’t tell from here. Ask us." }).waitFor();
      assert.equal(await page.locator(".eg-row, .eg-strips, .eg-jump").count(), 0);
      assert.equal(await page.getByRole("button", { name: "Show everything" }).count(), 0);
      assert.equal(await page.locator(".eg-never").count(), 1);
      await page.getByRole("button", { name: WHOLE }).click();
      assert.equal(await question(page).inputValue(), typed);
      await page.close();
    });

    test("a name typed letter by letter is never called a failure, and a failure waits for them to stop", async () => {
      const page = await open(engine, products());
      await box(page).focus();
      await page.waitForTimeout(400);
      const FAILED = /couldn’t match|can’t tell|read that wrong|don’t list|Also in your question/;
      const said = async () => `${await page.locator(".eg-results").innerText()} ${await page.locator("[role=status]").innerText()}`;
      for (const [name, row] of [["Ultra San", "ultra-san"], ["Scout", "hand-dishwashing"], ["stainblaster", "stainblaster"], ["2 cs oasis 146 and orange force", "oasis-146"], ["6117781", "oasis-146"]]) {
        await box(page).fill("");
        let seen = false;
        for (const letter of name) {
          await box(page).pressSequentially(letter);
          await page.waitForTimeout(100);
          assert.doesNotMatch(await said(), FAILED, `${await box(page).inputValue()} on the way to ${name}`);
          const here = (await page.locator(`.eg-row#${row}`).count()) > 0;
          if (name !== "2 cs oasis 146 and orange force") assert.ok(here || !seen, `${row} went away at ${await box(page).inputValue()}`);
          seen ||= here;
        }
        assert.ok(seen, name);
      }
      // The words that find nothing say so when they stop, or on Enter. A no and an accident don't wait.
      await box(page).fill("forklift");
      assert.doesNotMatch(await said(), FAILED);
      await page.getByRole("heading", { name: "We couldn’t match that wording. Ask us." }).waitFor({ timeout: 2500 });
      await box(page).fill("forklifts");
      await box(page).press("Enter");
      await page.waitForTimeout(50);
      assert.match(await said(), FAILED);
      await search(page, "ultra san");
      await box(page).fill("ultra san, no ultra san");
      await page.waitForTimeout(50);
      assert.equal(await page.locator(".eg-row").count(), 0);
      await box(page).fill("sanitizer in eye");
      await page.waitForTimeout(50);
      assert.equal(await page.locator(".eg-never[data-hurt]").count(), 1);
      await page.close();
    });

    test("nothing can be tapped until what it's for is read, at every letter, on a slow phone", async () => {
      const page = await open(engine, products());
      if (engine === "chromium") await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: 6 });
      await box(page).focus();
      await page.waitForTimeout(1500);
      // Each change to the page is kept, with the words that were in the box, so nothing that only flashed is missed.
      await page.evaluate(() => {
        window.seen = [];
        const look = () => window.seen.push([document.querySelector("#product-search").value, [...document.querySelectorAll(".eg-row .eg-ask, .eg-packs button, .eg-strips button")].map((b) => b.getAttribute("aria-label") ?? b.innerText)]);
        new MutationObserver(look).observe(document.querySelector(".eg-results"), { childList: true, subtree: true, characterData: true, attributes: true });
      });
      const tapped = async (typed) => {
        await box(page).fill("");
        await page.evaluate(() => (window.seen = []));
        for (const letter of typed) await box(page).pressSequentially(letter);
        await page.waitForTimeout(1600);
        const after = await page.locator(".eg-row .eg-ask, .eg-packs button").evaluateAll((all) => all.map((b) => b.getAttribute("aria-label") ?? b.innerText));
        return { along: (await page.evaluate(() => window.seen)).filter(([at]) => at && typed.startsWith(at)), after };
      };
      for (const typed of ["sanitizer for drinking water", "need sanitizer for my hands", "bleach for the baby's bottles"]) {
        const { along, after } = await tapped(typed);
        const past = along.filter(([at, taps]) => / f/.test(at) && taps.some((t) => !/hand care/i.test(t)));
        assert.deepEqual(past, [], typed);
        assert.ok(after.every((t) => /hand care/i.test(t)), `${typed}: ${after}`);
      }
      // What it's for isn't listed: nothing to tap once it's begun, and the question and the number are there.
      for (const [typed, from] of [["sanitize lettuce", "sanitize l"], ["sanitize my drinking water", "sanitize m"], ["pool water sanitizer", "pool water sa"]]) {
        const { along, after } = await tapped(typed);
        assert.deepEqual([along.filter(([at, taps]) => at.startsWith(from) && taps.length > 0), after], [[], []], typed);
        const head = page.locator(".eg-results-head");
        await head.getByRole("button", { name: "Review my question" }).waitFor();
        assert.match(await head.innerText(), /648-5221/);
      }
      const { after } = await tapped("Oasis 146 for washing hands");
      assert.deepEqual(after, ["Ask about hand care"]);
      assert.match(squash(await page.locator(".eg-results-head").innerText()), /^Oasis™ 146 is for surfaces\. For hands, see Hand care\./);
      assert.doesNotMatch(await page.locator(".eg-results").innerText(), /We left out/);
      for (const [typed, never, ends] of [
        ["Oasis 146 gallon only", /137|64 oz/, ["1 × 2.5 gal", "15 gal", "4 × 1 gal", "Ask about Oasis™ 146 Multi-Quat Sanitizer"]],
        ["oasis 146 no big drum", /137|15 gal/, undefined],
        ["no wipes just empty canisters", /rolls/, ["Ask about Reusable canisters", "Ask about Reusable canisters, 6 empty canisters, code 6102047. Also printed for Sink & Surface, 4 × 1 gal. Say which you want."]],
      ]) {
        const { along, after } = await tapped(typed);
        // From the word that rules something out, it's never offered again.
        const past = along.filter(([at, taps]) => /only|big|just/.test(at) && taps.some((t) => never.test(t)));
        assert.deepEqual(past, [], typed);
        assert.ok(after.length > 0 && !after.some((t) => never.test(t)), `${typed}: ${after}`);
        if (ends) assert.deepEqual(after.map(squash).sort(), ends, typed);
      }
      await page.close();
    });

    test("a size that could be two packs is asked about before any pack is shown", async () => {
      const page = await open(engine, products("Oasis 146 gallon only"));
      const which = page.getByRole("group", { name: /^Which size\?/ });
      await which.waitFor();
      assert.doesNotMatch(await page.locator(".eg-row").innerText(), /61\d{5}/);
      await which.getByRole("button", { name: "1 × 2.5 gal" }).click();
      assert.equal(await page.locator(".eg-packs li").count(), 1);
      await page.getByRole("button", { name: /1 × 2\.5 gal, code 6100536/ }).click();
      assert.equal(await question(page).inputValue(), "Oasis 146 gallon only");
      await fillIn(page);
      assert.match(squash(await preview(page)), /Pack: 1 × 2\.5 gal \(6100536\)/);
      await page.close();
    });

    test("a list after a no is asked about once, and a no lasts until Clear", async () => {
      const page = await open(engine, products("degreaser, no wipes, floor cleaner and hand soap"));
      const either = page.getByRole("group", { name: "Do you want floor cleaner and hand soap?" });
      await either.waitFor();
      assert.equal(await page.locator(".eg-row").count(), 1);
      await either.getByRole("button", { name: "I want floor cleaner and hand soap" }).click();
      assert.equal(await box(page).inputValue(), "degreaser, floor cleaner and hand soap, no wipes");
      await page.locator("#hand-care").waitFor();
      assert.deepEqual([await page.locator(".eg-row").count(), await either.count()], [3, 0]);
      // The whole list keeps out what they turned down, and the words stay in the box.
      await page.getByRole("button", { name: "Show everything else" }).click();
      await page.locator("#oasis-146").waitFor();
      assert.equal(await page.locator("#dry-wipe").count(), 0);
      assert.equal(await box(page).inputValue(), "degreaser, floor cleaner and hand soap, no wipes");
      await page.getByRole("button", { name: "Clear" }).click();
      await page.locator("#dry-wipe").waitFor();
      await page.close();
    });

    test("the keyboard's place is never behind the search at the top", async () => {
      for (const width of [320, 390, 768, 1280]) {
        const page = await open(engine, products(), width);
        await page.locator(".eg-ask").nth(14).focus();
        for (const key of [...Array(6).fill("Tab"), ...Array(24).fill("Shift+Tab")]) {
          await page.keyboard.press(engine === "webkit" ? `Alt+${key}` : key);
          const hidden = await page.evaluate(() => {
            const on = document.activeElement;
            const bar = [...document.querySelectorAll(".eg-finder, .eg-search")].find((b) => getComputedStyle(b).position === "sticky");
            return bar.contains(on) || on === document.body ? 0 : bar.getBoundingClientRect().bottom - on.getBoundingClientRect().top;
          });
          assert.ok(hidden <= 0, `${width}: ${key} leaves it ${hidden}px behind the search`);
        }
        await page.close();
      }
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

    test("the safety lines are above the results, whatever is typed, as one short bar", async () => {
      for (const width of [320, 360, 390, 768, 1280]) {
        const page = await open(engine, products(), width);
        const block = page.locator(".eg-never");
        const says = async () => squash(await block.innerText()).trim();
        for (const typed of ["", "bleach", "hello", "4 cases of oasis 146 and 2 pails ultra san", "🍜", "we ran out of bleach"]) {
          await search(page, typed);
          await page.waitForTimeout(80);
          assert.equal(await says(), SHORT_BAR.slice(0, width < 360 ? -6 : undefined), `${width}: ${typed}`);
          const { top, bottom, row, asks } = await page.evaluate(() => {
            const at = (s) => document.querySelector(s)?.getBoundingClientRect();
            return { top: at(".eg-never").top, bottom: at(".eg-never").bottom, row: at(".eg-row")?.top ?? Infinity, asks: at(".eg-results-head .eg-actions")?.top ?? Infinity };
          });
          assert.ok(bottom <= row && bottom <= asks, "above the rows");
          assert.ok(bottom - top <= (width < 720 ? 100 : 64), `${width}: ${bottom - top}px tall`);
        }
        {
          await search(page, "bleach");
          await page.locator("#ultra-san").waitFor();
          if (width >= 360) assert.ok((await page.locator("#ultra-san h3").boundingBox()).y < 640, "the first result is on the first screen");
          for (const link of await block.locator(".eg-never-bar > *").all()) assert.ok((await link.boundingBox()).height >= 44);
          const steps = block.getByRole("button", { name: /First aid/ });
          assert.equal(await steps.getAttribute("aria-expanded"), "false");
          await steps.click();
          assert.ok((await says()).endsWith(STEPS), await says());
          assert.equal(await steps.getAttribute("aria-expanded"), "true");
          await search(page, "orange force");
          await page.locator("#orange-force").waitFor();
          assert.ok((await says()).endsWith(STEPS), "it stays open while they type");
          await steps.click();
          assert.ok(!(await says()).includes("Eyes"));
        }
        await page.close();
      }
    });

    test("when it could be an accident, the steps are open above the search, and nothing is held back", async () => {
      for (const width of [390, 1280]) {
        const page = await open(engine, products(), width);
        const block = page.locator(".eg-never");
        for (const [typed, row] of [["Does Ultra San give off fumes?", "ultra-san"], ["does the hand soap smell strong", "hand-care"], ["do i mix oasis 146 with cold or warm water", "oasis-146"]]) {
          await search(page, typed);
          await page.locator(`#${row}`).waitFor();
          const says = squash(await block.innerText()).trim();
          assert.ok(says.startsWith(SHORT_BAR) && says.includes(COULD_BE) && says.endsWith(STEPS), says);
          assert.ok((await page.locator("[role=status]").innerText()).startsWith(COULD_BE));
          assert.equal(await page.locator(".eg-never[data-hurt]").count(), 0);
          assert.ok((await block.boundingBox()).y < (await page.locator(`#${row}`).boundingBox()).y);
          await page.locator(`#${row} .eg-ask`).click();
          assert.equal(await question(page).inputValue(), typed);
          await close(page);
        }
        for (const typed of ["bleach en los ojos", "we mixed these and now there's a strong smell", "i drank from the wrong bottle", "do you sell masks for fumes?", "is this cleaner safe to breathe?"]) {
          await search(page, typed);
          await page.locator(".eg-never[data-open], .eg-never[data-hurt]").waitFor();
          for (const call of ["tel:911", "tel:+18003280026"]) assert.ok(await block.locator(`a[href="${call}"]`).first().isVisible(), typed);
        }
        // The next search is an ordinary one.
        await search(page, "sanitizer for the urgent care clinic");
        await page.locator(".eg-row").first().waitFor();
        assert.equal(await page.locator(".eg-never[data-open]").count(), 0);
        await page.close();
      }
    });

    test("what's said aloud for somebody hurt is on the card, for every product and every injury", async () => {
      const page = await open(engine, products());
      // The pest programs aren't something that splashes.
      const names = [...PRODUCTS.filter((p) => p.id !== "pest-elimination").flatMap((p) => [p.name.replace(/[™®]/g, ""), ...(p.names ?? [])]), "Oasis 146", "bleach", "it"];
      const block = page.locator(".eg-never[data-hurt]");
      const status = page.locator("[role=status]");
      let last = "";
      for (const name of new Set(names)) {
        for (const typed of [`kid drank ${name}`, `${name} splashed in my eye`, `my arm is burned from ${name}`, `coworker breathed in ${name} fumes`, `my son swallowed ${name} and got it in his eyes`]) {
          await search(page, typed);
          await block.waitFor();
          await page.waitForFunction((was) => document.querySelector("[role=status]").textContent.replace(/\s+/g, " ").trim() !== was, last);
          const said = squash(await status.textContent()).trim();
          const card = squash(await block.innerText());
          // The two calls are buttons on the card, with no full stop.
          const whole = said.split(/(?<=\.)\s+/).filter((line) => !card.includes(line.replace(/^(Call [\d-]+)\.$/, "$1").replace(/^(Eyes|Skin or clothes|Swallowed|Breathed in): /, "$1 ")));
          assert.deepEqual(whole, [], `${typed}: ${said}`);
          assert.ok(said.includes("Call 911."), typed);
          if (/^kid drank Sink/.test(typed)) assert.match(said, /The Sink & Surface label has no steps for swallowing\. The Ultra San™ and Oasis™ 146 labels do: [^.]*vomiting unless they tell you to\./);
          last = said;
        }
      }
      await page.close();
    });

    test("Back brings the words, the results and the place, and an accident stays out of the address", async () => {
      for (const width of [390, 1280]) {
        for (const [typed, shown, address] of [["bleach", "#ultra-san", "bleach"], ["sanitizer, towels, bar mats, pest control, laundry", "#bar-mat", "sanitizer, towels, bar mats, pest control, laundry"], ["bleach in my eye", ".eg-never[data-hurt]", null], ["Does Ultra San give off fumes?", "#ultra-san", null]]) {
          for (const wait of [0, 600]) {
            const page = await open(engine, products(), width);
            await search(page, typed);
            await page.locator(shown).waitFor();
            await page.waitForTimeout(wait);
            if (wait) await page.evaluate(() => window.scrollTo({ top: 200, behavior: "instant" }));
            await page.waitForTimeout(wait);
            const was = await page.evaluate(() => Math.round(window.scrollY));
            assert.equal(new URL(page.url()).searchParams.get("q"), wait ? address : new URL(page.url()).searchParams.get("q"));
            await page.locator('header a[href$="/ranges"]').first().evaluate((a) => a.click());
            await page.waitForURL(/ranges/);
            await page.goBack();
            await page.locator(shown).waitFor();
            assert.equal(await box(page).inputValue(), typed, `${width}, after ${wait} ms`);
            assert.equal(new URL(page.url()).searchParams.get("q"), address);
            if (wait) {
              await page.waitForTimeout(400);
              assert.ok(Math.abs((await page.evaluate(() => window.scrollY)) - was) <= 2, `${width}: ${typed} was at ${was}`);
            }
            await page.close();
          }
        }
      }
    });

    test("steps from another label say so before anything else about them", async () => {
      const page = await open(engine, products("I got Orange Force in my eye"));
      const said = squash(await page.locator(".eg-never[data-hurt]").innerText());
      const order = ["Hold the eye open.", "Call 911", "Call 1-800-328-0026", "These steps come from other Ecolab labels. Follow the label on your bottle.", "Take out contact lenses"].map((s) => said.indexOf(s));
      assert.deepEqual([...order].sort((a, b) => a - b), order, said);
      assert.ok(!order.includes(-1), said);
      await search(page, "Got ultra san in my eye");
      await page.getByText("These steps come from other Ecolab labels.").waitFor({ state: "detached" });
      await page.close();
    });

    test("what's on Guam is asked once on a page, and the number to log only after a reading", async () => {
      for (const path of ["", "products"]) {
        const page = await open(engine, `${base}/ecolab-guam/${path}`);
        await page.locator(".eg-row, .eg-band").first().waitFor();
        assert.equal((await page.locator("main").innerText()).split("Ask the Harmon office which ones are on Guam").length - 1, 1, path);
        if (!path) {
          assert.doesNotMatch(await page.locator("main").innerText(), /Log the number/);
          await page.locator(".eg-band").nth(3).click();
          await page.locator(".eg-said[data-on], .eg-print, .eg-below .eg-answer[data-on]").getByText(/Log the number/).first().waitFor();
        }
        await page.close();
      }
    });

    test("two chemicals get the warning first and nothing to buy", async () => {
      const page = await open(engine, products("mix bleach and Sink & Surface"));
      assert.equal(await heading(page).innerText(), "Don’t mix them.");
      assert.equal(await page.locator(".eg-row, .eg-strips").count(), 0);
      assert.equal(await page.getByRole("button", { name: WHOLE }).count(), 1, "the question can still go");
      await search(page, "Ultra San + Lime-A-Way");
      await page.locator(".eg-row").first().waitFor();
      assert.equal(await page.locator(".eg-heads-up").count(), 0, "an order is only an order");
      assert.equal(await page.locator(".eg-row").count(), 2);
      await page.close();
    });

    test("someone hurt sees the steps for how it reached them, 911, the label's line, then Harmon, and nothing to buy", async () => {
      for (const [typed, from, step] of [
        ["I accidentally mixed bleach and Lime-A-Way", "Breathed in", /fresh air\. Call 911/],
        ["kid ate a dish tablet", "Swallowed", /^Swallowed Call a poison control center or doctor right away\. Don’t induce vomiting unless they tell you to\.$/],
        ["Got ultra san in my eye", "Eyes", /Hold the eye open\. Rinse slowly and gently with water for 15 to 20 minutes\./],
        ["bleach splashed on skin", "Skin or clothes", /Take off contaminated clothing\. Rinse skin right away with plenty of water for 15 to 20 minutes\./],
        ["drank oasis 146", "Swallowed", /^Swallowed Call a poison control center or doctor right away\. Don’t induce vomiting unless they tell you to\.$/],
        ["swallowed sink and surface", "Swallowed", /^Swallowed Call for help right away\.$/],
        ["Can't breathe", "Breathed in", /fresh air/],
      ]) {
        const page = await open(engine, products(typed));
        const block = page.locator(".eg-never[data-hurt]");
        await block.waitFor();
        assert.equal(await block.locator("dt").first().innerText(), from);
        assert.match(squash(await block.locator("dl").innerText()), step);
        assert.ok(squash(await block.innerText()).includes("1-800-328-0026 is the emergency medical information line on the Ultra San™, Oasis™ 146 and Sink & Surface labels."));
        // A step is only ever credited to a label that has it.
        if (typed.includes("sink and surface")) assert.ok(squash(await block.innerText()).includes("The Sink & Surface label has no steps for swallowing. The Ultra San™ and Oasis™ 146 labels do: call a poison control center or doctor"));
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

    test("Enter shows the results right under the search, from the top or from far down the list, and never opens the form", async () => {
      for (const [width, height] of [[320, 568], [390, 700], [390, 844], [1280, 800]]) {
        for (const from of [0, 2000]) {
          const page = await open(engine, products(), width);
          await page.setViewportSize({ width, height });
          await page.locator(".eg-group .eg-row").last().waitFor();
          const down = async () => {
            await page.evaluate((y) => window.scrollTo(0, y), from);
            await page.waitForTimeout(150);
          };
          const look = () =>
            page.evaluate(() => {
              const at = (s) => document.querySelector(s)?.getBoundingClientRect();
              return { bar: Math.max(at(".eg-search").bottom, at(".eg-finder").bottom), block: at(".eg-never").top, count: at(".eg-results-head h2"), row: at(".eg-row h3") };
            });
          for (const typed of ["orange force", "6117718", "dish machine", "bleach in my eyes", "zzyzx"]) {
            await box(page).fill("");
            await down();
            // Letter by letter, as anyone does it: what it finds is never behind the search.
            await box(page).pressSequentially(typed);
            await page.waitForTimeout(120);
            const typing = await look();
            assert.ok(typing.block >= typing.bar - 2, `${width}, from ${from}, ${typed}: ${JSON.stringify(typing)}`);
            await box(page).press("Enter");
            await page.waitForTimeout(200);
            const at = `${width}x${height}, from ${from}, ${typed}`;
            assert.equal(await page.locator(".kit-panel").count(), 0, at);
            const seen = await look();
            assert.ok(seen.block >= seen.bar - 2 && seen.block <= seen.bar + 40, `${at}: ${JSON.stringify(seen)}`);
            if (typed === "bleach in my eyes") assert.ok(await page.locator(".eg-never[data-hurt] a[href='tel:911']").isVisible(), at);
            else assert.ok(seen.count.top >= seen.bar && seen.count.bottom <= height, `${at}: ${JSON.stringify(seen)}`);
            if (seen.row) assert.ok(seen.row.top >= seen.bar && seen.row.bottom <= height, `${at}: ${JSON.stringify(seen)}`);
            assert.equal(await box(page).evaluate((el) => el === document.activeElement), width === 1280, "a phone's keyboard is put away");
          }
          await page.close();
        }
      }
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

    test("the reading over the label's highest is written in lower case in the question, on both strips", async () => {
      for (const strip of ["Chlorine", "Quat"]) {
        const page = await open(engine, `${base}/ecolab-guam/${strip === "Quat" ? "?test=quat" : ""}`);
        await page.locator(".eg-band").nth(5).click();
        await page.getByRole("button", { name: "Ask about this reading" }).click();
        await fillIn(page);
        const line = `My ${strip.toLowerCase()} strip read over ${strip === "Quat" ? 400 : 200} ppm. What should I do?`;
        const message = squash(await preview(page));
        assert.ok(message.includes(line), message);
        if (process.env.SNAP) await page.screenshot({ path: `${process.env.SNAP}/${engine}-${strip}.png` });
        await page.close();
      }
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
      assert.equal(await question(page).inputValue(), "My chlorine strip read over 200 ppm. What should I do?");
      await fillIn(page);
      const message = await preview(page);
      assert.match(message, /My chlorine strip read over 200 ppm\. What should I do\?/);
      assert.doesNotMatch(message, /My own words|Label says|low-temp dish machines with/);
      await close(page);
      await tap(3);
      await ask.click();
      assert.equal(await question(page).inputValue(), "My own words about 100");
      await page.close();
    });

    test("the product groups never run into each other at any width", async () => {
      const page = await open(engine, products());
      await page.locator(".eg-jump").waitFor();
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320, 360, 390, 768, 860, 1024, 1280, 1536]) {
        await page.setViewportSize({ width, height: 844 });
        const [touching, wide] = await page.evaluate(() => {
          const names = [...document.querySelectorAll(".eg-jump a")].map((a) => {
            const range = document.createRange();
            range.selectNodeContents(a);
            return { name: a.textContent, box: range.getBoundingClientRect() };
          });
          const near = (a, b) => a.left < b.right + 6 && b.left < a.right + 6 && a.top < b.bottom && b.top < a.bottom;
          return [names.flatMap((a, i) => names.slice(i + 1).filter((b) => near(a.box, b.box)).map((b) => `${a.name}/${b.name}`)), document.documentElement.scrollWidth];
        });
        assert.deepEqual([touching, wide], [[], width], `${width}`);
      }
      await page.close();
    });
  });
}
