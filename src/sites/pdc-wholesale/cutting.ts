import { fold } from "../../kit/search";
import bases from "./bases.json";
import { BASE, type Item } from "./data";
import { readRequest } from "./request";
import { leftOver } from "./say";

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
  tell?: { label: string; like: string; must?: boolean };
}

export const KINDS = {
  meat: {
    label: "Meat",
    groups: [group("Beef", bases.beef, "Beef"), group("Pork", bases.pork, "Pork"), group("Chicken", bases.chicken), group("Duck and turkey", bases["duck-turkey"]), group("Lamb", bases.lamb)],
    ways: [
      { id: "portion", label: "Portioned", size: "10 oz steaks, 1 inch thick" },
      { id: "slice", label: "Sliced", size: "1/4 inch slices" },
      { id: "dice", label: "Diced", size: "1 inch cubes" },
      { id: "grind", label: "Ground, or a custom blend", ours: "Ground or a custom blend", size: "5 lb packs", tell: { label: "What’s in the blend", like: "chuck and brisket, 80/20" } },
      { id: "special", label: "A specialty cut", size: "5 lb each", tell: { label: "Which cut?", like: "bone in, tied for roasting", must: true } },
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
      { id: "other", label: "Another cut", size: "1/4 inch", tell: { label: "The cut you want", like: "thin slices for salads", must: true } },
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
  [/^(chopped|precut|prepped)$/, "dice", "chop"],
  [/^(diced|cubed|cubes)$/, "dice", "other"],
  [/^(sliced|shredded|julienned?|strips|slaw)$/, "slice", "other"],
  [/^(trimmed|cleaned)$/, "portion", "trim"],
  [/^(peeled|portioned|portion|portions)$/, "portion", "other"],
  [/^(ground|minced|blend|grind)$/, "grind", "other"],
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
 * From a search to the form, with everything they typed. What has a place on the form goes there: the item, the cut,
 * the size, how much and when. If any word is left over, the whole search goes too, for them to see and change.
 */
export function cutLink(base: string, kind: Kind = kindOf(base) ?? "meat", typed = "", of = "") {
  const request = readRequest(typed);
  const verb = readVerb(request.words);
  const params = new URLSearchParams();
  const set = (name: string, value?: string) => value && params.set(name, value);
  const blend = verb?.meat.includes("grind") && kind === "meat" ? (/\b\d\d\/\d\d\b/.exec(typed)?.[0] ?? "") : "";
  const tell = blend || (kind === "vegetables" ? (verb?.other ?? "") : "");
  const [front] = request.sizes;
  const weight = front?.order ? new RegExp(`${front.n}\\s*(?:#|[a-z]+)`, "i").exec(typed)?.[0] : "";
  const size = request.sizes.filter((one) => one !== front || !weight).filter((one) => !one.ratio).map((one) => one.typed).join(", ");
  const much = [[request.amount?.typed ?? weight, request.every].filter(Boolean).join(" "), request.when].filter(Boolean).join(", ");
  const ways = verb?.[kind] ?? [];
  if (kind === "vegetables") params.set("kind", kind);
  set("item", base);
  if (!base) set("of", of);
  set("how", ways.join("."));
  set("tell", tell);
  set("size", size);
  set("much", much);
  const there = [base || of, tell, size, much, ...KINDS[kind].ways.filter(({ id }) => ways.includes(id) && id !== "other").map(({ label }) => label)].join(" ");
  if (typed.trim() && leftOver(typed, there).length > 0) params.set("for", typed.trim());
  return `${BASE}/cut?${params}`;
}

export interface Order {
  item: string;
  /** Any number of them, and none until they pick. */
  ways: string[];
  /** The blend, or the cut that isn't on the form, by the choice it goes with. Sent only while that choice is picked. */
  tells: Record<string, string>;
  size: string;
  keep: string;
  /** How much, and when: "40 lb a week", "3 cases for Saturday". */
  much: string;
  /** What they typed on the list, when some of it has no box of its own. They can see it and change it. */
  typed: string;
  /** "Shredded lettuce" says lettuce, but not which. */
  of: string;
}
/** The form as a link from the list fills it in. */
export function startCut(params: URLSearchParams, blank: Order): { kind: Kind; order: Order } {
  const kind: Kind = params.get("kind") === "vegetables" ? "vegetables" : "meat";
  const [item, of, how] = [params.get("item") ?? "", params.get("of") ?? "", (params.get("how") ?? "").split(".")];
  const ways = KINDS[kind].ways.filter(({ id }) => how.includes(id));
  const told = ways.find(({ tell }) => tell);
  return {
    kind,
    order: {
      ...blank,
      item: kindOf(item) === kind ? item : "",
      of: kindsOf(of, kind).length > 0 ? of : "",
      ways: ways.map(({ id }) => id),
      tells: told ? { [told.id]: params.get("tell") ?? "" } : {},
      size: params.get("size") ?? "",
      much: params.get("much") ?? "",
      typed: params.get("for") ?? "",
    },
  };
}

/** The names on the form that are a kind of this: "lettuce" is six of them. */
export function kindsOf(what: string, kind: Kind): string[] {
  const has = words(what);
  if (has.length === 0 || !has[0]) return [];
  return KINDS[kind].groups.flatMap(({ names }) => names).filter((name) => has.every((word) => words(name).includes(word)));
}
