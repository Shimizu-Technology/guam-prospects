import type { Found } from "./found";
import type { Brand } from "./names";

/** Each pack drawing's width and height. A tall pack is about 200 high. */
const SIZES: Record<string, [w: number, h: number]> = {
  carton: [220, 190],
  lysol: [80, 198],
  "air-wick": [80, 198],
  omo: [140, 192],
  "lime-a-way": [98, 198],
  tresemme: [74, 198],
  sunsilk: [80, 192],
  "cream-silk": [78, 194],
  suave: [80, 196],
  dove: [164, 196],
  vaseline: [124, 183],
  "vaseline-bottle": [124, 183],
  axe: [60, 198],
  "st-ives": [78, 194],
  lifebuoy: [90, 198],
  snickers: [188, 194],
  "best-foods": [124, 172],
  nutella: [118, 172],
  lipton: [194, 182],
  skyflakes: [188, 186],
  "betty-crocker": [132, 194],
  cheerios: [132, 198],
  "lucky-charms": [132, 198],
  trix: [132, 198],
  "cocoa-puffs": [132, 198],
  "golden-grahams": [132, 198],
  "cinnamon-toast-crunch": [132, 198],
  "chex-mix": [130, 188],
  mms: [126, 184],
  skittles: [126, 184],
  trolli: [126, 184],
  "sour-patch-kids": [126, 184],
  efrutti: [126, 184],
  "tropigo-hawaii": [130, 193],
  hersheys: [188, 194],
  mars: [188, 194],
  "milky-way": [188, 194],
  kinder: [188, 194],
  reeses: [140, 194],
  mentos: [187, 183],
  starburst: [126, 184],
  trident: [158, 192],
  dentyne: [162, 192],
  "ferrero-rocher": [164, 172],
};

export function sizeOf(id: string): { w: number; h: number } {
  const [w, h] = SIZES[id] ?? [1, 1];
  return { w, h };
}

/** Vaseline is two jars of jelly until somebody asks for its shampoo or a lotion, and Mars is Mars bars until they want a Milky Way. */
export function drawingOf({ id, posted }: Brand, found: Found): string {
  if (id === "mars" && found.asked.get(id) === 1 && found.posted.get(id)?.[0]?.name === "Milky Way") return "milky-way";
  if (id !== "vaseline" || found.kind === "all") return id;
  const asked = (found.posted.get(id) ?? posted).slice(0, found.asked.get(id));
  const names = found.asked.has(id) ? asked.map(({ name }) => name) : found.older.length > 0 ? found.older : ["jelly"];
  return names.some((name) => /jelly/i.test(name)) ? id : "vaseline-bottle";
}
