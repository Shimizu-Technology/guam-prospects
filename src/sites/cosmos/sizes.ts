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
  "dove-pump": [164, 196],
  "lysol-pump": [80, 198],
  "best-foods-squeeze": [124, 172],
  comfort: [104, 196],
  persil: [130, 194],
  sunlight: [68, 198],
  rexona: [80, 180],
  "lever-2000": [160, 128],
  vaseline: [124, 183],
  "vaseline-bottle": [124, 183],
  "vaseline-tube": [124, 183],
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
  "efrutti-plain": [126, 184],
  "tropigo-hawaii": [130, 193],
  "tropigo-plain": [130, 193],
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

/**
 * Which drawing goes with which products. The first line whose products are all among those shown is drawn.
 * When none is, the brand's name stands on the shelf in type instead: "Dove, no bars" is no place for a stack of bars,
 * and "Vaseline tube" none for two jars.
 */
const DRAWN: Record<string, [shows: RegExp[], drawing: string][]> = {
  dove: [[[/\bbar\b/i], "dove"], [[/wash|sanitizer|shampoo/i], "dove-pump"]],
  lysol: [[[/disinfectant spray/i], "lysol"], [[/hand soap/i], "lysol-pump"]],
  "best-foods": [[[/^(?!.*squeeze)/i], "best-foods"], [[/squeeze/i], "best-foods-squeeze"]],
  nutella: [[[/hazelnut/i], "nutella"]],
  vaseline: [[[/jelly, jar/i], "vaseline"], [[/tube/i], "vaseline-tube"], [[/shampoo|lotion|moisture|strength/i], "vaseline-bottle"]],
  mars: [[[/mars bar/i], "mars"], [[/milky way(?! bites)/i], "milky-way"]],
  "ferrero-rocher": [[[/rocher|collection/i], "ferrero-rocher"]],
  axe: [[[/spray/i], "axe"]],
  suave: [[[/shampoo|conditioner|wash|lotion|kids/i], "suave"]],
  tresemme: [[[/shampoo/i], "tresemme"]],
  "lime-a-way": [[[/bowl/i], "lime-a-way"]],
  efrutti: [[[/burger/i], "efrutti"], [[], "efrutti-plain"]],
  "tropigo-hawaii": [[[/pineapple/i, /mango/i], "tropigo-hawaii"], [[], "tropigo-plain"]],
  trolli: [[[/bears/i], "trolli"]],
  hersheys: [[[/chocolate bar|milk chocolate/i], "hersheys"]],
  reeses: [[[/cups/i], "reeses"]],
  mms: [[[/^(?!.*(?:chocolate bar|tube))/i], "mms"]],
  snickers: [[[/^(?!.*bites)/i], "snickers"]],
  "lever-2000": [[[/\bbar\b/i], "lever-2000"]],
  skyflakes: [[[/^crackers$/i], "skyflakes"]],
  lipton: [[[/^(?!.*iced)/i], "lipton"]],
  "betty-crocker": [[[/pancake/i], "betty-crocker"]],
};
/** The name in type, in the pack's place. */
export const SIGN = "sign";

export function drawingOf(brand: Brand, found: Found): string {
  const { id } = brand;
  const lines = DRAWN[id];
  if (!lines || found.kind === "all") return id;
  const asked = found.asked.get(id);
  const posted = (found.posted.get(id) ?? brand.posted).slice(0, asked).map(({ name }) => name);
  const names = (asked === undefined && found.kind === "older") || posted.length === 0 ? found.older : posted;
  if (names.length === 0) return id;
  return lines.find(([shows]) => shows.every((one) => names.some((name) => one.test(name))))?.[1] ?? SIGN;
}
