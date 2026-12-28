import { refusals, ruledOut } from "../../kit/guard.ts";
import { find as search, turnsDown as turnedDown, type Found } from "./find.ts";
import type { Product } from "./hours";

/** Printed words that name another thing altogether, unless they're the very words typed: full cream milk isn't cream. */
const OTHER_THINGS: [RegExp, string][] = [
  [/full cream/gi, "fullcream"],
  [/chocolate chip/gi, "chocolate"],
  [/(?:peanut|brown) butter/gi, "peanut"],
];
/** Everything a row prints, for one of its kinds, and what kind of thing it is. */
const printed = (p: Product, text: string, kind = "") => {
  const { wanted } = refusals(text);
  // "No ice cream, just Drumstick": they named the row, so only what it prints counts.
  const named = [p.brand, kind].some((name) => name && words(name).every((w) => wanted.has(w)));
  // The first name of a mixed row can be one of its flavors: Raisinets, on the row with Goobers.
  const type = p.kinds?.some((one) => one.toLowerCase().startsWith(p.is[0] ?? "")) ? "candy" : p.is[0];
  const all = [p.brand, p.name, p.full, kind, p.pack, named ? "" : type].filter(Boolean).join(" ");
  return OTHER_THINGS.reduce((said, [thing, plain]) => (text.search(thing) < 0 ? said.replace(thing, plain) : said), all);
};
const words = (name: string) => [...refusals(name).wanted];

/** The row without anything their words turn down. A row of several kinds is checked one kind at a time. */
function kept(p: Product, text: string): Product | undefined {
  if (!p.kinds) return ruledOut(text, printed(p, text)) ? undefined : p;
  const kinds = p.kinds.filter((kind) => !ruledOut(text, printed(p, text, kind)));
  if (kinds.length === p.kinds.length) return p;
  return kinds.length > 0 ? { ...p, kinds } : undefined;
}

/** The last check before a row is shown. It only takes rows away: the search decides what matches. */
export function lastCheck(text: string, found: Found): Found {
  const check = (rows: Product[]) => {
    const left = rows.flatMap((p) => kept(p, text) ?? []);
    return left.length === rows.length && left.every((p, at) => p === rows[at]) ? rows : left;
  };
  const [items, like] = [check(found.items), check(found.like)];
  if (items === found.items && like === found.like) return found;
  return { ...found, items, like, refused: true, ...(items.length + like.length === 0 && { whole: false, known: false, part: undefined }) };
}

const flat = (text: string) => text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
let names: { all: readonly Product[]; rows: { p: Product; whole: string[]; parts: string[] }[] } | undefined;
/** The rows whose printed name starts the way this does. `inside` also takes a later word: "smoked" on the cheddar. */
function beginning(products: readonly Product[], text: string, inside: boolean): Product[] {
  if (names?.all !== products) {
    const row = (p: Product) => {
      const own = [p.name, p.full ?? "", `${p.brand} ${p.name}`];
      return { p, whole: own.map(flat), parts: [...own, ...(p.kinds ?? []), ...(p.kinds ?? []).map((kind) => `${kind} ${p.brand}`), ...p.is].map((name) => ` ${flat(name)}`) };
    };
    names = { all: products, rows: products.map(row) };
  }
  return names.rows.filter(({ whole, parts }) => whole.some((name) => name.startsWith(text)) || (inside && parts.some((name) => name.includes(` ${text}`)))).map(({ p }) => p);
}
/** "Anchor Pure New Z" is on its way to a name we print, so its row stays while they type the rest. */
function onTheWay(products: readonly Product[], text: string, got: Found): Found {
  const typed = flat(text);
  if (typed.length < 2 || typed.length > 80 || got.browse || got.service || got.refused === true && got.left.length > 0) return got;
  const shown = got.unsure || got.untold ? [] : got.items;
  if (got.whole && !got.started && shown.length > 0) return got;
  const more = beginning(products, typed, shown.length === 0).filter((p) => !shown.some(({ id }) => id === p.id));
  if (more.length === 0) return got;
  return { ...got, items: [...shown, ...more], like: got.like.filter(({ id }) => ![...shown, ...more].some((p) => p.id === id)), whole: true, started: true, unsure: false, untold: false, known: false, refused: false, none: false, left: [], missing: [], part: undefined };
}

export const find = (products: readonly Product[], text: string): Found => lastCheck(text, onTheWay(products, text, search(products, text)));

/** They picked a row and their words turn it down. */
export const turnsDown = (products: readonly Product[], id: string, text: string): boolean => {
  const row = products.find((p) => p.id === id);
  return turnedDown(products, id, text) || Boolean(row && !kept(row, text));
};
