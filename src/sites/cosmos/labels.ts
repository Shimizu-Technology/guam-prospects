import type { Found } from "./found";
import { BRANDS, type Brand, type Posted } from "./names";
import { OLDER } from "./older";

/*
 * What each photo's own label says, and the one rule for when a photo stands: only when it certainly is what was typed.
 * Every word that describes a product (a scent, a flavor, a size, a count, a kind) has to be on that pack. Otherwise the
 * brand's name stands on a plain tag, which is never wrong. Nothing here works out which brand a word belongs to. But in
 * "Skittles and Lysol lemon" the Skittles stand by themselves, so they're drawn as if nothing else had been typed.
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
  skittles: [one("skittles", /^skittles$/i, "original bite size bag 2.17oz 61.5g")],
  "best-foods": [one("best-foods", /mayonnaise, jar$/i, "cage free eggs 30oz 887ml"), one("best-foods-squeeze", /squeeze bottle$/i, "cage free eggs 20oz 591ml")],
  tresemme: [one("tresemme", /^keratin smooth shampoo$/i, "argan oil frizz control professional pump bottle 580ml")],
  "cinnamon-toast-crunch": [one("cinnamon-toast-crunch", /^cinnamon toast crunch$/i, "real cinnamon box 12oz 340g")],
  omo: [one("omo", /^ultrafast/i, "ultra fast clean bottle 98.15oz 2904ml 2.9l")],
  mentos: [one("mentos", /^mint$/i, "chewy dragees roll 37.5g")],
  nutella: [one("nutella", /^hazelnut spread$/i, "skim milk cocoa jar 13oz")],
  sunsilk: [one("sunsilk", /^smooth & manageable shampoo$/i, "pink bottle 350ml")],
  cheerios: [one("cheerios", /^cheerios$/i, "original gluten free whole grain oats box 8.9oz")],
  dove: [one("dove", /^beauty bar$/i, "white moisturising moisturizing cream 90g"), one("dove-pump", /^deep moisture body wash$/i, "nourishing pump bottle 34oz 1l")],
  mms: [one("mms", /^chocolate$/i, "milk bag 1.69oz 47.9g")],
  axe: [one("axe", /^apollo body spray$/i, "sage cedarwood deodorant can 150ml")],
  lipton: [one("lipton", /^yellow label$/i, "black tea bags box 25bags")],
  snickers: [one("snickers", /^snickers bar$/i, "single singles 1.86oz 52.7g")],
  persil: [one("persil", /^sensitive liquid detergent$/i, "low suds front load concentrated bottle 2.7l")],
  trolli: [one("trolli", /^classic bears$/i, "gummy gummi bag 100g")],
  "st-ives": [one("st-ives", /^fresh skin scrub$/i, "apricot tube 6oz 170g")],
  kinder: [one("kinder", /^bueno$/i, "milk hazelnut bar 43g")],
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
  mars: [one("mars", /^mars bar$/i, "51g"), one("milky-way", /^milky way$/i, "bar 21.5g")],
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
/** Short for the same word, as the search reads them. */
const SHORT: [RegExp, string][] = [
  [/\bmayo\b/g, "mayonnaise"],
  [/\blite\b/g, "light"],
  [/\bdeos?\b/g, "deodorant"],
  [/\bchoco?s?\b/g, "chocolate"],
  [/\bpb\b/g, "peanut butter"],
];
const stem = (word: string) => (word.length > 3 && !word.endsWith("ss") ? word.replace(/(?<=[xz]|ch|sh)es$|s$/, "") : word);
/** Words as they'd be compared: no accents or marks, a number and its unit as one, and "bars" the same as "bar". */
export function plain(text: string): string[] {
  const words = SHORT.reduce((all, [from, to]) => all.replace(from, to), text.normalize("NFD").replace(/[\u0300-\u036f'’‘.](?!\d)/g, "").toLowerCase())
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

/** Who, where, when and how many. None of these is on a pack or in a product's name, and any word that isn't here counts as describing one. */
const TALK =
  "a an and or plus the of for to in on at by with from is are was be been being am it its if that this these those there here i im ive id ill we were weve us you your yours u me my mine our ours he she they them their do does did done dont can could would will should may might have has had having got get gets getting give send bring take carry sell sells stock stocks supply supplies deliver delivers delivered delivering delivery pickup pick order orders ordered ordering buy buying purchase need needs needed needing want wants wanted wanting like looking look find see know tell ask call email contact help please pls plz thanks thank thx hi hello hey hafa adai buenas good morning afternoon evening tonight sir maam boss manager owner chef customer guest people staff team " +
  "price prices pricing cost costs quote quotes how much many more some any all only everything anything else other but list menu catalog show each per also too just still again maybe currently current available availability today tomorrow now soon asap week weekly weekend month monthly year next last before after until till around about every monday tuesday wednesday thursday friday saturday sunday mon tue tues wed thu thur thurs fri sat sun january february march april june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec christmas halloween easter thanksgiving " +
  "guam hagatna agana tumon tamuning dededo yigo mangilao barrigada sinajana maite mongmong toto chalan pago ordot santa rita agat umatac merizo malesso inarajan talofofo asan piti harmon upi yona village island hotel resort restaurant cafe store shop market mart minimart supermarket grocery office school church hospital clinic gym salon spa caterer catering business company room place event wedding fiesta register shelf shelves aisle " +
  "whatever whichever everybody everyone someone hola amigo si doing doesnt didnt havent hasnt youre ur him her his thats theres whom whose wont wouldnt cant cannot couldnt shall must let lets mam wife husband mom dad son daughter auntie friend friends folks guy guys crew worker workers employee employees customers guests shoppers buyer buyers love loves looks looked finding found gives giving takes taking took bringing brought carries carrying selling sold bought purchasing supplier restock deliveries ship ships shipped shipping shipment sends sending sent call calls called calling asked asking says said know think thinking see seen helps check checking try trying use using keep make making run runs running ran come comes coming came going went start starting started open opens opening opened close put work works working serve serves serving pay paying talk speak phone text most few something thing things stuff name names line lines best better great nice really very even already yet both either one two three four five six seven eight nine ten twelve twenty bunch couple several amounts quantities minimum bulk wholesale retail yesterday urgent later early while within since ago weeks weekends years daily hour hours time times date dates holiday holidays birthday events weddings fiestas funeral rosary fundraiser villages base andersen naval nearby area local warehouse hotels motel resorts restaurants cafes cafeteria stores shops markets schools school club canteen businesses places house rooms lobby then than so because up out over into through back way sure ok okay yes yeah yep etc usual usually always often ever gonna wanna interested inquiry question questions request requests info information details regarding re distributing gifts desk buffet laundromat theater concession stand cinema airport airline daycare preschool nursery deli online website facebook instagram whatsapp account invoice payment substitutes substitutions vending machine machines please " +
  "case cases cs ctn carton cartons pallet pallets dozen dozens qty quantity amount size sized flavor flavored flavors scent brand brands product products item items x cosmos what whats which who when where why";
const NOT = /^(?:no|not|without|except|minus|never)$/;
/** After a number, these say how many to send. Anything else counted, "100 bags" or "6 pack", is part of the product. */
const SENT = new Set(plain("case cases cs ctn carton cartons pallet pallets dozen dozens box boxes bottle bottles jar jars tube tubes can cans"));
const HELD = /^(?:bag|bar|stick|pack|piece|pieces|roll|cup|sachet|teabag|count|ct)$/;
const MONTH = /^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december)$/;
const NUMBER = /^\d+(?:\.\d+)?$/;

/** Any of these, and what stands by itself may be what they don't want. */
const DOUBT = /^(?:no|not|none|nothing|without|except|minus|never|but|skip|hold|cannot|(?:do|does|did|is|are|ca|wo|would|could|should|have|has)nt)$/;
/** "Skittles, Trix, all family size". */
const ALL = /^(?:all|both|each|every|everything)$/;

/** The words of a search in order, with the search's own corrections, and which part of the line each is in: a comma, "and", "&", "+" or a new line starts another. */
function wordsOf(text: string, readAs: string[] = []): { words: string[]; parts: number[] } {
  const words: string[] = [];
  const parts: number[] = [];
  let part = 0;
  for (const piece of text.split(/([\n,;+&/()])/)) {
    if (/^[\n,+&]$/.test(piece)) part += 1;
    for (const word of corrected(plain(piece), readAs)) {
      if (word === "and") part += 1;
      words.push(word);
      parts.push(part);
    }
  }
  return { words, parts };
}
const talk = new Set(plain(TALK));

/** How many letters apart two words are. */
function apart(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) row = row.reduce<number[]>((next, above, j) => [...next, j === 0 ? i : Math.min(above + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))], []);
  return row[b.length]!;
}
/** The search's own corrections, put back where the slips were typed. A word that's spelled right is never touched. */
function corrected(part: string[], readAs: string[]): string[] {
  let out = part;
  for (const said of readAs) {
    const right = plain(said);
    const whole = right.join("");
    for (let i = 0; i < out.length; i += 1) {
      const near = [right.length, right.length + 1, right.length - 1]
        .filter((length) => length > 0 && i + length <= out.length && out.slice(i, i + length).some((word) => !catalog().words.has(word)))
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

interface Catalog {
  /** Every spelling of each brand's name. `own` is for a product that goes by a name of its own, "Milky Way". */
  names: { id: string; words: string[]; own?: boolean }[];
  /** Every word that tells one of a brand's products from another. */
  varieties: Map<string, Set<string>>;
  /** Every word that's spelled right. */
  words: Set<string>;
}
let made: Catalog | undefined;
/** Put together once, when something is first typed. */
function catalog(): Catalog {
  if (made) return made;
  const names: Catalog["names"] = BRANDS.flatMap(({ id, name, also, slips, posted }): Catalog["names"] => [
    ...[name, ...also.split(","), ...slips.split(",")].map((text) => ({ id, words: plain(text) })),
    ...posted.filter(({ own }) => own).map((item) => ({ id, words: plain(item.name), own: true })),
  ]).filter(({ words }) => words.length > 0);
  const varieties = new Map(
    BRANDS.map(({ id, posted }) => {
      const said = new Set(names.filter((one) => one.id === id && !one.own).flatMap(({ words }) => words));
      const all = [...posted.flatMap((item) => [item.name, item.kinds ?? "", item.size ?? ""]), ...OLDER.filter(({ under }) => under === id).flatMap(({ name, asks }) => [name, ...asks])];
      return [id, new Set(plain(all.join(" , ")).filter((word) => !said.has(word)))];
    }),
  );
  const rest = BRANDS.flatMap(({ id, is, posted }) => plain([is, ...posted.map((item) => item.is), ...photosOf(id).map(({ label }) => label)].join(" , ")));
  made = { names, varieties, words: new Set([...names.flatMap((one) => one.words), ...[...varieties.values()].flatMap((one) => [...one]), ...rest, ...talk]) };
  return made;
}

interface Reading {
  words: string[];
  /** Words that describe nothing: small talk, a brand's name, how many to send, a date. */
  passed: boolean[];
  /** Inside a product's own name: which brand it's under. That name describes its own brand's pack, and no other. */
  own: (string | undefined)[];
  /** Brands that stand by themselves: their part of the line has nothing in it but the name and how many. */
  bare: Set<string>;
}
let last: { typed: string; key: string; reading: Reading } | undefined;
function read(found: Found): Reading {
  const key = [...(found.readAs ?? []), ...found.brands.map(({ id }) => id)].join("|");
  if (last?.typed === found.typed && last.key === key) return last.reading;
  const { words, parts } = wordsOf(found.typed.normalize("NFD").replace(/\bm\s*(?:&|and|n)\s*m(?=[’'\s]?s?\b)/gi, "mm"), found.readAs);
  const passed = words.map((word) => talk.has(word) || /^(?:x\d+|\d+x)$/.test(word));
  const own = words.map((): string | undefined => undefined);
  const nameAt = new Map<number, string>();
  for (let i = 0; i < words.length; i += 1) {
    const name = catalog().names.filter((one) => one.words.every((word, k) => words[i + k] === word)).sort((one, other) => other.words.length - one.words.length)[0];
    if (!name) continue;
    const to = i + name.words.length;
    nameAt.set(i, name.id);
    if (name.own) own.fill(name.id, i, to);
    else passed.fill(true, i, to);
    i = to - 1;
  }
  words.forEach((word, i) => {
    const next = words[i + 1] ?? "";
    // "20 cases", "2 Trix" and "Jan 5". Not "100 Lipton tea bags", which is what's in the box.
    if (NUMBER.test(word)) passed[i] ||= SENT.has(next) || words[i - 1] === "x" || MONTH.test(words[i - 1] ?? "") || (nameAt.has(i + 1) && !words.slice(i + 1).some((one) => HELD.test(one)));
    // "Dove, no Axe" says nothing about the Dove.
    if (NOT.test(word) && nameAt.has(i + 1) && !found.brands.some(({ id }) => id === nameAt.get(i + 1))) passed[i] = true;
  });
  const reading = { words, passed, own, bare: found.ruled || words.some((word) => DOUBT.test(word)) ? new Set<string>() : standing(words, parts, passed, nameAt) };
  last = { typed: found.typed, key, reading };
  return reading;
}

/** The brands with a part of the line to themselves. One that's also named beside a describing word isn't. */
function standing(words: string[], parts: number[], passed: boolean[], nameAt: Map<number, string>): Set<string> {
  const bare = new Set<string>();
  const described = new Set<string>();
  let before: string[] = [];
  for (const part of new Set(parts)) {
    const at = words.flatMap((_, i) => (parts[i] === part ? [i] : []));
    const ids = [...new Set(at.flatMap((i) => nameAt.get(i) ?? []))];
    // "2 Trix" is how many, whatever is counted in another part.
    const plainly = at.every((i) => passed[i] || (NUMBER.test(words[i]!) && nameAt.has(i + 1) && parts[i + 1] === part && !at.some((k) => HELD.test(words[k]!))));
    if (plainly) {
      if (ids.length === 1) bare.add(ids[0]!);
      else ids.forEach((id) => described.add(id));
      before.push(...ids);
    } else if (ids.length > 0) {
      ids.forEach((id) => described.add(id));
      before = [];
    } else {
      // "Trix, family size": words with no name of their own may be about the names before them. With no name before them, or with "all", about any of them.
      if (bare.size + described.size === 0 || at.some((i) => ALL.test(words[i]!))) return new Set();
      before.forEach((id) => described.add(id));
    }
  }
  return new Set([...bare].filter((id) => !described.has(id)));
}
/** Whether a brand is only named, so it's drawn as it would be if that name were the whole search. */
export const bareIn = (brand: Brand, found: Found) => found.typed !== "" && read(found).bare.has(brand.id);

const printedOn = new Map<Labeled, Set<string>>();
/** Every word on the pack, with the plain ones for what it is: "cereal", "shampoo". Not one that another of the brand's products goes by. */
export function printed(photo: Labeled, brand: Brand): Set<string> {
  const had = printedOn.get(photo);
  if (had) return had;
  const items = brand.posted.filter((item) => photo.shows.test(item.name));
  const read = plain([photo.label, ...items.map((item) => item.name), brand.name, brand.also].join(" , "));
  const varieties = catalog().varieties.get(brand.id)!;
  const called = plain([brand.is, ...items.map((item) => item.is)].join(" , ")).filter((word) => !varieties.has(word));
  const all = new Set([...read, ...called].map((word) => word.replace(/pieces$/, "piece")));
  printedOn.set(photo, all);
  return all;
}

/** The rule. Whether this photo certainly is what was typed. */
export function certain(photo: Labeled, brand: Brand, item: Posted, found: Found): boolean {
  // A row that lost this scent to a "no" isn't this pack any more.
  if (photo.kind && !item.kinds?.split(", ").includes(photo.kind)) return false;
  if (!found.typed) return true;
  const on = printed(photo, brand);
  const { words, passed, own } = read(found);
  const { varieties, words: known } = catalog();
  return words.every((typed, i) => {
    if (passed[i] || (own[i] !== undefined && own[i] !== brand.id)) return true;
    const word = typed.replace(/pieces$/, "piece");
    if (NUMBER.test(word)) {
      const held = words.slice(i + 1, i + 3).find((one) => HELD.test(one));
      return on.has(held ? `${word}${held}` : word);
    }
    if (on.has(word)) return true;
    // The "sticks" of "14 sticks", when the pack says 14.
    if (HELD.test(word) && [words[i - 1], words[i - 2]].some((before) => NUMBER.test(before ?? "") && on.has(`${before}${word}`))) return true;
    // The last word may still be on its way: "Air Wick lav".
    return i === words.length - 1 && !known.has(word) && [...on].some((one) => one.startsWith(word)) && ![...varieties.get(brand.id)!].some((one) => !on.has(one) && one.startsWith(word));
  });
}
