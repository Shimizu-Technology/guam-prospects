import { dietRequest } from "../../kit/diet";
import { LINES, line, type Line } from "./goods";
import type { GoodsId } from "./art/Goods";
import type { Subject } from "./lang";

/**
 * How a search is read: every word typed has to be accounted for. A word is part of something on the
 * list, an amount with its unit, or on one short list of filler. Japanese has no spaces, so it is
 * accounted for character by character.
 *
 * Nothing left over: a short message about that thing. Anything left over: the buyer's own text,
 * exactly as typed, is the message. There are no phrase patterns to add to; if a word isn't known,
 * it simply stays in.
 */

/** One product line a search landed on. */
export interface Found {
  line: Line;
  /** The words that name the thing and its size, exactly as typed, when they account for the whole search. */
  word?: string;
  /** An amount was typed, so the message has no need to ask about sizes. */
  sized?: boolean;
  /** The whole search as typed, when part of it isn't accounted for. */
  text?: string;
  /** The text is only a few words, not a question or a request. */
  brief?: boolean;
  /** Close, but not plainly the same thing. */
  maybe?: boolean;
}

export interface Result {
  found: Found[];
  /** What the by-name option opens with. Never blank after a search. */
  other: Subject;
  /** Drinks with alcohol are on the parent's list but not on this page. */
  alcohol?: boolean;
  /** Every word is accounted for, and nothing about the match is a guess. */
  exact?: boolean;
  /** The words that were matched, as typed, when there is more to the search than them. */
  on?: string[];
  /** A food to leave out, an allergy, a diet or a claim such as "low sodium": nothing here can answer it. */
  diet?: boolean;
  /** Not about a product at all: terms of trade, or where and when. */
  topic?: "trade" | "place";
}

/* ---------- Word lists. All in the folded form: lower case, hiragana for katakana, singular. ---------- */

const list = (text: string) => text.split(",").map((word) => word.trim()).filter(Boolean);

/** Words that only carry the asking. Never add one that says what, how many, for whom, when or not. */
const FILLER = list("do, does, you, have, has, got, carry, sell, the, a, an, any, some, please, need, want, i, we, is, are, there, of, hi, hello, thanks, thank, は, が, を, の, も, か, です, ですか, ありますか, あります, ある, ございますか, ください, 下さい, 欲しい, ほしい, 欲しいです, ほしいです, 必要です, お願いします, 探しています, 探してます, すみません, こんにちは");
/** Two things are being asked for. */
const AND = list("and, or, plus, と, や, または, and also");
/** What follows describes the thing before it: "bowls for ramen". */
const LINK = list("for, with, in, on, from, to, by, at, per, like");
/**
 * Foods to leave out, allergies and diets are read by the kit, before anything here. What is left for
 * these words is sugar, salt and supplies: "sugar free candy", "bento boxes, no lids".
 */
const NOT = list("no, not, without, non");
const NOT_AFTER = list("free");
const PLAIN = new Set(["sugar", "salt", "sodium"]);
/** Printed facts about a product that nothing here prints. */
const CLAIM = list("low sodium, reduced sodium, less sodium, low salt, no salt added, low sugar, organic certified, 減塩, 低糖, 糖質, 低カロリー, 無糖, シュガーフリー, ノンシュガー");
const ALCOHOL = list(
  "sake, beer, wine, shochu, soju, liquor, alcohol, spirit, whisky, whiskey, vodka, gin, rum, tequila, umeshu, highball, chuhai, nihonshu, 酒, お酒, 日本酒, 清酒, 焼酎, しょうちゅう, ビール, 生ビール, ワイン, 赤ワイン, 白ワイン, 酒類, アルコール, ウイスキー, ウィスキー, 梅酒, チューハイ, ハイボール, 発泡酒, にほんしゅ, スピリッツ, さけ, おさけ",
);
const TRADE = list(
  "price, pricing, cost, quote, quotation, catalog, catalogue, order, minimum, moq, delivery, deliver, ship, shipping, account, credit, term, invoice, payment, job, hiring, wholesale, 価格, 価格表, 値段, 料金, 見積, 見積もり, 見積り, お見積り, カタログ, 注文, 最低注文, 最小, ロット, 配達, 配送, 納品, 送料, 支払い, 支払, 取引, 口座, 求人, 採用, 卸売, 卸, いくらですか, いくらです, おいくら, いくらになりますか",
);
const PLACE = list("address, location, located, hour, open, close, closing, phone, telephone, fax, direction, map, parking, 住所, 所在地, 場所, 営業時間, 営業, 何時, 電話, 電話番号, 地図, 定休日, 行き方, 駐車場");
/** Beside one of these, the thing isn't ours: motor oil, dog food, chicken curry. */
const ELSEWHERE = list(
  "motor, engine, car, truck, tire, baby, dog, cat, pet, bird, essential, massage, license, flower, toilet, pool, window, storage, office, gym, sporting, golf, epsom, road, rock, printer, copy, photo, world, nail, hydraulic, diesel, fuel, crude, tree, aquarium, garden, contact, lens, sun, solar, gas, table, chair, wall, floor, door, computer, tv, washing, chicken, beef, pork, duck, lamb, turkey, meat, 肉, 牛, 鶏, 豚, 鳥, 牛肉, 豚肉, 鶏肉, 花, 車, 自動車, 犬, 猫, エンジン, ペット, 金魚, 熱帯魚, バス, 入浴, ハム",
);
/** Things in their own right that would otherwise be read as one of ours. */
const OTHER = list(
  "olive oil, オリーブオイル, オリーブ油, bath salt, バスソルト, 機械油, 潤滑油, 灯油, 石油, 重油, 軽油, 飲茶, 牛丼, 天丼, 親子丼, かつ丼, カツ丼, 植木鉢, サングラス, ドライアイス, ごみ箱, ゴミ箱, towel rack, glass cleaner, toilet cleaner, food processor, パン, bread, bread crumb maker, いかが, いかがですか, したい, たいです, 茶色, 水道, 水着, 水槽, 米国, 塩素, 油絵, 油性, 餅つき, 酒粕, 酒かす, キムチの素, rice robot, fish tank, fish food, 豆乳鍋, 寄せ鍋, もつ鍋, ちゃんこ鍋, crab cake, tea light, soap dish, towel bar, glass door, 皿洗い",
);
/** Asking, sizes, packs and states. They stay in the message, but they don't make the match any weaker. */
const LIGHT = list(
    "how, much, many, what, which, kind, type, sort, where, when, who, can, could, would, will, should, get, buy, supply, import, stock, offer, available, looking, find, my, our, us, me, it, this, that, long, restaurant, hotel, store, cafe, bar, week, month, today, tomorrow, every, japanese, japan, base, mix, concentrate, collar, loin, belly, chunk, cube, diced, shredded, grated, minced, leaf, inch, powder, powdered, sheet, set, kit, bottle, bottled, pack, packet, pouch, box, carton, case, bag, sack, block, bulk, saku, slice, sliced, whole, fresh, raw, iced, instant, premium, organic, grade, large, small, medium, big, mini, size, piece, dozen, jar, can, frozen, 業務用, 国産, 日本産, 無添加, 有機, 本場, 特選, 袋, 箱, 本, 個, 枚, パック, セット, 詰め替え, 詰替, サク, 用, 冷凍, 生, 小売用, 新しい, ケース, 何, 産, フレーク, flake, leave, tube, チューブ, sunday, monday, tuesday, wednesday, thursday, friday, saturday, weekend, morning, afternoon, evening",
);
const UNIT = new Set(list("kg, kilo, g, gram, lb, pound, oz, ounce, ml, l, liter, litre, gal, gallon, ct, count, pc, pcs, piece, dozen, pack, pk, packet, case, cs, carton, box, bag, sack, bottle, can, jar, tin, roll, sheet, set, pair, inch, cm, mm, キロ, グラム, リットル, ケース, 箱, 袋, 本, 個, 枚, パック, セット, 缶, 束, 膳, 玉, 食, 丁, 入り, 入, 号, 升").map(squeeze));
/** One character is enough at the end of a longer word: 寿司皿 is a 皿. Anywhere else it isn't. */
const TAILS = new Set("皿丼鉢椀箸酢麺茶米塩油魚貝餅飴串粉鍋");
/** Whole words of their own that happen to start one of ours: an egg isn't an eggplant. */
const NOT_A_START = new Set(
  "花 牛 ぱん table egg gin ham ram rum cat car corn bread butter whisky milk sake beer wine port shell hot hat lotus man bar can cast bat bag yellow silver house party hair body show star ten men wood sport station free flat silk mine pea food good product supply dark light short how much do you have any the what price i we need no not without for and".split(" "),
);
/** The last word of a longer name, but no use alone: rice crackers are crackers, a crab cake isn't cake. */
const NOT_A_HEAD = new Set("sake milk crab cake flour powder mix base stock towel bag stone mat room good tool stick paper paste chicken shrimp mushroom vegetable food product supply sauce daily box mochi vinegared soup size pack root age abura ear fry mai cream ball scale cap wash year board warmer plum bean paddle seed wipe".split(" "));
const GROUPS: [Line["group"], string[]][] = [
  ["food", list("food, ingredient, grocery, 食品, 食材, 食料品")],
  ["goods", list("supply, good, nonfood, 用品, 備品, 日用品, 厨房用品・日用品")],
];

/* ---------- Folding: hiragana and katakana, full and half width, capitals and accents read the same ---------- */

function isJapanese(text: string): boolean {
  return /[\u3041-\u30ff\u3400-\u9fff々]/.test(text);
}
function isKana(text: string): boolean {
  return /^[\u3041-\u309fー]+$/.test(text);
}

function fold(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .replace(/['’`]/g, "");
}
function single(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(?:ss|[xz]|ch|sh|oe)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}
/** A name with its spaces and marks taken out: "soy-sauce", "soysauce" and "Soy sauce" read the same. */
function squeeze(text: string): string {
  return tokenize(text)
    .filter((token) => token.type !== "and")
    .map((token) => token.text)
    .join("");
}

interface Token {
  type: "word" | "char" | "number" | "and" | "mark";
  text: string;
  /** Where it sits in what was typed. */
  from: number;
  to: number;
  /** A space or a mark stands before it. */
  gap: boolean;
  katakana: boolean;
}

function tokenize(raw: string): Token[] {
  // Fold unit by unit, so every folded letter still knows where it was typed. A half-width mark belongs to the kana before it.
  const folded: { c: string; from: number; to: number; katakana: boolean }[] = [];
  for (const match of raw.matchAll(/[\uff66-\uff9d][\uff9e\uff9f]?|[\s\S]\p{M}*/gu)) {
    const katakana = /[\u30a1-\u30faー]/.test(match[0].normalize("NFKC"));
    for (const c of fold(match[0])) folded.push({ c, from: match.index, to: match.index + match[0].length, katakana });
  }
  const text = folded.map(({ c }) => c).join("");
  const tokens: Token[] = [];
  let gap = true;
  let i = 0;
  while (i < text.length) {
    const rest = text.slice(i);
    const number = /^\d+(?:[.,/]\d+)*/.exec(rest)?.[0];
    const word = /^[a-z]+/.exec(rest)?.[0];
    const c = text[i]!;
    const length = (number ?? word ?? c).length;
    const push = (type: Token["type"], value: string) => {
      tokens.push({ type, text: value, from: folded[i]!.from, to: folded[i + length - 1]!.to, gap, katakana: folded[i]!.katakana });
      gap = false;
    };
    if (number) push("number", number);
    else if (word) push("word", single(word));
    else if (isJapanese(c) && c !== "・") push("char", c);
    else if (/[,、;&+・/]/.test(c)) push("and", c);
    else if (/[\s\-‐–—_()"“”「」『』!?:.。~…×*]/.test(c)) gap = true;
    else push("mark", c);
    i += length;
  }
  return tokens;
}

/* ---------- The dictionary ---------- */

type Kind = "product" | "light" | "attr" | "filler" | "and" | "link" | "not" | "notAfter" | "claim" | "alcohol" | "trade" | "place" | "elsewhere" | "other" | "size" | "left";
interface Hit {
  id: GoodsId;
  maybe: boolean;
  /** Only the last word of a longer name. */
  tail: boolean;
}
interface Entry {
  kind: Kind;
  hits: Hit[];
  /** Lines whose printed text says this about themselves. */
  attrs: GoodsId[];
  /** さけ is both salmon and sake. */
  alcohol?: boolean;
}

const DICTIONARY = new Map<string, Entry>();
/** Words of our product names, for catching a slip of one letter. */
const WORDS = new Set<string>();

for (const [kind, words] of [
  ["light", [...LIGHT, ...UNIT]],
  ["filler", FILLER],
  ["and", AND],
  ["link", LINK],
  ["not", NOT],
  ["notAfter", NOT_AFTER],
  ["place", PLACE],
  ["trade", TRADE],
  ["elsewhere", ELSEWHERE],
  ["alcohol", ALCOHOL],
  ["claim", CLAIM],
  ["other", OTHER],
] as [Kind, string[]][]) {
  for (const word of words) DICTIONARY.set(squeeze(word), { kind, hits: [], attrs: [], alcohol: kind === "alcohol" });
}
const entry = (key: string): Entry => {
  const known = DICTIONARY.get(key);
  if (known) return known;
  const made: Entry = { kind: "left", hits: [], attrs: [] };
  DICTIONARY.set(key, made);
  return made;
};
function addProduct(key: string, hit: Hit) {
  const at = entry(key);
  if (at.kind === "other") return;
  at.kind = "product";
  if (!at.hits.some(({ id }) => id === hit.id)) at.hits.push(hit);
}
const printed = (text: string) => text.replaceAll("|", "");
for (const { id, name, short, words, maybe = "", attrs = "" } of LINES) {
  const names = [name.en, name.ja, short.en, short.ja].map(printed);
  for (const text of names) addProduct(squeeze(text), { id, maybe: false, tail: false });
  for (const [texts, unsure] of [
    [list(words), false],
    [list(maybe), true],
  ] as [string[], boolean][]) {
    for (const text of texts) addProduct(squeeze(text), { id, maybe: unsure, tail: false });
  }
  for (const text of list(attrs)) {
    const at = entry(squeeze(text));
    at.attrs.push(id);
    if (at.kind === "left" || at.kind === "light") at.kind = "attr";
  }
}
for (const { id, words, maybe = "" } of LINES) {
  for (const text of list(`${words}, ${maybe}`)) {
    const parts = tokenize(text);
    for (const token of parts) if (token.type === "word") WORDS.add(token.text);
    const last = parts.at(-1)!;
    if (parts.length > 1 && last.type === "word" && !NOT_A_HEAD.has(last.text) && (!DICTIONARY.has(last.text) || DICTIONARY.get(last.text)!.hits.every((hit) => hit.tail) && DICTIONARY.get(last.text)!.kind === "product"))
      addProduct(last.text, { id, maybe: false, tail: true });
  }
}
for (const key of DICTIONARY.keys()) if (/^[a-z]+$/.test(key)) WORDS.add(key);

const NAMES = new Map(LINES.flatMap(({ id, name }) => [name.en, name.ja].map((text) => [squeeze(printed(text)).replace("and", ""), id] as const)));
const LONGEST = Math.max(...[...DICTIONARY.keys()].filter(isJapanese).map((key) => key.length));

/* ---------- Reading ---------- */

interface Piece {
  kind: Kind;
  text: string;
  tokens: Token[];
  entry?: Entry;
  slip?: boolean;
}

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
/** Only letters and kana can be a slip: every kanji carries a meaning. */
const slipped = (typed: string, target: string) => typed.length >= 5 && target.length >= 4 && typed.slice(0, target.length === 4 ? 3 : 1) === target.slice(0, target.length === 4 ? 3 : 1) && oneSlip(typed, target);

/** Covers the text with known pieces so that as little as possible is left over, then with as few pieces as possible. */
function cover(tokens: Token[]): Piece[] {
  const n = tokens.length;
  const best: { cost: number; piece?: Piece; next: number }[] = Array.from({ length: n + 1 }, () => ({ cost: 0, next: n }));
  for (let i = n - 1; i >= 0; i -= 1) {
    const first = tokens[i]!;
    let choice = { cost: 10 + best[i + 1]!.cost, piece: { kind: first.type === "and" ? "and" : "left", text: first.text, tokens: [first] } as Piece, next: i + 1 };
    const offer = (length: number, cost: number, piece: Omit<Piece, "tokens">) => {
      const total = cost + best[i + length]!.cost;
      if (total < choice.cost) choice = { cost: total, piece: { ...piece, tokens: tokens.slice(i, i + length) }, next: i + length };
    };
    if (first.type === "number") {
      // An amount needs its unit: "5kg", "10 pack". A bare number could mean anything.
      let unit = "";
      for (let j = i + 1; j < Math.min(n, i + 6); j += 1) {
        if (tokens[j]!.type !== "word" && tokens[j]!.type !== "char") break;
        unit += tokens[j]!.text;
        if (UNIT.has(unit)) offer(j - i + 1, 1 - unit.length / 100, { kind: "size", text: first.text + unit });
      }
    } else if (first.type !== "and" && first.type !== "mark") {
      let key = "";
      for (let j = i; j < Math.min(n, i + LONGEST); j += 1) {
        if (tokens[j]!.type !== "word" && tokens[j]!.type !== "char") break;
        key += tokens[j]!.text;
        const known = DICTIONARY.get(key);
        if (known && known.kind !== "left") offer(j - i + 1, (known.kind === "product" ? 1 : known.kind === "light" ? 2 : known.kind === "filler" ? 1.2 : 1.1) - key.length / 1000, { kind: known.kind, text: key, entry: known });
      }
    }
    best[i] = choice;
  }
  const pieces: Piece[] = [];
  for (let i = 0; i < n; i = best[i]!.next) pieces.push(best[i]!.piece!);
  return pieces;
}

const japanesePiece = (piece?: Piece) => piece !== undefined && piece.tokens[0]!.type === "char";
const drop = (piece: Piece) => Object.assign(piece, { kind: "left" as Kind });

/** A short word found inside a longer unknown one isn't that word: 買いたい has no たい in it. */
function trim(pieces: Piece[]) {
  const touches = (at: number, side: -1 | 1) => {
    const other = pieces[at + side];
    if (!other || !japanesePiece(other)) return undefined;
    const second = side === 1 ? other : pieces[at]!;
    return second.tokens[0]!.gap ? undefined : other;
  };
  // A particle needs something to stand after.
  pieces.forEach((piece, i) => {
    if (piece.kind !== "filler" || !japanesePiece(piece) || piece.text.length > 1) return;
    const before = touches(i, -1);
    if (!before || (before.kind === "left" && isKana(before.text))) drop(piece);
  });
  pieces.forEach((piece, i) => {
    if (!japanesePiece(piece) || !["product", "alcohol", "elsewhere"].includes(piece.kind)) return;
    const before = touches(i, -1);
    const after = touches(i, 1);
    const leftBefore = isLeft(before);
    const leftAfter = isLeft(after);
    const size = piece.text.length;
    if (isKana(piece.text) && size <= 2 && (leftBefore || leftAfter)) return void drop(piece);
    if (size === 1 && (leftAfter || (leftBefore && !TAILS.has(piece.text)))) return void drop(piece);
    if (size <= 2 && leftAfter && !isKana(after!.text)) return void drop(piece);
    if (size <= 3 && piece.tokens[0]!.katakana && ((leftBefore && before!.tokens.at(-1)!.katakana) || (leftAfter && after!.tokens[0]!.katakana))) drop(piece);
  });
}

function read(typed: string) {
  let tokens = tokenize(typed);
  let slip = false;
  tokens = tokens.map((token) => {
    if (token.type !== "word" || token.text.length < 5 || WORDS.has(token.text) || DICTIONARY.has(token.text) || NOT_A_START.has(token.text)) return token;
    const near = [...WORDS].find((word) => slipped(token.text, word) && (DICTIONARY.get(word)?.kind ?? "product") === "product");
    if (!near) return token;
    slip = true;
    return { ...token, text: near };
  });
  const pieces = cover(tokens);
  trim(pieces);

  // いくら is salmon roe, or "how much" once something else is being asked about.
  const products = pieces.filter((piece) => piece.kind === "product");
  for (const piece of products) if (piece.text === "いくら" && products.some((other) => other.text !== "いくら")) drop(piece);

  let diet = pieces.some((piece) => piece.kind === "claim");
  pieces.forEach((piece, i) => {
    const step = (side: -1 | 1) => {
      let j = i + side;
      while (pieces[j]?.kind === "filler" && pieces[j]!.text !== "is") j += side;
      return pieces[j];
    };
    if (piece.kind === "not" || piece.kind === "notAfter") {
      const other = piece.kind === "not" ? step(1) : pieces[i - 1];
      if (!other || other.kind !== "product") return;
      if (PLAIN.has(other.text)) diet = true;
      else if (other.entry!.hits.some((hit) => line(hit.id).group === "food")) return;
      drop(other);
    }
    if (piece.kind === "elsewhere") for (const other of [step(-1), step(1)]) if (other?.kind === "product") drop(other);
  });
  return { tokens, pieces, slip, diet };
}

interface Thing {
  hits: Hit[];
  pieces: Piece[];
  /** Other things named right before it with nothing between: "miso ramen". An amount could belong to either. */
  before: Thing[];
}
const isLeft = (piece?: Piece) => piece?.kind === "left";
const sure = (piece: Piece) => piece.kind === "product" && piece.entry!.hits.some((hit) => !hit.maybe);

/** The last thing named in each part of the text: "shrimp noodles" are noodles, "udon and tofu" is two things, and "udon tofu nori" is a list. */
function heads(pieces: Piece[]): Thing[] {
  const found: Thing[] = [];
  let current: Thing | null = null;
  let closed = false;
  const close = () => {
    if (current) found.push(...(current.before.length > 1 ? current.before : []), current);
    current = null;
  };
  pieces.forEach((piece, i) => {
    if (piece.kind === "and" || (piece.kind === "filler" && japanesePiece(piece) && piece.text !== "の")) close();
    if (piece.kind === "size" && current && pieces.slice(i + 1).some((later) => later.kind === "product")) close();
    if (piece.kind === "link" && (current || found.length)) {
      close();
      closed = true;
    }
    if (piece.kind === "and") closed = false;
    if ((piece.kind !== "product" && piece.kind !== "alcohol") || closed) return;
    // 「うどん 豆腐」 is two things; 「うどん豆腐」 would be one.
    if (current && japanesePiece(piece) && piece.tokens[0]!.gap && pieces[i - 1] === current.pieces.at(-1) && sure(pieces[i - 1]!) && sure(piece)) close();
    const { hits } = piece.entry!;
    // "soba noodles", "yellowtail sashimi": two words for one thing, so only the lines both belong to.
    const both: Hit[] = current ? hits.filter((hit) => current!.hits.some(({ id }) => id === hit.id)) : [];
    if (both.length) current = { ...current!, hits: both, pieces: [...current!.pieces, piece] };
    else current = { hits, pieces: [piece], before: current ? [...(current as Thing).before, current] : [] };
  });
  close();
  return found;
}

const ASKING = new Set("do does you have has got can could would will should how what where when which who why need want please looking send quote i we is are does".split(" "));
/** A question, a request, or simply long: it stands as it is. Anything shorter is a name or a few words. */
function sentence(typed: string, tokens: Token[]): boolean {
  if (/[?？]/.test(typed)) return true;
  if (tokens.some((token) => token.type === "word" && ASKING.has(token.text))) return true;
  if (/(?:ます|ません|です|でしょう|ください|下さい|お願い|教えて|ほしい|欲しい|[いきしちにみりえけせてねべめれ]たい)(?:か|が|けど|の)*[\s。！!]*$/.test(typed)) return true;
  return tokens.filter((token) => token.type === "word").length > 6 || tokens.filter((token) => token.type === "char").length > 22;
}

/** One of our foods, for the kit's reader. A drink with alcohol counts: "no sake in it" is the same kind of request. */
function isFood(word: string): boolean {
  if (PLAIN.has(word)) return false;
  const known = DICTIONARY.get(word);
  return known?.kind === "alcohol" || (known?.kind === "product" && known.hits.some((hit) => line(hit.id).group === "food"));
}
/** The kit's reader takes a food as one word, so "red miso" and "sea urchin" go to it joined. Full-width letters go as plain ones. */
function forReader(typed: string, pieces: Piece[]): string {
  let text = typed;
  for (const { kind, text: key, tokens } of [...pieces].reverse()) {
    if (kind === "product" && tokens.length > 1 && isFood(key) && !isJapanese(key)) text = text.slice(0, tokens[0]!.from) + key + text.slice(tokens.at(-1)!.to);
  }
  return text.normalize("NFKC");
}
const PRINTED = LINES.flatMap(({ name, short }) => [name.en, short.en]);

export function search(query: string): Result {
  const typed = query.trim();
  if (!typed) return { found: LINES.map((entry) => ({ line: entry })), other: { product: "" }, exact: true };
  const { tokens, pieces, slip, diet } = read(typed);
  const brief = !sentence(typed, tokens);
  // No line here prints what it is free of or fit for, so nothing is listed and the buyer's words go as they are.
  if (dietRequest(forReader(typed, pieces), { names: PRINTED, isFood })) return { found: [], other: { topic: "general", text: typed, brief }, diet: true };
  const other: Subject = brief ? { product: typed } : { topic: "general", text: typed };
  const none: Result = { found: [], other, diet };

  const whole = tokens.filter((token) => token.type !== "and" && token.text !== "and").map((token) => token.text).join("");
  const named = NAMES.get(whole);
  if (named) return { ...none, exact: true, found: [{ line: line(named) }] };
  for (const [group, words] of GROUPS) if (words.some((word) => squeeze(word) === whole)) return { ...none, exact: true, found: LINES.filter((entry) => entry.group === group).map((entry) => ({ line: entry })) };

  const things = heads(pieces);
  const attrs = pieces.filter((piece) => piece.entry?.attrs.length && piece.kind !== "product");
  const sizes = pieces.filter((piece) => piece.kind === "size");
  const alcohol = things.some(({ pieces: [first] }) => first!.entry!.alcohol) || undefined;
  const raw = (some: Piece[]) => typed.slice(some[0]!.tokens[0]!.from, some.at(-1)!.tokens.at(-1)!.to);

  /** What this line can account for decides the message: short, or the buyer's own text. */
  const answer = (id: GoodsId, maybe: boolean): Found => {
    const known = (piece: Piece) => piece.kind === "filler" || piece.kind === "size" || piece.kind === "product" || (piece.entry?.attrs.includes(id) ?? false);
    if (things.length > 1 || sizes.length > 1 || (sizes.length && things[0]?.before.length) || !pieces.every(known)) return { line: line(id), text: typed, brief, maybe };
    const word = raw(pieces.filter((piece) => piece.kind !== "filler"));
    return { line: line(id), word: NAMES.get(squeeze(word)) === id ? undefined : word, sized: sizes.length > 0 || undefined, maybe };
  };

  /** In "tofu and frozen tofu", only the second is frozen. */
  const beside = (attr: Piece, { pieces: own }: Thing) => {
    const gap = pieces.slice(pieces.indexOf(attr) + 1, pieces.indexOf(own[0]!));
    const after = pieces.indexOf(own.at(-1)!) + 1 === pieces.indexOf(attr) && pieces[pieces.indexOf(attr) + 1]?.kind !== "product";
    return after || (pieces.indexOf(attr) < pieces.indexOf(own[0]!) && gap.every((piece) => piece.kind === "attr" || piece.kind === "light" || piece.text === "の"));
  };

  const found: Found[] = [];
  const names: string[] = [];
  for (const thing of things) {
    let { hits } = thing;
    if (!hits.length) continue;
    // With "frozen" or "fresh" beside it, only the lines that say so.
    for (const attr of attrs) {
      if (things.length > 1 && !beside(attr, thing)) continue;
      const some = hits.filter((hit) => attr.entry!.attrs.includes(hit.id));
      if (some.length) hits = some;
      else if (/^(?:frozen|冷凍)/.test(attr.text) && hits.some((hit) => line(hit.id).group === "food")) hits = [{ id: "frozen-foods", maybe: true, tail: false }];
    }
    names.push(raw(thing.pieces));
    for (const hit of hits) {
      const maybe = hit.maybe || slip || (hit.tail && pieces.length > 1);
      const same = found.find((one) => one.line.id === hit.id);
      if (!same) found.push(answer(hit.id, maybe));
      else same.maybe &&= maybe;
    }
  }
  const covered = pieces.every((piece) => ["product", "filler", "size", "and", "attr"].includes(piece.kind));
  if (found.length) return { ...none, found, alcohol, exact: covered && !found.some(({ maybe }) => maybe), on: found[0]!.text === undefined ? undefined : names };
  if (alcohol) return { ...none, alcohol };

  // Only words printed on the cards: 業務用, "shelf-stable".
  if (attrs.length && pieces.every((piece) => piece.entry?.attrs.length || piece.kind === "filler")) {
    const lines = LINES.filter(({ id }) => attrs.every((attr) => attr.entry!.attrs.includes(id)));
    if (lines.length) return { ...none, exact: true, found: lines.map(({ id }) => answer(id, false)) };
  }
  // Still typing: the start of something we know.
  if (whole.length >= (isJapanese(whole) ? 1 : 2) && !NOT_A_START.has(whole) && !pieces.some((piece) => ["trade", "place", "other"].includes(piece.kind))) {
    const ids = new Set<GoodsId>();
    for (const [key, { kind, hits }] of DICTIONARY) if (kind === "product" && key.startsWith(whole)) for (const hit of hits) ids.add(hit.id);
    if (ids.size) return { ...none, found: LINES.filter(({ id }) => ids.has(id)).map((entry) => ({ line: entry, text: typed, brief, maybe: true })) };
  }
  // One wrong kana.
  const kana = pieces.filter((piece) => piece.kind !== "filler").map((piece) => piece.text).join("");
  if (isKana(kana)) {
    const near = [...DICTIONARY].find(([key, { kind }]) => kind === "product" && isKana(key) && slipped(kana, key));
    if (near) return { ...none, found: near[1].hits.map((hit) => ({ line: line(hit.id), text: typed, brief, maybe: true })) };
  }
  const topic = pieces.some((piece) => piece.kind === "place") ? "place" : pieces.some((piece) => piece.kind === "trade") ? "trade" : undefined;
  return topic ? { ...none, topic, other: { topic: "general", text: typed, brief } } : none;
}
