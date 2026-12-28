import { refusals, ruledOut } from "../../kit/guard";
import { layerById, PRODUCTS, type Product } from "./data";
import type { Found } from "./find";
import { table } from "./words";

/** What the item's own page says about caffeine, read 2026-12-26. The search knows it, so a no can be about it. */
const CAFFEINE = table<string>({
  "organic-breakfast": "medium caffeine",
  "organic-earl-grey": "medium caffeine",
  "organic-spring-jasmine": "low caffeine",
  "green-tea-tropical": "low caffeine",
  "chamomile-citrus": "no caffeine",
  "wild-berry-hibiscus": "no caffeine",
  "plain-black-pekoe-tea-1-gallon": "caffeinated",
  "red-velvet": "caffeine free",
  "tart-culture": "caffeine free",
  "extreme-toffee-coffee": "contains caffeine",
  "kona-mocha": "caffeinated",
  "white-chocolate-latte": "caffeinated",
  "black-label": "high caffeine",
});

/** "1 lb or 5 lb bag, whole bean or ground" is four things to buy. A no to one of them leaves the rest. */
function packsOf(p: Product): string[] {
  // The check leaves units out, so "no 5 lb bags" would take a 3 lb bag that comes 5 to a case.
  const pack = p.pack.replace(/[\u00a0\u2060]/g, " ").replace(/\b\d+(?= (?:jars )?per case)/, " ");
  const sizes = /^(\S+ lb) or (\S+ lb)( bag)/.exec(pack);
  const bySize = sizes ? [sizes[1], sizes[2]].map((size) => pack.replace(sizes[0], `${size}${sizes[3]}`)) : [pack];
  return bySize.flatMap((one) => (one.includes("whole bean or ground") ? ["whole bean", "ground"].map((form) => one.replace("whole bean or ground", form)) : [one]));
}

const PACKS = new Map(PRODUCTS.map((p) => [p.id, packsOf(p)]));
/** What sets a coffee or a tea's name apart: "earl grey", "kona fancy". */
const CALLED = new Map(PRODUCTS.map((p) => [p.id, [...refusals(p.name).wanted].filter((w) => !/^(?:organic|tea|bag|coffee|iced|ice)$/.test(w))]));

/** Units, as a pack prints them and as people type them. */
const UNITS: [printed: RegExp, typed: RegExp][] = [
  [/[\d.–]+[ -]lb\b/g, /\d\s*-?\s*(?:lbs?|pounds?|#)/i],
  [/[\d.–]+[ -]gallon\b/g, /\bgal/i],
  [/[\d.–]+ oz\b/g, /\d\s*-?\s*(?:fl\s*)?(?:oz|ounces?)/i],
  [/[\d.–]+ k?g\b/g, /\d\s*-?\s*(?:k?gs?|kilos?|grams?)\b/i],
];
/** The check leaves units out, so "no 1 gallon" would take a 1 lb bag. A size goes with it when it's in a unit they typed, or they typed none. */
function sizesIn(pack: string, text: string): string {
  if (!UNITS.some(([, typed]) => typed.test(text))) return pack;
  return UNITS.reduce((left, [printed, typed]) => (typed.test(text) ? left : left.replace(printed, " ")), pack);
}

/** True when they said no to everything this item is sold as. */
export function refuses(text: string, p: Product): boolean {
  const { refused, wanted } = refusals(text);
  if (refused.length === 0) return false;
  // "No coffee, just kona fancy": they know it's a coffee, and asked for it by name.
  const byName = (p.layer === "coffee" || p.layer === "tea") && CALLED.get(p.id)!.every((w) => wanted.has(w));
  // A sauce is on the syrup shelf, and isn't a syrup.
  const kind = byName || p.layer === "syrup" ? "" : layerById[p.layer].name;
  // "Never frozen" and "no beans" aren't about a brand called Frozen Bean.
  const brand = p.brand === "Frozen Bean" && !/frozen[\s-]*bean/i.test(text) ? "" : byName ? p.brand.replace(/ Tea$/, "") : p.brand;
  const group = p.group === p.brand ? "" : p.group;
  return PACKS.get(p.id)!.every((pack) => ruledOut(text, [p.name, brand, group, kind, sizesIn(pack, text), p.warns.lists, CAFFEINE[p.id]].filter(Boolean).join(", ")));
}

/** Whatever the search made of it, nothing that prints what they said no to goes on the page. `text` is all they typed. */
export function lastCheck(text: string, found: Found): Found {
  const shown = found.shown && lastCheck(text, found.shown);
  const stays = (p: Product) => !refuses(text, p);
  const items = found.items.filter(stays);
  const related = found.related.filter(stays);
  const kept: Found = {
    ...found,
    items,
    related,
    shown: shown && shown.items.length + shown.related.length > 0 ? shown : undefined,
    top: found.top && stays(found.top) ? found.top : undefined,
    unsized: found.unsized?.filter(stays),
    described: found.described?.filter(([p]) => stays(p)),
    partners: found.partners?.filter((name) => !ruledOut(text, name)),
  };
  const before = found.items.length + found.related.length;
  if (items.length + related.length === before) return kept;
  if (items.length + related.length === 0) return { ...kept, heading: "We can’t tell what to leave out. Ask us.", relatedTitle: undefined, understood: false, sure: false, source: false, left: undefined, careful: undefined, unroasted: undefined, byName: undefined };
  return found.left?.length ? kept : { ...kept, notes: [...(found.notes ?? []), "We left out what you said no to."] };
}

/** The makers or printed things they said no to, for the page they go to next. */
export const notThese = (text: string, names: readonly string[]) => names.filter((name) => ruledOut(text, name));
