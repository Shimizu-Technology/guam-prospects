// Run against a local production preview with BASE_URL set to its origin.
import * as pw from "playwright";
import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://127.0.0.1:4173";
(async () => {
  for (const name of ["chromium", "webkit"]) {
    const b = await pw[name].launch();
    try {
      for (const width of [320, 390, 1280]) {
        const p = await b.newPage({
          viewport: { width, height: 844 },
          reducedMotion: width === 320 ? "reduce" : "no-preference",
        });
        const errors = [];
        p.on("pageerror", (e) => errors.push(e));
        p.setDefaultTimeout(8000);
        const click = async (selector) => p.locator(selector).first().click();
        const check = async () => {
          await p.waitForSelector("main h1");
          assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), p.url());
          assert.deepEqual(errors, []);
        };
        await p.goto(base + "/triple-j-five-star/");
        await check();
        assert(await p.locator(".gold").evaluate((el) => el.getBoundingClientRect().bottom < innerHeight));
        await click(".destination button:last-child");
        await p.waitForSelector("h1:has-text('Saipan')");
        await click(".lanes button:has-text('Poultry')");
        await click("li button:has-text('Add')");
        assert.equal(await p.innerText(".basket span"), "1");
        await click(".paper .gold");
        await p.waitForSelector("li:has-text('Chicken')");
        await click("li button:has-text('Remove')");
        await click(".paper .gold");
        await click("button:has-text('Preview request')");
        await p.waitForSelector(".draft:has-text('open an account')");
        await click("button:has-text('Hide preview')");
        assert.equal(await p.locator(".draft").count(), 0);
        await click(".wordmark");
        await click(".passage .gold");
        await click(".destination button:first-child");
        await check();
        await p.fill("input", "漢字🏝".repeat(80));
        await p.waitForSelector("[role=status]");
        await check();
        await p.fill("input", "");
        await p.locator("input").pressSequentially("beef");
        await p.waitForURL("**/catalog?q=beef");
        await click("nav a[href$='/catalog']");
        await p.waitForURL("**/catalog");
        await p.goBack();
        await p.waitForURL("**/catalog?q=beef");
        await p.waitForFunction(() => document.querySelector("input")?.value === "beef");
        await p.waitForSelector('li:has-text("tenderloin")');
        await click("li button");
        await p.selectOption("select", "Poultry");
        await click(".filters button");
        await p.waitForURL("**/catalog");
        await p.selectOption("select", "Poultry");
        await p.waitForSelector('li:has-text("Chicken")');
        await click("li button");
        await p.waitForSelector("li button[aria-pressed=true]");
        await p.reload();
        await p.waitForSelector("li button[aria-pressed=true]");
        await click(".paper .gold");
        await p.waitForURL("**/list");
        await check();
        await p.waitForSelector('li button:has-text("Remove")');
        assert.equal(await p.locator("li").count(), 2);
        await p.selectOption("select", "Saipan");
        await click("li button");
        await click(".paper .gold");
        await p.fill("textarea", "x".repeat(600));
        await p.locator(".gold").press("Enter");
        await p.waitForSelector(".draft");
        await check();
        assert((await p.innerText(".draft")).includes("Saipan"));
        assert((await p.innerText(".draft")).includes("Chicken"));
        await click('a[href$="/about"]');
        await p.waitForSelector(".paper a[target=_blank]");
        await check();
        await click(".wordmark");
        await p.waitForSelector(".passage");
        await p.waitForSelector(".cut");
        await check();
        assert((await p.innerText("h1")).toLowerCase().includes("saipan"));
        await p.close();
        console.log(name, width, "buyer journey passed");
      }
    } finally {
      await b.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
