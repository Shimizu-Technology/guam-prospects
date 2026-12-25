import { BREADS, GROUPS, type Bread } from "./data";

/** One spelling for sizes, packs and the names people run together or split apart. */
const tidy = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/["”″]/g, " inch ")
    .replace(/\bhot\s*dog/g, "hotdog")
    .replace(/\bbread\s*crumb/g, "bread crumb")
    .replace(/\bpan\s*de\s*(sal|leche)/g, "pan de $1 pande$1")
    .replace(/(\d+)\s*(?:oz|ounces?)\b/g, "$1oz")
    .replace(/(\d+)\s*-?\s*(?:inch(?:es)?|in)\b/g, "$1inch")
    .replace(/(\d+)\s*(?:-\s*)?(?:to a pack|packs?|pk|pcs?|pieces?)\b/g, "$1pack")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Buns and bun, pies and pie, loaves and loaf are the same word. */
const single = (w: string) => {
  if (w.length < 4 || /\d/.test(w)) return w;
  if (w === "loaves") return "loaf";
  return w.replace(/(ch|sh|x)es$/, "$1").replace(/([^s])s$/, "$1");
};

const FILLER = new Set(["a", "an", "and", "ask", "by", "for", "how", "in", "it", "not", "of", "or", "packed", "piece", "sold", "the", "to", "with", "across"]);
const split = (s: string) => tidy(s).split(" ").filter((w) => w && !FILLER.has(w)).map(single);

interface Entry {
  bread: Bread;
  name: string[];
  more: string[];
  group: string[];
}

const INDEX: Entry[] = BREADS.map((bread) => ({
  bread,
  name: split(bread.name),
  more: split(`${bread.pack.replace("not sliced", "unsliced")} ${bread.also ?? ""}`),
  group: split(GROUPS.find((g) => g.id === bread.group)?.name ?? ""),
}));
const VOCABULARY = [...new Set(INDEX.flatMap((e) => [...e.name, ...e.more, ...e.group]))];

/** True when one added, dropped, swapped or wrong letter separates two words. */
function nearly(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x === y || x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x.length > 1 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
const plain = (w: string) => w.replace(/(.)\1+/g, "$1");

/** What a mistyped word most likely meant. Words that already lead somewhere are left alone. */
function meant(word: string): string[] {
  if (word.length < 5 || /\d/.test(word) || VOCABULARY.some((v) => v.startsWith(word))) return [word];
  const close = VOCABULARY.filter((v) => v.length > 4 && nearly(plain(word), plain(v)));
  return close.length ? close : [word];
}

/** 3 the whole word, 2 the start of one, 0 nothing. */
const hit = (list: string[], words: string[]) => Math.max(0, ...words.map((w) => (list.includes(w) ? 3 : list.some((v) => v.startsWith(w)) ? 2 : 0)));

export function find(query: string): Bread[] {
  // Everything here is bread, so the word only counts when it's the whole question.
  const all = split(query);
  const asked = all.filter((w) => w !== "bread" && !w.startsWith("pande"));
  const words = (asked.length ? asked : all).map(meant);
  if (!words.length) return [];
  const ranked = (score: (e: Entry, w: string[]) => number) =>
    INDEX.map((e) => ({ e, scores: words.map((w) => score(e, w)) }))
      .filter(({ scores }) => scores.every(Boolean))
      .map(({ e, scores }) => ({ bread: e.bread, total: scores.reduce((a, b) => a + b, 0) + (all.length !== asked.length && e.name.includes("bread") ? 1 : 0) }))
      .sort((a, b) => b.total - a.total)
      .map(({ bread }) => bread);
  const found = ranked((e, w) => hit(e.name, w) * 2 || hit(e.more, w));
  // Only a word that names no bread at all, like "pastries", falls back to a whole shelf.
  return found.length ? found : ranked((e, w) => hit(e.name, w) || hit(e.more, w) || hit(e.group, w));
}
