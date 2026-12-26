// The strip, touched the ways people really touch it. A reading may only come from a number, a drag or the keyboard.
// Run: npm run test:ecolab (starts its own server; set BASE_URL to use one that's already up)
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";
import { TESTS } from "./data.ts";

const SIZES = { 320: 568, 390: 844, 768: 1024, 1280: 800 };
const QUERY = { chlorine: "", quat: "?test=quat" };
let server;
let browser;
let base = process.env.BASE_URL;

before(async () => {
  if (!base) {
    process.env.HELD_PREVIEW = "1";
    server = await createServer({ server: { host: "127.0.0.1", port: Number(process.env.SHOTS_PORT ?? 4317), strictPort: false }, logLevel: "error" });
    await server.listen();
    base = server.resolvedUrls.local[0].replace(/\/$/, "");
  }
  browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
});
after(async () => {
  await browser?.close();
  await server?.close();
});

/** Opens the chart fresh, with nothing chosen. */
async function open(width, id) {
  const page = await browser.newPage({ viewport: { width, height: SIZES[width] }, hasTouch: width < 1000 });
  await page.goto(`${base}/ecolab-guam/${QUERY[id]}`, { waitUntil: "load" });
  await page.locator(".eg-pad").waitFor();
  await page.evaluate(() => document.fonts.ready);
  // The smallest phone starts with the chart partly below the screen.
  await page.locator(".eg-chart").evaluate((el) => el.getBoundingClientRect().bottom > window.innerHeight && el.scrollIntoView({ block: "center" }));
  const reading = () => page.locator(".eg-pad").getAttribute("aria-valuetext");
  assert.equal(await reading(), "No number chosen yet");
  return { page, reading, tap: (x, y) => (width < 1000 ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)) };
}
const expected = (r) => `${r.past ? `${r.past}\u00a0` : ""}${r.mark}\u00a0ppm`;

describe("touching the strip", { concurrency: 4 }, () => {
for (const width of Object.keys(SIZES).map(Number)) {
  for (const id of Object.keys(TESTS)) {
    test(`${width}, ${id}: tapping the blank pad chooses nothing and points to the numbers`, async () => {
      const { page, reading, tap } = await open(width, id);
      const box = await page.locator(".eg-pad").boundingBox();
      for (const across of [0.1, 0.5, 0.9]) {
        for (const down of [0.1, 0.5, 0.9]) {
          await tap(box.x + box.width * across, box.y + box.height * down);
          assert.equal(await reading(), "No number chosen yet", `${across}, ${down}`);
        }
      }
      assert.equal(await page.locator(".eg-act[data-asked]:visible").innerText(), "Tap the number you got.");
      await page.close();
    });

    test(`${width}, ${id}: a first drag shorter than half a band chooses nothing`, async () => {
      const { page, reading } = await open(width, id);
      const box = await page.locator(".eg-pad").boundingBox();
      const chart = await page.locator(".eg-chart").boundingBox();
      const down = width < 1000;
      const band = (down ? chart.height : chart.width) / 6;
      const from = [box.x + box.width / 2, box.y + box.height / 2];
      const drag = async (by, steps) => {
        await page.mouse.move(...from);
        await page.mouse.down();
        await page.mouse.move(from[0] + (down ? 0 : by), from[1] + (down ? by : 0), { steps });
        await page.mouse.up();
      };
      for (const by of [5, -5, band * 0.45, band * -0.45]) {
        for (const steps of [1, 6]) {
          await drag(by, steps);
          assert.equal(await reading(), "No number chosen yet", `${by}px in ${steps}`);
          await page.waitForTimeout(320);
        }
      }
      // Far enough, and it's a reading.
      await drag(band * 0.7, 6);
      assert.equal(await reading(), expected(TESTS[id].readings[3]));
      await page.close();
    });

    test(`${width}, ${id}: a second tap in the same place gives the same reading, and nothing moves`, async () => {
      const { page, reading, tap } = await open(width, id);
      const chart = await page.locator(".eg-chart").boundingBox();
      const down = width < 1000;
      // On the number, in the middle of the chart, and in the strip's own column.
      const places = down ? [40, width / 2, width - 60] : [chart.y + 40, chart.y + chart.height * 0.6, chart.y + chart.height - 20];
      for (const wait of [200, 580, 1000]) {
        for (const place of places) {
          for (const [i, r] of TESTS[id].readings.entries()) {
            const at = down ? [place, chart.y + (chart.height * (i + 0.5)) / 6] : [(chart.width * (i + 0.5)) / 6, place];
            // The far end first, so the strip always has somewhere to come from.
            await tap(...(down ? [40, chart.y + (chart.height * (i < 3 ? 5.5 : 0.5)) / 6] : [(chart.width * (i < 3 ? 5.5 : 0.5)) / 6, chart.y + 20]));
            await page.waitForTimeout(320);
            // On wide screens the last answer's own buttons can lie over a band.
            if (await page.evaluate(([x, y]) => document.elementFromPoint(x, y).closest(".eg-print :is(a, button)"), at)) continue;
            const foot = () => page.evaluate(() => [window.scrollY, document.querySelector(".eg-chart").getBoundingClientRect().top, document.querySelector(".eg-note").getBoundingClientRect().top]);
            const still = await foot();
            await tap(...at);
            assert.equal(await reading(), expected(r), `first tap at ${at}`);
            await page.waitForTimeout(wait);
            await tap(...at);
            assert.equal(await reading(), expected(r), `second tap at ${at} after ${wait}ms`);
            assert.deepEqual(await foot(), still, "the page moved");
          }
        }
      }
      await page.close();
    });

    test(`${width}, ${id}: a flick past the edge ends when it's let go`, async () => {
      const { page, reading } = await open(width, id);
      const box = await page.locator(".eg-pad").boundingBox();
      const from = [box.x + box.width / 2, box.y + box.height / 2];
      await page.mouse.move(...from);
      await page.mouse.down();
      await page.mouse.move(width - 1, 2);
      await page.mouse.up();
      const got = await reading();
      await page.mouse.move(...from, { steps: 5 });
      await page.waitForTimeout(350);
      assert.equal(await reading(), got);
      assert.equal(await page.locator(".eg-chart[data-held]").count(), 0);
      await page.close();
    });
  }
}
});

test("the keyboard reaches every number, and the first step never lands on a pass", async () => {
  for (const width of [390, 1280]) {
    for (const id of Object.keys(TESTS)) {
      const { page, reading } = await open(width, id);
      const pad = page.locator(".eg-pad");
      const [more, less] = width < 1000 ? ["ArrowDown", "ArrowUp"] : ["ArrowRight", "ArrowLeft"];
      for (const r of TESTS[id].readings) {
        await pad.press(more);
        assert.equal(await reading(), expected(r));
      }
      await pad.press("Home");
      assert.equal(await reading(), expected(TESTS[id].readings[0]));
      await page.reload();
      await pad.press(less);
      assert.equal(await reading(), expected(TESTS[id].readings[5]));
      await page.close();
    }
  }
});

test("choosing the other test starts blank, with the pad already in place", async () => {
  for (const width of [390, 1280]) {
    const { page, reading } = await open(width, "chlorine");
    await page.keyboard.press("Tab");
    await page.locator(".eg-pad").press("End");
    await page.waitForTimeout(350);
    const at = await page.evaluate(() => {
      const chart = document.querySelector(".eg-chart");
      const middle = () => {
        const [c, p] = [chart, document.querySelector(".eg-pad")].map((el) => el.getBoundingClientRect());
        return [(p.x + p.width / 2 - c.x) / c.width, (p.y + p.height / 2 - c.y) / c.height];
      };
      document.querySelectorAll(".eg-switch button")[1].click();
      const blank = () => document.querySelector(".eg-pad").getAttribute("aria-valuetext").startsWith("No");
      return new Promise((done) => {
        const look = () => (blank() ? done(middle()) : requestAnimationFrame(look));
        look();
      });
    });
    assert.ok(Math.abs(at[width < 1000 ? 1 : 0] - 0.5) < 0.01, `${width}: pad at ${at}`);
    assert.equal(await reading(), "No number chosen yet");
    await page.close();
  }
});
