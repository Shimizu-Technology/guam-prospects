#!/usr/bin/env node
/**
 * Draws the plain wrappers the shelf goods wear: color, shape and pattern, never a name or a mark.
 * Usage: node labels.mjs <folder>   writes labels.bin (RGBA tiles) and labels.json (tile order)
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SIZE = 1024;
const C = {
  red: "#cf1f1a", tomato: "#e63d22", orange: "#f3701a", mustard: "#f0a410", lemon: "#ffd21f", lime: "#8fc31f", green: "#15803a", forest: "#0c4f2d",
  teal: "#0b8a86", sky: "#57bde8", blue: "#1a5cc0", navy: "#0a2c66", pink: "#f2769c", rose: "#d61f5c", cream: "#fff2d2", white: "#ffffff", brown: "#6a371a", choc: "#3b1d0e", purple: "#5b2a86",
};

const r = (x, y, w, h, f, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${extra}/>`;
const c = (x, y, q, f, extra = "") => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}" ${extra}/>`;
const e = (x, y, a, b, f, extra = "") => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${extra}/>`;
const p = (d, f, extra = "") => `<path d="${d}" fill="${f}" ${extra}/>`;
const at = (x, y, k, body, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${body}</g>`;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

const rays = (x, y, q, n, f) =>
  many(n, (i) => {
    const a = (i / n) * Math.PI * 2;
    const b = a + Math.PI / n;
    return p(`M${x} ${y}L${x + Math.cos(a) * q} ${y + Math.sin(a) * q}L${x + Math.cos(b) * q} ${y + Math.sin(b) * q}Z`, f);
  });
const stripes = (w, h, n, f) => many(n, (i) => r((i * w) / n, 0, w / n / 2, h, f));
const bands = (w, h, y0, y1, n, f) => many(n, (i) => r(0, y0 + ((y1 - y0) * i) / n, w, (y1 - y0) / n / 2, f));
const checks = (w, y, s, rows, f) => many(rows, (j) => many(Math.ceil(w / s / 2) + 1, (i) => r((i * 2 + (j % 2)) * s, y + j * s, s, s, f)));
const dots = (w, h, s, q, f) => many(Math.ceil(h / s) + 1, (j) => many(Math.ceil(w / s) + 1, (i) => c((i + (j % 2) / 2) * s, j * s, q, f)));
const wave = (w, y, amp, len, thick, f) => {
  let d = `M${-len} ${y}`;
  for (let x = -len; x < w + len; x += len) d += `q${len / 4} ${-amp} ${len / 2} 0t${len / 2} 0`;
  return p(d, "none", `stroke="${f}" stroke-width="${thick}"`);
};
const zig = (w, y, s, a, f, down = 1) => {
  let d = `M0 ${y}`;
  for (let x = 0; x < w; x += s) d += `L${x + s / 2} ${y + a * down}L${x + s} ${y}`;
  return p(`${d}Z`, f);
};

// Food and household shapes, each about 100 units across, centered on 0 0.
const S = {
  tomato: c(0, 6, 44, C.tomato) + e(-14, -8, 14, 9, "#ff8a66", 'opacity="0.8"') + many(6, (i) => at(0, -32, 1, p("M0 0C6 -8 26 -8 34 2C22 6 8 6 0 0Z", C.green), i * 60 - 30)),
  corn: p("M0 -54C24 -40 26 20 0 48C-26 20 -24 -40 0 -54Z", C.lemon) + many(7, (j) => many(4, (i) => c(-15 + i * 10, -34 + j * 11, 3.4, C.mustard))) + p("M-34 -4C-36 30 -16 52 0 54C-6 30 -14 8 -34 -4ZM34 -4C36 30 16 52 0 54C6 30 14 8 34 -4Z", C.green),
  chili: p("M-34 -30C10 -36 40 0 44 46C16 34 -30 14 -34 -30Z", C.red) + p("M-34 -30C-46 -36 -44 -52 -34 -52C-34 -44 -28 -40 -24 -32Z", C.green) + p("M-18 -18C6 -14 22 4 30 24", "none", 'stroke="#ff9b80" stroke-width="5" stroke-linecap="round"'),
  fish: p("M-52 0C-28 -34 18 -32 34 -4L56 -26V26L34 4C18 32 -28 34 -52 0Z", C.sky) + c(-32, -6, 5, C.navy) + p("M-14 -18C-6 -6 -6 6 -14 18M2 -18C10 -6 10 6 2 18", "none", `stroke="${C.blue}" stroke-width="5"`),
  coconut: c(0, 0, 46, C.brown) + c(0, 0, 37, C.white) + e(0, 6, 25, 20, "#dff1ea"),
  mango: p("M-40 14C-40 -26 -4 -46 24 -34C52 -20 44 30 6 40C-18 46 -40 36 -40 14Z", C.orange) + p("M-26 8C-26 -14 -8 -28 10 -26", "none", `stroke="${C.lemon}" stroke-width="10" stroke-linecap="round"`) + p("M20 -34C26 -56 46 -56 58 -48C50 -34 34 -30 20 -34Z", C.green),
  pine: p("M-26 -8C-26 50 26 50 26 -8C22 -26 -22 -26 -26 -8Z", C.mustard) + many(4, (i) => p(`M${-24 + i * 14} -14L${-4 + i * 14} 36M${24 - i * 14} -14L${4 - i * 14} 36`, "none", `stroke="${C.brown}" stroke-width="2.5"`)) + many(5, (i) => at(0, -18, 1, p("M-6 0C-8 -20 -2 -34 0 -40C2 -34 8 -20 6 0Z", C.green), i * 24 - 48)),
  leaf: p("M-46 30C-46 -26 4 -50 46 -44C48 6 14 44 -34 36L-46 30Z", C.green) + p("M-40 34L30 -30", "none", 'stroke="#fff" stroke-width="5"'),
  peach: c(0, 4, 42, C.orange) + p("M4 -38C-22 -18 -20 26 2 44", "none", `stroke="${C.tomato}" stroke-width="5"`) + p("M4 -38C14 -58 38 -58 46 -50C38 -36 20 -32 4 -38Z", C.green),
  bowl: p("M-52 -4H52C52 32 30 46 0 46S-52 32 -52 -4Z", C.white) + e(0, -4, 52, 11, C.mustard) + p("M-22 -22C-32 -34 -12 -42 -22 -56M2 -22C-8 -34 12 -42 2 -56M26 -22C16 -34 36 -42 26 -56", "none", 'stroke="#fff" stroke-width="6" stroke-linecap="round"'),
  wheat: many(5, (i) => at(-10, 30 - i * 17, 1, e(0, 0, 7, 13, C.mustard), -38) + at(10, 30 - i * 17, 1, e(0, 0, 7, 13, C.mustard), 38)) + r(-2, -40, 4, 96, C.mustard),
  bean: many(3, (i) => at([-24, 22, 0][i], [-10, -14, 24][i], 1, e(0, 0, 17, 25, C.choc) + p("M0 -24C8 -8 -8 8 0 24", "none", 'stroke="#a8693c" stroke-width="4"'), [30, -30, 80][i])),
  drop: p("M0 -50C24 -16 36 2 36 18A36 34 0 0 1 -36 18C-36 2 -24 -16 0 -50Z", C.white),
  star: p("M0 -46L13 -15L46 -13L20 8L29 42L0 23L-29 42L-20 8L-46 -13L-13 -15Z", C.white),
  noodle: many(4, (i) => p(`M-50 ${-24 + i * 16}q12 -14 25 0t25 0t25 0t25 0`, "none", `stroke="${C.lemon}" stroke-width="9" stroke-linecap="round"`)),
  shrimp: p("M-38 -24C4 -52 48 -18 38 18C32 40 4 46 -14 34L-6 20C8 26 18 20 18 6C18 -10 -8 -18 -38 -24Z", C.tomato) + p("M-14 34L-34 46L-30 26Z", C.red) + many(3, (i) => p(`M${4 + i * 11} ${-28 + i * 10}L${-2 + i * 8} ${-10 + i * 7}`, "none", 'stroke="#ffc1a8" stroke-width="4"')),
  lemon: e(0, 0, 44, 32, C.lemon) + p("M-52 0L-38 -10V10ZM52 0L38 -10V10Z", C.lemon) + e(-10, -10, 16, 8, "#fff0a0"),
};

// w and h in tenths of a centimeter. On round and boxed goods the tile wraps all the way around, front in the middle.
const L = {};
const label = (id, w, h, draw) => (L[id] = { w, h, body: draw(w, h, w / 2, h / 2) });

label("tin-green", 256, 84, (w, h, x, y) => r(0, 0, w, h, C.green) + bands(w, h, 0, 14, 2, C.lemon) + bands(w, h, h - 14, h, 2, C.lemon) + e(x, y, 36, 24, C.lemon) + rays(x, y, 23, 18, C.orange) + c(x, y, 13, C.red) + e(0, y, 36, 24, C.lemon) + e(w, y, 36, 24, C.lemon));
label("tin-red", 256, 84, (w, h, x, y) => r(0, 0, w, h, C.red) + r(0, h * 0.62, w, h * 0.38, C.cream) + zig(w, h * 0.62, 10, 6, C.cream, -1) + c(x, y - 6, 24, C.cream) + at(x, y - 6, 0.4, S.star.replace(/#ffffff/g, C.red)));
label("small-blue", 214, 58, (w, h, x, y) => r(0, 0, w, h, C.sky) + r(0, 0, w, 12, C.navy) + r(0, h - 12, w, 12, C.navy) + at(x, y, 0.42, S.fish.replaceAll(C.sky, C.white)) + at(x + 70, y, 0.3, S.fish.replaceAll(C.sky, C.white)) + at(x - 70, y, 0.3, S.fish.replaceAll(C.sky, C.white)));
label("can-tomato", 236, 104, (w, h, x, y) => r(0, 0, w, h, C.cream) + r(0, 0, w, 22, C.red) + r(0, h - 22, w, 22, C.red) + r(0, 25, w, 3, C.green) + r(0, h - 28, w, 3, C.green) + at(x, y, 0.62, S.tomato) + at(x + 56, y + 4, 0.4, S.tomato) + at(x - 56, y + 4, 0.4, S.tomato));
label("can-corn", 236, 104, (w, h, x, y) => r(0, 0, w, h, C.forest) + dots(w, h, 13, 1.6, C.green) + c(x, y, 40, C.lemon) + c(x, y, 36, C.forest) + at(x, y, 0.62, S.corn, 24));
label("can-peach", 236, 104, (w, h, x, y) => r(0, 0, w, h, C.lemon) + rays(x, y, 170, 44, "#ffe573") + at(x, y, 0.72, S.peach) + r(0, 0, w, 10, C.orange) + r(0, h - 10, w, 10, C.orange));
label("can-milk", 236, 92, (w, h, x, y) => r(0, 0, w, h, C.white) + r(0, 30, w, 34, C.red) + r(0, 27, w, 2, C.navy) + r(0, 65, w, 2, C.navy) + c(x, y, 25, C.white) + at(x, y, 0.36, S.drop.replace(/#ffffff/g, C.red)));
label("can-coco", 236, 104, (w, h, x, y) => r(0, 0, w, h, C.teal) + wave(w, h - 26, 9, 34, 10, C.white) + wave(w, h - 10, 9, 34, 10, C.sky) + at(x, y - 8, 0.62, S.coconut) + r(0, 0, w, 8, C.white));
label("ten-tomato", 490, 164, (w, h, x, y) => r(0, 0, w, h, C.red) + r(0, 20, w, 5, C.cream) + r(0, h - 25, w, 5, C.cream) + e(x, y, 74, 48, C.cream) + at(x, y, 0.8, S.tomato));
label("ten-bean", 490, 164, (w, h, x, y) => r(0, 0, w, h, C.mustard) + stripes(w, h, 40, "#f7b93c") + r(0, 48, w, 68, C.forest) + many(9, (i) => e(x - 160 + i * 40, y, 14, 21, C.lime, `transform="rotate(${i % 2 ? 24 : -24} ${x - 160 + i * 40} ${y})"`)));
label("canister-orange", 330, 158, (w, h, x, y) => r(0, 0, w, h, C.orange) + rays(x, h * 0.98, 230, 46, C.mustard) + p(`M0 ${h}V${h - 26}Q${x / 2} ${h - 52} ${x} ${h - 26}T${w} ${h - 26}V${h}Z`, C.brown) + c(x, y - 8, 34, C.cream) + at(x, y - 8, 0.52, S.bean));
label("canister-teal", 330, 158, (w, h, x, y) => r(0, 0, w, h, C.teal) + checks(w, 0, 11, 2, C.cream) + checks(w, h - 22, 11, 2, C.cream) + at(x, y, 0.95, S.leaf.replaceAll(C.green, C.lime)));
label("soy", 190, 78, (w, h, x, y) => r(0, 0, w, h, C.red) + r(0, 0, w, 7, C.lemon) + r(0, h - 7, w, 7, C.lemon) + c(x, y, 27, C.lemon) + c(x, y, 22, C.red) + at(x, y, 0.36, S.bowl));
label("oil", 260, 96, (w, h, x, y) => r(0, 0, w, h, C.green) + p(`M0 ${h}C${x * 0.6} ${h * 0.4} ${x * 1.2} ${h * 1.2} ${w} ${h * 0.3}V${h}Z`, C.lemon) + at(x, y - 6, 0.6, many(9, (i) => at(0, 0, 1, e(0, -34, 11, 22, C.lemon), i * 40)) + c(0, 0, 20, C.brown)));
label("vinegar", 300, 84, (w, h, x, y) => r(0, 0, w, h, C.white) + r(0, 0, w, 18, C.rose) + r(0, h - 18, w, 18, C.rose) + dots(w, h, 24, 0, C.rose) + many(5, (i) => c(x - 52 + i * 26, y, 11, i % 2 ? C.pink : C.rose)));
label("ketchup", 200, 96, (w, h, x, y) => p(`M${x - 38} 8H${x + 38}V${h * 0.6}Q${x + 38} ${h - 6} ${x} ${h - 4}Q${x - 38} ${h - 6} ${x - 38} ${h * 0.6}Z`, C.white) + at(x, y - 4, 0.5, S.tomato));
label("hot", 126, 62, (w, h, x, y) => r(0, 0, w, h, C.lemon) + r(0, 0, w, 6, C.forest) + r(0, h - 6, w, 6, C.forest) + at(x, y, 0.48, S.chili));
label("jar-brown", 270, 66, (w, h, x, y) => r(0, 0, w, h, C.lemon) + wave(w, 8, 6, 24, 6, C.red) + wave(w, h - 8, 6, 24, 6, C.red) + e(x, y, 28, 19, C.red) + e(x - 9, y, 9, 12, C.mustard) + e(x + 9, y, 9, 12, C.mustard));
label("jar-white", 270, 66, (w, h, x, y) => r(0, 0, w, h, C.navy) + r(0, 10, w, 3, C.lemon) + r(0, h - 13, w, 3, C.lemon) + at(x, y, 0.42, S.lemon) + at(x + 60, y, 0.3, S.lemon) + at(x - 60, y, 0.3, S.lemon));
label("jar-kimchi", 330, 84, (w, h, x, y) => r(0, 0, w, h, C.cream) + stripes(w, h, 22, "#ffe0a8") + r(0, 24, w, 36, C.green) + at(x, y, 0.62, S.chili) + at(x + 66, y, 0.4, S.chili) + at(x - 66, y, 0.4, S.chili));
label("juice-red", 226, 74, (w, h, x, y) => r(0, 0, w, h, C.white) + p(`M0 ${h}V${h * 0.55}Q${x / 2} ${h * 0.2} ${x} ${h * 0.55}T${w} ${h * 0.55}V${h}Z`, C.rose) + many(3, (i) => c(x - 24 + i * 24, y - (i % 2 ? 10 : 0), 12, C.red) + p(`M${x - 24 + i * 24} ${y - (i % 2 ? 22 : 12)}q4 -9 12 -9`, "none", `stroke="${C.green}" stroke-width="3"`)));
label("juice-green", 226, 74, (w, h, x, y) => r(0, 0, w, h, C.lime) + r(0, 8, w, 4, C.white) + r(0, h - 12, w, 4, C.white) + at(x, y, 0.56, S.pine));
label("cup-red", 330, 78, (w, h, x, y) => r(0, 0, w, h, C.white) + r(0, 0, w, 40, C.red) + zig(w, 40, 16, 9, C.red) + at(x, y - 10, 0.52, S.noodle) + at(x + 80, y - 10, 0.4, S.shrimp) + at(x - 80, y - 10, 0.4, S.shrimp));
label("cup-green", 330, 78, (w, h, x, y) => r(0, 0, w, h, C.lemon) + checks(w, h - 18, 9, 2, C.green) + c(x, y - 8, 27, C.green) + at(x, y - 6, 0.4, S.bowl));
label("tub-red", 420, 100, (w, h, x, y) => r(0, 0, w, h, C.red) + rays(x, y, 60, 24, C.tomato) + r(0, h - 14, w, 14, C.lemon) + at(x, y - 4, 0.84, S.chili.replaceAll(C.red, C.lemon).replaceAll("#ff9b80", C.white)));
label("box-sun", 520, 300, (w, h, x, y) => r(0, 0, w, h, C.lemon) + rays(x, h * 0.62, 330, 40, C.mustard) + r(0, 0, x - 100, h, C.orange) + r(x + 100, 0, w, h, C.orange) + many(6, (i) => r(x + 112, 60 + i * 26, 38, 8, C.cream) + r(x - 150, 60 + i * 26, 38, 8, C.cream)) + at(x, h * 0.62, 1.5, p("M-52 -4H52C52 32 30 46 0 46S-52 32 -52 -4Z", C.blue) + e(0, -4, 52, 12, C.white) + many(16, (i) => c(-40 + ((i * 23) % 82), -8 + ((i * 7) % 9), 6, i % 2 ? C.orange : C.brown))) + r(x - 100, 26, 200, 46, C.red) + p(`M${x - 100} 72L${x + 100} 72L${x + 100} 92Z`, C.red));
label("box-pink", 480, 260, (w, h, x, y) => r(0, 0, w, h, C.pink) + r(x + 90, 0, w, h, C.rose) + r(0, 0, x - 90, h, C.rose) + many(4, (j) => many(4, (i) => c(x - 66 + i * 44, 116 + j * 38, 16, [C.white, C.lemon, C.sky, C.rose][(i + j) % 4]) + c(x - 66 + i * 44, 116 + j * 38, 6, C.pink))) + r(x - 90, 22, 180, 52, C.white) + r(x - 90, 22, 180, 8, C.rose));
label("box-blue", 480, 240, (w, h, x, y) => r(0, 0, w, h, C.blue) + r(x + 90, 0, w, h, C.navy) + r(0, 0, x - 90, h, C.navy) + p(`M${x - 90} ${h}V${h * 0.52}L${x + 90} ${h * 0.34}V${h}Z`, C.cream) + many(3, (i) => at(x - 46 + i * 46, h * 0.72 - i * 8, 1, r(-19, -19, 38, 38, C.mustard, 'rx="5"') + many(9, (k) => c(-10 + (k % 3) * 10, -10 + Math.floor(k / 3) * 10, 1.8, C.brown)), 8)) + r(x - 90, 24, 180, 8, C.lemon));
label("box-tea", 420, 78, (w, h, x, y) => r(0, 0, w, h, C.forest) + r(x - 68, 6, 136, h - 12, C.cream) + r(x - 64, 10, 128, h - 20, C.forest) + at(x, y, 0.5, S.leaf.replaceAll(C.green, C.lime)) + at(x + 44, y, 0.32, S.leaf.replaceAll(C.green, C.lime)) + at(x - 44, y, 0.32, S.leaf.replaceAll(C.green, C.lime)));
label("box-pasta", 380, 280, (w, h, x, y) => r(0, 0, w, h, C.teal) + r(x + 70, 0, w, h, "#07615e") + r(0, 0, x - 70, h, "#07615e") + e(x, h * 0.62, 50, 74, C.cream) + many(9, (i) => at(x - 26 + (i % 3) * 26, h * 0.42 + Math.floor(i / 3) * 50, 0.42, p("M-30 -14H30L22 14H-22Z", C.mustard) + p("M-10 -14L-6 14M8 -14L4 14", "none", `stroke="${C.orange}" stroke-width="4"`), i * 37)) + r(x - 70, 24, 140, 36, C.red));
label("bag-red", 190, 280, (w, h, x, y) => r(0, 0, w, h, C.red) + p(`M0 ${h * 0.3}Q${x} ${h * 0.14} ${w} ${h * 0.34}V${h * 0.62}Q${x} ${h * 0.44} 0 ${h * 0.62}Z`, C.lemon) + many(6, (i) => at(50 + ((i * 37) % 100), h * 0.68 + ((i * 29) % 50), 0.5, e(0, 0, 42, 32, C.mustard) + e(-6, -6, 26, 16, "#ffd873"), i * 40)));
label("bag-orange", 190, 280, (w, h, x, y) => r(0, 0, w, h, C.orange) + rays(x, h * 0.6, 260, 30, C.tomato) + c(x, h * 0.46, 58, C.navy) + c(x, h * 0.46, 50, C.orange) + c(x, h * 0.46, 42, C.cream) + many(3, (i) => at(x - 20 + i * 20, h * 0.46, 0.42, p("M-30 26L0 -34L30 26Z", C.mustard), i * 30 - 20)));
label("bag-green", 190, 280, (w, h, x, y) => r(0, 0, w, h, C.lime) + p(`M0 0H${w}V${h * 0.36}Q${x} ${h * 0.5} 0 ${h * 0.36}Z`, C.forest) + c(x, h * 0.6, 48, C.white) + at(x, h * 0.6, 0.72, S.leaf));
label("bag-purple", 190, 280, (w, h, x, y) => r(0, 0, w, h, C.purple) + dots(w, h, 34, 7, C.pink) + r(0, h * 0.36, w, 78, C.cream) + many(4, (i) => c(34 + i * 41, h * 0.36 + 39, 19, C.rose) + c(34 + i * 41, h * 0.36 + 39, 8, C.cream)));
label("rice-blue", 300, 390, (w, h, x, y) => r(0, 0, w, h, "#f4efe2") + r(0, 46, w, 14, C.blue) + r(0, h - 60, w, 14, C.blue) + r(0, 66, w, 5, C.red) + r(0, h - 71, w, 5, C.red) + c(x, y, 88, C.blue) + c(x, y, 78, "#f4efe2") + at(x, y, 1.35, S.bowl.replaceAll(C.mustard, C.white).replace(C.white, C.red).replaceAll('stroke="#fff"', `stroke="${C.blue}"`)));
label("rice-red", 300, 390, (w, h, x, y) => r(0, 0, w, h, "#f7f0dc") + p(`M${x} 74L${x + 104} ${y}L${x} ${h - 74}L${x - 104} ${y}Z`, C.red) + p(`M${x} 96L${x + 86} ${y}L${x} ${h - 96}L${x - 86} ${y}Z`, C.lemon) + at(x, y, 1.3, S.wheat.replaceAll(C.mustard, C.red)) + r(0, 28, w, 10, C.red) + r(0, h - 38, w, 10, C.red));
label("flour", 420, 200, (w, h, x, y) => r(0, 0, w, h, C.white) + r(0, h * 0.68, w, h * 0.32, C.red) + r(0, h * 0.64, w, 4, C.navy) + c(x, h * 0.42, 42, C.mustard) + at(x, h * 0.42, 0.66, S.wheat.replaceAll(C.mustard, C.white)));
label("jug-blue", 160, 160, (w, h, x, y) => r(4, 4, w - 8, h - 8, C.blue, 'rx="10"') + wave(w, h - 26, 12, 50, 12, C.white) + c(x, y - 18, 32, C.white) + at(x, y - 18, 0.5, S.drop.replace(/#ffffff/g, C.sky)));
label("jug-green", 160, 160, (w, h, x, y) => r(4, 4, w - 8, h - 8, C.lemon, 'rx="10"') + at(x, y, 1.1, S.leaf));
label("towel", 380, 260, (w, h, x, y) => r(0, 0, w, h, "#f7f6f2") + many(14, (j) => many(20, (i) => c(10 + i * 20 + (j % 2) * 10, 10 + j * 20, 3, "#e3e1da"))) + r(0, 84, w, 92, C.green) + r(0, 92, w, 4, C.white) + r(0, 164, w, 4, C.white) + many(5, (i) => at(x - 76 + i * 38, 130, 0.36, S.leaf.replaceAll(C.green, C.white).replaceAll("#fff", C.green))));
label("cookie", 630, 66, (w, h, x, y) => r(0, 0, w, h, C.navy) + many(42, (i) => c(i * 15, 9, 3.4, C.mustard) + c(i * 15, h - 9, 3.4, C.mustard)) + many(7, (i) => c(x - 180 + i * 60, y, 17, C.mustard) + c(x - 180 + i * 60, y, 12, C.cream) + rays(x - 180 + i * 60, y, 11, 8, C.mustard)));
label("cookie-lid", 200, 200, (w, h, x, y) => r(0, 0, w, h, C.navy) + c(x, y, 80, C.mustard) + c(x, y, 74, C.navy) + rays(x, y, 60, 12, C.mustard) + c(x, y, 24, C.cream));

// Price channel tags: bars only, nothing to read.
const bars = (x, y, w, h, seed) => {
  let out = "";
  let q = x;
  let s = seed;
  while (q < x + w) {
    s = (s * 48271) % 2147483647;
    const t = 0.7 + (s % 5) * 0.45;
    if (q + t < x + w) out += r(q, y, t, h, "#23272e");
    q += t + 0.8 + (s % 3) * 0.5;
  }
  return out;
};
label("tag-white", 70, 32, (w, h) => r(0, 0, w, h, "#fbfaf4") + bars(5, 6, 26, 14, 77) + r(5, 23, 20, 2.4, "#8d929b") + r(40, 6, 25, 12, "#23272e", 'rx="1.5"') + r(40, 22, 16, 2.4, "#8d929b"));
label("tag-yellow", 70, 32, (w, h) => r(0, 0, w, h, C.lemon) + bars(5, 6, 22, 14, 311) + r(5, 23, 16, 2.4, "#7a6200") + r(34, 6, 31, 15, C.red, 'rx="1.5"'));

// Cartons for the week.
label("kraft", 800, 300, (w, h, x, y) => r(0, 0, w, h, "#c08a52") + many(200, (i) => r(0, (i * 1.5 * 7) % h, w, 0.5, i % 2 ? "#b88149" : "#c8945c")) + r(x - 26, 0, 52, 52, "#d9ae72", 'opacity="0.9"'));

// The company's featured items wear plain wrappers: one color, one simple shape.
label("i-treet", 256, 84, (w, h, x, y) => r(0, 0, w, h, C.cream) + r(0, 0, w, 20, C.blue) + r(0, h - 20, w, 20, C.blue) + r(x - 22, y - 13, 44, 26, C.pink, 'rx="5"') + r(x - 22, y - 13, 10, 26, "#d85a80", 'rx="4"'));
label("i-premium", 256, 84, (w, h, x, y) => r(0, 0, w, h, C.forest) + r(0, 14, w, 3, C.lemon) + r(0, h - 17, w, 3, C.lemon) + r(x - 24, y - 14, 48, 28, C.cream, 'rx="14"') + r(x - 15, y - 8, 30, 16, C.pink, 'rx="4"'));
label("i-potted", 202, 38, (w, h, x, y) => r(0, 0, w, h, C.lemon) + r(0, h - 11, w, 11, C.red) + r(0, 0, w, 4, C.red) + e(x, y - 4, 19, 10, C.brown) + e(x, y - 6, 14, 5, "#a5653a"));
const links = (x, y, f, g) => many(3, (i) => r(x - 26, y - 17 + i * 12, 52, 9.4, f, 'rx="4.7"') + r(x - 20, y - 15 + i * 12, 26, 2.4, g, 'rx="1.2"'));
label("i-vienna", 214, 58, (w, h, x, y) => r(0, 0, w, h, C.red) + r(0, 5, w, 2.6, C.white) + r(0, h - 7.6, w, 2.6, C.white) + r(x - 34, 11, 68, 37, C.white, 'rx="5"') + links(x, y, "#dc7a55", "#f4b090"));
label("i-chicken", 214, 58, (w, h, x, y) => r(0, 0, w, h, C.orange) + r(0, 5, w, 2.6, C.white) + r(0, h - 7.6, w, 2.6, C.white) + r(x - 34, 11, 68, 37, C.white, 'rx="5"') + links(x, y, "#e9b56c", "#fbe0b2"));
label("i-stew", 270, 108, (w, h, x, y) => r(0, 0, w, h, "#7d1f1a") + r(0, 0, w, 14, C.mustard) + r(0, h - 14, w, 14, C.mustard) + p(`M${x - 40} ${y - 4}H${x + 40}C${x + 40} ${y + 24} ${x + 22} ${y + 34} ${x} ${y + 34}S${x - 40} ${y + 24} ${x - 40} ${y - 4}Z`, C.cream) + e(x, y - 4, 40, 10, C.brown) + many(6, (i) => c(x - 28 + i * 11, y - 6 + (i % 2) * 4, 5, [C.orange, C.lemon, C.green][i % 3])));
label("i-punch", 226, 84, (w, h, x, y) => r(0, 0, w, h, C.red) + r(0, 6, w, 3, C.white) + r(0, h - 9, w, 3, C.white) + many(3, (i) => c(x - 22 + i * 22, y + (i % 2 ? -7 : 5), 14, [C.orange, C.lemon, C.pink][i])));
label("i-melon", 226, 84, (w, h, x, y) => r(0, 0, w, h, C.green) + many(9, (i) => p(`M${i * 28} 0q9 ${h / 4} 0 ${h / 2}t0 ${h / 2}`, "none", `stroke="${C.forest}" stroke-width="7"`)) + p(`M${x - 36} ${y - 12}H${x + 36}A36 36 0 0 1 ${x - 36} ${y - 12}Z`, C.white) + p(`M${x - 31} ${y - 12}H${x + 31}A31 31 0 0 1 ${x - 31} ${y - 12}Z`, C.tomato) + many(5, (i) => e(x - 18 + i * 9, y - 2 + (i % 2) * 7, 1.8, 3, C.choc)));
label("i-mango", 226, 84, (w, h, x, y) => r(0, 0, w, h, C.lemon) + r(0, 0, w, 8, C.orange) + r(0, h - 8, w, 8, C.orange) + at(x, y, 0.72, S.mango));
label("i-lemonade", 214, 180, (w, h, x, y) => r(0, 0, w, h, C.lemon) + p(`M0 ${h}V${h * 0.6}Q${x / 2} ${h * 0.46} ${x} ${h * 0.6}T${w} ${h * 0.6}V${h}Z`, C.pink) + c(x, h * 0.42, 31, C.white) + c(x, h * 0.42, 27, C.lemon) + many(8, (i) => at(x, h * 0.42, 1, p("M-7 -23L0 -4L7 -23Z", "#fff6bf"), i * 45)) + r(0, 0, w, 7, C.white));
label("i-cleaner", 220, 130, (w, h, x, y) => p(`M${x - 44} 14Q${x} -2 ${x + 44} 14V${h - 10}H${x - 44}Z`, C.white) + p(`M${x - 44} ${h * 0.56}q22 -16 44 0t44 0V${h - 10}H${x - 44}Z`, C.sky) + at(x, h * 0.36, 0.42, S.drop.replace(/#ffffff/g, C.blue)));

const dir = process.argv[2];
fs.mkdirSync(dir, { recursive: true });
const names = Object.keys(L);
const file = fs.openSync(path.join(dir, "labels.bin"), "w");
for (const id of names) {
  const { w, h, body } = L[id];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${body}</svg>`;
  fs.writeSync(file, await sharp(Buffer.from(svg)).resize(SIZE, SIZE, { fit: "fill" }).ensureAlpha().raw().toBuffer());
}
fs.closeSync(file);
fs.writeFileSync(path.join(dir, "labels.json"), JSON.stringify(names));
if (process.argv[3]) {
  const cell = 240;
  const tiles = await Promise.all(
    names.map(async (id, i) => {
      const { w, h, body } = L[id];
      const k = Math.min((cell - 12) / w, (cell - 12) / h);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * k)}" height="${Math.round(h * k)}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
      return { input: await sharp(Buffer.from(svg)).png().toBuffer(), left: (i % 8) * cell, top: Math.floor(i / 8) * cell };
    }),
  );
  await sharp({ create: { width: 8 * cell, height: Math.ceil(names.length / 8) * cell, channels: 3, background: "#777" } }).composite(tiles).png().toFile(process.argv[3]);
}
console.log(names.length, "wrappers");
