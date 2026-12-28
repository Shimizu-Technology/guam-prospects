import { refusals, ruledOut } from "../../kit/guard";
import { layerById, NOT_SURE, PRODUCTS, type Product } from "./data";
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
  const pack = p.pack.replace(/\u2060/g, "").replace(/\u00a0/g, " ").replace("espresso beans", "espresso beans, whole beans");
  const sizes = /^(\S+ lb) or (\S+ lb)( bag)/.exec(pack);
  const bySize = sizes ? [sizes[1], sizes[2]].map((size) => pack.replace(sizes[0], `${size}${sizes[3]}`)) : [pack];
  return bySize.flatMap((one) => (one.includes("whole bean or ground") ? ["whole bean", "ground"].map((form) => one.replace("whole bean or ground", form)) : [one]));
}

const PACKS = new Map(PRODUCTS.map((p) => [p.id, packsOf(p)]));
/** What sets a coffee or a tea's name apart: "earl grey", "kona fancy". */
const CALLED = new Map(PRODUCTS.map((p) => [p.id, [...refusals(p.name).wanted].filter((w) => !/^(?:organic|tea|bag|coffee|iced|ice)$/.test(w))]));

/** One search is checked against many rows. */
let asked: { text: string; wanted: Set<string> } | undefined;

/** True when they said no to everything this item is sold as. While they're `typing`, a no at the end may be the start of another word. */
export function refuses(text: string, p: Product, typing = false): boolean {
  if (asked?.text !== text) asked = { text, wanted: refusals(text).wanted };
  const { wanted } = asked;
  // "No coffee, just kona fancy": they know it's a coffee, and asked for it by name.
  const byName = (p.layer === "coffee" || p.layer === "tea") && CALLED.get(p.id)!.every((w) => wanted.has(w));
  // A sauce is on the syrup shelf, and isn't a syrup.
  const kind = byName || p.layer === "syrup" ? "" : layerById[p.layer].name;
  // "Never frozen" and "no beans" aren't about a brand called Frozen Bean.
  const brand = p.brand === "Frozen Bean" && !/frozen[\s-]*bean/i.test(text) ? "" : byName ? p.brand.replace(/ Tea$/, "") : p.brand;
  const group = p.group === p.brand ? "" : p.group;
  return PACKS.get(p.id)!.every((pack) => ruledOut(text, [p.name, brand, group, kind, pack, p.warns.lists, CAFFEINE[p.id]].filter(Boolean).join(", "), typing));
}

/** Whatever the search made of it, nothing that prints what they said no to goes on the page. `text` is all they typed. */
export function lastCheck(text: string, found: Found, typing = false): Found {
  const shown = found.shown && lastCheck(text, found.shown, typing);
  const stays = (p: Product) => !refuses(text, p, typing);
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
    partners: found.partners?.filter((name) => !ruledOut(text, name, typing)),
  };
  const before = found.items.length + found.related.length;
  if (items.length + related.length === before) return kept;
  if (items.length + related.length === 0) return { ...kept, heading: NOT_SURE, relatedTitle: undefined, understood: false, sure: false, source: false, left: undefined, careful: undefined, unroasted: undefined, byName: undefined };
  return found.left?.length ? kept : { ...kept, notes: [...(found.notes ?? []), "We left out what you said no to."] };
}

/** The makers or printed things they said no to, for the page they go to next. */
export const notThese = (text: string, names: readonly string[]) => names.filter((name) => ruledOut(text, name));
