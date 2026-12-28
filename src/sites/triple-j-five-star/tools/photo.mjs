import path from "node:path";
import sharp from "sharp";
import { clamp } from "./math.mjs";

/**
 * Public domain reference photos stay out of the repo, so point REFS at the folder that holds them.
 * Only the outline and the pattern of fat and lean are taken from a photo. Shape, light and line are ours.
 */
const REFS = process.env.REFS ?? "references";

/** Signed distance to a closed outline, negative inside. */
export function outlineDistance(points) {
  return (x, y) => {
    let best = Infinity;
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
      const [ax, ay] = points[j];
      const [bx, by] = points[i];
      const ex = bx - ax;
      const ey = by - ay;
      const t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1);
      best = Math.min(best, (x - ax - ex * t) ** 2 + (y - ay - ey * t) ** 2);
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    }
    return Math.sqrt(best) * (inside ? -1 : 1);
  };
}

/** A closed curve through a few points. */
export function rounded(points, steps = 6) {
  const out = [];
  const n = points.length;
  for (let i = 0; i < n; i += 1) {
    const [p0, p1, p2, p3] = [points[(i + n - 1) % n], points[i], points[(i + 1) % n], points[(i + 2) % n]];
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t)));
    }
  }
  return out;
}

/** A field sampled once onto a grid, then read back smoothly. */
export function grid(size, reach, fn) {
  const data = new Float32Array(size * size);
  for (let j = 0; j < size; j += 1) for (let i = 0; i < size; i += 1) data[j * size + i] = fn(((i + 0.5) / size) * 2 * reach - reach, ((j + 0.5) / size) * 2 * reach - reach);
  return (x, y) => {
    const fx = clamp(((x + reach) / (2 * reach)) * size - 0.5, 0, size - 1.001);
    const fy = clamp(((y + reach) / (2 * reach)) * size - 0.5, 0, size - 1.001);
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const a = fx - i;
    const b = fy - j;
    const k = j * size + i;
    return (data[k] * (1 - a) + data[k + 1] * a) * (1 - b) + (data[k + size] * (1 - a) + data[k + size + 1] * a) * b;
  };
}

/**
 * The face of a steak: `edge` is the distance to its outline, `fat` runs from 0 (lean) to 1.
 * `turn` maps a point on the drawn face to a pixel in the photo.
 */
export async function steakFace({ file, outline, turn, scale, lean, white, blur = 1.4, reach = 1.5 }) {
  const { data, info } = await sharp(path.join(REFS, file)).blur(blur).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const distance = outlineDistance(rounded(outline, 3));
  const at = (x, y, c) => data[(clamp(Math.round(y), 0, info.height - 1) * info.width + clamp(Math.round(x), 0, info.width - 1)) * 3 + c];
  const pixel = (u, v) => turn(u * scale, v * scale);
  return {
    edge: grid(420, reach, (u, v) => distance(...pixel(u, v)) / scale),
    fat: grid(1100, reach, (u, v) => {
      const [x, y] = pixel(u, v);
      if (at(x, y, 2) > at(x, y, 0) + 8) return 1;
      return clamp((at(x, y, 1) - lean) / (white - lean), 0, 1);
    }),
  };
}

/** The marbling inside one muscle, from a round patch of a photo. 0 is lean, 1 is fat. */
export async function marbling({ file, middle, radius, lean, white, blur = 1 }) {
  const { data, info } = await sharp(path.join(REFS, file)).blur(blur).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const green = (x, y) => data[(clamp(Math.round(y), 0, info.height - 1) * info.width + clamp(Math.round(x), 0, info.width - 1)) * 3 + 1];
  return grid(700, 1.2, (u, v) => clamp((green(middle[0] + u * radius, middle[1] + v * radius) - lean) / (white - lean), 0, 1));
}

export const RIBEYE = {
  file: "ribeye.jpg",
  lean: 40,
  white: 235,
  outline: [
    [540, 108], [620, 76], [700, 52], [780, 42], [850, 45], [893, 66], [918, 100], [936, 150], [950, 210], [963, 260], [976, 310], [988, 370], [1001, 430], [1020, 490], [1038, 545],
    [1058, 600], [1072, 655], [1106, 702], [1142, 755], [1163, 810], [1178, 870], [1196, 930], [1210, 1000], [1219, 1070], [1213, 1150], [1198, 1220], [1172, 1290], [1142, 1370], [1116, 1440],
    [1086, 1500], [1030, 1556], [960, 1606], [880, 1640], [800, 1640], [700, 1620], [600, 1595], [530, 1570], [470, 1540], [420, 1500], [360, 1435], [300, 1366], [232, 1305], [182, 1246],
    [133, 1176], [88, 1106], [60, 1050], [62, 990], [83, 930], [103, 880], [143, 830], [190, 760], [204, 710], [196, 650], [204, 560], [218, 470], [238, 390], [268, 310], [303, 250], [348, 192], [423, 140],
  ],
};

export const STRIP = {
  file: "strip-loin.png",
  lean: 75,
  white: 205,
  outline: [
    [52, 330], [95, 303], [160, 293], [240, 290], [320, 290], [400, 294], [470, 308], [540, 330], [610, 360], [680, 386], [745, 404], [768, 412], [764, 450], [754, 500], [752, 536], [715, 526], [660, 530], [600, 540],
    [540, 545], [490, 553], [400, 555], [320, 556], [250, 562], [215, 548], [180, 522], [140, 520], [100, 520], [80, 505], [55, 480], [40, 445], [42, 410], [62, 385], [50, 360],
  ],
};
