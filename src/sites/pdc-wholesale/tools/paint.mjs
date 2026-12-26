#!/usr/bin/env node
/**
 * Lays lettering and arrows on the floor of each photo, in that photo's own perspective,
 * and writes the outlines to ../paint.json, with the patch of floor each one covers so the wear
 * in Scene.tsx can lie in the same perspective. Coordinates are pixels of the original photo.
 *
 * Needs opentype.js and Overpass (SIL OFL) as a .woff, neither of which ships with the site:
 *   npm i --prefix /tmp/paint opentype.js@1 @fontsource/overpass@5
 *   node src/sites/pdc-wholesale/tools/paint.mjs /tmp/paint
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const toolDir = path.resolve(process.argv[2] ?? ".");
const opentype = createRequire(path.join(toolDir, "x.js"))("opentype.js");
const file = fs.readFileSync(path.join(toolDir, "node_modules/@fontsource/overpass/files/overpass-latin-900-normal.woff"));
const font = opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));

/** A rectangle lying on the floor: its near edge at `near`, its far edge at `far`, both sides running to the vanishing point. */
function floorQuad([vx, vy], near, far, left, right) {
  const k = (far - vy) / (near - vy);
  return [[vx + (left - vx) * k, far], [vx + (right - vx) * k, far], [right, near], [left, near]];
}

const cross = ([a, b], [c, d], [e, f], [g, h]) => {
  const den = (a - c) * (f - h) - (b - d) * (e - g);
  const p = a * d - b * c, q = e * h - f * g;
  return [(p * (e - g) - (a - c) * q) / den, (p * (f - h) - (b - d) * q) / den];
};
/** A rectangle on the floor seen from a corner: `along` is where its base runs to on the horizon, `away` where its sides run to. */
function cornerQuad({ along, away, from, to, depth }) {
  const bl = from, br = [to, from[1] + ((along[1] - from[1]) / (along[0] - from[0])) * (to - from[0])];
  const tl = [0, 1].map((i) => bl[i] + (away[i] - bl[i]) * depth);
  return [tl, cross(tl, along, br, away), br, bl];
}

/** Projective map from the unit square to a quad (top-left, top-right, bottom-right, bottom-left). */
function project([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det, h = (dx1 * sy - sx * dy1) / det;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
  return ([u, v]) => { const w = g * u + h * v + 1; return [(a * u + b * v + x0) / w, (d * u + e * v + y0) / w]; };
}

const STEPS = 7;
/** Path commands to closed polylines, fine enough that straight sides stay straight and bowls stay round once warped. */
function polylines(commands) {
  const out = []; let cur = [], p = [0, 0];
  const add = (fn, n) => { for (let i = 1; i <= n; i++) cur.push(fn(i / n)); };
  for (const c of commands) {
    const q = [c.x, c.y], s = p;
    if (c.type === "M") { if (cur.length > 2) out.push(cur); cur = [q]; }
    else if (c.type === "L") cur.push(q);
    else if (c.type === "Q") add((t) => [0, 1].map((i) => (1 - t) ** 2 * s[i] + 2 * t * (1 - t) * [c.x1, c.y1][i] + t * t * q[i]), STEPS);
    else if (c.type === "C") add((t) => [0, 1].map((i) => (1 - t) ** 3 * s[i] + 3 * t * (1 - t) ** 2 * [c.x1, c.y1][i] + 3 * t * t * (1 - t) * [c.x2, c.y2][i] + t ** 3 * q[i]), STEPS);
    else if (c.type === "Z") { out.push(cur); cur = []; }
    if (c.type !== "Z") p = q;
  }
  if (cur.length > 2) out.push(cur);
  return out;
}

function warp(lines, quad) {
  const xs = lines.flat().map((p) => p[0]), ys = lines.flat().map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const map = project(quad);
  return lines.map((l) => "M" + l.map(([x, y]) => map([(x - x0) / (x1 - x0), (y - y0) / (y1 - y0)]).map((n) => Math.round(n)).join(" ")).join("L") + "Z").join("");
}

const word = (text, quad) => warp(polylines(font.getPath(text, 0, 0, 1000, { letterSpacing: 0.02 }).commands), quad);
/** A road arrow, pointing away from the viewer unless turned. */
const ARROW = [[[0.34, 1], [0.34, 0.42], [0, 0.42], [0.5, 0], [1, 0.42], [0.66, 0.42], [0.66, 1]]];
const arrow = (quad) => warp(ARROW, quad);
const bar = (quad) => warp([[[0, 0], [1, 0], [1, 1], [0, 1]]], quad);

const DOORS = [671, 1112];
const specs = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "paint.config.json"), "utf8"));
const out = {};
for (const [name, marks] of Object.entries(specs)) {
  out[name] = marks.map((m) => {
    const quad = m.quad ?? (m.along ? cornerQuad(m) : floorQuad(m.vp ?? DOORS, m.near, m.far, m.left, m.right));
    return { d: m.text ? word(m.text, quad) : m.arrow ? arrow(quad) : bar(quad), quad: quad.map((p) => p.map(Math.round)), long: m.text ? m.text.length * 0.42 : 0.7 };
  });
}
const target = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../paint.json");
fs.writeFileSync(target, `${JSON.stringify(out, null, 1)}\n`);
console.log(Object.entries(out).map(([k, v]) => `${k} ${JSON.stringify(v).length}b`).join(", "));

// The four pork cuts, lettered flat. Cuts.tsx slices the letters.
const cuts = Object.fromEntries(["Menudo", "Pancit", "Steak", "Bulgogi"].map((name) => {
  const lines = polylines(font.getPath(name.toUpperCase(), 0, 0, 100, { letterSpacing: 0.01 }).commands);
  const xs = lines.flat().map((p) => p[0]), ys = lines.flat().map((p) => p[1]);
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  return [name, { d: lines.map((l) => "M" + l.map(([x, y]) => `${(x - x0).toFixed(1)} ${(y - y0).toFixed(1)}`).join("L") + "Z").join(""), width: Math.ceil(Math.max(...xs) - x0), height: Math.ceil(Math.max(...ys) - y0) }];
}));
fs.writeFileSync(path.resolve(path.dirname(target), "cuts.json"), `${JSON.stringify(cuts, null, 1)}\n`);
