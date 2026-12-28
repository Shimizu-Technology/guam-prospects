#!/usr/bin/env node
/**
 * Draws the wrappers. The goods in the background wear color, shape and pattern only. The company's eleven featured items carry their
 * real names, set in our own type (type.json, see type.swift) with the food from food.swift; no brand's lettering, logo or emblem is copied.
 * Usage: node labels.mjs <folder>   reads type.json and food-*.png there, writes labels.bin (RGBA tiles) and labels.json (tile order)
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

// Light and shade for the printed pictures.
const DEFS = `<defs>
<radialGradient id="lit" cx="0.34" cy="0.28" r="0.8"><stop offset="0" stop-color="#fff" stop-opacity="0.55"/><stop offset="0.35" stop-color="#fff" stop-opacity="0.08"/><stop offset="0.7" stop-color="#000" stop-opacity="0.06"/><stop offset="1" stop-color="#000" stop-opacity="0.38"/></radialGradient>
<linearGradient id="down" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.16"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.24"/></linearGradient>
</defs>`;
const lit = (x, y, a, b = a) => e(x, y, a, b, "url(#lit)");
const down = (w, h) => r(0, 0, w, h, "url(#down)");
/** A quiet printed border the whole way round, a tone off the ground, the kind that runs along a packet. Each maker has their own. */
const BORDERS = [
  (q) => p(`M0 ${-q}L${q * 0.8} 0L0 ${q}L${-q * 0.8} 0Z`, "currentColor") + c(q * 1.35, 0, q * 0.2, "currentColor"),
  (q) => p(`M${-q * 1.35} ${q}A${q * 1.35} ${q * 1.6} 0 0 1 ${q * 1.35} ${q}Z`, "currentColor") + c(0, -q * 0.86, q * 0.16, "currentColor"),
  (q) => r(-q * 1.35, -q, q * 1.35, q, "currentColor") + r(0, 0, q * 1.35, q, "currentColor"),
  (q) => p(`M${-q * 1.35} 0Q${-q * 0.67} ${-q * 1.5} 0 0T${q * 1.35} 0M${-q * 1.35} 0Q${-q * 0.67} ${q * 1.5} 0 0T${q * 1.35} 0`, "none", `stroke="currentColor" stroke-width="${q * 0.34}"`),
  (q) => p(`M${-q * 1.35} ${q}L${-q * 0.4} ${-q}H${q * 0.5}L${-q * 0.45} ${q}Z`, "currentColor"),
  (q) => at(0, 0, 1, p(`M${-q} 0Q0 ${-q * 1.1} ${q} 0Q0 ${q * 1.1} ${-q} 0Z`, "currentColor"), -35),
  (q) => c(0, 0, q * 0.62, "none", `stroke="currentColor" stroke-width="${q * 0.36}"`) + r(q * 1.2, -q, q * 0.3, q * 2, "currentColor"),
  (q) => p(`M${-q * 1.35} ${q * 0.55}L0 ${-q * 0.75}L${q * 1.35} ${q * 0.55}`, "none", `stroke="currentColor" stroke-width="${q * 0.5}"`),
  (q) => many(5, (i) => at(0, 0, 1, e(0, -q * 0.62, q * 0.26, q * 0.42, "currentColor"), i * 72)),
];
const border = (y, h, w, f, kind, o = 0.3) => {
  const q = h * 0.3;
  const n = Math.round(w / (q * 2.7));
  return r(-w, y - h / 2, w * 9, h, f, `opacity="${o * 0.5}"`) + `<g color="${f}" opacity="${o + 0.12}">${many(n + 1, (i) => at((i * w) / n, y, 1, BORDERS[kind % BORDERS.length](q)))}</g>` + many(2, (i) => r(-w, y + (i ? 1 : -1) * h * 0.46 - h * 0.03, w * 9, h * 0.06, f, 'opacity="0.6"'));
};
let kind = 0;
const plate = (x, y, w, h, f) => border(y, h, x * 2, f, kind++);
/** A brick of dried noodles: close, crimped strands. */
const brick = (x, y, w, h, n) =>
  r(x, y, w, h, "#d99a3c") +
  many(n, (i) => {
    const q = y + ((i + 0.5) * h) / n;
    const s = w / 9;
    return p(`M${x} ${q}${`q${s / 4} ${(i % 3) * 0.6 - h / n * 0.9} ${s / 2} 0t${s / 2} 0`.repeat(9)}`, "none", `stroke="${["#ffe39a", "#f6c860", "#fff0bd"][i % 3]}" stroke-width="${(h / n) * 0.62}"`);
  });
/** A served bowl, seen from a little above. */
const served = (x, y, k, dish, broth) =>
  at(x, y, k, p("M-60 0C-58 36 -32 50 0 50S58 36 60 0Z", dish) + p("M-60 0C-58 36 -32 50 0 50S58 36 60 0Z", "url(#lit)") + e(0, 0, 60, 21, "#fffaf0") + e(0, 1, 54, 17, broth) +
    many(9, (i) => p(`M${-46 + i * 3} ${-6 + i * 2}q${10} ${-6} ${20} 0t${20} 0t${20} 0`, "none", `stroke="${i % 2 ? "#ffe39a" : "#f3c25a"}" stroke-width="2.6" stroke-linecap="round"`)) +
    e(26, -3, 15, 8, C.white) + e(26, -3, 7.5, 4.4, C.mustard) + many(9, (i) => c(-32 + ((i * 17) % 40), -8 + ((i * 11) % 17), 2.6, i % 3 ? "#4c9a3a" : "#7fbf5a")) + p("M-20 -8L46 -62M-10 -6L54 -58", "none", `stroke="${C.brown}" stroke-width="3.6" stroke-linecap="round"`));
const heap = (x, y, w, h, n, draw) => many(n, (i) => { const t = Math.sqrt((i + 0.5) / n), a = i * 2.39996; const X = Math.cos(a) * t, Y = Math.sin(a) * t; return draw(x + (X * w) / 2, y + (Y * h) / 2, i); });
const stalk = (x, y, k, turn, f, g) => at(x, y, k, p("M0 70C-4 20 0 -20 26 -62", "none", `stroke="${g}" stroke-width="4"`) + many(9, (i) => at(2 + i * i * 0.34, 6 - i * 8.5, 1, e(-6, 0, 4.4, 9.5, f, 'transform="rotate(-32)"') + e(7, 0, 4.4, 9.5, f, 'transform="rotate(44)"'))) + p("M0 60C-24 40 -34 14 -36 -14C-20 6 -4 28 0 60ZM1 66C20 50 34 34 40 8C22 24 6 40 1 66Z", g), turn);

// Food and household shapes, each about 100 units across, centered on 0 0.
const S = {
  tomato: c(0, 6, 44, C.tomato) + lit(0, 6, 44) + many(6, (i) => at(0, -32, 1, p("M0 0C6 -8 26 -8 34 2C22 6 8 6 0 0Z", C.green), i * 60 - 30)),
  corn: p("M0 -54C24 -40 26 20 0 48C-26 20 -24 -40 0 -54Z", C.lemon) + many(7, (j) => many(4, (i) => c(-15 + i * 10, -34 + j * 11, 3.4, C.mustard))) + p("M-34 -4C-36 30 -16 52 0 54C-6 30 -14 8 -34 -4ZM34 -4C36 30 16 52 0 54C6 30 14 8 34 -4Z", C.green),
  chili: p("M-34 -30C10 -36 40 0 44 46C16 34 -30 14 -34 -30Z", C.red) + p("M-34 -30C-46 -36 -44 -52 -34 -52C-34 -44 -28 -40 -24 -32Z", C.green) + p("M-18 -18C6 -14 22 4 30 24", "none", 'stroke="#ff9b80" stroke-width="5" stroke-linecap="round"'),
  fish: p("M-52 0C-28 -34 18 -32 34 -4L56 -26V26L34 4C18 32 -28 34 -52 0Z", C.sky) + c(-32, -6, 5, C.navy) + p("M-14 -18C-6 -6 -6 6 -14 18M2 -18C10 -6 10 6 2 18", "none", `stroke="${C.blue}" stroke-width="5"`),
  coconut: c(0, 0, 46, C.brown) + lit(0, 0, 46) + c(0, 0, 38, C.white) + c(0, 2, 29, "#e4ece2") + e(3, 6, 25, 22, "#fbfdf8"),
  mango: p("M-40 14C-40 -26 -4 -46 24 -34C52 -20 44 30 6 40C-18 46 -40 36 -40 14Z", C.orange) + p("M-26 8C-26 -14 -8 -28 10 -26", "none", `stroke="${C.lemon}" stroke-width="10" stroke-linecap="round"`) + p("M20 -34C26 -56 46 -56 58 -48C50 -34 34 -30 20 -34Z", C.green),
  pine: p("M-26 -8C-26 50 26 50 26 -8C22 -26 -22 -26 -26 -8Z", C.mustard) + many(4, (i) => p(`M${-24 + i * 14} -14L${-4 + i * 14} 36M${24 - i * 14} -14L${4 - i * 14} 36`, "none", `stroke="${C.brown}" stroke-width="2.5"`)) + many(5, (i) => at(0, -18, 1, p("M-6 0C-8 -20 -2 -34 0 -40C2 -34 8 -20 6 0Z", C.green), i * 24 - 48)),
  leaf: p("M-46 30C-46 -26 4 -50 46 -44C48 6 14 44 -34 36L-46 30Z", C.green) + p("M-40 34L30 -30", "none", 'stroke="#fff" stroke-width="5"'),
  peach: c(0, 4, 42, C.orange) + lit(0, 4, 42) + p("M4 -38C-22 -18 -20 26 2 44", "none", `stroke="${C.tomato}" stroke-width="5"`) + p("M4 -38C14 -58 38 -58 46 -50C38 -36 20 -32 4 -38Z", C.green),
  bowl: p("M-52 -4H52C52 32 30 46 0 46S-52 32 -52 -4Z", C.white) + e(0, -4, 52, 11, C.mustard) + p("M-22 -22C-32 -34 -12 -42 -22 -56M2 -22C-8 -34 12 -42 2 -56M26 -22C16 -34 36 -42 26 -56", "none", 'stroke="#fff" stroke-width="6" stroke-linecap="round"'),
  wheat: many(5, (i) => at(-10, 30 - i * 17, 1, e(0, 0, 7, 13, C.mustard), -38) + at(10, 30 - i * 17, 1, e(0, 0, 7, 13, C.mustard), 38)) + r(-2, -40, 4, 96, C.mustard),
  bean: many(3, (i) => at([-24, 22, 0][i], [-10, -14, 24][i], 1, e(0, 0, 17, 25, C.choc) + p("M0 -24C8 -8 -8 8 0 24", "none", 'stroke="#a8693c" stroke-width="4"'), [30, -30, 80][i])),
  drop: p("M0 -50C24 -16 36 2 36 18A36 34 0 0 1 -36 18C-36 2 -24 -16 0 -50Z", C.white),
  star: p("M0 -46L13 -15L46 -13L20 8L29 42L0 23L-29 42L-20 8L-46 -13L-13 -15Z", C.white),
  noodle: many(4, (i) => p(`M-50 ${-24 + i * 16}q12 -14 25 0t25 0t25 0t25 0`, "none", `stroke="${C.lemon}" stroke-width="9" stroke-linecap="round"`)),
  shrimp: p("M-38 -24C4 -52 48 -18 38 18C32 40 4 46 -14 34L-6 20C8 26 18 20 18 6C18 -10 -8 -18 -38 -24Z", C.tomato) + p("M-14 34L-34 46L-30 26Z", C.red) + many(3, (i) => p(`M${4 + i * 11} ${-28 + i * 10}L${-2 + i * 8} ${-10 + i * 7}`, "none", 'stroke="#ffc1a8" stroke-width="4"')),
  lemon: e(0, 0, 44, 32, C.lemon) + p("M-52 0L-38 -10V10ZM52 0L38 -10V10Z", C.lemon) + e(-10, -10, 16, 8, "#fff0a0"),
};

/** A roasted bean lying flat: round, with the crease down its middle. */
const roasted = (x, y, k, turn, f) => at(x, y, k, e(0, 1.2, 15.4, 12.4, "#241007") + e(0, 0, 15, 12, f) + lit(0, 0, 15, 12) + p("M-14 1.4C-7 6 -4 -5 14 -1.4", "none", 'stroke="#241007" stroke-width="3" stroke-linecap="round"') + p("M-12 -1.2C-6 2.4 -4 -7.4 11 -4.2", "none", 'stroke="#fff" stroke-opacity="0.28" stroke-width="1.4" stroke-linecap="round"'), turn);
/** A toasted oat ring, thick enough to throw a shadow into its own hole. */
const ring = (x, y, k, f = "#dd9a3c") => at(x, y, k, e(0, 1.6, 12.6, 10.6, "#7a4413", 'opacity="0.4"') + p("M-12 0A12 10 0 1 0 12 0A12 10 0 1 0 -12 0ZM-4.4 0A4.4 3.4 0 1 1 4.4 0A4.4 3.4 0 1 1 -4.4 0Z", f, 'fill-rule="evenodd"') + p("M-9.6 -2.4A9.8 7.6 0 0 1 8.6 -3.6", "none", 'stroke="#ffe2a4" stroke-width="2.6" stroke-linecap="round"') + p("M-9 4.8A10.4 8 0 0 0 9.6 3.8", "none", 'stroke="#9a5a1a" stroke-width="1.8" stroke-linecap="round" opacity="0.7"'));

// w and h in tenths of a centimeter. On round and boxed goods the tile wraps all the way around, front in the middle.
const L = {};
const label = (id, w, h, draw) => (L[id] = { w, h, body: draw(w, h, w / 2, h / 2) });

label("tin-red", 256, 84, (w, h, x, y) => r(0, 0, w, h, C.red) + r(0, h * 0.6, w, h * 0.4, C.cream) + r(0, h * 0.6 - 3, w, 2, C.lemon) + plate(x, 18, 74, 15, C.cream, 3) + e(x, h * 0.66, 34, 15, C.white) + many(4, (i) => e(x - 17 + i * 11, h * 0.63, 9, 11, ["#a8452f", "#b95439"][i % 2]) + lit(x - 17 + i * 11, h * 0.63, 9, 11)) + down(w, h));
label("small-blue", 214, 58, (w, h, x, y) => r(0, 0, w, h, C.navy) + r(0, h * 0.36, w, h * 0.42, C.sky) + plate(x, 11, 52, 10, C.lemon, 2) + many(2, (i) => at(x - 4 + i * 9, y + 1 + i * 8, 0.44, S.fish.replaceAll(C.sky, i ? "#c9d6df" : "#e8eef2").replaceAll(C.blue, "#7d95a8"))) + down(w, h));
label("can-tomato", 236, 104, (w, h, x, y) => r(0, 0, w, h, C.cream) + r(0, 0, w, 22, C.red) + r(0, h - 22, w, 22, C.red) + r(0, 25, w, 3, C.green) + r(0, h - 28, w, 3, C.green) + at(x, y, 0.62, S.tomato) + at(x + 56, y + 4, 0.4, S.tomato) + at(x - 56, y + 4, 0.4, S.tomato));
label("can-corn", 236, 104, (w, h, x, y) => r(0, 0, w, h, C.forest) + r(0, 0, w, 6, C.lemon) + r(0, h - 6, w, 6, C.lemon) + plate(x, 22, 66, 18, C.cream, 4) + heap(x, h * 0.66, 74, 42, 60, (a, b, i) => e(a, b, 4.6, 5.2, i % 3 ? C.lemon : C.mustard) + lit(a, b, 4.6, 5.2)) + at(x + 22, h * 0.6, 0.5, S.corn, 38) + down(w, h));
label("can-peach", 236, 104, (w, h, x, y) => r(0, 0, w, h, C.lemon) + r(0, 0, w, 32, C.green) + r(0, 32, w, 3, C.white) + plate(x, 18, 62, 17, C.white, 4) + at(x - 15, h * 0.65, 0.58, S.peach) + at(x + 16, h * 0.7, 0.5, S.peach.replaceAll(C.orange, C.mustard)) + down(w, h));
label("can-milk", 236, 92, (w, h, x, y) => r(0, 0, w, h, C.white) + r(0, 0, w, 32, C.red) + r(0, 34, w, 2, C.navy) + plate(x, 17, 64, 16, C.white, 4) + p(`M${x - 24} 46h48l-6 34h-36Z`, "#eef1f4") + p(`M${x - 22} 52q11 -7 22 0t22 0l-5 27h-34Z`, C.sky, 'opacity="0.5"') + e(x, 47, 24, 5, C.white) + down(w, h));
label("can-coco", 236, 104, (w, h, x, y) => r(0, 0, w, h, C.teal) + p(`M0 ${h}V${h * 0.62}Q${x / 2} ${h * 0.5} ${x} ${h * 0.62}T${w} ${h * 0.62}V${h}Z`, C.white) + plate(x, 21, 68, 19, C.white, 4) + r(0, 0, w, 5, C.lemon) + r(0, h - 5, w, 5, C.forest) + at(x - 13, h * 0.64, 0.6, S.coconut) + at(x + 21, h * 0.72, 0.42, S.coconut) + down(w, h));
label("ten-tomato", 490, 164, (w, h, x, y) => r(0, 0, w, h, C.cream) + r(0, 0, w, 58, C.red) + r(0, 61, w, 3, C.green) + r(0, h - 16, w, 16, C.red) + plate(x, 31, 112, 30, C.cream, 7) + at(x - 32, 106, 0.66, S.tomato) + at(x + 34, 108, 0.62, S.tomato) + at(x + 2, 116, 0.68, S.tomato) + down(w, h));
label("ten-bean", 490, 164, (w, h, x, y) => r(0, 0, w, h, "#2c6b35") + r(0, 0, w, 10, C.cream) + r(0, h - 10, w, 10, C.cream) + r(0, 13, w, 2, C.mustard) + r(0, h - 15, w, 2, C.mustard) + plate(x, 40, 116, 28, C.cream, 7) + many(11, (i) => at(x + ((i * 47) % 90) - 45, 104 + ((i * 29) % 34) - 17, 1, p("M-40 0C-20 -9 20 -9 40 -2C20 9 -20 9 -40 0Z", ["#7fae35", "#96c247", "#6d9c2e"][i % 3]) + p("M-34 -1C-14 -6 14 -6 32 -3", "none", 'stroke="#cfe595" stroke-width="1.6"'), ((i * 53) % 70) - 35)) + down(w, h));
label("canister-orange", 330, 158, (w, h, x, y) => r(0, 0, w, h, C.orange) + r(0, h - 34, w, 34, "#5a2814") + many(3, (i) => r(0, h - 30 + i * 9, w, 2.4, C.mustard)) + p(`M${x - 5} 8q-7 7 0 14t0 14M${x + 6} 8q-7 7 0 14t0 14`, "none", `stroke="${C.cream}" stroke-width="4" stroke-linecap="round"`) + c(x, 86, 44, C.cream) + c(x, 86, 39.5, "#3b1a0b") + heap(x, 86, 58, 58, 13, (a, b, i) => roasted(a, b, 0.8, (i * 67) % 80 - 40, ["#9c6236", "#84492a", "#ae7443"][i % 3])) + down(w, h));
label("canister-teal", 330, 158, (w, h, x, y) => r(0, 0, w, h, C.cream) + r(0, 0, w, 62, C.teal) + r(0, h - 18, w, 18, C.teal) + plate(x, 32, 74, 27, C.cream, 5) + p(`M${x - 26} 78h52l-7 52h-38Z`, C.white) + p(`M${x - 24} 90h48l-6 38h-36Z`, C.brown) + e(x, 78, 26, 6, "#a5653a") + down(w, h));
label("soy", 190, 78, (w, h, x, y) => r(0, 0, w, h, C.cream) + r(0, 0, w, 37, "#a81712") + many(4, (j) => many(20, (i) => at((i + (j % 2) / 2) * 10, 11 + j * 9, 1, c(0, 0, 5, "#a81712") + c(0, 0, 4.4, "none", `stroke="${C.mustard}" stroke-width="0.9"`) + c(0, 0, 2.2, "none", `stroke="${C.mustard}" stroke-width="0.8"`)))) + r(0, 37, w, 41, C.cream) + r(0, 36, w, 2, C.mustard) + r(0, h - 5, w, 5, "#a81712") + e(x, 60, 21, 9, "#d8d2c2") + e(x, 58, 21, 9, C.white) + e(x, 58, 16.5, 6.2, "#4a1d0c") + e(x - 5, 56.4, 6, 1.8, "#9a5a32") + p(`M${x + 2} 41C${x + 6} 46 ${x + 6} 50 ${x + 2} 51S${x - 2} 46 ${x + 2} 41Z`, "#4a1d0c") + down(w, h));
label("oil", 260, 96, (w, h, x, y) => r(0, 0, w, h, "#1f6b39") + p(`M0 ${h}V${h * 0.7}Q${x * 0.5} ${h * 0.52} ${x} ${h * 0.7}T${w} ${h * 0.7}V${h}Z`, C.lemon) + plate(x, 23, 76, 23, C.cream, 5) + at(x, 64, 0.42, many(16, (i) => at(0, 0, 1, e(0, -34, 7, 21, i % 2 ? C.lemon : C.mustard), i * 22.5)) + c(0, 0, 21, C.brown) + lit(0, 0, 21)) + down(w, h));
label("vinegar", 300, 84, (w, h, x, y) => r(0, 0, w, h, C.cream) + r(0, 0, w, 34, "#c02a20") + r(0, 36, w, 2, C.mustard) + r(0, h - 7, w, 7, "#c02a20") + plate(x, 18, 84, 18, C.cream, 4) + p(`M${x - 34} 56h50q14 0 14 7t-14 7h-50q-8 0 -8 -7t8 -7Z`, "#3a3f47") + r(x + 26, 59, 34, 6, C.brown, 'rx="3"') + e(x - 10, 59, 26, 5, C.mustard) + down(w, h));
label("ketchup", 200, 96, (w, h, x, y) => p(`M${x - 38} 8H${x + 38}V${h * 0.6}Q${x + 38} ${h - 6} ${x} ${h - 4}Q${x - 38} ${h - 6} ${x - 38} ${h * 0.6}Z`, C.cream) + r(x - 38, 16, 76, 16, C.forest) + `<svg x="${x - 38}" y="16" width="76" height="16">${border(8, 14, 76, C.cream, 0, 0.4)}</svg>` + at(x, y + 11, 0.4, S.tomato));
label("hot", 126, 62, (w, h, x, y) => r(0, 0, w, h, C.lemon) + r(0, 0, w, 6, C.forest) + r(0, h - 6, w, 6, C.forest) + at(x, y, 0.48, S.chili));
label("jar-brown", 270, 66, (w, h, x, y) => r(0, 0, w, h, C.cream) + r(0, 0, w, 6, C.red) + r(0, h - 6, w, 6, C.red) + r(0, 11, w, 17, C.red) + border(19.5, 14, w, C.cream, 1, 0.45) + many(3, (i) => at(x - 22 + i * 22, 45, 0.2, p("M-44 0C-44 -30 -8 -26 0 -14C8 -26 44 -30 44 0S8 26 0 14C-8 26 -44 30 -44 0Z", "#d79a4c") + p("M-44 0C-44 -30 -8 -26 0 -14C8 -26 44 -30 44 0S8 26 0 14C-8 26 -44 30 -44 0Z", "url(#lit)"), [-18, 12, -6][i])) + down(w, h));
label("jar-white", 270, 66, (w, h, x, y) => r(0, 0, w, h, C.navy) + r(0, 10, w, 3, C.lemon) + r(0, h - 13, w, 3, C.lemon) + at(x, y, 0.42, S.lemon) + at(x + 60, y, 0.3, S.lemon) + at(x - 60, y, 0.3, S.lemon));
label("jar-kimchi", 330, 84, (w, h, x, y) => r(0, 0, w, h, C.cream) + stripes(w, h, 22, "#ffe0a8") + r(0, 24, w, 36, C.green) + at(x, y, 0.62, S.chili) + at(x + 66, y, 0.4, S.chili) + at(x - 66, y, 0.4, S.chili));
label("juice-red", 226, 74, (w, h, x, y) => r(0, 0, w, h, C.white) + r(0, 0, w, 30, "#8d1430") + r(0, 32, w, 2, C.mustard) + plate(x, 15, 54, 15, C.white, 3) + many(3, (i) => c(x - 17 + i * 17, 53 - (i % 2) * 5, 11, "#b81c2c") + lit(x - 17 + i * 17, 53 - (i % 2) * 5, 11) + p(`M${x - 17 + i * 17} ${43 - (i % 2) * 5}q3 -8 10 -9`, "none", `stroke="${C.green}" stroke-width="2"`)) + down(w, h));
label("juice-green", 226, 74, (w, h, x, y) => r(0, 0, w, h, C.cream) + r(0, 0, w, 27, "#3d7d2c") + r(0, h - 6, w, 6, "#3d7d2c") + plate(x, 14, 54, 13, C.white, 3) + at(x - 12, 51, 0.4, S.pine) + e(x + 16, 54, 14, 10, C.lemon) + lit(x + 16, 54, 14, 10) + e(x + 16, 54, 4, 3, C.cream) + down(w, h));
label("cup-red", 330, 78, (w, h, x, y) => r(0, 0, w, h, C.white) + r(0, 0, w, 31, C.red) + r(0, 33, w, 2.5, C.mustard) + r(0, h - 9, w, 9, C.red) + plate(x, 16, 62, 15, C.white, 4) + brick(x - 32, 40, 64, 24, 8) + at(x + 14, 50, 0.24, S.shrimp) + at(x - 16, 54, 0.2, S.shrimp, 40) + r(x + 100, 0, 30, h, C.red) + r(x - 130, 0, 30, h, C.red) + down(w, h));
label("cup-green", 330, 78, (w, h, x, y) => r(0, 0, w, h, "#1f7a43") + r(0, 0, w, 5, C.lemon) + r(0, h - 5, w, 5, C.lemon) + plate(x, 17, 62, 14, C.cream, 4) + served(x, 50, 0.4, C.red, "#c9762a") + down(w, h));
label("tub-red", 420, 100, (w, h, x, y) => r(0, 0, w, h, C.red) + rays(x, y, 60, 24, C.tomato) + r(0, h - 14, w, 14, C.lemon) + at(x, y - 4, 0.84, S.chili.replaceAll(C.red, C.lemon).replaceAll("#ff9b80", C.white)));
label("box-sun", 520, 300, (w, h, x, y) => {
  const side = (sx) => r(sx, 0, 60, h, "#f7e6bd") + r(sx + 7, 16, 46, 26, C.orange, 'rx="3"') + ring(sx + 30, 28, 1, "#ffd98f") + r(sx + 7, 52, 46, 118, C.white) + r(sx + 7, 52, 46, 9, "#3a2a1c") + many(12, (i) => r(sx + 11, 68 + i * 8, 14 + ((i * 7) % 12), 2.6, "#8d8172") + r(sx + 42, 68 + i * 8, 7, 2.6, "#8d8172")) + many(5, (i) => r(sx + 7, 182 + i * 8, 46 - ((i * 11) % 18), 2.6, "#b39a6a")) + r(sx + 7, 240, 46, 40, C.white) + many(15, (i) => r(sx + 11 + i * 2.6, 245, 0.8 + (i % 3) * 0.5, 30, "#23272e"));
  return r(0, 0, w, h, C.orange) + side(x - 160) + side(x + 100) + r(x - 100, 0, 200, h, C.lemon) + p(`M${x - 100} 0H${x + 100}V46Q${x + 20} 112 ${x - 100} 92Z`, C.orange) + p(`M${x - 100} 92Q${x + 20} 112 ${x + 100} 46V58Q${x + 20} 124 ${x - 100} 104Z`, C.white) +
    many(9, (i) => at(x + [-66, -30, 12, 52, 78, -50, 34, -8, 66][i], [24, 52, 30, 60, 22, 78, 88, 122, 110][i], 1, ring(0, 0, 1.25 + (i % 3) * 0.2), [20, -35, 50, -10, 70, 5, -50, 25, -20][i])) +
    p(`M${x - 84} 196C${x - 80} 256 ${x - 44} 282 ${x} 282S${x + 80} 256 ${x + 84} 196Z`, C.blue) + p(`M${x - 84} 196C${x - 80} 256 ${x - 44} 282 ${x} 282S${x + 80} 256 ${x + 84} 196Z`, "url(#lit)") + e(x, 196, 84, 30, "#3f7fd8") + e(x, 197, 77, 25, "#fdfcf6") +
    heap(x, 194, 122, 32, 20, (a, b, i) => ring(a, b, 1.2, ["#dd9a3c", "#e8ae55", "#cf8628"][i % 3])) + down(w, h);
});
label("box-pink", 480, 260, (w, h, x, y) => r(0, 0, w, h, C.rose) + r(x - 90, 0, 180, h, "#e0527c") + many(7, (i) => r(x - 90, i * 20, 180, 10, "#ee86a5")) + r(x - 90, 132, 180, 4, C.cream) + p(`M${x - 72} 188C${x - 68} 236 ${x - 36} 250 ${x} 250S${x + 68} 236 ${x + 72} 188Z`, C.white) + p(`M${x - 72} 188C${x - 68} 236 ${x - 36} 250 ${x} 250S${x + 68} 236 ${x + 72} 188Z`, "url(#lit)") + e(x, 188, 72, 22, "#fdfaf2") + heap(x, 180, 118, 44, 40, (a, b, i) => c(a, b, 8.4, ["#7b4524", "#8f5630", "#693818"][i % 3]) + lit(a, b, 8.4)) + down(w, h));
label("box-blue", 480, 240, (w, h, x, y) => r(0, 0, w, h, C.blue) + r(x + 90, 0, w, h, C.navy) + r(0, 0, x - 90, h, C.navy) + p(`M${x - 90} ${h}V${h * 0.52}L${x + 90} ${h * 0.34}V${h}Z`, C.cream) + many(3, (i) => at(x - 46 + i * 46, h * 0.72 - i * 8, 1, r(-19, -19, 38, 38, C.mustard, 'rx="5"') + many(9, (k) => c(-10 + (k % 3) * 10, -10 + Math.floor(k / 3) * 10, 1.8, C.brown)), 8)) + r(x - 90, 24, 180, 8, C.lemon));
label("box-tea", 314, 165, (w, h, x, y) => r(0, 0, w, h, "#cfe3f2") + r(0, 0, w, 66, "#2a63a8") + p(`M0 66H${w}V72Q${x} 96 0 72Z`, C.sky) + plate(x, 34, 66, 24, C.white, 4) + p(`M${x - 20} 100h40l-5 44h-30Z`, "#e9eef2") + p(`M${x - 18} 110h36l-4 33h-28Z`, "#fbf6e6") + e(x, 100, 20, 5, C.white) + heap(x + 26, 144, 32, 12, 9, (a, b) => e(a, b, 4.4, 3.6, "#d9b36a") + lit(a, b, 4.4, 3.6)) + down(w, h));
label("box-pasta", 380, 280, (w, h, x, y) => r(0, 0, w, h, "#14598f") + r(x + 70, 0, w, h, "#0f4672") + r(0, 0, x - 70, h, "#0f4672") + plate(x, 46, 112, 34, C.cream, 6) + r(x - 70, 74, 140, 4, C.red) + r(x - 44, 96, 88, 156, "#f3d27a", 'rx="8"') + many(22, (i) => r(x - 43 + i * 4, 96, 1.6, 156, "#dba63c")) + down(w, h));
label("bag-red", 190, 280, (w, h, x, y) => r(0, 0, w, h, C.red) + p(`M0 ${h * 0.24}L${w} ${h * 0.16}V${h * 0.4}L0 ${h * 0.48}Z`, C.lemon) + many(8, (i) => at(12 + i * 24, h * 0.352 - i * 2.85, 1, p("M0 -20L10 0L0 20L-10 0Z", C.red, 'opacity="0.75"'), -6.7)) + heap(x, h * 0.72, 140, 96, 26, (a, b, i) => at(a, b, 1, p("M-21 3C-18 -15 10 -19 21 -6C17 12 -8 18 -21 3Z", ["#eebb4e", "#f6cf71", "#e2a637"][i % 3]) + p("M-14 1C-8 -8 8 -10 15 -5", "none", 'stroke="#fff0b8" stroke-width="2.4"'), i * 53)) + down(w, h));
label("bag-orange", 190, 280, (w, h, x, y) => r(0, 0, w, h, "#1d4f86") + p(`M0 ${h * 0.2}L${w} ${h * 0.14}V${h * 0.4}L0 ${h * 0.46}Z`, C.orange) + many(10, (i) => at(8 + i * 20, h * 0.327 - i * 1.77, 1, p(i % 2 ? "M-10 20L0 -20L10 20Z" : "M-10 -20L0 20L10 -20Z", "#ffc16b", 'opacity="0.6"'), -5)) + heap(x, h * 0.7, 134, 90, 22, (a, b, i) => at(a, b, 1, p("M-18 14L0 -18L19 13Z", ["#e79a2f", "#f2b14a", "#d98420"][i % 3]) + many(4, (k) => c(-7 + k * 5, 8 - (k % 2) * 6, 1.1, "#a33d16")), i * 71)) + down(w, h));
label("bag-green", 205, 130, (w, h, x, y) => r(0, 0, w, h, "#1f7a43") + r(0, 0, w, 7, C.lemon) + r(0, h - 7, w, 7, C.lemon) + p(`M0 14H92L70 ${h - 14}H0Z`, "#3a9a5e") + many(18, (i) => at(10 + (i % 6) * 14 - Math.floor(i / 6) * 3, 34 + Math.floor(i / 6) * 31, 0.9, p("M0 -9L7 0L0 9L-7 0Z", "#6fbd84", 'opacity="0.75"'))) + p(`M97 14H102L80 ${h - 14}H75Z`, C.lemon) + served(140, 58, 0.74, C.navy, "#b9551f") + down(w, h));
label("bag-purple", 205, 130, (w, h, x, y) => r(0, 0, w, h, "#c5261d") + r(0, 0, w, 7, C.navy) + r(0, h - 7, w, 7, C.navy) + p(`M${w} 14H113L135 ${h - 14}H${w}Z`, "#e2553c") + many(15, (i) => at(134 + (i % 5) * 15 + Math.floor(i / 5) * 5, 34 + Math.floor(i / 5) * 31, 0.9, p("M-7 5A7 9 0 0 1 7 5Z", "#f3a06b", 'opacity="0.8"'))) + p(`M108 14H103L125 ${h - 14}H130Z`, C.lemon) + brick(20, 26, 88, 78, 17) + r(20, 26, 88, 78, "none", 'stroke="#fff2d2" stroke-width="3"') + down(w, h));
label("rice-blue", 300, 390, (w, h, x, y) => r(0, 0, w, h, "#f1ead7") + many(130, (i) => r(0, i * 3, w, 1, "#cfc6ad", 'opacity="0.35"')) + many(100, (i) => r(i * 3, 0, 1, h, "#fff", 'opacity="0.35"')) + r(0, 40, w, 20, C.blue) + r(0, 64, w, 5, C.red) + r(0, h - 60, w, 20, C.blue) + r(0, h - 69, w, 5, C.red) + r(0, 98, w, 34, "#7fa3d8") + border(115, 30, w, "#f1ead7", 1, 0.5) + stalk(x - 26, 238, 1.15, -8, "#d9a63a", "#3f7f3a") + at(x + 26, 238, 1, `<g transform="scale(-1 1)">${stalk(0, 0, 1.15, -8, "#e4b64c", "#357033")}</g>`));
label("rice-red", 300, 390, (w, h, x, y) => r(0, 0, w, h, "#f4ecd8") + many(130, (i) => r(0, i * 3, w, 1, "#cfc6ad", 'opacity="0.35"')) + many(100, (i) => r(i * 3, 0, 1, h, "#fff", 'opacity="0.35"')) + r(0, 34, 16, h - 68, "#b3231d") + r(w - 16, 34, 16, h - 68, "#b3231d") + r(0, 84, w, 38, "#b3231d") + border(103, 34, w, "#f4d58a", 3, 0.5) + e(x, 242, 92, 74, "#c9d9a4") + e(x, 270, 78, 38, "#fffdf4") + heap(x, 258, 128, 58, 90, (a, b, i) => e(a, b, 2.4, 6, i % 3 ? "#fffef8" : "#e2dcc6", `transform="rotate(${i * 61} ${a} ${b})"`)) + stalk(x + 58, 216, 0.6, 14, "#d9a63a", "#3f7f3a"));
label("flour", 420, 200, (w, h, x, y) => r(0, 0, w, h, C.white) + r(0, h * 0.68, w, h * 0.32, C.red) + r(0, h * 0.64, w, 4, C.navy) + plate(x, h * 0.2, 92, 26, C.red, 5) + stalk(x - 13, h * 0.5, 0.5, -10, "#d9a63a", "#a87a22") + stalk(x + 13, h * 0.5, 0.5, 10, "#e4b64c", "#a87a22") + down(w, h));
label("jug-blue", 160, 160, (w, h, x, y) => r(4, 4, w - 8, h - 8, "#1d4f9e", 'rx="4"') + r(4, 26, w - 8, 30, "#4c86cf") + `<svg x="4" y="26" width="${w - 8}" height="30">${border(15, 28, w - 8, C.white, 3, 0.45)}</svg>` + p(`M4 120q19 -16 38 0t38 0t38 0t38 0V156H4Z`, C.sky) + p(`M4 128q19 -14 38 0t38 0t38 0t38 0V156H4Z`, C.white));
label("jug-green", 160, 160, (w, h, x, y) => r(4, 4, w - 8, h - 8, C.cream, 'rx="4"') + r(4, 4, w - 8, 58, "#c02a20") + r(4, 18, w - 8, 32, "#d9533f") + `<svg x="4" y="18" width="${w - 8}" height="32">${border(16, 30, w - 8, C.cream, 0, 0.45)}</svg>` + r(4, 65, w - 8, 3, C.mustard) + e(x, 106, 46, 18, C.white) + e(x, 106, 46, 18, "url(#lit)") + e(x, 105, 36, 12, "#3a1508") + e(x - 10, 102, 13, 3.4, "#8a4a26"));
label("towel", 380, 260, (w, h, x, y) => r(0, 0, w, h, "#f4f2ec") + many(40, (i) => p(`M${i * 20 - 200} 0L${i * 20 + 60} ${h}M${i * 20 + 60} 0L${i * 20 - 200} ${h}`, "none", 'stroke="#e2dfd5" stroke-width="1.6"')) + r(0, 74, w, 112, "#2c6b9c") + r(0, 82, w, 3, C.white) + r(0, 175, w, 3, C.white) + plate(x, 118, 88, 32, C.white, 6));
label("cookie", 630, 66, (w, h, x, y) => r(0, 0, w, h, "#16356f") + r(0, 5, w, 1.6, C.mustard) + r(0, h - 7, w, 1.6, C.mustard) + plate(x, y, 104, 30, C.cream, 6) + many(2, (k) => many(3, (i) => c(x + (k ? 74 : -118) + i * 22, y + (i % 2) * 8 - 4, 15, "#dba552") + lit(x + (k ? 74 : -118) + i * 22, y + (i % 2) * 8 - 4, 15))) + down(w, h));
label("cookie-lid", 200, 200, (w, h, x, y) => r(0, 0, w, h, C.navy) + c(x, y, 80, C.mustard) + c(x, y, 74, C.navy) + rays(x, y, 60, 12, C.mustard) + c(x, y, 24, C.cream));

// Price channel tags: a barcode on a colored card, nothing to read.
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
label("tag-white", 70, 32, (w, h) => r(0, 0, w, h, "#fbfaf4") + r(0, 0, 18, h, "#2f7fd1") + bars(25, 7, 38, 18, 77));
label("tag-yellow", 70, 32, (w, h) => r(0, 0, w, h, C.lemon) + r(0, 0, 18, h, C.red) + bars(25, 7, 38, 18, 311));

// Cartons for the week.
label("kraft", 800, 300, (w, h, x, y) => r(0, 0, w, h, "#c08a52") + many(200, (i) => r(0, (i * 1.5 * 7) % h, w, 0.5, i % 2 ? "#b88149" : "#c8945c")) + r(x - 26, 0, 52, 52, "#d9ae72", 'opacity="0.9"'));

// Skins for the food pictured on the wrappers (see food.swift).
label("f-rind", 100, 60, (w, h) => r(0, 0, w, h, "#4d9440") + many(11, (i) => p(`M${i * 9.1 + 1} 0${"q3.4 3 0.4 6t0.4 6".repeat(5)}l3 0${"q-3 -3 0.2 -6t-0.2 -6".repeat(5)}Z`, "#164a24")) + many(60, (i) => c((i * 37.7) % 100, (i * 23.3) % 60, 0.8 + (i % 3) * 0.4, i % 2 ? "#2f7534" : "#69ab50", 'opacity="0.5"')));
label("f-flesh", 100, 50, (w, h) => r(0, 0, w, h, "#2c7030") + p("M2.4 0A47.6 47.6 0 0 0 97.6 0Z", "#dfecbd") + p("M6 0A44 44 0 0 0 94 0Z", "#f0a58c") + p("M8 0A42 42 0 0 0 92 0Z", "#e0302c") + many(150, (i) => { const a = Math.PI * ((i * 0.618) % 1), q = Math.sqrt((i * 0.414) % 1) * 40; return e(50 + Math.cos(a) * q, Math.sin(a) * q, 1.6, 0.8, i % 2 ? "#f0584a" : "#c71f22", `opacity="0.45" transform="rotate(${(a * 180) / Math.PI} ${50 + Math.cos(a) * q} ${Math.sin(a) * q})"`); }) + many(17, (i) => { const a = Math.PI * (0.06 + 0.88 * ((i * 0.618) % 1)), q = 17 + (i % 3) * 7; const X = 50 + Math.cos(a) * q, Y = Math.sin(a) * q; return e(X, Y, 1.9, 1.05, "#170b07", `transform="rotate(${(a * 180) / Math.PI} ${X} ${Y})"`); }));
label("f-mango", 100, 100, (w, h) => `<defs><linearGradient id="mg" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="#7f9d2c"/><stop offset="0.22" stop-color="#d98a1f"/><stop offset="0.5" stop-color="#f3a01c"/><stop offset="0.8" stop-color="#f2b329"/><stop offset="1" stop-color="#c9a02a"/></linearGradient><radialGradient id="mb" cx="0.36" cy="0.36" r="0.26"><stop offset="0" stop-color="#cc2417" stop-opacity="0.95"/><stop offset="1" stop-color="#d8431a" stop-opacity="0"/></radialGradient></defs>` + r(0, 0, w, h, "url(#mg)") + r(0, 0, w, h, "url(#mb)") + many(500, (i) => c((i * 61.8) % 100, (i * 41.42) % 100, 0.16 + (i % 3) * 0.07, i % 4 ? "#ffe28a" : "#8d4a12", 'opacity="0.55"')));
label("f-citrus", 100, 100, (w, h) => r(0, 0, w, h, "#f0bd18") + c(50, 50, 47.5, "#fbf3c8") + many(10, (i) => at(50, 50, 1, p("M-10.6 -42Q0 -46 10.6 -42Q12 -40 11 -37L2 -6Q0 -3 -2 -6L-11 -37Q-12 -40 -10.6 -42Z", "#f6d02c") + many(22, (k) => { const y = -8 - ((k * 13) % 34), b = -y * 0.22; return e((((k * 7) % 11) / 5 - 1) * b, y, 0.9, 3.4, k % 2 ? "#fbe46e" : "#e9b416", 'opacity="0.7"'); }), i * 36)) + c(50, 50, 3, "#fbf3c8"));
label("f-orange", 100, 100, (w, h) => r(0, 0, w, h, "#e8761a") + c(50, 50, 47.5, "#fdeccb") + many(10, (i) => at(50, 50, 1, p("M-10.6 -42Q0 -46 10.6 -42Q12 -40 11 -37L2 -6Q0 -3 -2 -6L-11 -37Q-12 -40 -10.6 -42Z", "#f58a1f") + many(22, (k) => { const y = -8 - ((k * 13) % 34), b = -y * 0.22; return e((((k * 7) % 11) / 5 - 1) * b, y, 0.9, 3.4, k % 2 ? "#ffb14d" : "#df6c10", 'opacity="0.7"'); }), i * 36)) + c(50, 50, 3, "#fdeccb"));
label("f-berry", 100, 60, (w, h) => r(0, 0, w, h, "#cb1622") + r(0, 0, w, 9, "#e2584a", 'opacity="0.7"') + many(9, (j) => many(16, (i) => { const X = (i + (j % 2) / 2) * 6.25 + 1.6, Y = 6 + j * 5.9; return e(X, Y + 0.3, 1.05, 1.35, "#7d0a12", 'opacity="0.75"') + e(X, Y, 0.62, 1, "#f2cc6a"); })));

// The company's featured items: the colors and order of the packages in its own ads, the names in our own type.
const TYPE = JSON.parse(fs.readFileSync(path.join(process.argv[2], "type.json"), "utf8"));
/** Sets a line of type centered on x, standing on y: `h` is the height of its capitals, `w` the most room it may take. */
const set = (face, text, x, y, h, f, { w = 1e9, lean = 0, shade = "", drop = 0.06, edge = "", loose = 0 } = {}) => {
  const F = TYPE[face];
  let at = 0;
  const glyphs = [...text].map((ch, i) => {
    if (i) at += (F.pair[text[i - 1] + ch] ?? 0) + loose;
    const d = `<path transform="translate(${at.toFixed(2)} 0)" d="${F.path[ch]}"/>`;
    at += F.advance[ch];
    return d;
  }).join("");
  const k = h / F.cap;
  const kx = Math.min(k, w / at);
  const line = (dx, dy, fill, extra = "") => `<g transform="translate(${x + dx} ${y + dy}) skewX(${-lean}) scale(${kx} ${k}) translate(${-at / 2} 0)" fill="${fill}" ${extra}>${glyphs}</g>`;
  return (shade ? line(h * drop, h * drop, shade) : "") + (edge ? line(0, 0, edge, `stroke="${edge}" stroke-width="${F.cap * 0.16}" stroke-linejoin="round"`) : "") + line(0, 0, f);
};
/** A still life from food.swift, `w` wide, its middle on x and its foot on y. */
const FOOD = {};
for (const file of fs.readdirSync(process.argv[2])) {
  const id = /^food-(\w+)\.png$/.exec(file)?.[1];
  if (id) { const { data, info } = await sharp(path.join(process.argv[2], file)).trim().png().toBuffer({ resolveWithObject: true }); FOOD[id] = { url: `data:image/png;base64,${data.toString("base64")}`, tall: info.height / info.width }; }
}
const food = (id, x, y, w) => (FOOD[id] ? `<image x="${x - w / 2}" y="${y - w * FOOD[id].tall}" width="${w}" height="${w * FOOD[id].tall}" preserveAspectRatio="none" href="${FOOD[id].url}"/>` : "");
const grad = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, k, a = 1]) => `<stop offset="${o}" stop-color="${k}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
const INK = { navy: "#12307a", deep: "#0a1a4e", gold: "#f2b935", sky: "#36b0de", cream: "#fffaf0", amber: "#f0a324", red: "#c6231f" };
const MORE = `<defs>
<radialGradient id="glow"><stop offset="0" stop-color="#fff" stop-opacity="0.42"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
${grad("navy", [[0, "#17398c"], [0.55, "#112d74"], [1, "#0b1f58"]])}
${grad("bottleblue", [[0, "#2f9fcf"], [0.3, "#3aa9d8"], [0.4, "#8fcfe9"], [0.46, "#f3f9fc"], [0.8, "#f6fafd"], [0.86, "#7fa6da"], [0.92, "#1d55ae"], [1, "#123f92"]])}
</defs>`;
/** A colored band running the whole way round, edged in gold. */
const band = (w, y, h, f, edge = INK.gold) => r(0, y, w, h, f) + r(0, y - 0.9, w, 0.9, edge) + r(0, y + h, w, 0.9, edge);
const name = (text, x, y, h, w) => set("changa", text, x, y, h, INK.cream, { w, shade: "#050f33", drop: 0.07 });
/** The maker, as large as the item: plain capitals in our own type. */
const armour = (x, y, h, w) => set("changa", "ARMOUR", x, y, h, INK.gold, { w, shade: "#050f33", drop: 0.05 });
const navyCan = (w, h) => r(0, 0, w, h, "url(#navy)");

label("i-treet", 256, 84, (w, h, x) => navyCan(w, h) + armour(x, 16.6, 12.6, 76) + name("Treet", x, 37, 16.6, 78) + band(w, 41, 8.8, INK.sky) + set("wide", "ORIGINAL", x, 47.8, 5, INK.deep, { w: 74 }) + food("treet", x, 83, 50));
label("i-premium", 256, 84, (w, h, x) => navyCan(w, h) + armour(x, 16.2, 12.2, 74) + set("wide", "PREMIUM", x, 22.6, 4, INK.cream, { loose: 8 }) + name("Luncheon Meat", x, 36.8, 12, 79) + band(w, 40.6, 8.8, INK.gold, INK.cream) + set("wide", "PORK", x, 47.2, 4.8, INK.deep, { loose: 8 }) + food("premium", x, 83, 48));
label("i-potted", 202, 38, (w, h, x) => navyCan(w, h) + armour(x, 9.4, 7.6, 46) + name("Potted Meat", x, 21, 9.4, 58) + band(w, 24.2, 13.8, "#d9822b", INK.gold) + food("potted", x, 37.6, 36));
label("i-stew", 270, 88, (w, h, x) => navyCan(w, h) + armour(x, 18, 13.4, 66) + name("Beef Stew", x, 38, 15, 70) + band(w, 43.4, 11, INK.sky) + food("stew", x, 87, 49));
const pack = (w, h, x, big, bar, small, meat) => navyCan(w, h) + armour(x, 27.4, 20, 130) + name(big, x, 52.6, 18.4, 166) + band(w, 58.6, 15, bar) + set("wide", small, x - 77, 69.7, 7.2, INK.deep, { w: 46 }) + set("wide", "6-PACK", x + 77, 69.7, 7.2, INK.deep, { w: 46 }) + food(meat, x, 118, 82);
label("i-vienna", 520, 120, (w, h, x) => pack(w, h, x, "Vienna Sausage", INK.sky, "ORIGINAL", "vienna"));
label("i-chicken", 520, 120, (w, h, x) => pack(w, h, x, "Chicken Vienna", INK.amber, "SAUSAGE", "chicken"));

// Juice bottles: a sleeve from shoulder to foot, the name in two lines, fruit all the way round, a checked edge.
const sleeve = (w, h, x, { base, dark, foot, on, check, lines, fruit, wide }) => r(0, 0, w, h, base) + r(0, 0, w, 1.4, "#fff", 'opacity="0.5"') +
  many(3, (k) => e(x + (k - 1) * 75.3, 96, 40, 34, "url(#glow)") + food(fruit, x + (k - 1) * 75.3, 122, wide)) + set("tall", "ARIZONA", x, 23, 18.4, on, { w: 60, loose: 2 }) + lines.map((t, i) => set("changa", t, x, 43.5 + i * 18.6, 15.6, "#fffaf0", { w: 57, shade: dark, drop: 0.09 })).join("") +
  r(0, 119, w, 22, foot) + many(41, (i) => r(i * 5.6, 119 + (i % 2) * 2.8, 5.6, 2.8, check)) + set("wide", "20 FL OZ", x, 135, 5.4, check);
label("i-punch", 226, 141, (w, h, x) => sleeve(w, h, x, { base: "#8a1f8c", dark: "#4a0a4c", foot: "#5c105e", on: "#ffd34a", check: "#ffd34a", lines: ["FRUIT", "PUNCH"], fruit: "punch", wide: 66 }));
label("i-melon", 226, 141, (w, h, x) => sleeve(w, h, x, { base: "#cf1f1c", dark: "#6b0b0d", foot: "#17120f", on: "#fff3d6", check: "#fff3d6", lines: ["WATER", "MELON"], fruit: "melon", wide: 70 }));
label("i-mango", 226, 141, (w, h, x) => sleeve(w, h, x, { base: "#eda415", dark: "#a3390f", foot: "#5c4a9c", on: "#7a2608", check: "#fff3d6", lines: ["MUCHO", "MANGO"], fruit: "mango", wide: 62 }));
label("i-lemonade", 214, 184, (w, h, x) => r(0, 0, w, h, "#cf1a42") + many(420, (i) => { const a = (i * 0.61803) % 1, b = (i * 0.41421 + 0.13) % 1; return at(a * w, b * h, 0.5 + (i % 4) * 0.14, p("M0 -9C3 -4 3 3 0 9C-2 3 -2 -4 0 -9Z", i % 3 ? "#e4577a" : "#a90f31", 'opacity="0.6"'), (a - 0.5) * 150 + (b > 0.5 ? 14 : -14)); }) +
  many(3, (k) => food("lemonade", x + (k - 1) * 71.3, 170, 58)) + set("tall", "ARIZONA", x, 27, 18.4, "#fff3d6", { w: 56, loose: 2, edge: "#8e0f2c" }) + set("tall", "GOLDEN", x, 54, 20.6, "#ffd34a", { w: 57, edge: "#4a1d10" }) + set("tall", "BEAR", x, 85, 26, "#ffd34a", { w: 57, edge: "#4a1d10" }) +
  r(0, 91, w, 22, "#4a1d10") + set("wide", "LITE LEMONADE", x, 100.4, 5.4, "#ffd34a", { w: 55 }) + set("wide", "STRAWBERRY", x, 109.6, 5.4, "#ff9db0", { w: 55 }) + r(0, 171, w, 13, "#4a1d10") + set("wide", "22 FL OZ", x, 180, 5, "#fff3d6"));
label("i-cleaner", 232, 195, (w, h, x) => r(0, 0, w, h, "url(#bottleblue)") + r(0, 56, w, 30, "#123f92") + r(0, 53, w, 3, INK.red) + r(0, 86, w, 3, INK.red) + set("changa", "Clorox", x, 79, 16.4, "#fff", { w: 66 }) +
  ["TOILET", "BOWL", "CLEANER"].map((t, i) => set("tall", t, x, 108 + i * 17.4, 14.2, "#123f92", { w: 62, loose: 2 })).join("") + set("wide", "WITH BLEACH", x, 153.6, 5, INK.red, { w: 60 }) + set("wide", "24 FL OZ", x, 186, 5.4, "#fff"));

const dir = process.argv[2];
fs.mkdirSync(dir, { recursive: true });
const names = Object.keys(L);
const file = fs.openSync(path.join(dir, "labels.bin"), "w");
for (const id of names) {
  const { w, h, body } = L[id];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${DEFS}${MORE}${body}</svg>`;
  // everything that isn't a featured item steps back: 15% less color
  // The loudest wrappers step back further, so the gap and what lands in it lead.
  const loud = ["box-sun", "juice-red", "can-coco"].includes(id);
  const saturation = id.startsWith("i-") ? 1 : loud ? 0.66 : 0.85;
  fs.writeSync(file, await sharp(Buffer.from(svg)).resize(SIZE, SIZE, { fit: "fill" }).modulate({ saturation, brightness: loud ? 0.84 : 1 }).ensureAlpha().raw().toBuffer());
}
fs.closeSync(file);
fs.writeFileSync(path.join(dir, "labels.json"), JSON.stringify(names));
if (process.argv[3]) {
  const cell = 240;
  const tiles = await Promise.all(
    names.map(async (id, i) => {
      const { w, h, body } = L[id];
      const k = Math.min((cell - 12) / w, (cell - 12) / h);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * k)}" height="${Math.round(h * k)}" viewBox="0 0 ${w} ${h}">${DEFS}${MORE}${body}</svg>`;
      return { input: await sharp(Buffer.from(svg)).png().toBuffer(), left: (i % 8) * cell, top: Math.floor(i / 8) * cell };
    }),
  );
  await sharp({ create: { width: 8 * cell, height: Math.ceil(names.length / 8) * cell, channels: 3, background: "#777" } }).composite(tiles).png().toFile(process.argv[3]);
}
console.log(names.length, "wrappers");
