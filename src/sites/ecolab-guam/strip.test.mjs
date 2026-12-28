// The strip, touched everywhere. The only thing that may ever set a reading is the number itself.
// Run: npm run test:ecolab (starts its own server; set BASE_URL to use one that's already up)
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { chromium, webkit } from "playwright";
import { createServer } from "vite";
import { TESTS } from "./data.ts";

const SIZES = { 320: 568, 390: 844, 768: 1024, 1280: 800 };
const QUERY = { chlorine: "", quat: "?test=quat" };
const GRID = 4;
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

/** Opens the chart fresh, with nothing chosen. */
async function open(engine, width, id, { height = SIZES[width], reducedMotion = "no-preference" } = {}) {
  const page = await browsers[engine].newPage({ viewport: { width, height }, hasTouch: width < 1000, reducedMotion });
  await page.goto(`${base}/ecolab-guam/${QUERY[id]}`, { waitUntil: "load" });
  await page.locator(".eg-band").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  const chosen = () => page.evaluate(() => [...document.querySelectorAll(".eg-band")].findIndex((b) => b.getAttribute("aria-pressed") === "true"));
  assert.equal(await chosen(), -1, "nothing is chosen on arrival");
  return { page, chosen, tap: (x, y) => (width < 1000 ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)) };
}
/** The six number buttons, and everything a finger could take for the chart. */
const layout = (page) =>
  page.evaluate(() => {
    const box = (el) => {
      const { left, top, right, bottom } = el.getBoundingClientRect();
      return { left, top, right, bottom };
    };
    return { bands: [...document.querySelectorAll(".eg-band")].map(box), chart: box(document.querySelector(".eg-chart")), lane: box(document.querySelector(".eg-lane")), marks: [...document.querySelectorAll(".eg-band > *")].map(box) };
  });
/** Waits until the page has stopped scrolling. */
const settled = (page) =>
  page.evaluate(
    () =>
      new Promise((done) => {
        let last = window.scrollY;
        let still = 0;
        const look = () => {
          still = window.scrollY === last ? still + 1 : 0;
          last = window.scrollY;
          if (still > 8) done();
          else setTimeout(look, 30);
        };
        look();
      }),
  );
const inside = (b, x, y) => x >= b.left && x < b.right && y >= b.top && y < b.bottom;

for (const engine of ["chromium", "webkit"]) {
  describe(engine, { concurrency: 2 }, () => {
    for (const width of Object.keys(SIZES).map(Number)) {
      for (const id of Object.keys(TESTS)) {
        test(`${width}, ${id}: a click at every point of the chart sets a number only on that number`, async () => {
          const { page } = await open(engine, width, id, { height: 1100, reducedMotion: "reduce" });
          // A real click goes to whatever is on top at that point, so ask the browser what that is, and click it.
          const wrong = await page.evaluate(
            async ({ GRID }) => {
              const bands = () => [...document.querySelectorAll(".eg-band")];
              const on = () => bands().findIndex((b) => b.getAttribute("aria-pressed") === "true");
              const settle = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
              const wrong = [];
              let points = 0;
              for (let before = -1; before < 6; before += 1) {
                if (before >= 0) {
                  bands()[before].click();
                  await settle();
                }
                const chart = document.querySelector(".eg-chart").getBoundingClientRect();
                const cells = bands().map((b) => b.getBoundingClientRect());
                const hits = new Map();
                for (let y = Math.max(0, chart.top - 8); y < chart.bottom + 8; y += GRID) {
                  for (let x = 1; x < window.innerWidth; x += GRID) {
                    points += 1;
                    const el = document.elementFromPoint(x, y);
                    const cell = cells.findIndex((c) => x >= c.left && x < c.right && y >= c.top && y < c.bottom);
                    const number = el?.closest(".eg-band");
                    // What's on top is a number exactly where that number's own cell is.
                    // (On the pixel an edge falls across, either side may win.)
                    const edge = cell >= 0 && Math.min(Math.abs(x - cells[cell].left), Math.abs(y - cells[cell].top), Math.abs(x - cells[cell].right), Math.abs(y - cells[cell].bottom)) < 1;
                    if ((number ? bands().indexOf(number) : -1) !== cell && !edge) wrong.push([before, x, y, cell, el?.className]);
                    if (el && !number && !el.closest("a, .eg-link, .eg-switch")) hits.set(el, [x, y]);
                  }
                }
                for (const [el, at] of hits) {
                  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
                  await settle();
                  if (on() !== before) wrong.push([before, ...at, "changed to", on(), el.className]);
                }
              }
              return { wrong: wrong.slice(0, 5), points };
            },
            { GRID },
          );
          assert.ok(wrong.points > 10000, `${wrong.points} points`);
          assert.deepEqual(wrong.wrong, []);
          await page.close();
        });

        test(`${width}, ${id}: real taps on the paper, its words and its edges set nothing, and point to the numbers`, async () => {
          const { page, chosen, tap } = await open(engine, width, id);
          await page.locator(".eg-chart").evaluate((el) => el.getBoundingClientRect().bottom > window.innerHeight && el.scrollIntoView({ block: "center" }));
          for (const before of [-1, 0, 2, 3, 5]) {
            if (before >= 0) {
              const b = (await layout(page)).bands[before];
              await tap(b.left + 20, (b.top + b.bottom) / 2);
              await page.waitForTimeout(300);
              await settled(page);
            }
            const { left, right, top, bottom } = (await layout(page)).lane;
            for (const across of [0.002, 0.1, 0.3, 0.5, 0.7, 0.9, 0.99]) {
              for (const down of [0.02, 0.15, 0.4, 0.6, 0.8, 0.97]) {
                const point = [left + (right - left) * across, top + (bottom - top) * down];
                // The last few pixels are this browser's own scrollbar once the page has moved.
                if (width < 1000 && before >= 0 && point[0] > width - 16) continue;
                if (point[1] > SIZES[width] - 1 || point[1] < 1 || (await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest("a, button"), point))) continue;
                await tap(...point);
                assert.equal(await chosen(), before, `tap at ${point} after ${before}`);
              }
            }
            assert.ok(await page.locator(".eg-chart[data-asked]").count(), "points back to the numbers");
          }
          await page.close();
        });

        test(`${width}, ${id}: every number can be seen, is never covered, and answers a single or a double tap`, async () => {
          const { page, chosen, tap } = await open(engine, width, id);
          const place = () => page.evaluate(() => [document.querySelector(".eg-chart").getBoundingClientRect().top, document.querySelector(".eg-note").getBoundingClientRect().top].map((y) => Math.round(y + window.scrollY)));
          const at = await layout(page);
          const still = await place();
          for (const mark of at.marks) assert.ok(mark.bottom <= SIZES[width] + 0.5 && mark.top >= 0, `on the first screen: ${JSON.stringify(mark)}`);
          for (const [i, b] of at.bands.entries()) {
            assert.ok(b.bottom <= SIZES[width] + 0.5, `number ${i} ends at ${b.bottom}`);
            assert.ok(b.bottom - b.top >= 44 && b.right - b.left >= 44);
            for (const wait of [0, 90, 350]) {
              const other = at.bands[(i + 3) % 6];
              await tap(other.left + 20, (other.top + other.bottom) / 2);
              await tap((b.left + b.right) / 2, (b.top + b.bottom) / 2);
              assert.equal(await chosen(), i, "first tap");
              await page.waitForTimeout(wait);
              await tap((b.left + b.right) / 2, (b.top + b.bottom) / 2);
              assert.equal(await chosen(), i, "second tap");
              await settled(page);
              assert.equal(await page.evaluate(() => window.scrollY), 0, "the page never moves");
              assert.deepEqual(await place(), still, "the page's own layout moved");
              assert.deepEqual(await layout(page).then((l) => l.bands), at.bands, "the numbers stay put");
            }
          }
          await page.close();
        });

        test(`${width}, ${id}: a drag or a swipe from anywhere sets nothing`, async () => {
          const { page, chosen } = await open(engine, width, id);
          const { bands, lane } = await layout(page);
          const middle = (b) => [(b.left + b.right) / 2, Math.min((b.top + b.bottom) / 2, SIZES[width] - 10)];
          for (const before of [-1, 1, 4]) {
            if (before >= 0) {
              await page.locator(".eg-band").nth(before).click();
              await page.waitForTimeout(40);
            }
            // From the paper over the numbers, from one number to another, and out and back again.
            for (const path of [
              [middle(lane), middle(bands[3])],
              [middle(lane), middle(bands[0]), middle(lane)],
              [middle(bands[1]), middle(bands[4])],
              [middle(bands[5]), middle(lane)],
            ]) {
              await page.mouse.move(...path[0]);
              await page.mouse.down();
              for (const point of path.slice(1)) await page.mouse.move(...point, { steps: 5 });
              await page.mouse.up();
              assert.equal(await chosen(), before, `${JSON.stringify(path)} after ${before}`);
            }
          }
          await page.close();
        });
      }
    }
  });
}

test("a thumb scrolls the page from anywhere on the strip, and sets nothing", async () => {
  for (const width of [320, 390, 768]) {
    const { page, chosen } = await open("chromium", width, "quat");
    const touch = await page.context().newCDPSession(page);
    const { bands, lane } = await layout(page);
    for (const [x, y] of [
      [(lane.left + lane.right) / 2, lane.top + 30],
      [(lane.left + lane.right) / 2, (lane.top + lane.bottom) / 2],
      [bands[4].left + 60, bands[4].top + 20],
    ]) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await touch.send("Input.synthesizeScrollGesture", { x, y, yDistance: -200, speed: 1200, gestureSourceType: "touch" });
      assert.ok((await page.evaluate(() => window.scrollY)) > 120, `${width}: scrolled from ${x}, ${y}`);
      assert.equal(await chosen(), -1);
    }
    await page.close();
  }
});

test("a tap on the next number always counts, however soon", async () => {
  for (const engine of ["chromium", "webkit"]) {
    for (const [width, height] of [[320, 568], [320, 640], [390, 844], [1280, 800]]) {
      for (const id of Object.keys(TESTS)) {
        for (const how of width < 1000 ? ["touch", "mouse"] : ["mouse"]) {
          const { page, chosen } = await open(engine, width, id, { height });
          const hit = (x, y) => (how === "touch" ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
          for (const wait of [100, 300, 700, 1200]) {
            for (const [a, b] of [0, 1, 2, 3, 4].flatMap((i) => [[i, i + 1], [i + 1, i]])) {
              // Both are tapped where they stand at that moment, like a thumb does.
              for (const i of [a, b]) {
                const on = (await layout(page)).bands[i];
                const y = Math.min((on.top + on.bottom) / 2, height - 4);
                assert.ok(y > on.top && y < on.bottom, "on the screen");
                await hit(on.left + 30, y);
                assert.equal(await chosen(), i, `${engine} ${width} × ${height}, ${id}, ${how}, ${a} then ${b} after ${wait} ms`);
                if (i === a) await page.waitForTimeout(wait);
              }
              assert.equal(await page.evaluate(() => window.scrollY), 0, "the page stays put");
            }
          }
          await page.close();
        }
      }
    }
  }
});

test("the strip's words can be selected without setting or losing a reading", async () => {
  const { page, chosen } = await open("chromium", 1280, "quat");
  await page.locator(".eg-band").nth(0).click();
  await page.waitForTimeout(350);
  await page.locator(".eg-print .eg-why").click({ clickCount: 3 });
  assert.match(await page.evaluate(() => window.getSelection().toString()), /below the label|lowest|Test the new sink/);
  assert.equal(await chosen(), 0);
  await page.close();
});

test("each number says its whole interval, and the answer says the same one", async () => {
  const wanted = { chlorine: ["0", "1 to 49", "50 to 99", "100", "101 to 200", "Over 200"], quat: ["0", "1 to 149", "150 to 199", "200 to 399", "400", "Over 400"] };
  const words = (text) => text.replace(/\s+/g, " ").trim();
  for (const width of [390, 1280]) {
    for (const id of Object.keys(TESTS)) {
      const { page } = await open("chromium", width, id, { reducedMotion: "reduce" });
      for (const [i, says] of wanted[id].entries()) {
        const band = page.locator(".eg-band").nth(i);
        assert.ok(words(await band.innerText()).startsWith(says), `${id} ${i}: ${words(await band.innerText())}`);
        await band.click();
        await page.waitForTimeout(200);
        assert.equal(words(await page.locator(".eg-print .eg-number, .eg-said[data-on] .eg-number").first().innerText()), `${says} ppm`);
      }
      await page.close();
    }
  }
});

test("before a number is chosen, the pad is off the scale", async () => {
  for (const engine of ["chromium", "webkit"]) {
    for (const width of [320, 390, 768, 1280, 1536]) {
      for (const id of Object.keys(TESTS)) {
        const { page } = await open(engine, width, id, { height: SIZES[width] ?? 864 });
        const [pad, first] = await page.evaluate(() => [".eg-pad", ".eg-colors-behind i"].map((s) => document.querySelector(s).getBoundingClientRect().toJSON()));
        if (width < 1000) assert.ok(pad.bottom <= first.top + 0.5 && pad.height > 20, `${width}: pad ends at ${pad.bottom}, numbers start at ${first.top}`);
        else assert.ok(pad.right <= first.left + 0.5 && pad.right > 30, `${width}: pad ends at ${pad.right}, numbers start at ${first.left}`);
        await page.close();
      }
    }
  }
});

test("on the lowest number, the pad keeps clear of the paper's end", async () => {
  for (const width of [320, 390, 768]) {
    for (const id of Object.keys(TESTS)) {
      const { page } = await open("chromium", width, id, { reducedMotion: "reduce" });
      await page.locator(".eg-band").nth(5).click();
      await page.waitForTimeout(100);
      const [pad, paper] = await page.evaluate(() => [".eg-pad", ".eg-paper"].map((s) => document.querySelector(s).getBoundingClientRect().bottom));
      assert.ok(paper - pad >= 4.5 && paper - pad <= 7, `${width}, ${id}: ${paper - pad}px`);
      await page.close();
    }
  }
});

test("the keyboard reaches every number, the arrows go the way they look, and only Enter or Space chooses", async () => {
  for (const engine of ["chromium", "webkit"]) {
    for (const width of [390, 1280]) {
      const { page, chosen } = await open(engine, width, "chlorine");
      const [on, back] = width < 1000 ? ["ArrowDown", "ArrowUp"] : ["ArrowRight", "ArrowLeft"];
      const at = () => page.evaluate(() => [...document.querySelectorAll(".eg-band")].indexOf(document.activeElement));
      await page.locator(".eg-switch button").nth(1).focus();
      await page.keyboard.press(engine === "webkit" ? "Alt+Tab" : "Tab");
      assert.equal(await at(), 0, "Tab lands on the first number");
      for (let i = 1; i < 6; i += 1) {
        await page.keyboard.press(on);
        assert.equal(await at(), i);
      }
      await page.keyboard.press(on);
      assert.equal(await at(), 5, "the last number is the end");
      await page.keyboard.press(back);
      assert.equal(await at(), 4);
      assert.equal(await chosen(), -1, "walking along them chooses nothing");
      await page.keyboard.press("Enter");
      assert.equal(await chosen(), 4);
      await page.keyboard.press("Home");
      await page.keyboard.press("Space");
      assert.equal(await chosen(), 0);
      await page.close();
    }
  }
});

test("choosing the other test starts blank", async () => {
  for (const width of [390, 1280]) {
    const { page, chosen } = await open("chromium", width, "chlorine");
    await page.locator(".eg-band").nth(3).click();
    await page.locator(".eg-switch button").nth(1).click();
    await page.locator('.eg-switch button[aria-pressed="true"]', { hasText: "Quat" }).waitFor();
    assert.equal(await chosen(), -1);
    assert.equal(await page.locator(".eg-chart[data-read]").count(), 0);
    await page.close();
  }
});

test("right after a tap, the number and what to do are on the screen, on every short phone", async () => {
  for (const engine of ["chromium", "webkit"]) {
    for (const [width, height] of [
      [320, 568],
      [320, 640],
      [360, 640],
      [375, 667],
      [390, 664],
      [390, 844],
      [844, 390],
    ]) {
      for (const id of Object.keys(TESTS)) {
        for (const reducedMotion of width === 320 ? ["no-preference", "reduce"] : ["no-preference"]) {
          const { page, chosen } = await open(engine, width, id, { height, reducedMotion });
          for (let i = 0; i < 6; i += 1) {
            const at = `${engine} ${width} × ${height}, ${id}, number ${i}`;
            await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
            await page.locator(".eg-band").nth(i).click();
            // Nearly always inside a second. A busy machine gets longer.
            await page.waitForFunction(
              () => {
                const inView = (el) => el && el.getBoundingClientRect().top >= 0 && el.getBoundingClientRect().bottom <= window.innerHeight;
                const said = document.querySelector(".eg-said[data-on]");
                return said && [...said.children].every(inView);
              },
              undefined,
              { timeout: 5000 },
            ).catch(() => assert.fail(`${at}: the answer is off the screen`));
            assert.equal(await chosen(), i, at);
            const { verdict, out } = TESTS[id].readings[i];
            const says = await page.locator(".eg-said[data-on]").innerText();
            assert.ok(says.includes(verdict), `${at}: ${says}`);
            assert.equal(says.includes("Ask your manager or call before using those dishes."), !!out, at);
            if (height > 500) assert.ok((await page.locator(".eg-band").nth(i).boundingBox()).y >= 0, `${at}: the number tapped is still in view`);
          }
          await page.close();
        }
      }
    }
  }
});

test("the wall sheet prints on one letter page, down to its last line", async () => {
  for (const width of [390, 1280]) {
    const page = await browsers.chromium.newPage({ viewport: { width, height: 844 } });
    await page.goto(`${base}/ecolab-guam/ranges`, { waitUntil: "load" });
    await page.locator(".eg-sheet-foot").waitFor();
    await page.evaluate(() => document.fonts.ready);
    for (const how of [{ preferCSSPageSize: true }, { format: "Letter", margin: { top: "0.5in", right: "0.5in", bottom: "0.5in", left: "0.5in" } }]) {
      const pdf = (await page.pdf(how)).toString("latin1");
      assert.deepEqual([...pdf.matchAll(/\/Count (\d+)/g)].map((m) => m[1]), ["1"], `from ${width}`);
    }
    // Laid out at the paper's own width: everything down to the last caution fits, with room for another browser's fonts.
    await page.setViewportSize({ width: 720, height: 960 });
    await page.emulateMedia({ media: "print" });
    const foot = page.locator(".eg-sheet-foot");
    assert.match(await foot.innerText(), /health inspector decide\.$/);
    const { y, height } = await foot.boundingBox();
    assert.ok(y + height <= 960 - 14, `from ${width}: the last line ends at ${y + height} of 960`);
    await page.close();
  }
});

test("a swipe that starts on the paper or a number, straight or slanted, slow or fast, sets nothing and changes nothing", async () => {
  // A thumb's arc leans 13 to 35 degrees. The paper isn't something to drag, so none of it may count as a tap or a drag.
  for (const width of [320, 390, 768]) {
    const { page, chosen } = await open("chromium", width, "quat");
    const touch = await page.context().newCDPSession(page);
    for (const before of [-1, 1, 4]) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      if (before >= 0) await page.locator(".eg-band").nth(before).click();
      await page.waitForTimeout(350);
      const said = () => page.evaluate(() => [document.querySelector(".eg-top").innerText, document.querySelector(".eg-chart").style.cssText].join());
      const was = await said();
      const { bands, lane } = await layout(page);
      const pad = await page.locator(".eg-pad").boundingBox();
      for (const [x, y] of [[pad.x + pad.width / 2, pad.y + pad.height / 2], [(lane.left + lane.right) / 2, lane.top + 90], [bands[2].left + 50, bands[2].top + 20]]) {
        // From sideways, and from straight up the page.
        for (const lean of [0, 15, 25, 35, 55, 65, 75, 90]) {
          for (const ms of [60, 180, 500]) {
            await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
            const far = Math.min(150, x - 6);
            const steps = 8;
            const point = (i) => ({ x: Math.max(2, x - Math.cos((lean * Math.PI) / 180) * far * (i / steps)), y: Math.max(2, y - Math.sin((lean * Math.PI) / 180) * far * (i / steps)) });
            await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point(0)] });
            for (let i = 1; i <= steps; i += 1) {
              await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [point(i)] });
              await page.waitForTimeout(ms / steps);
            }
            await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
            assert.equal(await chosen(), before, `${width}, from ${Math.round(x)}, ${Math.round(y)}, ${lean} degrees in ${ms} ms, after ${before}`);
            assert.equal(await said(), was);
          }
        }
      }
    }
    await page.close();
  }
});

test("what sticks to the top of a phone never covers the call button, and the introduction is gone while a reading shows", async () => {
  for (const engine of ["chromium", "webkit"]) {
    for (const [width, height] of [[320, 568], [360, 640], [390, 844], [768, 1024], [390, 664]]) {
      for (const id of Object.keys(TESTS)) {
        const { page } = await open(engine, width, id, { height, reducedMotion: "reduce" });
        // The Harmon number is under the chart, by the call button.
        assert.ok(await page.locator('.eg-below a[href="tel:+16716485221"]').locator("visible=true").count(), "the Harmon number");
        const intro = page.locator(".eg-intro h1");
        assert.equal(await intro.isVisible(), true);
        await page.locator(".eg-band").nth(2).click();
        assert.equal(await intro.isVisible(), false);
        assert.equal(await page.getByRole("heading", { name: "What did your strip read?" }).count(), 0, "a screen reader doesn't hear it either");
        const covered = await page.evaluate(async () => {
          const call = document.querySelector(".eg-answer[data-on] .eg-call");
          const wrong = [];
          const end = call.getBoundingClientRect().bottom + window.scrollY;
          for (let to = 0; to < end; to += 12) {
            window.scrollTo({ top: to, behavior: "instant" });
            await new Promise((done) => requestAnimationFrame(done));
            const { left, right, top, bottom } = call.getBoundingClientRect();
            for (const at of [top + 3, (top + bottom) / 2, bottom - 3]) {
              if (at < 0 || at > window.innerHeight - 1) continue;
              if (document.elementFromPoint((left + right) / 2, at)?.closest(".eg-call") !== call) wrong.push([to, at]);
            }
          }
          return wrong;
        });
        assert.deepEqual(covered, [], `${engine} ${width}, ${id}`);
        await page.close();
      }
    }
  }
});

test("switching strips never moves the numbers", async () => {
  for (const engine of ["chromium", "webkit"]) {
    for (const width of [320, 360, 390, 600, 768, 960, 1024, 1280]) {
      const { page } = await open(engine, width, "chlorine", { height: SIZES[width] ?? 844 });
      // The numbers, and everything under them: the notes, then the next part of the page.
      const at = async () => [...(await layout(page)).bands.map((b) => Math.round(b.top)), ...(await page.evaluate(() => [...document.querySelectorAll(".eg-note:not([inert]) p, .eg-places")].map((el) => Math.round(el.getBoundingClientRect().top + window.scrollY))))];
      const was = await at();
      for (const n of [1, 0, 1]) {
        await page.locator(".eg-switch button").nth(n).click();
        await page.locator(".eg-switch button").nth(n).and(page.locator('[aria-pressed="true"]')).waitFor();
        assert.deepEqual(await at(), was, `${engine} ${width}`);
        await page.locator(".eg-band").nth(2).click();
        assert.deepEqual(await at(), was, `${engine} ${width}, with an answer`);
      }
      await page.close();
    }
  }
});
