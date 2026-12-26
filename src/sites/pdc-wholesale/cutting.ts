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
  /** Choosing it asks one thing more, in their own words. */
  tell?: { label: string; like: string };
}

export const KINDS = {
  meat: {
    label: "Meat",
    groups: [group("Beef", bases.beef, "Beef"), group("Pork", bases.pork, "Pork"), group("Chicken", bases.chicken), group("Duck and turkey", bases["duck-turkey"]), group("Lamb", bases.lamb)],
    ways: [
      { id: "portion", label: "Portioned", size: "10 oz steaks, 1 inch thick" },
      { id: "dice", label: "Sliced or diced", size: "1 inch cubes" },
      { id: "grind", label: "Ground, or a custom blend", ours: "Ground or a custom blend", size: "5 lb packs", tell: { label: "What’s in the blend", like: "chuck and brisket, 80/20" } },
      { id: "special", label: "A specialty cut", size: "bone in, tied, 5 lb each" },
      { id: "repack", label: "Repacked", size: "5 lb packs" },
      { id: "label", label: "Under your label", ours: "Under our label", size: "1 lb packs with our label" },
    ] as Way[],
  },
  vegetables: {
    label: "Vegetables",
    groups: [group("Vegetables", bases.vegetables)],
    ways: [
      { id: "trim", label: "Trimmed", size: "ends off, left whole" },
      { id: "chop", label: "Chopped or pre-\u2060cut", ours: "Chopped or pre-cut", size: "1 inch pieces" },
      { id: "label", label: "With your label", ours: "With our label", size: "2 inch pieces" },
      // PDC publishes trimming, prep, pre-cut and labels. Anything past that is the buyer's to describe.
      { id: "other", label: "Another cut", size: "1/4 inch", tell: { label: "The cut you want", like: "thin slices for salads" } },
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
  [/^(chopped|diced|cubed|cubes|precut|prepped)$/, "dice", "chop"],
  [/^(sliced|shredded|julienned?|strips|slaw|minced)$/, "dice", "other"],
  [/^(trimmed|cleaned)$/, "portion", "trim"],
  [/^(peeled|portioned|portion|portions)$/, "portion", "other"],
  [/^(ground|blend|grind)$/, "grind", "other"],
];
export interface Verb extends Record<Kind, string[]> {
  /** What's left of the search once the cutting words are out. */
  rest: string;
  /** Cutting words the vegetable choices don't cover, for them to describe. */
  other: string;
}
/** The cutting words in a search. "Peeled and diced" is two of them. */
export function readVerb(query: string): Verb | undefined {
  const all = fold(query.replace(/pre-? ?cut/gi, "precut")).split(" ");
  const said = all.flatMap((word) => VERBS.filter(([typed]) => typed.test(word)).map(([, meat, vegetables]) => ({ word, meat, vegetables })));
  if (said.length === 0) return undefined;
  const rest = all.filter((word) => !said.some((one) => one.word === word)).join(" ");
  return {
    rest: rest.replace(/^(and|or) | (and|or)$/g, ""),
    meat: [...new Set(said.map(({ meat }) => meat))],
    vegetables: [...new Set(said.map(({ vegetables }) => vegetables))],
    other: said.filter(({ vegetables }) => vegetables === "other").map(({ word }) => word).join(", "),
  };
}

/**
 * Their own words go along too, so "sliced onions" arrives as sliced.
 * `of` is for "shredded lettuce": the form asks which lettuce.
 */
export function cutLink(base: string, verb?: Verb, kind: Kind = kindOf(base) ?? "meat", more: { words?: string; size?: string; of?: string } = {}) {
  const params = new URLSearchParams();
  if (kind === "vegetables") params.set("kind", kind);
  if (base) params.set("item", base);
  else if (more.of) params.set("of", more.of);
  if (verb) params.set("how", verb[kind].join("."));
  // "80/20" is a blend, not a size.
  const blend = kind === "meat" && verb?.meat.includes("grind") && /^\d+\/\d+$/.test(more.size ?? "") ? more.size : "";
  const tell = blend || (kind === "vegetables" && verb?.other);
  if (tell) params.set("tell", tell);
  if (more.size && !blend) params.set("size", more.size);
  if (more.words) params.set("for", more.words.trim());
  return `${BASE}/cut?${params}`;
}

/** The names on the form that are a kind of this: "lettuce" is six of them. */
export function kindsOf(what: string, kind: Kind): string[] {
  const has = words(what);
  if (has.length === 0 || !has[0]) return [];
  return KINDS[kind].groups.flatMap(({ names }) => names).filter((name) => has.every((word) => words(name).includes(word)));
}
