import { fold } from "../../kit/search";
import bases from "./bases.json";
import { BASE, type Item } from "./data";

/**
 * What the meat plant and the vegetable line can start from, by animal, and what PDC says it does with it.
 * bases.json names each cut or vegetable once; the catalog build checks that every one is in the catalog.
 */

/** "Chuck roll" has to say beef. "Party wings" and "Ground pork" already say enough. */
const inFull = (animal: string, name: string) =>
  animal && !name.toLowerCase().includes(animal.toLowerCase()) ? `${animal} ${name.replace(/^[A-Z](?!t\.)/, (c) => c.toLowerCase())}` : name;
const group = (label: string, names: string[], animal = "") => ({ label, names: names.map((name) => inFull(animal, name)) });

export interface Way {
  id: string;
  label: string;
  /** An example for the size box. */
  size: string;
  /** The same thing said by the buyer, in their message. */
  ours?: string;
}

export const KINDS = {
  meat: {
    label: "Meat",
    groups: [group("Beef", bases.beef, "Beef"), group("Pork", bases.pork, "Pork"), group("Chicken", bases.chicken), group("Duck and turkey", bases["duck-turkey"]), group("Lamb", bases.lamb)],
    ways: [
      { id: "portion", label: "Portioned", size: "10 oz steaks, 1 inch thick" },
      { id: "dice", label: "Sliced or diced", size: "1 inch cubes" },
      { id: "grind", label: "Ground, or a custom blend", size: "chuck and brisket, 80/20" },
      { id: "special", label: "A specialty cut", size: "bone in, tied, 5 lb each" },
      { id: "repack", label: "Repacked", size: "5 lb packs" },
      { id: "label", label: "Under your label", ours: "Under our label", size: "1 lb packs with our label" },
    ] as Way[],
  },
  vegetables: {
    label: "Vegetables",
    groups: [group("Vegetables", bases.vegetables)],
    ways: [
      { id: "dice", label: "Chopped or diced", size: "1 inch pieces" },
      { id: "shred", label: "Shredded or sliced", size: "1/4 inch strips" },
      { id: "trim", label: "Trimmed or peeled", size: "ends off, left whole" },
      { id: "label", label: "Bagged with your label", ours: "Bagged with our label", size: "2 inch pieces" },
    ] as Way[],
  },
} as const;
export type Kind = keyof typeof KINDS;

export const kindOf = (value: string): Kind | undefined => (Object.keys(KINDS) as Kind[]).find((kind) => KINDS[kind].groups.some(({ names }) => names.includes(value)));

const words = (text: string) => fold(text).split(" ").map((word) => word.replace(/(?<=o)es$|(?<!s)s$/, ""));
const SHELVES: Record<string, { animals: string[]; kind: Kind }> = {
  beef: { animals: ["Beef"], kind: "meat" },
  pork: { animals: ["Pork"], kind: "meat" },
  poultry: { animals: ["Chicken", "Duck and turkey", "Lamb"], kind: "meat" },
  vegetables: { animals: ["Vegetables"], kind: "vegetables" },
};
/** Already finished, or not something to cut. */
const AS_IS = /patties|franks|links|ham\b|corned|sprouts|celeriac|ruffle|tails|feet|ears|snout|stomach|gizzard|liver|skin\b|tripe|tendon/i;

/** The name on the cutting form for a catalog item, or nothing when there's no cutting to do. */
export function cutBase(item: Item): string | undefined {
  const shelf = SHELVES[item.category];
  if (!shelf || AS_IS.test(item.name)) return undefined;
  // "Short ribs (whole loin cut)" is short ribs. What's in brackets only decides when the name alone can't.
  const main = item.name.replace(/\(.*\)/, "");
  if (main !== item.name) {
    const plain = cutBase({ ...item, name: main });
    if (plain) return plain;
  }
  const has = new Set(words(`${item.name} ${item.category === "poultry" && !/duck|turkey|lamb/i.test(item.name) ? "chicken" : ""}`));
  return KINDS[shelf.kind].groups
    .filter(({ label }) => shelf.animals.includes(label))
    .flatMap(({ names }) => names)
    .filter((name) => words(name).every((word) => has.has(word)))
    .sort((a, b) => words(b).length - words(a).length)[0];
}

/** "Sliced", "diced", "ground": what a buyer types when the work is the point. */
const VERBS: [typed: RegExp, meat: string, vegetables: string][] = [
  [/^(chopped|diced|cubed|minced|cubes)$/, "dice", "dice"],
  [/^(sliced|shredded|julienned?|strips|slaw)$/, "dice", "shred"],
  [/^(peeled|trimmed|cleaned|prepped|precut)$/, "portion", "trim"],
  [/^(ground|blend|grind)$/, "grind", "dice"],
  [/^(portioned|portion|portions)$/, "portion", "dice"],
];
/** The cutting words in a search, and what's left once they're out. */
export function readVerb(query: string) {
  const all = fold(query.replace(/pre-? ?cut/gi, "precut")).split(" ");
  const verb = VERBS.find(([typed]) => all.some((word) => typed.test(word)));
  return verb && { rest: all.filter((word) => !VERBS.some(([typed]) => typed.test(word))).join(" "), meat: verb[1], vegetables: verb[2] };
}

/**
 * Their own words go along too, so "sliced onions" doesn't arrive as "shredded or sliced".
 * `of` is for "shredded lettuce": the form asks which lettuce.
 */
export function cutLink(base: string, verb?: { meat: string; vegetables: string }, kind: Kind = kindOf(base) ?? "meat", more: { words?: string; size?: string; of?: string } = {}) {
  const params = new URLSearchParams();
  if (kind === "vegetables") params.set("kind", kind);
  if (base) params.set("item", base);
  else if (more.of) params.set("of", more.of);
  if (verb) params.set("how", verb[kind]);
  if (more.size) params.set("size", more.size);
  if (more.words) params.set("for", more.words.trim());
  return `${BASE}/cut?${params}`;
}

/** The names on the form that are a kind of this: "lettuce" is six of them. */
export function kindsOf(what: string, kind: Kind): string[] {
  const has = words(what);
  if (has.length === 0 || !has[0]) return [];
  return KINDS[kind].groups.flatMap(({ names }) => names).filter((name) => has.every((word) => words(name).includes(word)));
}
