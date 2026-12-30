// A picture whose connection dropped comes back by itself, in Safari's engine and in Chrome's.
// Run: node --test src/kit/steadyPictures.browser.mjs (starts its own server; set BASE_URL to use one that's already up). Needs the private pictures.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import http from "node:http";
import { after, before, test } from "node:test";
import { chromium, webkit } from "playwright";
import { createServer } from "vite";

/** One of each way the concepts draw their pictures: a stage that waits for its own, and a plain photo down the page. */
const PLACES = [
  { slug: "idi", page: "/idi/?sheet=cheese", picture: /\/cheese-(phone|wide)-/ },
  { slug: "cosmos", page: "/cosmos", picture: /\/payless-/ },
];
const engines = { webkit, chromium };
let server;
let base = process.env.BASE_URL;

before(async () => {
  if (base) return;
  process.env.HELD_PREVIEW = "1";
  server = await createServer({ server: { host: "127.0.0.1", port: 4329, strictPort: false, hmr: false }, logLevel: "error" });
  await server.listen();
  base = server.resolvedUrls.local[0].replace(/\/$/, "");
});
after(() => server?.close());

/** A real server in front of the site that hangs up on `picture` until `mend()`. A blocked request in the test browser wouldn't be the same thing. */
async function weakSignal(picture) {
  let down = true;
  const asked = [];
  const front = http.createServer((req, res) => {
    if (picture.test(req.url)) {
      asked.push({ url: req.url, answered: !down });
      if (down) return req.socket.destroy();
    }
    const { host: _, ...headers } = req.headers;
    http
      .get(new URL(req.url, base), { headers }, (from) => {
        res.writeHead(from.statusCode, from.headers);
        from.pipe(res);
      })
      .on("error", () => res.destroy());
  });
  await new Promise((done) => front.listen(0, "127.0.0.1", done));
  const close = () => (front.closeAllConnections(), new Promise((done) => front.close(done)));
  return { url: `http://127.0.0.1:${front.address().port}`, asked, mend: () => (down = false), close };
}

for (const { slug, page: path, picture } of PLACES)
  for (const [engine, type] of Object.entries(engines))
    test(`${engine}, ${slug}: a picture that failed comes back by itself`, { skip: !process.env.BASE_URL && !existsSync(`assets-private/${slug}/images.json`) && "no private pictures here" }, async () => {
      const front = await weakSignal(picture);
      const browser = await type.launch();
      try {
        const page = await browser.newPage({ viewport: { width: 390, height: 664 } });
        const failed = () => page.evaluate((source) => [...document.images].filter((img) => new RegExp(source).test(img.currentSrc || img.src)).map((img) => ({ down: img.complete && !img.naturalWidth, up: img.naturalWidth > 0 })), picture.source);
        await page.goto(front.url + path, { waitUntil: "commit" });
        await assertSoon(async () => (await failed()).some((img) => img.down), 20_000, "it never failed");
        assert.ok(front.asked.length > 0 && front.asked.every((each) => !each.answered));
        front.mend();
        await assertSoon(async () => (await failed()).length > 0 && (await failed()).every((img) => img.up), 30_000, "it never came back");
        // What makes it new to the browser stays on the phone.
        assert.ok(front.asked.every((each) => !each.url.includes("again")), JSON.stringify(front.asked));
      } finally {
        await browser.close();
        await front.close();
      }
    });

async function assertSoon(ok, ms, why) {
  const end = Date.now() + ms;
  while (!(await ok())) {
    assert.ok(Date.now() < end, why);
    await new Promise((done) => setTimeout(done, 200));
  }
}
