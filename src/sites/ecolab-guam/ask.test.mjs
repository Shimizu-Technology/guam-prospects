// The search page and its question sheet in a real browser: what the buyer typed is what the
// message says and nothing more, each request keeps its own draft, and the address follows without getting in the way.
// Run: npm run test:ecolab
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { chromium, webkit } from "playwright";
import { createServer } from "vite";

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
const squash = (text) => text.replace(/\s+/g, " ");

// The search, the button that opens its sheet, and the rows the sheet shows. Nothing else is worked out from the words.
const WHOLE = "Send my question to Ecolab Guam";
const REQUESTS = [
  ["Need 2 cs 6117781 delivered to Agat by Wed", "Ask about Oasis™ 146 Multi-Quat Sanitizer", ["Product", "Label says"]],
  ["need oasis 146 1 gal", "Ask about Oasis™ 146 Multi-Quat Sanitizer", ["Product", "Label says"]],
  ["Oasis 146 64 oz", WHOLE, []],
  ["oaisis 146", "Ask about Oasis™ 146 Multi-Quat Sanitizer", ["Product", "Label says"]],
  ["6113961", "Ask about Ultra San™", ["Product", "Label says"]],
  ["2.5 gal orange force and stainless spray", WHOLE, []],
  ["I need a quote for hand soap, floor cleaner and oasis 146 for my cafe in tamuning", WHOLE, []],
  ["4 cases of oasis 146 and 2 pails ultra san delivered to tumon by friday", "Ask about Ultra San™", ["Product", "Label says"]],
  ["sliver sanitizer for the banquet", "Ask about hand dishwashing", ["Product", "Label says"]],
  ["live roaches & heat damage, no data", WHOLE, []],
  ["can i mix bleach with vinegar", WHOLE, []],
  ["es-2000 wont drain, water on floor", "Ask about dish machines", ["Product"]],
  ["test strips for Oasis 146 by Friday", "Ask about test strips", ["About"]],
  ["forklift parts “today” 5'6\"", WHOLE, []],
];

for (const engine of ["chromium", "webkit"]) {
  describe(engine, { concurrency: 2 }, () => {
    for (const [typed, button, rows] of REQUESTS) {
      test(`"${typed}" is sent as typed`, async () => {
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

    test("a pack that was tapped is on the message, and only that one", async () => {
      const page = await open(engine, products("need oasis 146 1 gal"));
      await page.getByRole("button", { name: "Ask about Oasis™ 146 Multi-Quat Sanitizer, 6 × 64 oz, code 6102194" }).click();
      assert.equal(await question(page).inputValue(), "need oasis 146 1 gal");
      await fillIn(page);
      const message = squash(await preview(page));
      assert.match(message, /Pack: 6 × 64 oz \(6102194\)/);
      assert.doesNotMatch(message, /4 × 1 gal/);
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

    test("never mix is on the page for everyone, and 911 comes first once it's happened", async () => {
      const page = await open(engine, products());
      const never = page.getByText("Never mix chemicals.");
      await never.waitFor();
      assert.equal(await never.isVisible(), true);
      await search(page, "4 cases of oasis 146 and 2 pails ultra san");
      assert.equal(await never.isVisible(), true);
      assert.equal(await page.locator(".eg-heads-up").count(), 0, "an order is only an order");
      await search(page, "mixed ultra san and lime a way");
      assert.equal(await heading(page).innerText(), "Get everyone to fresh air and call 911.");
      const calls = await page.locator(".eg-heads-up a").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
      assert.equal(calls[0], "tel:911");
      assert.match(calls[1], /^tel:.*6485221$/);
      assert.equal(await page.locator(".eg-row").count(), 2);
      await page.close();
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

    test("a reading is typed by the cook, never filled in", async () => {
      const page = await open(engine, `${base}/ecolab-guam/?test=quat`);
      await page.locator(".eg-band").nth(0).click();
      await page.getByRole("button", { name: "Ask about this reading" }).click();
      const box = page.getByLabel("What did your kit read, and what do you need to know?");
      assert.equal(await box.inputValue(), "");
      await box.fill("between 200 and 400");
      await fillIn(page);
      assert.match(await preview(page), /Question from the website:\nbetween 200 and 400\n/);
      await page.close();
    });
  });
}
