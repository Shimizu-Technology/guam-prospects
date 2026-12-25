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

// Light and shade for the printed pictures, and the gray lines every packet carries where the small print goes.
const DEFS = `<defs>
<radialGradient id="lit" cx="0.34" cy="0.28" r="0.8"><stop offset="0" stop-color="#fff" stop-opacity="0.55"/><stop offset="0.35" stop-color="#fff" stop-opacity="0.08"/><stop offset="0.7" stop-color="#000" stop-opacity="0.06"/><stop offset="1" stop-color="#000" stop-opacity="0.38"/></radialGradient>
<linearGradient id="down" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.16"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.24"/></linearGradient>
</defs>`;
const lit = (x, y, a, b = a) => e(x, y, a, b, "url(#lit)");
const down = (w, h) => r(0, 0, w, h, "url(#down)");
const print = (x, y, w, rows, f, o = 0.6, t = 1.3) => many(rows, (i) => r(x, y + i * t * 2.1, w * (1 - ((i * 37) % 5) * 0.09), t, f, `opacity="${o}"`));
const plate = (x, y, w, h, f, lean = 0) => p(`M${x - w / 2 + lean} ${y - h / 2}H${x + w / 2 + lean}L${x + w / 2 - lean} ${y + h / 2}H${x - w / 2 - lean}Z`, f);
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

// w and h in tenths of a centimeter. On round and boxed goods the tile wraps all the way around, front in the middle.
const L = {};
const label = (id, w, h, draw) => (L[id] = { w, h, body: draw(w, h, w / 2, h / 2) });

label("tin-red", 256, 84, (w, h, x, y) => r(0, 0, w, h, C.red) + r(0, h * 0.6, w, h * 0.4, C.cream) + r(0, h * 0.6 - 3, w, 2, C.lemon) + plate(x, 18, 74, 15, C.cream, 3) + e(x, h * 0.66, 34, 15, C.white) + many(4, (i) => e(x - 17 + i * 11, h * 0.63, 9, 11, ["#a8452f", "#b95439"][i % 2]) + lit(x - 17 + i * 11, h * 0.63, 9, 11)) + print(x + 50, 30, 26, 7, C.cream) + print(x - 78, 30, 26, 7, C.cream) + down(w, h));
label("small-blue", 214, 58, (w, h, x, y) => r(0, 0, w, h, C.navy) + r(0, h * 0.36, w, h * 0.42, C.sky) + plate(x, 11, 52, 10, C.lemon, 2) + many(2, (i) => at(x - 4 + i * 9, y + 1 + i * 8, 0.44, S.fish.replaceAll(C.sky, i ? "#c9d6df" : "#e8eef2").replaceAll(C.blue, "#7d95a8"))) + print(x + 42, 24, 20, 6, C.white) + print(x - 62, 24, 20, 6, C.white) + down(w, h));
label("can-tomato", 236, 104, (w, h, x, y) => r(0, 0, w, h, C.cream) + r(0, 0, w, 22, C.red) + r(0, h - 22, w, 22, C.red) + r(0, 25, w, 3, C.green) + r(0, h - 28, w, 3, C.green) + at(x, y, 0.62, S.tomato) + at(x + 56, y + 4, 0.4, S.tomato) + at(x - 56, y + 4, 0.4, S.tomato));
label("can-corn", 236, 104, (w, h, x, y) => r(0, 0, w, h, C.forest) + r(0, 0, w, 6, C.lemon) + r(0, h - 6, w, 6, C.lemon) + plate(x, 22, 66, 18, C.cream, 4) + heap(x, h * 0.66, 74, 42, 60, (a, b, i) => e(a, b, 4.6, 5.2, i % 3 ? C.lemon : C.mustard) + lit(a, b, 4.6, 5.2)) + at(x + 22, h * 0.6, 0.5, S.corn, 38) + print(x + 48, 20, 24, 16, C.cream) + print(x - 72, 20, 24, 16, C.cream) + down(w, h));
label("can-peach", 236, 104, (w, h, x, y) => r(0, 0, w, h, C.lemon) + r(0, 0, w, 32, C.green) + r(0, 32, w, 3, C.white) + plate(x, 18, 62, 17, C.white, 4) + at(x - 15, h * 0.65, 0.58, S.peach) + at(x + 16, h * 0.7, 0.5, S.peach.replaceAll(C.orange, C.mustard)) + print(x + 48, 44, 24, 15, C.brown) + print(x - 72, 44, 24, 15, C.brown) + down(w, h));
label("can-milk", 236, 92, (w, h, x, y) => r(0, 0, w, h, C.white) + r(0, 0, w, 32, C.red) + r(0, 34, w, 2, C.navy) + plate(x, 17, 64, 16, C.white, 4) + p(`M${x - 24} 46h48l-6 34h-36Z`, "#eef1f4") + p(`M${x - 22} 52q11 -7 22 0t22 0l-5 27h-34Z`, C.sky, 'opacity="0.5"') + e(x, 47, 24, 5, C.white) + print(x + 46, 44, 24, 13, C.navy) + print(x - 70, 44, 24, 13, C.navy) + down(w, h));
label("can-coco", 236, 104, (w, h, x, y) => r(0, 0, w, h, C.teal) + p(`M0 ${h}V${h * 0.62}Q${x / 2} ${h * 0.5} ${x} ${h * 0.62}T${w} ${h * 0.62}V${h}Z`, C.white) + plate(x, 21, 68, 19, C.white, 4) + r(0, 0, w, 5, C.lemon) + r(0, h - 5, w, 5, C.forest) + at(x - 13, h * 0.64, 0.6, S.coconut) + at(x + 21, h * 0.72, 0.42, S.coconut) + print(x + 50, 20, 24, 14, C.white) + print(x - 74, 20, 24, 14, C.white) + print(x + 50, 74, 24, 6, C.teal) + down(w, h));
label("ten-tomato", 490, 164, (w, h, x, y) => r(0, 0, w, h, C.cream) + r(0, 0, w, 58, C.red) + r(0, 61, w, 3, C.green) + r(0, h - 16, w, 16, C.red) + plate(x, 31, 112, 30, C.cream, 7) + at(x - 32, 106, 0.66, S.tomato) + at(x + 34, 108, 0.62, S.tomato) + at(x + 2, 116, 0.68, S.tomato) + print(x + 86, 76, 54, 18, C.brown, 0.5, 1.7) + print(x - 140, 76, 54, 18, C.brown, 0.5, 1.7) + down(w, h));
label("ten-bean", 490, 164, (w, h, x, y) => r(0, 0, w, h, "#2c6b35") + r(0, 0, w, 10, C.cream) + r(0, h - 10, w, 10, C.cream) + r(0, 13, w, 2, C.mustard) + r(0, h - 15, w, 2, C.mustard) + plate(x, 40, 116, 28, C.cream, 7) + many(11, (i) => at(x + ((i * 47) % 90) - 45, 104 + ((i * 29) % 34) - 17, 1, p("M-40 0C-20 -9 20 -9 40 -2C20 9 -20 9 -40 0Z", ["#7fae35", "#96c247", "#6d9c2e"][i % 3]) + p("M-34 -1C-14 -6 14 -6 32 -3", "none", 'stroke="#cfe595" stroke-width="1.6"'), ((i * 53) % 70) - 35)) + print(x + 92, 34, 54, 26, C.cream, 0.5, 1.7) + print(x - 146, 34, 54, 26, C.cream, 0.5, 1.7) + down(w, h));
label("canister-orange", 330, 158, (w, h, x, y) => r(0, 0, w, h, "#8a2f16") + r(0, 0, w, 60, C.orange) + p(`M0 60H${w}V66Q${x} 84 0 66Z`, C.mustard) + plate(x, 32, 74, 27, C.cream, 5) + heap(x, 122, 128, 46, 70, (a, b, i) => at(a, b, 0.34, e(0, 0, 25, 17, ["#4a2412", "#3b1d0e", "#5d2f17"][i % 3]) + lit(0, 0, 25, 17) + p("M-23 0C-8 7 8 -7 23 0", "none", 'stroke="#1d0d05" stroke-width="4"'), i * 47)) + print(x + 60, 78, 42, 22, C.cream, 0.5, 1.5) + print(x - 102, 78, 42, 22, C.cream, 0.5, 1.5) + down(w, h));
label("canister-teal", 330, 158, (w, h, x, y) => r(0, 0, w, h, C.cream) + r(0, 0, w, 62, C.teal) + r(0, h - 18, w, 18, C.teal) + plate(x, 32, 74, 27, C.cream, 5) + p(`M${x - 26} 78h52l-7 52h-38Z`, C.white) + p(`M${x - 24} 90h48l-6 38h-36Z`, C.brown) + e(x, 78, 26, 6, "#a5653a") + print(x + 60, 78, 42, 18, C.teal, 0.5, 1.5) + down(w, h));
label("soy", 190, 78, (w, h, x, y) => r(0, 0, w, h, C.red) + r(0, 0, w, 4, C.lemon) + r(0, h - 4, w, 4, C.lemon) + r(x - 27, 9, 54, h - 18, C.cream) + r(x - 24, 12, 48, 21, C.red) + r(x - 17, 18, 34, 9, C.cream) + e(x, 52, 19, 8.5, C.white) + e(x, 52, 15, 6, "#4a1d0c") + e(x - 4, 50.5, 6, 2, "#8a4a26") + print(x + 36, 14, 22, 18, C.cream) + print(x - 58, 14, 22, 18, C.cream) + down(w, h));
label("oil", 260, 96, (w, h, x, y) => r(0, 0, w, h, "#1f6b39") + p(`M0 ${h}V${h * 0.7}Q${x * 0.5} ${h * 0.52} ${x} ${h * 0.7}T${w} ${h * 0.7}V${h}Z`, C.lemon) + plate(x, 23, 76, 23, C.cream, 5) + at(x, 64, 0.42, many(16, (i) => at(0, 0, 1, e(0, -34, 7, 21, i % 2 ? C.lemon : C.mustard), i * 22.5)) + c(0, 0, 21, C.brown) + lit(0, 0, 21)) + print(x + 48, 16, 28, 16, C.cream) + print(x - 76, 16, 28, 16, C.cream) + down(w, h));
label("vinegar", 300, 84, (w, h, x, y) => r(0, 0, w, h, C.cream) + r(0, 0, w, 34, "#c02a20") + r(0, 36, w, 2, C.mustard) + r(0, h - 7, w, 7, "#c02a20") + plate(x, 18, 84, 18, C.cream, 4) + p(`M${x - 34} 56h50q14 0 14 7t-14 7h-50q-8 0 -8 -7t8 -7Z`, "#3a3f47") + r(x + 26, 59, 34, 6, C.brown, 'rx="3"') + e(x - 10, 59, 26, 5, C.mustard) + print(x + 68, 44, 34, 11, C.brown) + print(x - 102, 44, 34, 11, C.brown) + down(w, h));
label("ketchup", 200, 96, (w, h, x, y) => p(`M${x - 38} 8H${x + 38}V${h * 0.6}Q${x + 38} ${h - 6} ${x} ${h - 4}Q${x - 38} ${h - 6} ${x - 38} ${h * 0.6}Z`, C.cream) + r(x - 38, 16, 76, 20, C.forest) + r(x - 26, 21, 52, 10, C.cream) + at(x, y + 11, 0.4, S.tomato) + print(x - 14, h - 19, 28, 3, C.brown));
label("hot", 126, 62, (w, h, x, y) => r(0, 0, w, h, C.lemon) + r(0, 0, w, 6, C.forest) + r(0, h - 6, w, 6, C.forest) + at(x, y, 0.48, S.chili));
label("jar-brown", 270, 66, (w, h, x, y) => r(0, 0, w, h, C.cream) + r(0, 0, w, 6, C.red) + r(0, h - 6, w, 6, C.red) + r(x - 44, 11, 88, 20, C.red) + r(x - 32, 16, 64, 10, C.cream) + many(3, (i) => at(x - 22 + i * 22, 45, 0.2, p("M-44 0C-44 -30 -8 -26 0 -14C8 -26 44 -30 44 0S8 26 0 14C-8 26 -44 30 -44 0Z", "#d79a4c") + p("M-44 0C-44 -30 -8 -26 0 -14C8 -26 44 -30 44 0S8 26 0 14C-8 26 -44 30 -44 0Z", "url(#lit)"), [-18, 12, -6][i])) + print(x + 52, 14, 24, 14, C.brown) + print(x - 76, 14, 24, 14, C.brown) + down(w, h));
label("jar-white", 270, 66, (w, h, x, y) => r(0, 0, w, h, C.navy) + r(0, 10, w, 3, C.lemon) + r(0, h - 13, w, 3, C.lemon) + at(x, y, 0.42, S.lemon) + at(x + 60, y, 0.3, S.lemon) + at(x - 60, y, 0.3, S.lemon));
label("jar-kimchi", 330, 84, (w, h, x, y) => r(0, 0, w, h, C.cream) + stripes(w, h, 22, "#ffe0a8") + r(0, 24, w, 36, C.green) + at(x, y, 0.62, S.chili) + at(x + 66, y, 0.4, S.chili) + at(x - 66, y, 0.4, S.chili));
label("juice-red", 226, 74, (w, h, x, y) => r(0, 0, w, h, C.white) + r(0, 0, w, 30, "#8d1430") + r(0, 32, w, 2, C.mustard) + plate(x, 15, 54, 15, C.white, 3) + many(3, (i) => c(x - 17 + i * 17, 53 - (i % 2) * 5, 11, "#b81c2c") + lit(x - 17 + i * 17, 53 - (i % 2) * 5, 11) + p(`M${x - 17 + i * 17} ${43 - (i % 2) * 5}q3 -8 10 -9`, "none", `stroke="${C.green}" stroke-width="2"`)) + print(x + 42, 40, 22, 9, C.brown) + print(x - 64, 40, 22, 9, C.brown) + down(w, h));
label("juice-green", 226, 74, (w, h, x, y) => r(0, 0, w, h, C.cream) + r(0, 0, w, 27, "#3d7d2c") + r(0, h - 6, w, 6, "#3d7d2c") + plate(x, 14, 54, 13, C.white, 3) + at(x - 12, 51, 0.4, S.pine) + e(x + 16, 54, 14, 10, C.lemon) + lit(x + 16, 54, 14, 10) + e(x + 16, 54, 4, 3, C.cream) + print(x + 42, 36, 22, 9, C.brown) + down(w, h));
label("cup-red", 330, 78, (w, h, x, y) => r(0, 0, w, h, C.white) + r(0, 0, w, 31, C.red) + r(0, 33, w, 2.5, C.mustard) + r(0, h - 9, w, 9, C.red) + plate(x, 16, 62, 15, C.white, 4) + brick(x - 32, 40, 64, 24, 8) + at(x + 14, 50, 0.24, S.shrimp) + at(x - 16, 54, 0.2, S.shrimp, 40) + print(x + 48, 41, 28, 8, C.brown) + print(x - 76, 41, 28, 8, C.brown) + r(x + 100, 0, 30, h, C.red) + r(x - 130, 0, 30, h, C.red) + down(w, h));
label("cup-green", 330, 78, (w, h, x, y) => r(0, 0, w, h, "#1f7a43") + r(0, 0, w, 5, C.lemon) + r(0, h - 5, w, 5, C.lemon) + plate(x, 17, 62, 14, C.cream, 4) + served(x, 50, 0.4, C.red, "#c9762a") + print(x + 48, 22, 28, 15, C.cream) + print(x - 76, 22, 28, 15, C.cream) + down(w, h));
label("tub-red", 420, 100, (w, h, x, y) => r(0, 0, w, h, C.red) + rays(x, y, 60, 24, C.tomato) + r(0, h - 14, w, 14, C.lemon) + at(x, y - 4, 0.84, S.chili.replaceAll(C.red, C.lemon).replaceAll("#ff9b80", C.white)));
label("box-sun", 520, 300, (w, h, x, y) => r(0, 0, w, h, C.lemon) + r(0, 0, x - 100, h, C.orange) + r(x + 100, 0, w, h, C.orange) + p(`M${x - 100} 118Q${x} 78 ${x + 100} 118V${h}H${x - 100}Z`, C.mustard) + plate(x, 58, 164, 56, C.red, 8) + plate(x, 58, 122, 26, C.cream, 4) + p(`M${x - 78} 206C${x - 74} 258 ${x - 40} 276 ${x} 276S${x + 74} 258 ${x + 78} 206Z`, C.blue) + p(`M${x - 78} 206C${x - 74} 258 ${x - 40} 276 ${x} 276S${x + 74} 258 ${x + 78} 206Z`, "url(#lit)") + e(x, 206, 78, 24, "#fdfaf2") + heap(x, 198, 138, 50, 60, (a, b, i) => at(a, b, 1, p("M-11 1C-9 -8 7 -9 11 -2C9 7 -6 9 -11 1Z", ["#d98a2b", "#eab04e", "#c9761f"][i % 3]) + p("M-7 0C-3 -4 4 -4 7 -1", "none", 'stroke="#fbdc92" stroke-width="1.6"'), i * 67)) + print(x + 116, 50, 44, 40, C.cream, 0.5, 2) + print(x - 160, 50, 44, 40, C.cream, 0.5, 2) + r(x + 118, h - 40, 34, 22, C.white) + down(w, h));
label("box-pink", 480, 260, (w, h, x, y) => r(0, 0, w, h, "#e0527c") + r(x + 90, 0, w, h, C.rose) + r(0, 0, x - 90, h, C.rose) + plate(x, 50, 146, 48, C.cream, 8) + r(x - 90, 82, 180, 5, C.lemon) + p(`M${x - 72} 178C${x - 68} 226 ${x - 36} 242 ${x} 242S${x + 68} 226 ${x + 72} 178Z`, C.white) + p(`M${x - 72} 178C${x - 68} 226 ${x - 36} 242 ${x} 242S${x + 68} 226 ${x + 72} 178Z`, "url(#lit)") + e(x, 178, 72, 22, "#fdfaf2") + heap(x, 172, 126, 44, 44, (a, b, i) => c(a, b, 7, "none", `stroke="${["#d98a2b", "#e6a23f", "#c9761f"][i % 3]}" stroke-width="5"`)) + print(x + 104, 40, 40, 34, C.cream, 0.45, 2) + print(x - 146, 40, 40, 34, C.cream, 0.45, 2) + down(w, h));
label("box-blue", 480, 240, (w, h, x, y) => r(0, 0, w, h, C.blue) + r(x + 90, 0, w, h, C.navy) + r(0, 0, x - 90, h, C.navy) + p(`M${x - 90} ${h}V${h * 0.52}L${x + 90} ${h * 0.34}V${h}Z`, C.cream) + many(3, (i) => at(x - 46 + i * 46, h * 0.72 - i * 8, 1, r(-19, -19, 38, 38, C.mustard, 'rx="5"') + many(9, (k) => c(-10 + (k % 3) * 10, -10 + Math.floor(k / 3) * 10, 1.8, C.brown)), 8)) + r(x - 90, 24, 180, 8, C.lemon));
label("box-tea", 314, 165, (w, h, x, y) => r(0, 0, w, h, C.white) + r(0, 0, w, 66, "#2a63a8") + p(`M0 66H${w}V72Q${x} 96 0 72Z`, C.sky) + plate(x, 34, 66, 24, C.white, 4) + p(`M${x - 20} 100h40l-5 44h-30Z`, "#e9eef2") + p(`M${x - 18} 110h36l-4 33h-28Z`, "#fbf6e6") + e(x, 100, 20, 5, C.white) + heap(x + 26, 144, 32, 12, 9, (a, b) => e(a, b, 4.4, 3.6, "#d9b36a") + lit(a, b, 4.4, 3.6)) + print(x + 58, 84, 40, 24, C.navy, 0.45, 1.5) + print(x - 98, 84, 40, 24, C.navy, 0.45, 1.5) + down(w, h));
label("box-pasta", 380, 280, (w, h, x, y) => r(0, 0, w, h, "#14598f") + r(x + 70, 0, w, h, "#0f4672") + r(0, 0, x - 70, h, "#0f4672") + plate(x, 46, 112, 34, C.cream, 6) + r(x - 70, 74, 140, 4, C.red) + r(x - 44, 96, 88, 156, "#f3d27a", 'rx="8"') + many(22, (i) => r(x - 43 + i * 4, 96, 1.6, 156, "#dba63c")) + print(x + 82, 40, 34, 40, C.cream, 0.45, 2) + down(w, h));
label("bag-red", 190, 280, (w, h, x, y) => r(0, 0, w, h, C.red) + p(`M0 ${h * 0.24}L${w} ${h * 0.16}V${h * 0.4}L0 ${h * 0.48}Z`, C.lemon) + p(`M24 ${h * 0.275}L${w - 24} ${h * 0.215}V${h * 0.345}L24 ${h * 0.405}Z`, C.navy) + heap(x, h * 0.72, 140, 96, 26, (a, b, i) => at(a, b, 1, p("M-21 3C-18 -15 10 -19 21 -6C17 12 -8 18 -21 3Z", ["#eebb4e", "#f6cf71", "#e2a637"][i % 3]) + p("M-14 1C-8 -8 8 -10 15 -5", "none", 'stroke="#fff0b8" stroke-width="2.4"'), i * 53)) + print(20, h * 0.9, 60, 3, C.cream) + down(w, h));
label("bag-orange", 190, 280, (w, h, x, y) => r(0, 0, w, h, "#1d4f86") + p(`M0 ${h * 0.2}L${w} ${h * 0.14}V${h * 0.4}L0 ${h * 0.46}Z`, C.orange) + p(`M26 ${h * 0.25}L${w - 26} ${h * 0.2}V${h * 0.32}L26 ${h * 0.38}Z`, C.cream) + heap(x, h * 0.7, 134, 90, 22, (a, b, i) => at(a, b, 1, p("M-18 14L0 -18L19 13Z", ["#e79a2f", "#f2b14a", "#d98420"][i % 3]) + many(4, (k) => c(-7 + k * 5, 8 - (k % 2) * 6, 1.1, "#a33d16")), i * 71)) + down(w, h));
label("bag-green", 205, 130, (w, h, x, y) => r(0, 0, w, h, "#1f7a43") + r(0, 0, w, 7, C.lemon) + r(0, h - 7, w, 7, C.lemon) + p(`M0 14H92L70 ${h - 14}H0Z`, C.cream) + r(16, 26, 52, 22, "#1f7a43") + print(16, 60, 48, 14, C.brown, 0.5, 1.5) + served(140, 58, 0.74, C.navy, "#b9551f") + down(w, h));
label("bag-purple", 205, 130, (w, h, x, y) => r(0, 0, w, h, "#c5261d") + r(0, 0, w, 7, C.navy) + r(0, h - 7, w, 7, C.navy) + p(`M${w} 14H113L135 ${h - 14}H${w}Z`, C.lemon) + r(137, 26, 52, 22, "#c5261d") + print(141, 60, 46, 14, C.brown, 0.5, 1.5) + brick(20, 26, 88, 78, 17) + r(20, 26, 88, 78, "none", 'stroke="#fff2d2" stroke-width="3"') + down(w, h));
label("rice-blue", 300, 390, (w, h, x, y) => r(0, 0, w, h, "#f1ead7") + many(130, (i) => r(0, i * 3, w, 1, "#cfc6ad", 'opacity="0.35"')) + many(100, (i) => r(i * 3, 0, 1, h, "#fff", 'opacity="0.35"')) + r(0, 40, w, 20, C.blue) + r(0, 64, w, 5, C.red) + r(0, h - 60, w, 20, C.blue) + r(0, h - 69, w, 5, C.red) + plate(x, 112, 176, 50, C.blue, 0) + plate(x, 112, 140, 24, "#f1ead7", 0) + stalk(x - 26, 238, 1.15, -8, "#d9a63a", "#3f7f3a") + at(x + 26, 238, 1, `<g transform="scale(-1 1)">${stalk(0, 0, 1.15, -8, "#e4b64c", "#357033")}</g>`));
label("rice-red", 300, 390, (w, h, x, y) => r(0, 0, w, h, "#f4ecd8") + many(130, (i) => r(0, i * 3, w, 1, "#cfc6ad", 'opacity="0.35"')) + many(100, (i) => r(i * 3, 0, 1, h, "#fff", 'opacity="0.35"')) + r(0, 34, 16, h - 68, "#b3231d") + r(w - 16, 34, 16, h - 68, "#b3231d") + r(34, 74, w - 68, 58, "#b3231d") + r(56, 90, w - 112, 26, "#f4ecd8") + e(x, 242, 92, 74, "#c9d9a4") + e(x, 270, 78, 38, "#fffdf4") + heap(x, 258, 128, 58, 90, (a, b, i) => e(a, b, 2.4, 6, i % 3 ? "#fffef8" : "#e2dcc6", `transform="rotate(${i * 61} ${a} ${b})"`)) + stalk(x + 58, 216, 0.6, 14, "#d9a63a", "#3f7f3a") + print(x - 44, 332, 88, 2, "#b3231d", 0.7, 3));
label("flour", 420, 200, (w, h, x, y) => r(0, 0, w, h, C.white) + r(0, h * 0.68, w, h * 0.32, C.red) + r(0, h * 0.64, w, 4, C.navy) + plate(x, h * 0.2, 92, 26, C.red, 5) + stalk(x - 13, h * 0.5, 0.5, -10, "#d9a63a", "#a87a22") + stalk(x + 13, h * 0.5, 0.5, 10, "#e4b64c", "#a87a22") + down(w, h));
label("jug-blue", 160, 160, (w, h, x, y) => r(4, 4, w - 8, h - 8, "#1d4f9e", 'rx="4"') + r(20, 20, w - 40, 38, C.white) + r(32, 31, w - 64, 16, "#1d4f9e") + p(`M4 120q19 -16 38 0t38 0t38 0t38 0V156H4Z`, C.sky) + p(`M4 128q19 -14 38 0t38 0t38 0t38 0V156H4Z`, C.white) + print(24, 72, 112, 10, C.white, 0.6, 1.6));
label("jug-green", 160, 160, (w, h, x, y) => r(4, 4, w - 8, h - 8, C.cream, 'rx="4"') + r(4, 4, w - 8, 58, "#c02a20") + r(26, 20, w - 52, 26, C.cream) + r(4, 65, w - 8, 3, C.mustard) + e(x, 106, 46, 18, C.white) + e(x, 106, 46, 18, "url(#lit)") + e(x, 105, 36, 12, "#3a1508") + e(x - 10, 102, 13, 3.4, "#8a4a26") + print(22, 134, 116, 5, C.brown, 0.55, 1.6));
label("towel", 380, 260, (w, h, x, y) => r(0, 0, w, h, "#f4f2ec") + many(40, (i) => p(`M${i * 20 - 200} 0L${i * 20 + 60} ${h}M${i * 20 + 60} 0L${i * 20 - 200} ${h}`, "none", 'stroke="#e2dfd5" stroke-width="1.6"')) + r(0, 74, w, 112, "#2c6b9c") + r(0, 82, w, 3, C.white) + r(0, 175, w, 3, C.white) + plate(x, 118, 88, 32, C.white, 6) + print(x - 40, 146, 80, 6, C.white, 0.6, 1.8));
label("cookie", 630, 66, (w, h, x, y) => r(0, 0, w, h, "#16356f") + r(0, 5, w, 1.6, C.mustard) + r(0, h - 7, w, 1.6, C.mustard) + plate(x, y, 104, 30, C.cream, 6) + many(2, (k) => many(3, (i) => c(x + (k ? 74 : -118) + i * 22, y + (i % 2) * 8 - 4, 15, "#dba552") + lit(x + (k ? 74 : -118) + i * 22, y + (i % 2) * 8 - 4, 15))) + down(w, h));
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

// The company's featured items: the colors and layout of the packages in its own ads, with blank plates where the names go.
const A = { navy: "#112f70", deep: "#0c1c55", gold: "#d8a736", sky: "#35b2dc", leaf: "#3f8f36", toast: "#d08a35", crumb: "#f3d9a4", ham: "#d9776a" };
const grad = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, k, a = 1]) => `<stop offset="${o}" stop-color="${k}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
const MORE = `<defs>
${grad("tube", [[0, "#fff", 0.55], [0.22, "#fff", 0.28], [0.5, "#fff", 0], [0.8, "#5a1d0a", 0.28], [1, "#3a1006", 0.5]])}
${grad("bread", [[0, "#e9b45c"], [0.5, "#cf8730"], [1, "#a96220"]])}
${grad("skin", [[0, "#5d9b34"], [0.35, "#e0a52a"], [0.72, "#dd5a24"], [1, "#b8301c"]], 0.35, 1)}
${grad("bottleblue", [[0, "#2f9fcf"], [0.3, "#45b3dd"], [0.44, "#cfe9f4"], [0.52, "#f6fbfd"], [0.68, "#f3f8fc"], [0.8, "#6f96cf"], [0.88, "#1d55ae"], [1, "#123f92"]])}
<radialGradient id="dish" cx="0.5" cy="0.4" r="0.6"><stop offset="0.6" stop-color="#fdfcf8"/><stop offset="0.86" stop-color="#e6e4de"/><stop offset="1" stop-color="#b9bcc4"/></radialGradient>
</defs>`;
/** What every navy can shares: the ground, a gold-edged plate, small print, and the seam where the paper laps over itself. */
const navyCan = (w, h, x, plateY, pw, ph) =>
  r(0, 0, w, h, A.navy) + r(0, 0, w, 1.2, "#8fa2d6", 'opacity="0.8"') + r(0, h - 1.2, w, 1.2, "#060f33", 'opacity="0.7"') +
  p(`M${x - pw / 2 + 1.5} ${plateY - ph / 2}H${x + pw / 2 - 1.5}L${x + pw / 2} ${plateY - ph / 2 + 2}L${x + pw / 2 - 1.5} ${plateY + ph / 2}H${x - pw / 2 + 1.5}L${x - pw / 2} ${plateY + ph / 2 - 2}Z`, A.deep, `stroke="${A.gold}" stroke-width="1"`) +
  plate(x, plateY, pw - 9, ph - 5, "#f4f0e4", 1.2) + r(x + w * 0.225, 0, 0.9, h, "#0a1746") + r(x + w * 0.225 + 0.9, 0, 0.7, h, "#4a64b4");
const ribbon = (x, y, k, f, bar = C.lemon) =>
  at(x, y, k, p("M-34 14C-35 -2 -20 -5 -4 -5C12 -5 26 -7 35 -12C34 -3 33 2 28 5C14 11 -8 5 -20 9C-27 11 -30 18 -31 25C-33 22 -34 18 -34 14Z", f) + p("M-34 14C-35 -2 -20 -5 -4 -5C12 -5 26 -7 35 -12L35 -10.4C26 -5.4 12 -3.4 -4 -3.4C-19 -3.4 -32 -0.6 -32.6 16Z", "#fff", 'opacity="0.5"') + p("M-19 0.4C-6 -1.4 10 0 25 -4L24.4 0.4C10 4 -6 2.4 -19 4.4Z", bar));
const dish = (x, y, a, b) => e(x, y + b * 0.14, a * 1.02, b, "#050d30", 'opacity="0.45"') + e(x, y, a, b, "url(#dish)") + e(x, y - b * 0.05, a * 0.76, b * 0.72, "#f1efe9");
const sprig = (x, y, k, seed = 0) => at(x, y, k, many(13, (i) => { const a = i * 2.4 + seed, q = 2 + Math.sqrt(i) * 2.3; return c(Math.cos(a) * q, Math.sin(a) * q * 0.7, 2.6 - (i % 3) * 0.5, ["#2f7a2b", "#4fa03c", "#75bd52"][i % 3]); }));
const link = (x, y, len, t, turn, f = "#d7946f") => at(x, y, 1, r(-len / 2, -t / 2 + 1, len, t, "#3a1408", `rx="${t / 2}" opacity="0.35"`) + r(-len / 2, -t / 2, len, t, f, `rx="${t / 2}"`) + r(-len / 2, -t / 2, len, t, "url(#tube)", `rx="${t / 2}"`) + e(len / 2 - t * 0.28, 0, t * 0.25, t * 0.43, "#f1c3a3") + e(len / 2 - t * 0.28, 0, t * 0.15, t * 0.3, "#e4aa88") + r(-len / 2 + t * 0.4, -t * 0.3, len - t * 1.3, t * 0.13, "#fff", `rx="${t * 0.06}" opacity="0.65"`), turn);
const slices = (x, y, k) => at(x, y, k, many(3, (i) => at(i * 7, i * 1.6, 1, e(0, 0, 6.4, 5.4, "#6f9d2f") + e(0, -0.3, 5.3, 4.4, "#b9cf6b") + many(5, (j) => e(Math.cos(j * 1.256) * 2.6, Math.sin(j * 1.256) * 2.1 - 0.3, 0.8, 0.5, "#e8efb4")))));
const crumbs = (n, w, h, f) => many(n, (i) => c(((i * 37) % 100) / 100 * w - w / 2, ((i * 61) % 100) / 100 * h - h / 2, 0.35 + (i % 3) * 0.2, f[i % f.length], 'opacity="0.7"'));
/** Half a toasted sandwich, cut corner to corner, with the filling showing. */
const sandwich = (x, y, k, turn, fill) => at(x, y, k, p("M-20 9L4 -13L23 7L20 13L-18 15Z", "#7d4312") + p("M-20 7L4 -15L23 5Z", "url(#bread)") + at(3, -2, 1, crumbs(26, 22, 10, ["#8f4c14", "#f6d089"])) + p("M-20 7L23 5L22.6 7.4L-19.6 9.6Z", A.crumb) + p("M-20.4 9.4L23.4 7.2L22.4 11L-19.4 13Z", fill) + p("M-20.4 9.4L23.4 7.2L23.2 8.2L-20.2 10.4Z", "#fff", 'opacity="0.35"') + p("M-19.4 12.8L22.4 10.8L21.8 13.4L-18.8 15.6Z", "#dca455"), turn);
/** What's served on each one, kept near the front of the can. */
const viennas = (x, y, k, f) => at(x, y, k, dish(0, 4, 42, 17) + sprig(-24, -7, 1.25) + sprig(27, 0, 1.2, 2) + sprig(2, 13, 1.1, 1) + link(-13, 1, 30, 9.4, -24, f) + link(14, -3, 30, 9.4, -20, f) + link(-4, 9, 32, 9.8, -22, f) + link(21, 8, 30, 9.6, -26, f));
const front = (w, h) => r(0, 0, w, h, "url(#down)", 'opacity="0.55"');

label("i-treet", 256, 84, (w, h, x) => navyCan(w, h, x, 13, 58, 14) + p(`M${x + 34} 0h13v22l-6.5 -4l-6.5 4Z`, "#c01f22") + r(x + 36.4, 5, 8.2, 8, "#f0c13f", 'opacity="0.9"') + plate(x - 3, 29, 46, 9, "#f8f6ee", 1.6) + dish(x + 4, 66, 37, 12.5) + sandwich(x - 6, 55, 0.84, 4, A.ham) + sandwich(x + 17, 54, 0.8, -7, A.ham) + slices(x + 14, 71, 0.62) + sprig(x - 15, 72, 0.7) + ribbon(x - 6, 42, 0.82, A.sky) + print(x - 46, 28, 9, 11, "#cdd6f2", 0.7, 0.8) + print(x + 66, 14, 26, 24, "#cdd6f2", 0.6, 0.9) + print(x - 92, 14, 26, 24, "#cdd6f2", 0.6, 0.9) + front(w, h));
label("i-premium", 256, 84, (w, h, x) => navyCan(w, h, x, 11, 56, 13) + plate(x, 22, 26, 3, "#f8f6ee", 0.6) + plate(x, 30, 52, 8.4, "#f8f6ee", 1.6) + at(x, 63, 0.92,
  e(0, 13, 34, 9, "#050d30", 'opacity="0.4"') + p("M-31 6C-30 16 -16 20 0 20S30 16 31 6Z", "url(#bread)") + p("M-33 7C-26 13 -22 5 -14 10S-2 6 6 11S20 5 33 8C34 3 28 2 24 2H-26C-32 2 -36 4 -33 7Z", "#4f9a34") + p("M-28 5L-12 11L2 4L16 11L28 4L24 0H-24Z", "#f2b534") + e(0, 0, 29, 8, "#9c3f35") + e(0, -2.4, 29, 8, "#cf7466") + e(0, -2.4, 29, 8, "url(#lit)") + p("M-15 -4C-14 -10 -4 -9 2 -10S16 -8 17 -3S6 1 0 1S-16 1 -15 -4Z", "#c11d1a") + e(-3, -6, 7, 1.5, "#ff9a84", 'opacity="0.8"') + sprig(6, -10, 0.55)) + slices(x + 20, 71, 0.72) + ribbon(x - 1, 42, 0.86, A.sky) + print(x + 64, 14, 28, 24, "#cdd6f2", 0.6, 0.9) + print(x - 92, 14, 28, 24, "#cdd6f2", 0.6, 0.9) + front(w, h));
label("i-potted", 202, 38, (w, h, x) => navyCan(w, h, x, 7, 40, 8.6) + plate(x - 1, 15.4, 32, 4.6, "#f8f6ee", 1) + r(x - 34, 27, 68, 11, "#b97a38") + many(6, (i) => r(x - 34, 28 + i * 1.8, 68, 0.4, "#8d5520", 'opacity="0.6"')) + p(`M${x - 34} 27H${x + 34}V28H${x - 34}Z`, "#e0ac68") + sandwich(x - 8, 28.6, 0.54, 0, "#b9705a") + many(2, (i) => at(x + 15 + i * 9, 31 + i * 1.6, 1, e(0, 0.8, 5.4, 2.9, "#5b2f0f", 'opacity="0.5"') + e(0, 0, 5.4, 2.9, "#e3ae5b") + e(0, -0.6, 4.2, 2, "#bd6b52") + c(0.4, -1.2, 1.1, "#d3351f") + sprig(-1.4, -1.2, 0.16))) + ribbon(x - 3, 20, 0.46, A.sky) + print(x - 36, 12, 7, 8, "#cdd6f2", 0.7, 0.55) + print(x + 52, 6, 22, 12, "#cdd6f2", 0.6, 0.9) + print(x - 74, 6, 22, 12, "#cdd6f2", 0.6, 0.9) + front(w, h));
label("i-stew", 270, 88, (w, h, x) => navyCan(w, h, x, 12, 62, 14) + plate(x, 26.4, 54, 10, "#f8f6ee", 2) + at(x, 64.5, 0.94,
  p("M-37 -3C-37 14 -20 24 0 24S37 14 37 -3Z", "#dedfe3") + p("M-37 -3C-37 14 -20 24 0 24S37 14 37 -3Z", "url(#lit)") + e(0, -3, 37, 13, "#fbfaf6") + e(0, -2, 33, 10.6, "#5b2311") + e(0, -1, 30, 8.8, "#7c3416") + heap(0, -4, 52, 14, 16, (a, b, i) => i % 3 === 0 ? at(a, b, 1, r(-4.6, -3.6, 9.2, 7.2, "#6a2f18", 'rx="2.6"') + r(-4.6, -3.6, 9.2, 7.2, "url(#lit)", 'rx="2.6"'), i * 40) : i % 3 === 1 ? at(a, b, 1, e(0, 0, 4.6, 3.4, "#e2701c") + lit(0, 0, 4.6, 3.4) + e(0, -0.6, 2, 1.2, "#f7a044"), i * 30) : at(a, b, 1, r(-3.8, -3.2, 7.6, 6.4, "#e8c877", 'rx="2"') + r(-3.8, -3.2, 7.6, 6.4, "url(#lit)", 'rx="2"'), i * 25)) + many(12, (i) => e(-24 + ((i * 19) % 48), -6 + ((i * 7) % 9), 1.1, 0.7, "#58a03e")) + many(6, (i) => e(-20 + i * 8, 1 + (i % 2) * 2, 3, 0.5, "#e9a26a", 'opacity="0.6"')) + p("M16 -8L46 -30L49 -26L20 -3Z", "#aab2bd") + p("M17 -7L46.6 -28.6L47.6 -27.4L18 -5Z", "#f5f7fa")) + ribbon(x - 4, 42.5, 0.94, A.sky) + print(x + 68, 16, 30, 28, "#cdd6f2", 0.6, 0.9) + print(x - 98, 16, 30, 28, "#cdd6f2", 0.6, 0.9) + front(w, h));
// The six-packs: one printed film around six cans, wrapping the whole way round.
const pack = (w, h, x, f, meat, bar) => r(0, 0, w, h, A.navy) + r(0, 0, w, h, "url(#down)", 'opacity="0.6"') +
  p(`M${x - 52} 17L${x + 56} 12L${x + 60} 15L${x + 57} 33L${x - 50} 38L${x - 54} 35Z`, A.deep, `stroke="${A.gold}" stroke-width="1.8"`) + p(`M${x - 46} 21.4L${x + 52} 16.8L${x + 50.6} 28.6L${x - 47} 33.2Z`, "#f4f0e4") +
  p(`M${x - 50} 44L${x + 53} 39.4L${x + 51} 52L${x - 51} 57Z`, "#f8f6ee") + at(x + 8, 92, 1.18, viennas(0, 0, 1, meat)) + ribbon(x - 6, 66, 1.62, f, bar) +
  e(x - 66, 62, 17, 9.4, "#f0c13f") + e(x - 66, 62, 15.4, 8, "#c41f1c") + plate(x - 66, 62, 19, 5.4, C.lemon, 1.4) + print(x + 68, 20, 25, 18, "#cdd6f2", 0.75, 1.1) + c(x - 82, 104, 6, "none", 'stroke="#cdd6f2" stroke-width="0.8" opacity="0.7"') + print(x - 86, 101.5, 8, 3, "#cdd6f2", 0.7, 0.9) + many(2, (k) => plate(k ? w - 40 : 40, 44, 54, 14, "#f4f0e4", 2) + print(k ? w - 66 : 14, 62, 52, 14, "#cdd6f2", 0.6, 1.1));
label("i-vienna", 520, 120, (w, h, x) => pack(w, h, x, A.sky, "#d99a78", C.lemon));
label("i-chicken", 520, 120, (w, h, x) => pack(w, h, x, "#eda12c", "#e6bd8c", "#fbe9a0"));

// Juice bottles: a sleeve from shoulder to foot, fruit along the bottom, a checked band under it.
const checkBand = (w, h, y, s, f, g) => r(0, y, w, h - y, g) + many(Math.ceil((h - y) / s), (j) => many(Math.ceil(w / s / 2) + 1, (i) => r((i * 2 + (j % 2)) * s, y + j * s, s, s, f)));
const ticks = (w, y0, y1, f) => many(34, (i) => at(((i * 61) % 100) / 100 * w, y0 + (((i * 37) % 100) / 100) * (y1 - y0), 1, p("M-2 1L0 -1L2 1", "none", `stroke="${f}" stroke-width="0.7" opacity="0.75"`)));
const grape = (x, y, q, f) => c(x, y, q, f) + lit(x, y, q) + e(x - q * 0.32, y - q * 0.38, q * 0.26, q * 0.16, "#fff", 'opacity="0.85"');
const bladed = (x, y, k, turn, f = "#3f9a3c") => at(x, y, k, p("M0 0C-9 -6 -10 -18 0 -30C10 -18 9 -6 0 0Z", f, 'stroke="#fff" stroke-width="0.8"') + p("M0 -1V-26M0 -8L-5 -13M0 -8L5 -13M0 -15L-4.4 -19.6M0 -15L4.4 -19.6", "none", 'stroke="#d7f0b5" stroke-width="0.8"'), turn);
const berry = (x, y, k, turn = 0) => at(x, y, k, p("M0 14C-10 8 -13 -2 -9 -8C-5 -12 5 -12 9 -8C13 -2 10 8 0 14Z", "#d3202c") + p("M0 14C-10 8 -13 -2 -9 -8C-5 -12 5 -12 9 -8C13 -2 10 8 0 14Z", "url(#lit)") + many(14, (i) => e(-6.4 + (i % 4) * 4.2 + (Math.floor(i / 4) % 2) * 1.6, -5 + Math.floor(i / 4) * 4.4, 0.55, 0.9, "#ffd98a")) + many(5, (i) => at(0, -9, 1, p("M0 0C-2.4 -2 -2.4 -6 0 -8C2.4 -6 2.4 -2 0 0Z", "#3f9a3c"), i * 44 - 88)), turn);
const sleeve = (w, h, x, base, dark) => r(0, 0, w, h, base) + r(0, 0, w, 1.4, "#fff", 'opacity="0.5"') + ticks(w, 8, 82, "#fff") + plate(x + 1.6, 24.4, 62, 20, dark, 3) + plate(x, 22, 62, 20, "#fbf8ee", 3) + plate(x, 46, 36, 4, "#fbf8ee", 1);
label("i-punch", 226, 141, (w, h, x) => sleeve(w, h, x, "#7d1f98", "#f0c13f") + many(3, (k) => { const q = x + (k - 1) * 75; return bladed(q - 16, 74, 0.62, -30) + bladed(q + 20, 72, 0.6, 26) + heap(q - 10, 82, 40, 30, 15, (a, b, i) => grape(a, b, 6, ["#b67ad4", "#c795e0", "#a565c8"][i % 3])) + heap(q + 18, 80, 26, 22, 8, (a, b, i) => grape(a, b, 5.6, ["#9c55c2", "#b67ad4"][i % 2])) + c(q + 26, 101, 14, "#f2bd2c") + lit(q + 26, 101, 14) + grape(q - 24, 104, 7.4, "#c3202c") + grape(q - 11, 109, 7.2, "#a9141f") + berry(q + 6, 104, 0.86, 8); }) + checkBand(w, h, 119, 5.6, "#7d1f98", "#f0c13f") + print(x - 14, 124, 28, 3, "#fff", 0.95, 1.6) + print(x + 42, 40, 22, 14, "#fff", 0.6, 1) + print(x - 64, 40, 22, 14, "#fff", 0.6, 1));
const wedge = (x, y, k, turn) => at(x, y, k, p("M-26 -8A27 27 0 0 0 26 -8Z", "#2f7d34") + p("M-24 -8A24.6 24.6 0 0 0 24 -8Z", "#e9f3d2") + p("M-21.6 -8A22 22 0 0 0 21.6 -8Z", "#df2b2c") + p("M-21.6 -8A22 22 0 0 0 21.6 -8L18 -6C8 -2 -8 -2 -18 -6Z", "#ff7a66", 'opacity="0.6"') + many(9, (i) => at(-14 + ((i * 11) % 29), -3 + ((i * 5) % 10), 1, e(0, 0, 1, 1.9, "#1d0f0a") + e(-0.3, -0.6, 0.3, 0.5, "#fff"), (i % 3) * 20 - 20)), turn);
label("i-melon", 226, 141, (w, h, x) => sleeve(w, h, x, "#cf1f1c", "#1d1110") + many(3, (k) => { const q = x + (k - 1) * 75; return e(q, 84, 31, 24, "#2f8238") + many(7, (i) => p(`M${q - 24 + i * 8} ${66 + Math.abs(i - 3) * 2.4}q3.4 9 0 18t0 18`, "none", 'stroke="#14532a" stroke-width="3.2"')) + lit(q, 84, 31, 24) + bladed(q - 30, 92, 0.6, -60) + bladed(q + 32, 90, 0.6, 56) + wedge(q - 17, 98, 0.98, -24) + wedge(q + 20, 97, 0.94, 20) + bladed(q, 116, 0.6, 6); }) + checkBand(w, h, 119, 5.6, "#17120f", "#f6f3ea") + print(x - 14, 124, 28, 3, "#cf1f1c", 0.9, 1.6) + print(x + 42, 40, 22, 14, "#fff", 0.6, 1) + print(x - 64, 40, 22, 14, "#fff", 0.6, 1));
const mango = (x, y, k, flip) => at(x, y, k, `<g transform="scale(${flip} 1)">${p("M-25 6C-26 -15 -8 -27 9 -23C27 -19 31 4 19 18C7 31 -23 28 -25 6Z", "url(#skin)") + p("M-25 6C-26 -15 -8 -27 9 -23C27 -19 31 4 19 18C7 31 -23 28 -25 6Z", "url(#lit)") + e(-9, -8, 8, 4.4, "#fff3b8", 'opacity="0.7" transform="rotate(-36 -9 -8)"')}</g>`);
label("i-mango", 226, 141, (w, h, x) => sleeve(w, h, x, "#efaa17", "#c23a1c") + many(3, (k) => { const q = x + (k - 1) * 75; return bladed(q - 22, 78, 0.8, -46, "#4c9b34") + bladed(q, 74, 0.86, 4, "#5aa83c") + bladed(q + 22, 78, 0.8, 48, "#4c9b34") + mango(q - 15, 95, 0.92, 1) + mango(q + 17, 96, 0.88, -1); }) + checkBand(w, h, 119, 5.6, "#8f86c4", "#f6f3ea") + print(x - 14, 124, 28, 3, "#5b3a12", 0.9, 1.6) + print(x + 42, 40, 22, 14, "#7a3a08", 0.6, 1) + print(x - 64, 40, 22, 14, "#7a3a08", 0.6, 1));
const citrus = (x, y, q) => c(x, y, q, "#e3b21d") + c(x, y, q * 0.92, "#fbf0b4") + many(9, (i) => at(x, y, q / 27, p("M-7 -23C-3 -25 3 -25 7 -23L1.2 -4Q0 -2.6 -1.2 -4Z", "#f3d23f") + p("M-4 -21L-0.8 -8", "none", 'stroke="#fff8d0" stroke-width="1.2" opacity="0.8"'), i * 40)) + c(x, y, q * 0.07, "#fbf0b4") + e(x - q * 0.3, y - q * 0.42, q * 0.34, q * 0.14, "#fff", `opacity="0.4" transform="rotate(-28 ${x - q * 0.3} ${y - q * 0.42})"`);
label("i-lemonade", 214, 184, (w, h, x) => r(0, 0, w, h, "#cf1a42") + many(420, (i) => { const a = (i * 0.61803) % 1, b = (i * 0.41421 + 0.13) % 1; return at(a * w, b * h, 0.5 + (i % 4) * 0.14, p("M0 -9C3 -4 3 3 0 9C-2 3 -2 -4 0 -9Z", i % 3 ? "#f1879b" : "#a90f31", `opacity="${i % 3 ? 0.62 : 0.6}"`), (a - 0.5) * 150 + (b > 0.5 ? 14 : -14)); }) +
  plate(x + 1.4, 49, 60, 24, "#3b1a10", 2.6) + plate(x, 47, 60, 24, "#4d2415", 2.6) + plate(x, 47, 50, 14, "#f6ead2", 2) + r(x - 14, 66, 28, 7, "#d8a736", 'rx="1.6"') + r(x - 11.4, 68, 22.8, 3, "#5a2a12") + many(3, (k) => { const q = x + (k - 1) * 71; return citrus(q - 12, 112, 24) + bladed(q + 22, 104, 0.7, 40) + citrus(q + 19, 134, 19) + berry(q + 18, 104, 1.3, 14) + berry(q - 14, 142, 1.42, -14) + berry(q + 3, 150, 1.1, 10); }) + r(0, 170, w, 14, "#a90f31") + r(0, 170, w, 1, "#f6ead2") + print(x - 26, 173.6, 52, 3, "#f6ead2", 0.9, 1.4) + print(x + 40, 40, 22, 20, "#ffe3e0", 0.6, 1) + print(x - 62, 40, 22, 20, "#ffe3e0", 0.6, 1));
label("i-cleaner", 232, 195, (w, h, x) => r(0, 0, w, h, "url(#bottleblue)") + many(20, (i) => p(`M${x + Math.cos(i * 0.36 + 3.3) * 24} ${86 + Math.sin(i * 0.36 + 3.3) * 10}L${x + Math.cos(i * 0.36 + 3.3) * 52} ${86 + Math.sin(i * 0.36 + 3.3) * 24}`, "none", 'stroke="#fff" stroke-width="1.6" opacity="0.4"')) +
  r(x - 37, 66, 74, 27, "#c5202b", 'rx="4"') + r(x - 35, 68, 70, 23, "#fff", 'rx="3"') + r(x - 33.4, 69.6, 66.8, 19.8, "#134a9e", 'rx="2.4"') + plate(x, 79.5, 50, 9, "#f5f8fc", 1.2) + r(x - 19, 100, 38, 2.4, "#2b4d8e") + r(x - 14, 105.4, 28, 5.6, "#134a9e") + r(x - 27, 114.6, 54, 3.2, "#c5202b") + r(x - 31, 122, 62, 0.7, "#8fa7cd") + print(x - 30, 125, 17, 3, "#2b4d8e", 0.8, 1.1) + print(x - 8, 125, 17, 3, "#2b4d8e", 0.8, 1.1) + r(x + 13, 124, 18, 7.6, "#134a9e", 'rx="1"') + print(x + 15, 126, 13, 2, "#fff", 0.95, 1.2) + many(2, (i) => at(x + 32 + i * 4.6, 126 + i * 2.6, 0.11, S.drop.replace(/#ffffff/g, "#5fb7e6"))) +
  print(x - 32, 156, 29, 7, "#e8f0fb", 0.85, 1.2) + print(x + 4, 156, 27, 7, "#e8f0fb", 0.85, 1.2) + r(x - 32, 160.6, 18, 2.6, "#fff") + r(x - 18, 180, 36, 2.6, "#fff", 'opacity="0.9"') + r(0, 189, w, 6, "#f4f7fa") + many(2, (k) => print(k ? w - 52 : 18, 96, 34, 26, "#2b4d8e", 0.45, 1.2)));

const dir = process.argv[2];
fs.mkdirSync(dir, { recursive: true });
const names = Object.keys(L);
const file = fs.openSync(path.join(dir, "labels.bin"), "w");
for (const id of names) {
  const { w, h, body } = L[id];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${DEFS}${MORE}${body}</svg>`;
  // everything that isn't a featured item steps back: 15% less color
  const saturation = id.startsWith("i-") ? 1 : 0.85;
  fs.writeSync(file, await sharp(Buffer.from(svg)).resize(SIZE, SIZE, { fit: "fill" }).modulate({ saturation }).ensureAlpha().raw().toBuffer());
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
