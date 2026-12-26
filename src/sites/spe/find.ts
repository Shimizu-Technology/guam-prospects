import { LINES, line, type Line } from "./goods";

/** One product line a search landed on. */
export interface Found {
  line: Line;
  /** What the buyer typed, exactly, once it names a thing. Never our guess at what they were typing. */
  word?: string;
  /** The word could belong here, but nothing on the published list says so. */
  maybe?: boolean;
}

const isKana = (text: string) => /^[\u3041-\u309fー]+$/.test(text);
const isJapanese = (text: string) => /[\u3041-\u30ff\u3400-\u9fff々]/.test(text);

/** Hiragana and katakana, full and half width, capitals and accents all read the same. */
function fold(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[éèê]/g, "e")
    .replace(/[ōóô]/g, "o")
    .replace(/[ūúû]/g, "u")
    .replace(/['’.]/g, "");
}
const BREAK = /[\s\-‐–—_/,、。・&+()（）×#"“”「」]+/;
const set = (words: string) => new Set(words.split(" "));

const FILLER = set("a an and of the for some any with in japanese japan wholesale");

/** Sizes, packs and states. They describe the thing, so the thing is looked up without them. */
const FORM = new Set(
  fold(
    "paste base mix concentrate サク collar loin belly steak chunk cube diced shredded grated minced leaf leave inch powder powdered sheet set kit bottle bottled pack packet pouch box carton case bag sack block bulk saku slice sliced whole fresh raw iced instant premium organic grade large small medium big mini size " +
    "kg g lb oz ml l liter litre gal gallon ct count pc piece dozen 業務用 国産 日本産 無添加 有機 本場 特選 袋 箱 本 個 枚 パック セット 詰め替え 詰替",
  ).split(" "),
);
const isForm = (word: string) => FORM.has(word) || /^u?\d+\D{0,5}$/.test(word);

/** With one of these beside it, an oil isn't cooking oil and a fillet isn't fish. Only a full match counts. */
const ELSEWHERE = set(
  "motor engine car truck tire baby dog cat pet bird essential massage license flower toilet pool window shipping storage office gym sporting golf epsom road rock printer copy photo world nail hydraulic diesel fuel crude tree aquarium garden contact lens sun solar gas gift name price table chair wall floor door computer phone tv washing chicken beef pork duck lamb turkey meat",
);
const ELSEWHERE_PART = /bathsalt|肉|鶏|豚|機械油|潤滑油|飲茶|[牛天]丼|子丼|かつ丼|灯油|石油|重油|軽油|植木鉢|金魚|熱帯魚|さんぐらす|どらいあいす|自動車|えんじん|ぺっと|犬|猫|車/;

/** Whole words of their own that happen to start one of ours: an egg isn't an eggplant. */
const NOT_A_START = set(
  "酒 花 牛 ぱん table egg gin ham ram rum cat car corn bread butter whisky milk sake beer wine port shell hot hat lotus man bar can cast bat bag yellow silver house party hair body show star ten men wood sport station free flat silk mine pea food good product supply dark light short",
);

/** The last word of a longer term, but no use alone: cooking sake is a seasoning, sake is not on the list. */
const NOT_A_HEAD = set("sake milk crab cake flour powder mix base stock towel bag stone mat room good tool stick paper paste chicken shrimp mushroom vegetable food product supply sauce daily box mochi");

/** One character is enough at the end of a longer word: 寿司皿 is a 皿, ラーメン丼 is a 丼. */
const TAILS = new Set("皿丼鉢椀箸酢麺茶米塩油魚貝餅飴串");
/** Kinds of cooking, which describe a dish and never name one. */
const COOKING = set("中華 韓国 洋食");

/** Asking for a whole side of the list by its own name. */
const GROUPS: Record<Line["group"], Set<string>> = {
  food: set("food ingredient grocery groceries 食品 食材 食料品"),
  goods: set("supply good nonfood 用品 備品 日用品"),
};

/** Stock by any name: ほんだし, "hondashi". */
const STOCK = /(?:だし|dashi)$/;

function single(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(?:ss|[xz]|ch|sh|oe)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}
const split = (text: string) =>
  fold(text)
    .split(BREAK)
    .filter((word) => word && !FILLER.has(word))
    .map(single);

/** The words run together: "soy-sauce", "soysauce" and "Soy sauce" read the same. */
const joined = (text: string) => split(text).join("");

/** True when one letter added, dropped, changed or swapped with its neighbor turns one word into the other. */
function oneSlip(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  const restA = a.slice(i);
  const restB = b.slice(i);
  return (
    restA.slice(1) === restB ||
    restA === restB.slice(1) ||
    restA.slice(1) === restB.slice(1) ||
    (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  );
}

interface Term {
  words: string[];
  whole: string;
  /** The word that names the thing: the last of "rice vinegar". */
  heads: string[];
  /** One of the line's own published names, where every word counts. */
  named: boolean;
  maybe: boolean;
}
function term(text: string, named = false, maybe = false): Term {
  const words = split(text.replaceAll("|", ""));
  const heads = named ? words : words.slice(-1);
  return { words, whole: words.join(""), named, maybe, heads: words.length < 2 ? words : maybe ? [] : heads.filter((word) => !NOT_A_HEAD.has(word)) };
}
const INDEX = LINES.map((line) => ({
  line,
  names: [joined(line.name.en), joined(line.name.ja)],
  terms: [
    ...[line.name.en, line.name.ja, line.short.en, line.short.ja].map((name) => term(name, true)),
    ...line.words.split(",").map((word) => term(word)),
    ...(line.maybe?.split(",") ?? []).map((word) => term(word, false, true)),
  ],
}));

/**
 * The closest kind of match wins, and a match has to be the thing itself:
 * 1. the word, or a line's name
 * 2. the start of one, while the buyer is still typing
 * 3. every word somewhere in the same line ("frozen scallops")
 * 4. the same again without sizes and packs ("nori 100 sheets")
 * 5. a kind of thing we know, with a word in front that we don't ("santoku knife", 寿司皿)
 * 6. one wrong letter
 * From 5 on, the page says "could".
 */
export function find(query: string): Found[] {
  return search(query, true);
}

function search(query: string, typing: boolean): Found[] {
  const typed = query.trim();
  if (!typed) return LINES.map((line) => ({ line }));
  const words = split(typed);
  if (words.length > 1 && words.at(-1) === "frozen") words.unshift(words.pop()!);
  const whole = words.join("");
  if (!whole) return [];
  for (const group of ["food", "goods"] as const) if (GROUPS[group].has(whole)) return LINES.filter((line) => line.group === group).map((line) => ({ line }));

  const pick = (test: (term: Term) => boolean, unsure = false): Found[] =>
    INDEX.flatMap(({ line, names, terms }) => {
      const hit = terms.find(test);
      return hit ? [{ line, word: names.includes(whole) ? undefined : typed, maybe: unsure || hit.maybe }] : [];
    });

  const itself = pick((term) => term.whole === whole || (words.length === 1 && term.heads.includes(whole)));
  if (itself.length) return itself;

  const japanese = isJapanese(whole);
  if (typing && whole.length >= (japanese ? 1 : 2) && !NOT_A_START.has(whole)) {
    const start = pick((term) => !term.words.includes("sake") && (term.whole.startsWith(whole) || (words.length === 1 && term.heads.some((word) => word.startsWith(whole)))));
    if (start.length) return start.map(({ line }) => ({ line }));
  }
  if (words.some((word) => ELSEWHERE.has(word)) || ELSEWHERE_PART.test(whole)) return [];

  const every = (is: (term: Term, word: string) => boolean, unsure = false): Found[] =>
    INDEX.flatMap(({ line, terms }) => {
      const hits = words.map((word) => terms.find((term) => is(term, word)));
      return hits.every(Boolean) ? [{ line, word: typed, maybe: unsure || hits.some((hit) => hit?.maybe) }] : [];
    });
  const has = (term: Term, word: string) => term.whole === word || term.heads.includes(word) || (term.named && term.words.includes(word));
  if (words.length > 1) {
    const all = every(has);
    if (all.length) return all;
    const things = words.filter((word) => !isForm(word));
    if (things.length > 0 && things.length < words.length) return search(things.join(" "), false).map((found) => ({ ...found, word: typed }));
  }
  const thawed = /^(?:frozen|冷凍)(.+)$/.exec(words.length > 1 && !japanese ? words.join(" ") : whole)?.[1];
  if (thawed) {
    const lines = search(thawed, false).map(({ line }) => line.id);
    const id = lines.includes("frozen-fish") ? "frozen-fish" : lines.includes("noodles") ? "noodles" : lines.some((id) => line(id).group === "food") ? "frozen-foods" : null;
    return id ? [{ line: line(id), word: typed, maybe: true }] : [];
  }
  if (words.length > 1) {
    if (words[0] === "pickled") return pick((term) => term.whole === "pickle", true);
    for (let i = 1; i < words.length; i += 1) {
      const end = words.slice(i).join("");
      const last = i === words.length - 1;
      const head = pick((term) => term.whole === end || (last && term.heads.includes(end)), true);
      if (head.length) return head;
    }
  }
  if (STOCK.test(whole)) return pick((term) => term.whole === "dashi", true);
  if (japanese) {
    const tail = (term: Term) => isJapanese(term.whole) && !COOKING.has(term.whole) && whole.endsWith(term.whole) && (term.whole.length >= (isKana(term.whole) ? 3 : 2) || TAILS.has(term.whole));
    const longest = Math.max(0, ...INDEX.flatMap(({ terms }) => terms.filter(tail).map((term) => term.whole.length)));
    if (longest > 0) {
      const plain = [...FORM].some((form) => form.length > 1 && whole === form + whole.slice(-longest));
      return pick((term) => tail(term) && term.whole.length === longest, !plain);
    }
  }

  // Every kanji carries a meaning, so only letters and kana can be a slip.
  const slipped = (word: string, target: string) => (!isJapanese(word) || isKana(word)) && word.length >= 5 && target.length >= 4 && word[0] === target[0] && !NOT_A_START.has(word) && oneSlip(word, target);
  const near = pick((term) => slipped(whole, term.whole) || (words.length === 1 && term.heads.some((word) => slipped(whole, word))), true);
  if (near.length || words.length < 2) return near;
  return every((term, word) => has(term, word) || term.heads.some((target) => slipped(word, target)), true);
}
