/**
 * Search on `/`. A business is found by what it's called, then by what it is, then by what it sells.
 * No imports, so find.test.mjs can run it as it is.
 */
export interface Findable {
  id: string;
  label: string;
  name: string;
  kind: string;
}

/**
 * From card.json, each a list with semicolons. A card says what its site says: `names`, `is` and
 * `words` are printed there word for word (find.test.mjs checks), because the caption repeats them.
 * What people might type instead goes in brackets: "dish liquid (dish soap, detergent)".
 */
export interface Words {
  /** What the site calls the business. */
  names?: string;
  /** What else people call it. Found, never repeated. */
  find?: string;
  /** Who it is and who it sells to. */
  is?: string;
  /** What's on the site. */
  words?: string;
}

export interface Hit<T> {
  item: T;
  /** What matched, when the caption doesn't already say it. */
  note?: string;
}

/** Said around what they're after. Every one of these businesses is in Guam, so that says nothing either. */
const FILLER = new Set(
  ("a an and the of for in on at to with near by from guam gu island me my i we us you your where what who which that is are do does can could there any anyone some have has " +
    "find buy get sell selling sold carry order need want looking look best good cheap fresh company business site website inc co ltd llc please").split(" "),
);
/** Most of these are wholesalers, and all are local, so these only count on their own. */
const SOFT = new Set(["wholesale", "local"]);
/** Real words that are a letter from something a card says. "Party" isn't "patty", "Pampers" isn't "paper", and a salon isn't salmon. */
const NOT_SLIPS = new Set(["party", "pamper", "salon"]);
const NUMBERS = "zero one two three four five six seven eight nine ten eleven twelve".split(" ");
/** Two spellings of one thing, after plurals are dealt with. */
const SAME = new Map(Object.entries({
  doughnut: "donut", veggy: "vegetable", veg: "vegetable", catsup: "ketchup", yoghurt: "yogurt", cafe: "coffee shop",
  fishy: "fish", tee: "tea", mayo: "mayonnaise", fridge: "refrigerator", tp: "toilet paper", bbq: "barbecue", takeout: "take out", togo: "to go",
  mtn: "mountain", whisky: "whiskey", kimchee: "kimchi",
}));

function single(word: string): string {
  let w = word;
  if (w.length > 4 && w.endsWith("ies")) w = `${w.slice(0, -3)}y`;
  else if (w.length > 4 && /(?:ss|x|z|ch|sh|o)es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 2 && /[^su]s$/.test(w)) w = w.slice(0, -1);
  return w.length > 4 && w.endsWith("ie") ? `${w.slice(0, -2)}y` : w;
}

const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const respelled = (word: string) => SAME.get(word) ?? word;

/** The words of a name or a search, spelled one way: "S.P.E." and "s p e", "5 star" and "Five Star", "7up" and "7 UP". */
export function wordsOf(text: string): string[] {
  return plain(text)
    .replace(/['’‘.]/g, "")
    .replace(/\b([a-z])\s?&\s?([a-z])/g, "$1$2")
    // Not a beer, not dog food, and not a bag of chips.
    .replace(/\b(hot|corn) dog/g, "$1dog")
    .replace(/\broot beer/g, "rootbeer")
    .replace(/\bchocolate chip/g, "chocolate chocochip")
    .replace(/(\d)(?=[a-z])|([a-z])(?=\d)/g, "$1$2 ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/(?<![\p{L}\p{N}])\p{L}(?: \p{L})+(?![\p{L}\p{N}])/gu, (letters) => letters.replaceAll(" ", ""))
    .trim()
    .split(" ")
    .filter(Boolean)
    .flatMap((word) => respelled(NUMBERS[Number(word)] ?? single(word)).split(" "));
}

const core = (words: string[]) => words.filter((word) => !FILLER.has(word));
/** A list from card.json, in the site's words. */
export const listed = (text = "") => text.split(";").map((part) => part.trim()).filter(Boolean);
/** "Dish liquid (dish soap, detergent)": the part the site says, and the rest. */
export function bracketed(text: string): { shown: string; others: string[] } {
  const [, shown = text, others = ""] = /^(.*?)\s*\((.*)\)$/.exec(text) ?? [];
  return { shown, others: others.split(",").map((other) => other.trim()).filter(Boolean) };
}

interface Phrase {
  text: string;
  words: string[];
  /** How much more it says than was asked, so the plainest match comes first. */
  size: number;
}
const phrase = (text: string): Phrase => {
  const words = core(wordsOf(text));
  return { text, words, size: words.length };
};
/** One for the site's own words, and one for each thing people might say instead, or along with them: "frozen chicken". */
function phrases(list?: string): Phrase[] {
  return listed(list).flatMap((part) => {
    const { shown, others } = bracketed(part);
    const said = phrase(shown);
    return [said, ...others.map(phrase).map(({ words, size }) => ({ text: shown, words: [...words, ...said.words], size }))];
  });
}

interface Entry {
  names: Phrase[];
  /** Of the names, the first two are printed on the card, and the ones from here on aren't on the site. */
  nicknames: number;
  kind: Phrase;
  is: Phrase[];
  has: Phrase[];
  /** Every word in the caption. */
  seen: string[];
  /** What it's called, what it is and who it's for. */
  about: string[];
  all: Set<string>;
}
const entries = new Map<string, Entry>();

function entryOf(item: Findable, extra: Words | undefined): Entry {
  const key = [item.id, item.label, item.kind, extra ? 1 : 0].join("|");
  const known = entries.get(key);
  if (known) return known;
  const official = [item.label, item.name, ...listed(extra?.names)];
  const names = [...official, ...listed(extra?.find)].map(phrase);
  const kind = phrase(item.kind);
  const is = phrases(extra?.is);
  const has = phrases(extra?.words);
  const about = [...names, kind, ...is].flatMap((p) => p.words);
  const entry = { names, nicknames: official.length, kind, is, has, seen: [...names[0]!.words, ...kind.words], about, all: new Set([...about, ...has.flatMap((p) => p.words)]) };
  entries.set(key, entry);
  return entry;
}

/** Letters added, dropped, changed or swapped to turn one word into the other. */
function slips(a: string, b: string): number {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      let best = Math.min(last[j]! + 1, row[j - 1]! + 1, last[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, before[j - 2]! + 1);
      row.push(best);
    }
    before = last;
    last = row;
  }
  return last[b.length]!;
}

/** Lower is better. Whole words only, except in what a business is called. */
interface Match {
  rank: number;
  note?: string;
  /** Only part of a name that isn't on the card: "tea" and "Team Guam", "supplies" and "Island Supply Co." */
  partial?: boolean;
}
type Same = (word: string, asked: string) => boolean;
const exactly: Same = (word, asked) => word === asked;

/** The words asked for that aren't in these, however either is spaced: "icecream", "pan de sal", "spare ribs", "kim chee". */
function missing(asked: string[], words: string[], same: Same): string[] {
  const left: string[] = [];
  for (let i = 0; i < asked.length; ) {
    let used = words.some((w) => same(w, asked[i]!)) ? 1 : 0;
    for (let n = 2; n <= 3 && !used; n += 1) {
      if (i + n <= asked.length && words.includes(respelled(asked.slice(i, i + n).join("")))) used = n;
      else if (words.some((_, at) => at + n <= words.length && words.slice(at, at + n).join("") === asked[i])) used = 1;
    }
    if (!used) left.push(asked[i]!);
    i += used || 1;
  }
  return left;
}
const holds = (asked: string[], words: string[], same: Same = exactly) => missing(asked, words, same).length === 0;
/** "Rice, eggs, milk…": a list longer than this isn't one search. */
const MOST_PARTS = 6;
const says = (text: string) => `On the site: ${text}`;

function byName(entry: Entry, asked: string[]): Match | null {
  const typed = asked.join("");
  let best: Match | null = null;
  entry.names.forEach(({ text, words }, n) => {
    for (let at = 0; at < words.length; at += 1) {
      const rest = words.slice(at);
      if (!rest.join("").startsWith(typed)) continue;
      const whole = rest.some((_, end) => rest.slice(0, end + 1).join("") === typed);
      const rank = at > 0 ? 2 : whole && words.join("") === typed ? 0 : 1;
      if (best && rank >= best.rank) continue;
      const note = n < 2 || holds(asked, entry.seen) ? undefined : n < entry.nicknames ? says(text) : byWords(entry, asked, exactly)?.note;
      best = { rank, note, partial: (!whole || at > 0) && n >= 2 };
    }
  });
  return best;
}

/** The shortest of the phrases that has the words in it. */
const closest = (from: Phrase[], test: (words: string[]) => boolean) => from.filter((p) => test(p.words)).sort((a, b) => a.size - b.size)[0];

function byWords(entry: Entry, asked: string[], same: Same): Match | null {
  const all = (words: string[]) => holds(asked, words, same);
  if (all(entry.kind.words)) return { rank: 3 };
  const told = all(entry.seen);
  const is = closest(entry.is, all);
  if (is) return { rank: 4, note: told ? undefined : says(is.text) };
  const has = closest(entry.has, all);
  if (has) return { rank: has.size <= asked.length ? 5 : 6, note: told ? undefined : says(has.text) };
  if (told) return { rank: 7 };
  // "Bread for hotels": one thing it has, for the people it's for. Never two things: ube and ice cream aren't ube ice cream.
  const thing = closest(entry.has, (words) => {
    const rest = missing(asked, words, same);
    return rest.length < asked.length && holds(rest, entry.about, same);
  });
  if (thing) return { rank: 7, note: says(thing.text) };
  if (!all(entry.about)) return null;
  const about = closest(entry.is, (words) => missing(asked, words, same).length < asked.length);
  return { rank: 7, note: about && says(about.text) };
}

const sorted = <T>(found: { item: T; match: Match | null }[]): Hit<T>[] =>
  found
    .filter((row): row is { item: T; match: Match } => row.match !== null)
    .sort((a, b) => a.match.rank - b.match.rank)
    .map(({ item, match }) => ({ item, note: match.note }));

/** As long as the field takes. A link with a search in it can carry more. */
export const LONGEST = 80;

/** Best first: the name itself, names that start that way, what it is, then what it sells. Ties keep the page's order. */
export function findPieces<T extends Findable>(items: readonly T[], query: string, extra: Record<string, Words> = {}): Hit<T>[] {
  const typed = query.slice(0, LONGEST);
  const hits = search(items, typed, extra);
  if (!/\bfresh\b/i.test(typed)) return hits;
  // "Fresh fish": the captions that say fresh come first, and one that says frozen isn't an answer.
  const thawed = hits.filter(({ note }) => !/\bfrozen\b/i.test(note ?? ""));
  const fresh = ({ note }: Hit<T>) => Number(!/\bfresh\b/i.test(note ?? ""));
  return thawed.sort((a, b) => fresh(a) - fresh(b));
}

function search<T extends Findable>(items: readonly T[], query: string, extra: Record<string, Words>): Hit<T>[] {
  const said = core(wordsOf(query));
  const hard = said.filter((word) => !SOFT.has(word));
  const asked = hard.length > 0 ? hard : said;
  if (asked.length === 0) return items.map((item) => ({ item }));
  const rows = items.map((item) => ({ item, entry: entryOf(item, extra[item.id]) }));

  const names = rows.map(({ entry }) => byName(entry, asked));
  const whole = rows.map(({ entry }) => byWords(entry, asked, exactly));
  const known = whole.some(Boolean);
  const first = rows.map(({ item }, i) => {
    const name = names[i];
    return { item, match: name && !(name.partial && known) ? name : whole[i]! };
  });
  if (known) return sorted(first);

  // "Donuts and coffee": the places with both, or failing that with either.
  const parts = [...new Set(query.split(/\s+(?:and|or|plus)\s+|[,;&+/]/i).map((part) => part.trim()))].filter((part) => core(wordsOf(part)).length > 0).slice(0, MOST_PARTS);
  if (parts.length > 1 && !names.some(Boolean)) {
    const each = parts.map((part) => new Map(search(items, part, extra).map((hit) => [hit.item, hit])));
    const got = items.map((item) => ({ item, hits: each.flatMap((found) => found.get(item) ?? []) }));
    const most = Math.max(...got.map((row) => row.hits.length));
    if (most > 0) {
      return got
        .filter((row) => row.hits.length === most)
        .map(({ item, hits }) => {
          const notes = [...new Set(hits.flatMap(({ note }) => note?.replace(says(""), "") ?? []))].slice(0, 2);
          return { item, note: notes.length > 0 ? says(notes.join(", ")) : undefined };
        });
    }
  }

  // Still typing: "past" is on its way to pasta or pastries.
  const last = asked.at(-1)!;
  if (last.length > 1) {
    // Against the letters typed, not what's left without a plural: "gas" isn't on its way to Gatorade, or "shoes" to short ribs.
    const end = plain(query).match(/[\p{L}\p{N}]+/gu)?.at(-1) ?? "";
    const soFar = single(end) === last ? end : last;
    // "Doughnu" is on its way to "doughnut", which is kept as "donut".
    const coming = last.length > 2 ? [...SAME].filter(([from]) => from.startsWith(soFar)).map(([, to]) => to.split(" ")[0]) : [];
    const starting = rows.map(({ entry }) => byWords(entry, asked, (word, a) => word === a || (a === last && (word.startsWith(soFar) || coming.includes(word)))));
    const both = first.map(({ item, match }, i) => ({ item, match: match ?? starting[i]! }));
    if (both.some((row) => row.match)) return sorted(both);
  } else if (first.some((row) => row.match)) return sorted(first);
  else if (asked.length === 1) return items.map((item) => ({ item }));

  // Misspelled. A short word is more likely another word than a slip: "poke" isn't "Coke".
  const letters = (text: string) => plain(text).replace(/[^\p{L}\p{N}]/gu, "");
  const run = asked.join("");
  const off = (typed: string, name: string) => (Math.min(typed.length, name.length) > 4 && (typed.length > 5 || typed[0] === name[0]) ? slips(typed, name) : Infinity);
  const near = rows.map(({ item, entry }) => {
    // With and without the ending a plural would lose: "ambrose" is one letter from "Ambros", and two from "ambro".
    const byWhole = Math.min(...entry.names.flatMap(({ text, words }) => [off(letters(query), letters(text)), ...words.map((_, end) => off(run, words.slice(0, end + 1).join("")))]));
    if (byWhole <= Math.max(1, Math.floor(run.length / 4))) return { item, total: byWhole, match: { rank: byWhole } as Match };
    let total = 0;
    const meant: string[] = [];
    for (const word of asked) {
      if (NOT_SLIPS.has(word)) return { item, total: Infinity, match: null };
      const options = [...entry.all].filter((w) => w[0] === word[0]).map((w) => ({ w, n: slips(word, w) })).sort((a, b) => a.n - b.n);
      const [to] = options;
      if (!to || to.n > (word.length > 7 ? 2 : word.length > 4 ? 1 : 0)) return { item, total: Infinity, match: null };
      total += to.n;
      meant.push(to.w);
    }
    return { item, total, match: byName(entry, meant) ?? byWords(entry, meant, exactly) };
  });
  const fewest = Math.min(...near.filter((row) => row.match).map((row) => row.total));
  return Number.isFinite(fewest) ? sorted(near.filter((row) => row.total === fewest)) : [];
}
