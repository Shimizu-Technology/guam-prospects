// The opening, when a picture is slow or never comes, and when a hand is quicker than the page.
// Run: npm run test:idi (starts its own server; set BASE_URL to use one that's already up). Needs the private pictures.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { after, before, test } from "node:test";
import { chromium, webkit } from "playwright";
import { createServer } from "vite";

const skip = !process.env.BASE_URL && !existsSync("assets-private/idi/images.json") && "no private pictures here";
const engines = {};
let server;
let base = process.env.BASE_URL;

before(async () => {
  if (skip) return;
  if (!base) {
    process.env.HELD_PREVIEW = "1";
    server = await createServer({ server: { host: "127.0.0.1", port: Number(process.env.SHOTS_PORT ?? 4319), strictPort: false }, logLevel: "error" });
    await server.listen();
    base = server.resolvedUrls.local[0].replace(/\/$/, "");
  }
  engines.webkit = await webkit.launch();
  engines.chromium = await chromium.launch({ channel: "chromium" }).catch(() => chromium.launch());
});
after(async () => {
  await Promise.all(Object.values(engines).map((b) => b.close()));
  await server?.close();
});

/** Home, settled. `hold` names pictures that wait for `release()`; `block` names pictures that fail until `unblock()`. */
async function open(engine, { width = 390, height = 664, still = false, hold, block, sheet = "produce", ready = true } = {}) {
  const context = await engines[engine].newContext({ viewport: { width, height }, hasTouch: width < 1000, reducedMotion: still ? "reduce" : "no-preference" });
  const page = await context.newPage();
  let release = () => {};
  const held = new Promise((done) => (release = done));
  let blocked = true;
  if (hold) await page.route(hold, (r) => held.then(() => r.continue()));
  if (block) await page.route(block, (r) => (blocked ? r.abort() : r.continue()));
  await page.goto(`${base}/idi/${sheet === "produce" ? "" : `?sheet=${sheet}`}`, { waitUntil: "commit" });
  if (ready) {
    await page.locator(`.print[data-sheet="${sheet}"][data-ready]`).waitFor();
    await page.waitForTimeout(900);
  }
  const choose = (name) => page.locator(".tray-row button", { hasText: name }).evaluate((b) => b.click());
  const onTop = (id) => page.locator(`.print[data-sheet="${id}"]:not([inert])`).waitFor();
  return { page, context, choose, onTop, release, unblock: () => (blocked = false) };
}
const peeled = (page) => page.evaluate(() => ({ step: history.state?.peeled ?? null, label: document.querySelector(".print:not([inert]) .label")?.inert === false }));

test("less motion: a swipe that waited for its picture lands on screen with its sticker", { skip }, async () => {
  const { page, context, onTop, release } = await open("chromium", { still: true, hold: /blueberries-(phone|wide)/ });
  const cdp = await context.newCDPSession(page);
  const touch = (type, x) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: x === undefined ? [] : [{ x, y: 250 }] });
  await touch("touchStart", 372);
  for (let x = 350; x >= 140; x -= 30) await touch("touchMove", x);
  await page.locator('.print[data-sheet="air"][data-coming]').waitFor({ state: "attached" });
  release();
  await page.locator('.print[data-sheet="air"][data-ready]').waitFor({ state: "attached" });
  await touch("touchMove", 130);
  await touch("touchEnd");
  await onTop("air");
  await page.waitForTimeout(300);
  const at = await page.evaluate(() => {
    const print = document.querySelector('.print[data-sheet="air"]');
    return { left: print.getBoundingClientRect().left, spot: getComputedStyle(print.querySelector(".spot")).opacity, prints: document.querySelectorAll(".print").length, name: document.querySelector(".pick h2").textContent };
  });
  assert.deepEqual(at, { left: 0, spot: "1", prints: 1, name: "Air-flown produce" });
  await context.close();
});

for (const engine of ["webkit", "chromium"]) {
  test(`${engine}: Back right after a tap on a landing sticker leaves it on`, { skip }, async () => {
    const { page, context, choose, onTop } = await open(engine);
    await choose("Cheese");
    await onTop("cheese");
    await page.locator('.print[data-sheet="cheese"] .peel-hit').evaluate((b) => b.click());
    assert.equal((await peeled(page)).step, "cheese");
    await page.evaluate(() => history.back());
    await page.waitForTimeout(2200);
    assert.deepEqual(await peeled(page), { step: null, label: false });
    await context.close();
  });

  test(`${engine}: leaving while a peel is waiting doesn't touch the next page's history`, { skip }, async () => {
    const { page, context, choose, onTop } = await open(engine, { width: 1280, height: 800 });
    await choose("Cheese");
    await onTop("cheese");
    // A key press on a button is a click with no pointer.
    await page.locator('.print[data-sheet="cheese"] .peel-hit').evaluate((b) => b.click());
    await page.locator('.id-header a[href$="/breads"]').evaluate((a) => a.click());
    await page.waitForURL(/\/idi\/breads/);
    await page.waitForTimeout(1900);
    assert.equal((await peeled(page)).step, null);
    await page.goBack();
    await page.locator(".stage").waitFor();
    assert.match(new URL(page.url()).pathname, /^\/idi\/?$/);
    await context.close();
  });

  test(`${engine}: focus on a sticker moves to the one that covers it`, { skip }, async () => {
    const { page, context, choose, onTop, release } = await open(engine, { hold: /cheese-(phone|wide)/ });
    await choose("Cheese");
    await page.locator(".pick-late").waitFor();
    await page.locator('.print[data-sheet="produce"] .peel-hit').focus();
    release();
    await onTop("cheese");
    await page.waitForTimeout(1200);
    assert.equal(await page.evaluate(() => document.activeElement.closest(".print")?.dataset.sheet), "cheese");
    assert.equal(await page.evaluate(() => document.activeElement.className), "peel-hit");
    assert.equal(await page.locator(".pick-late").count(), 0);
    await context.close();
  });

  test(`${engine}: a picture that never comes is given up, and choosing it again fetches it`, { skip }, async () => {
    const { page, context, choose, onTop, unblock } = await open(engine, { block: /cheese-(phone|wide)/ });
    await choose("Cheese");
    await page.locator(".pick", { hasText: "didn’t load" }).waitFor({ timeout: 15_000 });
    const after = await page.evaluate(() => ({ late: document.querySelectorAll("[data-late], .pick-late, [data-coming]").length, name: document.querySelector(".pick h2").textContent, food: document.querySelector(".print:not([inert])").dataset.sheet }));
    assert.deepEqual(after, { late: 0, name: "Cheese", food: "produce" });
    unblock();
    await choose("Cheese");
    await onTop("cheese");
    assert.match(await page.locator(".pick").innerText(), /Cheese and sour cream/);
    await context.close();
  });

  // The kit asks for a failed picture five times in 45 seconds and then stops, so by then only a tap can bring it.
  test(`${engine}: the first picture is given up the same way, and choosing it again brings it with its sticker`, { skip }, async () => {
    const { page, context, choose, unblock } = await open(engine, { sheet: "cheese", ready: false, block: /cheese-(phone|wide)/ });
    await page.locator(".pick", { hasText: "didn’t load" }).waitFor({ timeout: 20_000 });
    await page.waitForTimeout(39_000);
    // Tapped with the signal still gone: it says so again and doesn't stay on "Loading".
    await choose("Cheese");
    await page.locator(".pick", { hasText: "didn’t load" }).waitFor({ state: "hidden" });
    await page.locator(".pick", { hasText: "didn’t load" }).waitFor({ timeout: 20_000 });
    unblock();
    await page.waitForTimeout(1500);
    assert.equal(await page.locator(".print[data-ready]").count(), 0);
    await choose("Cheese");
    await page.locator('.print[data-sheet="cheese"][data-ready]').waitFor();
    await page.waitForTimeout(900);
    const at = await page.evaluate(() => ({ prints: document.querySelectorAll(".print").length, spot: getComputedStyle(document.querySelector(".spot")).visibility, late: document.querySelectorAll(".pick-late, [data-late]").length }));
    assert.deepEqual(at, { prints: 1, spot: "visible", late: 0 });
    assert.match(await page.locator(".pick").innerText(), /Cheese and sour cream/);
    await page.locator('.print[data-sheet="cheese"] .peel-hit').evaluate((b) => b.click());
    await page.locator(".pick .press", { hasText: "Put it back" }).waitFor();
    await context.close();
  });

  test(`${engine}: the first picture still lands by itself if the signal returns`, { skip }, async () => {
    const { page, context, choose, onTop, unblock } = await open(engine, { sheet: "cheese", ready: false, block: /cheese-(phone|wide)/ });
    await page.locator(".pick", { hasText: "didn’t load" }).waitFor({ timeout: 20_000 });
    unblock();
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await page.locator('.print[data-sheet="cheese"][data-ready]').waitFor();
    assert.match(await page.locator(".pick").innerText(), /Cheese and sour cream/);
    await choose("Freeze");
    await onTop("freeze");
    await context.close();
  });
}

test("the peeled label says its name once, on a short phone and a tall one", { skip }, async () => {
  for (const height of [664, 874]) {
    const { page, context, choose, onTop } = await open("webkit", { height });
    await choose("Cheese");
    await onTop("cheese");
    await page.waitForTimeout(1200);
    await page.locator('.print[data-sheet="cheese"] .peel-hit').evaluate((b) => b.click());
    await page.locator(".pick .press", { hasText: "Put it back" }).waitFor();
    const heading = await page.locator('.print[data-sheet="cheese"] .label h2').innerText();
    assert.equal(heading.replace(/\s+/g, " ").trim(), "Cheese price sheet");
    await context.close();
  }
});
