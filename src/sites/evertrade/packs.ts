import type { Item } from "./lib";

/**
 * Case packs. "20 sleeves of 50", "20 x 50", "20/50" and "1,000 per case" are ways to write one pack,
 * so they're read apart from sizes: a 50 in a pack is never 50 of anything else.
 */
export interface Pack {
  total?: number;
  by?: [number, number];
}

/** What a case is made of. "2 cases of" is how many to buy, so a case isn't one. */
const UNIT = "sleeves?|packs?|pks?|boxes|box|bags?|rolls?|sheets?";
/** Not the start of a code ("1400W") and not a size. */
const SIZE = `(?:(?=\\s*(?:pcs?|ct|counts?|each|ea)\\b)|(?![\\w:,]|-\\w))(?!\\s*(?:oz|ounces?|inch|in\\b|"|″|mm|gal|lb|mic|\\d|[x×/.]))`;
const number = (text: string) => Number(text.replace(/,/g, ""));
const N = "(\\d[\\d,]*)";

/** Every way one item's pack can be told: the case total, and what it's made of. */
function packsOf(one: Item): { totals: Set<number>; by: Set<string> } {
  const text = (one.pack ?? "").replace(/(\d),(?=\d{3})/g, "$1");
  const totals = new Set<number>();
  const by = new Set<string>();
  const pair = (a: number, b: number) => {
    by.add(`${a}x${b}`);
    totals.add(a * b);
  };
  for (const [, n] of text.matchAll(/(\d+)(?: (?:rolls|lids|kits))?(?= per | lids| kits|$)/g)) totals.add(Number(n));
  for (const [, a, b] of text.matchAll(/(\d+) (?:\w+ of|×) (\d+)/g)) pair(Number(a), Number(b));
  const inner = /(\d+) per (?:box|roll|pack), (\d+) \w+ per (?:case|carton)/.exec(text);
  if (inner) pair(Number(inner[2]), Number(inner[1]));
  const rolls = /(\d+) rolls per case, (\d+) per roll/.exec(text);
  if (rolls) pair(Number(rolls[1]), Number(rolls[2]));
  const bare = /^([\d]+)\/(\d+)(?= per|\/)|^(\d+)(?= \()/.exec(text);
  if (bare?.[3]) totals.add(Number(bare[3]));
  else if (bare) pair(Number(bare[1]), Number(bare[2]));
  const dozen = /(\d+) dozen per/.exec(text);
  if (dozen) pair(Number(dozen[1]), 12);
  return { totals, by };
}

export function hasPack(one: Item, want: Pack): boolean {
  const { totals, by } = packsOf(one);
  if (want.by) return by.has(want.by.join("x")) || by.has([...want.by].reverse().join("x"));
  return totals.has(want.total!);
}

/** Takes the packs out of a search. What's left is the item. `sized` says a pair like 12x200 is a size on the list. */
export function readPacks(text: string, sized: (pair: string) => boolean, items: Item[], isCode: (n: string) => boolean = () => false): { rest: string; packs: Pack[] } {
  const packs: Pack[] = [];
  const take = (pack: Pack) => {
    packs.push(pack);
    return " ";
  };
  const listed = (pack: Pack) => items.some((one) => hasPack(one, pack));
  const rest = text
    .replace(new RegExp(`${N}\\s*(?:${UNIT})\\s*(?:of|x|×)\\s*${N}${SIZE}(?:\\s*(?:pcs?|ct|counts?|each|ea)\\b)?(?:\\s*(?:per|a|\\/)\\s*(?:case|cs|carton|ctn)\\b)?`, "gi"), (all, a: string, b: string) => (isCode(b) ? all : take({ by: [number(a), number(b)] })))
    .replace(new RegExp(`${N}\\s*(?:pcs?\\.?|pieces|ct|counts?|lids|cups|rolls)?\\s*(?:\\/|\\bper\\b|\\ba\\b|\\bto a\\b|\\bin a\\b)\\s*(?:case|cs|carton|ctn|box|bx)\\b`, "gi"), (_, n: string) => take({ total: number(n) }))
    .replace(new RegExp(`\\b(?:case|carton|box) of ${N}${SIZE}`, "gi"), (all, n: string) => (!isCode(n) && (number(n) > 12 || listed({ total: number(n) })) ? take({ total: number(n) }) : all))
    .replace(/(?<![\w./#×-])(\d{1,3})\s*(?:x|×|\/|by)\s*(\d{2,4})(?:\s*(?:ct|pcs?|counts?)\b)?(?![\w./×-]|\s*(?:x|×|"|″|in\b|inch|oz|mm|gal))/gi, (all, a: string, b: string) => {
      const pack: Pack = { by: [Number(a), Number(b)] };
      // "12x12 clamshell" is a box 12 inches a side.
      if (a === b && Number(a) < 25 && /\b(?:box(?:es)?|clamshells?|hinged|containers?|to[- ]?go|take ?out|trays?)\b/i.test(text)) return all;
      return !sized(`${Number(a)}x${Number(b)}`) && listed(pack) ? take(pack) : all;
    })
    .replace(new RegExp(`${N}\\s*rolls\\b`, "gi"), (all, n: string) => (listed({ total: number(n) }) ? take({ total: number(n) }) : all));
  return { rest: rest.replace(/\s+/g, " ").trim(), packs };
}
