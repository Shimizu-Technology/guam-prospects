/** Their clear bag with its red and blue stripes, and the crumbs that fill it. */
import { facing, mix, project, rnd, span, type Pt, type View, type Ctx } from "./solid";

const DISPLAY = '"Besley Variable", Rockwell, serif';

/* ---------- Crumbs ---------- */
const GRAIN = ["#b8762f", "#d79a4c", "#eec07a", "#fbe2ae"];
/** Loose crumbs over an area, back ones first. */
function grains(c: Ctx, k: number, n: number, seed: number, where: (a: number, b: number) => Pt | null, size = 1) {
  const paths = GRAIN.map(() => new Path2D());
  for (let i = 0; i < n; i++) {
    const at = where(rnd(seed + i * 3.1), rnd(seed + i * 5.7 + 9)); if (!at) continue;
    const r = k * (0.011 + rnd(seed + i * 2.3) ** 2 * 0.024) * size, a0 = rnd(seed + i) * 6;
    const path = paths[Math.floor(rnd(seed + i * 7.9) * 4)]!;
    for (let j = 0; j < 5; j++) { const a = a0 + j * 1.256, q = r * (0.7 + rnd(seed + i + j * 13) * 0.5); const x = at[0] + Math.cos(a) * q, y = at[1] + Math.sin(a) * q * 0.85; if (j) path.lineTo(x, y); else path.moveTo(x, y); }
    path.closePath();
  }
  paths.forEach((path, i) => { c.fillStyle = GRAIN[i]!; c.fill(path); });
}
export function mound(c: Ctx, v: View, x: number, z: number, w: number, h: number, seed: number, grow: number, shade: string) {
  if (grow <= 0) return;
  const [X, Y] = project(v, facing(x, 0, z));
  const W = w * v.k * Math.sqrt(grow), Hh = h * v.k * grow;
  c.beginPath(); c.ellipse(X - W * 0.16, Y + W * 0.05, W * 1.1, W * 0.24, 0, 0, 7); c.fillStyle = shade; c.fill();
  c.beginPath(); c.moveTo(X - W, Y + W * 0.04);
  c.bezierCurveTo(X - W * 0.6, Y - Hh * 0.35, X - W * 0.32, Y - Hh, X + W * 0.02, Y - Hh); c.bezierCurveTo(X + W * 0.34, Y - Hh, X + W * 0.55, Y - Hh * 0.3, X + W, Y + W * 0.04);
  c.bezierCurveTo(X + W * 0.6, Y + W * 0.24, X - W * 0.6, Y + W * 0.24, X - W, Y + W * 0.04); c.fillStyle = "#cf8f42"; c.fill();
  grains(c, v.k, Math.round(900 * w), seed, (a, b) => {
    const u = (a * 2 - 1) * 1.02, top = Math.exp(-u * u * 3.2) * Hh * 1.02, foot = Math.sqrt(Math.max(0, 1 - u * u)) * W * 0.17;
    return [X + u * W, Y - top + b * (top + foot)];
  }, 0.85);
  grains(c, v.k, 26, seed + 50, (a, b) => [X + (a * 2 - 1) * W * 1.45, Y + (b - 0.25) * W * 0.42], 0.9);
}

/* ---------- Their clear bag, with the two stripes ---------- */
export function bagPath(v: View, open: number): Path2D {
  const [X, Y] = project(v, facing(0, 0, 0)), k = v.k, g = 1 - open;
  const P = (x: number, y: number): Pt => [X + x * k, Y - y * k];
  const path = new Path2D();
  const neck = mix(0.8, 0.13, g), nh = mix(1.95, 1.78, g), top = mix(0.86, 0.5, g), th = 2.24;
  const m = (a: Pt) => path.moveTo(...a), q = (a: Pt, b: Pt, d: Pt) => path.bezierCurveTo(...a, ...b, ...d);
  m(P(-0.8, -0.1));
  q(P(-0.95, -0.1), P(-0.98, 0.06), P(-0.98, 0.3));
  q(P(-1.0, 0.75), P(mix(-0.94, -0.96, g), 1.1), P(mix(-0.9, -0.66, g), mix(1.4, 1.36, g)));
  q(P(mix(-0.88, -0.42, g), 1.56), P(mix(-0.84, -0.17, g), nh - 0.12), P(-neck, nh));
  q(P(mix(-0.82, -0.2, g), nh + 0.1), P(-top * 1.02, th - 0.16), P(-top, th));
  // The gathered top, scalloped.
  for (let i = 0; i < 5; i++) { const a = -top + (i * top * 2) / 5, b = a + (top * 2) / 5; q(P(a + 0.03, th + 0.07 * (i % 2 ? 0.4 : 1)), P(b - 0.05, th + 0.08 * (i % 2 ? 1 : 0.4)), P(b, th - (i === 4 ? 0 : 0.015))); }
  q(P(top * 1.02, th - 0.16), P(mix(0.82, 0.2, g), nh + 0.1), P(neck, nh));
  q(P(mix(0.84, 0.17, g), nh - 0.12), P(mix(0.88, 0.42, g), 1.56), P(mix(0.9, 0.66, g), mix(1.4, 1.36, g)));
  q(P(mix(0.94, 0.96, g), 1.1), P(1.0, 0.75), P(0.98, 0.3));
  q(P(0.98, 0.06), P(0.95, -0.1), P(0.8, -0.1));
  q(P(0.4, -0.15), P(-0.4, -0.15), P(-0.8, -0.1));
  path.closePath();
  return path;
}
export function bagBack(c: Ctx, v: View, open: number, on: number, shade: string) {
  const [X, Y] = project(v, facing(0, 0, 0)), k = v.k;
  c.globalAlpha = on;
  c.beginPath(); c.ellipse(X - k * 0.3, Y + k * 0.05, k * 1.22, k * 0.24, -0.03, 0, 7); c.fillStyle = shade; c.fill();
  c.fillStyle = "#fdf6e8"; c.globalAlpha = on * 0.62; c.fill(bagPath(v, open));
  c.globalAlpha = 1;
}
export function bagFront(c: Ctx, v: View, open: number, on: number, p: number) {
  const [X, Y] = project(v, facing(0, 0, 0)), k = v.k, path = bagPath(v, open);
  const P = (x: number, y: number): Pt => [X + x * k, Y - y * k];
  const curve = (...a: [Pt, Pt, Pt, Pt]) => { c.beginPath(); c.moveTo(...P(...a[0])); c.bezierCurveTo(...P(...a[1]), ...P(...a[2]), ...P(...a[3])); };
  c.save(); c.globalAlpha = on; c.clip(path);
  // Shade down the left, light down the right.
  c.fillStyle = "#6a3c17"; c.globalAlpha = on * 0.13; c.fillRect(X - k * 1.1, Y - k * 2.4, k * 0.3, k * 2.6);
  c.globalAlpha = on * 0.1; c.fillStyle = "#fff"; c.fillRect(X - k * 1.1, Y - k * 2.4, k * 2.2, k * 2.7);
  // The stripes, red over blue, run round the bag.
  c.lineCap = "butt"; c.globalAlpha = on;
  const wave = (y: number, color: string) => { c.beginPath(); c.moveTo(...P(-1.1, y + 0.03)); c.bezierCurveTo(...P(-0.62, y - 0.13), ...P(-0.3, y - 0.12), ...P(0, y)); c.bezierCurveTo(...P(0.3, y + 0.12), ...P(0.62, y + 0.1), ...P(1.1, y - 0.03)); c.strokeStyle = color; c.lineWidth = k * 0.085; c.stroke(); };
  wave(0.35, "#c23f3f"); wave(0.2, "#3f58a6");
  // Folds running down from the tie.
  const g = 1 - open;
  c.strokeStyle = "#fff"; c.lineCap = "round"; c.globalAlpha = on * 0.75 * g; c.lineWidth = k * 0.022;
  curve([-0.06, 1.72], [-0.14, 1.55], [-0.36, 1.42], [-0.5, 1.28]); c.stroke();
  curve([0.05, 1.72], [0.12, 1.55], [0.3, 1.45], [0.44, 1.34]); c.stroke();
  curve([0, 1.72], [0, 1.6], [-0.06, 1.5], [-0.1, 1.4]); c.stroke();
  c.globalAlpha = on * 0.3 * g; c.strokeStyle = "#7a5a3c"; c.lineWidth = k * 0.014;
  curve([-0.03, 1.72], [-0.09, 1.55], [-0.24, 1.42], [-0.32, 1.3]); c.stroke();
  curve([0.02, 1.72], [0.05, 1.58], [0.16, 1.48], [0.22, 1.38]); c.stroke();
  curve([-0.07, 1.86], [-0.12, 2.0], [-0.28, 2.1], [-0.3, 2.2]); c.stroke(); curve([0.05, 1.86], [0.08, 2.0], [0.2, 2.1], [0.24, 2.22]); c.stroke();
  // Long highlights.
  c.strokeStyle = "#fff"; c.globalAlpha = on * 0.8; c.lineWidth = k * 0.045;
  curve([0.84, 0.62], [0.86, 0.85], [0.8, 1.05], [0.72, 1.18]); c.stroke();
  c.lineWidth = k * 0.026; curve([-0.89, 0.55], [-0.9, 0.8], [-0.84, 1.0], [-0.78, 1.12]); c.stroke();
  c.lineWidth = k * 0.03; curve([0.88, 0.04], [0.905, 0.1], [0.91, 0.16], [0.91, 0.2]); c.stroke();
  c.restore();
  c.save(); c.globalAlpha = on * 0.42; c.strokeStyle = "#8a5a32"; c.lineWidth = Math.max(1, k * 0.011); c.stroke(path); c.restore();
  // The tie.
  c.save(); c.globalAlpha = on * span(g, 0.6, 1); c.fillStyle = "#b54545";
  c.beginPath(); c.roundRect(...P(-0.17, 1.85), k * 0.34, k * 0.13, k * 0.04); c.fill(); c.fillStyle = "#8f3131"; c.beginPath(); c.roundRect(...P(-0.17, 1.775), k * 0.34, k * 0.055, k * 0.027); c.fill();
  c.restore();
  // The label: the product's name, set in type.
  c.save(); c.globalAlpha = on * span(g, 0.4, 1); c.fillStyle = "#fffaf0"; c.beginPath(); c.roundRect(...P(-0.72, 1.13), k * 1.44, k * 0.55, k * 0.04); c.fill();
  c.textAlign = "center"; c.textBaseline = "alphabetic";
  // One name is gone before the other comes in.
  for (const [name, a] of [["Croutons", 1 - span(p, 3.3, 3.44)], ["Bread Crumbs", span(p, 3.46, 3.6)]] as const) if (a > 0) {
    c.globalAlpha = on * span(g, 0.4, 1) * a; c.fillStyle = "#a23636"; c.font = `800 ${k * (name === "Croutons" ? 0.24 : 0.152)}px ${DISPLAY}`; c.fillText(name, ...P(0, name === "Croutons" ? 0.82 : 0.835));
  }
  c.globalAlpha = on * span(g, 0.4, 1); c.fillStyle = "#2f180b"; c.font = `600 ${k * 0.09}px "Libre Franklin Variable", sans-serif`; c.fillText("16 oz", ...P(0, 0.68));
  c.restore();
}
export function fill(c: Ctx, v: View, p: number) {
  const g = span(p, 3.1, 3.85); if (g <= 0) return;
  const [X, Y] = project(v, facing(0, 0, 0)), k = v.k, top = 0.98 * g;
  c.save(); c.clip(bagPath(v, 0));
  c.beginPath(); c.moveTo(X - k * 1.1, Y + k * 0.2); 
  for (let i = 0; i <= 24; i++) { const u = i / 12 - 1; c.lineTo(X + u * k, Y - k * (top + 0.07 * Math.cos(u * 3) + 0.018 * Math.sin(i * 2.7))); }
  c.lineTo(X + k * 1.1, Y + k * 0.2); c.fillStyle = "#cf8f42"; c.fill();
  grains(c, k, Math.round(1500 * g), 77, (a, b) => { const u = a * 2 - 1; return [X + u * k, Y + k * 0.13 - b * k * (top + 0.15 + 0.07 * Math.cos(u * 3))]; });
  c.restore();
}
