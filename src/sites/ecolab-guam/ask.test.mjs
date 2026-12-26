// The search page and its question sheet in a real browser: what the buyer typed is what the
// message says, each request keeps its own draft, and the address follows without getting in the way.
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

// The search, the button that opens its sheet, and what else the message has to say.
const REQUESTS = [
  ["Need 2 cs 6117781 delivered to Agat by Wed", "Ask about Oasis™ 146 Multi-Quat Sanitizer", ["Pack: 4 × 1 gal (6117781)"]],
  ["sliver sanitizer for the banquet", "Ask about hand dishwashing", ["Ultra San™ is not for silver or silver plate."]],
  ["live roaches & heat damage, no data", "Ask in your own words", []],
  ["6113961 and 8000016 price?", "Ask about Ultra San™", ["Not for silver or silver plate."]],
  ["can i mix bleach with vinegar", "Ask Ecolab Guam", []],
  ["es-2000 wont drain, water on floor", "Ask about dish machines", ["Model: ES-2000"]],
  ["orange force safety data sheet", "Ask about Orange Force (Oasis™ 137)", []],
  ["my strip turned dark green", "Ask Ecolab Guam", []],
  ["6102047 canisters x3", "Ask about Disposable Dry Wipe Cleaning System", ["Code: 6102047"]],
  ["test strips for Oasis 146 by Friday", "Ask about test strips", []],
];

for (const engine of ["chromium", "webkit"]) {
  describe(engine, { concurrency: 2 }, () => {
    for (const [typed, button, says] of REQUESTS) {
      test(`"${typed}" is sent as typed`, async () => {
        const page = await open(engine, products());
        await search(page, typed);
        await page.getByRole("button", { name: button, exact: true }).first().click();
        assert.ok((await question(page).inputValue()).startsWith(typed), await question(page).inputValue());
        await fillIn(page);
        const message = await preview(page);
        assert.ok(message.includes(typed), message);
        for (const line of says) assert.ok(squash(message).includes(line), `${line} is missing from ${message}`);
        assert.match(message, /Test Kitchen · 555-0100/);
        await page.close();
      });
    }

    test("a draft belongs to the request it was written for", async () => {
      const page = await open(engine, products());
      await search(page, "orange force for 3 kitchens");
      await page.getByRole("button", { name: /^Ask about Orange Force/ }).click();
      await question(page).fill("My own words about orange force");
      await fillIn(page);
      await preview(page);
      await close(page);

      // Another request for the same thing starts with its own words.
      await search(page, "orange force price in Yigo");
      await page.getByRole("button", { name: /^Ask about Orange Force/ }).click();
      assert.match(await question(page).inputValue(), /^orange force price in Yigo/);
      assert.equal(await page.getByLabel("Your business").inputValue(), "Test Kitchen", "who is asking is typed once");
      await close(page);

      // The first one is still there after an accidental close.
      await search(page, "orange force for 3 kitchens");
      await page.getByRole("button", { name: /^Ask about Orange Force/ }).click();
      assert.equal(await question(page).inputValue(), "My own words about orange force");

      // Done with it means done with it.
      await preview(page);
      await page.getByRole("button", { name: "Done" }).click();
      await page.locator(".kit-panel").waitFor({ state: "detached" });
      await page.getByRole("button", { name: /^Ask about Orange Force/ }).click();
      assert.match(await question(page).inputValue(), /^orange force for 3 kitchens/);
      await page.close();
    });

    test("Edit goes back to the same words", async () => {
      const page = await open(engine, products("bleach for 2 machines"));
      await page.getByRole("button", { name: "Ask about Ultra San™" }).click();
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
      assert.match(await heading(page).innerText(), /clorine for the dishwahser/);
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
      assert.equal(await page.locator('input[name="pick"]:checked').evaluate((el) => el.parentElement.innerText.trim()), "15 gal (6117718)");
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
      await page.getByRole("button", { name: /^Ask about Orange Force/ }).click();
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
      const line = page.getByLabel("What your kit read, ppm");
      assert.equal(await line.inputValue(), "");
      await line.fill("between 200 and 400");
      await fillIn(page);
      assert.match(await preview(page), /^Reading: between 200 and 400 ppm\n/);
      await page.close();
    });
  });
}
