import { dietRequest } from "../../kit/diet";
import { LINES, line, type Line } from "./goods";
import { readings, romaji } from "./readings";
import type { GoodsId } from "./art/Goods";
import type { Subject } from "./lang";

/**
 * How a search is read: every word typed has to be accounted for. A word is part of something on the
 * list, an amount with its unit, or on one short list of filler. Japanese has no spaces, so it is
 * accounted for character by character.
 *
 * A bare product name gets one plain question. Anything more is a request, and the buyer's own text,
 * exactly as typed, is the message. There are no phrase patterns to add to; if a word isn't known, it
 * simply stays in.
 */

/** One product line a search landed on, and what asking there carries along. */
export interface Found {
  line: Line;
  subject: Subject;
  /** Close, but not plainly the same thing. */
  maybe?: boolean;
}

export interface Result {
  found: Found[];
  /** Every other way into the form opens with this: the same request, whole. */
  other: Subject;
  /** Drinks with alcohol are on the parent's list but not on this page. */
  alcohol?: boolean;
  /** Nothing about the match is a guess. */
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
 * What was ruled out is never the answer. Foods to leave out, allergies and diets are read by the kit
 * before anything here, so these are for the rest: "not frozen salmon", "bento boxes, no lids".
 */
const NOT = list("no, not, without, non, never, except, excluding, minus, but not, other than, rather than, instead of, isnt, arent");
/** These say what it isn't, so "not frozen shrimp" still wants shrimp. "No frozen shrimp" doesn't. */
const ISNT = new Set(["not", "non", "never", "butnot", "isnt", "arent"]);
const NOT_AFTER = list("free, でない, ではない, じゃない, でなく, ではなく, じゃなく, でなくて, じゃなくて, ではなくて, 以外, 抜き, 抜きで, 抜きの, なし, なしで, なしの, 無し, 不使用, 入っていない, 使っていない, 使わない, 不要, いらない, いりません, 除く, 除いて");
/** Lines that are only ever this. Noodles come both ways, so "not frozen" leaves them in. */
const ONLY: Record<string, GoodsId[]> = {
  frozen: ["frozen-foods", "frozen-fish"],
  冷凍: ["frozen-foods", "frozen-fish"],
  冷凍品: ["frozen-foods", "frozen-fish"],
  fresh: ["fish", "produce"],
  生: ["fish", "produce"],
  生鮮: ["fish", "produce"],
  dried: ["seaweed"],
  乾燥: ["seaweed"],
};
const PLAIN = new Set(list("sugar, salt, sodium, 砂糖, 塩, しお, さとう"));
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
  "motor, engine, car, truck, tire, baby, dog, cat, pet, bird, essential, massage, license, flower, toilet, pool, window, storage, office, gym, sporting, golf, epsom, road, rock, printer, copy, photo, world, nail, hydraulic, diesel, fuel, crude, tree, aquarium, garden, contact, lens, sun, solar, gas, table, chair, wall, floor, door, computer, tv, washing, canned, tinned, smoked, flavored, flavor, flavoured, chicken, beef, pork, duck, lamb, turkey, meat, 肉, 牛, 鶏, 豚, 鳥, 牛肉, 豚肉, 鶏肉, 花, 車, 自動車, 犬, 猫, エンジン, ペット, 金魚, 熱帯魚, バス, 入浴, ハム, 缶詰, 缶詰め, 缶, 燻製, スモーク, 風味, 味付き",
);
/** Things in their own right that would otherwise be read as one of ours. */
const OTHER = list(
  "olive oil, オリーブオイル, オリーブ油, bath salt, バスソルト, 機械油, 潤滑油, 灯油, 石油, 重油, 軽油, 飲茶, 牛丼, 天丼, 親子丼, かつ丼, カツ丼, 植木鉢, サングラス, ドライアイス, ごみ箱, ゴミ箱, towel rack, glass cleaner, toilet cleaner, food processor, パン, bread, bread crumb maker, いかが, いかがですか, したい, たいです, 茶色, 水道, 水着, 水槽, 米国, 塩素, 油絵, 油性, 餅つき, 酒粕, 酒かす, キムチの素, rice robot, fish tank, fish food, 豆乳鍋, 寄せ鍋, もつ鍋, ちゃんこ鍋, crab cake, tea light, soap dish, towel bar, glass door, 皿洗い, taco rice, タコライス, fried rice, チャーハン, 炒飯, curry rice, カレーライス, rice pudding, rice wine, rice paper, rice bran, 米ぬか, 米油, fish oil, fish taco, tuna salad, tuna sandwich, crab rangoon, cheese cake, cheesecake, pound cake mix, saltine cracker, sugar cane, sugarcane, さとうきび, サトウキビ, tea cup set, tea tree oil, 塩麹, 塩こうじ, 酢だこ, 久米島, 海鮮丼, うな丼, 鉄火丼, パンケーキ, ケーキ屋, うどん屋, そば屋, 寿司屋, ラーメン屋, 魚屋, 八百屋, 米屋, 酒屋, お茶会, 茶道, 油絵具, ごはんですよ, 杏仁豆腐, 茶碗蒸し",
);
/** Asking, sizes, packs and states. They stay in the message, but they don't make the match any weaker. */
const LIGHT = list(
    "how, much, many, your, ever, room, latte, おろし, what, which, kind, type, sort, where, when, who, can, could, would, will, should, get, buy, supply, import, stock, offer, available, looking, find, my, our, us, me, it, this, that, long, restaurant, hotel, store, cafe, bar, week, month, today, tomorrow, every, japanese, japan, base, mix, concentrate, collar, loin, belly, chunk, cube, diced, shredded, grated, minced, leaf, inch, powder, powdered, sheet, set, kit, paste, bottle, bottled, pack, packet, pouch, box, carton, case, bag, sack, block, bulk, saku, slice, sliced, whole, fresh, raw, iced, instant, premium, organic, grade, large, small, medium, big, mini, size, piece, dozen, jar, can, frozen, 業務用, 国産, 日本産, 無添加, 有機, 本場, 特選, 袋, 箱, 本, 個, 枚, パック, セット, 詰め替え, 詰替, サク, 用, 冷凍, 生, 小売用, 新しい, ケース, 何, 産, フレーク, flake, leave, tube, チューブ, sunday, monday, tuesday, wednesday, thursday, friday, saturday, weekend, morning, afternoon, evening, next, by, until, before, after, about, sea, air, boat, flight, freight, shipment, people, guest, order, banquet, wedding, hokkaido, okinawa, kyoto, tokyo, saipan, guam, tamuning, tumon, harmon, rota, tinian, " +
    "ちょうだい, お願い, おねがい, 頼みます, よろしく, 送って, 送れますか, 送れます, 届けて, 注文したい, 発注, 仕入れ, 仕入れたい, 購入, 購入したい, 買いたい, 買えますか, 売って, 売っていますか, 在庫, 取り扱い, 取扱, お取り扱い, 教えて, 知りたい, 必要, 至急, 急ぎ, 今日, 明日, 今週, 来週, 毎週, 今月, 来月, 毎月, 毎日, 月曜, 火曜, 水曜, 木曜, 金曜, 土曜, 日曜, 月曜日, 火曜日, 水曜日, 木曜日, 金曜日, 土曜日, 日曜日, 週末, まで, までに, から, くらい, ぐらい, ほど, だけ, など, について, 向け, 用に, 人分, 名分, 名様分, 宴会用, 店, 店用, 北海道, 北海道産, 日高, 利尻, 羅臼, 信州, 讃岐, 京都, 宇治, 静岡, 九州, 沖縄, 博多, 札幌, 東京, 大阪, 名古屋, 新潟, 九州産, 静岡産, サイパン, グアム, 安い, 高級, 美味しい, おいしい, 大きい, 小さい, 合う, 使う, 使える, 使い捨て, 大量, 少量, 全部, 種類, パウダー, ペースト, ラテ, レストラン, 食堂, 居酒屋, カフェ, お店, 当店, うち, 新鮮, 新鮮な, 船便, 船便で, 航空便, 航空便で, で, に, へ, な, って",
);
const UNIT = new Set(list("kg, kilo, g, gram, lb, pound, oz, ounce, ml, l, liter, litre, gal, gallon, ct, count, pc, pcs, piece, dozen, tray, tub, pail, cup, pack, pk, packet, case, cs, carton, box, bag, sack, bottle, can, jar, tin, roll, sheet, set, pair, inch, cm, mm, キロ, グラム, リットル, ケース, 箱, 袋, 本, 個, 枚, パック, セット, 缶, 束, 膳, 玉, 食, 丁, 尾, 匹, 杯, 斤, トレー, トレイ, 入り, 入, 号, 升").map(squeeze));
/** The one thing a longer word can still be when it isn't on the list: 寿司皿 is a 皿. */
const TAILS = new Set("皿鉢椀箸麺茶米");
/** Everyday words that start, or are one letter from, one of ours: an egg isn't an eggplant, and a place isn't a plate. */
const NOT_A_START = new Set(
  "花 牛 ぱん table egg gin ham ram rum cat car corn bread butter whisky milk sake beer wine port shell hot hat lotus man bar can cast bat bag yellow silver house party hair body show star ten men wood sport station free flat silk mine pea food good product supply dark light short how much do you have any the what price i we need no not without for and new has fix file was per app must com may too dec part search place claim let take hand apply rest mac tab multi space fill better contain moment beach condition saw sun she ring deep lot pro sat fri oct don ins padding slip ref news stat sea prod clamp slack plane stray dress cleaning wrapped steve san tower cor sharp temp grace filed snow dinner con col bot graph spin mel snap filler spike hoc cab spa foo producer produced contained bam res gen par skew spring cooking vine cooked stationary curly mis ban sweep swept past match serving freeze pick mom cook clean don combo wet dee firm barely straw tom lan hash sha she pearl fork".split(" "),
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
  /** Made from another word's reading. */
  read?: boolean;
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
// The same words in kana and in letters. Anything short enough to be another word in English or Japanese is left out.
for (const [written, kana] of readings) {
  const known = DICTIONARY.get(squeeze(written));
  if (known?.kind === "product" && kana.length > 2) for (const hit of known.hits) addReading(squeeze(kana), hit);
}
for (const [key, { kind, hits }] of [...DICTIONARY]) if (kind === "product" && isKana(key)) for (const word of romaji(key)) if (word.length > 4 && word !== "shake") for (const hit of hits) addReading(squeeze(word), hit);
function addReading(key: string, hit: Hit) {
  const known = DICTIONARY.get(key);
  if (known && (known.kind !== "product" || !known.read)) return;
  addProduct(key, hit);
  DICTIONARY.get(key)!.read = true;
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
for (const [key, { read }] of DICTIONARY) if (/^[a-z]+$/.test(key) && !read) WORDS.add(key);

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
/** Read and understood, and not what they are after. */
const aside = (piece: Piece) => Object.assign(piece, { kind: "light" as Kind });
const drop = (piece: Piece) => Object.assign(piece, { kind: "left" as Kind });

/** A short word found inside a longer unknown one isn't that word: 買いたい has no たい in it. */
function trim(pieces: Piece[]) {
  const touches = (at: number, side: -1 | 1) => {
    const other = pieces[at + side];
    if (!other || (!japanesePiece(other) && other.kind !== "size")) return undefined;
    const second = side === 1 ? other : pieces[at]!;
    return second.tokens[0]!.gap ? undefined : other;
  };
  // A particle needs something to stand after.
  pieces.forEach((piece, i) => {
    if (piece.kind !== "filler" || !japanesePiece(piece) || piece.text.length > 1) return;
    const before = touches(i, -1);
    if (!before || (before.kind === "left" && isKana(before.text))) drop(piece);
  });
  // Japanese has no spaces, so what touches a word is part of it: タコライス isn't rice, and さとうきび isn't sugar.
  const before = pieces.map((_, i) => touches(i, -1));
  const after = pieces.map((_, i) => touches(i, 1));
  const kinds = new Map(pieces.map((piece) => [piece, piece.kind]));
  const another = (piece: Piece, other?: Piece) => {
    const kind = other && kinds.get(other);
    return kind === "left" || kind === "other" || kind === "alcohol" || (kind === "product" && (piece.kind !== "product" || !piece.entry!.hits.some(({ id }) => other!.entry!.hits.some((hit) => hit.id === id))));
  };
  pieces.forEach((piece, i) => {
    if (!japanesePiece(piece) || !["product", "alcohol", "elsewhere"].includes(piece.kind)) return;
    if (another(piece, after[i])) return void drop(piece);
    // 寿司皿 is a 皿. The page calls it a close match.
    // Any kind of 焼酎 is still 焼酎.
    if (piece.kind === "alcohol" && piece.text.length > 1) return;
    if (another(piece, before[i])) {
      if (TAILS.has(piece.text)) piece.slip = true;
      else drop(piece);
    }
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
  let pieces = cover(tokens);
  // "Not frozen shrimp" is shrimp, and not frozen. Read the two apart.
  pieces = pieces.flatMap((piece, i) => {
    const [first, ...rest] = piece.tokens;
    if (piece.kind !== "product" || !rest.length || !ONLY[first!.text] || !ISNT.has(pieces[i - 1]?.text ?? "")) return [piece];
    return [{ kind: "attr" as Kind, text: first!.text, tokens: [first!], entry: DICTIONARY.get(first!.text) }, ...cover(rest)];
  });
  trim(pieces);
  // "10 trays" is an amount of something. On its own it's trays.
  if (!pieces.some((piece) => piece.kind === "product"))
    pieces = pieces.flatMap((piece) => {
      const [, ...unit] = piece.tokens;
      const known = piece.kind === "size" && DICTIONARY.get(unit.map(({ text }) => text).join(""));
      return known && known.kind === "product" ? [{ kind: "size" as Kind, text: piece.text, tokens: piece.tokens.slice(0, 1) }, { kind: "product" as Kind, text: unit.map(({ text }) => text).join(""), tokens: unit, entry: known }] : [piece];
    });

  // いくら is salmon roe, or "how much" once something else is being asked about.
  const products = pieces.filter((piece) => piece.kind === "product");
  for (const piece of products) if (piece.text === "いくら" && products.some((other) => other.text !== "いくら")) drop(piece);

  let diet = pieces.some((piece) => piece.kind === "claim");
  const out = new Set<GoodsId>();
  pieces.forEach((piece, i) => {
    const step = (from: number, side: -1 | 1) => {
      let j = from + side;
      while (pieces[j]?.kind === "filler" && pieces[j]!.text !== "is") j += side;
      return j;
    };
    if (piece.kind === "not" || piece.kind === "notAfter") {
      let at = step(i, piece.kind === "not" ? 1 : -1);
      const ruledOut = (other?: Piece) => {
        if (!other) return;
        if (PLAIN.has(other.text)) diet = true;
        for (const id of ONLY[other.text] ?? []) out.add(id);
        if (["attr", "product", "alcohol"].includes(other.kind)) aside(other);
      };
      ruledOut(pieces[at]);
      // "no lids or chopsticks"
      while (piece.kind === "not" && /^n?or$/.test(pieces[at + 1]?.text ?? "")) ruledOut(pieces[(at = step(at + 1, 1))]);
    }
    if (piece.kind === "elsewhere") for (const other of [pieces[step(i, -1)], pieces[step(i, 1)]]) if (other?.kind === "product") drop(other);
  });
  // A can of mackerel isn't fresh fish. A can of tea is still tea.
  const tinned = (piece: Piece, i: number) =>
    (piece.kind === "size" && /(?:can|tin|缶)$/.test(piece.text)) || (/^(?:can|tin|缶)$/.test(piece.text) && (pieces[i + 1]?.text === "of" || (pieces[i - 1]?.kind === "product" && pieces[i + 1]?.kind !== "filler")));
  if (pieces.some(tinned))
    for (const piece of pieces) if (piece.kind === "product" && !piece.entry!.hits.some(({ id }) => id === "drinks")) drop(piece);
  return { pieces, slip: slip || pieces.some((piece) => piece.slip), diet, out };
}

interface Thing {
  hits: Hit[];
  pieces: Piece[];
  /** Other things named right before it with nothing between: "miso ramen". An amount could belong to either. */
  before: Thing[];
}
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

/** One of our foods, for the kit's reader. A drink with alcohol counts: "no sake in it" is the same kind of request. */
function isFood(word: string): boolean {
  if (PLAIN.has(word)) return false;
  const known = DICTIONARY.get(word);
  return known?.kind === "alcohol" || (known?.kind === "product" && known.hits.some((hit) => line(hit.id).group === "food"));
}
/** Any food at all, in a word the kit's reader knows. */
const A_FOOD = "魚";
/** The kit's reader takes a food as one word, so "red miso" goes to it joined. In Japanese it knows only the common foods, so ours go as one of those. */
function forReader(typed: string, pieces: Piece[]): string {
  let text = typed;
  for (const [i, { kind, text: key, tokens }] of [...pieces.entries()].reverse()) {
    if (kind !== "product" || !isFood(key) || ISNT.has(pieces[i - 1]?.text ?? "")) continue;
    if (isJapanese(key) || tokens.length > 1) text = text.slice(0, tokens[0]!.from) + (isJapanese(key) ? A_FOOD : key) + text.slice(tokens.at(-1)!.to);
  }
  return text;
}
const PRINTED = LINES.flatMap(({ name, short }) => [name.en, short.en, printed(name.ja), printed(short.ja)]);

export function search(query: string): Result {
  const typed = query.trim();
  if (!typed) return { found: LINES.map((entry) => ({ line: entry, subject: { lines: [entry.id] } })), other: { product: "" }, exact: true };
  const tokens = tokenize(typed);
  // The whole request goes along whichever way the buyer asks.
  const other: Subject = { topic: "general", text: typed };
  const request = dietRequest(forReader(typed, cover(tokens)), { names: PRINTED, isFood });
  // No line here prints what it is free of or fit for, so nothing is listed and the buyer's words go as they are.
  if (request && (request.kind !== "contents" || (request.foods.includes(A_FOOD) && !typed.includes(A_FOOD)))) return { found: [], other, diet: true };

  const { pieces, slip, diet: claim, out } = read(typed);
  // "Do your noodles contain egg?" is about the noodles.
  if (request) for (const piece of pieces) if (piece.kind === "product" && request.foods.some((food) => piece.text === food || piece.text.startsWith(food))) aside(piece);
  const diet = claim || request !== null;
  const none: Result = { found: [], other, diet };
  const asks = /[?？]/.test(typed);
  const plain = (id: GoodsId): Found => ({ line: line(id), subject: asks ? { lines: [id], text: typed } : { lines: [id] } });

  const whole = tokens.filter((token) => token.type !== "and" && token.text !== "and").map((token) => token.text).join("");
  const named = NAMES.get(whole);
  if (named) return { ...none, exact: true, found: [plain(named)] };
  for (const [group, words] of GROUPS) if (words.some((word) => squeeze(word) === whole)) return { ...none, exact: true, found: LINES.filter((entry) => entry.group === group).map(({ id }) => plain(id)) };

  const things = heads(pieces);
  const attrs = pieces.filter((piece) => piece.kind === "attr" && piece.entry?.attrs.length);
  const alcohol = things.some(({ pieces: [first] }) => first!.entry!.alcohol) || undefined;
  const raw = (some: Piece[]) => typed.slice(some[0]!.tokens[0]!.from, some.at(-1)!.tokens.at(-1)!.to);

  /** In "tofu and frozen tofu", only the second is frozen. */
  const beside = (attr: Piece, { pieces: own }: Thing) => {
    const gap = pieces.slice(pieces.indexOf(attr) + 1, pieces.indexOf(own[0]!));
    const after = pieces.indexOf(own.at(-1)!) + 1 === pieces.indexOf(attr) && pieces[pieces.indexOf(attr) + 1]?.kind !== "product";
    return after || (pieces.indexOf(attr) < pieces.indexOf(own[0]!) && gap.every((piece) => piece.kind === "attr" || piece.kind === "light" || piece.text === "の"));
  };

  const matched: { id: GoodsId; maybe: boolean }[] = [];
  const names: string[] = [];
  for (const thing of things) {
    // What was ruled out is never the answer.
    let hits = thing.hits.filter(({ id }) => !out.has(id));
    if (!hits.length) continue;
    // With "frozen" or "fresh" beside it, only the lines that say so.
    const said = attrs.filter((attr) => things.length === 1 || beside(attr, thing));
    const some = hits.filter((hit) => said.some((attr) => attr.entry!.attrs.includes(hit.id)));
    if (some.length) hits = some;
    else if (said.some((attr) => /^(?:frozen|冷凍)/.test(attr.text)) && hits.some((hit) => line(hit.id).group === "food")) hits = [{ id: "frozen-foods", maybe: true, tail: false }];
    names.push(raw(thing.pieces));
    for (const hit of hits) {
      const maybe = hit.maybe || slip || (hit.tail && pieces.length > 1);
      const same = matched.find((one) => one.id === hit.id);
      if (!same) matched.push({ id: hit.id, maybe });
      else same.maybe &&= maybe;
    }
  }
  if (matched.length) {
    const unknown = pieces.some((piece) => ["left", "elsewhere", "other"].includes(piece.kind) && /[^\d.,/!$@#%&]/.test(piece.text));
    const guess = unknown || matched.some(({ maybe }) => maybe);
    // One thing named, and nothing else typed at all.
    const bare = !asks && !slip && things.length === 1 && !things[0]!.before.length && pieces.every((piece) => piece.kind === "product");
    // Several things: the subject names every line, or none when part of the text is a guess.
    const several = things.length > 1 || (unknown && pieces.some((piece) => piece.kind === "and"));
    const all: Subject = guess || matched.length > 4 ? other : { lines: matched.map(({ id }) => id), text: typed };
    return {
      ...none,
      alcohol,
      exact: !guess,
      on: bare || guess ? undefined : [...new Set(names)],
      found: matched.map(({ id, maybe }) => ({ line: line(id), maybe, subject: several ? all : bare ? { lines: [id], word: typed } : { lines: [id], text: typed } })),
    };
  }
  if (alcohol) return { ...none, alcohol };

  /** Close by spelling only, so the buyer's own text goes along. */
  const near = (ids: Set<GoodsId>, maybe: boolean): Found[] => LINES.filter(({ id }) => ids.has(id)).map((entry) => ({ line: entry, maybe, subject: { lines: [entry.id], text: typed } }));
  const ruled = pieces.some((piece) => piece.kind === "not" || piece.kind === "notAfter");
  // Only words printed on the cards: 業務用, "shelf-stable".
  if (attrs.length && pieces.every((piece) => piece.entry?.attrs.length || piece.kind === "filler")) {
    const ids = LINES.filter(({ id }) => attrs.every((attr) => attr.entry!.attrs.includes(id))).map(({ id }) => id);
    if (ids.length) return { ...none, exact: true, found: near(new Set(ids), false) };
  }
  // Still typing: the start of something we know. Pasta and matcha are the two worth guessing from an everyday word.
  if (!ruled && whole.length >= (isJapanese(whole) ? 1 : 2) && (!NOT_A_START.has(whole) || /^(?:past|match)$/.test(whole)) && !pieces.some((piece) => ["trade", "place", "other"].includes(piece.kind))) {
    const ids = new Set<GoodsId>();
    for (const [key, { kind, hits, read }] of DICTIONARY) if (kind === "product" && !read && key.startsWith(whole)) for (const hit of hits) ids.add(hit.id);
    if (ids.size) return { ...none, found: near(ids, true) };
  }
  // One wrong kana.
  const kana = pieces.filter((piece) => piece.kind !== "filler").map((piece) => piece.text).join("");
  if (isKana(kana) && !ruled) {
    const close = [...DICTIONARY].find(([key, { kind }]) => kind === "product" && isKana(key) && slipped(kana, key));
    if (close) return { ...none, found: near(new Set(close[1].hits.map(({ id }) => id)), true) };
  }
  const topic = pieces.some((piece) => piece.kind === "place") ? "place" : pieces.some((piece) => piece.kind === "trade") ? "trade" : undefined;
  return { ...none, topic };
}
