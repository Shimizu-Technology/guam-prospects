import type { Found } from "./found";
import { bareIn, certain, photosOf } from "./labels";
import type { Brand } from "./names";

export interface Size {
  w: number;
  h: number;
}

/** Each picture in centimeters, as it stands on the shelf: a bottle, a box, or a few bars in a pile. One scale for the whole wall keeps them true to each other. */
const CM: Record<string, [w: number, h: number]> = {
  lysol: [7.1, 26.0],
  skittles: [13.8, 15.1],
  "best-foods": [10.5, 17.5],
  tresemme: [8.7, 24.5],
  "cinnamon-toast-crunch": [19.5, 28.0],
  omo: [18.2, 31.0],
  mentos: [15.0, 9.8],
  nutella: [8.8, 11.4],
  sunsilk: [6.0, 21.5],
  cheerios: [16.7, 24.5],
  dove: [10.0, 19.7],
  mms: [14.1, 16.0],
  axe: [12.3, 15.6],
  lipton: [15.9, 12.7],
  snickers: [13.7, 15.5],
  persil: [16.6, 29.5],
  trolli: [12.6, 17.5],
  "st-ives": [7.5, 17.4],
  kinder: [14.9, 15.3],
  trix: [18.0, 26.5],
  rexona: [10.3, 10.8],
  starburst: [17.0, 17.0],
  vaseline: [14.0, 7.4],
  suave: [8.0, 25.5],
  sunlight: [9.4, 25.5],
  skyflakes: [19.5, 18.8],
  "sour-patch-kids": [15.6, 22.5],
  "air-wick": [5.8, 22.5],
  dentyne: [9.0, 10.3],
  comfort: [12.5, 31.0],
  hersheys: [15.1, 19.7],
  lifebuoy: [7.6, 17.0],
  "lucky-charms": [18.3, 26.5],
  "cream-silk": [7.7, 19.5],
  "ferrero-rocher": [19.4, 9.5],
  "lever-2000": [13.0, 11.0],
  "golden-grahams": [18.6, 31.0],
  "lime-a-way": [10.1, 25.0],
  reeses: [13.5, 13.8],
  "chex-mix": [14.9, 22.0],
  trident: [9.0, 10.2],
  "cocoa-puffs": [18.0, 26.5],
  "betty-crocker": [18.3, 26.0],
  mars: [13.7, 13.3],
  "lysol-pump": [8.4, 16.8],
  "dove-pump": [13.9, 24.5],
  "best-foods-squeeze": [9.9, 20.5],
  "vaseline-tube": [5.5, 15.2],
  "vaseline-bottle": [6.3, 18.5],
  "efrutti-burger": [11.4, 7.6],
  "milky-way": [12.9, 11.7],
  "efrutti-hot-dog": [13.0, 9.6],
  "tropigo-plum": [14.9, 18.0],
  "tropigo-pineapple": [14.6, 18.0],
};
/** How far a photo can be enlarged when its pack stands alone, for the two whose best photo is a soft one. */
export const LARGEST: Record<string, number | undefined> = { rexona: 1.9, lifebuoy: 2 };
/** The wall's own unit. The tallest bottle is about 200 high. */
export const UNIT = 6.4;
/** Which photo a pack stands for until something is searched. */
const USUAL: Record<string, string> = { efrutti: "efrutti-hot-dog", "tropigo-hawaii": "tropigo-plum" };
export const usual = (drawing: string) => USUAL[drawing] ?? drawing;
export function sizeOf(drawing: string): Size {
  const [w, h] = CM[usual(drawing)] ?? [15, 12];
  return { w: w * UNIT, h: h * UNIT };
}

/** The name in type, in the pack's place. */
export const SIGN = "sign";

/**
 * What stands for a brand: its photo when that certainly is what was typed, and otherwise its name on a tag.
 * Every picture of a brand's pack comes through here, after the search has been read, so nothing gets round the rule.
 */
export function drawingOf(brand: Brand, found: Found): string {
  const { id } = brand;
  // Nothing was asked for, or this one is off to the side while others are.
  if (!found.brands.includes(brand) || (found.kind === "all" && !found.ruled)) return id;
  const asked = found.asked.get(id);
  // The older catalog's names have no photo of their own.
  if (asked === undefined && found.kind === "older") return SIGN;
  const posted = (found.posted.get(id) ?? brand.posted).slice(0, asked);
  if (bareIn(brand, found)) {
    const its = photosOf(id)[0];
    return its && posted.some((item) => its.shows.test(item.name)) ? its.photo : SIGN;
  }
  return photosOf(id).find((photo) => posted.some((item) => photo.shows.test(item.name) && certain(photo, brand, item, found)))?.photo ?? SIGN;
}
