import { fold } from "../../kit/search";
import bases from "./bases.json";
import { BASE, fullName, type Item } from "./data";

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

/** "Sliced", "diced", "under our label": what a buyer types when the work is the point. */
const WORK =
  /^(?:chopped|precut|prepped|diced?|dicing|cubed?|cubing|sliced?|slicing|shred(?:ded|ding)?|julienned?|strips|slaw|trim(?:med|ming)?|cleaned|peel(?:ed|ing)?|portion(?:s|ed|ing)?|minced?|blend(?:ed)?|grind|ground|butterfl(?:y|ied)|repack(?:ed|ing)?|cut|cuts|thin(?:ly)?|custom|private|labels?|labell?ed)$/;
export interface Work {
  /** What's left of the search once the cutting words are out. */
  rest: string;
  /** Ground or blended, which is only done with meat. */
  grind: boolean;
}
export function readWork(query: string): Work | undefined {
  // "Shrimp, tail off" isn't a tail.
  const all = fold(query.replace(/pre-? ?cut/gi, "precut").replace(/\b(?:tails?|heads?|shells?) (?:on|off)\b/gi, " ")).trim().split(/\s+/);
  // "Can you chop onions" is work. "Pork chop" isn't.
  const is = (word: string, i: number) => WORK.test(word) || (word === "chop" && i === 0);
  const said = all.filter(is);
  if (said.length === 0) return undefined;
  const rest = all.filter((word, i) => !is(word, i)).join(" ").replace(/^(?:(?:and|or|the|some|with|our|your|under) )+|(?: (?:and|or|the|for me|with|our|your|under))+$/g, "");
  return { rest, grind: said.some((word) => /^(?:ground|minced?|blend|grind)/.test(word)) };
}

/** Words in a cut's name that can't say on their own what it is. */
const NOT_ALONE = new Set("bone in boneless whole ground red green white yellow leaf back baby top short st louis butter root stalk flank steak party chicken beef pork lamb turkey duck meat sweet snow snap sugar".split(" "));
const ANIMAL = /^(?:beef|pork|chicken|duck|turkey|lamb)$/;
const NAMES = (Object.keys(KINDS) as Kind[]).flatMap((kind) => KINDS[kind].groups.flatMap(({ label, names }) => names.map((name) => ({ name, has: new Set(words(`${name} ${label === "Chicken" ? label : ""}`)) }))));
/** What a search with a cutting word can start from: the names on the form with the most of its words. "Sliced beef" is all of the beef. */
export function basesIn(text: string): string[] {
  const said = [...new Set(words(text))];
  const animal = said.filter((word) => ANIMAL.test(word));
  const inside = NAMES.filter(({ has }) => animal.length === 0 || animal.some((one) => has.has(one)));
  const nouns = said.filter((word) => !NOT_ALONE.has(word) && inside.some(({ has }) => has.has(word)));
  if (nouns.length === 0) return inside.length < NAMES.length ? inside.map(({ name }) => name) : [];
  const scored = inside.map(({ name, has }) => ({ name, score: nouns.some((word) => has.has(word)) ? said.filter((word) => has.has(word)).length : 0 }));
  const best = Math.max(...scored.map(({ score }) => score));
  return scored.filter(({ score }) => score === best).map(({ name }) => name);
}

/** From a search to the form: the meat or vegetable they tapped, and all they typed, in the question box. The rest is theirs to fill in. */
export function cutLink(base: string, typed = "", kind: Kind = kindOf(base) ?? "meat") {
  const params = new URLSearchParams();
  if (kind === "vegetables") params.set("kind", kind);
  if (base) params.set("item", base);
  if (typed.trim()) params.set("for", typed.trim());
  return `${BASE}/cut?${params}`;
}

/** From one item to the form, by the name and pack it's listed with, so a grade like Medium or Large isn't lost. */
export function cutFrom(item: Item, base: string, typed = "") {
  const listed = new URLSearchParams({ listed: fullName(item) });
  if (item.pack) listed.set("pack", item.pack);
  return `${cutLink(base, typed)}&${listed}`;
}

export interface CutTo {
  /** What to call it: the cut's own name, or "Meat" when there are too many to choose for the buyer. */
  name: string;
  kind: Kind;
  to: string;
}
/** The form with nothing picked, when they're the one to say what it starts from. */
export const cutForm = (kind: Kind, typed: string): CutTo => ({ name: KINDS[kind].label, kind, to: cutLink("", typed, kind) });
export function cutLinks(bases: string[], typed: string): CutTo[] {
  if (bases.length <= 4) return bases.map((name) => ({ name, kind: kindOf(name) ?? "meat", to: cutLink(name, typed) }));
  return [...new Set(bases.map((name) => kindOf(name) ?? "meat"))].map((kind) => cutForm(kind, typed));
}

export interface Order {
  item: string;
  /** The item they came from on the list, offered first under "Start with". */
  listed?: { name: string; pack: string };
  /** Any number of them, and none until they pick. */
  ways: string[];
  /** The blend, or the cut that isn't on the form, by the choice it goes with. Sent only while that choice is picked. */
  tells: Record<string, string>;
  size: string;
  keep: string;
  /** How much, and when: "40 lb a week", "3 cases for Saturday". */
  much: string;
  /** Their question, word for word: what they typed on the list, or what they left in the question sheet. It outlasts any change on the form. */
  typed: string;
  /** Our plain question, while it's still inside theirs, and where it starts. */
  ours: string;
  at: number;
  /** What they took off the message. The form starts from nothing until they put it back or pick again. */
  off?: { item: string; listed?: { name: string; pack: string }; gone?: { before: string; after: string; at: number } };
}
/** The same link with the question as it stands in the sheet, even when they've emptied it. Undefined leaves it out. */
export function withDraft(to: string, draft: string | undefined) {
  const [page = "", asked = ""] = to.split("?");
  const params = new URLSearchParams(asked);
  if (draft === undefined) params.delete("for");
  else params.set("for", draft);
  return `${page}?${params}`;
}
/** The same link once they've taken the item off the message. */
export function withoutItem(to: string) {
  const [page = "", asked = ""] = to.split("?");
  const params = new URLSearchParams(asked);
  for (const one of ["item", "listed", "pack"]) params.delete(one);
  return `${page}?${params}`;
}
/** The form as a link from the list opens it. */
export function startCut(params: URLSearchParams, blank: Order): { kind: Kind; order: Order } {
  const kind: Kind = params.get("kind") === "vegetables" ? "vegetables" : "meat";
  const base = params.get("item") ?? "";
  const item = kindOf(base) === kind ? base : "";
  const name = params.get("listed") ?? "";
  const same = item !== "" && name.length < 120 && words(item).some((word) => words(name).includes(word));
  const listed = same ? { name, pack: (params.get("pack") ?? "").slice(0, 60) } : undefined;
  return { kind, order: { ...blank, item: listed?.name ?? item, ...(listed && { listed }), typed: params.get("for") ?? "" } };
}
