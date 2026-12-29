import type { Found } from "./found";
import type { Brand } from "./names";

export interface Size {
  w: number;
  h: number;
}

/** Each picture in centimeters, as it stands on the shelf: a bottle, a box, or a few bars in a pile. One scale for the whole wall keeps them true to each other. */
const CM: Record<string, [w: number, h: number]> = {
  lysol: [7.0, 26.0],
  skittles: [13.8, 15.1],
  "best-foods": [10.5, 17.5],
  tresemme: [8.7, 24.5],
  "cinnamon-toast-crunch": [19.5, 28.0],
  omo: [18.2, 31.0],
  mentos: [15.0, 10.5],
  nutella: [8.8, 11.4],
  sunsilk: [6.0, 21.5],
  cheerios: [19.0, 28.0],
  dove: [9.9, 19.7],
  mms: [14.1, 16.0],
  axe: [12.3, 15.6],
  lipton: [15.9, 12.7],
  snickers: [13.7, 15.5],
  persil: [16.6, 29.5],
  trolli: [12.6, 17.5],
  "st-ives": [7.5, 17.4],
  kinder: [14.9, 15.3],
  trix: [18.0, 30.5],
  rexona: [10.4, 10.8],
  starburst: [21.1, 21.0],
  vaseline: [14.0, 7.4],
  suave: [7.7, 25.5],
  sunlight: [9.4, 25.5],
  skyflakes: [19.5, 17.7],
  "sour-patch-kids": [15.6, 22.5],
  "air-wick": [5.6, 22.5],
  dentyne: [9.1, 15.5],
  comfort: [12.5, 31.0],
  hersheys: [15.1, 19.7],
  lifebuoy: [7.6, 17.0],
  "lucky-charms": [20.8, 29.8],
  "cream-silk": [7.7, 19.5],
  "ferrero-rocher": [19.4, 9.6],
  "lever-2000": [13.0, 11.0],
  "golden-grahams": [18.7, 31.0],
  "lime-a-way": [10.1, 25.0],
  reeses: [13.5, 13.7],
  "chex-mix": [17.9, 26.5],
  trident: [9.1, 15.3],
  "cocoa-puffs": [18.4, 30.5],
  "betty-crocker": [18.3, 26.0],
  mars: [13.7, 13.4],
  "lysol-pump": [8.4, 16.8],
  "dove-pump": [13.9, 24.5],
  "best-foods-squeeze": [9.9, 20.5],
  "vaseline-tube": [5.5, 15.2],
  "vaseline-bottle": [6.4, 18.5],
  "efrutti-burger": [11.4, 7.6],
  "milky-way": [12.9, 11.7],
  "efrutti-hot-dog": [13.0, 9.6],
  "tropigo-plum": [14.9, 18.0],
  "tropigo-pineapple": [14.6, 18.0],
};
/** The wall's own unit. The tallest bottle is about 200 high. */
export const UNIT = 6.4;
/** Which photo a pack stands for until something is searched. */
const USUAL: Record<string, string> = { efrutti: "efrutti-hot-dog", "tropigo-hawaii": "tropigo-plum" };
export const usual = (drawing: string) => USUAL[drawing] ?? drawing;
export function sizeOf(drawing: string): Size {
  const [w, h] = CM[usual(drawing)] ?? [15, 12];
  return { w: w * UNIT, h: h * UNIT };
}

/**
 * Which photo goes with which products. Each photo shows one product, so it only stands where that product is among those shown.
 * When none is, the brand's name stands on the shelf on a plain tag instead: a pack of mint is no answer to "Mentos strawberry".
 */
const SHOWS: Record<string, [shows: RegExp, photo: string][]> = {
  lysol: [[/disinfectant spray/i, "lysol"], [/hand soap/i, "lysol-pump"]],
  skittles: [[/^skittles$/i, "skittles"]],
  "best-foods": [[/mayonnaise, jar/i, "best-foods"], [/squeeze/i, "best-foods-squeeze"]],
  tresemme: [[/keratin smooth shampoo/i, "tresemme"]],
  omo: [[/ultrafast/i, "omo"]],
  mentos: [[/^mint$/i, "mentos"]],
  nutella: [[/hazelnut/i, "nutella"]],
  sunsilk: [[/smooth/i, "sunsilk"]],
  cheerios: [[/^cheerios$/i, "cheerios"]],
  dove: [[/beauty bar/i, "dove"], [/body wash/i, "dove-pump"]],
  mms: [[/^chocolate$/i, "mms"]],
  axe: [[/apollo body spray/i, "axe"]],
  lipton: [[/yellow label/i, "lipton"]],
  snickers: [[/snickers bar/i, "snickers"]],
  persil: [[/sensitive/i, "persil"]],
  trolli: [[/classic bears/i, "trolli"]],
  "st-ives": [[/fresh skin/i, "st-ives"]],
  kinder: [[/^bueno$/i, "kinder"]],
  rexona: [[/stick/i, "rexona"]],
  starburst: [[/^original$/i, "starburst"]],
  vaseline: [[/jelly, jar/i, "vaseline"], [/jelly, tube/i, "vaseline-tube"], [/hair care shampoo/i, "vaseline-bottle"]],
  suave: [[/wild cherry/i, "suave"]],
  sunlight: [[/dishwashing/i, "sunlight"]],
  skyflakes: [[/^crackers$/i, "skyflakes"]],
  "sour-patch-kids": [[/watermelon/i, "sour-patch-kids"]],
  "air-wick": [[/fresh new day/i, "air-wick"]],
  dentyne: [[/arctic chill/i, "dentyne"]],
  comfort: [[/kiss of flowers/i, "comfort"]],
  hersheys: [[/^chocolate bar$/i, "hersheys"]],
  lifebuoy: [[/hand wash/i, "lifebuoy"]],
  "cream-silk": [[/standout straight/i, "cream-silk"]],
  "tropigo-hawaii": [[/plum/i, "tropigo-plum"], [/pineapple/i, "tropigo-pineapple"]],
  "ferrero-rocher": [[/^ferrero rocher$/i, "ferrero-rocher"]],
  "lever-2000": [[/bar soap/i, "lever-2000"]],
  "golden-grahams": [[/family size/i, "golden-grahams"]],
  "lime-a-way": [[/bowl/i, "lime-a-way"]],
  reeses: [[/2 peanut butter cups/i, "reeses"]],
  "chex-mix": [[/traditional/i, "chex-mix"]],
  trident: [[/perfect peppermint/i, "trident"]],
  efrutti: [[/hot dog/i, "efrutti-hot-dog"], [/burger/i, "efrutti-burger"]],
  "betty-crocker": [[/mix, original/i, "betty-crocker"]],
  mars: [[/mars bar/i, "mars"], [/milky way(?! bites)/i, "milky-way"]],
};
/** The name in type, in the pack's place. */
export const SIGN = "sign";

export function drawingOf(brand: Brand, found: Found): string {
  const { id } = brand;
  if (found.kind === "all") return id;
  const asked = found.asked.get(id);
  const posted = (found.posted.get(id) ?? brand.posted).slice(0, asked).map(({ name }) => name);
  // The older catalog's names have no photo of their own.
  if ((asked === undefined && found.kind === "older") || posted.length === 0) return found.older.length > 0 ? SIGN : id;
  const photos = SHOWS[id];
  if (!photos) return id;
  return photos.find(([shows]) => posted.some((name) => shows.test(name)))?.[1] ?? SIGN;
}
