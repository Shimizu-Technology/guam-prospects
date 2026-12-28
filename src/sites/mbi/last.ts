import { dietRequest } from "../../kit/diet.ts";
import { refusals, ruledOut, turnsAway } from "../../kit/guard.ts";
import { find as searchAll, turnsDown as turnedDown, type Found } from "./find.ts";
import type { Product } from "./hours";
import { mayBeInside } from "./either.ts";
import { onlyThese, outsideLimit, packsOf } from "./only.ts";
import { plainWater, retold } from "./retold.ts";
import { afterNo, butThis, inDigits, inFull, packedOnly, theOthers, withoutReason } from "./settle.ts";
import { allBut, allFood, lineByLine, notTheBrand, otherBrand, reworded } from "./wording.ts";
import { list, sizesIn } from "./words.ts";

/** The parts of an order come up again with every letter, so each is only looked up once. */
let seen: { all: readonly Product[]; found: Map<string, Found> } | undefined;
function search(products: readonly Product[], text: string): Found {
  if (seen?.all !== products || seen.found.size > 500) seen = { all: products, found: new Map() };
  const got = seen.found.get(text) ?? searchAll(products, text);
  seen.found.set(text, got);
  return got;
}

/** "Ice cream no chip" is about the chocolate chip. */
const CHIP_INSIDE = /\b(?:ice ?cream|cookies?|frozen|desserts?|sandwich(?:es)?)\b[^,.;!?\n]*\bchips?\b/i;
/** Printed words that name another thing altogether, unless they're the very words typed: peanut butter isn't butter. */
const OTHER_THINGS: [RegExp, string][] = [
  [/chocolate chip/gi, "chocolate"],
  [/(?:peanut|brown) butter/gi, "peanut"],
  [/gold label/gi, "gold"],
  [/coffee[- ]mate/gi, "mate"],
];
/** Dial's soap is marked antibacterial on the packs MBI has posted, and its body wash doesn't say, so a no to that leaves all of it out. */
const MARKED = "Dial";
/** Everything a row prints, for one of its kinds, and what kind of thing it is. */
const printed = (p: Product, text: string, kind = "", pack = p.pack) => {
  const { wanted } = refusals(text);
  // "No ice cream, just Drumstick": they named the row, so only what it prints counts.
  const named = [p.brand, kind].some((name) => name && words(name).every((w) => wanted.has(w)));
  // The first name on the mixed row is one of its candies: Raisinets, beside Goobers.
  const type = p.is[0] === "raisinet" ? "candy" : p.is[0];
  const all = [p.brand, p.name, p.full, kind, pack, named ? "" : type, p.brand === MARKED ? "antibacterial" : ""].filter(Boolean).join(" ");
  return OTHER_THINGS.reduce((said, [thing, plain]) => (text.search(thing) < 0 && !(plain === "chocolate" && CHIP_INSIDE.test(text)) ? said.replace(thing, plain) : said), all);
};
const words = (name: string) => [...refusals(name).wanted];

/** "No cream tnx" is about the cream. */
const plainNo = (text: string) => text.replace(/[\s,]+(?:ty|tnx|thx|hi|hello|hey|salamat)[\s.!]*$/i, "");
/** The row without anything their words turn down. A row of several kinds is checked one kind at a time. */
function kept(p: Product, typed: string, typing: boolean): Product | undefined {
  const text = plainWater(typed) ? "water" : plainNo(typed);
  const packs = packsOf(p);
  if (packs.length > 0) {
    const left = packs.filter((pack) => !ruledOut(text, printed(p, text, "", pack), typing));
    return left.length === packs.length ? p : left.length > 0 ? { ...p, pack: left.join(" and ") } : undefined;
  }
  if (!p.kinds) return ruledOut(text, printed(p, text), typing) ? undefined : p;
  const kinds = p.kinds.filter((kind) => !ruledOut(text, printed(p, text, kind), typing));
  if (kinds.length === p.kinds.length) return p;
  return kinds.length > 0 ? { ...p, kinds } : undefined;
}

/** The last check before a row is shown. It only takes rows away: the search decides what matches. */
export function lastCheck(text: string, found: Found, typing = false): Found {
  const check = (rows: Product[]) => {
    const left = rows.flatMap((p) => kept(p, text, typing) ?? []);
    return left.length === rows.length && left.every((p, at) => p === rows[at]) ? rows : left;
  };
  const [items, like] = [check(found.items), check(found.like)];
  if (items === found.items && like === found.like) return found;
  // "Milk no cream" took the full cream off, so the line above the rows says so.
  const said = found.left.length > 0 || items.length + like.length === 0 ? found.left : refusals(plainNo(text)).refused.map((thing) => thing.join(" ")).filter((name) => ` ${flat(text)} `.includes(` ${name} `));
  return { ...found, items, like, left: said, refused: true, ...(items.length + like.length === 0 && { whole: false, known: false, part: undefined }) };
}

const flat = (text: string) => text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
let names: { all: readonly Product[]; rows: { p: Product; whole: string[]; parts: string[] }[] } | undefined;
function printedNames(products: readonly Product[]) {
  if (names?.all === products) return names.rows;
  const row = (p: Product) => {
    const own = [p.name, p.full ?? "", `${p.brand} ${p.name}`];
    return { p, whole: own.map(flat), parts: [...own, ...(p.kinds ?? []), ...(p.kinds ?? []).map((kind) => `${kind} ${p.brand}`), ...p.is].map((name) => ` ${flat(name)}`) };
  };
  names = { all: products, rows: products.map(row) };
  return names.rows;
}
/** The rows whose printed name starts the way this does. `inside` also takes a later word: "smoked" on the cheddar. */
function beginning(products: readonly Product[], text: string, inside: boolean): Product[] {
  return printedNames(products).filter(({ whole, parts }) => whole.some((name) => name.startsWith(text)) || (inside && parts.some((name) => name.includes(` ${text}`)))).map(({ p }) => p);
}
/** "Anchor Pure New Z" is on its way to a name we print, so its row stays while they type the rest. */
function onTheWay(products: readonly Product[], text: string, got: Found, typing: boolean): Found {
  const typed = flat(text);
  if (typed.length < 2 || typed.length > 80 || got.browse || got.service || got.refused === true && got.left.length > 0) return got;
  const shown = got.unsure || got.untold ? [] : got.items;
  if (got.whole && !got.started && shown.length > 0) return got;
  // Once they stop, whole words are a finished search: "bleach" isn't on its way to anything.
  if (!typing && !/^(?:original|traditional|classic)$/.test(typed) && printedNames(products).some(({ parts }) => parts.some((name) => `${name} `.includes(` ${typed} `)))) return got;
  const more = beginning(products, typed, typing && shown.length === 0).filter((p) => !shown.some(({ id }) => id === p.id));
  if (more.length === 0) return got;
  return { ...got, items: [...shown, ...more], like: got.like.filter(({ id }) => ![...shown, ...more].some((p) => p.id === id)), whole: true, started: true, unsure: false, untold: false, known: false, refused: false, none: false, left: [], missing: [], part: undefined };
}

/** The message told the short way, when we can't read it as it is and list everything the short way asks for. */
function shorter(products: readonly Product[], text: string, got = search(products, text)) {
  if (!(got.unsure || got.untold) || got.items.length + got.like.length > 0) return undefined;
  const short = retold(text);
  const wants = short && search(products, short.want);
  return wants?.whole && wants.items.length > 0 && !wants.unsure && !wants.untold && !wants.respelled ? short : undefined;
}
/** "Cadbury no almond": a kind of bar as often as an allergy. The rows are close, and MBI has to check the almonds. */
function noAlmond(products: readonly Product[], text: string, look: (part: string) => Found): Found | undefined {
  const [, brand = "", no = ""] = /^\s*([^,;.!?]+?),?\s+(?:but )?(no|not|without) almonds?[\s.!]*$/i.exec(text) ?? [];
  if (!products.some((p) => flat(p.brand).replace(/s$/, "") === flat(brand).replace(/s$/, ""))) return undefined;
  const all = look(brand);
  const nutty = (name: string) => /\bnuts?\b|almond|macadamia/i.test(name);
  const like = all.items.flatMap((p) => {
    const kinds = p.kinds?.filter((kind) => !nutty(kind));
    return nutty(p.name) || kinds?.length === 0 ? [] : (kept(kinds && kinds.length < (p.kinds?.length ?? 0) ? { ...p, kinds } : p, text, false) ?? []);
  });
  return all.whole && like.length > 0 ? { ...all, text, items: [], like, whole: false, refused: true, part: `${no} almond` } : undefined;
}
/** Nothing to show for a "no" the search can't place, though it's printed on some of the rows: the rest of them. */
const others = (products: readonly Product[], text: string, got: Found): Found =>
  (got.unsure || got.untold || got.refused) && got.items.length + got.like.length === 0 && dietRequest(text) === null ? (theOthers(text, (part) => read(products, part), (p) => kept(p, text, false)) ?? got) : got;
function read(products: readonly Product[], text: string): Found {
  const look = (part: string) => search(products, part);
  const food = allFood(products, text);
  if (food) return { ...look("chips"), text, items: food, like: [], whole: false, browse: true };
  const got = notTheBrand(text, look(text), look);
  if (got.unsure || got.untold || got.items.length + got.like.length === 0) {
    const other = lineByLine(text, look) ?? allBut(text, look) ?? otherBrand(products, text, look) ?? butThis(text, look) ?? noAlmond(products, text, look);
    if (other) return other;
  }
  const short = shorter(products, text, got);
  if (!short) return others(products, text, got);
  const again = search(products, short.text);
  // "8 pack, no 3 pack" is only answered where the sizes are printed.
  if (short.size && !again.items.every((p) => sizesIn([p.pack ?? "", ...(p.kinds ?? [])].join(" ")).some((size) => size.replace(/[\d.]+/, "") === short.size))) return others(products, text, got);
  return again.unsure || again.untold ? got : { ...again, text, ...(short.part && { whole: false }) };
}

const own = new WeakMap<readonly Product[], Set<string>>();
/** Every word a row prints. */
function ownNames(products: readonly Product[]) {
  const known = own.get(products) ?? new Set(products.flatMap((p) => list([p.brand, p.name, p.full ?? "", ...(p.kinds ?? []), ...p.is].join(" "))));
  own.set(products, known);
  return known;
}
/** What they typed, put the way the search reads it. */
const settled = (products: readonly Product[], typed: string) => {
  const look = (part: string) => read(products, part);
  const plain = withoutReason(packedOnly(inDigits(reworded(products, inFull(typed)))), (word) => ownNames(products).has(word));
  const got = afterNo(plain, look);
  // The two answers are in their own words.
  return got.asks && plain !== typed ? { ...got, asks: afterNo(typed, look).asks ?? got.asks } : got;
};

/** `typing` while they're still at it: any beginning of a listed name matches, and a last "no" may be on its way to "noodles". */
export const find = (products: readonly Product[], typed: string, typing = false): Found => {
  const { text, asks } = settled(products, typed);
  const found = onlyThese(text, read(products, text), (part) => read(products, part));
  const got = lastCheck(text, onTheWay(products, text, found, typing), typing);
  // Every soap here is marked antibacterial, in the name or on the pack.
  if (/\bantibacterial\b/i.test(text) && got.refused && got.items.length + got.like.length === 0) return { ...got, text: typed, untold: true, none: false, left: [] };
  if (!asks) return text === typed ? got : { ...got, text: typed };
  // Until they say, what could go either way isn't listed, and isn't called left out.
  return { ...got, text: typed, left: got.left.filter((name) => !asks.things.some((thing) => flat(name) === flat(thing))), missing: [], asks };
};

/** "Scratch that, 3 cs macaroni", "I don't need this anymore, send corned beef": the row they picked, unless they name it again. */
const OFF = /^\W*(?:(?:sorry|actually|oh|wait|ok|hi|hello)\W+)*(?:(?:(?:we|i) )?(?:do ?n['’]?t|do not|no longer) (?:need|want) (?:this|that|it|these|those)(?: ones?| items?)?(?: (?:any ?more|now|after all))?|(?:please )?(?:scratch|forget|cancel|skip|nix|drop|remove|never ?mind) (?:this|that|it|these|those)(?: ones?| items?)?)(?: please| thanks)?\s*(?:[,;.!?\n–-]+|$)/i;
const calledOff = (typed: string, named: (rest: string) => boolean) => OFF.test(typed) && !named(typed.replace(OFF, " "));

/** They picked a row and their words turn it down. */
export const turnsDown = (products: readonly Product[], id: string, typed: string): boolean => {
  if (calledOff(typed, (rest) => find(products, rest).items.some((p) => p.id === id))) return true;
  const { text } = settled(products, typed);
  const row = products.find((p) => p.id === id);
  return turnedDown(products, id, shorter(products, text)?.text ?? text) || Boolean(row && (!kept(row, text, false) || outsideLimit(text, row, (part) => read(products, part)) || turnsAway(text, `${row.brand} ${row.name}`, printed(row, text, "", ""))));
};

/** "No walnuts please", "is there any peanut in it": about what's inside the item, which our list doesn't say. The item stays. */
export const asksInside = (text: string): boolean => dietRequest(text) !== null || refusals(text).refused.some((thing) => mayBeInside(text, thing.join(" ")));
