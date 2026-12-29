import { INK, MID } from "./art/ink";
import { SHIP } from "./art/Ship";

/**
 * The ship is thousands of engraved lines. Moved as a drawing, a phone has to engrave it again as each part comes into
 * view, and that's what stuttered. So it's drawn once, just after the page opens, into pictures exactly as sharp as the
 * screen. From then on the pictures only slide.
 */
const WIDE = 2048;
/** Four bytes each. Phones come nowhere near it; very large windows are drawn a little softer. */
const MOST = 16_000_000;

const frame = () => new Promise<void>((done) => requestAnimationFrame(() => done()));

/** What the page's stylesheet does to the drawing on short screens. */
function ledges(svg: Element): string {
  const one = svg.querySelector(".qd-ledge");
  const to = one ? getComputedStyle(one).transform : "none";
  return to === "none"
    ? ""
    : `<style>.qd-ledge{transform-box:fill-box;transform-origin:50% 0;transform:${to}}.qd-ledge[data-deck]{transform-origin:50% 100%}</style>`;
}

async function imageOf(svg: Element, box: string, width: number, height: number): Promise<HTMLImageElement> {
  const hatches = document.getElementById("qd-h-fine")?.closest("defs")?.outerHTML ?? "";
  const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="${width}" height="${height}" preserveAspectRatio="none">${ledges(svg)}${hatches}${svg.innerHTML}</svg>`;
  const url = URL.createObjectURL(new Blob([source], { type: "image/svg+xml" }));
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
  } finally {
    URL.revokeObjectURL(url);
  }
  return image;
}

function sheet(left: number, top: number, width: number, height: number, scale: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.style.cssText = `left:${left}px;top:${top}px;width:${canvas.width / scale}px;height:${canvas.height / scale}px`;
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("No canvas");
  return [canvas, pen];
}

/** Draws the ship and every food on it, then puts the pictures in place of the drawings. Until then, and if it can't, the drawings stay. */
export async function picture(hull: HTMLElement, stopped: () => boolean, calm: () => boolean): Promise<void> {
  const ship = hull.querySelector(".qd-ship-art");
  const plates = hull.querySelector(".qd-plates");
  if (!ship || !plates) return;
  const zero = hull.getBoundingClientRect();
  const { width, height } = ship.getBoundingClientRect();
  const scale = Math.min(window.devicePixelRatio || 1, Math.sqrt(MOST / (width * height)));
  // Read while the drawings are still on the page.
  const foods = Array.from(hull.querySelectorAll<HTMLElement>(".qd-food"), (food) => {
    const svg = food.querySelector("svg")!;
    const [, , w = 1, h = 1] = (svg.getAttribute("viewBox") ?? "").split(" ").map(Number);
    const art = svg.getBoundingClientRect();
    // On the shortest screens a narrow food's button is wider than the food, which then stands in the middle of it.
    const unit = Math.min(art.width / w, art.height / h);
    const [inX, inY] = [(art.width - w * unit) / 2, (art.height - h * unit) / 2];
    const [x, y] = [art.left - zero.left + inX, art.top - zero.top + inY];
    // Claws and crab legs hang outside their box.
    const box = svg.getBBox();
    const low = (v: number) => Math.floor(v * scale) / scale;
    const high = (v: number) => Math.ceil(v * scale) / scale;
    const [left, top] = [low(x + (box.x - 8) * unit), low(y + (box.y - 8) * unit)];
    const [right, bottom] = [high(x + (box.x + box.width + 8) * unit), high(y + (box.y + box.height + 8) * unit)];
    return { food, svg, unit, x, y, inX, inY, left, top, w: right - left, h: bottom - top };
  });

  const done: [Element, HTMLCanvasElement][] = [];
  /** A frame between one picture and the next, and none at all while the ship is moving. */
  const turn = async () => {
    do await frame();
    while (!stopped() && !calm());
    return stopped();
  };

  if (await turn()) return;
  const whole = await imageOf(ship, `${SHIP.left} ${SHIP.top} ${SHIP.width} ${SHIP.height}`, Math.round(width * scale), Math.round(height * scale));
  const step = Math.floor(WIDE / scale);
  for (let left = 0; left < width; left += step) {
    if (await turn()) return;
    // Each lies a pixel over the next, so there's never a seam.
    const [canvas, pen] = sheet(left, 0, Math.min(step + 1, width - left), height, scale);
    pen.drawImage(whole, -left * scale, 0, width * scale, height * scale);
    done.push([plates, canvas]);
  }
  for (const { food, svg, unit, x, y, inX, inY, left, top, w, h } of foods) {
    if (await turn()) return;
    const [canvas, pen] = sheet(left - x + inX, top - y + inY, w, h, scale);
    const image = await imageOf(svg, `${(left - x) / unit} ${(top - y) / unit} ${w / unit} ${h / unit}`, canvas.width, canvas.height);
    pen.drawImage(image, 0, 0, canvas.width, canvas.height);
    done.push([food, canvas]);
  }
  if (await turn()) return;
  clear(hull);
  for (const [place, canvas] of done) place.append(canvas);
  // The drawings go once the pictures over them have been on the screen.
  await frame();
  await frame();
  if (!stopped()) hull.dataset.drawn = "";
}

/** Back to the drawings, for a new size. */
export function clear(hull: HTMLElement) {
  delete hull.dataset.drawn;
  hull.querySelectorAll(".qd-plates > canvas, .qd-food > canvas").forEach((canvas) => canvas.remove());
}

/** The water in front of the keel: one long strip of swell. `unit` is the drawing's own. */
export function swell(canvas: HTMLCanvasElement, width: number, unit: number) {
  const height = 40 * unit;
  const scale = Math.min(window.devicePixelRatio || 1, 16_000 / width);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.style.width = `${width}px`;
  const pen = canvas.getContext("2d");
  if (!pen) return;
  pen.scale(scale * unit, scale * unit);
  const [wave, far] = [132, width / unit];
  const crests = () => {
    pen.beginPath();
    pen.moveTo(-wave / 2, 10);
    for (let x = -wave / 2; x < far; x += wave) pen.bezierCurveTo(x + wave * 0.22, 26, x + wave * 0.72, 26, x + wave, 10);
  };
  crests();
  pen.lineTo(far + wave, 60);
  pen.lineTo(-wave, 60);
  pen.fillStyle = INK;
  pen.fill();
  crests();
  pen.strokeStyle = MID;
  pen.lineWidth = 2.6;
  pen.lineJoin = "round";
  pen.stroke();
}
