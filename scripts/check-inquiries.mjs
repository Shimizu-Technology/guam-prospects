// Run against a local production preview. Only exercise simulated requests.
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const width of [320, 390, 1280]) {
      for (const [slug, term] of [["luen-fung", "shrimp"], ["idi", "croissant"]]) {
        const page = await browser.newPage({
          viewport: { width, height: width === 1280 ? 800 : 844 },
          reducedMotion: "reduce",
        });
        page.setDefaultTimeout(8000);
        const errors = [];
        page.on("pageerror", (error) => errors.push(error));
        const check = async () => {
          assert.deepEqual(errors, []);
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url());
          assert.doesNotMatch(await page.innerText("body"), /quote list|my list|add to quote/i);
        };
        const home = base + "/" + slug + "/";
        await page.goto(home);
        await page.locator("main h1").first().waitFor();
        await check();
        const dialog = page.getByRole("dialog");
        if (slug === "idi") {
          await page.getByRole("button", { name: /produce.*request/i }).first().click();
          await dialog.waitFor();
          await page.keyboard.press("Escape");
          await page.locator('main a[href*="catalog"]').first().click();
        } else {
          const search = page.locator("#hero-search");
          await search.fill(term);
          await search.press("Enter");
        }
        const field = page.locator("#catalog-search");
        await field.fill(term);
        const results = page.locator('ul[aria-label="Catalog items"]');
        await results.getByText(new RegExp(term, "i")).first().waitFor();
        const row = results.locator("article").first();
        assert.equal(await row.locator("button").count(), 1);
        if (width >= 768) {
          const heading = await results.getByText("Pack", { exact: true }).first().boundingBox();
          const value = await row.locator(".catalog-pack").boundingBox();
          assert(heading && value && Math.abs(heading.x - value.x) < 1, slug + " pack alignment");
        }
        const ask = row.getByRole("button", { name: /ask/i });
        await ask.click();
        await dialog.waitFor();
        assert.match(await dialog.innerText(), new RegExp(term, "i"));
        assert(await page.inputValue("#price-desk"));
        assert.equal(await page.locator("#price-qty").count(), 0);
        await check();
        await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "hidden" });
        await ask.press("Enter");
        await page.fill("#price-business", "Demo Kitchen");
        await page.fill("#price-contact", "555-0100");
        await page.fill("#price-notes", "Friday pickup");
        await dialog.getByText("Preview price request").click();
        await dialog.getByText("Request preview").waitFor();
        assert.match(await dialog.innerText(), /Friday pickup/);
        await check();
        await dialog.getByRole("button", { name: "Done" }).click();
        await field.fill("zz-unlisted-product-999");
        await results.waitFor({ state: "hidden" });
        await field.fill(term);
        await results.waitFor();
        await check();
        assert(await page.evaluate(() => Object.keys(localStorage).every((key) => !key.includes("quote-v1"))));
        await page.close();
        console.log(engine.name(), width, slug, "passed");
      }
    }
  } finally {
    await browser.close();
  }
}
