import type { Found } from "./found";
import { BRANDS, type Brand, type Posted } from "./names";

/*
 * What each photo's own label says, and when that lets it stand beside a line.
 * A photo shows one scent, flavor and size. It stands for a brand asked for by name, or for that very product.
 * When any word asks for another one, or turns this one down, the brand's name stands on a plain tag instead.
 */

export interface Labeled {
  photo: string;
  /** The product it shows, by the name it has here. */
  shows: RegExp;
  /** The scent, flavor, size and container on the pack, read off the photo. Sizes as "8.9oz". */
  label: string;
  /** Which of the row's scents it is, when one row holds several. */
  kind?: string;
}
const one = (photo: string, shows: RegExp, label: string, kind?: string): Labeled => ({ photo, shows, label, kind });

export const LABELS: Record<string, Labeled[]> = {
  lysol: [one("lysol", /^disinfectant spray$/i, "crisp linen can 19oz 538g"), one("lysol-pump", /^hand soap$/i, "antibacterial fresh citrus fragrance pump bottle 225ml")],
  skittles: [one("skittles", /^skittles$/i, "original bite size 2.17oz 61.5g")],
  "best-foods": [one("best-foods", /mayonnaise, jar$/i, "cage free eggs 30oz 887ml"), one("best-foods-squeeze", /squeeze bottle$/i, "cage free eggs 20oz 591ml")],
  tresemme: [one("tresemme", /^keratin smooth shampoo$/i, "argan oil frizz control professional pump bottle 580ml")],
  "cinnamon-toast-crunch": [one("cinnamon-toast-crunch", /^cinnamon toast crunch$/i, "real cinnamon box 12oz 340g")],
  omo: [one("omo", /^ultrafast/i, "ultra fast clean bottle 98.15oz 2904ml 2.9l")],
  mentos: [one("mentos", /^mint$/i, "chewy dragees roll 37.5g")],
  nutella: [one("nutella", /^hazelnut spread$/i, "skim milk cocoa jar 13oz")],
  sunsilk: [one("sunsilk", /^smooth & manageable shampoo$/i, "pink bottle 350ml")],
  cheerios: [one("cheerios", /^cheerios$/i, "original gluten free whole grain oats box 8.9oz")],
  dove: [one("dove", /^beauty bar$/i, "white moisturising moisturizing cream 90g"), one("dove-pump", /^deep moisture body wash$/i, "nourishing pump bottle 34oz 1l")],
  mms: [one("mms", /^chocolate$/i, "milk 1.69oz 47.9g")],
  axe: [one("axe", /^apollo body spray$/i, "sage cedarwood deodorant can 150ml")],
  lipton: [one("lipton", /^yellow label$/i, "black tea bags box 25bags")],
  snickers: [one("snickers", /^snickers bar$/i, "single singles 1.86oz 52.7g")],
  persil: [one("persil", /^sensitive liquid detergent$/i, "low suds front load concentrated bottle 2.7l")],
  trolli: [one("trolli", /^classic bears$/i, "gummy gummi bag 100g")],
  "st-ives": [one("st-ives", /^fresh skin scrub$/i, "apricot tube 6oz 170g")],
  kinder: [one("kinder", /^bueno$/i, "milk hazelnut 43g")],
  trix: [one("trix", /^trix$/i, "fruity shapes box 10.7oz")],
  rexona: [one("rexona", /^deodorant stick$/i, "shower clean women motionsense 40g")],
  starburst: [one("starburst", /^original$/i, "fruit chews sharing size bag pouch 15.6oz")],
  vaseline: [one("vaseline", /jelly, jar$/i, "pure original 100ml"), one("vaseline-tube", /jelly, tube$/i, "pure original 2.5oz 71g"), one("vaseline-bottle", /^hair care shampoo$/i, "milk nutrient 2 in 1 bottle 200ml 6.76oz")],
  suave: [one("suave", /^wild cherry blossom shampoo$/i, "essentials softening family size bottle 22.5oz")],
  sunlight: [one("sunlight", /^dishwashing liquid$/i, "lime limes bottle 800ml")],
  skyflakes: [one("skyflakes", /^crackers$/i, "original single packs 10packs 250g")],
  "sour-patch-kids": [one("sour-patch-kids", /^watermelon$/i, "soft chewy bag 8oz")],
  "air-wick": [one("air-wick", /^fresh new day/i, "lavender chamomile can 8oz", "Lavender & Chamomile")],
  dentyne: [one("dentyne", /^ice arctic chill$/i, "sugar free 16pieces")],
  comfort: [one("comfort", /^kiss of flowers/i, "rose fresh pink bottle 2l")],
  hersheys: [one("hersheys", /^chocolate bar$/i, "milk 1.55oz 43g")],
  lifebuoy: [one("lifebuoy", /^hand wash$/i, "total 10 activ natural shield pump bottle 200ml")],
  "lucky-charms": [one("lucky-charms", /^lucky charms$/i, "gluten free marshmallows box 10.5oz 297g")],
  "cream-silk": [one("cream-silk", /^standout straight conditioner$/i, "tube 350ml")],
  "tropigo-hawaii": [one("tropigo-plum", /^plum/i, "sweet sour bag 5oz 142g"), one("tropigo-pineapple", /^pineapple/i, "bears bag 5oz 142g")],
  "ferrero-rocher": [one("ferrero-rocher", /^ferrero rocher$/i, "box 16pieces t16")],
  "lever-2000": [one("lever-2000", /^bar soap$/i, "original refreshing 2bars 4oz 113g")],
  "golden-grahams": [one("golden-grahams", /^golden grahams, family size$/i, "box 18.9oz")],
  "lime-a-way": [one("lime-a-way", /^toilet bowl cleaner$/i, "thick gel calcium rust bottle 16oz 473ml")],
  reeses: [one("reeses", /^2 peanut butter cups$/i, "42g")],
  "chex-mix": [one("chex-mix", /^traditional$/i, "savory bag 8.75oz")],
  trident: [one("trident", /^perfect peppermint$/i, "sugar free xylitol 14sticks")],
  "cocoa-puffs": [one("cocoa-puffs", /^cocoa puffs$/i, "chocolate chocolatey box 10.4oz")],
  efrutti: [one("efrutti-hot-dog", /^hot dog/i, "9g"), one("efrutti-burger", /^mini burger/i, "9g")],
  "betty-crocker": [one("betty-crocker", /mix, original$/i, "just add water box 37oz")],
  mars: [one("mars", /^mars bar$/i, "51g"), one("milky-way", /^milky way$/i, "21.5g")],
};
export const photosOf = (id: string) => LABELS[id] ?? [];

const UNITS: [RegExp, string][] = [
  [/^(?:oz|ozs|ounces?|floz)$/, "oz"],
  [/^(?:ml|milliliters?|millilitres?)$/, "ml"],
  [/^(?:l|liters?|litres?)$/, "l"],
  [/^(?:g|gr|grams?|gm)$/, "g"],
  [/^(?:kg|kilos?)$/, "kg"],
  [/^(?:lbs?|pounds?)$/, "lb"],
  [/^(?:gal|gallons?)$/, "gal"],
  [/^(?:ct|count|pcs?|pieces?)$/, "pieces"],
];
const stem = (word: string) => (word.length > 3 && !word.endsWith("ss") ? word.replace(/(?<=[sxz]|ch|sh)es$|s$/, "") : word);
/** Words as they'd be compared: no accents or marks, a number and its unit as one, and "bars" the same as "bar". */
export function plain(text: string): string[] {
  const words = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’‘.](?!\d)/g, "")
    .toLowerCase()
    .replace(/m\s*(?:&|and|n)\s*ms\b/g, "mms")
    .replace(/fl\s?oz/g, "oz")
    .replace(/(\d)[ -]?(?=(?:oz|ounces?|ml|l|liters?|g|gr|gm|grams?|kg|lbs?|gal|ct|count|pcs?)\b)/g, "$1 ")
    .replace(/[^\p{L}\p{N}.]+/gu, " ")
    .split(" ")
    .filter(Boolean);
  const out: string[] = [];
  for (const word of words) {
    const before = out[out.length - 1];
    const unit = before && /^\d+(?:\.\d+)?$/.test(before) ? UNITS.find(([is]) => is.test(word)) : undefined;
    if (unit) out[out.length - 1] = `${before}${unit[1]}`;
    // "10 bars" could be an order for ten or a pack of ten, so it's left as a count and a word.
    else out.push(stem(word));
  }
  return out;
}

const names = new Map(BRANDS.map((brand) => [brand.id, [brand.name, ...brand.also.split(","), ...brand.slips.split(","), ...brand.posted.filter(({ own }) => own).map(({ name }) => name)].map((name) => plain(name).join(" ")).filter(Boolean)]));
const has = (words: string[], name: string) => ` ${words.join(" ")} `.includes(` ${name} `);
/** The part of an order that's about this brand: "Trix, family size" is, and the rest of "Trix, 2 giant Cheerios" isn't. */
function about({ id }: Brand, typed: string): string[][] {
  const parts = typed.replace(/m\s*&\s*m/gi, "mm").split(/[\n,;+&/()]|\b(?:and|plus)\b/i).map(plain);
  const mine: string[][] = [];
  let owner = "";
  for (const part of parts) {
    const named = [...names].filter(([, all]) => all.some((name) => has(part, name))).map(([brand]) => brand);
    if (named.length > 0) owner = named.includes(id) ? id : named[0]!;
    if (owner === id) mine.push(part);
  }
  // Asked for by its kind, "lemon dish soap", every word is about it.
  return mine.length > 0 ? mine : parts;
}

/** Words that name no product, so they never need to be on a label. */
const SMALL = new Set(
  plain(
    "a an the of for to in on at by with from or is are it its we i you us me my our your do does did can could would will have has had get got need needs want wants like looking order orders ordering please pls thanks thank hi hello any some more each per price prices cost how much many stock available today tomorrow now week month store stores hotel restaurant case cases cs ctn carton cartons box boxes pack packs pk bag bags bottle bottles jar jars tube tubes can cans dozen only just ones one kind flavor flavored scent scented size sized type pcs bar bars candy cereal soap mayo",
  ),
);
const BIG = /^(?:family|giant|mega|jumbo|king|mini|sharing|bulk)$/;
/** These need "size" or a pack beside them, or the name itself: "large box" and "large Cheerios", but not "a large hotel". */
const MAYBE = /^(?:large|big|bigger|small|smaller|little|travel|trial|party|value|fun|regular|full|standard|single|share|personal|snack)$/;
const HOLDS = /^(?:size|sized|pack|box|bag|bottle|jar|can|bar|tube|pouch|tub|one|cup|carton)$/;
const SIZED = /^\d+(?:\.\d+)?(?:oz|ml|l|g|kg|lb|gal|pieces)$/;
const NOT = /^(?:no|not|without|except|minus|never|dont|isnt|nothing)$/;

/** Whether everything they typed about this brand agrees with what's printed on the pack. */
export function agrees({ label, kind }: Labeled, brand: Brand, item: Posted, found: Found): boolean {
  // A row that lost this scent to a "no" isn't this pack any more.
  if (kind && !item.kinds?.split(", ").includes(kind)) return false;
  if (!found.typed) return true;
  const parts = about(brand, found.typed);
  const own = new Set(plain([brand.name, brand.also, brand.slips, item.name].join(" ")));
  const printed = new Set([...own, ...plain(label)]);

  if (kind && item.kinds) {
    // "Lavender" and "lav" are this one. A scent that isn't takes it down, unless both were asked for.
    const shared = new Set(plain(`${item.name} fresh`));
    const asked = [...plain(found.typed), ...plain((found.readAs ?? []).join(" "))].filter((word) => word.length > 2 && !shared.has(word));
    const named = item.kinds.split(", ").filter((one) => plain(one).some((word) => !shared.has(word) && asked.some((part) => word.startsWith(part))));
    if (named.length > 0 && !named.includes(kind)) return false;
  }

  const strict = found.kind === "close" || found.kind === "diet" || Boolean(found.short?.includes(brand.id));
  const fine = new Set([...printed, ...SMALL, ...plain(`${brand.is} ${item.is}`)]);
  for (const part of parts) {
    let no = 0;
    for (const [i, word] of part.entries()) {
      if (NOT.test(word)) {
        no = 4;
        continue;
      }
      no -= 1;
      // Turned down: what the pack says and the row doesn't, "Sunlight, not lime".
      if (no > 0) {
        if (printed.has(word) && !own.has(word)) return false;
        continue;
      }
      // "50 bags" of a tea that comes in 25.
      const packed = found.sized && strict && /^\d+$/.test(word) && /^(?:bag|bar|stick|pack)$/.test(part[i + 1] ?? "");
      if (packed && !printed.has(`${word}${part[i + 1]}`)) return false;
      if (printed.has(word)) continue;
      if (SIZED.test(word) || BIG.test(word)) return false;
      if (MAYBE.test(word) && [part[i - 1], part[i + 1]].some((near) => near !== undefined && (HOLDS.test(near) || own.has(near)))) return false;
      if (strict && !/^\d+$/.test(word) && !fine.has(word)) return false;
    }
  }
  return true;
}
