import { ruledOut } from "../../kit/guard.ts";
import type { Found } from "./find.ts";
import type { Product } from "./hours";
import { has, list, sizesIn } from "./words.ts";

/**
 * "Tea in cans only", "Dial bar soap 8 pack only", "chips, just plain Lay's": what they limit the order to holds for every row and
 * for every option in a row. It only takes away. A pack we don't print stays, as closest, only when nothing here prints the one they want.
 */
const ONLY = /\b(?:only|just|strictly|solely|exclusively|nothing but|(?:has|have|got|needs?) to be|must be|gotta be)\b/i;
/** "Only if you have it", "not just cans". */
const NOT_A_LIMIT = /\b(?:if|unless|not (?:just|only)|or else|otherwise|either way)\b/i;
const HOLDERS: [string, string][] = [
  ["can", String.raw`cans|canned|(?:in (?:a |the )?|the |a )can(?! (?:you|i|we|u|they)\b)`],
  ["bottle", "bottles?|bottled"],
  ["jar", "jars?"],
  ["tub", "tubs?"],
  ["carton", "cartons?"],
  ["pouch", "pouch(?:es)?"],
  ["bag", "bags?|bagged"],
];
const HOLDER = new RegExp(String.raw`(?<!\d ?x? ?|\b(?:a|one|two|three|four|five|six|ten|dozen|few) |-)(?:\b(?:small|large|little|big) )?\b(?:${HOLDERS.map(([, words]) => words).join("|")})\b(?! of\b)`, "gi");
const PRINTED = HOLDERS.map(([name]) => [name, new RegExp(String.raw`\b${name}(?:s|es|ned|d|ged)?\b`, "i")] as const);
const holdersIn = (text: string) => PRINTED.filter(([, word]) => word.test(text)).map(([name]) => name);

/** One size, one way to write it: 1 lb is 16 oz, and 8 ct is an 8 pack. */
const same = (size: string): [n: number, unit: string] => {
  const [, n = "0", unit = ""] = /^([\d.]+)(\D+)$/.exec(size) ?? [];
  const [times, base] = { lb: [16, "oz"], kg: [1000, "g"], l: [1000, "ml"], ct: [1, "pk"] }[unit] ?? [1, unit];
  return [Number(n) * Number(times), String(base)];
};

interface Limit {
  holders: string[];
  sizes: string[];
  /** Flavors and the like, any one of them: "crystals, only lavender". */
  sorts?: string[][];
}
type Fit = "yes" | "no" | "unsaid";
const fitSizes = (wanted: string[], prints: string[]): Fit => {
  const wants = wanted.map(same);
  const has = prints.map(same).filter(([, unit]) => wants.some(([, other]) => other === unit));
  if (has.length === 0) return "unsaid";
  return has.some(([n]) => wants.some(([other]) => other === n)) ? "yes" : "no";
};

/** Each thing a row could be: one of its kinds, or one of its packs ("3 pack and 8 pack"). */
export const packsOf = (p: Product): string[] => {
  const packs = (p.pack ?? "").split(" and ");
  return packs.length > 1 && packs.every((one) => sizesIn(one).length > 0) ? packs : [];
};
function fits(p: Product, one: string, { holders, sizes, sorts }: Limit): Fit {
  if (sorts) return sorts.some((sort) => has(list(one), sort) || (!p.kinds && has(list(p.name), sort))) ? "yes" : "no";
  const says = [one, `${p.name} ${p.pack ?? ""}`, p.is.join(" ")].map(holdersIn).find((found) => found.length > 0);
  const holder: Fit = holders.length === 0 ? "yes" : !says ? "unsaid" : says.some((name) => holders.includes(name)) ? "yes" : "no";
  let size: Fit = "yes";
  if (sizes.length > 0) {
    const own = sizesIn(one);
    // "1 L or small carton": beside a kind that gives its size, the other one isn't that size.
    if (own.length === 0 && p.kinds?.some((kind) => sizesIn(kind).length > 0)) size = "no";
    else size = fitSizes(sizes, own.length > 0 ? own : sizesIn(p.pack ?? ""));
  }
  return [holder, size].includes("no") ? "no" : [holder, size].includes("unsaid") ? "unsaid" : "yes";
}
function narrow(p: Product, limit: Limit, want: Fit): Product | undefined {
  const packs = packsOf(p);
  if (p.kinds) {
    const kinds = p.kinds.filter((kind) => fits(p, kind, limit) === want);
    return kinds.length === p.kinds.length ? p : kinds.length > 0 ? { ...p, kinds } : undefined;
  }
  if (packs.length > 0) {
    const left = packs.filter((pack) => fits(p, pack, limit) === want);
    return left.length === packs.length ? p : left.length > 0 ? { ...p, pack: left.join(" and ") } : undefined;
  }
  return fits(p, "", limit) === want ? p : undefined;
}

const FILLER = /\b(?:please|pls|plz|thanks|thank you|we|i|need|want|wanted|get|send|me|us|the|a|an|in|of|for|with|that|come|comes|it|them|ones?|size|sizes|but|order|cases?|cs|do|you|have|can|my|our|some|any)\b/gi;
const LETTERS = /[a-z]{3}/i;
/** The parts of an order. "Cans or bottles only" stays in one piece. */
const partsOf = (text: string) => {
  const joined = text.replace(/['’]/g, "’").replace(new RegExp(String.raw`(${HOLDER.source}) (?:and|&) (?=${HOLDER.source})`, "gi"), "$1 or ");
  return joined.split(/[,;\n!?()]|\.(?!\d)|\b(?:and|plus|also|then)\b|(?=\b(?:but|no|not|except|without)\b)/i).map((part) => part.trim()).filter(Boolean);
};
type Search = (text: string) => Found;

/** The order's limits on a pack: which rows each is about, and what it holds them to. */
function limitsOf(text: string, search: Search, rows: Product[]) {
  const parts = partsOf(text);
  // "Crystals only lavender", "shakes, vanilla only": a kind that a row here prints, and nothing else in the words.
  const sortIn = (said: string) => {
    const words = list(said.replace(HOLDER, " ").replace(/\b\d+(?:\.\d+)?[\s-]?[a-z]*\b/gi, " ").replace(FILLER, " "));
    return words.length > 0 && rows.some((p) => p.kinds?.some((kind) => has(list(kind), words))) ? words : undefined;
  };
  const sorted = (part: string) => {
    const [, before = "", after = ""] = /^(.*?)\b(?:only|just|strictly|nothing but)\b(.*)$/i.exec(part) ?? [];
    const [late, early] = [sortIn(after), sortIn(before)];
    return late ? { sort: late, thing: before } : early && !LETTERS.test(after.replace(FILLER, " ")) ? { sort: early, thing: "" } : undefined;
  };
  const read = (part: string) => {
    if (!ONLY.test(part)) return undefined;
    const holders = [...part.matchAll(HOLDER)].flatMap(([word]) => holdersIn(word)).filter((name) => !ruledOut(text, name));
    const sizes = sizesIn(part.replace(/\b\d+(?:\.\d+)? ?[a-z]+ of\b/gi, " ")).filter((size) => !/^\d+(?:serving|inch)/.test(size));
    if (holders.length + sizes.length > 0) return { holders, sizes };
    // "No napkins, just cones": the cones are the order, not a kind of something else in it.
    const said = parts.some((one) => (one === part ? bare(sorted(part)?.thing ?? "") : bare(one))) ? sorted(part) : undefined;
    // "Only the strawberry and vanilla": the ones beside it count too.
    return said && { holders, sizes, sorts: [said.sort, ...parts.flatMap((one) => (one === part || /^(?:but|no|not|except|without)\b/i.test(one) ? [] : [sortIn(one) ?? []])).filter((sort) => sort.length > 0)] };
  };
  const bare = (part: string) => {
    const said = (ONLY.test(part) ? (sorted(part)?.thing ?? part) : part).replace(ONLY, " ").replace(HOLDER, " ").replace(/\b\d+(?:\.\d+)?[\s-]?[a-z]*\b/gi, " ").replace(FILLER, " ").replace(/\s+/g, " ").trim();
    return LETTERS.test(said) && !/^(?:no|not|except|without)\b/i.test(said) ? said : "";
  };
  const ids = (said: string) => {
    const { items, like } = search(said);
    return [...items, ...like].map(({ id }) => id);
  };
  return parts.flatMap((part, at) => {
    const limit: Limit | undefined = read(part);
    if (!limit) return [];
    const own = bare(part) ? at : Math.max(-1, ...parts.slice(0, at).flatMap((one, i) => (bare(one) ? [i] : [])));
    const about = own < 0 ? [] : ids(bare(parts[own] ?? ""));
    // "Tea in cans only, and the taro milk tea": asked for by itself, whatever it comes in.
    // Looked up only if a row is about to go.
    let known: Set<string> | undefined;
    const apart = () => (known ??= new Set(parts.flatMap((one, i) => (i === own || i === at || !bare(one) || read(one) ? [] : ids(bare(one))))));
    return [{ limit, holds: (p: Product) => (about.length === 0 || about.includes(p.id)) && !apart().has(p.id) }];
  });
}

/** "Chips, just plain Lay's": the last word on chips. What they named besides stays. */
function lastWord(text: string, search: Search, rows: Product[]): Product[] {
  const parts = partsOf(text);
  let left = rows;
  for (const [at, part] of parts.entries()) {
    if (at === 0) continue;
    const said = /^(?:but )?(?:(?:we |i )?(?:just|only|strictly|nothing but)(?: (?:want|need|the))*) (.+)$/i.exec(part)?.[1] ?? /^(?:the )?(.+?) only(?: (?:please|pls|thanks))*$/i.exec(part)?.[1];
    if (!said) continue;
    const { items, whole, unsure, untold } = search(said);
    if (!whole || unsure || untold || items.length === 0) continue;
    const last = new Map(items.map((p) => [p.id, p]));
    const groups = new Set(items.map(({ group }) => group));
    if (left.every((p) => !groups.has(p.group) || last.get(p.id)?.kinds?.length === p.kinds?.length && last.has(p.id))) continue;
    const besides = new Set<string>();
    for (const [i, one] of parts.entries()) {
      if (i === at || /^(?:no|not|except|without|but (?:no|not))\b/i.test(one) || !LETTERS.test(one)) continue;
      const theirs = search(one).items.map(({ id }) => id);
      if (![...last.keys()].every((id) => theirs.includes(id))) for (const id of theirs) besides.add(id);
    }
    left = left.flatMap((p) => {
      if (besides.has(p.id) || !groups.has(p.group)) return [p];
      const one = last.get(p.id);
      return one ? [one.kinds && p.kinds && one.kinds.length < p.kinds.length ? one : p] : [];
    });
  }
  // A last word that fits nothing they were shown wasn't about these rows.
  return left.length > 0 ? left : rows;
}

export function onlyThese(text: string, found: Found, search: Search): Found {
  if (!ONLY.test(text) || text.length > 400 || NOT_A_LIMIT.test(text) || found.items.length + found.like.length === 0) return found;
  let { items, like } = found;
  items = lastWord(text, search, items);
  let [met, close] = [false, false];
  for (const { limit, holds } of limitsOf(text, search, [...items, ...like])) {
    const keep = (rows: Product[], want: Fit) => rows.flatMap((p) => {
        const left = narrow(p, limit, want);
        return left === p || !holds(p) ? [p] : (left ?? []);
      });
    const some = [...items, ...like].some((p) => holds(p) && narrow(p, limit, "yes"));
    [items, like] = [keep(items, some ? "yes" : "unsaid"), keep(like, some ? "yes" : "unsaid")];
    met ||= some;
    close ||= !some;
  }
  if (items.length === found.items.length && like.length === found.like.length && [...items, ...like].every((p, at) => p === [...found.items, ...found.like][at])) return close ? { ...found, whole: false } : found;
  if (items.length + like.length === 0) return { ...found, items, like, whole: false, known: false, refused: true };
  // Everything asked for is what's left: "Tea in cans only" is the one can.
  const all = met && !close && found.left.length + found.missing.length === 0 && partsOf(text).length === 1;
  if (all && items.length === 0) [items, like] = [like, []];
  return { ...found, items, like, whole: close ? false : found.whole || all };
}

/** Their limit leaves out every pack of the row they picked. */
export const outsideLimit = (text: string, p: Product, search: Search) =>
  ONLY.test(text) && text.length <= 400 && !NOT_A_LIMIT.test(text) && limitsOf(text, search, [p]).some(({ limit, holds }) => holds(p) && !narrow(p, limit, "yes") && !narrow(p, limit, "unsaid"));
