import { dietRequest, saysNo } from "../../kit/diet";
import { unsureWords } from "../../kit/plain";
import { LISTED as LINES, listed as line, type Listed as Line } from "./listed";
import { readings, romaji } from "./readings";
import type { GoodsId } from "./art/Goods";
import type { Subject } from "./lang";

/**
 * How a search is read: every word typed has to be accounted for. A word is part of something on the
 * list, an amount with its unit, or on one short list of filler. Japanese has no spaces, so it is
 * accounted for character by character.
 *
 * It only decides which lines to show. Whatever the buyer typed is the question, exactly as typed.
 * There are no phrase patterns to add to; a word that isn't known makes the lines "closest".
 */

/** One product line a search landed on, and what asking there carries along. */
export interface Found {
  line: Line;
  subject: Subject;
  /** Close, but not plainly the same thing. */
  maybe?: boolean;
}
/** A line the search is sure of, or one that only comes closest. Tapped, it says which. */
const row = (id: GoodsId, text: string, exact: boolean, maybe?: boolean): Found => ({ line: line(id), maybe, subject: exact ? { line: id, text } : { line: id, text, close: true } });

export interface Result {
  found: Found[];
  /** Every other way into the form opens with this: the same request, whole. */
  other: Subject;
  /** Drinks with alcohol are on the parent's list but not on this page. */
  alcohol?: boolean;
  /** Every word was understood, and nothing about the match is a guess. */
  exact?: boolean;
  /** A food to leave out, an allergy, a diet or a claim such as "low sodium": nothing here can answer it. */
  diet?: boolean;
  /** Something is ruled out, so choosing Food or Supplies must keep the search. */
  no?: boolean;
  /** Not about a product at all: terms of trade, or where and when. */
  topic?: "trade" | "place";
  /** Parts of a longer order with nothing on the list. The page names each one, so none goes missing. */
  also?: string[];
  /** The search matched these, but has words that aren't plain searching or ordering, so it may mean the opposite. The page says so and shows them only when asked. */
  held?: Found[];
}

/** One search is read several times over: whole, in parts, and for foods to leave out. */
const READ = new Map<string, Token[]>();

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
const NOT = list("no, not, without, non, never, except, excluding, minus, omit, avoid, avoiding, skip, leave out, leaving out, nothing with, but not, other than, rather than, instead of, isnt, arent");
/** These say what it isn't, so "not frozen shrimp" still wants shrimp. "No frozen shrimp" doesn't. */
const ISNT = new Set(["not", "non", "never", "butnot", "isnt", "arent"]);
const NOT_AFTER = list("free, でない, ではない, じゃない, でなく, ではなく, じゃなく, でなくて, じゃなくて, ではなくて, 以外, 抜き, 抜きで, 抜きの, なし, なしで, なしの, 無し, 不使用, 入っていない, 使っていない, 使わない, 不要, いらない, いりません, 除く, 除いて, 対象外, 除外");
/** Lines that are only ever this. Noodles come both ways, so "not frozen" leaves them in. */
const ONLY = new Map<string, GoodsId[]>([
  ["frozen", ["frozen-foods", "frozen-fish"]],
  ["冷凍", ["frozen-foods", "frozen-fish"]],
  ["冷凍品", ["frozen-foods", "frozen-fish"]],
  ["fresh", ["fish", "produce"]],
  ["生", ["fish", "produce"]],
  ["生鮮", ["fish", "produce"]],
  ["dried", ["seaweed"]],
  ["乾燥", ["seaweed"]],
]);
const PLAIN = new Set(list("sugar, salt, sodium, 砂糖, 塩, しお, さとう"));
/** Printed facts about a product that nothing here prints. */
const CLAIM = list("low sodium, reduced sodium, less sodium, low salt, no salt added, low sugar, organic certified, 減塩, 低糖, 糖質, 低カロリー, 無糖, シュガーフリー, ノンシュガー");
const ALCOHOL = list(
  "sake, beer, wine, shochu, soju, liquor, alcohol, spirit, whisky, whiskey, vodka, gin, rum, tequila, umeshu, highball, chuhai, nihonshu, 酒, お酒, 日本酒, 清酒, 焼酎, しょうちゅう, ビール, 生ビール, ワイン, 赤ワイン, 白ワイン, 酒類, アルコール, ウイスキー, ウィスキー, 梅酒, チューハイ, ハイボール, 発泡酒, にほんしゅ, スピリッツ, さけ, おさけ",
);
/** A drink without alcohol isn't alcohol. Nothing here says whether a beer or a sake comes that way. */
const DRY = list("non alcoholic, non alcohol, ノンアルコール, ノンアル");
const TRADE = list(
  "price, pricing, cost, quote, quotation, catalog, catalogue, order, minimum, moq, delivery, deliver, ship, shipping, account, credit, term, invoice, payment, wholesale, 価格, 価格表, 値段, 料金, 見積, 見積もり, 見積り, お見積り, カタログ, 注文, 最低注文, 最小, ロット, 配達, 配送, 納品, 送料, 納期, 納期の目安, リードタイム, lead time, 支払い, 支払, 掛け払い, 掛け売り, 請求書, 取引, 口座, 卸売, 卸, いくらですか, いくらです, おいくら, いくらになりますか",
);
const PLACE = list("tokyo mart, 東京マート, トーキョーマート, トウキョウマート, harmon, ハーモン, tamuning, タムニング, warehouse, 倉庫, showroom, 店舗, 最寄り, address, location, located, hour, open, close, closing, phone, telephone, fax, direction, map, parking, 住所, 所在地, 場所, 営業時間, 営業, 何時, 電話, 電話番号, 地図, 定休日, 行き方, 駐車場");
/** Never frozen, so never a frozen line. */
const LIVE = new Set(list("live, 活, 活き, 生きた, 生きている").map(fold));
/** Beside one of these, the thing isn't ours: motor oil, dog food, chicken curry. */
const ELSEWHERE = list(
  "motor, engine, car, truck, tire, baby, dog, cat, pet, bird, essential, massage, license, flower, toilet, pool, window, storage, office, gym, sporting, golf, epsom, road, rock, printer, copy, photo, world, nail, hydraulic, diesel, fuel, crude, tree, aquarium, garden, contact, lens, sun, solar, gas, table, chair, wall, floor, door, computer, tv, washing, canned, tinned, smoked, flavored, flavor, flavoured, chicken, beef, pork, duck, lamb, turkey, meat, 肉, 牛, 鶏, 豚, 鳥, 牛肉, 豚肉, 鶏肉, 花, 車, 自動車, 犬, 猫, エンジン, ペット, 金魚, 熱帯魚, バス, 入浴, ハム, 缶詰, 缶詰め, 缶, 燻製, スモーク, 風味, 味付き",
);
/** Things in their own right that would otherwise be read as one of ours. */
const OTHER = list(
  "mac and cheese, macaroni and cheese, half and half, job, jobs, hiring, vacancy, career, employment, recruitment, 求人, 採用, 募集, 就職, アルバイト, バイト, 正社員, bull dog, olive oil, オリーブオイル, オリーブ油, bath salt, バスソルト, 機械油, 潤滑油, 灯油, 石油, 重油, 軽油, 飲茶, 牛丼, 天丼, 親子丼, かつ丼, カツ丼, 植木鉢, サングラス, ドライアイス, ごみ箱, ゴミ箱, towel rack, glass cleaner, toilet cleaner, food processor, パン, bread, bread crumb maker, いかが, いかがですか, したい, たいです, 茶色, 水道, 水着, 水槽, 米国, 塩素, 油絵, 油性, 餅つき, 酒粕, 酒かす, キムチの素, rice robot, fish tank, fish food, 豆乳鍋, 寄せ鍋, もつ鍋, ちゃんこ鍋, crab cake, tea light, soap dish, towel bar, glass door, 皿洗い, taco rice, タコライス, fried rice, チャーハン, 炒飯, curry rice, カレーライス, rice pudding, rice wine, rice paper, rice bran, 米ぬか, 米油, fish oil, fish taco, tuna salad, tuna sandwich, crab rangoon, cheese cake, cheesecake, チーズケーキ, pound cake mix, saltine cracker, sugar cane, sugarcane, さとうきび, サトウキビ, tea cup set, tea tree oil, 塩麹, 塩こうじ, 酢だこ, 久米島, 海鮮丼, うな丼, 鉄火丼, パンケーキ, ケーキ屋, うどん屋, そば屋, 寿司屋, ラーメン屋, 魚屋, 八百屋, 米屋, 酒屋, お茶会, 茶道, 油絵具, ごはんですよ, 杏仁豆腐, 茶碗蒸し, もも肉, 鶏もも, 鳥もも, とりもも, 牛もも, 豚もも, もも焼き, momo niku, momoniku, スティックのり, 木工用のり, さらに, さらさら, スポンジ生地, かに玉, こめかみ, squash racket, reading glasses, pan flute, fishing net, fish net, cod liver oil, pickle ball, rose water, ginger snap",
);
/** Asking, sizes, packs and states. They stay in the message, but they don't make the match any weaker. */
const LIGHT = list(
    "january, jan, february, feb, march, april, apr, june, jun, july, jul, august, aug, september, sept, october, november, december, how, much, many, your, ever, room, latte, おろし, what, which, kind, type, sort, where, when, who, can, could, would, will, should, get, buy, supply, import, stock, offer, available, looking, find, my, our, us, me, it, this, that, long, restaurant, hotel, store, cafe, bar, week, month, today, tomorrow, every, japanese, japan, base, mix, concentrate, collar, loin, belly, chunk, cube, diced, shredded, grated, minced, leaf, inch, powder, powdered, sheet, set, kit, paste, bottle, bottled, pack, packet, pouch, box, carton, case, bag, sack, block, bulk, saku, slice, sliced, whole, fresh, raw, iced, instant, premium, organic, grade, large, small, medium, big, mini, size, piece, dozen, jar, can, frozen, 業務用, 国産, 日本産, 無添加, 有機, 本場, 特選, 袋, 箱, 本, 個, 枚, パック, セット, 詰め替え, 詰替, サク, 用, 冷凍, 生, 小売用, 新しい, ケース, 何, 産, フレーク, flake, leave, tube, チューブ, sunday, monday, tuesday, wednesday, thursday, friday, saturday, weekend, morning, afternoon, evening, next, by, until, before, after, about, sea, air, boat, flight, freight, shipment, people, guest, order, banquet, wedding, hokkaido, okinawa, kyoto, tokyo, saipan, guam, tumon, rota, tinian, " +
    "各, 各種, 合計, ちょうだい, お願い, おねがい, 頼みます, よろしく, 送って, 送れますか, 送れます, 届けて, 注文したい, 発注, 仕入れ, 仕入れたい, 購入, 購入したい, 買いたい, 買えますか, 売って, 売っていますか, 在庫, 取り扱い, 取扱, お取り扱い, 教えて, 知りたい, 必要, 至急, 急ぎ, 今日, 明日, 今週, 来週, 毎週, 今月, 来月, 毎月, 毎日, 月曜, 火曜, 水曜, 木曜, 金曜, 土曜, 日曜, 月曜日, 火曜日, 水曜日, 木曜日, 金曜日, 土曜日, 日曜日, 週末, まで, までに, から, くらい, ぐらい, ほど, だけ, のみ, など, について, 向け, 用に, 人分, 名分, 名様分, 宴会用, 店, 店用, 北海道, 北海道産, 日高, 利尻, 羅臼, 信州, 讃岐, 京都, 宇治, 静岡, 九州, 沖縄, 博多, 札幌, 東京, 大阪, 名古屋, 新潟, 九州産, 静岡産, サイパン, グアム, 安い, 高級, 美味しい, おいしい, 大きい, 小さい, 合う, 使う, 使える, 使い捨て, 大量, 少量, 全部, 種類, パウダー, ペースト, ラテ, 活, 活き, 生きた, 生きている, できれば, できるだけ, なるべく, 可能なら, 可能であれば, 出す, 置く, 配る, 作る, 入れる, 盛る, のせる, 添える, 並べる, 贈る, 大きめ, 小さめ, 厚め, 薄め, 太め, 細め, 祭り, お祭り, 夏祭り, 定食, 朝食, 昼食, 夕食, お客様, 大好き, 同じ, やっぱり, やはり, この前, 前回, 先日, 食べた, 頼まれて, 頼まれ, 友達, 友人, 家族, 店長, 仕入れ先, 仕入先, 取引先, 観光客, お土産, 従業員, スタッフ, 足, 木製, 竹製, wooden, レストラン, 食堂, 居酒屋, カフェ, お店, 当店, うち, 新鮮, 新鮮な, 船便, 船便で, 航空便, 航空便で, で, に, へ, な, って",
);
const UNIT = new Set(list("kg, kilo, g, gram, lb, pound, oz, ounce, ml, l, liter, litre, gal, gallon, ct, count, pc, pcs, piece, dozen, tray, tub, pail, cup, pack, pk, packet, case, cs, carton, box, bag, sack, bottle, can, jar, tin, btl, ctn, pkg, dz, doz, ea, bx, bucket, roll, sheet, set, pair, inch, cm, mm, x, キロ, グラム, リットル, ケース, 箱, 袋, 本, 個, 枚, パック, セット, 缶, 束, 膳, 玉, 食, 丁, 尾, 匹, 杯, 斤, トレー, トレイ, 入り, 入, 号, 升, 斗, 斗缶, 合").map(squeeze));
/** "two cases" is an amount. "Two" by itself isn't. */
const COUNTED = new Set(list("one, two, three, four, five, six, seven, eight, nine, ten, twelve, half"));
/** Units too, but words of their own: 日清 has no 日 in it. */
const COUNT = new Set(list("月, 日, 時, 週, 人, 人分, 名分, 名様分"));
/** The one thing a longer word can still be when it isn't on the list: 寿司皿 is a 皿. */
const TAILS = new Set("皿鉢椀箸麺茶米酢");
/** Everyday words that start, or are one letter from, one of ours: an egg isn't an eggplant, and a place isn't a plate. */
const NOT_A_START = new Set(
  "すぽーつ まっち 花 牛 ぱん table egg gin ham ram rum cat car corn bread butter whisky milk sake beer wine port shell hot hat lotus man bar can cast bat bag yellow silver house party hair body show star ten men wood sport station free flat silk mine pea food good product supply dark light short how much do you have any the what price i we need no not without for and new has fix file was per app must com may too dec part search place claim let take hand apply rest mac tab multi space fill better contain moment beach condition saw sun she ring deep lot pro sat fri oct don ins padding slip ref news stat sea prod clamp slack plane stray dress cleaning wrapped steve san tower cor sharp temp grace filed snow dinner con col bot graph spin mel snap filler spike hoc cab spa foo producer produced contained bam res gen par skew spring cooking vine cooked stationary curly mis ban sweep swept past match serving freeze pick mom cook clean don combo wet dee firm barely straw tom lan hash sha she pearl fork".split(" "),
);
/** The last word of a longer name, but no use alone: rice crackers are crackers, a crab cake isn't cake. */
const NOT_A_HEAD = new Set("sake milk crab cake flour powder mix base stock towel bag stone mat room good tool stick paper paste chicken shrimp mushroom vegetable food product supply sauce daily box mochi vinegared soup size pack root age abura ear fry mai cream ball scale cap wash year board warmer plum bean paddle seed wipe".split(" "));
const GROUPS: [Line["group"], string[]][] = [
  ["food", list("food, ingredient, grocery, 食品, 食材, 食料品")],
  ["goods", list("supply, good, nonfood, 用品, 備品, 日用品, 厨房用品・日用品")],
];

/* ---------- Folding: hiragana and katakana, full and half width, capitals and accents read the same ---------- */

function isJapanese(text: string): boolean {
  return /[\u3041-\u30ff\u3400-\u9fff々\u{20000}-\u{3ffff}]/u.test(text);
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
    // Accents, and the marks that only say how an emoji or a kanji is drawn.
    .replace(/[\u0300-\u036f]|[\u20d0-\u20ff]|[\ufe00-\ufe0f]|[\u{e0100}-\u{e01ef}]/gu, "")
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
  type: "word" | "char" | "number" | "and" | "mark" | "emoji";
  text: string;
  /** Where it sits in what was typed. */
  from: number;
  to: number;
  /** A space or a mark stands before it. */
  gap: boolean;
  katakana: boolean;
  /** Read as the word it is one slip away from. */
  slip?: boolean;
}

/** 🍜, 🙏🏽 and 🇬🇺 say nothing about a product. */
const EMOJI = /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200d]$/u;

function tokenize(raw: string): Token[] {
  const known = READ.get(raw);
  if (known) return known;
  if (READ.size > 200) READ.clear();
  const tokens = scan(raw);
  READ.set(raw, tokens);
  return tokens;
}
function scan(raw: string): Token[] {
  // Fold unit by unit, so every folded letter still knows where it was typed. A half-width mark belongs to the kana before it.
  const folded: { c: string; from: number; to: number; katakana: boolean }[] = [];
  for (const match of raw.matchAll(/[\uff66-\uff9d][\uff9e\uff9f]?|[\s\S]\p{M}*/gu)) {
    const katakana = /[\u30a1-\u30faー]/.test(match[0].normalize("NFKC"));
    // One entry per half-character, because that is how text is counted: an emoji or a rare kanji takes two.
    for (const c of fold(match[0]).split("")) folded.push({ c, from: match.index, to: match.index + match[0].length, katakana });
  }
  const text = folded.map(({ c }) => c).join("");
  const tokens: Token[] = [];
  let gap = true;
  let i = 0;
  while (i < text.length) {
    const rest = text.slice(i);
    const number = /^\d+(?:[.,/]\d+)*/.exec(rest)?.[0];
    const word = /^[a-z]+/.exec(rest)?.[0];
    const c = String.fromCodePoint(text.codePointAt(i)!);
    const length = (number ?? word ?? c).length;
    const push = (type: Token["type"], value: string) => {
      tokens.push({ type, text: value, from: folded[i]!.from, to: folded[i + length - 1]!.to, gap, katakana: folded[i]!.katakana });
      gap = false;
    };
    if (number) push("number", number);
    else if (word) push("word", single(word));
    else if (isJapanese(c) && c !== "・") push("char", c);
    else if (/[,、;&+・/\n]/.test(c)) push("and", c);
    else if (/[\s\-‐–—_()"“”「」『』!?:.。~…×*]/.test(c)) gap = true;
    else push(EMOJI.test(c) ? "emoji" : "mark", c);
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

/** The names on the cards. */
const NAMES = new Map<string, GoodsId>();
let LONGEST = 0;
/** うとん is うどん with its marks left off, and しょゆ is しょうゆ typed in a hurry. */
const loose = (kana: string) => kana.normalize("NFD").replace(/[\u3099\u309aーっ]/g, "").replace(/(?<=[おこそとのほもよろょゆゅくすつぬふむる])う/g, "");
const LOOSE = new Map<string, string>();
/** Names of two or three words, for a slip in one of the short ones: "soi sauce". */
const PHRASES: Token[][] = [];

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
function addReading(key: string, hit: Hit) {
  const known = DICTIONARY.get(key);
  if (known && (known.kind !== "product" || !known.read)) return;
  addProduct(key, hit);
  DICTIONARY.get(key)!.read = true;
}

/** Fills the dictionary, once. It takes a phone a moment, so it waits for the search box to be tapped, not for the page to open. */
export function prepare() {
  if (DICTIONARY.size) return;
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
  // 冷凍エビフライ is エビフライ, frozen. Read as 冷凍エビ and フライ it would be two things.
  for (const [key, { kind, hits }] of [...DICTIONARY]) {
    if (kind !== "product" || !isJapanese(key) || key.startsWith("冷凍")) continue;
    for (const hit of hits) if (LINES.find(({ id }) => id === hit.id)!.attrs?.includes("冷凍")) addProduct(`冷凍${key}`, hit);
  }
  // The same words in kana and in letters. Anything short enough to be another word in English or Japanese is left out.
  for (const [written, kana] of readings) {
    const known = DICTIONARY.get(squeeze(written));
    if (known?.kind === "product" && kana.length > 2) for (const hit of known.hits) addReading(squeeze(kana), hit);
  }
  for (const [key, { kind, hits }] of [...DICTIONARY]) {
    if (kind !== "product" || !isKana(key)) continue;
    for (const word of romaji(key)) {
      if (word.length > 4 && word !== "shake") for (const hit of hits) addReading(squeeze(word), hit);
      if (word.length > 2) ROMAJI.set(word, [...new Set([...(ROMAJI.get(word) ?? []), ...hits.map(({ id }) => id)])]);
    }
  }
  for (const word of ROMAJI.keys()) for (const hit of DICTIONARY.get(squeeze(word))?.hits ?? []) if (!ROMAJI.get(word)!.includes(hit.id)) ROMAJI.get(word)!.push(hit.id);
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
  for (const { id, name } of LINES) for (const text of [name.en, name.ja]) NAMES.set(squeeze(printed(text)).replace("and", ""), id);
  LONGEST = Math.max(...[...DICTIONARY.keys()].filter(isJapanese).map((key) => key.length));
  for (const [key, { kind }] of DICTIONARY) if (kind === "product" && isKana(key) && loose(key).length > 2 && !LOOSE.has(loose(key))) LOOSE.set(loose(key), key);
  PHRASES.push(...LINES.flatMap(({ words, maybe = "" }) => list(`${words}, ${maybe}`).map((text) => tokenize(text))).filter((parts) => parts.length > 1 && parts.every(({ type }) => type === "word")));
}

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

/** Reads a misspelled word as the one it is a single slip from. What the buyer typed is still what gets sent. */
function mend(tokens: Token[]): Token[] {
  const known = MENDED.get(tokens);
  if (known) return known;
  const mended = respell(tokens);
  MENDED.set(tokens, mended);
  return mended;
}
const MENDED = new WeakMap<Token[], Token[]>();
function respell(tokens: Token[]): Token[] {
  const out = [...tokens];
  // A short word beside the rest of its name: "soi sauce", "soy sace".
  for (const [i, { type, text: wrong }] of tokens.entries()) {
    if (type !== "word" || wrong.length < 3 || DICTIONARY.has(wrong) || NOT_A_START.has(wrong)) continue;
    for (const phrase of PHRASES) {
      const at = phrase.findIndex(({ text: right }, j) => right.length > 2 && right[0] === wrong[0] && oneSlip(wrong, right) && phrase.every((word, k) => k === j || tokens[i - j + k]?.text === word.text));
      if (at < 0 || DICTIONARY.has(phrase.map((word, k) => (k === at ? wrong : word.text)).join(""))) continue;
      out[i] = { ...tokens[i]!, text: phrase[at]!.text, slip: true };
      break;
    }
  }
  for (const [i, token] of out.entries()) {
    if (token.type !== "word" || token.text.length < 5 || WORDS.has(token.text) || DICTIONARY.has(token.text) || NOT_A_START.has(token.text)) continue;
    const near = [...WORDS].find((word) => slipped(token.text, word) && (DICTIONARY.get(word)?.kind ?? "product") === "product");
    if (near) out[i] = { ...token, text: near, slip: true };
  }
  // A run of kana that doesn't read as it stands, up to where the asking starts: うとんはありますか.
  for (let i = 0; i < out.length; i += 1) {
    const starts = out[i]!.type === "char" && isKana(out[i]!.text) && (out[i]!.gap || out[i - 1]?.type !== "char");
    if (!starts) continue;
    let end = i + 1;
    while (end < out.length && out[end]!.type === "char" && isKana(out[end]!.text) && !out[end]!.gap) end += 1;
    const run = out.slice(i, end);
    const reads = (part: Token[]) => cover(part).every(({ kind }) => kind !== "left");
    if (run.length < 3 || run.length > 24 || (reads(run) && cover(run).every(({ kind }) => kind !== "and"))) continue;
    for (let length = run.length; length > 2; length -= 1) {
      const typed = run.slice(0, length);
      const right = LOOSE.get(loose(typed.map(({ text }) => text).join("")));
      if (!right || !reads(run.slice(length))) continue;
      out.splice(i, length, { ...typed[0]!, text: right, to: typed.at(-1)!.to, slip: true });
      break;
    }
  }
  return out;
}

/** Covers the text with known pieces so that as little as possible is left over, then with as few pieces as possible. */
function cover(tokens: Token[]): Piece[] {
  const n = tokens.length;
  const best: { cost: number; piece?: Piece; next: number }[] = Array.from({ length: n + 1 }, () => ({ cost: 0, next: n }));
  for (let i = n - 1; i >= 0; i -= 1) {
    const first = tokens[i]!;
    let choice = { cost: 10 + best[i + 1]!.cost, piece: { kind: first.type === "and" ? "and" : first.type === "emoji" ? "light" : "left", text: first.text, tokens: [first] } as Piece, next: i + 1 };
    const offer = (length: number, cost: number, piece: Omit<Piece, "tokens">) => {
      const total = cost + best[i + length]!.cost;
      if (total < choice.cost) choice = { cost: total, piece: { ...piece, tokens: tokens.slice(i, i + length) }, next: i + length };
    };
    if (first.type === "number" || COUNTED.has(first.text)) {
      // An amount needs its unit: "5kg", "10 pack". A bare number could mean anything.
      let unit = "";
      for (let j = i + 1; j < Math.min(n, i + 6); j += 1) {
        if (tokens[j]!.type !== "word" && tokens[j]!.type !== "char") break;
        unit += tokens[j]!.text;
        if (UNIT.has(unit) || COUNT.has(unit)) offer(j - i + 1, 1 - unit.length / 100, { kind: "size", text: first.text + unit });
      }
    }
    if (first.type === "word" || first.type === "char") {
      let key = "";
      for (let j = i; j < Math.min(n, i + LONGEST); j += 1) {
        if (tokens[j]!.type !== "word" && tokens[j]!.type !== "char") break;
        key += tokens[j]!.text;
        const known = DICTIONARY.get(key);
        // と and や join two things. ト and ヤ are part of a word: タイヤ isn't タイ and something.
        const inside = j === i && first.katakana && known && ["and", "filler", "light"].includes(known.kind);
        if (known && known.kind !== "left" && !inside) offer(j - i + 1, (known.kind === "product" ? 1 : known.kind === "light" ? 2 : known.kind === "filler" ? 1.2 : 1.1) - key.length / 1000, { kind: known.kind, text: key, entry: known });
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
    // キッコーマンの醤油: a name in katakana is a word, whether or not we know it.
    if (piece.text === "の" && before?.tokens.at(-1)!.katakana) return;
    if (piece.text === "の" && pieces[i - 1]?.tokens[0]!.type === "word") return;
    // のりとはさみ: nothing for は to stand after, so it starts a word.
    if (!before || before.kind === "and" || (before.kind === "left" && isKana(before.text))) drop(piece);
  });
  // Japanese has no spaces, so what touches a word is part of it: タコライス isn't rice, and さとうきび isn't sugar.
  const before = pieces.map((_, i) => touches(i, -1));
  const after = pieces.map((_, i) => touches(i, 1));
  const kinds = new Map(pieces.map((piece) => [piece, piece.kind]));
  const another = (piece: Piece, other?: Piece) => {
    const kind = other && kinds.get(other);
    return kind === "left" || kind === "other" || kind === "alcohol" || (kind === "product" && (piece.kind !== "product" || !piece.entry!.hits.some(({ id }) => other!.entry!.hits.some((hit) => hit.id === id))));
  };
  /** ヤマサ醤油, 日清ラーメン: a name in kanji or katakana, then a food. */
  const named = (at: number) => {
    let name = "";
    for (let j = at - 1; j >= 0 && kinds.get(pieces[j]!) === "left" && japanesePiece(pieces[j]) && (pieces[j]!.tokens[0]!.katakana || !isKana(pieces[j]!.text)); j -= 1) {
      name = pieces[j]!.text + name;
      if (pieces[j]!.tokens[0]!.gap) break;
    }
    return name.length > 1;
  };
  /** いい昆布, 頼んだ味噌: an adjective or a verb, then a food. わたあめ is one word, so a short food in hiragana doesn't count. */
  const told = (at: number) => {
    let words = "";
    for (let j = at - 1; j >= 0 && kinds.get(pieces[j]!) === "left" && japanesePiece(pieces[j]); j -= 1) {
      words = pieces[j]!.text + words;
      if (pieces[j]!.tokens[0]!.gap) break;
    }
    return !pieces[at - 1]!.tokens.at(-1)!.katakana && /.[いただるて]$/.test(words) && !/(?:ない|なかった)$/.test(words) && /[^\u3041-\u3096]|.{3}/.test(pieces[at]!.text);
  };
  pieces.forEach((piece, i) => {
    if (!japanesePiece(piece) || !["product", "alcohol", "elsewhere"].includes(piece.kind)) return;
    if (another(piece, after[i])) return void drop(piece);
    // 寿司皿 is a 皿. The page calls it a close match.
    // Any kind of 焼酎 is still 焼酎.
    if (piece.kind === "alcohol" && piece.text.length > 1) return;
    if (another(piece, before[i])) {
      if (TAILS.has(piece.text) || (piece.text.length > (piece.tokens[0]!.katakana ? 2 : 1) && isFood(piece.text) && named(i)) || (piece.kind === "product" && told(i))) piece.slip = true;
      else drop(piece);
    }
  });
}

const DRY_KEYS = new Set(DRY.map(squeeze));

function read(typed: string) {
  const tokens = mend(tokenize(typed));
  const slip = tokens.some((token) => token.slip);
  let pieces = cover(tokens);
  // Non-alcoholic beer is a drink we can't answer for, not a drink with alcohol.
  const dry = pieces.some(({ text }) => DRY_KEYS.has(text)) && pieces.some(({ kind }) => kind === "alcohol");
  if (dry) for (const piece of pieces) if (piece.kind === "alcohol" || DRY_KEYS.has(piece.text)) aside(piece);
  // "Not frozen shrimp" is shrimp, and not frozen. Read the two apart.
  pieces = pieces.flatMap((piece, i) => {
    const [first, ...rest] = piece.tokens;
    if (piece.kind !== "product" || !rest.length || !ONLY.has(first!.text) || !ISNT.has(pieces[i - 1]?.text ?? "")) return [piece];
    return [{ kind: "attr" as Kind, text: first!.text, tokens: [first!], entry: DICTIONARY.get(first!.text) }, ...cover(rest)];
  });
  trim(pieces);
  // "10 trays" is an amount of something. On its own it's trays.
  if (!pieces.some((piece) => piece.kind === "product" || (piece.kind === "left" && thing(piece))))
    pieces = pieces.flatMap((piece) => {
      const [, ...unit] = piece.tokens;
      const known = piece.kind === "size" && DICTIONARY.get(unit.map(({ text }) => text).join(""));
      return known && known.kind === "product" ? [{ kind: "size" as Kind, text: piece.text, tokens: piece.tokens.slice(0, 1) }, { kind: "product" as Kind, text: unit.map(({ text }) => text).join(""), tokens: unit, entry: known }] : [piece];
    });

  // いくら is salmon roe, or "how much" once something else is being asked about.
  const products = pieces.filter((piece) => piece.kind === "product");
  for (const piece of products) if (piece.text === "いくら" && products.some((other) => other.text !== "いくら")) drop(piece);

  // "keep the lids out"
  pieces.forEach((piece, i) => {
    if (piece.text === "out" && pieces.slice(0, i).some(({ text }) => /^(?:keep|leave|leaving)$/.test(text))) piece.kind = "notAfter";
  });

  let diet = dry || pieces.some((piece) => piece.kind === "claim");
  const out = new Set<GoodsId>(pieces.some(({ text }) => LIVE.has(text)) ? ONLY.get("frozen") : []);
  /** For each "no": whether it named something on the list. */
  const noes: boolean[] = [];
  /** The things it named. */
  const denied: string[] = [];
  pieces.forEach((piece, i) => {
    const step = (from: number, side: -1 | 1) => {
      let j = from + side;
      while (pieces[j]?.kind === "filler" && pieces[j]!.text !== "is") j += side;
      return j;
    };
    // "Do you not carry nori?" asks for it.
    if (piece.text === "not" && pieces[i - 1]?.text === "you" && pieces[i - 2]?.text === "do") return;
    if (piece.kind === "not" || piece.kind === "notAfter") {
      let at = step(i, piece.kind === "not" ? 1 : -1);
      const ruledOut = (other?: Piece) => {
        const known = other !== undefined && (["attr", "product", "alcohol"].includes(other.kind) || PLAIN.has(other.text));
        // "Not Mizkan" is a maker, not a slip for mikan, so a corrected word doesn't count as read.
        noes.push(known && !other.tokens.some(({ slip }) => slip));
        if (!known) return;
        if (other.kind === "product") denied.push(other.text);
        if (PLAIN.has(other.text)) diet = true;
        for (const id of ONLY.get(other.text) ?? []) out.add(id);
        aside(other);
      };
      ruledOut(pieces[at]);
      // "no lids or chopsticks"
      while (piece.kind === "not" && /^n?or$/.test(pieces[at + 1]?.text ?? "")) ruledOut(pieces[(at = step(at + 1, 1))]);
    }
    if (piece.kind === "elsewhere") for (const other of [pieces[step(i, -1)], pieces[step(i, 1)]]) if (other?.kind === "product") drop(other);
  });
  // A can of mackerel isn't fresh fish. A can of tea is still tea.
  const tinned = (piece: Piece, i: number) =>
    (piece.kind === "size" && /(?:can|tin|(?<!斗)缶)$/.test(piece.text)) || (/^(?:can|tin|缶)$/.test(piece.text) && (pieces[i + 1]?.text === "of" || (pieces[i - 1]?.kind === "product" && pieces[i + 1]?.kind !== "filler")));
  if (pieces.some(tinned))
    for (const piece of pieces) if (piece.kind === "product" && !piece.entry!.hits.some(({ id }) => id === "drinks")) drop(piece);
  return { pieces, slip: slip || pieces.some((piece) => piece.slip || LIVE.has(piece.text)), diet, out, noes, denied };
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
const A_FOOD_EN = "fish";
/** "Without", in Japanese typed in our letters. On its own, or before "pear", nashi is a fruit. */
const NASHI = /^(?:nashi|nuki|iranai|irimasen|fuyou)$/;
/**
 * Other ways of saying "without" or "allergic to", put the plain way the kit's reader knows. Most
 * lines have one: えびは嫌い, ebi wa nashi, and "keep the shrimp out of the gyoza" for "no shrimp in the gyoza".
 */
const PLAIN_WAY: [RegExp, string][] = [
  [/動物性(?:の)?(?:原料|食品|食材|成分|素材|由来|もの)?(?:[はがを]|の)?(?:不使用|なし|無し|フリー|抜き|を?含まない|を?使わない|(?:で(?:は)?|じゃ)ない|以外)(?:の)?|植物性(?:原料|素材)?(?:のみ|だけ|100[%％])?(?:の)?|プラントベース|精進(?=だし|出汁)/g, "ヴィーガン"],
  [/\b(?:keep|leave)\s+(?:the\s+)?([\p{L}\s'-]{2,30}?)\s+out of\b/giu, "no $1 in"],
  [/\s+upsets?\s+(?:my|his|her|their|the)\s+(?:stomach|tummy)\b/gi, " allergy"],
  [/[はがも]?(?<!好き)(?:嫌い|きらい|キライ)|は(?:結構|けっこう)です(?!か)|はいいです(?!か)|[はを]?(?:ご)?遠慮(?=し|さ|い|願|$)|[はを](?:控えて|ひかえて|外し|はずし)|[はをが]?(?:対象外|除外)/g, "なし"],
  [/[でがに]?(?:蕁麻疹|じんましん|ジンマシン)|に(?:反応|あたる|あたりま|あたりや|あたった)|が(?:体に)?合わな/g, "アレルギー"],
  [/([a-z])[\s-]+(?:(?:wa|ga|wo|o|mo)[\s-]+)?(?:nuite|nukide|nukino|nashide|nashino|dame|fuka|tabenai|taberarenai|tabemasen|taberaremasen|kirai|nigate)\b/gi, "$1 nuki"],
  [/([a-z])[\s-]+(?:wa|ga|wo|o|mo)[\s-]+(?=(?:nashi|nuki|iranai|irimasen|fuyou)\b)/gi, "$1 "],
];
/** A picture beside "no" is a food: "no 🦐". */
function plainer(text: string): string {
  const pictured = text.replace(/\p{Extended_Pictographic}/gu, (picture, at: number) => (isJapanese(text.slice(at + picture.length, at + picture.length + 2)) ? A_FOOD : ` ${A_FOOD_EN} `));
  return PLAIN_WAY.reduce((said, [other, plain]) => said.replace(other, plain), pictured);
}
/** The kit's reader takes a food as one word, so "red miso" goes to it joined. In Japanese it knows only the common foods, so ours go as one of those. */
function forReader(typed: string, pieces: Piece[]): string {
  let text = typed;
  for (const [i, { kind, text: key, tokens }] of [...pieces.entries()].reverse()) {
    if (kind !== "product" || !isFood(key) || ISNT.has(pieces[i - 1]?.text ?? "")) continue;
    const next = pieces[i + 1]?.tokens[0]!.text ?? "";
    if (!isJapanese(key) && !NASHI.test(key) && NASHI.test(next) && pieces[i + 2]?.tokens[0]!.text !== "pear") {
      text = text.slice(0, tokens[0]!.from) + A_FOOD_EN + text.slice(tokens.at(-1)!.to);
      continue;
    }
    const japanese = isJapanese(key) || /^[はがをも不な]/.test(typed.slice(tokens.at(-1)!.to).trimStart());
    if (japanese || tokens.length > 1 || tokens.some(({ slip }) => slip)) text = text.slice(0, tokens[0]!.from) + (japanese ? A_FOOD : key) + text.slice(tokens.at(-1)!.to);
  }
  return text;
}
const PRINTED = LINES.flatMap(({ name, short }) => [name.en, short.en, printed(name.ja), printed(short.ja)]);

/** What the kit's reader makes of it: a food to leave out, an allergy, a diet. */
function askedToLeaveOut(typed: string) {
  const text = plainer(typed);
  return dietRequest(forReader(text, cover(mend(tokenize(text)))), { names: PRINTED, isFood });
}

const NONE: ReadonlySet<GoodsId> = new Set();

interface Reading extends Result {
  /** Lines ruled out by "not frozen" and the like. */
  out: Set<GoodsId>;
  /** The kit's reader found a food to leave out, so nothing here is listed. */
  kept?: NonNullable<ReturnType<typeof dietRequest>>;
}

/** One request: a thing and what is said about it. `refused` holds the lines of anything ruled out beside it. */
function one(typed: string, refused = NONE): Reading {
  // The whole request goes along whichever way the buyer asks.
  const other: Subject = { topic: "general", text: typed };
  const request = askedToLeaveOut(typed);
  // No line here prints what it is free of or fit for, so nothing is listed and the buyer's words go as they are.
  if (request && (request.kind !== "contents" || (request.foods.includes(A_FOOD) && !typed.includes(A_FOOD)))) return { found: [], other, diet: true, out: new Set(), kept: request };

  const { pieces, slip, diet: claim, out } = read(typed);
  // "Do your noodles contain egg?" is about the noodles.
  if (request) for (const piece of pieces) if (piece.kind === "product" && request.foods.some((food) => piece.text === food || piece.text.startsWith(food))) aside(piece);
  // "Non-alcoholic mirin": nothing here says.
  const dry = pieces.some(({ text }) => DRY_KEYS.has(text)) && pieces.some((piece) => piece.kind === "product" && !piece.entry!.hits.some(({ id }) => id === "drinks"));
  const diet = claim || dry || request !== null;
  const none: Reading = { found: [], other: { ...other, offer: "food" }, diet, out };
  const whole = joined(typed);

  const things = heads(pieces);
  const attrs = pieces.filter((piece) => piece.kind === "attr" && piece.entry?.attrs.length);
  const alcohol = things.some(({ pieces: [first] }) => first!.entry!.alcohol) || undefined;

  /** In "tofu and frozen tofu", only the second is frozen. */
  const beside = (attr: Piece, { pieces: own }: Thing) => {
    const gap = pieces.slice(pieces.indexOf(attr) + 1, pieces.indexOf(own[0]!));
    const after = pieces.indexOf(own.at(-1)!) + 1 === pieces.indexOf(attr) && pieces[pieces.indexOf(attr) + 1]?.kind !== "product";
    return after || (pieces.indexOf(attr) < pieces.indexOf(own[0]!) && gap.every((piece) => piece.kind === "attr" || piece.kind === "light" || piece.text === "の"));
  };

  const matched: { id: GoodsId; maybe: boolean }[] = [];
  for (const thing of things) {
    // What was ruled out is never the answer.
    let hits = thing.hits.filter(({ id }) => !out.has(id));
    if (!hits.length) continue;
    // "Towels, no soap": towels are on two lines, and the one without soap is enough.
    if (hits.some(({ id }) => !refused.has(id))) hits = hits.filter(({ id }) => !refused.has(id));
    // With "frozen" or "fresh" beside it, only the lines that say so.
    const said = attrs.filter((attr) => things.length === 1 || beside(attr, thing));
    const some = hits.filter((hit) => said.some((attr) => attr.entry!.attrs.includes(hit.id)));
    if (some.length) hits = some;
    else if (said.some((attr) => /^(?:frozen|冷凍)/.test(attr.text)) && hits.some((hit) => line(hit.id).group === "food")) hits = [{ id: "frozen-foods", maybe: true, tail: false }];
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
    const goods = matched.every(({ id }) => line(id).group === "goods");
    return { ...none, alcohol, exact: !guess, found: matched.map(({ id, maybe }) => row(id, typed, !guess, maybe)), other: { ...other, offer: goods ? "goods" : "food" } };
  }
  if (alcohol) return { ...none, alcohol };

  /** Close by spelling only, so the buyer's own text goes along. */
  const near = (ids: Set<GoodsId>, maybe: boolean): Found[] => LINES.filter(({ id }) => ids.has(id)).map(({ id }) => row(id, typed, !maybe, maybe));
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
    // A letter or two that starts half the list says nothing yet.
    if (ids.size && ids.size < 6) return { ...none, found: near(ids, true) };
  }
  // One wrong kana.
  const kana = pieces.filter((piece) => piece.kind !== "filler").map((piece) => piece.text).join("");
  if (isKana(kana) && !ruled && !diet) {
    const close = [...DICTIONARY].find(([key, { kind }]) => kind === "product" && isKana(key) && slipped(kana, key));
    if (close) return { ...none, found: near(new Set(close[1].hits.map(({ id }) => id)), true) };
  }
  const topic = pieces.some((piece) => piece.kind === "place") ? "place" : pieces.some((piece) => piece.kind === "trade") ? "trade" : undefined;
  return topic || diet ? { ...none, other, topic } : none;
}

/** The letters of a search with its spaces and marks taken out. */
const joined = (typed: string) => tokenize(typed).filter(({ type, text }) => type !== "and" && type !== "emoji" && text !== "and").map(({ text }) => text).join("");

/** A line's own name, or the name of a whole group: "Soy sauce & miso" isn't two things. */
function byName(typed: string): Result | null {
  const whole = joined(typed);
  const named = NAMES.get(whole);
  const group = GROUPS.find(([, words]) => words.some((word) => squeeze(word) === whole))?.[0];
  const ids = named ? [named] : group ? LINES.filter((entry) => entry.group === group).map(({ id }) => id) : [];
  if (!ids.length) return null;
  return { found: ids.map((id) => row(id, typed, true)), other: { topic: "general", text: typed, offer: ids.every((id) => line(id).group === "goods") ? "goods" : "food" }, exact: true };
}

/* ---------- Whole orders ---------- */

interface Part {
  text: string;
  /** How it is parted from the one before. */
  after: "start" | "line" | "comma" | "and" | "amount";
  amount: boolean;
}

const amount = (piece?: Piece) => piece !== undefined && (piece.kind === "size" || (piece.kind === "left" && piece.tokens[0]!.type === "number"));
/** "thick and thin udon": the first word is about the udon too. */
const DESCRIBES = new Set("hot spicy mild thick thin red white green blue yellow black brown peeled skinless boneless cooked short sweet salty assorted".split(" "));
/** Something that could be asked for, known to us or not. Sizes, politeness and "not frozen" only say more about the thing beside them. */
const thing = (piece: Piece) => ["product", "alcohol", "elsewhere", "other", "trade", "place"].includes(piece.kind) || (piece.kind === "left" && !DESCRIBES.has(piece.text) && /\p{L}{2}|[\u3041-\u9fff]/u.test(piece.text));

/** A pasted order in its parts: at line breaks, commas, "and", "&", "+", and wherever a new amount starts. */
function split(typed: string): Part[] {
  const pieces = cover(mend(tokenize(typed)));
  const amounts = pieces.filter((piece, i) => amount(piece) && !amount(pieces[i - 1])).length;
  // "5 cases udon 2 cases tofu", or "udon 5 cases tofu 2 cases".
  const first = pieces.findIndex((piece) => amount(piece) || thing(piece));
  const leads = amount(pieces[first]);
  const parts: { from: number; to: number; after: Part["after"]; pieces: Piece[] }[] = [];
  let after: Part["after"] = "start";
  /** "no lids or chopsticks": everything up to the next comma is ruled out together. */
  let ruled = false;
  pieces.forEach((piece, i) => {
    const text = piece.text;
    const open = parts.at(-1);
    if (piece.kind === "and") {
      const mark = piece.tokens[0]!.type === "and";
      const hard = mark && /[\n,、;]/.test(text);
      // と inside an unknown word isn't "and".
      const inWord = japanesePiece(piece) && !piece.tokens[0]!.gap && pieces[i - 1]?.kind === "left" && isKana(pieces[i - 1]!.text);
      if (hard) ruled = false;
      if (inWord || (ruled && !amount(pieces[i + 1])) || /^n?or$/.test(text) && ruled) return void (open && (open.pieces.push(piece), (open.to = piece.tokens.at(-1)!.to)));
      after = text === "\n" ? "line" : hard && after !== "line" ? "comma" : after === "line" || after === "comma" ? after : "and";
      return;
    }
    if (piece.kind === "not") ruled = true;
    const run = amount(piece) && !amount(pieces[i - 1]);
    const next = amounts > 1 && after === "start" && open && (leads ? run && open.pieces.some(thing) : !amount(piece) && amount(open.pieces.at(-1)) && open.pieces.some(thing));
    if (!open || after !== "start" || next) {
      if (next) ruled = piece.kind === "not";
      parts.push({ from: piece.tokens[0]!.from, to: piece.tokens.at(-1)!.to, after: open ? (after === "start" ? "amount" : after) : "start", pieces: [piece] });
      after = "start";
    } else {
      open.pieces.push(piece);
      open.to = piece.tokens.at(-1)!.to;
    }
  });
  // What names nothing belongs to the thing before it, or to the first thing after it.
  const whole: typeof parts = [];
  for (const part of parts) {
    const before = whole.at(-1);
    if (before && (!part.pieces.some((piece, i) => thing(piece) && part.pieces[i - 1]?.kind !== "not" && part.pieces[i + 1]?.kind !== "notAfter") || !before.pieces.some(thing)) && !(part.after === "line" && before.pieces.some(thing) && askedToLeaveOut(typed.slice(part.from, part.to)))) {
      if (askedToLeaveOut(typed.slice(part.from, part.to)) && before.pieces.some(thing)) whole.push(part);
      else {
        before.pieces.push(...part.pieces);
        before.to = part.to;
      }
    } else whole.push(part);
  }
  return whole.map(({ from, to, after: how, pieces: own }) => ({ text: typed.slice(from, to), after: how, amount: own.some(amount) }));
}

/** Without the asking around it: 卵はありますか is 卵, and "please, eggs" is eggs. */
function bare(text: string): string {
  const pieces = cover(tokenize(text));
  const asking = (piece?: Piece) => piece?.kind === "filler" || piece?.kind === "and" || piece?.kind === "link";
  // はさみ on its own starts with は, and isn't さみ.
  const particle = (piece?: Piece) => piece?.kind === "filler" && japanesePiece(piece) && piece.text.length === 1;
  while (asking(pieces[0]) && !particle(pieces[0])) pieces.shift();
  while (asking(pieces.at(-1))) pieces.pop();
  // "eggs for Saturday" is eggs.
  const since = pieces.map(({ kind }) => kind).lastIndexOf("link");
  if (since > 0 && pieces.slice(since + 1).every((piece) => piece.kind === "light" || asking(piece))) pieces.length = since;
  return pieces.length ? text.slice(pieces[0]!.tokens[0]!.from, pieces.at(-1)!.tokens.at(-1)!.to) : text.trim();
}

/** An allergy or a faith is about a person, so it holds for everything on the list. */
const PERSON = /allerg|alerg|arer|areg|intoleran|celiac|coeliac|diabet|muslim|jewish|hindu|アレル|あれる|不耐|ムスリム|糖尿/i;

/** The same exclusion, but could it reach this part too? "No pork, shrimp" may rule out both. "3 cases udon" on its own is clear. */
function reaches(part: Part, from: Part, before: boolean, between: Part[]): boolean {
  if (part.amount || between.some(({ after }) => after === "line")) return false;
  if (isJapanese(from.text)) return before;
  const alone = askedToLeaveOut(from.text)?.foods ?? [];
  const both = askedToLeaveOut(before ? `${part.text} ${from.text}` : `${from.text} ${part.text}`)?.foods ?? [];
  return both.length > alone.length;
}

/** Ends a list of things ruled out: "no plates or bowls, just chopsticks". */
const TURNS = /^(?:just|only|but|need|want|instead|yes|please)$/;
/** After one of these, or after は or も, a Japanese "no" is about everything listed before it: 皿、箸、ふたは不要. 弁当箱、ふたなし is a box without its lid. */
const BARE_NO = /^(?:なし|なしで|なしの|無し|抜き|抜きで|抜きの)$/;

/** 箸のみ、鍋は不要: what stands before one of these and a comma is wanted. */
const WANTED = /^(?:のみ|だけ|dake|nomi|下さい|ください|お願い|お願いします|欲しい|ほしい)$/;

/**
 * Takes out everything ruled out, before anything is matched: "no lids, chopsticks or spoons" is three
 * things, "soap - 0" is one. The "no" carries through commas, "and" and "or", up to an amount, a new
 * line, a full stop or a word such as "just".
 */
function takeOut(typed: string): { rest: string; refused: Set<GoodsId>; food: boolean; denied: string[] } | null {
  const pieces = cover(mend(tokenize(typed)));
  const cut = new Set<number>();
  /** "Frozen foods, not frozen fish": two lines of the list, one of them ruled out. Not a food to keep out of something. */
  const lines = new Set<Piece>();
  const between = (i: number) => typed.slice(pieces[i - 1]?.tokens.at(-1)!.to ?? 0, pieces[i]!.tokens[0]!.from) + (pieces[i]!.kind === "and" ? pieces[i]!.text : "");
  const stops = (i: number) => /[;.。)）(（\n?？!！]/.test(between(i));
  const zero = (piece?: Piece) => piece !== undefined && piece.tokens[0]!.type === "number" && piece.tokens[0]!.text === "0";
  const content = (piece?: Piece) => piece?.kind === "product" || piece?.kind === "alcohol";
  const joins = (piece?: Piece) => /^[とや]$/.test(piece?.text ?? "");
  /** At a comma, reading back from a Japanese "no". "皿、箸、ふたは不要" is all three, but in 皿と箸、ふたは不要 the first two are one list and the lid another. */
  const wantedBefore = (at: number, run: number[]) => {
    if (WANTED.test(pieces[at - 1]?.text ?? "")) return true;
    if (run.some((j) => joins(pieces[j]))) return false;
    for (let j = at - 1; j >= 0 && !/[,、\n]/.test(pieces[j]!.text); j -= 1) if (joins(pieces[j])) return true;
    return false;
  };
  const listed = (piece: Piece) => ["product", "alcohol", "and", "filler", "light", "attr", "link"].includes(piece.kind) || (piece.kind === "left" && !amount(piece) && !TURNS.test(piece.text));
  pieces.forEach((piece, i) => {
    const run: number[] = [];
    if (piece.kind === "not") {
      if (piece.text === "not" && pieces[i - 1]?.text === "you") return;
      // "Not frozen shrimp" still wants shrimp.
      if (ISNT.has(piece.text) && ONLY.has(pieces[i + 1]?.tokens[0]!.text ?? "")) {
        if (!content(pieces[i + 1]) || pieces[i + 1]!.tokens.length < 2 || !pieces.slice(0, i).some(content)) return;
        lines.add(pieces[i + 1]!);
      }
      // "No rush, udon" rules nothing out.
      const next = pieces[i + 1];
      if (!next || !refuses(typed.slice(piece.tokens[0]!.from, next.tokens.at(-1)!.to))) return;
      for (let j = i + 1; j < pieces.length && listed(pieces[j]!) && !stops(j); j += 1) run.push(j);
    } else if (piece.kind === "notAfter" && japanesePiece(piece)) {
      const all = !BARE_NO.test(piece.text) || /^[はも]$/.test(pieces[i - 1]?.text ?? "");
      for (let j = i - 1; j >= 0 && listed(pieces[j]!) && !(j + 1 < i && stops(j + 1)) && (all || !/[,、]/.test(pieces[j]!.text)) && !(/[,、]/.test(pieces[j]!.text) && wantedBefore(j, run)); j -= 1) run.push(j);
    } else if (zero(piece)) {
      const own = [i - 1, i - 2, i + 1].find((j) => content(pieces[j]) && !(j < i && stops(i)));
      if (own !== undefined) run.push(own);
    }
    if (run.some((j) => content(pieces[j]))) for (const j of [i, ...run]) cut.add(j);
  });
  if (!cut.size) return null;
  const out = [...cut].map((i) => pieces[i]!).filter(content);
  let rest = "";
  pieces.forEach((piece, i) => (rest += cut.has(i) ? ", " : between(i).replace(/^[,、]$/, "") + typed.slice(piece.tokens[0]!.from, piece.tokens.at(-1)!.to)));
  return { rest: rest.replace(/(?:\s*,\s*)+/g, ", ").replace(/^[\s,]+|[\s,]+$/g, ""), refused: new Set(out.flatMap(({ entry: known }) => known!.hits.map(({ id }) => id))), food: out.some((piece) => isFood(piece.text) && !lines.has(piece)), denied: out.map(({ text }) => text) };
}

/** More ways to say no than the kit's last check knows. A wrong guess here only asks the buyer to write to us. Read in hiragana. */
const NO_MORE = /\b(?:hold the|(?:86|eighty six) (?:the|all|on)|scrap|cancel\w*|quit\w*|stop(?:ped|ping)? (?:the|all|any|with|\w+ing)|against|away from|void|lay off|(?:steer|stay|keep|staying|keeping) (?:clear|away|off)|done with|pass on|cut (?:out )?the|get rid of|lose the|drop the|swap\w*|replac\w*|remov\w*|off (?:limits|my|our|the|this)|(?<!dont |not )(?:forget|forgot) (?:about )?(?:the|that|those)|no ?(?:body|one)|ha(?:s|ve) to go|(?:problem|trouble|issue) (?:for|with)|\w+ less (?=[a-z])|(?:sick|tired) of|ng|dame|yamete|igai|nuki|iranai|muri|kekko)\b/;
const NO_JA = /抜き|ぬき|除[いくき外]|避け|さけて|拒否|無理|苦手|(?<!好き)嫌[いっ]|だめ|駄目|不可|無用|無し|やめ|止め|断[りっわる]|省[いき]|外し|控えて|いらん|要ら|いらな|勘弁|きゃんせる|取り?消|は(?:結構|けっこう)(?!です?か)|はぱす|もう(?:いい|十分|充分)|中止|禁|間に合って|なくて(?:も)?(?:いい|よい|良い|大丈夫|結構)|見送|見合わせ|削[っりる]|抜[いか]|(?:入れ|使わ|載せ|のせ|含ま)ず|(?<=[ぁ-んー一-龯])(?<![とや])なし/;
/** ありませんか asks for it, 足りない is running short of it, and 急ぎません is about time. None of them rules a thing out. */
const POLITE = /(?:あり|ござい|おり|(?:売|扱)って(?:い)?|置いて(?:い)?|(?:もら|買)え|いただけ|頂け|くれ|くださ|でき)ません(?:か|でしょうか)|(?:ない|なかった)(?:です|でしょう)?か(?=[\s?。、!]|$)|すみません|(?:分か|わか)(?:りません|らない)|見つか(?:りません|らない)|足り(?:ません|ない)|急(?:ぎません|がない)|かもしれ(?:ません|ない)|問題ない/g;
/** Names that only sound like a no: 栓抜き, ナイフ, aji no moto. */
const NO_NAMES: string[] = [];
const HOLDS_NO = ["aji no moto", ...DRY];

/** "We're running low" is why they want more. */
const RUNNING_LOW = /残り(?:が|も)?(?:わずか|少な(?:い|く(?:なって)?))|少なくなって|(?:なく|無く)なりそう|切れそう/g;
/** Does it say no to anything, in any wording? */
function refuses(text: string): boolean {
  if (!NO_NAMES.length) NO_NAMES.push(...[...OTHER, ...HOLDS_NO, ...DICTIONARY.keys()].map(fold).filter((name) => name.length > 2 && !["not", "notAfter"].includes(DICTIONARY.get(name)?.kind ?? "") && (saysNo(name) || NO_JA.test(name) || NO_MORE.test(name))));
  let rest = fold(text).replace(/[-‐]/g, " ").replace(POLITE, " | ").replace(RUNNING_LOW, " | ");
  for (const name of NO_NAMES) rest = rest.replaceAll(name, " | ");
  return saysNo(rest) || NO_JA.test(rest) || NO_MORE.test(rest);
}
/** Whether we can tell what the "no" was about: the kit can, or each one names something on the list. */
function understood(text: string): boolean {
  if (askedToLeaveOut(text)) return true;
  const { noes, diet } = read(text);
  return diet || (noes.length > 0 && noes.every(Boolean));
}

/** Romaji names of foods and places. Between two of them, "no" is の. */
const ROMAJI = new Map<string, GoodsId[]>();
const PLACES = new Set(list("hokkaido, kyoto, uji, okinawa, tokyo, osaka, sanuki, shizuoka, kyushu, tsukiji, toyosu, hakata, sapporo, niigata, nagoya, nihon, saipan, guam"));
/** Eaten with things on it or in it, so "ramen no nori" could be ruling the nori out. */
const DISH = new Set(list("ramen, udon, soba, somen, yakisoba, gyoza, gyouza, sushi, onigiri, okonomiyaki, takoyaki, shumai, bento, misoshiru, tsuyu, tare, dashi, nabe, donburi, harumaki, korokke, inari, inarizushi"));
/** Parts and cuts, which are only ever of something: yuzu no kawa. */
const PARTS = new Set(list("kawa, mi, shiru, ha, tane, ne, kona, hone, atama, kama, moto, gu, okazu, kirimi, nikomi, suimono, tsukudani, shoyuzuke, amani, zaiko, nedan, kakaku, nouki, noki, mitsumori, sanpuru, shurui, saizu, katarogu, sanchi, misozuke, shioyaki, teriyaki, nitsuke, sunomono"));
/** Made with the thing before the "no": udon no tsuyu, ebi no tempura. */
const MADE_OF = new Set(list("tsuyu, tare, dashi, tempura, tenpura, sashimi, sushi, karaage, kabayaki, miso, su, abura, kawa, men, nabe, soup, suupu, furai, korokke, gyoza"));

/**
 * The search as it is read, with a few ways of writing "no" spelled out: "w/o", えび×, "tofu wo nozoku".
 * What the buyer typed is still what is sent and shown; `undo` has the way back for each change.
 */
function spell(typed: string): { said: string; undo: [string, string][] } {
  const undo: [string, string][] = [];
  const change = (text: string, pattern: RegExp, make: (...found: string[]) => string) =>
    text.replace(pattern, (...found) => {
      const now = make(...(found as string[]));
      if (now !== found[0]) undo.push([now.trim(), (found[0] as string).trim()]);
      return now;
    });
  let said = typed;
  said = change(said, /(?<![a-zａ-ｚ])[wｗ]\s?[/／\\]\s?[oｏ](?:ut|ｕｔ)?(?![a-zａ-ｚ])/gi, () => " without ");
  said = change(said, /(?<![a-zａ-ｚ])[wｗ][/／]/gi, () => " with ");
  said = change(said, /(?<![a-z])un[\s-]?frozen(?![a-z])/gi, () => "not frozen");
  said = change(said, /(?<![a-z])reitou?(?![a-z])/gi, () => "冷凍");
  // お盆 is a tray, and a holiday in August. "A tofu dish" is a meal, not a plate.
  said = change(said, /お盆(?=に(?:合わせ|向け|備え)|の(?:時期|季節|頃|前)|休み|前|明け|シーズン)/g, () => "夏祭り");
  said = change(said, /(?<=(?:^|\s)(?:an?|new|our|my|signature)\s)((?!(?:soup|soap|soy|serving|side|small|deep)\s)(?:[a-z]+\s){1,2})dish(?=$|[\s,.?!])/gi, (_, food) => food!.trim());
  // Drinks without alcohol, in the one way the list below knows.
  if (/beer|wine|sake|alcohol|ビール|酒|ワイン|アルコール/i.test(said)) {
    said = change(said, /(?<![a-z])(?:alcohol[\s-]?free|(?:zero|no)[\s-]alcohol(?=\s+[a-z])|de[\s-]?alcoholi[sz]ed)(?![a-z])/gi, () => "non alcoholic");
    said = change(said, /アルコール(?:フリー|ゼロ|レス|抜き|なし|無し|不使用)の?|(?:ゼロ|無)アルコールの?/g, () => "ノンアルコール");
    said = change(said, /(?<![\d.．０-９])[0０](?:[.．][0０]+)?\s?[%％](?:\s?(?:abv|alc(?:ohol)?)(?![a-z]))?\s*/gi, () => (isJapanese(said) ? "ノンアルコール" : " non alcoholic "));
  }
  // "Fish -frozen", "plasticless containers", プラスチックフリー容器: only where the word is one we can place. A dash that starts a line is a bullet.
  const placed = (word: string) => ["product", "attr", "alcohol"].includes(DICTIONARY.get(squeeze(word))?.kind ?? "") || PLAIN.has(squeeze(word)) || (word.length > 3 && LINES.some((card) => prints(card, [squeeze(word)]))) || dietRequest(`no ${word}`, { names: PRINTED, isFood }) !== null;
  said = change(said, /(?<=[^\s,、，;・][^\S\n])[-−–‐—－]([^\s\d,、，;・−–‐—－-][^\s,、，;]*)((?:[^\S\n][a-z]+){0,3})/gi, (whole, word, more) => {
    // "-hand soap" is two words of one thing.
    const next = more!.split(" ").filter(Boolean);
    for (let n = next.length; n >= 0; n -= 1) {
      const name = [word, ...next.slice(0, n)].join(" ");
      if (placed(name)) return `${isJapanese(name) ? (ONLY.has(name) ? `（${name}なし）` : `${name}は不要`) : `without ${name}`}${next.slice(n).map((after) => ` ${after}`).join("")}`;
    }
    return whole!;
  });
  said = change(said, /(?<![a-z])((?:[a-z]+\s){0,2})([a-z]{3,})[\s-]?less(?![a-z])/gi, (whole, front, word) => {
    // Payless is a supermarket here.
    if (word!.toLowerCase() === "pay") return whole!;
    const before = front!.split(" ").filter(Boolean);
    for (let n = 0; n <= before.length; n += 1) if (placed([...before.slice(n), word].join(" "))) return `${before.slice(0, n).map((other) => `${other} `).join("")}without ${[...before.slice(n), word].join(" ")}`;
    return whole!;
  });
  said = change(said, /([^\s、,。のはがを]+)(?:フリー(?![スズザ])|レス(?!ト))/g, (whole, word) => (DICTIONARY.get(squeeze(word!))?.kind === "product" ? `${word}不使用` : whole!));
  // A cross beside a thing, unless it stands before an amount: うどん×3箱.
  said = change(said, /(^|[\n,、，。(（/]\s*)[×✕✖✗✘❌🚫]\ufe0f?\s*(?!\d)([^\s\d,、，。×✕✖✗✘❌🚫✅○〇]+)/gu, (_, start, name) => `${start}${isJapanese(name!) ? `${name}は不要` : `no ${name}`}`);
  said = change(said, /([^\s\d,、，。×✕✖✗✘❌🚫]+)\s*(?:[×✕✖✗✘❌🚫]\ufe0f?|(?<=[\u3041-\u30ff\u3400-\u9fff]\s*)(?:[xXｘＸ]|(?:ばつ|バツ)(?=$|[\s、,。.)）])))(?!\s*[\d０-９]|[a-z]|\s*[一二三四五六七八九十])/gu, (_, name) => (isJapanese(name!) ? `${name}は不要` : `no ${name}`));
  // "Tofu wo nozoku", "soba janai".
  said = change(said, /([a-z])[\s-]+(?:(?:de\s?wa|wa|ha|ga|wo|o|mo|ja|jya)[\s-]+)?(?:nozoku|nozoite|nozoki|nozoita|jogai|taishou?gai|fushiyou?|fuyou?|iranai|irimasen|irane?|nashide|nukide|janai|jyanai|janakute|jyanakute|ja nakute|dewanaku(?:te)?|dewanai|nakute|naku|nai)(?:\s+de)?(?![a-z])/gi, (_, last) => `${last}は不要、`);
  // うどんでもそばでもなく.
  said = change(said, /([^\s、,。]+?)でも([^\s、,。]+?)でもなく(?:て)?/g, (_, a, b) => `${a}と${b}は不要、`);
  // "Ramen, chashu nashi". After an amount, or before "pear", nashi is the fruit.
  said = change(said, /([a-z]+)\s+nashi(?!\s+pears?\b)(?![a-z])/gi, (whole, word) => (["light", "filler", "and", "link", "not", "size"].includes(DICTIONARY.get(single(word!.toLowerCase()))?.kind ?? "") || /^(?:asian|korean|sweet|ripe)$/i.test(word!) ? whole! : `${word}は不要、`));
  // "Udon no tsuyu" is うどんのつゆ. "Udon no soba" and "ramen no nori" could still be ruling something out, so those stay a "no".
  said = change(said, /(?<![a-z])([a-z]+)\s+no\s+([a-z]+)(?![a-z])/gi, (whole, a, b) => {
    const [left, right] = [a!.toLowerCase(), b!.toLowerCase()];
    // Aji no moto is a name.
    if (DICTIONARY.has(squeeze(whole!))) return whole!;
    const [of, thing] = [ROMAJI.get(left), ROMAJI.get(right)];
    if (!of && !PLACES.has(left)) return whole!;
    if (PARTS.has(right)) return `${a} の ${b}`;
    if (!thing) return whole!;
    const same = of?.length === 1 && thing.length === 1 && of[0] === thing[0];
    return same || (DISH.has(left) && !MADE_OF.has(right)) ? whole! : `${a} の ${b}`;
  });
  return { said: said === typed ? typed : said.replace(/[^\S\n]+/g, " ").replace(/、\s*(?=$|[、,\n])/g, "").trim(), undo };
}

/** Every way a word is written: 歯ブラシ, はぶらし, haburashi. */
function forms(word: string): string[] {
  const key = squeeze(word);
  const known = FORMS.get(key);
  if (known) return known;
  if (!PAIRS.length) PAIRS.push(...readings.map(([written, read]) => [squeeze(written), squeeze(read)] as [string, string]));
  const all = [key, ...PAIRS.filter((pair) => pair.includes(key)).flat()];
  const made = [...new Set([...all, ...all.filter(isKana).flatMap(romaji)])];
  if (FORMS.size > 2000) FORMS.clear();
  FORMS.set(key, made);
  return made;
}
const FORMS = new Map<string, string[]>();
const PAIRS: [string, string][] = [];
/** Whether a card prints, in either language, something that was ruled out. */
const CARDS = new Map<GoodsId, string[]>();
function prints({ id, name, short, detail }: Line, denied: string[]): boolean {
  let card = CARDS.get(id);
  if (!card) CARDS.set(id, (card = [name.en, name.ja, short.en, short.ja, detail?.en ?? "", detail?.ja ?? ""].map((text) => squeeze(printed(text)))));
  return denied.some((word) => forms(word).some((form) => form.length > (isJapanese(form) ? 0 : 2) && card!.some((text) => text.includes(form))));
}
/** Whether its drawing shows it. Then a plain crate stands in for the drawing. */
const draws = ({ drawn }: Line, denied: string[]) => denied.some((word) => list(drawn).some((thing) => forms(thing).includes(word)));

export function search(query: string): Result {
  const typed = query.trim();
  if (!typed) return look(typed);
  prepare();
  // プラスチック -容器 isn't the name プラスチック容器.
  const { said, undo } = byName(typed) && !/\s[-−–‐—－]\S/.test(typed) ? { said: typed, undo: [] } : spell(typed);
  const result = hold(said, answer(said));
  if (said === typed) return result;
  const own = (subject: Subject) => ({ ...subject, text: typed }) as Subject;
  const back = (text: string) => undo.reduce((now, [after, before]) => now.replace(after, before), text);
  return { ...result, found: result.found.map((one) => ({ ...one, subject: own(one.subject) })), held: result.held?.map((one) => ({ ...one, subject: own(one.subject) })), other: own(result.other), also: result.also?.map(back) };
}

/* ---------- When it isn't a plain search, don't guess ---------- */

/** Brands and makes a buyer names beside a product, and the words of an order typed in romaji. None of them can turn a sentence around. */
const NAMED = new Set(
  list(
    "kikkoman, yamasa, higashimaru, mizkan, kewpie, kewpi, ajinomoto, nissin, maruchan, sapporo, itoen, ito, en, ucc, calbee, meiji, morinaga, glico, lotte, bourbon, kameda, marukome, hikari, hanamaruki, otafuku, bulldog, house, s, b, ebara, daisho, nagatanien, marutai, myojo, hime, shirakiku, nishiki, tamaki, kokuho, tamanishiki, yamamotoyama, riken, ninben, yamaki, marutomo, kagome, suntory, asahi, kirin, pocari, sweat, calpico, calpis, yakult, zojirushi, tiger, shun, global, tojiro, shiseido, lion, kao, unicharm, spam, cheerios, truffle, truffles, santoku, gyuto, nakiri, bath, robe, mixing, husk, custom, contain, contains, source, camp, stackable, microwave, microwavable, safe, rolled, omakase, lacquer, lacquered, chance, wa, ga, wo, o, no, to, ya, de, mo, ni, ka, desu, desuka, masu, kudasai, onegai, onegaishimasu, shimasu, arimasu, arimasuka, gozaimasu, gozaimasuka, imasu, imasuka, hoshii, hoshiidesu, kaitai, kaitaidesu, chumon, chuumon, mitsumori, nedan, kakaku, ikura, ikuradesuka, sumimasen, konnichiwa, konnichi, arigatou, arigatou gozaimasu, sagashite, sagashiteimasu, sagashitemasu, utte, okutte, todokete, haitatsu, zaiko, toriatsukai, hako, fukuro, ko, hon, mai, pakku, kesu, keesu, kyou, ashita, raishu, raishuu, konshu, konshuu, getsuyoubi, kayoubi, suiyoubi, mokuyoubi, kinyoubi, doyoubi, nichiyoubi, made, madeni, made ni, kara, gyomuyo, gyoumuyou, reito, reitou, nama, shinsen, shinsenna, kokusan, shokuhin, shokuzai, nihon, nihonsan, resutoran, izakaya, hoteru, mise, you, yo, ichi, san, shi, go, roku, nana, hachi, kyu, kyuu, ju, juu, nin, bun, donna, dore, nani, dono, oishii, live, dake, nomi, resutoran, tsukau, hoteru, raigetsu, kongetsu, kome, okome, dispenser, refill, entrance, lobby",
  ).map((word) => word.toLowerCase()),
);
/** The ordinary words of asking and ordering in Japanese, beyond those already on the lists above. Nothing here can turn a sentence into a "no". */
const ORDINARY = /探して(?:おり|い)?ます|探しています|探しております|お?見積(?:もり|り)?(?:を)?(?:お願い(?:いた|致)?します|(?:いただ|頂)けますか|ください|下さい)?|(?:を)?(?:お願い(?:いた|致)?し(?:ます|たいです?)|お願いでき(?:ます|る|ません)(?:でしょう)?か)|(?:お)?取(?:り)?扱(?:い)?(?:は|が|って)?(?:あり|ござい|い|おり)?(?:ます|ません)?(?:でしょう)?か|(?:お)?取(?:り)?扱(?:い)?|(?:いただ|頂)け(?:ます|る|ません)(?:でしょう)?か|(?:いただ|頂)きたい(?:です|のですが|と思(?:います|っております))?|(?:可能|大丈夫)でしょうか|可能ですか|でしょうか|ありませんか|ございませんか|いませんか|おりませんか|(?:送|届け|配達し|納品し|用意し|手配し|入荷し|仕入れ|注文し|購入し|買)(?:っ)?(?:て)?(?:もらえ|いただけ|頂け|くれ)(?:ます|ません)か|(?:送|届け|配達|納品|用意|手配|入荷|注文|発注|購入|輸入|供給|提供)(?:は)?(?:して|し|でき|される|予定|可能)?(?:ます|ません)?か|(?:注文|発注|購入|手配|仕入れ|用意|配達|納品|検討|予約|相談)(?:を)?(?:したい|希望|をお願い)(?:です|のですが|と思います|と考えています)?|(?:を)?希望(?:します|しております|です)?|買(?:いたい|えます|える)|使(?:いたい|います|う|用)(?:です)?|欲しい(?:のですが|んですが)|ほしい(?:のですが|んですが)|(?:が)?必要(?:です|なのですが|になりました|としています)?|(?:お)?いくら(?:ですか|でしょうか|くらい|ぐらい|します)?|(?:どんな|どのような|どの|どれ|どちら|どこ|いつ|なに|何)(?:が|で(?!す)|に|まで)?|(?:お)?(?:値段|価格|料金|納期|送料|在庫|種類|サイズ|規格|数量|賞味期限|産地)(?:は|を|が|と|も)?|教えて(?:ください|下さい|いただけますか|もらえますか|ほしいです)?|知りたい(?:です)?|(?:すぐ|早め|なるべく早く|できるだけ早く|至急)(?:に)?|(?:よろしく|宜しく)(?:お願い(?:いた|致)?します)?|(?:いつも)?お世話になっております|はじめまして|初めまして|おはようございます|こんばんは|ありがとうございます|お?問い?合わせ|(?:新規)?(?:開店|開業|オープン)(?:予定|します)?|(?:日本食|和食|寿司|ラーメン)?(?:レストラン|店|屋|居酒屋)(?:で|用|を|です)|ホテル(?:で|用|の)|(?:毎|今|来)(?:日|週|月|年)|(?:月|週)に?\d+回|第\d週|約|およそ|(?:お)?弁当用|(?:お)?子(?:様|供|ども)(?!会)(?:たち|達)?(?:用|向け)?|(?:業務|家庭|贈答|鍋|刺身|寿司|揚げ物|煮物|サラダ|朝食|宴会|客室)用(?:の|に)?|(?:一番|いちばん)?(?:安い|高い|大きい|小さい|大きな|小さな|太い|細い|厚い|薄い|甘い|辛い|濃い|長い|短い|軽い|丸い|白い|赤い|黒い|青い|新しい|古い|美味しい|おいしい|良い|よい)|(?:冷たい|温かい|あたたかい)|人気(?:の)?|おすすめ(?:の)?|お勧め(?:の)?|定番(?:の)?|本格的?(?:な)?|高品質(?:な)?|上質(?:な)?|普通(?:の)?|[一二三四五六七八九十百]+(?:箱|袋|本|個|枚|人|名|キロ|ケース|パック|缶|セット|丁|玉|匹|尾)|(?:お)?(?:ひと|ふた|み|よ)つ|(?:少し|たくさん|多め|少なめ)(?:に)?|(?:いろいろ|色々)(?:な)?|(?:ほか|他)に(?:も)?|(?:もらえ|いただけ|頂け|くれ)(?:ます|る)か|それ(?:と|から)|サンプル|見本|(?:お)?いくつ(?:から)?|新しく|(?:お)?店を(?:開く|開きます|開ける|出す)(?:ので|ため|予定)?|(?:初|はじ)めて|パーティー|イベント|結婚式|宴会|ずつ|の件(?:で|について)?|ご?連絡(?:しました|いたしました|します|いたします)?|定期(?:的)?(?:に)?|(?:と|を)?(?:考えて|検討して)(?:います|おります)|検討中(?:です)?|できれば|可能であれば|(?:が)?(?:もう)?(?:なくなっ|足りなくなっ|切れてしまっ|なくなってしまっ)た(?:ので|ため)|メーカー|銘柄|ブランド|産地|原産国|原材料|成分|保存方法|(?:賞味|消費)期限|入数|入り数|単価|卸値|卸価格|割引|予算|合計|詳細|詳しく|情報|案内|資料|一覧|リスト|写真|メニュー(?:用)?|(?:入荷|発送|配送|出荷|到着)(?:予定|日|状況)?|状況|対応|確認|最低注文数(?:量)?|最小ロット|(?:注文|発注)(?:を)?(?:します|する予定)|(?:大き|小さ|厚|薄|太|細|辛|甘|濃い|安|早)め(?:の|に|で)?|(?:お)?(?:子ども|子供)(?!会)(?:たち|達)?(?:に|が|の|用|向け)?|(?:に|で|を|が)?(?:使う|使える|出す|出せる|置く|作る|作れる|食べる|食べられる|飲む|飲める|配る|合う|入れる|盛る|のせる|乗せる|添える|並べる|贈る|炊く|揚げる|焼く|煮る|提供する)(?=[^\s。、]|$)|[\d一二三四五六七八九十]+[百千万](?:箱|袋|本|個|枚|膳|食|人)?|\d+つ(?:ほど)?|送る|場合(?:の|は|に)?|(?:子供|子ども|町内|忘年|新年|歓迎|送別|懇親|運動|食事)会|(?:社員|修学|団体)旅行|(?:お)?問屋|(?:お)?食事|の具|いつも(?:の)?|前回と同じ|同じ(?:もの)?|先週と同じ|追加(?:で)?|続けて|引き続き|カット(?:して|済み)?|\d+(?:人前|ロール)|人前|ロール|まとめて|頃|ごろ|届(?:き|く)(?:ます)?|(?:なくな|切れ)りそう(?:です)?|お願いしたい(?:のですが|です)?|あと(?=[^はで])|それぞれ|あわせて|合わせて|一緒に|(?:見|食べ)てみたい(?:です)?|売って(?:い)?ます(?:か)?|置いて(?:い)?ます(?:か)?|扱って(?:い)?ます(?:か)?|(?:が)?あれば|(?:なら|でも)?(?:可|OK)/g;
/** "We have udon", and "udon is fine as it is", in words that are each ordinary. */
const HAVE = /ほどほど|(?:は|が)(?:もう|まだ)?(?:在庫が?)?(?:あり|ある|有り)(?:ます)?(?!ます?か|ますでしょうか|ますかね|か|の?でしょうか|[?？])(?:[。、.!！]|$)/;
const OURS = new Set<string>();
/** Words that turn a sentence around, even though one of ours starts the same way. */
const TURNS_ROUND = /^(?:garbage|trash|dog|go|gone|ban|bad|can|cut|do|don|done|end|kill|cancel|less|hold|was|over|off|out|sad|back|stay|cutting|cut|ear|free|wash|leave|bin|ditch|dump|no|not|nope|nah|stop)$/;
/** Said with nothing but kanji, these still turn a thing down. */
const NEVER_PLAIN = /[脱否無嫌禁不止]|反対|廃|処分|返[品金却]|苦情|卒業|他社|他店|別|解約|終了|除|削|撤|既|済|十分|充分|余|過/;
/** Ways of cooking and serving that follow a thing we know: 鯖の味噌煮, うどん専門店. */
const COOKED = /^(?:煮|煮込み|焼き|揚げ|漬け|和え|巻き|蒸し|炒め|定食|料理|専門店|屋|店|用|向け|専用)$/;
/** Everyday phrases that are safe whole, though a word in them isn't. The kit has most of them. */
const SAFE_WHOLE = /\b(?:is it |not )?too late to (?:add|order)\b|\b(?:call|text|email) (?:me|us|her|him) back\b|\bswing by\b|\bbull-?\s?dog\b|\bin different$|\bdifferent (?:sizes?|kinds?|types?|colou?rs?|flavou?rs?|brands?)\b|\b(?:you|u|ya)(?: guys| all)? still (?:have|carry|sell|got)\b|\b(?:just|recently|newly) open(?:ed)?\b|\blately\b|\b(?:its|it's|this is|i'?m|my name is) [a-z]+ (?:from|at|with|here)\b/gi;
/** "Miso and I are finished": the part after "and" is a sentence, not a second item we don't list. */
const SENTENCE = /^\W*(?:i|we|it|they|he|she|that|this)\s+(?:am|are|is|was|were)\b/i;
/** A picture that turns a thing down. */
const TURNED_DOWN = /[👎🙅🤮🤢🛑⛔🚫❌😡😤🗑]/u;
/** Japanese that turns a thing around, in whatever sentence it stands. "Running low" and "is there" don't. */
const JA_AGAINST =
  /(?<!少|すく|足り|切れ|もったい)な(?:い(?!ですか|でしょうか|か[?？。、\s]|かな)|かった|くて)|(?<!すみ)ません(?!か|でしょうか)|飽き|懲り|こりごり|うんざり|さよなら|さらば|お別れ|まず[いか]|臭|(?<!豆)腐|壊|傷|古く|違(?!い)|間違|余っ|余り|多すぎ|過ぎ|すぎ|十分|充分|間に合|足りて|たくさんあ|山ほど|だらけ|ばかり|困|迷惑|文句|不評|不人気|売れ残|残(?:す|る|され|って)|代わり|替え|変え|切り替|交換|廃|処分|返[品金却]|苦情|解約|キャンセル|卒業|引き取|引き上げ|下げて|片付|持ち帰|捨|戻|減ら|控え|休み|休む|やめ|止|終わ|別の(?:店|会社|業者)|よそ|ほか(?:の(?:店|会社|業者)|で)|他(?:の(?:店|会社|業者)|で|社)|隣|ライバル|忘れて|勘弁|遠慮|脱|反対|アンチ|禁|怖|具合|体調|お腹|アレル|届きました|買ったばかり|もらって(?:い)?ます|自前|持参|保留/;
/** Ends by asking for the thing. */
const JA_ASKS =
  /(?:\d+\s?(?:箱|ケース|袋|本|個|枚|パック|缶|膳|丁|匹|尾|切れ|束|瓶|kg|g|キロ|グラム|リットル)(?:です|ほど|くらい|ぐらい|分|だけ|で)?|お願い(?:いた|致)?(?:します|したい(?:です|のですが)?|できますか|できますでしょうか)|(?:ください|下さい)(?:ますか|ませんか)?|(?:欲|ほ)しい(?:です|のですが|んです(?:が|けど)?)?|伺います|がいい(?:です)?|ま(?:す|せん)(?:でしょう)?か(?:ね)?|(?:でしょう|です)か|探して(?:い)?(?:ます|おります|る(?:んです|のです)(?:が|けど)?)|(?:買|使|食べ|頼み|仕入れ|注文し|試し|作り|出し|飲み|見|知り|ておき)(?:い)?たい(?:です|のですが|んです(?:が|けど)?|と思(?:って(?:い)?ます|います))?|(?:要|い)ります|必要(?:です|なんです|なのですが)?|いくら(?:です|くらい|ぐらい)?か?|(?:ある|ない|買える|もらえる|できる)(?:かな)?[?？])[。.!！?？〜～、\s]*(?:よろしく(?:お願いします)?[。!！]*)?$/;
/** Our own words, and everything else a part says, as the kit reads them. Whatever we sell is "item" by then, so its name can't be mistaken for a sentence. */
function inEnglish(part: string, last: boolean, refusal: boolean): string {
  const pieces = cover(mend(tokenize(part))).filter(({ kind }) => !refusal || (kind !== "not" && kind !== "notAfter"));
  const latin = pieces.filter((piece) => !japanesePiece(piece));
  // "Sayonara うどん": what they say it about counts, in whichever script.
  if (latin.some(({ tokens }) => /[a-z]{2}/.test(tokens[0]!.text))) latin.splice(0, latin.length, ...pieces.filter((piece) => !japanesePiece(piece) || piece.kind === "product"));
  // Halfway through typing "miso pasta" is still a search.
  const typing = latin.at(-1);
  if (last && typing?.kind === "left" && typing === pieces.at(-1) && /[a-z]$/i.test(part) && !TURNS_ROUND.test(typing.text) && !/^(?:wa|ga|ni|mo|wo|o)$/.test(latin.at(-2)?.text ?? "") && [...OURS].some((word) => word.startsWith(typing.text))) latin.pop();
  const said = latin.map((piece) => (piece.kind === "product" || piece.tokens.some(({ slip }) => slip) ? "item" : part.slice(piece.tokens[0]!.from, piece.tokens.at(-1)!.to))).join(" ");
  return said.replace(SAFE_WHOLE, " ").replace(/\b(?:less|fewer|more) than (?=\d)|\benough (?=.*\bfor \d)/gi, "");
}
/** What is left of a Japanese part once everything that is plainly searching or ordering is taken out. */
function strange(part: string, matched: boolean, refusal: boolean, asks: boolean): boolean {
  if (!isJapanese(part)) return false;
  const written = part.normalize("NFKC");
  if (HAVE.test(written)) return true;
  if (asks) return false;
  const rest = written.replace(POLITE, " ").replace(ORDINARY, " ");
  const left = cover(mend(tokenize(rest))).filter(({ kind }) => !refusal || (kind !== "not" && kind !== "notAfter"));
  for (let i = 0; i < left.length; i += 1) {
    if (left[i]!.kind !== "left" || !japanesePiece(left[i])) continue;
    const from = i;
    while (left[i + 1]?.kind === "left" && japanesePiece(left[i + 1]) && !left[i + 1]!.tokens[0]!.gap) i += 1;
    const run = rest.slice(left[from]!.tokens[0]!.from, left[i]!.tokens.at(-1)!.to);
    const [before, after] = [left[from - 1], left[i + 1]?.text === "の" ? left[i + 2] : left[i + 1]];
    if (run === "お" || (COOKED.test(run) && before?.kind === "product")) continue;
    if (after && /^(?:用|向け)$/.test(after.text)) continue;
    // A thing we don't have, by itself in an order: 卵, 牛乳, かき揚げ. Beside a match it is a maker's name, before the thing: ヤマサ醤油, キッコーマンの醤油.
    if (!/^[\u30a1-\u30faー\u3400-\u9fff々\u{20000}-\u{3ffff}]+(?:揚げ|焼き|漬け|巻き|煮|和え|干し|蒸し|入り|付き)?$/u.test(run) || NEVER_PLAIN.test(run)) return true;
    if (!matched) continue;
    // ディナーで, スタッフの: who or what it is for comes before the thing. What is said about it comes after.
    if (after && /^(?:で|の|に|から|へ|と)$/.test(left[i + 1]!.text) && !left.slice(0, from).some(({ kind }) => kind === "product") && left.slice(i + 1).some(({ kind }) => kind === "product")) continue;
    // ノリタケ has ノリ in it, and is still one name.
    const oneName = before?.tokens[0]!.katakana && left[from]!.tokens[0]!.katakana && /^[\u30a1-\u30faー]+$/.test(run);
    const apart = left[from]!.tokens[0]!.gap || before?.kind !== "product" || oneName;
    if (after?.kind !== "product" || !apart || (run.length < 2 && !TAILS.has(after.text))) return true;
  }
  return false;
}
/** The last check of all. No list of refusals is ever finished, so a sentence with words we don't know shows nothing until the buyer says to. */
function hold(typed: string, result: Result): Result {
  if (!result.found.length || byName(typed)) return result;
  if (!OURS.size) for (const words of [FILLER, AND, LINK, LIGHT, TRADE, PLACE, OTHER, ELSEWHERE, ALCOHOL, DRY, ...LINES.map(({ name, short, detail, words: own, maybe = "", attrs = "", drawn }) => [name.en, short.en, detail?.en ?? "", own, maybe, attrs, drawn]), [...ROMAJI.keys()], [...PLACES], [...PARTS], [...UNIT], [...DESCRIBES]]) for (const word of words) for (const { type, text } of tokenize(word)) if (type === "word" && !TURNS_ROUND.test(text)) OURS.add(text);
  const rest = takeOut(typed)?.rest ?? typed;
  if (TURNED_DOWN.test(typed) || /\bugh+\b/i.test(typed) || /[、,，\n]\s*(?:(?:なし|無し)\s*(?:$|[、。,，.\n])|nashi\s*[.!]?\s*$)/i.test(typed)) return { found: [], held: result.found, other: result.other };
  const whole = joined(typed);
  // Still typing the start of one of our words.
  if ([...DICTIONARY].some(([key, { kind }]) => kind === "product" && key.startsWith(whole))) return result;
  const parts = split(rest);
  // In Japanese the verdict comes last. A sentence that ends by asking for the thing, with nothing in it that turns one around, is an order, whatever it says about the party.
  const said = rest.normalize("NFKC");
  const asks = isJapanese(rest) && !JA_AGAINST.test(said) && said.split(/[\n。!！]+/).some((sentence) => JA_ASKS.test(sentence.trim()));
  const refusal = result.no === true || result.diet === true;
  const open = parts.flatMap(({ text }, i) => (refuses(text) && understood(text) ? [] : [{ text, matched: look(text).found.length > 0, english: inEnglish(text, i === parts.length - 1, refusal) }]));
  const holds = (text: string) => /\bitem\b/.test(text) || open.some(({ english, matched }) => english === text && (matched || SENTENCE.test(text)));
  const doubtful =
    unsureWords(open.map(({ english }) => english).join(", "), (word) => OURS.has(word) || OURS.has(single(word)) || NAMED.has(word), open.map(({ english }) => english), holds).length > 0 ||
    open.some(({ text, matched }) => strange(text, matched, refusal, asks));
  return doubtful ? { found: [], held: result.found, other: result.other } : result;
}
/** Takes off any card that prints what was ruled out, and any drawing that shows it. */
function answer(typed: string): Result {
  const without = byName(typed) ? null : takeOut(typed);
  const result = decide(typed, without);
  if (!result.no) return result;
  const denied = [...(without?.denied ?? []), ...split(typed).flatMap(({ text }) => read(text).denied)];
  if (!denied.length) return result;
  // Ajinomoto is a seasoning and a maker, and no card says who made it.
  if (denied.some((word) => /^(?:ajinomoto|味の素)$/.test(word))) return { found: [], other: { topic: "general", text: typed }, diet: true, no: true };
  const found = result.found.filter(({ line: card }) => !prints(card, denied)).map((one) => (draws(one.line, denied) ? { ...one, subject: { ...one.subject, crate: true } as Subject } : one));
  return found.length || !result.found.length ? { ...result, found } : { found: [], other: { topic: "general", text: typed }, diet: true, no: true };
}
function decide(typed: string, without: ReturnType<typeof takeOut>): Result {
  const nothing: Result = { found: [], other: { topic: "general", text: typed }, diet: true, no: true };
  if (without) {
    const { rest, refused, food } = without;
    // What is left has to name something. "Go, this week" isn't the start of ごま.
    const wanted = cover(mend(tokenize(rest))).some(({ kind }) => kind === "product" || kind === "attr") ? look(rest, refused) : null;
    // A food to leave out may be inside anything, so it goes the kit's way. Its own line shows only if the rest asks for it.
    if (food && !(wanted?.found.length && wanted.found.every(({ line: { group } }) => group === "goods"))) {
      const result = saidPlainly(typed);
      return !result.found.length || result.found.some(({ line: { id } }) => refused.has(id) && !wanted?.found.some((one) => one.line.id === id)) ? nothing : { ...result, no: true };
    }
    if (!wanted?.found.length || refuses(rest)) return nothing;
    // Every way to ask still carries the whole request.
    return { ...wanted, found: wanted.found.map((one) => ({ ...one, subject: { ...one.subject, text: typed } as Subject })), other: { ...wanted.other, text: typed } as Subject, no: true, diet: wanted.diet || without.denied.some((word) => PLAIN.has(word)) };
  }
  return saidPlainly(typed);
}
/** The last word on every search: a "no" nobody could read lists nothing, because the thing they don't want is the worst thing to show. */
function saidPlainly(typed: string): Result {
  const result = look(typed);
  if (!refuses(typed)) return result;
  const saying = split(typed).filter(({ text }) => refuses(text));
  if (saying.length ? saying.every(({ text }) => understood(text)) : understood(typed)) return { ...result, no: true };
  return { found: [], other: { topic: "general", text: typed }, diet: true, no: true, topic: result.found.length ? undefined : result.topic };
}

function look(typed: string, refusedLines = NONE): Result {
  if (!typed) return { found: LINES.map((entry) => ({ line: entry, subject: { line: entry.id } })), other: { product: "" }, exact: true };
  prepare();
  const name = byName(typed);
  if (name) return name;
  const parts = split(typed);
  if (parts.length < 2) return one(typed, refusedLines);

  const read = parts.map(({ text }) => byName(text) ?? one(text, refusedLines)) as Reading[];
  const refused = read.flatMap(({ kept }, i) => (kept ? [i] : []));
  const nothing: Result = { found: [], other: { topic: "general", text: typed }, diet: true };
  for (const at of refused) {
    const { foods, kind } = read[at]!.kept!;
    // "Udon, no egg" and "nut allergy" are about the whole order. "Gyoza no pork" is about the gyoza,
    // and "5 cases spam no msg" about the spam. "Absolutely no peanuts" names nothing else.
    const things = cover(tokenize(parts[at]!.text)).filter((piece) => ["product", "elsewhere", "other", ...(parts[at]!.amount ? ["left"] : [])].includes(piece.kind) && thing(piece) && !NASHI.test(piece.text) && !/free|less$/.test(piece.text));
    const left = things.filter(({ text }) => !foods.includes(text)).length - (foods.includes(A_FOOD) || foods.includes(A_FOOD_EN) ? 1 : 0);
    if ((kind === "suitable" && PERSON.test(parts[at]!.text)) || left < 1) return nothing;
  }
  const also: string[] = [];
  const found = new Map<GoodsId, Found>();
  const clear = parts.map((part, i) => !refused.some((at) => at !== i && reaches(part, parts[at]!, i < at, parts.slice(Math.min(i, at) + 1, Math.max(i, at) + 1))));
  read.forEach((result, i) => {
    const rows = clear[i] ? result.found : [];
    if (!rows.length && !(result.alcohol && !refused.length)) also.push(bare(parts[i]!.text));
    for (const { line: { id }, maybe } of rows) {
      const same = found.get(id);
      const exact = result.exact || (same !== undefined && !("close" in same.subject));
      found.set(id, row(id, typed, exact, maybe && (same?.maybe ?? true)));
    }
  });
  if (!found.size) return refused.length ? nothing : { ...one(typed), found: [], alcohol: read.some(({ alcohol }) => alcohol) || undefined };
  const rows = [...found.values()];
  return {
    found: rows,
    other: { topic: "general", text: typed, offer: rows.every(({ line: { group } }) => group === "goods") ? "goods" : "food" },
    exact: read.every(({ exact, found: own }, i) => exact || !clear[i] || !own.length),
    alcohol: read.some(({ alcohol }) => alcohol) || undefined,
    diet: read.some(({ diet }) => diet),
    also: also.length ? also : undefined,
  };
}

/** Prawns, squid and roe aren't filleted, so the line about cutting fish to size isn't for them. */
const NOT_FILLETED = new Set(
  list("shrimp, prawn, ebi, ama ebi, amaebi, scallop, hotate, crab, kani, snow crab, king crab, zuwaigani, tarabagani, squid, ika, octopus, tako, lobster, fish roe, ikura, tobiko, masago, mentaiko, tarako, oyster, clam, frozen shrimp, えび, 海老, 冷凍えび, ほたて, 帆立, かに, 蟹, ずわいがに, たらばがに, いか, 烏賊, 冷凍いか, たこ, いくら, とびこ, 明太子, めんたいこ, たらこ, 牡蠣, かき, 冷凍かき, 甘えび, 車えび").map(squeeze),
);
export function noFillets(text = ""): boolean {
  if (!text) return false;
  prepare();
  const named = cover(mend(tokenize(text))).filter(({ kind, entry }) => kind === "product" && entry!.hits.some(({ id }) => id === "frozen-fish" || id === "fish"));
  return named.length > 0 && named.every((piece) => NOT_FILLETED.has(piece.text));
}
