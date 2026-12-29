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

const names = BRANDS.flatMap(({ id, name, also, slips, posted }) => [name, ...also.split(","), ...slips.split(","), ...posted.filter(({ own }) => own).map((item) => item.name)].map((text) => ({ id, words: plain(text) }))).filter(({ words }) => words.length > 0);
/** The goods a brand sells, "detergent" or "air freshener", and every scent, flavor and size it's known by. */
const GOODS = new Set(plain(BRANDS.flatMap(({ is, posted }) => [is, ...posted.map((item) => item.is)]).join(" ")).filter((word) => !HOLDS.test(word)));
const goods = new Map(BRANDS.map(({ id, is, posted }) => [id, new Set(plain([is, ...posted.flatMap((item) => [item.is, item.name])].join(" ")).filter((word) => GOODS.has(word)))]));
const known = new Map(BRANDS.map(({ id, posted }) => [id, new Set(plain([...posted.flatMap((item) => [item.name, item.kinds, item.size]), ...photosOf(id).map(({ label }) => label)].join(" ")))]));

/** Names with a comma or an "&" inside, "Mango & Hibiscus" and "Crackers, single pack", which are one thing and not two. */
const JOINED = new RegExp(`\\b(?:${BRANDS.flatMap(({ posted }) => posted.flatMap((item) => [item.name, ...(item.kinds?.split(", ") ?? [])]))
  .filter((name) => /[,&]/.test(name))
  .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s*&\s*/g, "\\s*(?:&|\\band\\b)\\s*"))
  .join("|")})(?!\\w)`, "gi");

/** How many letters apart two words are. */
function apart(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) row = row.reduce<number[]>((next, above, j) => [...next, j === 0 ? i : Math.min(above + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))], []);
  return row[b.length]!;
}
/** The search's corrections, put back where the slips were typed: "omo lavendar" is OMO's lavender and nobody else's. */
function corrected(part: string[], readAs: string[]): string[] {
  let out = part;
  for (const said of readAs) {
    const right = plain(said);
    const whole = right.join("");
    for (let i = 0; i < out.length; i += 1) {
      const near = [right.length, right.length + 1, right.length - 1]
        .filter((length) => length > 0 && i + length <= out.length)
        .map((length) => ({ length, off: apart(out.slice(i, i + length).join(""), whole) }))
        .sort((one, other) => one.off - other.off)[0];
      if (near && near.off <= Math.max(1, Math.floor(whole.length / 4))) {
        out = [...out.slice(0, i), ...right, ...out.slice(i + near.length)];
        i += right.length - 1;
      }
    }
  }
  return out;
}

interface Piece {
  /** Whose words these are. More than one when it could be either. */
  of: string[];
  words: string[];
  /** Cut out of a part that names two brands with nothing between them. */
  tight?: boolean;
}
/** Whether any of these words is a scent, flavor, size or product of this brand. */
const has = (id: string, words: string[]) => words.some((word) => known.get(id)!.has(word) && !SMALL.has(word));
/** One part of an order, cut where one brand's words end and the next one's begin: "Air Wick Fresh Waters OMO Lavender". */
function cut(part: string[], shown: Set<string>): Piece[] {
  const marks: { id: string; from: number; to: number }[] = [];
  for (let i = 0; i < part.length; i += 1) {
    const hit = names.filter(({ words }) => words.every((word, at) => part[i + at] === word)).sort((one, other) => other.words.length - one.words.length)[0];
    if (!hit) continue;
    // "Lipton no Trident 100 bags": what's turned down has no words of its own.
    if (marks.length > 0 && !shown.has(hit.id) && NOT.test(part[i - 1] ?? "")) continue;
    marks.push({ id: hit.id, from: i, to: i + hit.words.length });
    i += hit.words.length - 1;
  }
  if (marks.length === 0) return [{ of: [], words: part }];
  const first = marks[0]!;
  const last = marks[marks.length - 1]!;
  if (marks.every(({ id }) => id === first.id)) return [{ of: [first.id], words: part }];
  const tells = (words: string[], id: string) => words.some((word) => SIZED.test(word) || BIG.test(word)) || has(id, words);
  const before = tells(part.slice(0, first.from), first.id);
  const after = tells(part.slice(last.to), last.id);
  // "Fresh Waters Air Wick Lavender OMO" puts the scent first, and most people put it last. With one at each end, what's between two names could be either's.
  const out: Piece[] = [{ of: [first.id], words: part.slice(0, first.from) }];
  for (const [i, { id, from, to }] of marks.entries()) {
    const next = marks[i + 1];
    const between = part.slice(to, next?.from);
    // Only one of the two has it: "OMO Fresh Waters Air Wick".
    const [mine, theirs] = [has(id, between), next !== undefined && has(next.id, between)];
    const of = !next ? [id] : mine !== theirs ? [mine ? id : next.id] : !before ? [id] : after ? [id, next.id] : [next.id];
    out.push({ of: [id], words: part.slice(from, to) }, { of, words: between });
  }
  return out.filter(({ words }) => words.length > 0).map((piece) => ({ ...piece, tight: true }));
}

/**
 * Which words are about this brand: "Trix, family size" is, and the rest of "Trix, 2 giant Cheerios" isn't.
 * `ours` surely are. `maybe` could be, so they can turn a photo down but never speak for it.
 */
function about(brand: Brand, found: Found): { ours: string[][]; either: string[][]; tight: boolean; maybe: string[] } {
  const { id } = brand;
  const mine = goods.get(id)!;
  const shown = new Set(found.brands.map((one) => one.id));
  const pieces = found.typed
    .replace(/m\s*&\s*m/gi, "mm")
    .replace(JOINED, (name) => name.replace(/,|&|\band\b/gi, " "))
    .split(/[\n,;+&/()]|\b(?:and|plus)\b/i)
    .flatMap((part) => cut(corrected(plain(part), found.readAs ?? []), shown));
  const kinds = new Set(plain(brand.posted.map((item) => item.kinds).join(" ")));
  // With no name on it, "lavender detergent" is about whoever sells detergent.
  const byGoods = ({ words }: Piece): string[] => {
    if (words.some((word) => mine.has(word) && !kinds.has(word))) return [id];
    return found.brands.filter((one) => one.id !== id && words.some((word) => goods.get(one.id)!.has(word) && !kinds.has(word))).map((one) => one.id);
  };
  const named = pieces.some(({ of }) => of.length > 0);
  let owner: string[] = [];
  const owned = pieces.map((piece) => {
    const of = piece.of.length > 0 ? piece.of : byGoods(piece);
    if (of.length > 0) owner = of;
    return { ...piece, of: owner };
  });
  // "Mango and lavender air freshener": what comes before the first name goes with it.
  const start = owned.find(({ of }) => of.length > 0)?.of ?? [];
  for (const piece of owned) if (piece.of.length === 0) piece.of = start.filter((one) => has(one, piece.words));
  // A thing Cosmos doesn't list has its own words: "Downy lavender".
  const strange = found.also.map(plain).filter((words) => words.length > 1 && words.some((word) => !known.get(id)!.has(word) && !SMALL.has(word)) && words.some((word) => kinds.has(word)));
  const ours: string[][] = [];
  const either: string[][] = [];
  const maybe: string[] = [];
  for (const { of, words } of owned) {
    if (of.includes(id) && of.length === 1) {
      const at = strange.map((theirs) => ({ theirs, i: words.findIndex((_, from) => theirs.every((word, k) => words[from + k] === word)) })).find(({ i }) => i >= 0);
      if (!at) ours.push(words);
      else {
        ours.push([...words.slice(0, at.i), ...words.slice(at.i + at.theirs.length)]);
        maybe.push(...at.theirs);
      }
    } else if (of.includes(id)) either.push(words);
    // Left over from someone else's part, and nothing they have: "Air Wick and OMO, Fresh Waters".
    else maybe.push(...words.filter((word) => !of.some((one) => known.get(one)!.has(word))));
  }
  maybe.push(...either.flat());
  // Asked for by its kind, "lemon dish soap", every word is about it.
  if (ours.length + either.length === 0 && !named) return { ours: pieces.map(({ words }) => words), either: [], tight: false, maybe: [] };
  return { ours, either, tight: owned.some(({ of, tight }) => tight && of.includes(id)), maybe };
}

/** Whether everything they typed about this brand agrees with what's printed on the pack. */
export function agrees({ label, kind }: Labeled, brand: Brand, item: Posted, found: Found): boolean {
  // A row that lost this scent to a "no" isn't this pack any more.
  if (kind && !item.kinds?.split(", ").includes(kind)) return false;
  if (!found.typed) return true;
  const { ours, either, tight, maybe } = about(brand, found);
  const own = new Set(plain([brand.name, brand.also, brand.slips, item.name].join(" ")));
  const printed = new Set([...own, ...plain(label)]);

  if (kind && item.kinds) {
    // "Lavender" and "lav" are this one. A scent that isn't takes it down, unless both were asked for.
    const shared = new Set(plain(`${item.name} fresh`));
    const asked = (words: string[]) => item.kinds!.split(", ").filter((one) => plain(one).some((word) => !shared.has(word) && words.some((part) => part.length > 2 && !shared.has(part) && word.startsWith(part))));
    if (!asked(ours.flat()).includes(kind) && asked([...ours.flat(), ...maybe]).some((one) => one !== kind)) return false;
  }

  const strict = found.kind === "close" || found.kind === "diet" || Boolean(found.short?.includes(brand.id));
  const fine = new Set([...printed, ...SMALL, ...plain(`${brand.is} ${item.is}`)]);
  // Their words fit another product on the list better than this one: "Mango gummies TropiGo", in full, or "Fresh Waters Air Wick Lavender OMO", run together.
  const said = new Set([...ours, ...either].flat());
  const telling = ({ name }: Posted) => [...new Set(plain(name))].filter((word) => !/\d/.test(word) && !SMALL.has(word));
  const fits = (other: Posted) => telling(other).filter((word) => said.has(word));
  const whole = (one: Posted) => telling(one).length > 0 && fits(one).length === telling(one).length;
  const better = (other: Posted) => fits(other).length > fits(item).length && fits(other).some((word) => !fine.has(word)) && (tight || whole(other));
  if (!whole(item) && ![...said].some((word) => NOT.test(word)) && (found.posted.get(brand.id) ?? []).slice(0, found.asked.get(brand.id)).some(better)) return false;
  for (const part of [...ours, ...either]) {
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
