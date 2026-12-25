#!/usr/bin/env node
/**
 * Draws the cuts. Each one is modeled as a solid, lit, and then cut into engraved lines that
 * follow its own surface: thick where light lands, gone where it doesn't. The result is plain
 * SVG paths, so it stays sharp at any size. No generated picture is involved. The tomahawk takes
 * its outline and marbling from a public domain photo (see photo.mjs).
 *
 *   node src/sites/triple-j-five-star/tools/engrave.mjs            every drawing
 *   node src/sites/triple-j-five-star/tools/engrave.mjs brisket    one drawing
 *   SCALE=0.5 OUT=/tmp node ...                                     quick proof
 *   REFS=<folder> node ...                                          where the reference photos are
 */
import fs from "node:fs";
import path from "node:path";
import { SCENES } from "./scenes.mjs";
import { clamp, dot, norm, sub, add, mul, cross, smoothstep } from "./math.mjs";

const only = process.argv.slice(2);
const SCALE = Number(process.env.SCALE ?? 1);
const OUT = process.env.OUT ?? path.resolve(import.meta.dirname, "../art");

function render(scene) {
  const W = Math.round(scene.width * SCALE);
  const H = Math.round(scene.height * SCALE);
  const { eye, target, zoom } = scene.camera;
  const forward = norm(sub(target, eye));
  const right = norm(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const roll = scene.camera.roll ?? 0;
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const light = norm(scene.light ?? [-0.55, 0.95, 0.5]);
  const n = W * H;
  const mat = new Int8Array(n).fill(-1);
  const phi = new Float32Array(n);
  const ink = new Float32Array(n);
  const shine = new Float32Array(n);
  const map = scene.map;
  const dist = (p) => map(p);

  for (let py = 0; py < H; py += 1) {
    for (let px = 0; px < W; px += 1) {
      const sx = (px + 0.5 - W / 2) / W / zoom;
      const sy = -(py + 0.5 - H / 2) / W / zoom;
      const vx = sx * cr - sy * sr;
      const vy = sx * sr + sy * cr;
      const dir = norm(add(forward, add(mul(right, vx), mul(up, vy))));
      let t = scene.near ?? 4;
      let hit = false;
      for (let i = 0; i < 110; i += 1) {
        const d = dist(add(eye, mul(dir, t)));
        if (d < 0.0012) {
          hit = true;
          break;
        }
        t += d * (scene.step ?? 0.7);
        if (t > (scene.far ?? 14)) break;
      }
      if (!hit) continue;
      const p = add(eye, mul(dir, t));
      const e = scene.soft ?? 0.004;
      const nrm = norm([
        dist([p[0] + e, p[1], p[2]]) - dist([p[0] - e, p[1], p[2]]),
        dist([p[0], p[1] + e, p[2]]) - dist([p[0], p[1] - e, p[2]]),
        dist([p[0], p[1], p[2] + e]) - dist([p[0], p[1], p[2] - e]),
      ]);
      let ao = 0;
      for (const [h, w] of [[0.04, 1.2], [0.12, 1], [0.3, 0.7]]) ao += (w * Math.max(0, h - dist(add(p, mul(nrm, h))))) / h;
      ao = clamp(1 - ao * 0.34, 0, 1);
      // One soft shadow ray.
      let shade = 1;
      for (let i = 0, s = 0.05; i < 18 && s < 2.4; i += 1) {
        const d = dist(add(add(p, mul(nrm, 0.01)), mul(light, s)));
        shade = Math.min(shade, clamp(0.5 + (5 * d) / s, 0, 1));
        if (shade <= 0.02) break;
        s += clamp(d, 0.04, 0.3);
      }
      const surface = scene.surface(p, nrm);
      const lambert = Math.max(0, dot(nrm, light));
      const sky = 0.5 + 0.5 * nrm[1];
      const half = norm(sub(light, dir));
      const spec = Math.pow(Math.max(0, dot(nrm, half)), surface.gloss ?? 24) * shade;
      const rim = Math.pow(1 - Math.max(0, -dot(nrm, dir)), 3);
      let lit = lambert * shade * 0.92 + sky * ao * 0.34 + rim * 0.14 * ao;
      lit = clamp(lit * surface.tone * (0.55 + 0.45 * ao), 0, 1.2);
      const k = py * W + px;
      mat[k] = surface.mat;
      phi[k] = surface.phi / (scene.pitch ?? 1);
      const gain = scene.gain ?? 1;
      // Flat surfaces (rice, egg, china) are one clean shape with a hard shadow, and no lines.
      if (surface.flat !== undefined) phi[k] = 0.5;
      ink[k] = surface.flat !== undefined ? clamp((lit - surface.flat) * 5, -1, 1.4) : surface.solid ? 1.4 : smoothstep(0.02, 1.3, lit * gain) * (scene.peak?.[surface.mat] ?? 1.02) - 0.03;
      shine[k] = spec * (surface.wet ?? 0.5);
    }
  }
  return { W, H, mat, phi, ink, shine };
}

/** Closed outlines of a field's zero level, by marching squares. */
function outlines(field, W, H) {
  const w = W + 1;
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : field[y * W + x]);
  const starts = new Map();
  const edge = (x, y, vertical) => (y + 1) * (w + 1) * 2 + (x + 1) * 2 + (vertical ? 1 : 0);
  const point = new Map();
  const cross1 = (x, y, vertical, a, b) => {
    const id = edge(x, y, vertical);
    if (!point.has(id)) {
      const f = a / (a - b);
      point.set(id, vertical ? [x, y + f] : [x + f, y]);
    }
    return id;
  };
  const link = (from, to) => starts.set(from, to);
  for (let y = -1; y < H; y += 1) {
    for (let x = -1; x < W; x += 1) {
      const a = at(x, y);
      const b = at(x + 1, y);
      const c = at(x + 1, y + 1);
      const d = at(x, y + 1);
      const code = (a > 0 ? 8 : 0) | (b > 0 ? 4 : 0) | (c > 0 ? 2 : 0) | (d > 0 ? 1 : 0);
      if (code === 0 || code === 15) continue;
      const T = () => cross1(x, y, false, a, b);
      const R = () => cross1(x + 1, y, true, b, c);
      const B = () => cross1(x, y + 1, false, d, c);
      const L = () => cross1(x, y, true, a, d);
      switch (code) {
        case 1: link(L(), B()); break;
        case 2: link(B(), R()); break;
        case 3: link(L(), R()); break;
        case 4: link(R(), T()); break;
        case 5: link(L(), T()); link(R(), B()); break;
        case 6: link(B(), T()); break;
        case 7: link(L(), T()); break;
        case 8: link(T(), L()); break;
        case 9: link(T(), B()); break;
        case 10: link(T(), R()); link(B(), L()); break;
        case 11: link(T(), R()); break;
        case 12: link(R(), L()); break;
        case 13: link(R(), B()); break;
        case 14: link(B(), L()); break;
      }
    }
  }
  const loops = [];
  while (starts.size > 0) {
    const [first] = starts.keys();
    const loop = [];
    let id = first;
    while (starts.has(id)) {
      loop.push(point.get(id));
      const next = starts.get(id);
      starts.delete(id);
      id = next;
    }
    if (loop.length > 3) loops.push(loop);
  }
  return loops;
}

function simplify(points, tolerance) {
  const keep = new Uint8Array(points.length);
  const last = points.length - 1;
  keep[0] = 1;
  keep[last] = 1;
  const stack = [[0, last]];
  while (stack.length > 0) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a];
    const [bx, by] = points[b];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    let worst = 0;
    let index = -1;
    for (let i = a + 1; i < b; i += 1) {
      const [x, y] = points[i];
      const d = len < 1e-6 ? Math.hypot(x - ax, y - ay) : Math.abs(dy * (x - ax) - dx * (y - ay)) / len;
      if (d > worst) {
        worst = d;
        index = i;
      }
    }
    if (worst > tolerance) {
      keep[index] = 1;
      stack.push([a, index], [index, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

function area(points) {
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum / 2);
}

/** Whole numbers, relative: a third of the size of plain coordinates. */
function toPath(loops, unit, tolerance, smallest) {
  let d = "";
  for (const loop of loops) {
    if (area(loop) < smallest) continue;
    // Start on a far corner so the closing join is never simplified into a flat spot.
    const half = Math.floor(loop.length / 2);
    const pts = [...simplify(loop.slice(0, half + 1), tolerance), ...simplify([...loop.slice(half), loop[0]], tolerance).slice(1, -1)];
    if (pts.length < 3) continue;
    let [px, py] = [Math.round(pts[0][0] * unit), Math.round(pts[0][1] * unit)];
    d += `M${px} ${py}l`;
    let first = true;
    for (const [x, y] of pts.slice(1)) {
      const nx = Math.round(x * unit);
      const ny = Math.round(y * unit);
      const dx = nx - px;
      const dy = ny - py;
      if (dx === 0 && dy === 0) continue;
      d += `${first || dx < 0 ? "" : " "}${dx}${dy < 0 ? "" : " "}${dy}`;
      first = false;
      px = nx;
      py = ny;
    }
    d += "z";
  }
  return d;
}

function blur(field, W, H) {
  const out = new Float32Array(field.length);
  for (let y = 0; y < H; y += 1)
    for (let x = 0; x < W; x += 1) {
      let sum = 0;
      let weight = 0;
      for (let j = -1; j <= 1; j += 1)
        for (let i = -1; i <= 1; i += 1) {
          const xx = x + i;
          const yy = y + j;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const w = (2 - Math.abs(i)) * (2 - Math.abs(j));
          sum += w * field[yy * W + xx];
          weight += w;
        }
      out[y * W + x] = sum / weight;
    }
  return out;
}

function draw(name, scene) {
  const started = Date.now();
  const { W, H, mat, phi, ink, shine } = render(scene);
  const n = W * H;
  const unit = (scene.unit ?? 1) / SCALE;
  const tolerance = scene.tolerance ?? 0.8;
  let body = "";
  const solidAll = new Float32Array(n);
  for (let i = 0; i < n; i += 1) solidAll[i] = mat[i] >= 0 ? 1 : 0;
  const everything = blur(solidAll, W, H);

  scene.inks.forEach((colors, m) => {
    const mask = new Float32Array(n);
    let used = false;
    for (let i = 0; i < n; i += 1) if (mat[i] === m) { mask[i] = 1; used = true; }
    if (!used) return;
    const soft = blur(mask, W, H);
    const flat = new Float32Array(n);
    for (let i = 0; i < n; i += 1) flat[i] = (soft[i] - 0.42) * 4;
    body += `<path fill="${colors[0]}" d="${toPath(outlines(flat, W, H), unit, tolerance, scene.speck ?? 8)}"/>`;
  });
  scene.inks.forEach((colors, m) => {
    const lines = new Float32Array(n).fill(-1);
    const glints = new Float32Array(n).fill(-1);
    const mask = new Float32Array(n);
    let used = false;
    for (let i = 0; i < n; i += 1) if (mat[i] === m) { mask[i] = 1; used = true; }
    if (!used) return;
    const soft = blur(mask, W, H);
    for (let i = 0; i < n; i += 1) {
      if (soft[i] <= 0.01) continue;
      const inside = Math.min((soft[i] - 0.5) * 4, (everything[i] - 0.6) * 4);
      const f = phi[i] - Math.floor(phi[i]);
      const d = Math.abs(f - 0.5) * 2;
      lines[i] = Math.min(ink[i] - d, inside);
      glints[i] = Math.min((shine[i] - 0.34) * 3 - d * 0.9, inside);
    }
    body += `<path fill="${colors[1]}" d="${toPath(outlines(lines, W, H), unit, tolerance, scene.smallest ?? 8)}"/>`;
    if (colors[2]) {
      const d = toPath(outlines(glints, W, H), unit, tolerance, scene.glint ?? 8);
      if (d) body += `<path fill="${colors[2]}" d="${d}"/>`;
    }
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(W * unit)} ${Math.round(H * unit)}">${body}</svg>\n`;
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `${name}.svg`), svg);
  console.log(`${name}: ${Math.round(svg.length / 1024)} KB in ${Math.round((Date.now() - started) / 1000)}s`);
}

for (const [name, scene] of Object.entries(SCENES)) if (only.length === 0 || only.includes(name)) draw(name, scene);
