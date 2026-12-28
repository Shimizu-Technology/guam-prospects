#!/usr/bin/env node
/**
 * Traces the finished drawings to flat shapes in ../traced/, which a build without the private image
 * files shows instead. Reads the cropped files that `npm run images -- pacific-grocers` makes.
 * Usage, from the repo root: node src/sites/pacific-grocers/art/trace.mjs
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const from = path.resolve("assets-private/pacific-grocers");
const to = new URL("../traced/", import.meta.url);

function palette(px, n) {
  // k-means from evenly spaced luminance seeds: the same picture always gives the same colors
  const lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  const sorted = [...px].sort((a, b) => lum(a) - lum(b));
  let means = Array.from({ length: n }, (_, i) => [...sorted[Math.floor(((i + 0.5) / n) * sorted.length)]]);
  for (let round = 0; round < 14; round++) {
    const sums = means.map(() => [0, 0, 0, 0]);
    for (const p of px) {
      const s = sums[nearest(means, p)];
      s[0] += p[0];
      s[1] += p[1];
      s[2] += p[2];
      s[3] += 1;
    }
    means = means.map((m, i) => (sums[i][3] ? sums[i].slice(0, 3).map((v) => v / sums[i][3]) : m));
  }
  return means.sort((a, b) => lum(a) - lum(b));
}
function nearest(means, p) {
  let best = 0;
  let d = Infinity;
  means.forEach((m, i) => {
    const q = (m[0] - p[0]) ** 2 + (m[1] - p[1]) ** 2 + (m[2] - p[2]) ** 2;
    if (q < d) [d, best] = [q, i];
  });
  return best;
}

/** Outlines of every filled area, walking pixel edges, then thinned. */
function outlines(on, w, h) {
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && on[x + y * w];
  const next = new Map();
  const add = (a, b) => next.set(a, [...(next.get(a) ?? []), b]);
  const W = w + 1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!at(x, y)) continue;
      if (!at(x, y - 1)) add(x + y * W, x + 1 + y * W);
      if (!at(x + 1, y)) add(x + 1 + y * W, x + 1 + (y + 1) * W);
      if (!at(x, y + 1)) add(x + 1 + (y + 1) * W, x + (y + 1) * W);
      if (!at(x - 1, y)) add(x + (y + 1) * W, x + y * W);
    }
  let d = "";
  while (next.size) {
    const start = next.keys().next().value;
    const pts = [];
    let p = start;
    do {
      const list = next.get(p);
      const q = list.pop();
      if (!list.length) next.delete(p);
      pts.push([p % W, Math.floor(p / W)]);
      p = q;
    } while (p !== start);
    let area = 0;
    pts.forEach(([x, y], i) => {
      const [a, b] = pts[(i + 1) % pts.length];
      area += x * b - a * y;
    });
    if (Math.abs(area) / 2 < 7) continue;
    // corners become midpoints, which rounds the stair steps
    const mid = pts.map(([x, y], i) => [(x + pts[(i + 1) % pts.length][0]) / 2, (y + pts[(i + 1) % pts.length][1]) / 2]);
    const half = Math.floor(mid.length / 2);
    const thin = [...simplify(mid.slice(0, half + 1), 0.62).slice(0, -1), ...simplify([...mid.slice(half), mid[0]], 0.62).slice(0, -1)];
    if (thin.length < 3) continue;
    let [px, py] = thin[0].map((v) => Math.round(v * 2));
    d += `M${px} ${py}l`;
    d += thin
      .slice(1)
      .map(([x, y]) => {
        const [a, b] = [Math.round(x * 2), Math.round(y * 2)];
        const step = `${a - px} ${b - py}`;
        [px, py] = [a, b];
        return step;
      })
      .join(" ")
      .replace(/ -/g, "-");
    d += "z";
  }
  return d;
}
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts.at(-1)];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6;
  let far = 0;
  let index = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs((b[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (b[1] - a[1])) / len;
    if (d > far) [far, index] = [d, i];
  }
  return far <= tol ? [a, b] : [...simplify(pts.slice(0, index + 1), tol).slice(0, -1), ...simplify(pts.slice(index), tol)];
}

/** How wide each kind of drawing is traced, and in how many colors. */
function detail(name) {
  if (name === "shelf-wide") return [620, 18];
  if (name.startsWith("shelf")) return [400, 18];
  if (name.startsWith("week")) return [360, 10];
  // wide enough for the names on the packages to stay readable
  return [name.startsWith("fill") ? 300 : 230, 9];
}

fs.rmSync(to, { recursive: true, force: true });
fs.mkdirSync(to);
const largest = new Map();
for (const file of fs.readdirSync(from)) {
  const [, name, width] = /^((?:shelf|week|fill|solo)-.+)-(\d+)\.webp$/.exec(file) ?? [];
  if (name && Number(width) > (largest.get(name) ?? 0)) largest.set(name, Number(width));
}
let total = 0;
for (const [name, size] of [...largest].sort()) {
  const [width, count] = detail(name);
  const { data, info } = await sharp(path.join(from, `${name}-${size}.webp`)).resize({ width }).median(name.startsWith("shelf") ? 3 : 1).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = info.width * info.height;
  const px = Array.from({ length: n }, (_, i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]);
  const solid = Array.from({ length: n }, (_, i) => data[i * 4 + 3] > 127);
  const colors = palette(px.filter((_, i) => solid[i]), count);
  const rank = px.map((p) => nearest(colors, p));
  // each layer covers its own color and everything lighter, so there are no gaps between shapes
  const layers = colors.map((c, i) => {
    const fill = c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
    return `<path fill="#${fill}" fill-rule="evenodd" d="${outlines(rank.map((r, k) => solid[k] && r >= i), info.width, info.height)}"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${info.width * 2} ${info.height * 2}">${layers.join("")}</svg>\n`;
  fs.writeFileSync(new URL(`${name}.svg`, to), svg);
  total += svg.length;
}
console.log(largest.size, "drawings,", Math.round(total / 1024), "kB");
