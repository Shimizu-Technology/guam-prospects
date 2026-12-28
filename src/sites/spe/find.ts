import { dietRequest, FOODS, saysNo, signature } from "../../kit/diet";
import { refusals, ruledOut, turnsAway } from "../../kit/guard";
import { partsToShow, unsureWords } from "../../kit/plain";
import { FIRST, items, readClauses } from "./clauses";
import { LISTED as LINES, listed as line, type Listed as Line } from "./listed";
import { readings, romaji } from "./readings";
import type { GoodsId } from "./art/Goods";
import type { Pair } from "./copy";
import type { Subject } from "./lang";
import { understand, type Known } from "./whole";
/** One file for the page to fetch, or to fetch again. */
export { soFar } from "./typing";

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
  /** Nothing is listed because of something they don't want, and it isn't about an allergy, a diet or what is in it. */
  left?: boolean;
  /** Not about a product at all: terms of trade, or where and when. */
  topic?: "trade" | "place";
  /** Parts of a longer order with nothing on the list. The page names each one, so none goes missing. */
  also?: string[];
  /** Which of those are things in their own right that no line lists, such as paper plates. By themselves they are answered with a way to ask, so they are here too. */
  unlisted?: string[];
  /** Things they named and turned down, put off or already have, in their own words. The page says each one is left off, so none goes missing. */
  off?: string[];
  /** What they wrote "hold" for, when that may mean set it aside or leave it off. */
  hold?: string[];
  /** "Udon, no soba, tofu and miso": what they may want, or may have turned down with the soba, in their own words. The page asks once. */
  either?: string;
  /** The rest is part of a Japanese sentence, which can't be cut and still say the same. The page says the whole message goes along. */
  rest?: boolean;
  /** The search has words that aren't plain searching or ordering, so it may mean the opposite. The page says so, and shows these only when asked: the lines for the parts that read plainly by themselves. Often none. */
  held?: Found[];
  /** It asks about salt, sugar, an allergy or what is in it. */
  about?: boolean;
  /** Cards are shown, and something was turned down or a line they named isn't among them. */
  short?: boolean;
  /** They asked to see what there is, so this is the whole list. */
  browse?: boolean;
}

/** The same words are read many times over in one search. Each reading is kept until there are too many. */
function remember<T>(make: (text: string) => T): (text: string) => T {
  const kept = new Map<string, T>();
  return (text) => {
    const had = kept.get(text);
    if (had !== undefined) return had;
    const made = make(text);
    if (kept.size > 500) kept.clear();
    if (made !== undefined) kept.set(text, made);
    return made;
  };
}
/** One search is read several times over: whole, in parts, and for foods to leave out. */
const READ = new Map<string, Token[]>();

/* ---------- Word lists. All in the folded form: lower case, hiragana for katakana, singular. ---------- */

const list = (text: string) => text.split(",").map((word) => word.trim()).filter(Boolean);

/** Words that only carry the asking. Never add one that says what, how many, for whom, when or not. */
const FILLER = list("do, does, you, have, has, got, carry, sell, the, a, an, any, some, please, need, want, i, we, is, are, there, of, hi, hello, thanks, thank, は, が, を, の, も, か, です, ですか, ありますか, あります, ある, ございますか, ください, 下さい, 欲しい, ほしい, 欲しいです, ほしいです, 必要です, お願いします, 探しています, 探してます, すみません, こんにちは");
/** Two things are being asked for. */
const AND = list("and, or, plus, と, や, とか, やら, または, and also");
/** What follows describes the thing before it: "bowls for ramen". */
const LINK = list("for, with, in, on, from, to, by, at, per, like");
/**
 * What was ruled out is never the answer. Foods to leave out, allergies and diets are read by the kit
 * before anything here, so these are for the rest: "not frozen salmon", "bento boxes, no lids".
 */
const NOT = list("no, not, without, non, never, except, excluding, minus, omit, avoid, avoiding, skip, leave out, leaving out, nothing with, but not, other than, rather than, instead of, isnt, arent");
/** These say what it isn't, so "not frozen shrimp" still wants shrimp. "No frozen shrimp" doesn't. */
const ISNT = new Set(["not", "non", "never", "butnot", "isnt", "arent"]);
const COLD = new Set<GoodsId>(["fish", "produce", "frozen-foods", "frozen-fish"]);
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
const CLAIM = list("low sodium, reduced sodium, less sodium, low salt, no salt added, low sugar, organic certified, sugar free, sugarfree, unsweetened, boneless, skinless, 骨なし, 皮なし, 減塩, 無添加, 低糖, 糖質, 低カロリー, 無糖, シュガーフリー, ノンシュガー");
const ALCOHOL = list(
  "sake, beer, wine, shochu, soju, liquor, alcohol, spirit, whisky, whiskey, vodka, gin, rum, tequila, umeshu, highball, chuhai, nihonshu, 酒, お酒, 日本酒, 清酒, 焼酎, しょうちゅう, ビール, 生ビール, ワイン, 赤ワイン, 白ワイン, 酒類, アルコール, ウイスキー, ウィスキー, 梅酒, チューハイ, ハイボール, 発泡酒, にほんしゅ, スピリッツ, さけ, おさけ, asahi, asahi super dry, super dry, asahi beer, kirin, kirin ichiban, kirin beer, sapporo, sapporo beer, sapporo premium, suntory, suntory whisky, hibiki, nikka, yebisu, dassai, gekkeikan, hakutsuru, ozeki, choya, iichiko, アサヒ, スーパードライ, アサヒスーパードライ, キリン, キリン一番搾り, 一番搾り, サッポロ, サッポロ黒ラベル, 黒ラベル, サントリー, 響, ニッカ, エビス, ヱビス, 獺祭, 月桂冠, 白鶴, チョーヤ, いいちこ, awamori, orion, orion beer, 泡盛, あわもり, オリオン, オリオンビール, 地酒, jizake",
);
/** A drink without alcohol isn't alcohol. Nothing here says whether a beer or a sake comes that way. */
const DRY = list("non alcoholic, non alcohol, ノンアルコール, ノンアル");
const TRADE = list(
  "price, pricing, cost, quote, quotation, catalog, catalogue, order, minimum, moq, delivery, deliver, ship, shipping, account, credit, term, invoice, payment, wholesale, 価格, 価格表, 値段, 料金, 見積, 見積もり, 見積り, お見積り, カタログ, 注文, 最低注文, 最低注文量, 最低注文数, 最低注文数量, 最低発注, 最低発注量, 最低発注数, 最低発注数量, 最小発注量, 最小注文数, 発注量, 最低ロット, 最小ロット, ロット数, 最小, ロット, open an account, open account, new account, 口座開設, 配達, 配送, 納品, 送料, 納期, 納期の目安, リードタイム, lead time, 支払い, 支払, 掛け払い, 掛け売り, 請求書, 取引, 口座, 卸売, 卸, いくらですか, いくらです, おいくら, いくらになりますか",
);
const PLACE = list("tokyo mart, 東京マート, トーキョーマート, トウキョウマート, harmon, ハーモン, tamuning, タムニング, warehouse, 倉庫, showroom, 店舗, 最寄り, address, location, located, hour, open, close, closing, phone, telephone, fax, direction, map, parking, 住所, 所在地, 場所, 営業時間, 営業, 何時, 電話, 電話番号, 地図, 定休日, 行き方, 駐車場");
/** Never frozen, so never a frozen line. */
const LIVE = new Set(list("live, 活, 活き, 生きた, 生きている").map(fold));
/** Beside one of these, the thing isn't ours: motor oil, dog food, chicken curry. */
const ELSEWHERE = list(
  "motor, engine, car, truck, tire, baby, dog, cat, pet, bird, essential, massage, license, flower, toilet, pool, window, storage, office, gym, sporting, golf, epsom, road, rock, printer, copy, photo, world, nail, hydraulic, diesel, fuel, crude, tree, aquarium, garden, contact, lens, sun, solar, gas, table, chair, wall, floor, door, computer, tv, washing, smoked, flavored, flavor, flavoured, chicken, beef, pork, duck, lamb, turkey, meat, 肉, 牛, 鶏, 豚, 鳥, 牛肉, 豚肉, 鶏肉, 花, 車, 自動車, 犬, 猫, エンジン, ペット, 金魚, 熱帯魚, バス, 入浴, ハム, 燻製, スモーク, 風味, 味付き",
);
/** What a dish is made with: pork gyoza, beef udon. */
const MEAT = new Set(list("chicken, beef, pork, duck, lamb, turkey, meat, 肉, 牛, 鶏, 豚, 牛肉, 豚肉, 鶏肉").map(fold));
/** Things in their own right that would otherwise be read as one of ours. */
const OTHER = list(
  "paper plate, paper cup, paper bag, paper bowl, 紙皿, 紙コップ, 紙袋, 炭, 木炭, 備長炭, 紙ボウル, mac and cheese, macaroni and cheese, half and half, job, jobs, hiring, vacancy, career, employment, recruitment, 求人, 採用, 募集, 就職, アルバイト, バイト, 正社員, bull dog, olive oil, オリーブオイル, オリーブ油, bath salt, バスソルト, 機械油, 潤滑油, 灯油, 石油, 重油, 軽油, 飲茶, 牛丼, sushi boat, sake kasu, sakekasu, sake lees, 天丼, 親子丼, かつ丼, カツ丼, 植木鉢, サングラス, ドライアイス, ごみ箱, ゴミ箱, towel rack, glass cleaner, toilet cleaner, food processor, パン, bread, bread crumb maker, いかが, いかがですか, したい, たいです, 茶色, 水道, 水着, 水槽, 米国, 塩素, 油絵, 油性, 餅つき, 酒粕, 酒かす, キムチの素, rice robot, fish tank, fish food, 豆乳鍋, 寄せ鍋, もつ鍋, ちゃんこ鍋, crab cake, tea light, soap dish, towel bar, glass door, 皿洗い, taco rice, タコライス, fried rice, チャーハン, 炒飯, curry rice, カレーライス, rice pudding, rice wine, rice paper, rice bran, 米ぬか, 米油, fish oil, fish taco, tuna salad, tuna sandwich, crab rangoon, cheese cake, cheesecake, チーズケーキ, pound cake mix, saltine cracker, sugar cane, sugarcane, さとうきび, サトウキビ, tea cup set, tea tree oil, 塩麹, 塩こうじ, 酢だこ, 久米島, 海鮮丼, うな丼, 鉄火丼, パンケーキ, ケーキ屋, うどん屋, そば屋, 寿司屋, ラーメン屋, 魚屋, 八百屋, 米屋, 酒屋, お茶会, 茶道, 油絵具, ごはんですよ, 杏仁豆腐, 茶碗蒸し, もも肉, 鶏もも, 鳥もも, とりもも, 牛もも, 豚もも, もも焼き, momo niku, momoniku, スティックのり, 木工用のり, さらに, さらさら, スポンジ生地, かに玉, こめかみ, squash racket, reading glasses, pan flute, fishing net, fish net, cod liver oil, pickle ball, rose water, ginger snap",
);
/** Asking, sizes, packs and states. They stay in the message, but they don't make the match any weaker. */
const LIGHT = list(
    "canned, tinned, 缶詰, 缶詰め, 一斗缶, 柵, とりあえず, あと, 付き, 仕切り, 仕切り付き, january, jan, february, feb, march, april, apr, june, jun, july, jul, august, aug, september, sept, october, november, december, how, much, many, your, ever, room, latte, おろし, what, which, kind, type, sort, where, when, who, can, could, would, will, should, get, buy, supply, import, stock, offer, available, looking, find, my, our, us, me, it, this, that, long, restaurant, hotel, store, cafe, bar, week, month, today, tomorrow, every, japanese, japan, base, mix, concentrate, collar, loin, belly, chunk, cube, diced, shredded, grated, minced, leaf, inch, powder, powdered, sheet, set, kit, paste, bottle, bottled, pack, packet, pouch, box, carton, case, bag, sack, block, bulk, saku, slice, sliced, whole, fresh, raw, iced, instant, premium, organic, grade, large, small, medium, big, mini, size, piece, dozen, jar, can, frozen, 業務用, 国産, 日本産, 無添加, 有機, 本場, 特選, 袋, 箱, 本, 個, 枚, パック, セット, 詰め替え, 詰替, サク, 用, 冷凍, 生, 小売用, 新しい, ケース, 何, 産, フレーク, flake, leave, tube, チューブ, sunday, monday, tuesday, wednesday, thursday, friday, saturday, weekend, morning, afternoon, evening, next, by, until, before, after, about, sea, air, boat, flight, freight, shipment, people, guest, order, banquet, wedding, hokkaido, okinawa, kyoto, tokyo, saipan, guam, tumon, rota, tinian, " +
    "各, 各種, 合計, ちょうだい, お願い, おねがい, 頼みます, よろしく, 送って, 送れますか, 送れます, 届けて, 注文したい, 発注, 仕入れ, 仕入れたい, 購入, 購入したい, 買いたい, 買えますか, 売って, 売っていますか, 在庫, 取り扱い, 取扱, お取り扱い, 教えて, 知りたい, 相談, ご相談, 相談したい, 相談したいです, 相談させて, 検討, 検討中, 検討して, 検討しています, について, に関して, の件, の件で, 必要, 至急, 急ぎ, 今日, 明日, 今週, 来週, 毎週, 今月, 来月, 毎月, 毎日, 月曜, 火曜, 水曜, 木曜, 金曜, 土曜, 日曜, 月曜日, 火曜日, 水曜日, 木曜日, 金曜日, 土曜日, 日曜日, 週末, まで, までに, から, くらい, ぐらい, ほど, だけ, のみ, など, について, 向け, 用に, 人分, 名分, 名様分, 宴会用, 店, 店用, 北海道, 北海道産, 日高, 利尻, 羅臼, 信州, 讃岐, 京都, 宇治, 静岡, 九州, 沖縄, 博多, 札幌, 東京, 大阪, 名古屋, 新潟, 九州産, 静岡産, サイパン, グアム, 安い, 高級, 美味しい, おいしい, 大きい, 小さい, 合う, 使う, 使える, 使い捨て, 大量, 少量, 全部, 種類, パウダー, ペースト, ラテ, 活, 活き, 生きた, 生きている, できれば, できるだけ, なるべく, 可能なら, 可能であれば, 出す, 置く, 配る, 作る, 入れる, 盛る, のせる, 添える, 並べる, 贈る, 大きめ, 小さめ, 厚め, 薄め, 太め, 細め, 祭り, お祭り, 夏祭り, 定食, 朝食, 昼食, 夕食, お客様, 大好き, 辛くない, 甘くない, 濃くない, 高くない, しょっぱくない, いつも, いつもの, 同じ, やっぱり, やはり, この前, 前回, 先日, 食べた, 頼まれて, 頼まれ, 友達, 友人, 家族, 店長, 仕入れ先, 仕入先, 取引先, 観光客, お土産, 従業員, スタッフ, 足, 木製, 竹製, wooden, レストラン, 食堂, 居酒屋, カフェ, お店, 当店, うち, 新鮮, 新鮮な, 船便, 船便で, 航空便, 航空便で, で, に, へ, な, って",
);
const UNIT = new Set(list("kg, kilo, g, gram, lb, pound, oz, ounce, ml, l, liter, litre, gal, gallon, ct, count, pc, pcs, piece, dozen, tray, tub, pail, cup, pack, pk, packet, case, cs, carton, box, bag, sack, bottle, can, jar, tin, btl, ctn, pkg, dz, doz, ea, bx, bucket, roll, sheet, set, pair, inch, cm, mm, x, キロ, グラム, リットル, ケース, 箱, 袋, 本, 個, 枚, パック, セット, 缶, 束, 膳, 玉, 食, 丁, 尾, 匹, 杯, 斤, トレー, トレイ, 入り, 入, 号, 升, 斗, 斗缶, 合").map(squeeze));
/** "two cases" is an amount. "Two" by itself isn't. */
const COUNTED = new Set(list("one, two, three, four, five, six, seven, eight, nine, ten, twelve, half"));
/** Units too, but words of their own: 日清 has no 日 in it. */
const COUNT = new Set(list("月, 日, 時, 週, 人, 人分, 人前, 名分, 名様分"));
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

/** Makers buyers ask for by name, and the line their goods would be on. The page never says one is stocked. */
const MADE_BY: [GoodsId, string[]][] = [
  ["soy", list("kikkoman, yamasa, higeta, marukome, hanamaruki, hikari miso, キッコーマン, ヤマサ, ヒゲタ, マルコメ, ハナマルキ, ひかり味噌")],
  ["seasonings", list("kewpie, mizkan, otafuku, ebara, キューピー, ミツカン, オタフク, エバラ")],
  ["noodles", list("nissin, maruchan, sapporo ichiban, 日清, マルちゃん, サッポロ一番")],
  ["drinks", list("itoen, ito en, calpico, calpis, pocari sweat, yakult, 伊藤園, カルピス, カルピコ, ポカリスエット, ポカリ, ヤクルト, oi ocha, ooi ocha, kirin lemon, キリンレモン, 午後の紅茶, 生茶, 伊右衛門, 綾鷹, 爽健美茶, サントリーウーロン茶, サントリー烏龍茶, boss coffee, georgia coffee, mitsuya cider, 三ツ矢サイダー, アクエリアス, aquarius, おーいお茶, お〜いお茶")],
  ["rice", list("nishiki, tamanishiki, kokuho rose, kokuho, tamaki, tamaki gold, tamaki haiga, タマキ, 田牧米")],
  ["snacks", list("kit kat, kitkat, kit kat matcha, matcha kit kat, キットカット, 抹茶キットカット, キットカット抹茶")],
  ["seaweed", list("ninben, yamamotoyama, にんべん, 山本山")],
];
const MAKERS = new Set<string>();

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
  for (const [id, names] of MADE_BY)
    for (const name of names) {
      const key = squeeze(name);
      if (!DICTIONARY.has(key)) MAKERS.add(key);
      addProduct(key, { id, maybe: true, tail: false });
    }
  // お刺身, お豆腐.
  for (const [key, { kind, hits }] of [...DICTIONARY]) {
    if (kind === "product" && isJapanese(key) && !/^[おご]/.test(key) && !MAKERS.has(key) && (isKana(key) ? key.length > 2 : key.length > 1) && !DICTIONARY.has(`お${key}`)) for (const hit of hits) addReading(`お${key}`, hit);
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
    if (type !== "word" || wrong.length < 3 || DICTIONARY.has(wrong) || NOT_A_START.has(wrong) || NAMED.has(wrong)) continue;
    for (const phrase of PHRASES) {
      const at = phrase.findIndex(({ text: right }, j) => right.length > 2 && right[0] === wrong[0] && oneSlip(wrong, right) && phrase.every((word, k) => k === j || tokens[i - j + k]?.text === word.text));
      if (at < 0 || DICTIONARY.has(phrase.map((word, k) => (k === at ? wrong : word.text)).join(""))) continue;
      out[i] = { ...tokens[i]!, text: phrase[at]!.text, slip: true };
      break;
    }
  }
  for (const [i, token] of out.entries()) {
    // A maker is never a food spelled wrong: Hibiki isn't hijiki.
    if (token.type !== "word" || token.text.length < 4 || WORDS.has(token.text) || DICTIONARY.has(token.text) || NOT_A_START.has(token.text) || NAMED.has(token.text)) continue;
    // Two letters the wrong way round in a short one: "udno".
    const near = token.text.length === 4 ? [...ROMAJI.keys()].find((word) => word.length === 4 && [0, 1, 2].some((at) => token.text === word.slice(0, at) + word[at + 1] + word[at] + word.slice(at + 2))) : [...WORDS].find((word) => slipped(token.text, word) && (DICTIONARY.get(word)?.kind ?? "product") === "product");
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
      // Written right as it stands, before a と: ティーパックとアメニティ.
      if (DICTIONARY.has(typed.map(({ text }) => text).join("")) && cover(run.slice(length))[0]?.kind === "and") break;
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
        if (UNIT.has(unit) || (unit === "つ" && tokens[j + 1]?.text !== "ゆ") || COUNT.has(unit)) offer(j - i + 1, 1 - unit.length / 100, { kind: "size", text: first.text + unit });
      }
    }
    if (first.type === "word" || first.type === "char") {
      let key = "";
      for (let j = i; j < Math.min(n, i + LONGEST); j += 1) {
        if (tokens[j]!.type !== "word" && tokens[j]!.type !== "char") break;
        key += tokens[j]!.text;
        const known = DICTIONARY.get(key);
        // と and や join two things. ト and ヤ are part of a word: タイヤ isn't タイ and something.
        // やって is a verb, and やつ a thing.
        const inside = j === i && ((first.katakana && known && ["and", "filler", "light"].includes(known.kind)) || (first.text === "や" && /^[っつ]$/.test(tokens[i + 1]?.text ?? "")));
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
    const kind = other && !MAKERS.has(other.text) && kinds.get(other);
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
    return !pieces[at - 1]!.tokens.at(-1)!.katakana && /.[いただるて]$/.test(words) && (!/(?:ない|なかった)$/.test(words) || /(?:辛|甘|高|大き|小さ|重|濃|しょっぱ)くない$/.test(words)) && /[^\u3041-\u3096]|.{3}/.test(pieces[at]!.text);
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
    if (piece.kind === "elsewhere")
      for (const side of [-1, 1] as const) {
        const other = pieces[step(i, side)];
        if (other?.kind !== "product") continue;
        // Pork gyoza is gyoza, and beef udon is udon. A close match, because the card doesn't say what is in it.
        if (side === 1 && MEAT.has(piece.text) && other.entry!.hits.some(({ id }) => id === "noodles" || id === "frozen-foods")) other.slip = true;
        else drop(other);
      }
  });
  // Nothing in a can is fresh or frozen. Soy sauce, oil and tea all come in cans.
  const tinned = (piece: Piece, i: number) =>
    (piece.kind === "size" && /(?:can|tin|缶)$/.test(piece.text)) ||
    /^(?:canned|tinned|缶詰め?|缶|一斗缶)$/.test(piece.text) ||
    (/^(?:can|tin)$/.test(piece.text) && (pieces[i + 1]?.text === "of" || (pieces[i - 1]?.kind === "product" && pieces[i + 1]?.kind !== "filler")));
  if (pieces.some(tinned))
    for (const piece of pieces) {
      if (piece.kind !== "product") continue;
      const hits = piece.entry!.hits.filter(({ id }) => !COLD.has(id));
      if (hits.length) piece.entry = { ...piece.entry!, hits };
      else drop(piece);
    }
  return { pieces, slip: slip || pieces.some((piece) => piece.slip || LIVE.has(piece.text)), diet, out, noes, denied };
}

interface Thing {
  hits: Hit[];
  pieces: Piece[];
  /** Other things named right before it with nothing between: "miso ramen". An amount could belong to either. */
  before: Thing[];
}
const sure = (piece: Piece) => piece.kind === "product" && piece.entry!.hits.some((hit) => !hit.maybe);

/** Sold by themselves, so "rice nori" and "soy sauce rice" are two things. "Miso ramen" is one. */
const BY_ITSELF = new Set(list("rice, kome, gohan, nori, seaweed, wakame, kombu, konbu, kelp, tofu, natto, edamame, miso, soy sauce, shoyu, shouyu, udon, soba, ramen, somen, chopsticks, towels, slippers").map(squeeze));
const twoThings = (one: Thing, other: Thing) => {
  const [first, last] = [one, other].map(({ pieces }) => pieces.map(({ text }) => text).join("")) as [string, string];
  return BY_ITSELF.has(first) && BY_ITSELF.has(last) && !(/^(?:miso|soysauce|shoyu|shouyu)$/.test(first) && /^(?:udon|soba|ramen|somen)$/.test(last));
};
/** The last thing named in each part of the text: "shrimp noodles" are noodles, "udon and tofu" is two things, and "udon tofu nori" is a list. */
function heads(pieces: Piece[]): Thing[] {
  const found: Thing[] = [];
  let current: Thing | null = null;
  let closed = false;
  const close = () => {
    const last = current;
    if (last) found.push(...(last.before.length > 1 ? last.before : last.before.filter((one) => twoThings(one, last))), last);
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
const askedToLeaveOut = remember(kitReads);
function kitReads(typed: string) {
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
  // Low sodium, sugar free, boneless: no card says so, so nothing is listed.
  if (claim) return { found: [], other, diet: true, out };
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
    // Nothing here says whose soy sauce it is.
    const name = SIGNS_OFF.exec(typed)?.index ?? typed.length;
    const said = (piece: Piece) => piece.kind === "left" && (ASKING.has(piece.text) || AROUND.has(piece.text) || piece.tokens[0]!.from >= name);
    const unknown = pieces.some((piece) => piece.kind === "alcohol" || MAKERS.has(piece.text) || (["left", "elsewhere", "other"].includes(piece.kind) && /[^\d.,/!$@#%&]/.test(piece.text) && !said(piece)));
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
  const place = pieces.some((piece) => piece.kind === "place");
  const topic = pieces.some((piece) => piece.kind === "trade" && /account|口座/.test(piece.text)) ? "trade" : place ? "place" : pieces.some((piece) => piece.kind === "trade") ? "trade" : undefined;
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
const DESCRIBES = new Set("hot spicy mild thick thin red white green blue yellow black brown peeled cooked short sweet salty assorted".split(" "));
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
    if (open && after === "start" && piece.kind !== "and" && /[?!？！。](?!$)|(?<!\bno)\.\s/i.test(typed.slice(pieces[i - 1]!.tokens[0]!.from, piece.tokens[0]!.from)) && pieces.slice(i).some(({ kind }) => kind === "product")) {
      after = "line";
      ruled = false;
    }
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

/** Said around an order, and never something to buy. */
/** Whether what is left of a Japanese part is the name of a thing. タモンで居酒屋 is a piece of a sentence, and 届けてもらえます is a question with its end cut off. */
function named(left: string, part: string): boolean {
  if (!isJapanese(left)) return true;
  const after = part.slice(part.indexOf(left) + left.length);
  return (
    !/(?:です|ます|ました|ません|でした|でしょう?|たい|ない|いる|ある|する|した|して|って|から|まで|ので|けど|れば|なら|いい|よい|よろしい|大丈夫|可能|者|[てをにではがもへの])$/.test(left) &&
    !/[^\u3041-\u3096](?!の)[\u3041-\u3096]{3,}$/.test(left) &&
    !/ます|です|ました|ません|でしょ|(?:て|で)(?:い|お|もら|くだ|くれ|ほし)|[^\u3041-\u3096\s](?:では?|には?|を|は|が|へ|から|まで|より|も)(?=[^\u3041-\u3096])/.test(left) &&
    /^\s*(?:$|[はがをも、。．.!！?？\s]|(?:と|や)?(?:お願い|おねがい|ください|下さい|ほしい|欲しい|ありますか|あります|です|探して|$))/.test(after)
  );
}
const AROUND = new Set(
  "siz everything following add twin keep run running fundraiser maam mam mix mixed mixing size kid someone somebody bring dry plz pls ppl aaa grade rest amount way lot spot shop truck crew guest catering school church fiesta sample ok lol quick one fast group plan planning izakaya again hunting coming busy actually that list menu catalog catalogue hour send give quote price cost guy folk team all hey yo hafa adai buenas aloha howdy good morning afternoon evening night greeting sir madam mr mrs ms chef boss dear regard best cheer sincerely thank thanks thx ty asap urgent urgently soon rush also just only need needed want like love would could possible maybe ok okay yes yeah yep sure great awesome perfect let know back call text email phone reply respond question info information detail wondering checking check hope well here there account delivery deliver pickup pick up drop off ship invoice payment pay cash credit net term preference tax total each every per more again same usual regular standing weekly monthly daily business company kitchen our new opening open grand party event customer client manager owner staff be been get got getting going gonna able help assist try trying see look looking place put start starting so then now right away when what how about today tonight tomorrow".split(" "),
);
const AROUND_JA =
  /の?やつ|\d+人前|それぞれ|(?<=\d)(?:キロ|kg|g)?袋|ずつ|[\u30a0-\u30ff]*(?:フェア|キャンペーン)|タモン|タムニング|デデド|ハガニア|アガニア|アガナ|マンギラオ|バリガダ|ジーゴ|アガット|メリッソ|イナラハン|[月火水木金土日]曜日?|朝|昼|夕方|夜|午前|午後|\d+時半?|また(?=\d|お)|\d+\s?(?:つ|食分|人分|名分|個分|回分)|どちら(?:も|か|でも)?|どれ(?:も|か)?|始める|お?世話(?:に)?(?:なって)?(?:い|おり)?(?:ます)?|初めまして|はじめまして|おはよう(?:ございます)?|こんばんは|いつも|ありがとう(?:ございます|ございました)?|よろしく|宜しく|お願い(?:いた|致)?(?:し(?:ます|たい)?|できます|申し上げます)?|(?:です|の)?(?:が|けど)?、?在庫(?:は|が)?|見積(?:もり|り)?|(?:お)?手数(?:です)?|恐れ入ります(?:が)?|至急|急ぎ(?:です)?|以上(?:です)?|と申します|株式会社|有限会社|の?(?:居酒屋|レストラン|ホテル|食堂|カフェ|寿司屋|ラーメン屋|うどん屋|そば屋|和食店|日本料理店|料理店|飲食店|担当)(?:です|の)?|店長|料理長|様$|さん$|開店|開業|オープン|予定|について|(?:を)?(?:考えて|検討して)(?:い|おり)ます|(?:です|ます|ました|でした|ません|ください|下さい)|のですが|んですが/g;
/** Someone's name, or a place: "thanks Maria", "from Nikko", "this is Ken". */
const SIGNED = /^\W*(?:(?:many )?thanks?(?: you| so much| again)*|thx|ty|cheers|best|(?:kind |best |warm )?regards|sincerely|attn|attention|from|this is|it'?s|i'?m|my name is|name is|deliver to|ship to|for)[\s,:—–-]+[\p{L}'’.]+(?:[\s,]+[\p{L}'’.]+){0,4}\W*$/iu;
/** Words of asking and ordering that say nothing about which one: "u got rice", "do yall have udon", "can u send miso", "make that 2 cases only". */
const ASKING = new Set(list("u, ur, r, ya, yall, y'all, yalls, wat, whats, make, made, only, just, actually, instead, also, still, back, here, out, sold, left, were, ran, low, send, sending, ship, shipping, deliver, bring, grab, add, able, new, place, opening, open, soon, asap"));
/** "Thanks! - Ben", "need udon. - Ben". */
const SIGNS_OFF = /(?:\b(?:thanks?|thank you|thx|tnx|ty|cheers|regards)[\s.!,]*[-–—~]?|[.!,\n]\s*[-–—~]|\n)\s*(?=[A-Z][\w'’]+(?:\s+[A-Z][\w'’]+)?\W*$)/i;
/** "We don't have a wholesale account yet" is about them. */
const NO_ACCOUNT = /\b(?:have|got|has|need|set up|open)\b[^.!?]*\baccounts?\b/i;
/** "Typhoon prep order: 10 cases", "Harmon Industrial Park": a heading or an address, with nothing to buy in it. */
const HEADING = /^\W*(?:[\w'’&.-]+\s+){0,4}(?:order|list|prep|restock|(?:industrial |business )?park|plaza|resort|hotel|building|bldg|village|mall|center|centre|road|rd|street|st|avenue|ave)\s*:?\s*(?:\d+\s*[a-z]+\s*)?$/i;
/** What is left of a part that matched nothing, if it could be something to buy. */
function leftover(part: string): string | null {
  const text = bare(part);
  const pieces = cover(mend(tokenize(text)));
  if (!isJapanese(part) && SIGNED.test(part) && !pieces.some(({ kind }) => ["product", "elsewhere", "other", "alcohol"].includes(kind))) return null;
  // "We go through 20 boxes a month" says how much, not what.
  if (!isJapanese(part) && TELLS_EN.test(part) && !pieces.some(({ kind }) => ["elsewhere", "other", "alcohol"].includes(kind))) return null;
  if (!isJapanese(part) && (HEADING.test(part) || NO_ACCOUNT.test(part)) && !pieces.some(({ kind }) => ["product", "elsewhere", "other", "alcohol"].includes(kind))) return null;
  if (isJapanese(text)) {
    if (/^[\u3041-\u3096ー]{1,2}$/.test(text)) return null;
    const around = text.normalize("NFKC").replace(AROUND_JA, " ");
    return cover(mend(tokenize(around))).some((piece) => thing(piece) && !["trade", "place"].includes(piece.kind)) ? text : null;
  }
  const buys = (piece: Piece) => ["product", "alcohol", "elsewhere", "other"].includes(piece.kind) || (piece.kind === "left" && thing(piece) && !AROUND.has(piece.text));
  const first = pieces.findIndex(buys);
  if (first < 0) return null;
  // "Can you send price for 10 cases of wagyu" is 10 cases of wagyu.
  let from = first;
  while (from > 0 && (amount(pieces[from - 1]) || pieces[from - 1]!.kind === "attr" || /^of$/.test(pieces[from - 1]!.text) || DESCRIBES.has(pieces[from - 1]!.text))) from -= 1;
  const last = pieces.reduce((at, piece, i) => (buys(piece) || amount(piece) ? i : at), first);
  const more = pieces.slice(0, from).some((piece) => !(["light", "filler", "link", "trade", "and"].includes(piece.kind) || AROUND.has(piece.text)));
  return text.slice(pieces[more ? 0 : from]!.tokens[0]!.from, more ? text.length : pieces[last]!.tokens.at(-1)!.to);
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
      // "No rush, udon" rules nothing out. "No salt, soy milk or strawberries" does.
      const next = pieces[i + 1];
      if (!next || (!PLAIN.has(next.text) && !refuses(typed.slice(piece.tokens[0]!.from, next.tokens.at(-1)!.to)))) return;
      for (let j = i + 1; j < pieces.length && (listed(pieces[j]!) || (j === i + 1 && amount(pieces[j]))) && !stops(j); j += 1) run.push(j);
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
  // "Rice and noodles, no rice": wherever it stands, it is ruled out.
  const gone = [...cut].map((i) => pieces[i]!).filter(content);
  pieces.forEach((piece, i) => {
    if (piece.kind !== "product" || cut.has(i) || !gone.some((other) => sameThing(piece.text, other.text))) return;
    cut.add(i);
    // An item of the order, then, and not something to keep out of a dish.
    for (const other of gone) if (sameThing(piece.text, other.text)) lines.add(other);
    lines.add(piece);
  });
  const out = [...cut].map((i) => pieces[i]!).filter(content);
  let rest = "";
  pieces.forEach((piece, i) => (rest += cut.has(i) ? ", " : between(i).replace(/^[,、]$/, "") + typed.slice(piece.tokens[0]!.from, piece.tokens.at(-1)!.to)));
  return { rest: rest.replace(/(?:\s*,\s*)+/g, ", ").replace(/^[\s,]+|[\s,]+$/g, ""), refused: new Set(out.flatMap(({ entry: known }) => known!.hits.map(({ id }) => id))), food: out.some((piece) => isFood(piece.text) && !lines.has(piece)), denied: out.map(({ text }) => text) };
}

/** More ways to say no than the kit's last check knows. A wrong guess here only asks the buyer to write to us. Read in hiragana. */
const NO_MORE = /\bawful\b|\bgarbage (?:at|by|with|after)\b|\bfor (?:somebody|someone|people|anyone|those) (?:who|that) (?:actually |really )?(?:cares?|gives? an?)\b|\bgiv(?:e|ing)\b.*\ba (?:miss|pass|rest|skip|break|swerve)\b|\b(?:hold the|(?:86|eighty six) (?:the|all|on)|scrap|cancel\w*|quit\w*|stop(?:ped|ping)? (?:the|all|any|with|\w+ing)|against|away from|void|lay off|(?:steer|stay|keep|staying|keeping) (?:clear|away|off)|done with|pass on|cut (?:out )?the|get rid of|lose the|drop the|(?:leave|strike|veto\w*|scratch) the|gone off|so last year|last year (?:it )?was|spill\w*|swap\w*|replac\w*|remov\w*|off (?:limits|my|our|the|this)|(?<!dont |not )(?:forget|forgot) (?:about )?(?:the|that|those)|no ?(?:body|one)|ha(?:s|ve) to go|(?:problem|trouble|issue) (?:for|with)|\w+ less (?=[a-z])|(?:sick|tired) of|can go(?= *$)|let (?:the )?(?:\w+ ){1,3}go|later maybe|maybe later|was last (?:year|month)|we r good|in hot water|free kitchen|ng(?! (?!desu|da|de|please|pls|plz|thanks?|thx|ty)[a-z])|dame|yamete|igai|nuki|iranai|muri|kekko)\b/;
const NO_JA = /抜き|ぬき|除[いくき外]|避け|さけて|拒否|無理|苦手|(?<!好き)嫌[いっ]|だめ|駄目|不可|無用|無し|やめ|止め|断[りっわる]|省[いき]|外し|控えて|いらん|要ら|いらな|勘弁|きゃんせる|取り?消|は(?:結構|けっこう)(?!です?か)|はぱす|はすとっぷ|もう(?:いい|十分|充分)|中止|禁|間に合って|なくて(?:も)?(?:いい|よい|良い|大丈夫|結構)|見送|見合わせ|削[っりる]|抜[いか]|(?:入れ|使わ|載せ|のせ|含ま)ず|(?<=[ぁ-んー一-龯])(?<![とや])なし/;
/** ありませんか asks for it, 足りない is running short of it, and 急ぎません is about time. None of them rules a thing out. */
const POLITE = /(?:あり|ござい|おり|(?:売|扱)って(?:い)?|置いて(?:い)?|(?:もら|買)え|いただけ|頂け|くれ|くださ|でき)ません(?:か|でしょうか)|(?:ない|なかった)(?:です|でしょう)?か(?=[\s?。、!]|$)|すみません|(?:分か|わか)(?:りません|らない)|見つか(?:りません|らない)|足り(?:ません|ない)|急(?:ぎません|がない)|(?:を|が)(?:もう)?切らして(?:い|おり)?ます(?:ので|が)?|在庫(?:が|も)?(?:もう)?(?:ない|ありません|切れ(?:です)?|を?切らして(?:い|おり)?ます)(?:ので|ため|の?です(?:が|けど)?|んです(?:が|けど)?)?|かもしれ(?:ません|ない)|問題ない|(?:って|は)?(?:無理|むり)(?:です|でしょう)?か|(?:辛|甘|高|大き|小さ|重|濃|しょっぱ)くない(?=[^\s、。?？でが])/g;
/** Names that only sound like a no: 栓抜き, ナイフ, aji no moto. */
const NO_NAMES: string[] = [];
const HOLDS_NO = ["aji no moto", ...DRY];

/** "We're running low" is why they want more. */
const RUNNING_LOW = /残り(?:が|も)?(?:わずか|少な(?:い|く(?:なって)?))|少なくなって|(?:なく|無く)なりそう|切れそう/g;
/** "Takeout bento containers" takes nothing out. */
const TAKEOUT = /\btakeout\b|\btake out (?=(?:[a-z]+ )?(?:containers?|box(?:es)?|bags?|trays?|packaging)\b)|\b(?:my|our|the) (?:\w+ )?(?:cook|chef|manager|buyer|purchaser|guy|girl|driver|cashier|helper|server|dishwasher) (?:just )?quit\b/g;
/** Does it say no to anything, in any wording? */
export const refuses = remember(saysAnyNo);
function saysAnyNo(text: string): boolean {
  if (!NO_NAMES.length) NO_NAMES.push(...[...OTHER, ...HOLDS_NO, ...DICTIONARY.keys()].map(fold).filter((name) => name.length > 2 && !["not", "notAfter"].includes(DICTIONARY.get(name)?.kind ?? "") && (saysNo(name) || NO_JA.test(name) || NO_MORE.test(name))));
  let rest = fold(text).replace(/[-‐]/g, " ").replace(POLITE, " | ").replace(RUNNING_LOW, " | ").replace(TAKEOUT, " ");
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
/** Dishes, which have no sashimi of their own. */
const DISH = new Set(list("ramen, udon, soba, somen, yakisoba, gyoza, gyouza, sushi, onigiri, okonomiyaki, takoyaki, shumai, bento, misoshiru, tsuyu, tare, dashi, nabe, donburi, harumaki, korokke, inari, inarizushi"));
/** Parts and cuts, which are only ever of something: yuzu no kawa. */
const PARTS = new Set(list("men, tsume, kawa, mi, shiru, ha, tane, ne, kona, hone, atama, kama, moto, gu, okazu, kirimi, nikomi, suimono, tsukudani, shoyuzuke, amani, zaiko, nedan, kakaku, nouki, noki, mitsumori, sanpuru, shurui, saizu, katarogu, sanchi, misozuke, shioyaki, nitsuke, sunomono"));
/** Two of our goods with の between them, as one real name. Any other "no" between two goods is the English one. */
const WITH_NO = new Set(list("udon no tsuyu, soba no tsuyu, somen no tsuyu, soumen no tsuyu, tempura no tsuyu, gyoza no tare, unagi no tare, yakitori no tare, yakiniku no tare, sushi no su, ebi no tempura, ebi no tenpura, unagi no kabayaki, gari no shoga"));

/** 米は注文から削除してください, 米は別で買う: said right after the thing. */
const STRUCK_JA =
  /^(?:の(?:分|方|注文|件)|分)?\s*([はをもが]?)\s*(?:今回は?|今週は?|とりあえず|一旦|いったん|全部|すべて|(?:この)?(?:注文|リスト|カート|オーダー|発注|見積(?:もり|り)?)書?(?:の中)?(?:から|より)は?|もう|やっぱり|やはり|[、,\s])*(削除|取り?消|とりけ|外[しすせ]|はず[しす]|キャンセル|抜[いか]|ぬい|なしで|無しで|省[いき]|除[いき]|消し|やめ|止め|いらな|いりません|要りません|別[でに](?:買|購|手配|仕入|注文|調達|用意|頼|発注|お願い)|別の?(?:店|会社|業者|ところ|所)(?:で|から)|別途|よそ(?:で|から)|(?:他|ほか)(?:で(?!すか)|店で|社で|の(?:店|会社|業者|ところ|所)(?:で|から))|自分で|自前で|見送|保留|ストップ|中止|パス(?!タ)|(来週|再来週|来月|次回|今度|後日|後回し|あとで|後で|また(?:来週|今度|後|次)|先送り|延期))[^。\n!！?？、,，;；]*/;
const STRUCK_ROMAJI =
  /^\s+(?:(?:wa|ha|mo|wo|o|ga)\s+)(?:(?:konkai|chuu?mon kara|risuto kara|mou|yappari|yahari)\s+(?:wa\s+)?)*(?:sakujo|torikesh?i|tori ?kesu|torikeshite|hazush?i\w*|hazusu|kyanseru|cancel|nuite|yame\w*|betsu (?:de|ni)|betto|yoso (?:de|kara)|hoka (?:de|kara|no mise)|jibun de|horyuu?|miokur\w*|((?:sa)?raishuu?|raigetsu|jikai|kondo|gojitsu|ato ?de|atomawashi|mata (?:raishuu?|kondo|ato)))(?![a-z])[^.\n!?,;]*/i;
/** "Tofu elsewhere", "tofu next week". */
const STRUCK_EN =
  /^\s*(?:[,(–—-]\s*)?(?:(?:is|are|we['’]?ll|i['’]?ll|we|i|can|will|to|should|be|been|get|getting|buy|buying|bought|order|ordering|ordered|sourced?|sourcing|it|them|that|from|the|off|out|for|until|till|come|comes|coming)\s+)*(?:(?:from|at|by|through)\s+(?:another|a different|someone|somebody|somewhere|some other|other)\s+\w+|elsewhere|somewhere else|separately|((?:next (?:week|month|time|order)|later(?: on)?|another (?:time|day|week))))(?![a-z])[^.\n!?,;]*/i;
/** "Delete the tofu", "we're buying tofu". The second needs an "elsewhere" after it. */
const STRUCK_BEFORE = /(?:^|[\s,.;(])(?:(delete|deleting|erase|remove|removing|take (?:out|off)|cross (?:out|off)|strike|scratch|cancel|drop|no,? (?:thanks|thank you|thx) (?:on|to|for)|(?:(?:we|i)(?:['’]?(?:re|m))?\s+)?(?:are |am )?not (?:really )?(?:a |big )*fans? of)|(?:(?:we|i)(?:['’]?(?:ll|re|m))?\s+)?(?:are |am |will )?(?:buy|buying|get|getting|order|ordering|sourc(?:e|ing)))\s+(?:(?:the|that|those|my|our|all|any)\s+)*$/i;

/** "Cabbage (skip), rice, udon": the no is about the one before it. "(skip both)" is about all of them. */
const STRUCK_BRACKET = /^\s*[(（]\s*(?:skip|no|none|nope|cancel|out|not (?:needed|now|this time|today)|no need|don['’]?t need|0|不要|なし|無し|抜き|キャンセル|除く)(?:\s+(?:it|this|that|one|(both|all|these|those|them)(?:\s+\w+)?))?\s*[)）]/i;
/**
 * "Salmon, cabbage and rice are out", "… didn't sell", 鮭と大根は不要, "udon to nori wa iranai": what is said at the end is about all of them.
 * The start of such an ending. Whether it turns them down is read from the last one by itself.
 */
const SAID_OF_ALL =
  /^\s*(?:は|も|が|を|なし|無し|抜き|以外|不要|×)[^。.!！?？、,\n]*|^\s+(?:wa|mo|ga|wo|nashi|nuki|fuyou|iranai)\b[^.,;!?\n]*|^\s*(?::|[-–—])\s*no(?:ne|pe)?\s*(?=$|[.,;!\n])|^\s+(?:all\s+|both\s+)?(?:are|r|were|is|was|aren['’]?t|weren['’]?t|isn['’]?t|do|don['’]?t|did|didn['’]?t|won['’]?t|will|can['’]?t|can|have|haven['’]?t|has|need|needs|gotta|should|must|stay|sat|sit|sits|bombed|flopped|tanked|died|no(?=\s*(?:$|[.,;!]|thanks?\b|thank\b|more\b|need\b|longer\b|good\b|way\b))|nope|nah|not|never|elsewhere|covered|taken care|cancel\w*|(?:we|i)(?:['’](?:ve|re|ll|m))?)\b[^.,;!?\n]*/i;
/** What stands between the things in a list. After 、 it is one thing wanted and another not: 米、茶碗はいりません. */
const JOINS = /^\s*(?:[,&+＋/・]|and\b|or\b|n\b|to\b|ya\b|と|や|とか|\s)*\s*(?:the\s+)?$/i;
/** An amount or an ask of its own starts an order. */
const OWN_ASK = /(?:\d|\b(?:need|want|send|get|order|case|cs|box|bag|pack|have|some)(?:es|s)?(?: of)?)\s*$/i;
/** Two or more things of ours, and nothing else. */
function bareList(text: string): boolean {
  const pieces = cover(mend(tokenize(text)));
  let [end, count] = [0, 0];
  for (const { kind, tokens } of pieces) {
    if (kind !== "product") continue;
    if (!JOINS.test(text.slice(end, tokens[0]!.from))) return false;
    [end, count] = [tokens.at(-1)!.to, count + 1];
  }
  return count > 1 && !text.slice(end).trim();
}
/** "Udon, rice and tofu later", with nothing else in the order, is an order for later. */
const LATER = /\s+(?:for\s+)?(?:later(?: on)?|some other time|another time)\s*[.!]*\s*$/i;
/** Out of it, so they want more. */
const RUN_OUT = /\b(?:sold out|run(?:ning)? (?:out|low)|low|out of stock|(?:not|n['’]?t) enough|left)\b/i;
const WANT_MORE = /^\W*(?:(?:so|and|please|pls|we|i|can you|could you|just)\s+)*(?:send|need|order|restock|refill|bring|ship|get|want)\s+(?:me |us )?(?:\d+\s*\w*|more|some more|them|the same|another \w+)?\s*(?:please|pls|thanks?|thank you|more|of each|each)?\W*$/i;

/**
 * What is taken off the order, put off or bought from someone else comes out of the text, and is never shown.
 * "Rice next week" alone is an order for next week. It is put off only when the rice was already named beside something else.
 */
const struck = remember(strikeOut);
function strikeOut(typed: string): { rest: string; gone: string[] } {
  const pieces = cover(mend(tokenize(typed)));
  /** What each thing is called and where: "christmas decorations" is one thing in two words. */
  const goods: { from: number; to: number; words: string[] }[] = [];
  for (const [i, { kind, text, tokens }] of pieces.entries()) {
    if (kind !== "product" || MAKERS.has(text)) continue;
    const [from, to, last] = [tokens[0]!.from, tokens.at(-1)!.to, goods.at(-1)];
    if (last && pieces[i - 1]!.kind === "product" && /^ $/.test(typed.slice(last.to, from)) && !isJapanese(text)) Object.assign(last, { to, words: [...last.words, text] });
    else goods.push({ from, to, words: [text] });
  }
  const same = (some: string[], others: string[]) => some.some((word) => others.some((other) => sameThing(word, other)));
  const gone: string[] = [];
  let said = typed;
  const plus = /[+＋]/.test(typed);
  /** "Udon only, rice next month" puts the rice off without naming it twice. */
  const onlyNow = goods.length > 1 && /\b(?:only|just(?! (?:a|an|the|to|in|like|curious|look\w*|check\w*|wonder\w*|ask\w*)\b)|dake|nomi)\b|だけ|のみ/i.test(typed);
  for (const { from, to, words } of [...goods].reverse()) {
    const [before, after] = [typed.slice(0, from), typed.slice(to)];
    const again = goods.some((other) => other.from < from && same(other.words, words));
    /** Two dates are two deliveries: うどんは今週、そばは来週. */
    const dated = /今週|今日|明日|本日|今月|曜|\b(?:this week|today|tomorrow|konshuu?|kyou?|ashita|\w+day)\b/i.test(typed);
    const orders = /\d|届け|配達|納品|までに|頃/;
    const cut = (start: number, end: number) => {
      gone.push(...goods.filter((other) => other.from >= start && other.from < end).flatMap((other) => other.words));
      said = `${said.slice(0, start)}, ${said.slice(end)}`;
    };
    // "Rice + tofu - fish".
    // The rest of its name goes with it: "- christmas decorations".
    const minus = plus && before.match(/\s*[-−–‐—－]\s*$/);
    if (minus && /[+＋]/.test(before)) {
      cut(from - minus[0].length, to + after.match(/^(?:\s+(?!(?:and|or|for|with|to)\b)[a-z'’]+)*/i)![0].length);
      continue;
    }
    const later = (found: RegExpMatchArray | null, put: string | undefined) => found !== null && (put === undefined || ((again || onlyNow) && !dated && !orders.test(found[0])));
    const bracket = after.match(STRUCK_BRACKET);
    if (bracket) {
      const start = bracket[1] ? 0 : before.length - before.match(/[^,;、。\n.]*$/)![0].trimStart().length;
      cut(start, to + bracket[0].length);
      continue;
    }
    // "Salmon or cabbage, but not rice" picks among things on the list. "Gyoza but not shrimp" may be about what is in them, so the reader below takes that.
    const butNot = before.match(/[\s,]*\bbut (?:not|no|never)\s+(?:the |any )?$/i);
    if (butNot && /^\s*(?:[.!,;\n]|$|please|pls|thanks?)/i.test(after) && goods.filter((other) => other.to <= from - butNot[0].length && !same(other.words, words)).length > 1) {
      cut(from - butNot[0].length, to);
      continue;
    }
    // Named a second time, "udon to nori, nori wa iranai", it is only about that one.
    const list = goods.length > 1 && !again ? after.match(SAID_OF_ALL) : null;
    if (list && !RUN_OUT.test(list[0]) && !goodsIn(list[0].replace(/\bto go\b/i, " ")).length) {
      // Back to the start of the list, or to a thing with an amount or an ask of its own.
      let start = from;
      for (const other of goods.filter((one) => one.from < from).reverse()) {
        const between = typed.slice(other.to, start);
        if (!between.trim() || !JOINS.test(between) || OWN_ASK.test(typed.slice(0, other.from))) break;
        start = other.from;
      }
      // 鮭、大根、米は不要です: three or more with nothing but commas could all be meant, so none is shown.
      const row = before.match(/(?:^|[。！？!?\n])\s*((?:[^。！？!?、\n\d]+、\s*){2,})$/)?.[1];
      if (row && row.split("、").slice(0, -1).every((piece) => cover(mend(tokenize(piece))).every(({ kind }) => kind === "product"))) start = from - row.length;
      // One thing by itself is for the reader below: "our kitchen is nut free".
      if (start < from) {
        const last = answered(typed.slice(from, to) + list[0]);
        if (!last.found.length && !last.held?.length && !last.alcohol) {
          cut(start, to + list[0].length);
          continue;
        }
      }
    }
    // 豆腐を他の業者から買っていますが、値段を教えてください says where they buy it now. Nothing else is asked for, so it isn't taken off.
    const only = !goods.some((other) => !same(other.words, words));
    const japanese = only && /^\s*(?:を|は)?\s*(?:別|他|ほか|よそ|自)/.test(after) ? null : after.match(STRUCK_JA);
    // 餃子、えびは抜いてください could be about what is in the gyoza, so the reader below takes that one.
    const inside = japanese && /^(?:外|はず|抜|ぬい|なし|無し|省|除|消し|やめ|止め|いら|要り)/.test(japanese[2]!) && !again && !/注文|リスト|カート|オーダー|発注/.test(japanese[0]);
    if (japanese && !inside && (japanese[1] || /^\s*(?:の|分|キャンセル|削除|取)/.test(japanese[0])) && later(japanese, japanese[3])) {
      const list = before.match(/(?:[^\s、,，。\n]+(?:と|や|・))*$/)![0];
      cut(from - (again ? 0 : list.length), to + japanese[0].length);
      continue;
    }
    // うどんだけ、来月は米.
    const next = onlyNow && !dated && !orders.test(after) && before.match(/(?:来週|再来週|来月|次回|今度|後日)は?\s*$/);
    if (next && /^\s*(?:を|です|で)?\s*(?:$|[。、,.!！\n])/.test(after)) {
      cut(from - next[0].length, to);
      continue;
    }
    const romaji = after.match(STRUCK_ROMAJI);
    if (romaji && later(romaji, romaji[1])) {
      cut(from, to + romaji[0].length);
      continue;
    }
    const lead = before.match(STRUCK_BEFORE);
    // "Pack the tofu separately" still wants the tofu.
    const elsewhere = only || /\b(?:pack|ship|send|bag|wrap|box|deliver|bill|invoice)\w*\s+(?:the |my )?$/i.test(before) ? null : after.match(STRUCK_EN);
    if (lead?.[1] || (elsewhere && later(elsewhere, elsewhere[1]) && (again || lead || !elsewhere[0].trim().match(/^later/i)))) {
      const off = elsewhere?.[0] ?? after.match(/^\s+(?:from|off|out of) (?:the|my|our|this) (?:order|list|cart)\b/i)?.[0] ?? "";
      // "No thanks on rice and udon, miso please", "cancel the rice, udon and tofu": all that "and" ties to it.
      let end = to;
      if (lead?.[1]) {
        const rest = goods.filter((other) => other.from >= to);
        for (const other of rest) {
          const between = typed.slice(end, other.from);
          const tied = /^\s*(?:,?\s*(?:and|or|n|&)\b|[&+/])\s*(?:the\s+)?$/i.test(between) || (/^\s*,\s*(?:the\s+)?$/.test(between) && /^\s*,?\s*(?:and|or|&)\s/i.test(typed.slice(other.to)));
          if (!tied) break;
          end = other.to;
        }
      }
      cut(from - (lead ? lead[0].replace(/^[\s,.;(]/, "").length : 0), end + off.length);
    }
  }
  if (!gone.length) return { rest: typed, gone };
  const named = cover(mend(tokenize(said))).filter(({ kind, text }) => kind === "product" && gone.some((word) => sameThing(word, text))).map(({ text }) => text);
  return { rest: strike(said, named).replace(/(^|[\s、,，。.!！])(?:あ+っ?|えっ?と?|いや|ごめん(?:なさい)?|すみません|oh|sorry|wait|oops|actually)(?=\s*(?:[、,，。.!！]|$))/gi, "$1").replace(/(?:\s*,\s*)+/g, ", ").replace(/^[\s,、。]+|[\s,、。]+$/g, ""), gone };
}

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
  said = change(said, /(?<=[a-z\u3041-\u9fff]\s*[:：=\-–x]\s*)zero(?![a-z])/gi, () => "0");
  // "Need curry, not picky about brand", "small shop, so not too much".
  said = change(said, /[\s,]*(?<![a-z])(?:(?:so|but|and|i['’]?m|we['’]?re)\s+)*not (?:too |very |that |so )?(?:picky|fussy|choosy|much|many|particular)(?: about (?:the )?(?:brands?|size|sizes|kind|kinds|type|maker))?(?![a-z])/gi, () => " ");
  said = change(said, /(?<![a-z])(?:(?:trying|looking|want|wanting|need|have|time) to )?replace (?:my|our) (?:(?:old|broken|worn|dull|last)\s+)*(?=[a-z])(?![^.?!]*\bwith\b)/gi, () => "need ");
  said = change(said, /(?<![a-z])(?:are|r|will|would|wld)\s+(?:you|u|ya|y['’]?all)(?:\s+guys)?(?:\s+be)?\s+able\s+to(?=\s+[a-z])/gi, () => "can you");
  said = change(said, /(?<![a-z])(?:(?:we|i)\s+)?(?:don['’]?t|do not|haven['’]?t|have not)\s+(?:have|got|get|set up|opened?)\s+(?:an?\s+)?(?:[a-z]+\s+)?accounts?(?:\s+(?:yet|with you|set up|there|here|right now|so far))*(?=\s*(?:[.,;!\n]|$|so\b|but\b|and\b))/gi, () => "");
  said = change(said, /(?<![a-z])(?:tnx|thnx|tks|thanx)(?![a-z])/gi, () => "thanks");
  said = change(said, /(?:精米し|搗き|打ち|挽き)たての?/g, () => "新鮮な");
  // "Only the miso will do."
  // 骨抜き by itself is a pair of tweezers. After a fish it says the bones are out.
  said = change(said, /(?<=[^\s、,。\n])\s*[（(]?骨抜き(?!器|は|を)[）)]?/g, () => " 骨なし ");
  said = change(said, /骨抜きの(?=(?:[^\s、,。]*(?:魚|鮭|鯖|鯛|切り?身|フィレ|サーモン|さば|さけ|たい|ぶり|鰤|鱈|たら|赤身)))/g, () => "骨なしの");
  // 昆布にします is how it is ordered.
  said = change(said, /にします(?=[。、.!！\s]*(?:$|(?:よろしく)?お願い))/g, () => "をください");
  said = change(said, /(だけ|のみ)で(?:結構|けっこう|いい|よい|十分|充分|大丈夫|ok)です(?!か)/gi, (_, only) => only!);
  // Asked politely with no stop before it, or stuck to the last word.
  said = change(said, /(です|ます|でした|ました|ません)(?=(?:よろしく)?(?:お願い|すみません))/g, (_, end) => `${end}。`);
  said = change(said, /([-−–‐—－][^\s,、，。-]{1,12}?)(?=(?:を)?(?:お願いします|お願い|すみません|ください))/g, (_, minus) => `${minus}、`);
  // The や in かどや isn't "and".
  said = change(said, /かどや/g, () => "カドヤ");
  // Drinks without alcohol, in the one way the list below knows.
  if (/beer|wine|sake|alcohol|ビール|酒|ワイン|アルコール/i.test(said)) {
    said = change(said, /(?<![a-z])(?:alcohol[\s-]?free|(?:zero|no)[\s-]alcohol(?=\s+(?!(?:please|pls|plz|thanks|thank|thx|ty)(?![a-z]))[a-z])|de[\s-]?alcoholi[sz]ed)(?![a-z])/gi, () => "non alcoholic");
    said = change(said, /アルコール(?:フリー|ゼロ|レス|抜き|なし|無し|不使用)の?|(?:ゼロ|無)アルコールの?/g, () => "ノンアルコール");
    said = change(said, /(?<![\d.．０-９])[0０](?:[.．][0０]+)?\s?[%％](?:\s?(?:abv|alc(?:ohol)?)(?![a-z]))?\s*/gi, () => (isJapanese(said) ? "ノンアルコール" : " non alcoholic "));
  }
  // "Fish -frozen", "plasticless containers", プラスチックフリー容器: only where the word is one we can place. A dash that starts a line is a bullet.
  const placed = (word: string) => ["product", "attr", "alcohol"].includes(DICTIONARY.get(squeeze(word))?.kind ?? "") || PLAIN.has(squeeze(word)) || (word.length > 3 && LINES.some((card) => prints(card, [squeeze(word)]))) || dietRequest(`no ${word}`, { names: PRINTED, isFood }) !== null;
  // "Milk (-towels)", "milk,-towels".
  said = change(said, /(?:[([（]\s*[-−–—－]\s*|[,、，][-−–—－])([a-z\u3041-\u9fff][^()[\]（）,、，;\n]*?)\s*(?=[)\]）,、，;\n]|$)[)\]）]?/gi, (whole, word) => (placed(word!) ? (isJapanese(word!) ? `（${word}なし）` : ` (no ${word})`) : whole!));
  said = change(said, /(?<=[^\s,、，;・][^\S\n])[-−–‐—－]([^\s\d,、，;・−–‐—－-][^\s,、，;。！？]*)((?:[^\S\n][a-z]+){0,3})/gi, (whole, word, more) => {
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
  // Between two of our goods in our letters, "no" is の only in the names on the short list. "Miso no dashi" leaves the dashi out.
  said = change(said, /(?<![a-z])([a-z]+)\s+no\s+([a-z]+)(?![a-z])/gi, (whole, a, b) => {
    const [left, right] = [a!.toLowerCase(), b!.toLowerCase()];
    // Aji no moto is a name.
    if (DICTIONARY.has(squeeze(whole!))) return whole!;
    const [of, thing] = [ROMAJI.has(left), ROMAJI.has(right)];
    // "Kikkoman no shoyu" is キッコーマンの醤油.
    if (MAKERS.has(left) && (thing || /^(?:mayo|ponzu|mirin|panko)$/.test(right))) return `${a} の ${b}`;
    if (!of && !PLACES.has(left)) return whole!;
    if (PARTS.has(right) || (thing && (PLACES.has(left) || (right === "sashimi" && !DISH.has(left)))) || WITH_NO.has(`${left} no ${right}`)) return `${a} の ${b}`;
    return thing ? `${a}, no ${b}` : whole!;
  });
  // "Strictly udon" is only udon. "Strictly no pork" and "strictly halal" are something else.
  said = change(said, /(?<![a-z])strictly(?![a-z]|\s+(?:no|not|business|veg\w*|halal|kosher|gluten|for)(?![a-z]))/gi, () => "only");
  // "Salmon, frozen only" is frozen salmon: "only" is about all of it, before or after the comma.
  const only = said.match(/^([^,、\n]+)[,、\n]\s*(?:(?:just|only)\s+(frozen|fresh)|(frozen|fresh)\s+only|(冷凍|生)(?:のもの)?(?:だけ|のみ)(?:で)?)\s*[.!。]?$/i) ?? said.match(/^(?:(?:just|only)\s+(frozen|fresh)|(frozen|fresh)\s+only|(冷凍|生)(?:のもの)?(?:だけ|のみ)(?:で)?)[,、\n]\s*([^,、\n]+)$/i);
  if (only) {
    const [thing, how] = /^(?:frozen|fresh|冷凍|生)$/i.test(only[1] ?? "") || !only[1] ? [only[4], only[1] ?? only[2] ?? only[3]] : [only[1], only[2] ?? only[3] ?? only[4]];
    if (thing && how && !/frozen|fresh|冷凍|生/i.test(thing) && !refuses(thing)) said = change(said, /^[\s\S]+$/, () => (isJapanese(how) ? `${how}の${thing}` : `${how} ${thing}`));
  }
  // "Nori wa ikura desu ka" asks the price of the nori. Salmon roe has nothing to do with it.
  said = change(said, /(?<=(?:^|\s)(?:wa|ha)\s+)ikura(?=\W*$|\s)|(?<![a-z])ikura(?=\s*(?:desu|shimasu|shimas|kurai|gurai|kana)(?![a-z]))/gi, () => "nedan");
  // "All noodles ex. udon", "everything exc. udon", "xcept udon".
  said = change(said, /((?<![a-z])(?:all|any|every|everything|anything)(?![a-z])[^,.;\n]*?\s)(?:ex\.|exc\.?|excl\.?)\s+(?=[a-z])/gi, (_, front) => `${front}except `);
  said = change(said, /(?<![a-z])xcept(?![a-z])/gi, () => "except");
  // Run out, and they say so: "no more udon on my shelf, need 5 cases", "we don't have any udon left", "still have udon?".
  said = change(said, /(?<![a-z])no more (?=(?:[\w&'’]+ ){1,4}(?:on|in|at) (?:my|our|the) (?:shel(?:f|ves)|store|shop|restaurant|place|kitchen|freezer|stockroom)(?![a-z]).*(?<![a-z])(?:need|send|order|get)(?![a-z]))/gi, () => "out of ");
  said = change(said, /(?<![a-z])(?:we|i) (?:do not|don['’]?t) have any(?: more)? ((?:[\w&'’]+ ){1,4})left(?![a-z])(?! for)/gi, (_, what) => `we're out of ${what!.trim()}`);
  said = change(said, /(?<![a-z])(?:(?:we|i)(?:['’]ve| have)?(?: got)? )?no (?:more )?((?:[\w&'’]+ ){1,4})left(?![a-z])(?! (?:for|out|over|on the)\b)/gi, (_, what) => `we're out of ${what!.trim()}`);
  said = change(said, /(?<![a-z])(?:we|i) (?:just )?spilled (?:an?|one|some|half an?|our last) (?:case|box|bag|bottle)[\s,.;]+(?:so |and )?(?=(?:we |i )?need more(?![a-z]))/gi, () => "");
  said = change(said, /^\s*(?:(?:we|i)(?:['’]?ve| have)? )?never (?:ordered|bought)(?: from (?:you(?: guys)?|here))?(?: before)?\s*[,.;]\s*(?=\S)/i, () => "");
  said = change(said, /(?<![a-z])not (?:in )?(?:a |an )?(?:big |huge |real |super )?(?:rush|hurry)(?![a-z])[\s,.;]*(?:but |so )?/gi, () => "");
  said = change(said, /^\s*still (?=(?:have|got|carry|sell)(?![a-z])[^,.;\n]*\?\s*$)/gi, () => "do you still ");
  // "Kome to nori" is two things.
  if (!/\b(?:add|change|switch|swap|from|prefer|convert|turn|next|compare|go|over|close)\b/i.test(said))
    said = change(said, /(?<![a-z])([a-z]+)\s+to\s+(?=([a-z]+)(?![a-z]))/gi, (whole, a, b) => (ROMAJI.has(a!.toLowerCase()) && ROMAJI.has(b!.toLowerCase()) ? `${a} and ` : whole!));
  return { said: said === typed ? typed : said.replace(/[^\S\n]+/g, " ").replace(/、\s*(?=$|[、,\n])/g, "").trim() || typed, undo };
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
function prints({ id, name, short, detail }: Line, denied: readonly string[]): boolean {
  let card = CARDS.get(id);
  if (!card) CARDS.set(id, (card = [name.en, name.ja, short.en, short.ja, detail?.en ?? "", detail?.ja ?? ""].map((text) => squeeze(printed(text)))));
  return denied.some((word) => forms(word).some((form) => form.length > (isJapanese(form) ? 0 : 2) && card!.some((text) => text.includes(form))));
}
/** Whether its drawing shows it. Then a plain crate stands in for the drawing. */
const draws = ({ drawn }: Line, denied: readonly string[]) => denied.some((word) => list(drawn).some((thing) => forms(thing).some((form) => everyName(word).has(form))));
/** One thing by all its names on the cards, in English, Japanese and our letters. No reading joins these. */
const NAMES_FOR = [
  "bonito flakes, dried bonito, katsuobushi, 鰹節, かつお節, かつおぶし, 削り節, 削りぶし, 花かつお, 花鰹, okaka, bonito, katsuo, かつお, 鰹",
  "coffee, 珈琲, コーヒー, koohii, kohi", "black tea, 紅茶, koucha, kocha", "tea, 茶, お茶, 紅茶, ocha", "soy sauce, shoyu, shouyu, soya sauce, 醤油, しょうゆ, しょう油, 醬油, 正油",
  "miso, 味噌, みそ", "rice, kome, gohan, 米, お米, ごはん, ご飯", "grain, 穀, 雑穀", "tofu, 豆腐, とうふ, 豆ふ", "soybean, soy, soya, daizu, 大豆", "noodle, 麺, めん, 麺類, menrui",
  "udon, うどん, 饂飩", "soba, そば, 蕎麦, buckwheat", "ramen, ラーメン, らーめん, 拉麺", "pasta, パスタ, spaghetti, スパゲッティ, スパゲティ",
  "kombu, konbu, kelp, 昆布, こんぶ", "wakame, 若布, わかめ", "seaweed, 海藻", "vegetable, veggy, veggie, 野菜, yasai", "fruit, 果物, フルーツ, kudamono", "fish, 魚, sakana, 鮮魚, seafood, 魚介, 海鮮, gyokai",
  "tea bag, ティーバッグ, ティーパック", "powder, powdered, 粉末, 粉", "liquid, 液体", "snack, お菓子, 菓子, okashi", "cake, ケーキ", "container, 容器, youki", "seasoning, condiment, 調味料, choumiryou", "drink, beverage, 飲料, 飲み物",
  "korean, korea, 韓国, 韓", "chinese, china, 中国, 中華, 中", "japanese, japan, 日本, 国産, 和", "western, 洋, 洋風", "dried, dry, 乾燥, 乾物, 乾", "retail, 小売", "foodservice, 業務用",
].map((words) => words.split(", "));
const EVERY_NAME = new Map<string, Set<string>>();
function everyName(word: string): Set<string> {
  const key = squeeze(word);
  let all = EVERY_NAME.get(key);
  if (!all) {
    const groups = NAMES_FOR.map((words) => words.map(squeeze));
    // お醤油 is 醤油.
    const plain = /^[お御]/.test(key) && groups.some((words) => words.includes(key.slice(1))) ? [key.slice(1)] : [];
    const known = [key, ...plain].flatMap(forms);
    EVERY_NAME.set(key, (all = new Set([...known, ...groups.filter((words) => known.some((form) => words.includes(form))).flat()])));
  }
  return all;
}
/** Whether any of these texts says it, in either language. */
const says = (texts: readonly string[], word: string) => [...everyName(word)].some((form) => form.length > (isJapanese(form) ? 0 : 2) && texts.some((text) => text.includes(form)));

/** Words for one thing that no reading joins. */
const SAME = ["shrimp prawn ebi えび 海老", "soysauce shoyu 醤油", "rice kome gohan 米 お米 ごはん", "seaweed nori 海苔", "scallop hotate ほたて 帆立 kaibashira 貝柱", "salmon sake 鮭 サーモン", "tuna maguro まぐろ", "eel unagi うなぎ", "crab kani かに", "mackerel saba さば", "squid ika いか", "octopus tako たこ", "chopstick hashi 箸 割り箸", "tofu 豆腐", "greentea ocha お茶 緑茶", "radish daikon 大根", "kelp kombu konbu 昆布"].map((words) => new Set(words.split(" ").map(squeeze)));
const sameThing = (a: string, b: string) => a === b || forms(a).some((form) => forms(b).includes(form)) || SAME.some((words) => forms(a).some((form) => words.has(form)) && forms(b).some((form) => words.has(form)));

/* ---------- Who asks for what: a message of several sentences ---------- */

interface Clause {
  from: number;
  to: number;
  text: string;
  goods: readonly string[];
}
/** Where one thing said ends and the next begins. */
const CLAUSE = new RegExp(
  [
    /[\n。!！?？;；、,，]+\s*/,
    /\.(?=\s|$)\s*/,
    /\s+(?=(?:but|so|then|though|instead)\s)/,
    /\s+(?=(?:and |then |so |but |or )*(?:(?:please )?(?:hold|86|eighty[- ]six|cancel|scrap|skip|drop|nix|ditch|lose) (?:the|all|that|those|any|my|our)|(?:just |only )?(?:need|want|send)|actually|please send|can (?:i|we|you))\b)/,
    /(?<=ので|けど|けれど|けれども|ですから|ますから|ましたから|ですが|ますが|ましたが|やめて|外して|キャンセルして|キャンセルで|取り消して)(?=[^\s、。])/,
  ]
    .map(({ source }) => source)
    .join("|"),
  "gi",
);
/** Asks for the thing. */
const ASKS_EN = /\b(?:needs?|wants?|wanna|looking (?:for|to)|can (?:i|we|you)|could (?:i|we|you)|may (?:i|we)|(?:would|'d|d) (?:like|love)|please|pls|plz|gimme|do you|do u|you (?:guys )?(?:have|carry|sell|got)|got any|any chance|interested in|order for|short (?:on|of)|out of|low on|run(?:ning)? (?:out|low)|ran out|send|quote)\b|^\W*(?:(?:and|also|then|so|but|ok|okay|hi|hey|hello)\s+)*(?:just|only|add|bring|get|give|deliver|order|make (?:that|it)|actually|throw in|include|after)\b|\?\s*$|\bonly\W*$/i;
const ASKS_ROMAJI = /\b(?:kudasai|kudasaimasen|onegai\w*|hoshii|hitsuyou|irimasu|dake|nomi|tanomimasu)\b/i;
const ASKS_JA = /お願い|おねがい|願います|ください|下さい|くださ|欲しい|ほしい|必要|必須|優先|要ります|入り用|注文|発注|頼み(?:ます|たい)|送って|届けて|たいです|たいの|たい$|探して|(?:です|ます|でしょう)か(?:ね)?[\s、。，．,.!！?？〜～)）」]*$|ありません?か|[?？]\s*$|(?:だけ|のみ)(?:で|です|を|で(?:結構|けっこう|いい|十分|大丈夫|OK)(?:です)?)?[\s、。，．,.!！?？〜～)）」]*$|を[\s、。，．,.!！?？〜～)）」]*$|追加|見積/;
/** "We're out of it" is why they want it. */
const SHORT_JA = /在庫(?:が|も)?(?:ない|ありません|切れ|なし)|切らし|切れ(?:た|て|そう|ました)|なくなっ|なくなり|無くな|足りな|足りま|少な|わずか|残り/;
/** Says something about the thing instead: we make it, it came, it's fine. */
const TELLS_EN = /\bfreezer[ -]?burn\w*|\b(?:thanks?|thank you|thx) for\b|\b(?:loved|enjoyed|received)\b|\b(?:we|i|they|he|she|our|my)(?:'?(?:re|ve|m|ll)\b| (?:are|am|is|have|had|has|got|get|buy|make|made|use|used|already|still|also|do|did|run|own|serve|cook|sell|grow|catch|order|ordered|love|like|source|work|go|goes|run|runs|ran|went|open|opened|host|hosting|never|always|usually|normally|[a-z]+ (?:is|are|was|were))\b)|^\W*(?:(?:and|so|but|the|our|my|all)\s+)*(?:stocked|all set|set (?:on|for)|good (?:on|for|with)|covered|plenty|already|got (?!any)|have (?!you)|has|loaded|overstocked|fully|full (?:on|of)|tons|lots|too much|swimming)\b/i;
/** Right after the thing: "nori is all good", "tofu n/a". */
const VERDICT_EN = /^\W*(?:(?:(?:and\s+)?(?:dried|frozen|soybean)\s+)?(?:products?|goods|foods?|items?|lines?|stuff)\s+)?(?:(?:is|are|was|were|isn'?t|aren'?t)\b(?! (?:a |the |my |our |also |really )*(?:must|need|required|priority|urgent|first|main|important|essential|low|out|gone|running))|n\s?[/.]\s?a\b|(?:all )?(?:good|set|fine|ok|okay|covered|sorted|done|handled)\b|can wait\b|(?:for )?(?:later|next time|whenever|another (?:time|day)|some other time)\W*$|maybe (?:next|later|another|some)\b|taken care|came\b|arrived\b|already\b|we\b|they\b)/i;
const TELLS_ROMAJI = /\b(?:wa|mo)\b(?!.*(?:\d|\b(?:nedan|nan|nani|doko|itsu|dore|dou|hitsuyou|hoshii)\b)).*\b(?:arimasu|aru|imasu|iru|desu|deshita|mashita|\w+mashita|\w+teimasu)\W*$|\b(?:wa|mo) (?:mada |mou? )?(?:ato|mata|kondo|ii|daijo?u?bu|kekk?ou?|juu?bun|arimasu|aru|jibun|jika|tarite|tariteru|nokotte|amatte|pasu|yame\w*|kekkou)\b/i;
const TELLS_JA = /(?:は|も).*(?:今度|次回|後|あと|また(?:の機会|来週|来月)?)(?:で|に)?[\s。、!！]*$|(?:は|も|なら|って|が|の方は|の方が).*(?:です|ます|ました|でした|ある|いる|いい|大丈夫|から|ので|けど|が|た|だ|だし)[\s。、!！]*$/;
/** 豆腐は次回お願いします asks for it, but not in this order. */
const NEXT_TIME = /(?:は|も).{0,8}(?:今度|次回|またの機会|もう少し先|後回し)/;
/** Takes the place of what was said before it. */
const ONLY_EN = /^\W*(?:(?:and|so|but|then|please|ok|no|wait)[\s,]+)*(?:just|only|actually|instead|make (?:that|it)|scratch that|on second thought)\b(?!.*\b(?:too|also|as well)\b)(?!\s+(?:need |want |send |get )?(?:me |us )?(?:\d|an?\b|one\b|two\b|three\b))/i;
const ONLY_JA = /(?:やっぱり|やはり|やっぱ|に変更|に変えて)|^[^\d]*(?:だけ|のみ)(?!で(?:なく|は))/;
const ONLY_ROMAJI = /\byappari\b|^\W*[a-z]+ (?:wo )?(?:dake|nomi)\b/i;
const ONLY_THIS = /\b(?:just|only|dake|nomi)\b|だけ|のみ/i;
const AGAIN_JA = /も[^、。]*$|追加/;

/** 辛くないカレー is a curry, and still wanted. */
const TASTES = /(?:辛|甘|高|大き|小さ|重|濃|しょっぱ|硬|固|油っぽ)くない(?=[^\s、。?？でが])/g;
/** The words that only say "this one instead". What they replace is gone by then. */
const LEAD = /^[\s、,，.。!！]*(?:(?:やっぱり|やはり|やっぱ|yappari\b|(?:and|so|but|no|wait|ok|okay|oh|sorry|hmm|instead|actually|on second thought|scratch that|make (?:that|it))\b(?!\s*(?:one|two|three|\d))|(?:いや|あ|ごめん|すみません)(?=[、,\s]))[\s、,，]*)+/i;

const goodsIn = remember((text: string): readonly string[] =>
  cover(mend(tokenize(text)))
    .filter(({ kind, text: word }) => kind === "product" && !MAKERS.has(word))
    .map(({ text: word }) => word));

/**
 * "Rice and noodles but hold the rice", "nori is all good, just need rice": reads each thing said by itself.
 * What a clause turns down is out of the whole message. What it only talks about, while another clause asks,
 * is left out too. Null when every clause asks alike, which is nearly always.
 */
function sift(typed: string): { rest: string; denied: string[] } | null {
  const cuts: number[] = [0];
  for (const found of typed.matchAll(CLAUSE)) cuts.push(found.index + found[0].length);
  cuts.push(typed.length);
  const clauses: Clause[] = [];
  for (let i = 1; i < cuts.length; i += 1) {
    const [from, to] = [cuts[i - 1]!, cuts[i]!];
    if (from < to) clauses.push({ from, to, text: typed.slice(from, to), goods: goodsIn(typed.slice(from, to)) });
  }
  // "Udon, actually make that milk" is milk, whether or not we have it.
  const FIRM = /yappari|やっぱ|やはり|変更|変えて|\b(?:actually|instead|make (?:that|it)|scratch that|second thought)\b/i;
  if (clauses.length < 2 || !clauses.some(({ goods }) => goods.length)) return null;
  const swapped = clauses.findIndex((clause, i) => i > 0 && !clause.goods.length && ONLY_EN.test(clause.text) && FIRM.test(clause.text) && leftover(clause.text.replace(LEAD, "")) !== null && !ASKS_EN.test(clause.text.replace(LEAD, "")));
  if (swapped < 0 && clauses.filter(({ goods }) => goods.length).length < 2) return null;
  if (swapped > 0) return { rest: clauses.slice(swapped).map(({ text }) => text).join("").replace(LEAD, ""), denied: clauses.slice(0, swapped).flatMap(({ goods }) => goods) };
  const denied: string[] = [];
  const cut = new Set<Clause>();
  // A "no" the reader below can take out of its clause stays there. This is for "hold the rice" and "うどんはやめて".
  const plain = new Set<Clause>();
  for (const clause of clauses) {
    const request = askedToLeaveOut(clause.text);
    // An allergy is about the whole order, and the reader below knows them.
    if (request && (request.kind === "suitable" || PERSON.test(clause.text) || /\b(?:eats?|eating|free|contain\w*|in it|in them|inside)\b|食べ|含/i.test(clause.text))) return null;
    if (!clause.goods.length) continue;
    const own = takeOut(clause.text);
    if (own) {
      denied.push(...own.denied);
      plain.add(clause);
    }
    const rest = (own ? own.rest : clause.text).replace(LEAD, "");
    const goods = own ? goodsIn(rest) : clause.goods;
    // An item of the order taken back, or one with a 0 beside it.
    if (own && !goods.length && (/(?<![\d.])0(?!\d|\.\d)/.test(clause.text) || clauses.some((other) => other !== clause && other.goods.some((word) => own.denied.some((gone) => sameThing(word, gone)))))) {
      cut.add(clause);
      continue;
    }
    if (!goods.length || !refuses(rest)) continue;
    // The kit knows which food "hold the rice" is about. "Udon, no egg" names nothing of ours to leave out.
    const foods = askedToLeaveOut(rest)?.foods;
    const gone = foods ? goods.filter((word) => foods.includes(A_FOOD) || foods.some((food) => sameThing(food, word))) : read(rest).noes.length ? [] : goods;
    denied.push(...gone);
    if (gone.length && gone.length === goods.length) cut.add(clause);
  }
  const asks = ({ text }: Clause) => (isJapanese(text) ? ASKS_JA.test(text) && !HAVE.test(text) : ASKS_EN.test(text) || /\b(?:go|goes|run|runs) through\b/i.test(text) || (ASKS_ROMAJI.test(text) && !TELLS_ROMAJI.test(text)));
  const short = ({ text }: Clause) => SHORT_JA.test(text) || /\b(?:out of|low on|short on|ran out|run(?:ning)? (?:out|low)|gone|finished|sold out)\b/i.test(text);
  const verdict = ({ text }: Clause) => {
    const last = cover(mend(tokenize(text))).filter(({ kind }) => kind === "product").at(-1);
    return last !== undefined && VERDICT_EN.test(text.slice(last.tokens.at(-1)!.to));
  };
  const tells = (clause: Clause) => !cut.has(clause) && clause.goods.length > 0 && !short(clause) && (isJapanese(clause.text) && NEXT_TIME.test(clause.text) || !asks(clause)) && (isJapanese(clause.text) ? TELLS_JA.test(clause.text) || NEXT_TIME.test(clause.text) || JA_AGAINST.test(strike(clause.text.replace(TASTES, ""), clause.goods)) : TELLS_EN.test(clause.text) || TELLS_ROMAJI.test(clause.text) || verdict(clause));
  const sized = ({ text }: Clause) => cover(mend(tokenize(text))).some(amount);
  const open = clauses.filter((clause) => !cut.has(clause) && clause.goods.length > 0 && !tells(clause));
  // With nobody asking outright, a plain list is the order.
  const outright = open.filter((clause) => asks(clause) || sized(clause));
  const asking = outright.length ? outright : open;
  const asked = asking.flatMap((clause) => (tells(clause) ? [] : clause.goods));
  const named = (word: string) => asked.some((other) => sameThing(word, other));
  for (const clause of clauses) {
    if (!asking.length || !tells(clause) || clause.goods.every(named)) continue;
    const doubted = verdict(clause) || TELLS_ROMAJI.test(clause.text) || refuses(clause.text.replace(LEAD, "")) || hold(clause.text, answer(clause.text)).held !== undefined;
    cut.add(clause);
    if (doubted) denied.push(...clause.goods.filter((word) => !named(word)));
  }
  // "Tofu, rice is all good, just need shrimp": the tofu is all good too.
  for (const [i, clause] of clauses.entries()) {
    // The second half of a line's own name: "Seaweed, dried foods is all good".
    const generic = !clause.goods.length && /^\W*(?:dried |frozen )?(?:foods?|goods|products?)\b/i.test(clause.text) && VERDICT_EN.test(clause.text);
    if (!generic && (!cut.has(clause) || !(isJapanese(clause.text) ? TELLS_JA.test(clause.text) : verdict(clause) || TELLS_ROMAJI.test(clause.text)))) continue;
    if (!clauses.slice(i + 1).some(({ goods }) => goods.length) || !ONLY_THIS.test(typed.slice(clause.to))) continue;
    cut.add(clause);
    for (let j = i - 1; j >= 0 && !cut.has(clauses[j]!) && clauses[j]!.goods.length && !strike(clauses[j]!.text, clauses[j]!.goods).replace(/\b(?:and|the)\b|[\s、,，と&]/gi, ""); j -= 1) {
      cut.add(clauses[j]!);
      denied.push(...clauses[j]!.goods.filter((word) => !named(word)));
    }
  }
  // "Rice only, the shrimp we'll see about": beside an "only", a thing with something else said about it isn't in the order.
  if (clauses.some(({ text, goods }) => goods.length && ONLY_THIS.test(text)))
    for (const clause of clauses) {
      if (cut.has(clause) || !clause.goods.length || clause.goods.some(named) || ONLY_THIS.test(clause.text) || asks(clause) || sized(clause) || short(clause) || isJapanese(clause.text)) continue;
      const after = clause.text.slice(cover(mend(tokenize(clause.text))).find(({ kind }) => kind === "product")!.tokens.at(-1)!.to);
      if (!/^\W*[a-z]/i.test(after) || /^\W*(?:for|in|with|of|from|and|or|to|by|on|at|please|pls|too|also|as|if|thanks?|asap|today|tomorrow|this|next)\b/i.test(after)) continue;
      cut.add(clause);
      denied.push(...clause.goods);
    }
  // "Rice, actually make that udon". An amount, or "too", adds to the list instead.
  const replaces = (clause: Clause) => !cut.has(clause) && clause.goods.length > 0 && (isJapanese(clause.text) ? ONLY_JA.test(clause.text) && !AGAIN_JA.test(clause.text) : ONLY_EN.test(clause.text) || ONLY_ROMAJI.test(clause.text));
  const at = clauses.reduce((last, clause, i) => (replaces(clause) ? i : last), -1);
  if (at > 0) {
    const firm = FIRM.test(clauses[at]!.text);
    for (const clause of clauses.slice(0, at)) {
      if (cut.has(clause) || plain.has(clause) || !clause.goods.length || (!firm && (sized(clause) || asks(clause)))) continue;
      cut.add(clause);
      denied.push(...clause.goods.filter((word) => !clauses[at]!.goods.some((other) => sameThing(word, other))));
    }
  }
  const kept = clauses.filter((clause) => !cut.has(clause) && !(cut.size && /^\s*(?:あ+っ?|えっ?と?|いや|ごめん(?:なさい)?|すみません|oh|sorry|wait|oops)[\s、,，。.!！]*$/i.test(clause.text)));
  // The same thing asked for in another clause goes with it.
  let changed = cut.size > 0;
  const rest = kept
    .map(({ text, goods }) => {
      const again = goods.filter((word) => denied.some((other) => sameThing(word, other)));
      if (!again.length || takeOut(text)) return text;
      changed = true;
      return strike(text, again);
    })
    .join("");
  return changed ? { rest: rest.replace(LEAD, "").replace(/^[\s、,，.。]+|(?:\b(?:but|and|so|then)\b|[\s、,，])+$/gi, ""), denied } : null;
}
/** The text without these things. */
function strike(text: string, words: readonly string[]): string {
  let left = text;
  for (const piece of cover(mend(tokenize(text))).reverse()) if (piece.kind === "product" && words.includes(piece.text)) left = `${left.slice(0, piece.tokens[0]!.from)}, ${left.slice(piece.tokens.at(-1)!.to)}`;
  return left.replace(/(?:\s*,\s*)+/g, ", ");
}
/** The last check before anything is drawn: no card, picture or count shows what was ruled out. */
function clear(found: Found[], denied: readonly string[]): Found[] {
  return found.filter(({ line: card }) => !prints(card, denied)).map((one) => (draws(one.line, denied) ? { ...one, subject: { ...one.subject, crate: true } as Subject } : one));
}

/** "What do you sell?", 品目一覧: they want to see the list. */
const BROWSE =
  /^(?:(?:hi|hey|hello|hafa adai|so)[\s,!]+)?(?:(?:what|which)(?:'?s| is| are| all| else| kinds?| types?| sorts?| products?| items?| goods| things| stuff| food| foods| of| do| does| can)*(?: (?:you|u|spe|s\.p\.e\.?|i|we))?(?: guys| all)?(?: (?:sell|have|carry|offer|stock|got|supply|export|import|get|buy|order|available|for sale|in stock|on the list))*(?: (?:here|there|from you|right now|today))?|(?:the |your |full |whole |complete |entire |a |see |show |me |all |view |browse )*(?:menu|catalog(?:ue)?|product(?:s| list| range| lines?)?|items?(?: list)?|list|lists|line ?up|inventory|range|selection|everything|goods list|all)(?: (?:please|you have|you sell|you carry|you got))*)[\s?!.]*$/i;
const BROWSE_JA =
  /^(?:(?:こんにちは|すみません)[。、\s]*)?(?:(?:何|なに|どんな(?:もの|物|商品|品目|品物|食品|食材)?|どういう(?:もの|物|商品|品目)|どのような(?:もの|物|商品|品目)?)(?:が|を|は)?(?:ありますか?|ある[のん]?(?:ですか)?|売ってい?ますか|売ってる(?:の|んですか)?|(?:お)?(?:取り?扱って|扱って|置いて)い?(?:ますか|る(?:の|んですか)?|らっしゃいますか)|買えますか|仕入れられますか|(?:お)?取り?扱い(?:が|は)?(?:ありますか|ですか))|(?:全|すべての|全ての|全部の|お?取り?扱い?|取り?扱い?の?|販売|商品|製品|品目)*(?:品目|商品|製品|品物|一覧表?|リスト|ラインナップ|ラインアップ|メニュー|カタログ|全部|全て|すべて)(?:一覧表?|リスト|全部|全て|すべて)?(?:を|が|は)?(?:見せて(?:ください|下さい)?|見たい(?:です)?|教えて(?:ください|下さい)?|知りたい(?:です)?|ください|お願いします|ありますか)?)[\s。?？!！]*$/;
const BROWSE_ROMAJI = /^(?:nani|donna (?:mono|shouhin|shohin))(?: (?:ga|wo|o|wa))? (?:arimasu|aru|utte ?imasu|uttemasu|kaemasu)(?: ?ka| no)?\W*$|^(?:shouhin|shohin|hinmoku) (?:ichiran|risuto)\W*$/i;
const browses = (typed: string) => {
  const said = typed.normalize("NFKC").replace(/[’]/g, "'");
  return (BROWSE.test(said) || BROWSE_JA.test(said) || BROWSE_ROMAJI.test(said)) && !byName(typed);
};

/** What our goods are drawn in or on. We don't list these, so no reader takes them for something ruled out: "rice, no bag". */
const PACKING = list("whole fish, ice, styrofoam, foam box, bag, sack, bottle, tub, barrel, bone, can, jar, rice bowl, 氷, 発泡スチロール, 袋, 瓶, ボトル, 樽, 桶, 骨, 缶");
const LEAVES_OUT = /\b(?:no|not|without|minus|hold|skip|free|except|instead)\b|(?:^|\s)[-−–]\s?\S|フリー|やっぱ|やはり|不要|いら|要ら|抜|なし|無し|以外|ない/i;
function unpacked(typed: string, result: Result): Result {
  if (!(result.no || LEAVES_OUT.test(typed)) || !(result.found.length || result.held?.length)) return result;
  const said = typed.normalize("NFKC").toLowerCase();
  const names = (word: string) => (isJapanese(word) ? said.includes(word) : new RegExp(`(?<!\\d\\s?)\\b${word}s?\\b`).test(said));
  // A thing in the drawing that no line lists by itself, such as a chili or a pen, is only ever there to be left out.
  const shows = (word: string) => (PACKING.includes(word) || DICTIONARY.get(squeeze(word))?.kind !== "product" || /^(?:hand|face) towel|^(?:ハンド|フェイス)タオル/.test(word)) && names(word);
  const plain = (one: Found) => (list(one.line.drawn).some(shows) ? { ...one, subject: { ...one.subject, crate: true } as Subject } : one);
  return { ...result, found: result.found.map(plain), held: result.held?.map(plain) };
}

/** An allergy, a diet, or what a thing is made with. "Tofu, not rice" is none of them. */
const CONTENTS = /\bfree\b|contain|\beat|\bin (?:it|them)\b|inside|made (?:with|from|without)|ingredient|additive|\bmsg\b|ajinomoto|味の素|vegan|vegetarian|halal|kosher|animal|plant based|gluten|sodium|sugar|\bsalt|含|入って|不使用|使っ|使わ|フリー|食べ|無添加|原材料|成分|減塩|無糖|砂糖|塩分|\bin (?:the|my|our) /i;
const MADE_WITHOUT = /\b(?:without|with no|w\/o|minus)\b|\bout of the\b|(?:抜き|ぬき|なし|無し)の|\b(?:nashi|nuki)(?: no)? [a-z]/i;
function contents(typed: string): boolean {
  if (PERSON.test(typed) || CONTENTS.test(typed)) return true;
  // Gyoza without shrimp, エビ抜きの餃子: two kinds of thing, one inside the other.
  const kinds = goodsIn(typed).map((word) => DICTIONARY.get(word)!.hits.map(({ id }) => id));
  if (MADE_WITHOUT.test(typed) && kinds.length > 1 && !kinds.some((ids, i) => kinds.some((others, j) => j > i && ids.some((id) => others.includes(id))))) return true;
  const request = askedToLeaveOut(typed);
  if (request && (request.kind !== "avoid" || request.foods.some((food) => food !== A_FOOD && food !== A_FOOD_EN && DICTIONARY.get(squeeze(food))?.kind !== "product"))) return true;
  // "Udon, no egg": the egg isn't one of ours, so it is about what is in the udon.
  return cover(mend(tokenize(typed))).some(({ kind, text }) => kind === "claim" || kind === "elsewhere" || DRY_KEYS.has(text)) || /アルコール|\balcohol|0\s?%/i.test(typed.normalize("NFKC"));
}

/** Rice y / nori n: a list with a yes or a no beside each. */
const TICKED = /(?:^|[/,;、\n|])\s*[^/,;、\n|]*?[^/,;、\n|\s:=-][\s:=-]+(?:n|no)\s*(?=$|[/,;、\n|.])/i;
const TICK = /[\s:=-]+(?:y|yes)\s*(?=$|[/,;、\n|.])/gi;

/** What they said when the page asked whether the things after a no are wanted: "tofu and miso", yes or no. */
let answerGiven: boolean | undefined;
export function search(query: string, wanted?: boolean): Result {
  const read = surely(query, answerTo(query, wanted));
  if (read.browse || !query.trim()) return read;
  const about = !read.found.length && (LESS.test(query) || CONTENTS.test(query) || ((read.diet || read.no || read.left) && contents(query)) || asWanted(query).without.some(({ thing }) => IN_FOOD.test(thing)));
  const shown = (read.found.length ? read.found : (read.held ?? [])).map(({ line: { id } }) => id);
  const short = shown.length > 0 && Boolean(read.no || read.off || read.rest || refuses(query) || REFUSES_JA.test(query) || /くな[いく]/.test(query) || goodsIn(query).some((word) => !linesOf(word).some((id) => shown.includes(id))));
  return about || short ? { ...read, ...(about && { about }), ...(short && { short }) } : read;
}
const LESS = /控え|ひかえ|少なめ|すくなめ|低め|低塩|薄味|カフェイン|糖|甘さ|カロリー|アレルギ|栄養|繊維|原料|化学調味|着色|香料|保存料|添加|\b(?:salty?|sugar|sweet|caffeine|decaf|calorie)/i;
/** Everyday words with the kana of one of ours in them: はしばらく has no はし in it, and パスします no すし. */
const NOT_GOODS = /パスし(?:ます|て)|しばらく|したい|ただし|(?<=[いりきぎちしえけせてねべめれ])(?:ます|たい)|でした|ペットボトル|タイプ|カット(?:で|し)/g;
/** The words of a message, for the lists in whole.ts. */
export function known(typed: string): Known[] {
  const kinds: Partial<Record<Kind, Known["kind"]>> = { product: "thing", alcohol: "thing", attr: "how", claim: "how", size: "amount", other: "other", elsewhere: "other" };
  const inside = [...typed.matchAll(NOT_GOODS)];
  return cover(mend(tokenize(typed))).flatMap(({ kind, text, tokens }) => (kinds[kind] && !inside.some((one) => one.index < tokens.at(-1)!.to && one.index + one[0].length > tokens[0]!.from) ? [{ kind: MAKERS.has(text) ? "how" : kinds[kind], text, from: tokens[0]!.from, to: tokens.at(-1)!.to }] : []));
}
const FORM_FIRST = /^(冷凍|常温|生|乾燥|白|赤)の?(?=.)/;
/** 冷凍うどん: the udon, and how it comes. */
const parted = ({ kind, text }: Known): string[] => {
  const form = kind === "thing" ? text.match(FORM_FIRST)?.[0] : undefined;
  return form && DICTIONARY.has(text.slice(form.length)) ? [form.replace("の", ""), text.slice(form.length)] : [text];
};
/** Everything a card has on it, as the page writes it: its name in both languages, and its description. */
export function onCard({ line, subject }: Found): string[] {
  const own = "line" in subject ? subject : undefined;
  return [...(own?.as ? [own.as] : []), ...(own?.bare ? [] : [line.name.en, line.name.ja]), ...(line.detail && !own?.brief ? [line.detail.en, line.detail.ja] : [])].map((text) => squeeze(printed(text)));
}
const hasOn = (one: Found, word: string) => says(onCard(one), word) || (word.length > 1 && !("line" in one.subject && one.subject.brief) && printed(one.line.detail?.ja ?? "").split(/[・、。]|など/).some((item) => item.length > 1 && word.includes(item)));
/**
 * The last word on a Japanese message. Beside a no, a comparison or a condition, cards are shown only when every part of
 * it is understood, and none of them has what was turned down anywhere on it.
 */
function surely(query: string, read: Result): Result {
  const rows = read.found.length ? read.found : (read.held ?? []);
  if (!rows.length || read.browse || !isJapanese(query)) return read;
  // タモンで居酒屋を開きます: who is asking, and no part of the order.
  const plain = aboutThem(labels(amounts(query.normalize("NFKC").trim()) ?? query), true);
  const { ok, sign, refused: turned, wanted, later } = understand(plain, known(plain));
  // うどんは今週、そばは来週: a card they share is only for the udon.
  const lines = (one: Known) => linesOf2(parted(one).at(-1)!).map(({ id }) => id);
  const refused = [...turned, ...later.filter((one) => wanted.some((other) => lines(other).some((id) => lines(one).includes(id))))];
  const nothing: Result = { found: [], held: [], other: read.other, no: read.no, diet: read.diet };
  if (sign && (!ok || !read.exact || !read.found.length)) return nothing;
  const want = wanted.flatMap(parted);
  // 冷凍うどんは不要、常温のうどん: the udon is wanted, and only the frozen kind isn't.
  const no = [...new Set([...refused.flatMap((one, i) => {
    const parts = parted(one);
    const kind = refused[i - 1]?.kind === "how" ? "how" : one.kind;
    return parts.length > 1 || (one.kind === "thing" && kind === "how") ? parts.filter((part) => !want.some((other) => sameThing(part, other))) : parts;
  }), ...(read.off ?? []).flatMap(goodsIn).filter((word) => !want.some((other) => sameThing(word, other)))])].map((word) => word.replace(/製品?$|産$/, "")).filter(Boolean);
  if (!no.length) return read;
  const found = read.found.flatMap((one): Found[] => {
    if (!("line" in one.subject)) return no.some((word) => hasOn(one, word)) ? [] : [one];
    const own = one.subject;
    const asked = asksFor(query, one.line.id, no).filter((word) => !no.some((other) => says([squeeze(word)], other)));
    const as = own.as ?? (asked.length && !asked.some((word) => WHOLE_CARD.has(squeeze(word))) ? asked.join("・") : undefined);
    // A line that is the refused thing, or only comes that way, isn't shown under another name.
    const is = no.some((word) => !linesOf2(word).length && says([squeeze(one.line.name.en), squeeze(printed(one.line.name.ja))], word));
    const ways = [own, { ...own, brief: true }, ...(as ? [{ ...own, as, brief: true }, ...(is ? [] : [{ ...own, as, brief: true, bare: true }])] : [])] as Subject[];
    const way = ways.find((subject) => !no.some((word) => hasOn({ ...one, subject }, word)));
    return way ? [{ ...one, subject: draws(one.line, no) ? ({ ...way, crate: true } as Subject) : way }] : [];
  });
  return found.length ? { ...read, found, no: true } : { ...nothing, no: true };
}
const linesOf2 = (word: string) => DICTIONARY.get(squeeze(word))?.hits ?? [];
function answerTo(query: string, wanted?: boolean): Result {
  const typed = query.trim();
  if (!typed) return look(typed);
  const before = answerGiven;
  answerGiven = wanted ?? before;
  try {
    prepare();
    const list = amounts(typed);
    if (list === null) return { found: [], held: [], other: { topic: "general", text: typed } };
    const { order, without } = asWanted(list);
    // 餃子はえびなしで: whether there is any in it is for a person to say.
    if (without.some(({ thing }) => IN_FOOD.test(thing))) return { found: [], other: { topic: "general", text: typed }, left: true, no: true };
    const said = plainly(order);
    let read = plainlyOff(said, cleaned(said, stillAsked(said, lastCheck(said, plainNo(said, lastCheck(said, wholeMessage(said)))))));
    // What they want it without is on no card either.
    if (without.length) {
      const { off } = read;
      read = { ...cleaned(said, { ...read, off: [...(off ?? []), ...without.map(({ thing }) => thing)] }), off };
      const says = (thing: string, ...pairs: (Pair | undefined)[]) => pairs.some((pair) => pair && [pair.en, printed(pair.ja)].some((text) => text.toLowerCase().includes(thing.toLowerCase())));
      const found = read.found.flatMap((one) => {
        // 焼売は冷凍以外で: not from the line of frozen foods.
        if (without.some(({ thing, goods }) => says(thing, one.line.name) && goods.some((word) => linesOf(word).includes(one.line.id)))) return [];
        return [without.some(({ thing }) => says(thing, one.line.detail)) && "line" in one.subject ? { ...one, subject: { ...one.subject, brief: true } as Subject } : one];
      });
      read = found.length || !read.found.length ? { ...read, found, ...(found.length ? { no: true } : {}) } : { found: [], other: read.other, left: true, no: true };
    }
    // えびは殻なしで: how they want it goes in the message, and the page says so.
    if (said !== typed && (HOW_CUT.test(typed) || without.length) && read.found.length) read.rest = true;
    return said === typed ? read : inTheirWords(typed, read);
  } catch (error) {
    // Whatever goes wrong in here, the page stays up with their words in the box, and they can send them.
    if ((globalThis as { CHECK_PART?: string }).CHECK_PART !== undefined) throw error;
    return { found: [], other: { topic: "general", text: typed } };
  } finally {
    answerGiven = before;
  }
}
/** Things people can't have, as often as not. */
const IN_FOOD = /魚|えび|エビ|海老|かに|カニ|蟹|卵|たまご|玉子|小麦|グルテン|乳|牛乳|そば粉|ナッツ|落花生|ピーナ|アレル|豚|ポーク|アルコール|添加物|shrimp|egg|wheat|gluten|dairy|milk|nuts?\b|pork/i;
/** 豆腐と味噌、味噌はだしなしで: the miso was asked for already, and this is how they want it. */
const WITHOUT = /[、,。\s]+([^\s、,。はがをも]{1,10})(?:は|が|も)(?!今回|今週|今日|今月|本日|当面|もう|まだ|別に|特に|とりあえず|一旦|しばらく|在庫|注文|追加|好き|やっぱり|やはり)([^\s、,。]{1,10}?)(?:は|を)?(?:(?:なし|無し|抜き|ぬき|以外)(?:の(?:もの|やつ|方))?|(?:じゃ|では)ない(?:もの|やつ|方))(?:で|が|を)?(?:(?:どうぞ)?(?:よろしく)?お願い(?:します|いたします|致します|できますか|できますでしょうか)?|ください|下さい|希望(?:です|します|いたします)?|いい(?:です)?)*(?=\s*(?:$|[、,。\n!！?？]))/g;
function asWanted(typed: string): { order: string; without: { thing: string; goods: readonly string[] }[] } {
  const without: { thing: string; goods: readonly string[] }[] = [];
  const order = typed.replace(isJapanese(typed) ? WITHOUT : /[,;.]\s*(?:the\s+)?([a-z][a-z ]*?)\s+not\s+(frozen|shelf[- ]stable)(?=[\s.!]*$)/gi, (whole, one: string, thing: string, at: number) => {
    const before = goodsIn(typed.slice(0, at));
    if (!goodsIn(one).length || !goodsIn(one).every((word) => before.some((other) => sameThing(word, other))) || goodsIn(thing).some((word) => before.includes(word))) return whole;
    without.push({ thing, goods: goodsIn(one) });
    return "";
  });
  return { order, without };
}
const YES_ANY = /^(?:y|yes|必要|要る?|いる|あり|[○〇◯])(?:です)?$/i;
const NOT_ANY = /^(?:(?:今回は?)?(?:不要|なし|無し|(?:い|要)ら(?:ない|ん)|(?:い|要)りません)(?:です)?|(?:0|zero)(?:\s*[^\d\s]{1,6})?|none|no|nope|skip|not needed|[x×✕✗❌-])$/i;
/** "Udon: 5 cases, soba: none", うどん：5ケース、そば：不要. Written out plainly, or null when a line of it can't be read. */
function amounts(typed: string): string | null {
  const parts = typed.normalize("NFKC").split(/[、,;。\n]+/).map((line) => line.trim()).filter(Boolean);
  const lines = parts.map((line) => /^([^:→]+?)\s*(?::|→|->|=>)\s*(.+?)\.?$/.exec(line));
  // うどん 5ケース / そば：なし: beside a plain no, a line with its amount after a space reads the same.
  if (lines.some((line) => line && NOT_ANY.test(line[2]!))) for (const [i, said] of parts.entries()) lines[i] ??= /^(\D+?)\s+([1-9]\d*\s*[^\s\d]{0,8})$/.exec(said);
  if (lines.length < 2 || lines.filter(Boolean).length < 2) return typed;
  if (!lines.some((line) => line && NOT_ANY.test(line[2]!))) return lines.some((line) => line && /^\d.*(?:なし|無し|抜き|不要|以外)/.test(line[2]!) && goodsIn(line[1]!).length > 0) ? null : typed;
  const read = lines.map((line) => (line && goodsIn(line[1]!).length === 1 && !refuses(line[1]!) ? { name: line[1]!, many: line[2]!.replace(YES_ANY, ""), no: NOT_ANY.test(line[2]!) } : undefined));
  if (read.some((line) => !line || (!line.no && line.many && !/^(?:x\s*)?[1-9]\d*(?:\.\d+)?\s*[^\s\d]{0,8}$/i.test(line.many)))) return lines.some((line) => !line || new RegExp(`^(?:${NO_LABEL}|${YES_LABEL})`).test(line[1]!)) ? typed : null;
  const all = read as { name: string; many: string; no: boolean }[];
  if (all.every(({ no }) => no)) return typed;
  const japanese = isJapanese(typed);
  return [...all.filter(({ no }) => no), ...all.filter(({ no }) => !no)].map(({ name, many, no }) => (japanese ? (no ? `${name}は今回不要` : `${name} ${many}`.trim()) : no ? `no ${name} this time` : `need ${many && `${many} `}${name}`)).join(japanese ? "、" : ", ");
}
const NO_LABEL = "(?:今回)?(?:(?:い|要)ら(?:ない|ん)|必要(?:の|が|で|では)?ない|不必要|不要|除外)";
const YES_LABEL = "(?:必要|要る|いる|欲しい|ほしい|注文|発注|希望)";
const LABEL = new RegExp(`(?:(?<=^|[、。,.\\s])|(?=[【\\[]))[【\\[]?(?:(${NO_LABEL})|${YES_LABEL})(?:な|の|する|したい)?(?:もの|物|品目?|商品|食材)?[】\\]]?\\s*(?:[:：]|(?<=[】\\]]))\\s*`, "g");
/** うどん、いらないもの：そば、豆腐. A label speaks for everything after it, up to the next label or the end of the line. */
function labels(typed: string): string {
  if (![...typed.matchAll(LABEL)].some(([, no]) => no)) return typed;
  const [nos, rest]: [string[], string[]] = [[], []];
  for (const line of typed.split(/\n+|。/)) {
    const found = [...line.matchAll(LABEL)];
    rest.push(line.slice(0, found[0]?.index));
    for (const [i, label] of found.entries()) {
      const said = line.slice(label.index + label[0].length, found[i + 1]?.index).replace(/(?:です|(?:(?:で|を)?\s*(?:どうぞ)?(?:よろしく)?お願い(?:します|いたします|致します|できますか)?|(?:で|を)?(?:ください|下さい|よろしく)))*[\s、,。!！?？]*$/, "");
      if (!label[1]) rest.push(said);
      // 今回: a line of the order, and not what is in one. Beside gyoza or anything else that is mixed, it may be, so that stays with a person.
      else nos.push(...said.split(/[、,，・/／]/.test(said) ? /[、,，・/／]+/ : /\s+/).filter((one) => one.trim()).map((one) => `${one.trim()}は${MIXED.test(typed) ? "" : "今回"}不要`));
    }
  }
  // The nos first: in "A、Bは不要" the no may cover both.
  return [...nos, ...rest].map((part) => part.replace(/^[\s、,]+|[\s、,]+$/g, "")).filter(Boolean).join("、");
}
/** えびは殻なしで: how they want the shrimp, and no refusal of it. */
const HOW_CUT = /は?(?:殻|皮|小?骨|頭|葉っ?ぱ?|根っ?こ?|内臓|はらわた|(?:背)?(?:わた|ワタ)|泥|土|種|芯|へた|ヘタ|尾|しっぽ|鱗|うろこ|ウロコ|筋|味付け?|味つけ|着色)(?:は|を)?(?:なし|無し|抜き|ぬき)(?:の(?:もの|やつ|方|ほう)?)?(?:で|が|を)?(?:お願い(?:します|いたします)?|ください|下さい|希望(?:です)?|いい(?:です)?)?(?=$|[\s、。,.])/;
/** プラスチックは使いません turns down the plastic. */
const NO_MATERIAL = /((?:プラスチック|プラ|ビニール|発泡スチロール|発泡)(?:製品?|容器)?)(?:は|を|が|の(?:もの|容器)は)?(?:使いません|使わない(?:です|ので)?|使いたくない(?:です)?|使えません|使えない(?:です|ので)?|使用しません|避けたい(?:です)?|避けて(?:ください|下さい)|ng|NG|不可|禁止|だめ|ダメ)(?:です)?/;
/** 補充したい, 切らしている, 足りない: they want it. */
const RESTOCK = /(?<one>[^、。\n]{1,30}?)(?:(?:を|の|が)?補充(?:を|が)?(?:したい(?:です|のですが|と思います)?|お願い(?:したい(?:です)?|します|いたします|できますか)|して(?:ください|下さい|いただけますか|もらえますか|ほしい(?:です)?|欲しい(?:です)?)|希望(?:です|します)?|必要(?:です)?)|(?:を|が|も)?(?:切らして(?:い)?(?:ます|る|まして)|切らしており(?:ます|まして)|切らしてしまい(?:ました|まして)|切らしてしまった)|(?:が|も)(?:もう)?(?:足りない(?:です)?|足りません|足りなくな(?:って(?:きました|きた|い?ます|い?る)|りました|りそう(?:です)?)|不足して(?:い)?(?:ます|る)))(?:ので|から|ため)?(?=$|[\s、。,.])/g;
/** What the page says was left out has to be something they plainly turned down. えびは酢なしで may be about the shrimp, so nothing is guessed. */
const ABOUT_IT = /^(?:は|が|も|を)(?!今回|今週|今日|今月|本日|当面|もう|まだ|別に|特に|とりあえず|一旦|しばらく|在庫|注文|追加|好き)([^、。\s]{1,10}?)(?:(?:なし|無し|抜き|ぬき)(?!で(?:いい|大丈夫|結構))|(?:じゃ|では|で)ない|以外)/;
/** A refusal in so many words. 殻なし and 切ってないもの say how it comes, and まだあります says what they have. */
const REFUSES_JA = /不要|(?:い|要)ら(?:ない|ん)|(?:い|要)りません|必要(?:ない|ありません|なし)|使(?:いません|わない)|以外|(?:では|じゃ|で)な(?:い|く)|避け|除[いくけ]|除外|外し|はずし|抜い|省[いく]|キャンセル|取り?消|取りやめ|やめ|止め|結構|見送|次回|来週|来月|また今度|禁止|不可|だめ|ダメ|ng|よりも?|代わり|飽き|嫌|苦手|食べ(?:ない|ません|られ)|売れ|対象外|保留|中止|(?:入れ|残さ)ないで|なくて(?:も)?(?:いい|よい|大丈夫)|[×✕]/i;
/** 米なし: the thing right before it is one of ours, or a food. */
const refusesItem = (typed: string) => REFUSES_JA.test(typed) || [...typed.matchAll(/([^\s、。はがをもの]{1,12}?)(?:は|が|も)?(?:やっぱり|やはり|今回は?|今週は?|今日は?)?(?:なし|無し|抜き|ぬき)/g)].some(([, one]) => goodsIn(one!).length > 0 || kitFood(one!));
function plainlyOff(typed: string, read: Result): Result {
  if (!isJapanese(typed)) return read;
  if (read.left && !read.found.length && !refusesItem(typed)) return { found: [], held: [], other: read.other };
  if (!read.off) return read;
  const doubt = read.off.some((name) => typed.split(name).slice(1).some((after) => {
    const said = after.match(ABOUT_IT)?.[1];
    return said !== undefined && !goodsIn(said).length;
  }));
  if (doubt) return { found: [], held: [], other: read.other };
  // えびはいりません。餃子をお願いします: there may be shrimp in the gyoza, so a person answers.
  const denied = read.off.flatMap(goodsIn);
  const dishes = goodsIn(typed).filter((word) => MAY_HOLD[1]![0].test(word) && !denied.includes(word));
  if (denied.some((no) => /^(?:shrimp|prawn|ebi|えび|エビ|海老|crab|kani|かに|カニ|蟹)$/i.test(no) && dishes.some((dish) => mayBeIn(dish, no)))) return { found: [], other: read.other, left: true, no: true };
  return read;
}
const STYLE = "薄口|うすくち|淡口|濃口|こいくち|赤|白|合わせ";
/** The same order, without words our reading trips on. The page and the message keep theirs. */
function plainly(typed: string): string {
  // "Fish, would rather avoid frozen": no frozen.
  if (!isJapanese(typed)) return typed.replace(/\b(?:ideally|preferably|hopefully)\s+(?=not?\b)/gi, "").replace(/(?:(?:i|we)(?:['’]?d| would)?\s+|would\s+|['’]d\s+)?(?:(?:rather|prefer to|like to)\s+(?:avoid|skip|not have)|rather not(?: have)?|prefer not to have|trying to avoid|avoiding)\s+(?:any(?:thing)?\s+|the\s+)?(?=[a-z])/gi, "no ").replace(/^\s*(?:(?:we|i)(?:['’]?(?:re|m)| are| am)?\s+)?(?:(?:all|still|already)\s+)*(?:full|stocked(?: up)?)\s+on\s+([a-z][a-z ]*?)\s*[,;.]\s*(?=(?:(?:we|i|just|only)\s+)*(?:need|want|send|get)\b)/i, (whole, one: string) => (goodsIn(one).length ? `no ${one}, ` : whole))
    // "No frozen udon, shelf-stable only": the udon, kept the other way.
    .replace(/^(\s*(?:no|not|skip)\s+(?:the\s+)?(?:frozen|shelf[- ]stable)\s+([a-z]+(?: [a-z]+)?)\s*[,;.]\s*)(?:(?:just|only|need|want)\s+)*(?:the\s+)?(frozen|shelf[- ]stable)(?:\s+(?:ones?|kind|type))?(?:\s+(?:only|please|pls))*[\s.!]*$/i, (whole, no: string, one: string, form: string) => (goodsIn(one).length ? `${no}need ${form} ${one}` : whole));
  const said = labels(typed)
    .replace(/プラスチック製(?:品|の(?:もの|容器))?/g, "プラスチック")
    .replace(new RegExp(HOW_CUT.source, "g"), (how, at: number, all: string) => (goodsIn(all.slice(0, at).split(/[、。,\s]/).at(-1)!).length ? "" : how))
    .replace(new RegExp(NO_MATERIAL.source, "g"), "$1は不要")
    .replace(RESTOCK, (whole, one: string) => (goodsIn(one).length && !refuses(one) ? `${one}をください` : whole))
    // 常温のうどん is one name, like 冷凍うどん.
    .replace(/(冷凍|常温)の(?=(?:うどん|そば|蕎麦|ラーメン|パスタ|麺))/g, "$1")
    // ただし is "but", and there is no だし in it.
    .replace(/(^|[、。,.\s]*)(?:ただし|但し)(?![いくさ書])[、,\s]*/g, (_, lead: string, at: number) => (at || lead ? "、" : ""))
    .replace(/(^|[、。,.\s])(?:なお)[、,\s]*(?=[^\s、。])/g, "$1")
    .replace(/(?:在庫切れ|品切れ|売り?切れ|欠品)(?:中)?(?:になった|になっている|の)(?!ため|ようで|とき|時|で)(?=[^\s、。])/g, "")
    // How it is cut and kept says more about the fish, and is no item: 80g 冷凍 50切れ.
    .replace(/([\d０-９]+)\s*切れ(?![たてずそか\u3400-\u9fff])/g, "$1枚")
    .replace(/(?<=\S)[\s、,]+冷蔵(?=\s*(?:$|[\s、,\d０-９]))/g, "")
    .replace(new RegExp(`(${STYLE})(では?なく|じゃなく)(て)?[、\\s]*(?=(?:${STYLE})(醤油|しょうゆ|味噌|みそ))`, "g"), "$1$4$2$3");
  return goodsIn(said).length ? said : typed;
}
function inTheirWords(typed: string, read: Result): Result {
  /** 常温のうどん, as they wrote it. */
  const back = (name: string) => (typed.includes(name) ? name : name.replace(/(冷凍|常温)(?=\S)/g, (form, _, at: number) => (typed.includes(`${form}の${name.slice(at + form.length).split("・")[0]}`) ? `${form}の` : form)));
  const own = (rows: Found[]) => rows.map((one) => ({ ...one, subject: { ...one.subject, text: typed, ...("as" in one.subject && one.subject.as ? { as: back(one.subject.as) } : {}) } as Subject }));
  // 薄口 stands for 薄口醤油 in 薄口ではなく濃口醤油.
  const off = read.off?.map((name) => (typed.includes(back(name)) ? back(name) : name.match(new RegExp(`^(?:${STYLE})`))?.[0] ?? name));
  return { ...read, found: own(read.found), held: read.held && own(read.held), other: { ...read.other, text: typed } as Subject, ...(off ? { off } : {}) };
}
/** How a food is kept, said with its name: 冷凍うどん, "shelf-stable udon". */
const FORM = /^(?:(?:frozen|fresh|shelf[- ]stable)\s+|(?:冷凍(?!庫)|常温|生)の?)(?=\S)/i;
/** The last of all: nothing the page says was left off is in a card's name, its description or its picture, under any of its names. */
function cleaned(typed: string, read: Result): Result {
  const denied = (read.off ?? []).flatMap((name) => { const kind = name.match(KIND_WORD)?.[0]; return [...goodsIn(name), ...(kind ? [kind] : [])]; });
  // "Udon, not frozen": the line comes both ways, so the words that say so go.
  const how = [...(typed.match(HOW_IT_COMES) ?? []), ...(typed.match(NOT_KEPT_JA) ?? []), ...(read.off ?? []).flatMap((name) => name.match(FORM) ?? name.match(/^(?:(?:冷凍|常温|生)品?|frozen|shelf[- ]stable)$/i) ?? [])].join(" ");
  if (how) {
    const said = [/frozen|冷凍/i, /fresh|生/i, /shelf|常温/i].filter((one) => one.test(how));
    const brief = (rows: Found[]) => rows.map((one) => {
      if (!("line" in one.subject) || !one.line.detail || said.some((word) => word.test(one.line.name.en)) || !said.some((word) => word.test(`${one.line.detail!.en} ${one.line.detail!.ja}`))) return one;
      // With the description gone, the card says what they asked for: うどん（麺類）.
      const asked = [...new Set(asksFor(typed, one.line.id, denied).map((word) => { const form = word.match(FORM)?.[0]; return form && said.some((no) => no.test(form)) ? word.slice(form.length).trim() : word; }))];
      const as = one.subject.as ?? (asked.length && !asked.some((word) => WHOLE_CARD.has(squeeze(word))) ? asked.map((word) => word.replace(/^[a-z]/, (letter) => letter.toUpperCase())).join(isJapanese(asked[0]!) ? "・" : ", ") : undefined);
      return { ...one, subject: { ...one.subject, ...(as ? { as } : {}), brief: true } as Subject };
    });
    read = { ...read, found: brief(read.found), held: read.held && brief(read.held) };
  }
  // プラスチック以外の容器: a line that is that thing by name isn't shown under a shorter one.
  const only = [...denied, ...(read.off ?? []).filter((name) => /^(?:plastic|プラ)/i.test(name)).map(() => "プラスチック")];
  const isThat = (one: Found) => !/[&,]/.test(one.line.name.en) && only.some((word) => says([squeeze(printed(one.line.name.en)), squeeze(printed(one.line.name.ja))], word));
  if (read.found.some(isThat)) {
    const found = read.found.filter((one) => !isThat(one));
    read = found.length ? { ...read, found, rest: true } : { ...read, found, left: true, no: true, off: undefined, exact: false };
  }
  if (!denied.length) return read;
  const clean = (rows: Found[]) => rows.flatMap((one) => {
    const own = "line" in one.subject ? one.subject : undefined;
    if (!own) return [one];
    const asked = own.as?.split(/, |・/) ?? asksFor(typed, one.line.id, denied);
    const [now] = forThem(one, asked, false, denied);
    if (!now || !("line" in now.subject)) return [];
    const made = now.subject;
    // だし昆布 is 昆布 too, so a description that lists 昆布 goes.
    const listed = printed(one.line.detail?.ja ?? "").split(/[・、。]|など/).filter((item) => item.length > 1);
    if (denied.some((no) => listed.some((item) => no.includes(item)))) Object.assign(made, { brief: true });
    return [{ ...now, subject: { ...own, ...made, as: own.as ?? made.as, ...(own.bare || made.bare ? { bare: true } : {}), ...(own.brief || made.brief ? { brief: true } : {}), ...(own.crate || made.crate ? { crate: true } : {}) } as Subject }].map((row) => ("as" in row.subject && row.subject.as === undefined ? { ...row, subject: Object.fromEntries(Object.entries(row.subject).filter(([, value]) => value !== undefined)) as Subject } : row));
  });
  return { ...read, found: clean(read.found), held: read.held && clean(read.held) };
}
/** What they call the goods they want from one line, as they typed it. */
const asksFor = (typed: string, id: GoodsId, denied: readonly string[]) =>
  cover(mend(tokenize(typed))).filter(({ kind, text }) => kind === "product" && !MAKERS.has(text) && linesOf(text).includes(id) && !denied.some((no) => sameThing(text, no))).map(({ tokens }) => typed.slice(tokens[0]!.from, tokens.at(-1)!.to));

/** What stands beside the goods in a plain order, as the kit's own reader spells it: asking, amounts, days, thanks. */
let beside: Set<string> | undefined;
const orderly = () =>
  // One word at a time: all in a row, the kit would read a sentence in them.
  (beside ??= new Set(
    (
      "need needs want wanted wanting send get give bring add order ordering take have like looking for just only still instead but also then so yes yeah ok okay please thanks thank you hi hello hey guys good morning afternoon hafa adai today tomorrow tonight now asap soon friday saturday sunday monday tuesday wednesday thursday fri sat sun mon tue wed thu week month year new next this time til till until by on for from at the of us me we i our my be is are it that those these them too big large small many much lang lng po naman salamat " +
      "case cases cs ctn carton cartons box boxes bag bags pack packs bottle bottles can cans jar jars tub tubs tray trays piece pieces pcs pc ea each dozen kg kilo kilos lb lbs pound pounds oz gal gallon gallons liter liters x qty total one two three four five six seven eight nine ten twelve half couple few some more per"
    )
      .split(" ")
      .flatMap((word) => [...refusals(word).wanted]),
  ));
/** Words that make a no about what is in the food, or about more than the things named. */
const NOT_JUST_ITEMS = /\b(?:allerg\w*|intoleran\w*|contain\w*|ingredients?|made|with|without|w\/|free|less|diet\w*|vegan|vegetarian|halal|kosher|gluten|anything|everything|nothing|any|all|none|both|either|neither|nor|every|flavou?r\w*|inside|sauce)\b/i;
/**
 * A plain order with one clear no, however the no is put: "shoyu but please do not include miso", "we ordered miso by mistake, wanted shoyu".
 * The kit says what was refused. When that is whole items, and nothing is left but other items, amounts, days and courtesy, it is read
 * again as "need shoyu, no miso", so every rule about recipes and shared cards still holds.
 */
function plainNo(message: string, read: Result): Result {
  const typed = message.replace(NEW_YEAR, "until next month");
  if (read.found.length || read.held?.length || read.alcohol || read.topic || !(read.no || read.diet || read.left) || isJapanese(typed) || typed.length > 300 || NOT_JUST_ITEMS.test(typed) || byName(typed)) return read;
  const pieces = cover(mend(tokenize(typed)));
  const goods = pieces.filter(({ kind, text }) => kind === "product" || kind === "other" || ((kind === "left" || kind === "elsewhere") && text.length > 2 && kitFood(text)));
  if (goods.length < 2 || goods.length > 20) return read;
  // Each thing becomes one word the kit can't mistake for anything else.
  const names = goods.map((_, i) => `qq${String.fromCharCode(97 + i)}q`);
  const spans = goods.map(({ tokens }) => [tokens[0]!.from, tokens.at(-1)!.to] as const);
  let [masked, end] = ["", 0];
  for (const [i, [from, to]] of spans.entries()) {
    if (i && /^\s*$/.test(typed.slice(end, from))) return read;
    masked += typed.slice(end, from) + names[i]!;
    end = to;
  }
  masked += typed.slice(end);
  const { refused, wanted } = refusals(masked);
  if (!refused.length || !refused.every((thing) => thing.length === 1 && names.includes(thing[0]!))) return read;
  const no = refused.map(([name]) => names.indexOf(name!));
  const yes = names.flatMap((name, i) => (wanted.has(name) && !no.includes(i) ? [i] : []));
  if (!yes.length || yes.length + new Set(no).size !== names.length || [...wanted].some((word) => !names.includes(word) && !/^x?\d[\d.]*[a-z]{0,3}$/.test(word) && !orderly().has(word))) return read;
  // "No rice, udon": after a no, each thing needs its own sign that it is wanted, or to be joined to one that has it.
  const first = Math.min(...no);
  const signs = /\d|\b(?:need|want\w*|send|get|give|bring|add|order|take|looking|just|only|yes)\b/i;
  let sure = false;
  for (const i of names.keys()) {
    if (no.includes(i)) sure = false;
    else if (i > first) {
      const [lead, tail] = [typed.slice(spans[i - 1]![1], spans[i]![0]), typed.slice(spans[i]![1], spans[i + 1]?.[0])];
      sure = signs.test(lead.split(/[,;\n]/).at(-1)!) || /^[^,;.\n]*(?:\d|\b(?:only|please|pls|plz|yes|then|lang|lng)\b|\s*[✅✔☑])/i.test(tail) || (sure && /^\s*(?:,|&|\+|and|,\s*and)\s*$/i.test(lead));
      if (!sure) return read;
    }
  }
  const word = (i: number) => typed.slice(...spans[i]!);
  if (yes.some((i) => no.some((other) => sameThing(goods[i]!.text, goods[other]!.text)))) return read;
  const many = /\d/.test(masked) ? "2 cs " : "";
  const again = plainOrder(`need ${yes.map((i) => many + word(i)).join(", need ")}, ${[...new Set(no)].map((i) => `no ${word(i)}`).join(", ")}`);
  if (!again?.found.length || again.also || again.held) return read;
  return { ...again, found: again.found.map((one) => ({ ...one, subject: { ...one.subject, text: message } as Subject })), other: { ...again.other, text: message } as Subject };
}

/** "Drinks other than beer", "frozen salmon, not fresh", "seaweed snacks, no wasabi": what they plainly ask for is never said to be left off. */
function stillAsked(typed: string, read: Result): Result {
  // "No wasabi flavor" is a no to the wasabi, and not one more thing in the question.
  const flavor = /^(?:no|not|without)\s+(\S+(?:\s\S+)?)\s+(?:flavou?r(?:ed|s)?|taste)$/i;
  const flavors = (read.also ?? []).flatMap((part) => flavor.exec(part)?.[1] ?? []);
  const also = read.also?.filter((part) => !flavor.test(part));
  // "Shoyu y miso n" says what was left out too.
  if (!read.off && read.found.length && /[a-z] y\b.*[a-z] n\s*$/i.test(typed)) {
    const no = [...new Set(goodsIn(typed))].filter((word) => ruledOut(typed, word) && !read.found.some(({ subject }) => "as" in subject && subject.as?.split(", ").some((name) => sameThing(squeeze(name), word))));
    if (no.length && no.length < goodsIn(typed).length) read = { ...read, off: no };
  }
  const result = flavors.length ? { ...read, also: also!.length ? also : undefined, off: [...(read.off ?? []), ...flavors] } : read;
  if (!result.off) return result;
  const said = typed.normalize("NFKC");
  const other = said.search(/以外の?(?=\S)/);
  const parts = said.split(/[,;、。!！?？\n]+|\.(?=\s|$)|\bbut\b|(?:です|ます)が|ので/i).map((part) => part.trim());
  const nos = parts.map((part) => part.replace(/^(?:やっぱり|やはり|やっぱ)\s*(?=\S+(?:だけ|のみ)$)/, "")).map((part) => refuses(part) || JA_AGAINST.test(part.replace(TASTES, "")));
  const off = result.off.filter((name) => {
    const at = said.toLowerCase().indexOf(name.normalize("NFKC").toLowerCase());
    if (at < 0 || isMaker(name)) return true;
    if (other >= 0 && at > other) return false;
    // "Fish -frozen", "udon + tofu - soba": the dash comes after it.
    if (at === 0 && /^\s*(?:[+＋][^-−－]*\s)?[-−－]\s?(?!0)(?:frozen|fresh|raw|冷凍|生|(?=[^\d\s]))/i.test(said.slice(name.length)) && !/^\s*[-−－]\s*(?:no|none|0|不要|なし)/i.test(said.slice(name.length))) return false;
    const named = (part: string) => part.toLowerCase().includes(name.toLowerCase());
    // "Seaweed snacks": the word only says which snacks.
    if (parts.some((part, i) => !nos[i] && new RegExp(`(?:^|\\s)${name.replace(/[^\p{L}\p{N} ]/gu, ".")} [a-z]`, "iu").test(part) && goodsIn(part.slice(part.toLowerCase().indexOf(name.toLowerCase()) + name.length).trim().split(/\s+/)[0]!).some((word) => DICTIONARY.get(word)?.hits.some(({ id }) => result.found.some((one) => one.line.id === id)))))
      return parts.some((part, i) => nos[i] && named(part));
    // Turned down, and then asked for in another form.
    const last = parts.reduce((now, part, i) => (nos[i] && named(part) ? i : now), -1);
    // お米と袋、やっぱりお米だけ.
    if (parts.length > 1 && parts.some((part, i) => i > last && !nos[i] && i > 0 && named(part) && /(?:だけ|のみ)|\b(?:just|only)\b/i.test(part))) return false;
    return last < 0 || !parts.some((part, i) => i > last && !nos[i] && named(part) && (JA_ASKS.test(part) || /\b(?:need|want|send|please|pls|get|order|take|like|frozen|fresh)\b|冷凍|生/i.test(part)));
  });
  return { ...result, off: off.length ? off : undefined };
}

/** "Marukome no miso" is Marukome's miso, and the kit's net would read a no in it. */
const forGuard = (typed: string) => typed.replace(/([a-z]+) no (?=[a-z])/gi, (whole, name: string) => (MAKERS.has(squeeze(name)) ? `${name} ` : whole));
/**
 * The kit's net, after everything of ours: no card, picture or name that a no in their words covers, one kind at a time.
 * A card with a wanted kind on it too goes by that one. It reads English only; the Japanese is all above.
 */
export function lastCheck(typed: string, result: Result, typing = false): Result {
  if (!(result.found.length || result.held?.length)) return result;
  const said = forGuard(typed);
  if (!refusals(said).refused.length) return result;
  const keep = (rows: Found[]) => rows.flatMap((one) => {
    const own = "line" in one.subject ? one.subject : undefined;
    const no = (text: string) => ruledOut(said, text, typing);
    const kinds = (text?: Pair) => (text ? printed(text.en).split(/,|&|\band\b/).map((kind) => kind.trim()).filter(Boolean) : []);
    const name = own?.bare ? "" : printed(one.line.name.en);
    const names = [...(own?.as?.split(", ") ?? []), ...(own?.bare ? [] : [name, ...kinds(one.line.name)])];
    const small = own?.brief ? [] : kinds(one.line.detail).flatMap((kind) => [kind, `${name} ${kind}`]);
    const drawn = own?.crate ? [] : list(one.line.drawn);
    if (![...names, ...small].some(no)) return [drawn.some(no) ? { ...one, subject: { ...one.subject, crate: true } as Subject } : one];
    const denied = turnedDown(withoutHow(typed));
    const asked = own?.as?.split(", ") ?? cover(mend(tokenize(typed))).filter(({ kind, text }) => kind === "product" && linesOf(text).includes(one.line.id) && !denied.some((other) => sameThing(text, other))).map(({ tokens }) => typed.slice(tokens[0]!.from, tokens.at(-1)!.to));
    const left = asked.filter((word) => !no(word));
    if (!left.length) return [];
    return [{ ...one, subject: { ...one.subject, as: [...new Set(left.map((word) => word.replace(/^[a-z]/, (letter) => letter.toUpperCase())))].join(", "), brief: true, crate: true, ...(own?.bare || [name, ...kinds(one.line.name)].some(no) ? { bare: true } : {}) } as Subject }];
  });
  const [found, held] = [keep(result.found), result.held && keep(result.held)];
  return found.length || held?.length ? { ...result, found, held } : { found: [], other: { topic: "general", text: typed }, no: true, left: true };
}

/** Words that swap one thing for another. "No rush" and "just checking" don't. */
const SWAPS =
  /\b(?:only|just(?! (?:check|wonder|ask|curious|look|a (?:quick )?question|to)\w*)|instead|rather|make (?:that|it|them)|change|switch|swap|actually|sorry|not|no(?! (?:rush|hurry|problem|worries|later|preference))|never ?mind|nvm|scratch|forget|cancel|don['’]?t|skip|drop|remove)\b|だけ|のみ|(?:では|じゃ|で)な[くい]|変更|変えて|代わり|やっぱり|やはり|キャンセル|不要|いりません|要りません|なしで|外して/i;
/** これじゃなくて, やっぱり抹茶にします, 別のものがいいです. A new amount or day isn't another thing. */
const MOVED_JA =
  /(?:これ|それ|こちら|そちら|この(?:商品|品目|品))(?:では|じゃ|で)な(?:く|い)|(?:これ|それ|こちら|この(?:商品|品目|品))は(?:やっぱり|やはり)?(?:いりません|要りません|いらない|不要|結構です|やめ|キャンセル)|気が変わ|(?:やっぱり|やはり|やっぱ(?!り))[、\s]*(?!\s*(?:\d|[一二三四五六七八九十]+(?:ケース|箱|袋|個|本)|今|来|再来|明|午|[月火水木金土日]曜|航空|船|空輸))[^。\n]{1,20}?(?:にします|にして|がいい|が欲しい|がほしい|に変更|のほう|の方)|(?:別|他|ほか|違う)の?(?:もの|商品|品目|品|やつ)(?:に|が|を|で)|(?:選び|押し|品目を?)間違え|間違えて(?:選|押)/;
/** With one line attached, they went on to write that they want another: "make that 2 cases of rice only". */
export function movedOn(id: GoodsId, text: string, as?: string): boolean {
  prepare();
  const names = as?.split(/, |・/) ?? [printed(line(id).name.en)];
  if (names.every((name) => ruledOut(text, name))) return true;
  // "Something else instead", "not this one", やっぱり別のものにします. "Change it to 5 cases" and "udon instead", with noodles attached, are still about it.
  const own = goodsIn(text).some((word) => (as ? names.some((name) => goodsIn(name).some((other) => sameThing(word, other))) : DICTIONARY.get(word)?.hits.some((hit) => hit.id === id)));
  const words = text.replace(/\bchange (?:it|that|this) to \d+/gi, " ");
  if (!own && (names.every((name) => turnsAway(words, name)) || MOVED_JA.test(text.normalize("NFKC")))) return true;
  if (!SWAPS.test(text)) return false;
  const others = goodsIn(text).filter((word) => !DICTIONARY.get(word)?.hits.some((hit) => hit.id === id));
  return others.length > 0 && !search(text).found.some((one) => one.line.id === id);
}

/** Frozen, fresh and plastic are said of a whole list, and these are the lines whose cards say it. */
const KINDS: [RegExp, GoodsId[]][] = [
  [/^(?:frozen|冷凍)/i, ["frozen-fish", "frozen-foods", "noodles"]],
  [/^(?:fresh|raw|生鮮|生)/i, ["fish", "produce"]],
  [/^(?:plastic|プラスチック|プラ)/i, ["foodpack"]],
];
const KIND_LIST =
  /^\s*(?:(?<no>no|non|not|nothing)[\s-]+(?<a>frozen|fresh|raw|plastic)(?:\s+(?:stuff|items?|ones?|food|goods|products?))?|(?:only\s+(?<b>frozen|fresh|raw|plastic)|(?<c>frozen|fresh|raw|plastic)(?:\s+(?:stuff|items?|ones?|food|goods|products?))?\s+only)|(?<d>冷凍|生鮮|生|プラスチック|プラ)(?:品|製|製品|もの)?(?:は|の)?(?:(?<not>以外|なし|無し|不可|抜き|不要|はなし|はいりません)|のみ|だけ))\s*[:：]\s*(?<list>.+)$/is;
/** A greeting in front changes nothing about what follows. */
const HELLO = /^\s*(?:(?:hi|hello|hey|yo|hafa adai|(?:good )?(?:morning|afternoon|evening)|please|pls|plz|thanks?|thank you|thx|tnx)(?:\s+(?:there|guys|team|all(?=\s*[,.!])))?(?:[\s,.!]+|$)|(?:すみません|すいません|こんにちは|お願いします|(?:いつも)?(?:大変)?お世話になっております|(?:いつも)?ありがとうございます)[\s、。！!]*)+/i;
/** "No frozen: tuna, rice, edamame", "frozen only: tuna, rice": the no, or the only, is about every line. */
function byKind(typed: string): Result | null {
  const said = KIND_LIST.exec(typed.replace(HELLO, ""))?.groups;
  if (!said || !goodsIn(said.list!).length || refuses(said.list!)) return null;
  const lines = KINDS.find(([kind]) => kind.test((said.a ?? said.b ?? said.c ?? said.d)!))![1];
  const never = Boolean(said.no ?? said.not);
  const read = wholeMessage(said.list!);
  const keep = (rows: Found[]) => rows.filter(({ line: { id } }) => lines.includes(id) !== never).map((one) => ({ ...one, subject: { ...one.subject, text: typed } as Subject }));
  const [found, held] = [keep(read.found), read.held && keep(read.held)];
  const rows = found.length ? found : (held ?? []);
  const other: Subject = { ...read.other, text: typed } as Subject;
  if (!rows.length) return { found: [], other, diet: true, no: true, left: true };
  // Each thing with no line of that kind is still in their question, and the page says so.
  const missing = goodsIn(said.list!).filter((word) => !DICTIONARY.get(word)!.hits.some(({ id }) => rows.some(({ line }) => line.id === id)));
  const also = [...(read.also ?? []), ...cover(mend(tokenize(said.list!))).filter(({ text }) => missing.includes(text)).map(({ tokens }) => said.list!.slice(tokens[0]!.from, tokens.at(-1)!.to))];
  return { ...read, found, held: found.length ? undefined : held, other, no: true, also: also.length ? also : undefined };
}

/** 田中 after a dash or in brackets is who wrote it. */
const SURNAME = "(?:田中|佐藤|鈴木|高橋|伊藤|渡辺|渡邊|山本|中村|小林|加藤|吉田|山田|佐々木|山口|松本|井上|木村|斎藤|斉藤|清水|山崎|池田|橋本|阿部|石川|山下|中島|石井|小川|前田|岡田|長谷川|藤田|後藤|近藤|村上|遠藤|青木|坂本|福田|太田|西村|藤井|金子|岡本|藤原|三浦|中川|中野|原田|松田|竹内|上田|和田|森田|石田|上野|宮崎|酒井|工藤|横山|宮本|内田|高木|安藤|島田|谷口|大野|丸山|今井|高田|藤本|武田|村田|上原|比嘉|金城|大城|宮城)";
const SIGNED_JA = new RegExp(`(?:[\\s、。]*[-–—－]\\s*|[\\s。]+)${SURNAME}(?:より|です|と申します)?[\\s。]*$|\\s*[（(]${SURNAME}(?:\\s*[@＠]\\s*[^）)]{1,20})?[）)]\\s*$`);
/** The kit reads "- Joe". These sign for a Japanese kitchen. */
const SIGNED_NAME =
  /(?<=[\p{L}\d.!,)]\s*)\s*[-–—~]+\s*(?:Kenji|Hiroshi|Hiro|Takeshi|Yuki|Yoko|Keiko|Akira|Kenta|Yuji|Koji|Satoshi|Naoki|Ryo|Yumi|Emi|Mika|Naomi|Ayumi|Kaori|Tomoko|Makoto|Shinji|Daisuke|Masa|Kazu|Tanaka|Suzuki|Sato|Yamamoto|Watanabe|Ito|Nakamura|Kobayashi|Shimizu)(?:\s+\p{Lu}[\p{L}'’]*)?[\s.!]*$/u;
/** "Deliver to 123 Marine Corps Dr", "145 Chalan San Antonio": where it goes. */
const ADDRESS =
  /[\s,;.]*\b(?:and\s+)?(?:(?:please\s+)?(?:deliver(?:ed|y)?|ship(?:ped)?|send|sent|bring|drop(?:ped)?(?:\s+off)?)\s+(?:(?:it|them|this|everything|all)\s+)?)?(?:to|at)\s+\d{1,5}[a-z]?(?:-[a-z])?\s+(?:(?:chalan|calle)(?:\s+[a-z]+){1,3}|(?:[a-z.]+\s+){1,4}?(?:st|street|ave|avenue|rd|road|dr|drive|blvd|boulevard|hwy|highway|ln|lane|ct|court|route|rte)\b)\.?(?:[\s,]+(?:tamuning|tumon|hag[aå]t[nñ]a|agana|harmon|dededo|yigo|mangilao|barrigada|sinajana|agat|piti|asan|yona|chalan pago|guam|gu)\b)*(?:\s+969\d\d)?/i;
/** Things a kitchen or a shop orders that no line of ours is. "Udon, no durian" still wants the udon. */
const NOT_OURS = new Set(
  list("durian, kimchi, キムチ, spam, hot dog, hotdog, burger, pizza, taco, fries, cereal, bread, bun, bagel, donut, pancake, waffle, ketchup, mustard, salsa, jam, honey, syrup, lumpia, adobo, pancit, kelaguen, tortilla, napkin, straw, foil, glove, mask, battery, ice cream, cheese, lettuce, tomato, sausage, bacon, potato chips, soda, coke, ポテト, フライドポテト, ドリアン, スパム, ホットドッグ, ハンバーガー, ピザ, パン, ケチャップ, ストロー, 手袋, マスク, 電池").map(squeeze),
);
/** "Rice, no bueno" turns down the rice itself. */
const NOT_A_THING =
  /^(?:good|bueno|way|longer|more|mas|gracias|quiero|thanks?|need|want|use|sales?|sellers?|demand|luck|go|room|space|takers?|interest|buyers?|customers?|guests?|one|body|time|money|budget|reason|point|chance|can do|dice|deal|stock|this|that|these|those|it|them|for|sir|maam|bro|man|dude|comment|clue|idea|doubt|joy|fun|love|likey?|win|help|hope|future|place|call|business|market|movement|bites?|cigar|bien|gusta|sirve|vale|never|please|pls|plastic|paper|wood|wooden|metal|glass|ice|bones?|styrofoam|foam|soup|skin|heads?|shells?|tails?|seeds?|sauce|lids?|bags?|box(?:es)?)\b/i;
/** What can have one of the others in it. "Gyoza, no shrimp" may be about the gyoza, so nobody here answers it. */
const PREPARED = new Set<GoodsId>(["soy", "noodles", "tofu", "seaweed", "frozen-foods", "seasonings", "drinks", "snacks"]);
const GOES_IN = new Set<GoodsId>(["fish", "produce", "soy", "tofu", "seaweed", "seasonings", "frozen-fish"]);
const GOES_IN_FEW = new Set<GoodsId>(["soy", "seasonings", "drinks", "snacks"]);
const linesOf = (word: string) => DICTIONARY.get(word)!.hits.map(({ id }) => id);
function mayHold(a: string, b: string): boolean {
  return linesOf(a).some((id) => PREPARED.has(id) && linesOf(b).some((other) => GOES_IN.has(other) || (GOES_IN_FEW.has(id) && other === "rice")));
}
interface Tidied {
  text: string;
  /** Goods of ours left off the order. No row may show them. */
  gone: readonly string[];
  off?: string;
  also?: string;
  /** A word we don't know was left off, so the rest waits for "Show what we matched". */
  doubt?: boolean;
}
const LEFT_ONE =
  /[\s,;]*(?<open>[(（]\s*)?(?:\b(?:and|but)\s+)?(?<![\w'’])(?<how>no|not|without|w\/o|w\/out)\s+(?:(?:the|any)\s+)?(?<what>[a-z][a-z'’ -]{1,30}?)\s*(?:(?<close>[)）])|(?=\s*(?:$|[.;!\n]|(?:,\s*|\s+)(?:please|pls|plz|thanks?|thank you|thx|tnx|ty|asap)\b|,?\s*(?:(?:and|plus|&|also)\s+)?\d)))/i;
const LEFT_ONE_JA = /(?<=[、,。\n])\s*(?<what>[^\s、,。\n\d]{1,12}?)(?:は|も)?(?:なし|無し|抜き|不要|いりません|要りません|いらない)(?:です|で)?(?:お願いします|おねがいします)?(?=\s*(?:$|[。、,\n]))/;
/**
 * "2 cs udon, no rice, and 2 cs tofu", "5 cs salmon (NOT rice)", "udon, no durian": one line of an order left off it.
 * It comes out of the text, and is named as left off. Anything that may be about what is in the food stays where it is.
 */
function oneLeftOff(typed: string): Tidied | null {
  const japanese = isJapanese(typed);
  const found = (japanese ? LEFT_ONE_JA : LEFT_ONE).exec(typed);
  const { what, how = "", open, close } = found?.groups ?? {};
  if (!found || !what || Boolean(open) !== Boolean(close) || PERSON.test(typed)) return null;
  const [before, after] = [typed.slice(0, found.index), typed.slice(found.index + found[0].length)];
  const wanted = goodsIn(before);
  const counted = /\d/.test(before);
  // "Maguro no sashimi" is one thing.
  if (/^no$/i.test(how) && !counted && !/[,;(（]|\bbut\b/i.test(found[0])) return null;
  const rest = `${/^not$/i.test(how) ? before.replace(/^\s*sorry\b[\s,]*/i, "") : before}${/^\s*[,、]/.test(after) || !after.trim() ? "" : japanese ? "" : ", "}${after}`.replace(/、\s*、/g, "、");
  if (!wanted.length || refuses(rest) || !refuses(found[0]) || byName(typed)) return null;
  const pieces = cover(mend(tokenize(what)));
  // "But not spicy": no card says how it tastes.
  if (/^not$/i.test(how) && /^(?:(?:too|so|very|that|super)\s+)?(?:spicy|hot|sweet|sour|thick|thin|big|small|mild|sticky|chewy|greasy|oily|bitter|strong)$/i.test(what)) return { text: rest, gone: [], also: `${how} ${what}` };
  // "Ramen, no Hikari": no card says who made it, so only they can answer that. Neither does an unknown name with a capital, further down.
  if (pieces.some(({ text }) => MAKERS.has(text) || NAMED.has(text)) || BRANDS_JA.test(what)) return null;
  const goods = goodsIn(what);
  const between = counted && /^\s*[,、]?\s*(?:(?:and|plus|&|also)\s+)?(?:\d|[^\s、,。]+\d)/i.test(after);
  if (goods.length) {
    if (!pieces.every(({ kind }) => kind === "product" || kind === "filler") || goods.some((word) => goodsIn(rest).some((other) => sameThing(word, other) || linesOf(other).some((id) => linesOf(word).includes(id))))) return null;
    // Sesame is a seasoning here, and an allergy somewhere else.
    if (/^(?:sesame|soy|soya|egg|wheat|nuts?|peanuts?|shellfish|seafood)s?$/i.test(what) && !between) return null;
    // "Noodles without gyoza" is about what is in the noodles.
    if (!between && /^w/i.test(how) && goods.some(isFood) && goodsIn(rest).some((word) => linesOf(word).some((id) => PREPARED.has(id)))) return null;
    const choice = counted && /^not$/i.test(how);
    if (!(between || choice || (!japanese && !goodsIn(rest).some((word) => goods.some((no) => mayHold(word, no)))))) return null;
    return { text: rest, gone: goods, off: what };
  }
  const named = squeeze(what);
  const one = named.replace(/s$/, "");
  // Named again in the rest, "chili and household goods, no chili", or in one of our drawings: the reader below knows more about it.
  if (squeeze(rest).includes(one) || LINES.some((card) => draws(card, [what.toLowerCase(), one]))) return null;
  // An allergen, a diet or a meat is for the shared reader, whatever it stands beside.
  if (FOODS.has(named) || FOODS.has(one) || askedToLeaveOut(found[0]) !== null || contents(what)) return null;
  if (NOT_OURS.has(named) || NOT_OURS.has(one)) return { text: rest, gone: [], off: what };
  if (/\p{Lu}/u.test(what) && /\p{Ll}/u.test(typed)) return null;
  if (japanese || !/^no$/i.test(how) || !pieces.every(({ kind }) => ["left", "filler", "light"].includes(kind)) || !pieces.some(({ kind }) => kind === "left") || NOT_A_THING.test(what)) return null;
  return { text: rest, gone: [], off: what, doubt: !counted };
}

const NONE_HERE =
  /(^|[.!?\n]\s*)(?:(?:hi|hey|hello|so|and|but),?\s+)?(?:(?:why|how come)(?:['’]?s)?\s+(?:(?:is|are)\s+)?(?:there(?:['’]?s| is| are)?\s+|(?:do |don['’]?t )?(?:you|u)(?: guys)?(?: (?:have|got|carry|sell))?\s+)?(?:no|any)\s+([a-z][a-z' -]*?)(?=\s*(?:$|[.!?\n]))[.!?]*|(?:(?:you|u)(?: guys)?|there(?:['’]?s| is| are)|(?:is|are) there|(?:do )?(?:you|u) have)\s+(?:(?:have|got|carry|sell)\s+)?no\s+(?:more\s+)?([a-z][a-z' -]*?)\s*\?+|(?:(?:you|u)(?: guys)?\s+)(?:do not|don['’]?t) (?:have|carry|sell)\s+(?:any\s+)?([a-z][a-z' -]*?)\s*\?+)/gi;
const NONE_HERE_JA =
  /(^|[。！!？?\n]\s*)(?:もう\s*)?(?:(?:なぜ|何故|なんで|どうして)\s*([^\s、。？?]{1,12}?)(?:が|は)(?:ない|無い|ありません|ないん|ないの)(?:の|ん)?(?:です)?か?|([^\s、。？?]{1,12}?)(?:が|は)(?:(?:ない|無い)(?:の|ん)(?:です)?か?(?=\s*[？?。]|\s*$)|(?:ない|無い|ありません|ない)の?は(?:なぜ|何故|なんで|どうして)(?:です)?か?|ありませんか))[？?。]*/g;

/** "Soba - 2, udon - 0", そば2、うどん0: a count beside each. The dash isn't a no, and a nought is. */
function counted(text: string): string {
  const parts = text.replace(/[\s.。]+$/, "").split(/\s*[,;、\n]\s*/);
  const read = parts.map((part) => /^(?<name>[^\d,:=–—-]*[^\s\d,:=–—-])\s*(?<mark>[-–—:：=＝x×]?)\s*(?<many>\d+)\s*(?<unit>[a-z]{0,7}|ケース|箱|袋|個|本|枚|パック)$/i.exec(part.normalize("NFKC"))?.groups);
  if (parts.length < 2 || !read.every((one) => one && goodsIn(one.name!).length > 0 && !refuses(one.name!)) || !read.some((one) => Number(one!.many) === 0 || /[-–—]/.test(one!.mark!))) return text;
  return read.map((one) => (Number(one!.many) === 0 ? (isJapanese(one!.name!) ? `${one!.name}は今回不要` : `no ${one!.name} this time`) : isJapanese(one!.name!) ? `${one!.name}${one!.many}${one!.unit}` : `${one!.many} ${one!.unit} ${one!.name}`)).join(isJapanese(text) ? "、" : ", ");
}

/** The new year is when, and not the decorations. */
const NEW_YEAR = /\b(?:un)?till?\s+(?:after\s+)?(?:the\s+)?new year(?:['’]?s)?\b/gi;
/** 200室分, 1週間分, 1か月分, 2店舗分: how much, so it reads as a plain amount. */
const forAsLong = (text: string) =>
  text.replace(/(?:約|およそ)?(?:[\d０-９]+(?:[.,．][\d０-９]+)?|[一二三四五六七八九十百]+|半|数)\s*(?:[かヶヵカケ箇]月|月|週間?|日|年|室|部屋|客室|食|店舗|店|支店|軒|名様?|人|回|泊|卓|席|便|ケース|箱|袋|個|本|セット)\s*分(?!け|か)/g, "1個");
/** Kinds that Japanese order lists write after the thing: 醤油 薄口, 味噌 白, 豆腐 絹, キッコーマン 濃口. */
const AFTER: [RegExp, RegExp, string][] = [
  [/醤油|しょうゆ|しょう油|正油|(?:キッコーマン|ヤマサ|ヒゲタ|ヒガシマル)(?!の)/, /濃口|こいくち|薄口|淡口|うすくち|刺身|甘口|白|たまり/, "醤油"],
  [/(?:味噌|みそ)(?!汁)|マルコメ|ひかり味噌|ハナマルキ/, /白|赤|合わせ|あわせ|麦|米|八丁|西京/, "味噌"],
  [/豆腐|とうふ/, /絹ごし|絹|きぬ|木綿|もめん|焼き/, "豆腐"],
];
const KIND_NAMES: Record<string, string> = { こいくち: "濃口", うすくち: "薄口", 淡口: "薄口", あわせ: "合わせ", 絹ごし: "絹", きぬ: "絹", もめん: "木綿" };
const kindAfter = (text: string) => AFTER.reduce((now, [thing, kinds, name]) => {
  const named = (kind: string) => (kind === "たまり" ? "たまり" : `${KIND_NAMES[kind] ?? kind}${name}`);
  const read = now.replace(new RegExp(`(?<![^\\s、。,・\\n])(${thing.source})[\\s\u3000・:：]+((?:${kinds.source})(?:[\\s・/、と]+(?:${kinds.source}))*)(?=$|[\\s、。,\\d０-９(（xX×をもと])`, "g"), (_, _one: string, many: string) => (many.match(new RegExp(kinds.source, "g")) ?? []).map(named).join("、"));
  // 醤油 薄口、濃口は不要: the second one is soy sauce too.
  return read === now ? now : read.replace(new RegExp(`(?<=[、,\\s])(${kinds.source})(?=は|も|だけ|のみ|[、。,\\s]|$)`, "g"), named);
}, text);

/** "No miso, our customers hate it, 2 cs udon": why isn't part of the order. An allergy, or what someone can't eat, is. */
const REASON = /[\s,]*(?<![a-z])(?:because|cuz|coz|bc)(?![a-z])[^,.;\n]*|,\s*(?:(?:our|the|my|all)\s+)*(?:customers?|guests?|people|folks|kids|staff|boss|chef|everyone|everybody|nobody|no one|they|we|i)\s+(?:(?:really|just|all|still|already)\s+)*(?:hates?|dislikes?|(?:do not|don['’]?t|does not|doesn['’]?t|never)\s+(?:like|want|buy|order|need)|buys?|(?:have|has|got)\s+(?:plenty|enough|tons|lots|too (?:much|many)))(?:\s+(?:of\s+)?(?:it|them|that|those|this))?(?=\s*(?:[,.;\n]|$))/gi;
const withoutReasons = (typed: string) => {
  const rest = typed.replace(REASON, (said) => (goodsIn(said).length || /allerg|intoler|sick|can['’]?t|cannot|\beat|relig|halal|diet|health|doctor|rash|react|vegan|vegetarian/i.test(said) ? said : ""));
  // "No hoagie rolls, 2 cs udon": the rest of the order stands. Said last, the reader for one thing left off knows it.
  return rest.replace(/^\s*((?:no|skip(?: the)?|we don['’]?t need|don['’]?t need)\s+([a-z][a-z' -]{2,30}?))\s*[,;.]\s*((?=[^\n]*\d)[^\n]+?)[\s.]*$/i, (whole, no: string, what: string, next: string) => (!goodsIn(what).length && goodsIn(next).length && !refuses(next) && refuses(no) && askedToLeaveOut(no) === null ? `${next}, no ${what}` : whole));
};
/** "Rice x noodles ok", "rice: x / nori: 3 cases", "rice y nori n": a mark beside each thing, and nothing else. */
const TICKS = /\s*([a-z][a-z ]*?)\s*[:=–—-]?\s*(?:(?<![a-z])(?<no>x|n|✗|❌)|(?<![a-z])(?<yes>ok|okay|y|yes|yep|✓|✅)|(?<many>\d+(?:\s*(?:cs|cases?|bx|box(?:es)?|bags?|packs?|pcs?|lbs?|kgs?|bottles?|cans?))?))(?:[\s,;/|]+|$)/iy;
function ticks(typed: string): string {
  const read: { name: string; no: boolean; many: string }[] = [];
  TICKS.lastIndex = 0;
  let end = 0;
  for (let one = TICKS.exec(typed); one; one = end < typed.length ? TICKS.exec(typed) : null) {
    if (!goodsIn(one[1]!).length || refuses(one[1]!)) return typed;
    read.push({ name: one[1]!, no: one.groups!.no !== undefined, many: one.groups!.many ?? "" });
    end = TICKS.lastIndex;
  }
  if (end < typed.length || read.length < 2 || !read.some(({ no }) => no) || read.every(({ no }) => no)) return typed;
  return read.map(({ name, no, many }) => (no ? `no ${name} this time` : `need ${many ? `${many} ` : ""}${name}`)).join(", ");
}

/** The parts of an order that aren't about the goods, and a few ways of writing one, put plainly. What is sent is still what they typed. */
function settled(typed: string): string {
  if (byName(typed)) return typed;
  const drop = (text: string, tail: string) => {
    const rest = text.slice(0, text.length - tail.length);
    const name = tail.match(/[\p{L}'’]+/u)?.[0] ?? "";
    return tail && goodsIn(rest).length && !goodsIn(name).length && !DICTIONARY.has(squeeze(name)) ? rest : text;
  };
  typed = forAsLong(typed).replace(NEW_YEAR, "until next month");
  typed = typed.replace(/(味噌|みそ)\s*[（(]\s*([白赤]|合わせ|米|麦|八丁|西京)(?:味噌|みそ)?\s*[）)]/g, "$2$1").replace(/(醤油|しょうゆ)\s*[（(]\s*(濃口|薄口|こいくち|うすくち)\s*[）)]/g, "$2$1");
  typed = kindAfter(typed);
  typed = withoutReasons(ticks(typed))
    // お米ありませんか asks for it. 厨房機器一式 is the whole line. 樽, 帖 and 俵 are how much.
    .replace(/^(\s*[^\s、。はがを]{1,14}?)(?:って|は|が)?(?:(?:売って|扱って|置いて)(?:い)?ません|(?:あり|ござい)ません|ない(?:です)?)(?:でしょう)?か(?:ね)?[\s?？。]*$/, (whole, one: string) => (goodsIn(one).length ? `${one}はありますか` : whole))
    .replace(/([^\s、。]{1,14}?)(?:の|を)?(?:一式|一揃い|ひと揃い|一通り)/g, (whole, one: string) => (goodsIn(one).length ? one : whole))
    .replace(/([\d０-９]+|[一二三四五六七八九十]+)\s*(?:樽|帖|俵|台|函)(?![\u3400-\u9fff])/g, "$1箱")
    .replace(/(?:(?:タモン|タムニング|デデド|ハガニア|アガニア|ハーモン|サイパン|グアム)の)?新(?:しい)?(?:店舗?|支店)用に/g, "新しい店用に")
    .replace(/\bveggies\b/gi, "vegetables")
    // "Udon no frozen", うどん、冷凍は不要.
    .replace(/^\s*([a-z][a-z ]*?),? no (frozen|fresh)(?=(?:\s+(?:please|pls|thanks))?[\s.!]*$)/i, (whole, one: string, how: string) => (goodsIn(one).length ? `${one} not ${how}` : whole))
    .replace(/^\s*([^\s、。]{1,14})[、,\s]\s*(冷凍|生)(?:は)?(?:不要|なし|以外)(?:です|で)?[。\s]*$/, (whole, one: string, how: string) => (goodsIn(one).length ? `${how}ではない${one}` : whole))
    .replace(/\s+(?:in|with|on)\s+(?:the\s+|their\s+)?(?:pods?|shells?)\b|[\s,]+(?:shells?|pods?)[\s-]on\b/gi, "")
    // 間違えて味噌を注文しました、欲しいのは醤油です.
    .replace(/間違(?:え|っ)て\s*([^\s、。]{1,14}?)を(?:注文|発注|購入|お願い)?(?:して(?:しまい)?|し|頼み|頼んで(?:しまい)?|頼ん|買い|買って(?:しまい)?)?(?:ました|まし|だ|た)(?:ので|が|から)?[、。\s]*/g, (whole, one: string) => (goodsIn(one).length ? `${one}は今回不要、` : whole))
    .replace(/(?:本当に)?(?:欲しい|ほしい|必要な|頼みたい|正しい)の(?:は|が)\s*([^\s、。]{1,14}?)(?:です|でした|だけです)(?=[。.!！\s]*$)/g, (whole, one: string) => (goodsIn(one).length ? `${one}をお願いします` : whole))
    // 味噌は年明けまで保留, 味噌は他の業者から入るので, 味噌は合わないので, そばは探していません.
    .replace(/([^\s、。がはも]{1,14})は(?:(?:年明け|正月明け|来年|年末|月末|来月|来週|当面|しばらく)(?:まで|の間)?は?(?:保留|ストップ|見合わせ|待って|止めて)(?:で|に|し(?:て|ます))?(?:ください|下さい|おいてください|お願いします)?(?:です)?|(?:他|ほか|別)の(?:業者|会社|店|お店|仕入れ?先|ところ|所)(?:さん)?(?:から|で|が)(?:入る|入ります|来る|来ます|届く|届きます|買う|買います|買って(?:い)?(?:る|ます)|仕入れて(?:い)?(?:る|ます)|持って(?:来る|きます|くる|来ます))|(?:うちに(?:は)?|口に|お客(?:様|さん)に)?合(?:わない|いません|いませんでした|わなかった)|探して(?:い)?(?:ません|ない))(?:ので|から|ため)?(?:[、。\s]+|$)?/g, (whole, one: string) => (goodsIn(one).length ? `${one}は今回不要、` : whole))
    // 味噌2ケース、やっぱり取り消して醤油3ケース.
    .replace(/^\s*([^\s、。\d０-９]{1,14}?)(?:を)?[\d０-９]+(?:ケース|箱|袋|個|本|枚|パック|丁)?[、。\s]*(?:やっぱり|やはり|すみません)?[、\s]*(?:取り?消し|キャンセル)(?:て|で|して)?[、\s]*(?=\S)/, (whole, one: string) => (goodsIn(one).length === 1 ? `${one}は今回不要、` : whole))
    // 醤油が切れました: they have run out, so they want it.
    .replace(/^\s*([^\s、。]{1,14}?)(?:が|は|も)(?:もう|全部)?(?:切れ(?:た|ました|そう|かけ|て(?:い)?(?:る|ます)|てしまいました)|なくなり(?:ました|そう)|なくなった|無くなりました)(?:です|でした)?[。.!！\s]*$/, (whole, one: string) => (goodsIn(one).length ? `${one}をお願いします` : whole))
    // うどんはいるが、そばは不要.
    .replace(/([^\s、。がはも]{1,14})は(?:いる|要る|いります|要ります|必要(?:です|だ)?|欲しい(?:です)?|ほしい(?:です)?)(?:けれども?|けど|が)[、,\s]*(?=\S)/g, (whole, one: string) => (goodsIn(one).length ? `${one}をお願いします、` : whole))
    // 味噌はまだあるので醤油だけください.
    .replace(/([^\s、。がはも]{1,14})(?:は|が)(?:まだ|もう)?(?:たくさん|十分)?(?:在庫が)?(?:ある|あります|残っている|残っています|足りている|足りています)(?:ので|から|ため)[、,\s]*(?=[^\s、。]+(?:だけ|のみ|を))/g, (whole, one: string) => (goodsIn(one).length ? `${one}は不要、` : whole))
    // "Drop the udon to 5 cases" is a new amount.
    .replace(/\b(?:drop|cut|reduce|lower|bring|bump|change)\s+(?:down\s+)?(?:the\s+|our\s+)?([a-z][a-z' ]*?)\s+(?:order\s+)?(?:down\s+|up\s+)?(?:from\s+\d+\s+)?to\s+((?!0\b)\d+(?:\s*(?:cs|cases?|bx|box(?:es)?|bags?|packs?|pcs?|lbs?|kgs?|bottles?|cans?))?)(?![a-z\d])/gi, (whole, one: string, many: string) => (goodsIn(one).length ? `${many} ${one}` : whole))
    // "No fewer than six per pack" is how many.
    .replace(/[\s,]*\b(?:no|not) (?:fewer|less|more|under|over) (?:than )?(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|a dozen)\b(?: (?:cs|cases?|box(?:es)?|bags?|packs?|pcs?|pieces?|bottles?|units?))?(?: (?:per|to a|in a|each|a) ?(?:cs|case|box|bag|pack|order|week|month)?)?/gi, "")
    // "Miso no good last time, need nori".
    .replace(/(^|[,;.\n]\s*)(?:the\s+|your\s+)?([a-z]+(?: [a-z]+)?)\s+(?:(?:is|are|was|were)\s+)?(?:no|not|wasn['’]?t|weren['’]?t|isn['’]?t|aren['’]?t)(?: (?:so|very|that|too))? (?:good|great)(?:\s+(?:last (?:time|week|month|order)|this (?:time|week)|at all|anymore))?(?=\s*[,;.])/gi, (whole, lead: string, one: string) => (goodsIn(one).length ? `${lead}no ${one} this time` : whole))
    // "0 miso, 3 shoyu".
    .replace(/(^|[\s,;])(?:(?:qty|quantity)\s*)?0\s+(?:(?:cs|cases?|box(?:es)?|bags?|packs?)\s+)?(?:of\s+)?([a-z]+(?: [a-z]+)?)\s*,?(?=\s+\d|\s*$)/gi, (whole, lead: string, one: string, at: number, all: string) => (goodsIn(one).length && /[1-9]/.test(all) ? `${lead.trim() || !at ? lead : ", "}no ${one} this time, ` : whole))
    // "Hand soap we're good".
    .replace(/(^|[,;.\n]\s*)(?!(?:send|need|want|just|only|add|get|then|and)\b)((?:the\s+)?[a-z]+(?: [a-z]+)?),?\s+(?:(?:we|i)(?:['’]?(?:re|m)|\s+are|\s+am)\s+)(?:all\s+)?(?:good|set|covered|fine|ok|okay)(?=\s*(?:[,;.!]|$))/gi, (whole, lead: string, one: string) => (goodsIn(one).length ? `${lead}no ${one} this time` : whole))
    // "Dont want ramen want udon".
    .replace(/\b((?:(?:we|i)\s+)?(?:do not|don['’]?t)\s+(?:want|need)\s+(?:any\s+|the\s+)?([a-z]+(?: [a-z]+){0,3}?))\s+((?:(?:we|i)\s+)?(?:want|need|just|only|send)\s+)(?=[a-z\d])/gi, (whole, no: string, one: string, yes: string) => (goodsIn(one).length ? `${no}, ${yes}` : whole))
    // "Don't need rice this week but we need udon".
    .replace(/\s+but\s+(?=(?:we|i)(?:['’]?d| do| would| will|['’]?ll)?\s+(?:still\s+|really\s+|also\s+)?(?:need|want|like|take)\b)/gi, (said, at: number, all: string) => (/\b(?:no|not|don['’]?t|skip|cancel)\b/i.test(all.slice(0, at)) ? ", " : said))
    // "Not nori, kombu": the one and not the other. "No nori, kombu" may turn down both.
    .replace(/^\s*not\s+(?:the\s+)?([a-z]+(?: [a-z]+)?),\s*(?:the\s+|but\s+)?([a-z]+(?: [a-z]+)?)[\s.!]*$/i, (whole, no: string, one: string) => (goodsIn(no).length && goodsIn(one).length ? `no ${no}, need ${one}` : whole));
  typed = typed.replace(/^\s*no (?:problem|worries|rush|hurry|prob)\b(?! if\b)[\s,.!;-]*(?=\S)/i, "").replace(/(?:は|を)(?:抜か|外さ|除か|やめ|キャンセルし)ないで(?:ください|下さい)?/g, "をお願いします").replace(/パスし(?:ます|て(?:ください|下さい)?|たいです)/g, "不要");
  let text = drop(typed, signature(typed) || (SIGNED_NAME.exec(typed)?.[0] ?? ""));
  if (isJapanese(text)) text = drop(text, SIGNED_JA.exec(text)?.[0] ?? "");
  text = text.replace(ADDRESS, (said) => (goodsIn(said).length ? said : ""));
  // "PO#4471 udon 10".
  text = text.replace(/^\s*(?:p\.?\s?o\.?|purchase order|order|invoice)\s*#?\s*\d{3,}[\s:,]+(?=\S)/i, "");
  text = text
    .replace(/(?:\b(?:qty|qnty|quantity)\b|数量)\s*[.:：=]?\s*(?=\d)/gi, (said) => (isJapanese(said) ? "×" : "x"))
    .replace(/(?<=\d)\s*[（(](?:特?大|中|小)[)）]/g, "").replace(/[（(](?:ペットボトル|PET|ボトル|缶|瓶|チューブ)[)）]/gi, "")
    .replace(/\byou guys\b/gi, "you").replace(/\bsend over\b/gi, "send").replace(/\ba couple(?: of)?(?= (?:cases?|cs|box(?:es)?|bags?|packs?)\b)/gi, "2").replace(/\b(tomorrow|this|today) (?:morning|afternoon|evening)\b/gi, "$1")
    // "Rice x3 trays x2", "candy 2 trays 1": trays are ours too, and not how the rice is packed.
    .replace(/(\bx\s?\d+)\s+(?=(?:trays?|containers?|bowls?)\s+x\s?\d)/gi, "$1, ").replace(/(?<=[a-z]\s+)(\d+)\s+(?=(?:trays?|containers?|bowls?)\s+\d+\s*(?:$|[a-z]))/gi, "$1, ");
  // "Besides rice we also need udon", "rice if you have it, if not udon", "udon if no soba": both are asked for.
  const both = (lead: string, next: string) => goodsIn(lead).length > 0 && goodsIn(next.split(/[.;!\n。]/)[0]!).length > 0;
  text = text
    .replace(/(?<=\d)z\b/gi, " oz")
    .replace(/\b(?:(?:we|i)\s+)?(?:do not|don['’]?t) want to run out of\s+/gi, "need ")
    .replace(/\b(?:we|i) (?:do not|don['’]?t) have any ([a-z' ]+?) left(?: (?:for|this) (?:the |this )?[a-z]+)?(?=\s*(?:[,.;!]|$))/gi, (whole, one: string) => (goodsIn(one).length ? `need ${one}` : whole))
    .replace(/\bno sub(?:s|stitut\w+)\b(?: please)?/gi, "")
    .replace(/,\s*(?=(?:(?:is|are) )?(?:no longer|not) (?:needed|required|wanted)\b)/gi, " ")
    .replace(/\bno (?:problem|worries) if (?:(?:you(?:['’]?re| are)?|u r)\s+)?out of\s+/gi, "no ")
    .replace(/\b(?:any\s+|an)?other\s+([a-z]+(?: [a-z]+)?)\s+than\s+/gi, (whole, one: string) => (goodsIn(one).length ? `${one} other than ` : whole))
    // "Got rice, wanted udon": they sent the wrong thing.
    .replace(/^\s*(?:(?:we|i|you)(?: guys)?\s+)?(?:got|sent|received|delivered)(?: (?:us|me))?\s+([^,.;!?\n]+?)\s*(?:[,;.]|\bbut\b)\s*(?:but\s+)?(?:(?:we|i)(?:['’]?d)?\s+)?(?:wanted|ordered|needed|asked for)\s+([^,.;!?\n]+)/i, (whole, one: string, two: string) => (both(one, two) ? `swap ${one} for ${two}` : whole))
    .replace(/^\s*(?:besides|in addition to|on top of|along with)\s+([^,;.!?\n]+?),?\s+(?:(?:we|i)(?:['’]?(?:d|ll))?\s+)?(?:also\s+|still\s+)?(?:need|want|like|will take|send|add)\s+(.+)$/is, (whole, one: string, two: string) => (both(one, two) && !refuses(one) ? `need ${one}, ${two.replace(/\s+(?:too|as well|also)(?=\s*[.!]*\s*$)/i, "")}` : whole))
    .replace(/^([^.;!?\n]+?)\s+if (?:you|u) (?:have|got|have got) (?:it|them|any|some)\s*[,;.]?\s*(?:(?:and|or)\s+)?(?:if not|otherwise|or else|else|or)\s*,?\s+(?:then\s+|just\s+|send\s+)?(.+)$/is, (whole, one: string, two: string) => (both(one, two) ? `${one}, ${two}` : whole))
    .replace(/^([^,.;!?\n]+?)\s+if (?:(?:there(?:['’]?s| is| are)|(?:you|u)(?:['’]?re| are| r| have| got)?)\s+)?(?:no|out of)\s+(.+)$/is, (whole, one: string, two: string) => (both(one, two) ? `${one}, ${two.replace(/\s+left\b/i, "")}` : whole))
    .replace(/の(?:ほか|他)に(?:は|も)?[、\s]*(?=何|なに|どんな)/g, "以外に")
    .replace(/^([^、。\n]+?)の(?:ほか|他)に(?:も)?[、\s]*(?!何|なに|どんな)(.+)$/s, (whole, one: string, two: string) => (both(one, two) ? `${one}、${two}` : whole))
    .replace(/^([^、。\n]+?)が(?:あれば|ある場合は)[^、。\n]*[、\s]*(?:なければ|無ければ|ない場合は|なかったら)[、\s]*(.+)$/s, (whole, one: string, two: string) => (both(one, two) ? `${one}、${two}` : whole))
    .replace(/^([^、。\n]+?)が(?:なければ|無ければ|ない場合は|なかったら)[、\s]*(.+)$/s, (whole, one: string, two: string) => (both(one, two) ? `${one}、${two}` : whole));
  const starts = (next: string) => goodsIn(next.split(/[,;.!\n、。]/)[0]!.split(/\s+/).slice(0, 4).join(" ")).length > 0 && !/^\s*(?:off|out|away|back|from|to|in|on|at|up|it|them)\b/i.test(next);
  text = text
    // "Why is there no soba", "you have no soba?", そばはないんですか: they want it.
    .replace(NONE_HERE, (whole, lead: string, a?: string, b?: string, c?: string) => { const one = (a ?? b ?? c)!; return goodsIn(one).length ? `${lead}do you have ${one}?` : whole; })
    .replace(NONE_HERE_JA, (whole, lead: string, one?: string, two?: string) => (goodsIn((one ?? two)!).length ? `${lead}${one ?? two}はありますか？` : whole))
    // "Shoyu to miso, miso wa nashi de": soy sauce and miso, no miso. "Nori nuki de kome 3": no nori, three of rice.
    .replace(/^\s*([a-z]+) to ([a-z]+)[\s,.]+([a-z]+)(?: (?:wa|ha))? (?:nashi|nuki|iranai|fuyou)(?: de)?[\s.!]*$/i, (whole, ...said: string[]) => (said.slice(0, 3).every((one) => goodsIn(one).length) ? `need ${said[0]}, ${said[1]}, no ${said[2]}` : whole))
    .replace(/^\s*([a-z]+)(?: (?:wa|ha))? (?:nashi|nuki)(?: de)?[\s,.]+([a-z]+)( \d+)?[\s.!]*$/i, (whole, no: string, one: string, many = "") => (goodsIn(one).length && goodsIn(no).length ? `no ${no}, need ${one}${many}` : whole))
    // "Udon dake soba nashi": just udon, no soba.
    .replace(/^\s*([a-z]+(?: [a-z]+)?) (?:dake|nomi)(?: de)?[\s,.]+([a-z]+(?: [a-z]+)??)(?: (?:wa|ha))? (?:nashi|nuki|iranai|fuyou)(?: de)?[\s.!]*$/i, (whole, one: string, no: string) => (goodsIn(one).length && goodsIn(no).length ? `need ${one}, no ${no}` : whole))
    .replace(/^\s*([a-z]+(?: [a-z]+)??)(?: (?:wa|ha))? (?:nashi|nuki|iranai|fuyou)(?: de)?[\s,.]+([a-z]+(?: [a-z]+)?) (?:dake|nomi)(?: de)?[\s.!]*$/i, (whole, no: string, one: string) => (goodsIn(one).length && goodsIn(no).length ? `no ${no}, need ${one}` : whole))
    // "Please don't be late" is about the truck.
    .replace(/[\s,;.!-]*\b(?:(?:and|but|please|pls|plz)\s+)*(?:do not|don['’]?t) (?:(?:(?:be|come|arrive|get here|deliver|send|bring)(?: (?:it|them|this))? )?(?:too |so )?late(?: (?:like|as) (?:last (?:time|week|month)|always|usual|before))?|delay|keep us waiting|make us wait|take too long|forget(?: (?:us|it|this))?)(?: (?:again|this time|please|pls|plz))*(?=\s*(?:$|[.,;!\n]))/gi, "")
    // どうして納豆がないんですか？毎週頼んでいます: the second sentence goes in the message.
    .replace(/(^|[。.!！?？\n]\s*)(?:毎週|毎月|いつも).{0,6}(?:頼んで|注文して|買って|使って)い?(?:ます|る)(?=\s*(?:$|[。.!！\n]))/g, "$1")
    .replace(/^([a-z' ]+?),? no ([a-z' ]+?) yes(?=\W*$)/i, (whole, no: string, yes: string) => (goodsIn(no).length && goodsIn(yes).length && !refuses(no) && !/\byes\b/i.test(no) ? `${no} no, ${yes} yes` : whole))
    .replace(/\bsum (?=[a-z]+)/gi, (whole, at: number, all: string) => (starts(all.slice(at + whole.length)) ? "some " : whole))
    .replace(/(?<=([a-z]+)) n (?=[a-z]+)/gi, (whole, _word: string, at: number, all: string) => (starts(all.slice(at + whole.length)) && goodsIn(all.slice(0, at).split(/[,;.!\n]/).at(-1)!.split(/\s+/).slice(-2).join(" ")).length ? " and " : whole))
    .replace(/\b(next (week|month)),? not (?:now|today|this \2)\b/gi, "$1")
    .replace(/\s4 (?:da|the|dis|this) (?=[a-z])/gi, " for the ");
  text = counted(text);
  text = text.replace(/\b86(?:['’]?d)? the (?=[a-z])/gi, "cancel the ");
  // "Hold rice" on an order takes it off. "Hold rice for me" doesn't.
  // By itself, "hold rice for the moment" could be a no, so it lists nothing.
  text = text.replace(/^(\W*(?:(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening|day)|konnichiwa|ohayou?|sorry|thanks|thank you|please)[\s,]+)*)hold (?:on to |off on )?(?:the )?([^,;.!?\n]+?) for (?:now|the (?:moment|time being)|a (?:while|bit))(?:[\s,]+(?:please|pls|plz|thanks|thank you|thx|tnx|ty))*[\s.!]*$/i, "$1cancel the $2");
  if (refuses(text) || /^\W*hold\b/i.test(text.replace(HELLO, ""))) text = text.replace(HELLO, "") || text;
  text = text.replace(/(^|[;,.!\n]\s*|\b(?:and|then)\s+)(?:hold|nix|ditch|scrap)\s+(?:off on\s+)?(?:the\s+)?(?=[a-z])/gi, (said, lead: string, at: number) => {
    const next = text.slice(at + said.length);
    return starts(next) && !/^[^,;.!\n]*\b(?:for (?!this|today)|til|till|until|by|at|please hold)\b/i.test(next) ? `${lead}cancel the ` : said;
  });
  // "Cancel the rice keep the udon", 米は保留、うどんは2倍で.
  if (/\b(?:cancel|hold|nix|ditch|scrap|drop|scratch|skip|remove|forget|bin|no)\b/i.test(text)) {
    text = text.replace(/[\s,;]*(?:\b(?:and|but)\s+)?\b(?:keep|double(?: up(?: on)?)?|triple)\s+(?:the\s+)?(?=[a-z])/gi, (said, at: number) => (starts(text.slice(at + said.length)) ? `${at ? ", " : ""}need ` : said));
  }
  if (JA_AGAINST.test(text) || refuses(text)) {
    text = text.replace(/キャンセルして、?(?=[^\s、。くだ下ほ欲も])/g, "キャンセル、").replace(/(?<=[^\s、。])(?:は|を)?(?:そのまま|残して|キープ|(?:\d|[２２二])?倍)(?:に|で)?(?:して)?(?:ください|下さい|お願いします|おねがいします)?(?=\s*(?:$|[、。]))/g, "をお願いします");
  }
  return text;
}
const tidy = (text: string): Tidied => oneLeftOff(text) ?? { text, gone: [] };

/** Words beside an order that aren't things to order. */
const NOT_ASKED_FOR = /^(?:no|not|sorry|thanks?|smell|taste|flavou?r|firm|soft|spicy|sweet|cheap|fresh|good|best|nice)\b|味$|^(?:週|月|毎)/i;
const JOINED = /^(?:(?:but|and|or|so|then|also|plus|with|just)(?![a-z])[\s,]*)+/i;
/** Marks what stands in a longer order, is on no line, and by itself gets a way to ask: paper plates, 紙皿. */
function ownAnswers(read: Result): Result {
  // "... with salmon? 10 lbs": how much isn't a thing to order.
  // "... but take out tofu": the "but" isn't either.
  const also = read.also?.map((part) => part.replace(JOINED, "")).filter((part) => part && !/^[\s.,!]*\d+(?:[.,]\d+)?\s*(?:cs|cases?|bx|box(?:es)?|bags?|packs?|pcs?|pieces?|ea|dz|dozen|kgs?|kilos?|g|lbs?|pounds?|oz|gal(?:lons?)?|bottles?|cans?|ケース|箱|袋|個|本|枚|パック|キロ|kg)[\s.,!]*$/i.test(part));
  const result = also?.join() === read.also?.join() ? read : { ...read, also: also!.length ? also : undefined };
  const unlisted = result.found.length ? result.also?.filter((part) => {
    if (NOT_ASKED_FOR.test(part) || (isJapanese(part) ? part.length > 14 : part.split(/\s+/).length > 5)) return false;
    const alone = wholeMessage(part);
    return !alone.found.length && !alone.held && !alone.topic && !alone.diet && !alone.no && !alone.left && !alone.alcohol && !("topic" in alone.other && alone.other.topic !== "general");
  }) : undefined;
  return unlisted?.length ? { ...result, unlisted } : result;
}

/** "2 cs udon. Free delivery right?", "do you have a photo of the udon": the udon is what the page can answer. The rest goes in the message. */
const SIDE_QUESTION = /deliver|ship|pric|cost|how much|minimum|moq|photo|picture|\bpics?\b|\bpay|card|invoice|terms|pick ?up|\bopen\b|hours|when|how (?:long|soon|fast)|lead time|discount|配達|配送|納品|送料|価格|値段|いくら|見積|最低|ロット|写真|画像|支払|カード|請求|引き取り|受け取り|営業|いつ|何日|納期|割引/i;
const SHOW_ME =
  /(?:\b(?:do|did|would) (?:you|u|ya|y['’]?all)(?: guys)? (?:happen to )?have|\b(?:can|could|may) (?:you|u|i|we)(?: guys)?(?: please| pls)? (?:send|get|see|have|show|email|text)|\b(?:is|are) there|\b(?:got|have|send|any|need|want))(?: (?:me|us))?(?: (?:an?|any|some|the|your))?(?: (?:good|clear|recent))? (?:photos?|pictures?|pics?|images?|spec sheets?|specs?|samples?|labels?) (?:of|for|on) (?:(?:the|your|ur|that|some) )?(?=\S)/i;
const SHOW_ME_JA = /の(?:写真|画像|サンプル|見本|仕様書|ラベル)(?:は|を|が|も)?(?:ありますか|あります[?？]?|見られますか|見せて(?:もらえますか|いただけますか|ください|下さい)|送って(?:もらえますか|いただけますか|ください|下さい)|いただけますか|もらえますか|お願いします|をお願いします|ください|下さい)[。?？]?/;
/** "Order for Friday: gyoza 4 cs", 注文です。米5袋. */
const HEADED = /^\s*(?:(?:(?:our|my|new|here is (?:our|my)|here['’]?s (?:our|my))\s+)?(?:order|list|request)(?: (?:for|by) [a-z0-9 ]{2,20})?\s*[:：]\s*|(?:this is |it['’]?s )?for (?:the|our|my) (?:[a-z]+ ){0,3}(?:store|shop|restaurant|kitchen|hotel|cafe|location|branch|bar|office|market)\s*[:：,]\s*|(?:(?:今週|本日|今日|来週|[月火水木金土日]曜)?(?:の|分の)?(?:注文|発注)(?:です|をお願いします|お願いします)?)\s*[:：。]\s*)(?=\S)/i;
function withoutQuestions(typed: string): { text: string; asked?: boolean } {
  const shown = typed.replace(SHOW_ME, "").replace(SHOW_ME_JA, "");
  if (shown !== typed && goodsIn(shown).length && !refuses(typed)) return { text: shown.replace(/[?？]\s*$/, ""), asked: true };
  const parts = typed.match(/[^.!?。！？\n]*(?:\.(?=\d)[^.!?。！？\n]*)*(?:[.!?。！？\n]+\s*|$)/g)?.filter(Boolean) ?? [];
  if (parts.length < 2) return { text: typed };
  const kept = parts.filter((part) => goodsIn(part).length || !/[?？]\s*$|(?:です|ます|でしょう)か[。\s]*$/.test(part) || !SIDE_QUESTION.test(part) || /\b(?:no|not|without|skip|cancel|instead)\b|n['’]t\b|なし|不要|ない/i.test(part));
  const text = kept.join("").trim();
  return kept.length < parts.length && goodsIn(text).length ? { text, asked: true } : { text: typed };
}

/** Names for a whole card or more. "Udon, no noodles" can't be answered with a card of noodles. */
const WHOLE_CARD = new Set(
  list("fish, seafood, shellfish, 魚, さかな, 魚介, 貝, noodles, noodle, 麺, めん, 麺類, menrui, vegetables, fresh vegetables, 野菜, やさい, fruit, 果物, くだもの, フルーツ, produce, seaweed, sea vegetables, 海藻, 乾物, snacks, snack, sweets, dessert, お菓子, 菓子, おかし, okashi, スイーツ, drinks, beverages, soft drinks, 飲み物, 飲料, ドリンク, seasonings, seasoning, 調味料, frozen foods, 冷凍食品, soy products, soybean products, 大豆, 大豆加工品, amenities, アメニティ, kitchen, cookware, kitchenware, 厨房用品, キッチン用品, 容器, containers, plastic containers, packaging, 日用品, household goods, grains, 雑穀").map(squeeze),
);
/** What each dish or packet may well have in it. A "no" to one of these beside it may be about the recipe, so it goes to a person. */
const SAUCE = /^(?:sauces?|ソース|たれ|タレ|tare|broth|soup|スープ|fish|魚|fish ?cakes?|からし|karashi|mustard)$/i;
const MAY_HOLD: [RegExp, RegExp | null][] = [
  // Sushi, bento and anything sold by the kind alone: any food at all.
  [/sushi(?! ?(?:rice|vinegar|su\b|zu\b|mat|nori|ginger))|寿司(?!酢|桶|海苔|米|容器)|すし(?!酢|米)|onigiri|rice ball|おにぎり|おむすび|bento(?! ?(?:box|cont))|弁当$|okonomiyaki|お好み焼|(?:cup|instant) (?:noodle|ramen)|カップ麺|インスタント|即席|frozen ?food|冷凍食品|冷凍加工品/i, null],
  [/gyou?za|dumpling|potsticker|餃子|ぎょうざ|ギョーザ|shumai|焼売|しゅうまい|シュウマイ|spring ?roll|harumaki|春巻|nikuman|肉まん|croquette|korokke|コロッケ|tonkatsu(?! ?sauce)|とんかつ(?!ソース)|トンカツ(?!ソース)|karaage|唐揚|から揚|からあげ|カラ揚|yakitori|焼き鳥|やきとり|hamb|ハンバーグ/i, /shrimp|prawn|ebi|crab|squid|fish|scallop|えび|海老|かに|蟹|いか|魚|ほたて|帆立|cabbage|onion|scallion|leek|garlic|ginger|mushroom|shiitake|carrot|vegetable|nira|negi|chive|キャベツ|白菜|ねぎ|葱|にら|ニンニク|にんにく|しょうが|生姜|椎茸|しいたけ|野菜|soy|shoyu|醤油|sesame|ごま|tofu|豆腐|oil|油|curry|カレー/i],
  [/tempura(?! ?(?:flour|mix|batter))|天ぷら(?!粉)|てんぷら(?!粉)|天麩羅|kakiage|かき揚|ebiten|海老天|えび天|takoyaki(?! ?(?:maker|pan|grill))|たこ焼き?(?!器|機|プレート)|たこやき|yakisoba|焼きそば|やきそば|fish ?cake|kamaboko|かまぼこ|chikuwa|ちくわ|はんぺん|さつま揚/i, /shrimp|prawn|ebi|crab|squid|fish|octopus|tako|bonito|katsuo|えび|海老|かに|いか|たこ|魚|鰹|かつお|cabbage|onion|scallion|negi|ginger|vegetable|キャベツ|ねぎ|生姜|野菜|nori|seaweed|海苔|のり|sauce|mayo|ソース|マヨ|oil|油/i],
  // Noodles by themselves are noodles. What goes on top of them isn't sold with them, but these are.
  [/udon|soba|ramen|noodle|うどん|そば|蕎麦|ラーメン|麺/i, /fish ?cake|kamaboko|naruto|かまぼこ|なると|tempura|天ぷら|soup|スープ|egg|broth|bonito|katsuo|かつお|鰹|dashi|だし/i],
  [/tofu|豆腐|とうふ|aburaage|油揚|inari|いなり/i, /nori|seaweed|海苔|のり|sesame|ごま|胡麻|edamame|枝豆|shiso|しそ|soy ?sauce|shoyu|醤油/i],
  [/natto|納豆/i, /tare|たれ|タレ|sauce|ソース|dashi|だし|出汁|karashi|からし|mustard|soy|shoyu|醤油|negi|ねぎ/i],
  [/miso|味噌|みそ|soy ?sauce|shoyu|醤油|しょうゆ/i, /dashi|だし|出汁|bonito|katsuo|鰹|かつお|kombu|konbu|昆布|sesame|ごま/i],
  [/curry|カレー|tsuyu|つゆ|ponzu|ポン酢|dashi|だし|出汁|(?<!soy |shoyu |soya )sauce|ソース|たれ|\btare|dressing|soup|スープ|broth|rayu|ラー油/i, /shrimp|ebi|fish|bonito|katsuo|squid|oyster|えび|海老|魚|鰹|かつお|kombu|昆布|sesame|ごま|soy|醤油|onion|garlic|yuzu|柚子|ゆず|vinegar|酢|oil|油|sugar|wasabi|わさび|dashi|だし/i],
  [/furikake|ふりかけ/i, null],
  [/senbei|sembei|cracker|arare|okaki|せんべい|煎餅|あられ|おかき|snack|お菓子|^菓子|sweets|chips|チップス|mochi|餅|もち|dango|団子|だんご/i, /nori|seaweed|海苔|のり|shrimp|ebi|えび|海老|squid|いか|soy|醤油|sesame|ごま|wasabi|わさび|matcha|抹茶|tea|茶|rice|米|kinako|きな粉|curry|カレー|choco|チョコ/i],
  [/cake|ケーキ|cookie|クッキー|choco|チョコ|candy|飴|あめ|jelly|ゼリー|pudding|プリン|castella|カステラ|manju|まんじゅう|dorayaki|どら焼|daifuku|大福|taiyaki|たい焼/i, /sesame|ごま|wasabi|わさび|matcha|抹茶|tea|茶|coffee|コーヒー|kinako|きな粉|strawberr|いちご|yuzu|柚子|melon|メロン|curry|カレー|choco|チョコ/i],
  [/^(?:nori|seaweed|海苔|のり)|nori$|海苔$|wakame|わかめ/i, /sesame|ごま|soy|醤油|wasabi|わさび|oil|油/i],
  [/unagi|eel|うなぎ|鰻|蒲焼/i, /sauce|tare|たれ|ソース|sansho/i],
  [/green ?tea|genmaicha|玄米茶|お茶|^tea|緑茶/i, /^(?:brown rice|genmai|玄米|yuzu|柚子)$/i],
];
const mayBeIn = (dish: string, thing: string) => (isFood(squeeze(thing)) || SAUCE.test(thing)) && MAY_HOLD.some(([holds, what]) => holds.test(dish) && (what === null || what.test(thing)));
/** An allergy as often as a line of an order. */
const ALLERGEN = /^(?:sesame|ごま|胡麻|soy|soya|soybeans?|大豆|egg|wheat|flour|小麦粉?|nuts?|peanuts?|shellfish|seafood|貝|salt|sugar|塩|砂糖)s?$/i;

/** Something to eat that we don't list, in a word the kit's reader knows. */
const kitFood = remember((word: string) => dietRequest(isJapanese(word) ? `${word}なし` : `no ${word}`, { names: PRINTED, isFood: () => false }) !== null);

/** "Skip the fries", ポテトはいりません: a thing we don't list, and a no to it. */
function refusedByName(said: string, from: number, to: number, kind: string): boolean {
  if (kind === "product" || kind === "alcohol") return false;
  const name = squeeze(said.slice(from, to));
  if (!NOT_OURS.has(name) && !NOT_OURS.has(name.replace(/s$/, ""))) return false;
  return isJapanese(name) ? /^\s*(?:は|も|が)?(?:今週|今回|今日)?(?:は|も)?\s*(?:なし|無し|不要|いりません|要りません|いらない|結構|抜き)/.test(said.slice(to)) : /\b(?:no|not|skip|hold|cancel|drop|without|minus|forget|scratch|don['’]?t (?:need|want|send))\s+(?:the |any |those |our )?(?:[a-z]+,? (?:and|or) )?$/i.test(said.slice(0, from));
}
/** Goods sold plain. Chicken or milk isn't in them, and never was: "2 cs soba, no chicken" is about the order. */
const MIXED = new RegExp([0, 1, 2, 7, 8, 9, 10].map((at) => MAY_HOLD[at]![0].source).join("|") + "|soup|mayo|マヨ|dressing|ドレッシング|sauce|drink|飲料|coffee|コーヒー|roe|canned|缶詰", "i");
const MEAL = /^(?:fries|onion ?rings?|french ?fries|hot ?dog ?buns?|hamburger ?buns?|corn ?dogs?|tater ?tots|chicken ?wings?|potato ?chips|burgers?|pizzas?|hot ?dogs?|tacos?|cereal|bagels?|donuts?|pancakes?|waffles?|napkins?|straws?|foil|gloves?|masks?|batter(?:y|ies)|ポテト|フライドポテト|ハンバーガー|ピザ|ホットドッグ|ストロー|手袋|マスク|電池)$/i;
/** "No tea, just genmaicha": the second is one kind of the first, though the name doesn't say so. */
const KIND_OF: [RegExp, RegExp][] = [
  [/^(?:teas?|お?茶)$/i, /tea|cha$|茶$/i],
  [/^(?:mushrooms?|きのこ|キノコ)$/i, /shiitake|enoki|shimeji|eringi|maitake|椎茸|しいたけ|えのき|しめじ|エリンギ|舞茸/i],
  [/^(?:sauces?|ソース)$/i, /sauce|ソース|ponzu|ポン酢/i],
  [/^(?:roe)$/i, /ikura|tobiko|masago|mentaiko|tarako|uni/i],
];
/** Frozen tuna is tuna, and 二八そば is 蕎麦, however each is written. */
const isKindOf = (one: string, no: string) => squeeze(one).includes(squeeze(no)) || (isJapanese(no) && forms(no).some((form) => isJapanese(form) && form.length > (isKana(form) ? 1 : 0) && squeeze(one).includes(form)));
/** Diets and allergies as often as a line of an order. */
const DIET_WORD = /^(?:meats?|gluten|dairy|lactose|eggs?|wheat|nuts?|peanuts?|shellfish|seafood|animal|msg|alcohol|卵|玉子|たまご|小麦|肉|お肉|乳製品|ナッツ|グルテン|乳)/i;

/** An order every part of which says plainly what it wants and what it doesn't. Null for any other, which the readers below take. */
function plainOrder(typed: string, both = answerGiven): Result | null {
  if (!goodsIn(typed).length || byName(typed) || PERSON.test(typed) || CONTENTS.test(typed)) return null;
  const { said, undo } = spell(typed);
  const pieces = cover(mend(tokenize(said)));
  const goods: { from: number; to: number; words: string[]; alcohol?: boolean; brand?: string }[] = [];
  let brand: { from: number; to: number } | undefined;
  // "Forget the onion rings": no onion of ours is in it.
  const dish = /\b(?:no|not|skip|hold|cancel|drop|without|minus|forget|scratch) (?:the |any |those )?(onion rings?|french fries|ice cream|hot dog buns?|hamburger buns?|potato chips|sour cream|cream cheese|chicken wings?|corn dogs?|tater tots)(?![a-z])/i.exec(said);
  const [dishFrom, dishTo] = dish ? [dish.index + dish[0].length - dish[1]!.length, dish.index + dish[0].length] : [-1, -1];
  for (const [i, { kind, text, tokens }] of pieces.entries()) {
    if (tokens[0]!.from >= dishFrom && tokens[0]!.from < dishTo) {
      if (tokens[0]!.from === dishFrom) goods.push({ from: dishFrom, to: dishTo, words: [squeeze(dish![1]!)] });
      continue;
    }
    // "Kikkoman soy sauce, no nori": the maker goes with the soy sauce.
    if (MAKERS.has(text) || (kind !== "product" && NAMED.has(text) && text.length > 2)) {
      brand = { from: tokens[0]!.from, to: tokens.at(-1)!.to };
      continue;
    }
    // Paper plates and beef stand in an order like anything else, though no line lists them.
    const unlisted = refusedByName(said, tokens[0]!.from, tokens.at(-1)!.to, kind) || (kind === "other" && !/^(?:いかが|したい|たいです|さらに|さらさら|茶色|水道|塩素|米国|久米島|茶道|お茶会|こめかみ|水着|job|jobs|hiring)/.test(text)) || ((kind === "left" || kind === "elsewhere") && (isJapanese(text) || text.length > 2) && kitFood(text));
    if (kind !== "product" && kind !== "alcohol" && !unlisted) continue;
    const [from, to, last] = [tokens[0]!.from, tokens.at(-1)!.to, goods.at(-1)];
    // 牛 and 乳 come apart.
    const split = isJapanese(text) && unlisted && last?.to === from && !last.alcohol && last.words.every((name) => DICTIONARY.get(name)?.kind !== "product");
    if (last && (split || (pieces[i - 1]!.kind === kind && /^ $/.test(said.slice(last.to, from)) && !isJapanese(text)))) Object.assign(last, { to, words: [...last.words, text] });
    else goods.push({ from, to, words: [text], alcohol: kind === "alcohol", brand: brand && /^ ?$/.test(said.slice(brand.to, from)) ? said.slice(brand.from, from) : undefined });
    brand = undefined;
  }
  if (goods.length > 60 || !goods.length) return null;
  let [masked, end] = ["", 0];
  goods.forEach(({ from, to, brand = "" }, i) => {
    masked += said.slice(end, from - brand.length) + String.fromCharCode(FIRST + i);
    end = to;
  });
  masked = (masked + said.slice(end)).normalize("NFKC");
  // "No shoyu, 2 cs 味噌" is said in English, whatever the goods are written in.
  const japanese = isJapanese(masked) || (isJapanese(said) && !/[a-z]{2}/i.test(masked));
  const at = (letter: string) => goods[letter.charCodeAt(0) - FIRST]!;
  const lines = (one: { words: string[] }) => one.words.flatMap((word) => DICTIONARY.get(word)?.hits.map(({ id }) => id) ?? []);
  const clauses = readClauses(masked, japanese, refuses, (a, b) => lines(at(a)).some((id) => lines(at(b)).includes(id)));
  if (!clauses) return null;
  const letters = (text: string) => [...text].filter((letter) => letter >= String.fromCharCode(FIRST) && letter <= "\ue1ff");
  const eitherWay = clauses.filter(({ say }) => say === "either").map((one) => one.text);
  if (both !== undefined) for (const one of clauses) if (one.say === "either") Object.assign(one, both ? { say: "want", asked: true } : { say: "no", line: true });
  const amounts = (text: string) => /\d/.test(text);
  // "3 cs rice next week" is an order too.
  const wantedText = clauses.filter(({ say, text }) => say === "want" || (say === "later" && amounts(text)));
  const refusedText = clauses.filter(({ say, text }) => say === "no" || (say === "later" && !amounts(text)));
  const same = (a: { words: string[] }, b: { words: string[] }) => a.words.some((word) => b.words.some((other) => sameThing(word, other)));
  const wantedAll = wantedText.flatMap(({ text }) => letters(text).map(at));
  /** Traded, put off or from an earlier order: never about a recipe. */
  const apart = new Set(clauses.filter(({ say, line }) => line || say === "later" || say === "past").flatMap(({ text }) => letters(text).map(at)));
  /** "Wasabi, no soy sauce, nori": a line of the order, with other lines before and after it. */
  const between = new Set(clauses.flatMap(({ say, text, inside }, i) => (say === "no" && !inside && [clauses.slice(0, i), clauses.slice(i + 1)].every((side) => side.some((one) => one.say === "want" || one.say === "either")) ? letters(text).map(at) : [])));
  // 醤油はいりません。味噌と豆腐をお願いします: a no said first, and then an order. What is in a dish is said after the dish.
  const sentence = typed.trim().match(/^[^、,;。.\n]+[。.\n]/)?.[0];
  const alone = sentence !== undefined && goodsIn(sentence).length <= letters(clauses[0]!.text).length;
  const first = new Set((japanese || alone) && clauses[0]!.say === "no" && !clauses[0]!.inside && clauses.slice(1).some((one) => one.say === "want" && one.asked) ? letters(clauses[0]!.text).map(at) : []);
  const past = clauses.filter(({ say }) => say === "past").flatMap(({ text }) => letters(text).map(at)).filter((one) => !wantedAll.some((other) => same(one, other)));
  const denied = [...refusedText.flatMap(({ text }) => letters(text).map(at)), ...past];
  if (!denied.length && !/\bkeep\b|そのまま|残し|キープ/.test(masked)) return null;
  const wanted = wantedAll.filter((one) => !denied.some((no) => same(one, no)));
  const just = clauses.filter((one) => one.say === "want" && one.just).flatMap(({ text }) => letters(text).map(at));
  // "No rice, just kome", "no shoyu, just soy sauce": two names for one thing, so only they can say.
  if (!wanted.length && just.length && wantedAll.every((one) => just.includes(one))) return { found: [], other: { topic: "general", text: typed }, no: true };
  if (!wanted.length || wanted.some(({ alcohol }) => alcohol)) return null;
  const word = ({ from, to }: { from: number; to: number }) => said.slice(from, to);
  /** "No noodles, just udon": one kind of what they turned down, so nothing was left out. */
  const kinds = new Set<(typeof denied)[number]>();
  const onlyKind = (no: (typeof denied)[number]) => wanted.length > 0 && wanted.every((one) => just.includes(one)) && wanted.some((one) => lines(one).some((id) => lines(no).includes(id)));
  for (const no of denied) {
    // "Swap the snacks for rice crackers": it is plain what they turned down, but no card can be cleaned of it.
    const stop: Result | null = apart.has(no) ? { found: [], other: { topic: "general", text: typed }, left: true, no: true } : null;
    const only = onlyKind(no);
    if (!lines(no).length && !no.alcohol) {
      if (MEAL.test(word(no))) continue;
      const food = kitFood(no.words[0]!) || NOT_OURS.has(squeeze(word(no))) || FOODS.has(squeeze(word(no)));
      // Pork may well be in the gyoza, this week or any other.
      if (food && wanted.some((one) => MIXED.test(word(one)) || (/ramen|ラーメン|らーめん/i.test(word(one)) && !/^(?:ketchup|mustard|salsa|jam|syrup|bread|buns?|lettuce|ケチャップ|パン)$/i.test(word(no))) || one.words.some((name) => WHOLE_CARD.has(name)))) return null;
      if (food && !apart.has(no) && (DIET_WORD.test(word(no)) || ALLERGEN.test(word(no)) || !wantedText.some(({ text }) => amounts(text)))) return null;
    }
    if (ALLERGEN.test(word(no)) && !apart.has(no) && !only) return null;
    // Who makes it and how it tastes aren't on a card.
    if (no.brand || no.words.some((name) => (NAMED.has(name) && !/^o?kome$/.test(name)) || MAKERS.has(name))) return stop;
    if (/^(?:sweet|spicy|salty|hot|mild)$/i.test(word(no))) return null;
    for (const one of wanted) {
      if (!apart.has(no) && !(between.has(no) && !MIXED.test(word(one))) && !(first.has(no) && ((japanese && alone) || !MIXED.test(word(one)))) && mayBeIn(word(one), word(no))) return null;
      // "Frozen tuna, no tuna", "udon, no noodles": no card is one without the other.
      if (lines(one).some((id) => lines(no).includes(id)) && (no.words.some((name) => WHOLE_CARD.has(name)) || (only && KIND_OF.some(([many, few]) => many.test(word(no)) && few.test(word(one)))) || isKindOf(word(one), word(no)))) {
        if (!only) return stop;
        kinds.add(no);
      }
    }
  }
  const fill = (text: string) => text.replace(/[\ue100-\ue1ff]/g, (letter) => (at(letter).brand ?? "") + word(at(letter)));
  const rest = clauses
    .flatMap((one) => (one.say === "aside" ? [one.text] : wantedText.includes(one) ? items(one.text, japanese).filter((item) => letters(item).some((letter) => wanted.includes(at(letter)))) : []))
    .map(fill).join(japanese ? "、" : ", ");
  const read = answered(rest);
  if (!read.found.length || read.no) return null;
  const never = denied.flatMap(({ words }) => words);
  const found = read.found.flatMap((one) => forThem(one, wanted.filter((item) => lines(item).includes(one.line.id)).map(word), denied.some((no) => lines(no).includes(one.line.id)), never).map((row) => (kinds.size && "as" in row.subject && row.subject.as ? { ...row, subject: { ...row.subject, brief: true, crate: true } as Subject } : row)));
  if (!found.length) return null;
  const back = (text: string) => undo.reduce((now, [after, before]) => now.replace(after, before), text);
  const either = new Set(clauses.filter(({ hold }) => hold).flatMap(({ text }) => letters(text).map(at)));
  const hold = [...new Set([...either].filter((one) => denied.includes(one)).map((one) => back(word(one))))];
  const off = [...new Set(denied.filter((one) => !kinds.has(one) && !either.has(one)).map((one) => back(word(one))))];
  const asks = both === undefined && eitherWay.length ? back(fill(eitherWay.join(", "))) : undefined;
  return { ...read, found, no: denied.length > 0 || undefined, off: off.length ? off : undefined, ...(asks ? { either: asks } : {}), ...(hold.length ? { hold } : {}), also: read.also?.map(back) };
}
/** One card, without a word or a picture of anything they turned down. When it covers that too, it goes by what they asked for. */
function forThem(one: Found, asked: string[], covers: boolean, never: readonly string[]): Found[] {
  const { name, short, detail } = one.line;
  const names = (...pairs: (Pair | undefined)[]) => {
    const card = pairs.flatMap((pair) => (pair ? [squeeze(printed(pair.en)), squeeze(printed(pair.ja))] : []));
    return never.some((word) => says(card, word));
  };
  const [bare, brief] = [names(name, short), names(detail)];
  const crate = draws(one.line, never);
  if (!covers && !bare && !brief) return [crate ? { ...one, subject: { ...one.subject, crate: true } as Subject } : one];
  if (!asked.length) return [];
  const kept = [...new Set(asked.map((word) => word.replace(/^[a-z]/, (letter) => letter.toUpperCase())))];
  const as = kept.join(isJapanese(kept[0]!) ? "・" : ", ");
  return [{ ...one, subject: { ...one.subject, as, ...(bare || squeeze(as) === squeeze(printed(name.en)) || squeeze(as) === squeeze(printed(name.ja)) ? { bare: true } : {}), ...(brief ? { brief: true } : {}), ...(crate ? { crate: true } : {}) } as Subject }];
}

/** "Soy sauce but not Kikkoman", キッコーマン以外の醤油: the soy sauce, on a plain crate, since no card says who makes it. */
const MORE_MAKERS = new Set(list("s&b, sb, lee kum kee, bull-dog, bulldog, higashimaru, house foods, エスビー, ハウス, ハウス食品, ブルドッグ, ヒガシマル, リーキンキ").map(squeeze));
const isMaker = (name: string) => MAKERS.has(squeeze(name)) || MORE_MAKERS.has(squeeze(name));
const MADE = "([a-z][a-z'& -]*?|[^\\s、。,]{2,10}?)";
const NOT_MAKER = new RegExp(`[\\s,;(-]*\\b(?:but\\s+|just\\s+|only\\s+|any(?:thing| brand)?\\s+)*(?:not|no|except(?: for)?|other than|besides|without|but)\\s+(?:the\\s+|any\\s+|from\\s+)?${MADE}(?:\\s+(?:brand|one|kind))?\\)?(?=\\s*(?:$|[.,;!?\\n\\d]|please|pls|thanks))`, "i");
const NOT_MAKER_JA = [new RegExp(`(?:^|[\\s、,])()${MADE}(?:以外|(?:では|じゃ)な[いく])(?:の|で)?(?=\\S)`), new RegExp(`[\\s、,。(（]*(?:ただし|でも)?()${MADE}(?:の(?:もの|は)?)?(?:以外(?:で|の(?:もの|メーカー))?|は(?:不要|なし|無し|除いて|避けて|いりません|要りません)|(?:では|じゃ)ない(?:もの|の|やつ)?|抜きで?|なしで?)(?:お願いします|を?ください|下さい|希望)?[)）]?(?=$|[。、,\\n])`)];
/** "Miso and shoyu, all non organic": the page can show them, and can't say how they were grown. */
const NOT_ORGANIC = /[\s,(]*\b(?:(?:all|both|just|only|must be|but)\s+)*(?:non|not)[\s-]*organic\b(?:\s+(?:only|please|pls))*\)?|[\s、,（(]*(?:すべて|全て|全部)?(?:有機|オーガニック)(?:では|じゃ|で)ない(?:もの|の|やつ)?(?:で|を|が)?(?:お願いします|ください|下さい)?[）)]?/i;
/** Where it is from or how it comes, which no card says for any one product. "Nori not korean" turns down Korean, and never the nori. */
const KIND_WORD = /(?<![a-z])(?:korean?|chinese|china|japanese|japan|american?|usa|californian?|thai(?:land)?|vietnam(?:ese)?|taiwan(?:ese)?|filipino|philippines?|western|imported|dried|dry|powder(?:ed)?|liquid|instant|red|white|black|brown|green|roasted|toasted|seasoned|salted|sliced|shredded|whole|thick|thin|flat|round|square|blue|yellow|pink|clear|large|small|big|mini|jumbo|cooked|pre-?cooked|canned|bagged|loose|smoked|pickled|sweetened|flavou?red)(?![a-z])|国産|(?:韓国|中国|日本|アメリカ|米国|カリフォルニア|台湾|タイ|ベトナム)(?:産|製)?|乾燥品?|粉末|インスタント|液体/i;
const KIND_ONLY = new RegExp(`^(?:${KIND_WORD.source})$`, "i");
const NOT_KIND = new RegExp(`[\\s,;(–—-]*(?<![a-z])(?:but\\s+|just\\s+|only\\s+|and\\s+)*(?:not|no|nothing|non|never|except(?: for)?|other than|besides|without|skip)[\\s-]+(?:the\\s+|any\\s+|from\\s+|made in\\s+)*([a-z-]+(?:\\s+(?:or|and|nor)\\s+[a-z-]+)?)(?:[\\s-]+(?:brands?|ones?|kinds?|style|types?|made|stuff|versions?|grown|origin|products?))?\\)?(?=\\s*(?:$|[.,;!?\\n\\d]|(?:please|pls|plz|thanks?|thx|tnx|ty|asap|cheers)(?![a-z])))`, "i");
/** 5kg bags, a pack or a size: the cards don't say one, so the rest is what they want. */
const SIZE = "\\d+(?:\\.\\d+)?[\\s-]?(?:kgs?|kilos?|g|grams?|lbs?|pounds?|oz|ounces?|ml|l|liters?|litres?|gal|gallons?|inch(?:es)?|cm|ct|count|packs?|pk)(?![a-z])(?:\\s+(?:bags?|packs?|bottles?|box(?:es)?|cans?|sacks?|jugs?|tubs?|jars?|cases?|cartons?|sizes?|ones?))?";
const NOT_SIZE = new RegExp(`(^|[\\s,;(–—-]+)(?:but\\s+)?(?:no|not|skip|don['’]?t (?:want|need|send))\\s+(?:the\\s+|any\\s+|in\\s+)?(${SIZE})\\)?(?=\\s*(?:$|[.,;!?\\n]|please|pls|thanks|just|only|but))`, "i");
const NOT_SIZE_JA = /(^|[\s、,。(（]+)(\d+(?:\.\d+)?\s?(?:kg|キロ|g|グラム|ml|l|リットル|個入り|枚入り|本入り)(?:の)?(?:袋|箱|缶|瓶|パック|ボトル|入り|サイズ)?)(?:は(?:不要|なし|無し|いらない|いりません|要りません|要らない)|以外(?:で|の)?|なし(?:で)?|(?:では|じゃ)なく(?:て)?)(?:です|お願いします)?[)）]?/i;
/** 乾燥椎茸ではなく生椎茸: the same thing, one way and not the other. */
const NOT_BUT_JA = /([^\s、。,のはがを]{1,6}?)([^\s、。,のはがを]{1,8})(?:では|じゃ)なく(?:て)?[、,\s]*([^\s、。,のはがを]{1,6}?)\2/;
function notThisKind(typed: string): Result | null {
  const said = typed.normalize("NFKC");
  const japanese = isJapanese(said);
  const kinds = (name = "") => name.trim().split(/\s+(?:or|and|nor)\s+/i).every((word) => KIND_ONLY.test(word));
  let rest: string | undefined;
  let off = "";
  let crate = true;
  const without = (at: number, length: number, joint = " ") => `${said.slice(0, at)}${joint}${said.slice(at + length)}`.replace(/^[\s,;.、。]+/, "").trim();
  const sized = (japanese ? NOT_SIZE_JA : NOT_SIZE).exec(said);
  // "No 4 pack, udon or soba" may turn down all three.
  const size = sized && (japanese || said.slice(0, sized.index).trim() || /\d|\b(?:only|just|need|want|send)\b/i.test(said.slice(sized.index + sized[0].length))) ? sized : null;
  const pair = japanese ? NOT_BUT_JA.exec(said) : null;
  if (size) [rest, off, crate] = [without(size.index, size[0].length, size.index ? (japanese ? "、" : ", ") : ""), size[2]!, false];
  else if (pair && goodsIn(pair[1]! + pair[2]!).length === 1 && goodsIn(pair[3]! + pair[2]!).length === 1) [rest, off] = [said.replace(pair[0], pair[3]! + pair[2]!), pair[1]! + pair[2]!];
  else if (japanese) {
    for (const shape of NOT_MAKER_JA) {
      const no = shape.exec(said);
      if (!no || !kinds(no[2])) continue;
      const before = said.slice(0, no.index);
      [rest, off] = [without(no.index, no[0].length, before && !/[、\s]$/.test(before) ? "" : " ").replace(/^(.+?)は$/, "$1"), no[2]!.trim()];
      break;
    }
  } else {
    const no = NOT_KIND.exec(said);
    // "Tea not green" is about the tea, and "rice, no brown rice" is two of a kind.
    if (no && kinds(no[1]) && goodsIn(said.slice(0, no.index)).length) [rest, off] = [without(no.index, no[0].length), no[1]!];
    // "Not dried shiitake": the shiitake, and not dried.
    const front = no ? null : /^\s*(?:not|non)[\s-]+([a-z]+)\s+(?=[a-z])/i.exec(said);
    if (front && kinds(front[1]) && goodsIn(said.slice(front[0].length)).length === 1) [rest, off] = [said.slice(front[0].length), front[1]!];
  }
  if (rest === undefined || !goodsIn(rest).some((word) => !MAKERS.has(word))) return null;
  const read = wholeMessage(rest);
  if (!read.found.length || read.alcohol || read.diet || read.held) return null;
  // Dried goods have a line of their own, so "shiitake, not dried" is the fresh one.
  const never = new Set([...ONLY].filter(([word]) => off.toLowerCase().includes(word) || (pair && off.startsWith(word))).flatMap(([, ids]) => ids));
  const left = read.found.filter(({ line: { id } }) => !never.has(id));
  const rows = (left.length ? left : read.found).map((one) => ({ ...one, subject: { ...one.subject, text: typed, ...(crate ? { crate: true, brief: true } : {}), ...(pair && !size ? { as: pair[3]! + pair[2]! } : {}) } as Subject }));
  return { ...read, found: rows, other: { ...read.other, text: typed } as Subject, no: true, off: [...(read.off ?? []), off] };
}
function notOrganic(typed: string): Result | null {
  const said = NOT_ORGANIC.exec(typed);
  if (!said) return null;
  const rest = `${typed.slice(0, said.index)} ${typed.slice(said.index + said[0].length)}`.trim();
  const read = goodsIn(rest).length && !refuses(rest) ? wholeMessage(rest) : null;
  if (!read?.found.length || read.no || read.diet) return null;
  const own = (rows: Found[]) => rows.map((one) => ({ ...one, subject: { ...one.subject, text: typed } as Subject }));
  return { ...read, found: own(read.found), other: { ...read.other, text: typed } as Subject, diet: true, also: [...(read.also ?? []), said[0].replace(/^[\s,、（(]+(?:(?:all|both|but)\s+)*|[\s)）]+$/gi, "")] };
}
function anotherMaker(typed: string): Result | null {
  const said = typed.normalize("NFKC");
  const makes = (name = "") => name.trim().split(/\s+(?:or|and|nor)\s+/i).every(isMaker);
  const japanese = isJapanese(said);
  for (const shape of japanese ? NOT_MAKER_JA : [NOT_MAKER]) {
    const no = shape.exec(said);
    const maker = no?.[japanese ? 2 : 1];
    if (!no || !makes(maker)) continue;
    const before = said.slice(0, no.index);
    const rest = `${before}${japanese && before && !/[、\s]$/.test(before) ? "" : " "}${said.slice(no.index + no[0].length)}`.replace(/^[\s,;.、。]+/, "").trim();
    // "No Kikkoman, Yamasa shoyu please": one maker and not the other.
    const leads = !before.trim() && /^\s*[,、.;]/.test(said.slice(no.index + no[0].length));
    if ((!japanese && !goodsIn(before).length && !leads) || !(goodsIn(rest).length || (leads && /miso|味噌/i.test(rest))) || cover(mend(tokenize(rest))).some(({ text }) => text === squeeze(maker!))) continue;
    const read = wholeMessage(rest);
    if (!read.found.length || read.alcohol || read.diet) continue;
    const plain = (rows: Found[]) => rows.map((one) => ({ ...one, subject: { ...one.subject, text: typed, crate: true } as Subject }));
    return { ...read, found: plain(read.found), other: { ...read.other, text: typed } as Subject, no: true, off: [...(read.off ?? []), maker!.trim()] };
  }
  return null;
}
const LIST_AFTER_NO = /^\W*(?:please\s+)?(?:cancel|skip|hold|drop|scratch|forget|remove)\s+(?:the\s+|all\s+)?(?!.*(?<![a-z])(?:needs?|wants?|send|please|pls|just|only|yes|also|plus|instead|add|get|keep|but|for|until|till?|order|give|bring|make|ok|okay|no|not|then|more|both|all)(?![a-z]))[a-z ]+,[a-z ,&]+[.!\s]*$/i;
function wholeMessage(typed: string): Result {
  prepare();
  const kind = byKind(typed);
  if (kind) return kind;
  const other = anotherMaker(typed) ?? notThisKind(typed) ?? notOrganic(typed);
  if (other) return other;
  // "Cancel the soba, udon, tofu and miso": all four may be off.
  if (LIST_AFTER_NO.test(typed.replace(HELLO, "").replace(/(?:[\s,.!]+(?:please|pls|plz|thanks?(?: you)?|thx|tnx|ty))+[\s.!]*$/i, "")) && goodsIn(typed).length > 2) return { found: [], other: { topic: "general", text: typed }, diet: true, no: true, left: true };
  if (WHICH_ONE.test(typed) && goodsIn(typed).length > 1) return { found: [], held: [], other: { topic: "general", text: typed } };
  // "Not a fan of curry. rice 5 cases" has no curry rice in it.
  const { text: about, asked } = withoutQuestions(typed);
  const written = settled(about);
  const theirs = whose(written);
  const quick = plainOrder(aboutThem(wantsMore(theirs.replace(HELLO, "").replace(HEADED, "") || theirs), false));
  if (quick) {
    const whole = (rows: Found[]) => rows.map((one) => ({ ...one, subject: { ...one.subject, text: typed } as Subject }));
    return ownAnswers(unpacked(typed, { ...quick, found: whole(quick.found), other: { ...quick.other, text: typed } as Subject, rest: quick.rest || asked || undefined }));
  }
  if (TICKED.test(typed) && typed.replace(TICK, "") !== typed) {
    const wanted = typed.replace(TICK, "").split(/[/,;、\n|]/).filter((part) => !/[\s:=-]+(?:n|no)\s*\.?\s*$/i.test(part));
    const never = typed.split(/[/,;、\n|]/).filter((part) => /[\s:=-]+(?:n|no)\s*\.?\s*$/i.test(part)).flatMap(goodsIn);
    const other: Subject = { topic: "general", text: typed };
    const { found, held } = search(wanted.join(", "));
    return { found: [], held: clear(held ?? found, never).map((one) => ({ ...one, subject: { ...one.subject, text: typed } as Subject })), other };
  }
  const order = tidy(written);
  const plain = wantsMore(whose(order.text)).replace(/\b(curry|カレー)([.。])\s*(?=rice|ライス)/gi, "$1$2\n");
  const first = noBeatsYes(plain, answered(plain));
  const [kept, keptBack] = order.gone.length ? [clear(first.found, order.gone), first.held && clear(first.held, order.gone)] : [first.found, first.held];
  const none = (order.gone.length || order.off) && !kept.length && !keptBack?.length;
  const [shown, waiting] = order.doubt ? [[], keptBack ?? kept] : [kept, keptBack];
  const read: Result = none ? { found: [], other: first.other, diet: true, no: true } : { ...first, found: shown, held: waiting, no: first.no || order.gone.length > 0 || order.off !== undefined || undefined, ...(order.also ? { also: [...(first.also ?? []), order.also], exact: false } : {}) };
  const own = (subject: Subject) => ({ ...subject, text: typed }) as Subject;
  const back = (rows: Found[]) => rows.map((one) => ({ ...one, subject: own(one.subject) }));
  const result = unpacked(typed, plain === typed ? read : { ...read, found: back(read.found), held: read.held && back(read.held), other: own(read.other) });
  if (asked && result.found.length) result.rest = true;
  return ownAnswers(!result.found.length && result.held === undefined && (result.diet || result.no) && !result.alcohol && !contents(typed) && (withoutHow(typed) === typed.trim() || refuses(withoutHow(typed))) ? { ...result, left: true } : { ...result, off: order.off && !none ? [...(leftOff(plain, result) ?? []), order.off] : leftOff(plain, result) });
}

/** "Mosa's - 4 cs udon", "P.O. 4471 - 12 bx rice", モサズ - 米4ケース: who is ordering, or the order's number. It isn't an item, and its dash isn't a minus. */
const WHOSE = /^\s*((?=[^\n]*?(?:\p{Lu}|\d|[\u3041-\u9fff]))[^\n,;、。!?]{1,40}?)\s*(?:\s[-–—－]\s*|[-–—－]\s+|[:：]\s*)(?=(?:(?:(?:we|i|please|pls)\s+)?(?:need|want|order|send)\s+)?\d|[\u3041-\u9fff]|(?<=['’]s\s*[-–—－:：]\s*)(?:no|skip|cancel)\s)/iu;
const ORDER_NUMBER = /^(?:p\.?\s?o\.?|purchase order|order|invoice|inv\.?|ref\.?|注文|発注|伝票)\s*(?:no\.?|number|num|番号)?\s*[#:]?\s*[a-z]{0,3}-?\d[\w-]*$/i;
/** Hotels here by the names people use, and words that make a name a place that orders. */
const HOTELS = /\b(?:hyatt|hilton|outrigger|dusit|westin|nikko|tsubaki|rihga|sheraton|leopalace|leo palace|crowne plaza|holiday (?:inn|resort)|onward|bayview|lotte hotel|marriott|pacific islands club)\b/i;
const VENUES = /\b(?:hotels?|resort|inn|restaurant|grill|caf[eé]|bar|kitchen|diner|bistro|bakery|deli|izakaya|eatery|tavern|pub|lounge|house|shoten|shokudo|mart|market|store|shop|catering|trading|sushi|bbq|steakhouse|canteen|cafeteria|church|school)\b/i;
const PLACE_JA = /^(?:ホテル|居酒屋|レストラン|食堂|割烹|鮨|寿司店|料亭|民宿|旅館|株式会社|有限会社)\S+|\S(?:ホテル|リゾート|レストラン|食堂|カフェ|商店|酒場|料理店|旅館|民宿|寿司店|鮨|[^\s米うどんそば魚八百酒]{2,}(?:屋|亭|庵))$|^(?:ザ・?)?(?:ハイアット|ヒルトン|アウトリガー|デュシット|ウェスティン|ウエスティン|ニッコー|ホテル日航|日航|ツバキ ?タワー|リーガ|シェラトン|レオパレス|クラウンプラザ|ロッテホテル|オンワード|マリオット)/;
/** "Hyatt Regency Guam, 10 cases of udon", 居酒屋たぬき、うどん2ケース: who is ordering, up to the first amount. */
function venue(typed: string): string {
  const [head = "", name = ""] =
    /^\s*([^\s\d,、。:：][^\d,、。:：;\n!?]{1,40}?)(?:さん)?(?:です|でございます|と申します)?\s*[,、。:：\n]\s*(?=\S)/u.exec(typed) ?? /^\s*([A-Za-z][A-Za-z'’&. ]{2,40}?)\s+(?:(?:here|needs?|wants?|orders?|ordering)[,:]?\s+)?(?=\d)/.exec(typed) ?? [];
  if (!head) return typed;
  const next = typed.slice(head.length);
  if (!goodsIn(next.split(/[,;、。\n]/)[0]!).length) return typed;
  const parts = cover(mend(tokenize(name)));
  if (/^(?:ハイアット|ヒルトン|アウトリガー|デュシット|ウェスティン|ウエスティン|ニッコー|シェラトン)[ァ-ヺー・ ]*(?:ホテル)?$/.test(name)) return next;
  if (isJapanese(name)) return PLACE_JA.test(name) && !/(?:用|向け|の|は|が|を|に)$/.test(name) && (goodsIn(name).every((word) => VENUE.test(word)) || /^(?:居酒屋|レストラン|食堂|割烹|鮨|寿司店|料亭)/.test(name)) && !parts.some(({ kind }) => kind === "other" || kind === "alcohol") ? next : typed;
  const known = HOTELS.test(name);
  const titled = /^(?:\p{Lu}[\p{L}'’&.]*|&|and|of|the|at|by)(?:\s+(?:\p{Lu}[\p{L}'’&.]*|&|and|of|the|at|by))+$/u.test(name);
  if (!known && !(titled && VENUES.test(name))) return typed;
  if (refuses(name)) return typed;
  // "Udon House, 3 cs nori" is a shop. "Fish Grill, 2 cs nori" is two things.
  if (/ (?:house|bar|shop|restaurant|caf[eé]|izakaya|hotel)$/i.test(name) && /[,:\n]\s*$/.test(head) && !parts.some(({ kind }) => kind === "alcohol")) return next;
  return parts.some(({ kind, text }) => (kind === "product" && !VENUES.test(text)) || kind === "alcohol" || kind === "other") ? typed : next;
}
function whose(said: string): string {
  const typed = venue(said);
  const [head = "", name = ""] = WHOSE.exec(typed) ?? [];
  const next = typed.slice(head.length).split(/[,;、。\n]/)[0]!;
  if (head && goodsIn(next).length && ORDER_NUMBER.test(name)) return typed.slice(head.length);
  // "Island Grill - 3 cs nori": a grill is on our list, and this one is a name.
  const parts = cover(mend(tokenize(name)));
  if (head && goodsIn(next).length && !refuses(name) && /^(?:\p{Lu}[\p{L}'’&.]*|&|and|of|the)(?:\s+(?:\p{Lu}[\p{L}'’&.]*|&|and|of|the))+$/u.test(name) && parts.some(({ kind }) => kind === "left" || kind === "place") && !parts.some(({ text }) => NAMED.has(text) || MAKERS.has(text))) return typed.slice(head.length);
  if (!head || !goodsIn(next).length || refuses(name) || cover(mend(tokenize(name))).some(({ kind, text }) => ["product", "attr", "elsewhere", "other", "alcohol", "not", "notAfter"].includes(kind) || NAMED.has(text) || MAKERS.has(text))) return typed;
  return typed.slice(head.length);
}
/** "No udon on the shelf, need 3 cases", 店頭に米がないので、3ケースお願いします: they have run out, so they want it. Only when nothing else is named after it. */
const NONE_LEFT = /(?<![a-z])(?:there(?:['’]s| is| are)\s+|(?:we|i)(?:['’]ve)?\s+(?:have|got)\s+)?no(?:\s+more)?\s+([^,.;!?\n]{2,40}?)\s+(?:left(?:\s+(?:on|in|at)\s+(?:the|our|my)\s+\w+)?|(?:on|in|at|behind)\s+(?:the|our|my)\s+(?:\w+\s+)?(?:shel(?:f|ves)|store|shop|kitchen|freezer|fridge|cooler|pantry|stockroom|storeroom|back|counter|walk-?in|restaurant))\s*(?=[,.;!]|\s(?:so|please|pls|need|send|can)\b)/i;
const NONE_LEFT_JA = /(?:(?:店頭|お?店|在庫|倉庫|棚|冷蔵庫|冷凍庫|厨房)(?:に|には|の)?(?:は|も)?)?([^\s、。にはがも]{1,14})(?:の在庫)?(?:が|は|も)(?:もう|全く|まったく)?(?:残って(?:い)?(?:ない|ません|おりません)|な(?:い|くなった|くなりました|くなって)|ありません|切れ(?:た|ました|て(?:い)?(?:る|ます|おります)))(?:ので|から|ため|為|。)[、\s]*/;
function wantsMore(text: string): string {
  const typed = text
    // "Rice and udon are out, please send more" wants them.
    .replace(/\s+(?:is|are|r)\s+(?:all\s+)?out(?=([.,;!\s].*)$)/is, (said, next: string) => (WANT_MORE.test(next) ? "" : said))
    .replace(LATER, (said, at: number) => (bareList(text.slice(0, at)) ? "" : said));
  const found = NONE_LEFT.exec(typed) ?? NONE_LEFT_JA.exec(typed);
  if (!found || !goodsIn(found[1]!).length) return typed;
  const next = typed.slice(found.index + found[0].length);
  const more = isJapanese(found[0]) ? /(?:\d|[一二三四五六七八九十]|もっと|追加).*(?:送|お願い|ください|下さい|届け|注文|欲し|ほし)/.test(next) : /^\W*(?:(?:so|and|please|pls|we|i|can|could|you|u)\s+)*(?:need|send|get|want|order|bring)\s+(?:me |us )?(?:\d|more|some|another|a (?:few|couple|case|box|bag))/i.test(next);
  if (!more || goodsIn(next).length || refuses(next)) return typed;
  return `${typed.slice(0, found.index)}${found[1]}${isJapanese(found[0]) ? "を" : ", "}${next.replace(/^[\s,.;!、。]+/, "")}`;
}
/** "Rice and udon, just the second one": which one that is, is theirs to say, so neither is shown. */
const WHICH_ONE =
  /\b(?:just|only)\s+(?:the\s+)?(?:first|second|third|fourth|1st|2nd|3rd|last|latter|former|other|top|bottom)(?:\s+(?:one|two|item|thing))?s?(?=\s*(?:$|[.,;!?\n]|please|pls|thank|thx))|\b(?:first|second|third|1st|2nd|3rd|last|latter|former|other|top|bottom)(?:\s+(?:one|two|item))?\s+only\b|(?<!\b(?:by|on|before|until|till?|after|from)\s)\bthe\s+(?:first|second|third|last|latter|former)(?:\s+(?:one|item))?(?=\s*(?:$|[.!?\n]|please|pls|thank|thx))|(?:[1-9１-９一二三四]\s*(?:番目?|つ目|つめ|個目|品目)|最初|最後|初め|はじめ|先|前|後|あと|上|下|左|右|前者|後者)(?:の)?(?:方|ほう|もの|やつ|品|商品)?(?:の)?(?:だけ|のみ)|\b(?:ichi|ni|san)banme (?:no )?(?:dake|nomi)|\b(?:ato|saisho|saigo|mae) no (?:hou |yatsu )?(?:dake|nomi)/i;

/**
 * A no beats a yes, whatever else was read. Every line on its way to the page has to be asked for by a thing nobody turned down:
 * what any part of the message rules out is counted here once more, from the message itself.
 */
function noBeatsYes(typed: string, result: Result): Result {
  if (!(result.found.length || result.held?.length)) return result;
  const goods = goodsIn(typed);
  if (byName(typed) || goods.length < 2 || !(result.no || refuses(typed))) return result;
  const denied = turnedDown(typed);
  if (!denied.length) return result;
  const asked = ({ line: { id } }: Found) => {
    const own = goods.filter((word) => DICTIONARY.get(word)?.hits.some((hit) => hit.id === id));
    return !own.length || own.some((word) => !denied.some((no) => sameThing(no, word)));
  };
  const [found, held] = [clear(result.found.filter(asked), denied), result.held && clear(result.held.filter(asked), denied)];
  return !found.length && !held?.length ? { found: [], other: result.other, diet: true, no: true } : { ...result, found, held: found.length ? undefined : held, no: true };
}
/** Everything of ours that any part of the message says no to. */
function turnedDown(typed: string, loosely = false): string[] {
  const denied = [...struck(typed).gone];
  const clauses = spell(typed).said.split(/[,;、。!！?？\n]+|\.(?=\s|$)|\bbut\b|(?:です|ます)が|ので/i);
  clauses.forEach((clause, i) => {
    const named = goodsIn(clause);
    if (!named.length || byName(clause)) return;
    if (refuses(clause)) denied.push(...(takeOut(clause)?.denied ?? (named.length === 1 && understood(clause) ? named : [])));
    // Good enough to say it was left off, when nothing after it asks for it again.
    const after = clauses.slice(i + 1).flatMap((next) => goodsIn(next));
    if (loosely && named.length === 1 && after.every((word) => !sameThing(word, named[0]!)) && (refuses(clause) || (isJapanese(clause) && JA_AGAINST.test(clause.replace(TASTES, ""))))) denied.push(named[0]!);
  });
  return denied;
}
/** "Unagi not frozen", 冷凍ではない鰻: they want the unagi, and say how it should come. */
const HOW_IT_COMES =
  /[\s,;(（]*\b(?:(?:but\s+)?(?:not|never|isn['’]?t)(?: (?:be|been|the))?[\s-]+(?:frozen|fresh)|non[\s-]?(?:frozen|fresh)|no (?:frozen|fresh)(?=\s*(?:$|[.,;!?\n]|please|pls|thanks))|unfrozen)\b[)）]?|[、,\s(（]*(?:冷凍品?|生)(?:(?:では|じゃ|で)な(?:い|く)(?:もの|の)?|以外の?|は不要|(?:なし|無し|抜き|ぬき)[での]?)[)）]?/gi;
/** 冷凍品はいりません。うどんだけ: no frozen goods, and the udon. */
const NOT_KEPT_JA = /(?:冷凍|常温)(?:食品|品|の(?:もの|商品))?(?:は|が|も)?(?:不要|(?:い|要)ら(?:ない|ん)|(?:い|要)りません|必要(?:ない|ありません)|なし|無し|抜き|結構)/g;
/** "Udon but not frozen tuna" is different: that's a no to the tuna. */
function withoutHow(typed: string): string {
  return typed.replace(HOW_IT_COMES, (how, at: number) => {
    const next = typed.slice(at + how.length).split(/[,.;\n、。]/)[0]!;
    return /\b(?:not|never|isn['’]?t)\b/i.test(how) && goodsIn(next).length && goodsIn(typed.slice(0, at)).length ? how : " ";
  }).trim();
}
function leftOff(typed: string, result: Result): string[] | undefined {
  const thing = withoutHow(typed);
  if (thing !== typed.trim()) return refuses(thing) ? leftOff(thing, result) : undefined;
  return namedOff(typed, result);
}
/** What they named that the page neither shows nor quotes, as they wrote it. */
function namedOff(typed: string, result: Result): string[] | undefined {
  const rows = result.found.length ? result.found : (result.held ?? []);
  if (!rows.length || !(result.no || result.held || SWAPS.test(typed) || refuses(typed)) || byName(typed)) return undefined;
  const denied = turnedDown(typed, true);
  const shops = [...typed.matchAll(SHOP)].map((shop) => [shop.index, shop.index + shop[0].length] as const);
  const pieces = cover(mend(tokenize(typed)));
  const named: { from: number; to: number }[] = [];
  pieces.forEach(({ kind, text, entry, tokens }, i) => {
    const [from, to] = [tokens[0]!.from, tokens.at(-1)!.to];
    if (kind !== "product" || MAKERS.has(text) || VENUE.test(text) || NASHI.test(text) || / nashi$/.test(text) || shops.some(([start, end]) => from >= start && to <= end)) return;
    // "Rice for sushi" asks for rice.
    const no = denied.some((word) => sameThing(word, text));
    const serves = pieces.slice(0, i).filter((piece) => piece.kind !== "filler" && piece.kind !== "light").at(-1)?.kind === "link" && !/\b(?:loaded|stocked|overloaded|swimming|drowning)\s+(?:up\s+)?\w+\s+(?:the\s+)?$/i.test(typed.slice(0, from));
    if (!no && (serves || entry!.hits.some(({ id }) => rows.some((one) => one.line.id === id)))) return;
    if (result.also?.some((part) => part.includes(typed.slice(from, to)))) return;
    const last = named.at(-1);
    if (last && /^ $/.test(typed.slice(last.to, from))) last.to = to;
    else named.push({ from, to });
  });
  const seen = new Set<string>();
  const words = named.map(({ from, to }) => typed.slice(from, to)).filter((word) => !seen.has(squeeze(word)) && seen.add(squeeze(word)));
  return words.length ? words : undefined;
}

function answered(typed: string): Result {
  if (browses(typed)) return { found: LINES.map(({ id }) => row(id, typed, true)), other: { topic: "general", text: typed }, exact: true, browse: true };
  // プラスチック -容器 isn't the name プラスチック容器.
  const name = byName(typed) && !/\s[-−–‐—－]\S/.test(typed);
  // "Soybeans -whole fish": the word in between only says which fish.
  const typedPlainly = typed
    // "Udon -iced coffee": the dash is about the coffee, whatever stands between.
    .replace(/(\s[-−–])((?:[a-z'’]+\s+){1,2}?)(?=[a-z])/gi, (said, dash: string, between: string, at: number) => {
      const next = typed.slice(at + said.length).split(/[,;.\n]|\s[-−–]/)[0]!;
      const first = cover(mend(tokenize(next)))[0];
      return first?.kind === "product" && !goodsIn(between).length && !/^(?:need|want|send|please|pls|and|or|for|by|with|to|plus|also)\b/i.test(between) && goodsIn(`${between}${next}`).length === goodsIn(next).length ? dash : said;
    })
    .replace(/(\s[-−–])(?:whole|fresh|frozen|raw|large|small|big|hand|face|bath)\s+(?=[a-z])/gi, "$1");
  const { rest: kept, gone } = name ? { rest: typed, gone: [] } : struck(typedPlainly);
  const ordered = name ? kept : aboutThem(kept, gone.length > 0);
  if (gone.length && !goodsIn(ordered).length && leftover(ordered) === null) return { found: [], other: { topic: "general", text: typed }, diet: true, no: true };
  const { said: spelled, undo } = name ? { said: typed, undo: [] } : spell(ordered);
  // Who is writing comes off first: there is a grill in "Coco Grill".
  const said = spelled.replace(INTRO, "$1") || spelled;
  const sifted = byName(said) ? null : sift(said);
  const asked = (sifted ? sifted.rest : said).replace(/^\s*(?:やっぱり|やはり|やっぱ)\s*(?=\S+?(?:だけ|のみ))/, "") || said;
  let result = hold(asked, answer(asked));
  const denied = [...gone, ...(sifted?.denied ?? [])];
  if (denied.length) {
    const found = clear(result.found, denied);
    const held = result.held && clear(result.held, denied);
    const none = !found.length && !held?.length;
    result = none ? { found: [], other: result.other, diet: true, no: true } : { ...result, found, held: found.length ? undefined : held, no: true };
  }
  if (asked === typed) return result;
  const own = (subject: Subject) => ({ ...subject, text: typed }) as Subject;
  const back = (text: string) => undo.reduce((now, [after, before]) => now.replace(after, before), text);
  return { ...result, found: result.found.map((one) => ({ ...one, subject: own(one.subject) })), held: result.held?.map((one) => ({ ...one, subject: own(one.subject) })), other: own(result.other), also: result.also?.map(back) };
}

/** A shop is named after its food: ラーメン屋, 餃子の店, "udon shop". The food in its name isn't an order. */
const SHOP = /(?:[^\s、。,.をにがはでのと]{0,10}|[^\s、。,.をにがはでのと]{1,10}の)(?:屋|店|食堂|酒場|レストラン|カフェ|喫茶|バー|バル|ホテル|キッチン|フードトラック|キッチンカー)(?:さん)?|\b(?:[\w'’-]+ ){0,2}(?:shop|store|restaurant|cafe|café|diner|bar|izakaya|bistro|eatery|bakery|kitchen|food ?truck|hotel|place|joint|stand|deli)\b/giu;
const OPENS =
  /開(?:き|く|い|け|こ|業|店|設|始)|始め|オープン|出店|(?:店|屋|を|も)(?:を)?出(?:し|す)|引き?継|継(?:ぎ|い|ぐ)|独立|経営|営業|営んで|営む|改装|改築|移転|移っ|立ち上げ|準備中|準備して|工事中|仕入れ?先を(?:お)?探し|\b(?:(?:re)?open(?:ing|ed|s)?|start(?:ing|ed)?|launch(?:ing|ed)?|tak(?:e|es|ing|en) over|took over|run|runs|own|owns|manag(?:e|es|ing)|inherit(?:ed|ing)?|bought|renovat(?:e|ing|ed)|mov(?:ed|ing))\b/i;
/** What a cook or a guest can't have, and anything that turns a thing down, is never only about the shop. */
const NOT_ONLY_THEM = /ビーガン|ヴィーガン|ベジ|菜食|精進|ハラ[ルー]|コーシャ|グルテン|アレル|閉|以外|\b(?:no|not|never|without|except|but|clos\w*|stop\w*|cancel\w*|hold|instead|out of|don'?t|won'?t|isn'?t|aren'?t)\b/i;
/** 新しいラーメン屋を開きます。麺と醤油を相談したいです: the first sentence says who is asking, so only the second is read. */
function aboutThem(typed: string, always: boolean): string {
  let rest = "";
  for (const sentence of typed.match(/[^。.!！\n]*(?:[。.!！\n]+\s*|$)/g) ?? []) {
    let [end, at] = [0, 0];
    for (const [clause] of sentence.matchAll(/.*?(?:ので|ため|(?:あた|当た)(?:り|って)|(?:です|ます|した)が|けど|[、,;]|(?=[。.!！\n]|$))[、,;]?\s*/gs)) {
      if (!clause) break;
      // One letter from オーブン.
      const own = clause.replace(SHOP, " ").replace(/オープン/g, " ");
      const said = clause.normalize("NFKC");
      if (goodsIn(own).length || /[?？]/.test(said) || NOT_ONLY_THEM.test(said) || contents(said) || JA_AGAINST.test(said.replace(/たばかり/g, "た")) || refuses(own)) break;
      at += clause.length;
      // "We're a sushi shop", 寿司屋です, says as much as opening one does. "Kitchen" on a line of its own is on the list.
      const shop =
        own !== clause &&
        (/^\s*(?:です|でございます|と申します|の者です)(?:が|けど)?[、,\s]*$|^\s*(?:(?:hi|hello|hey)[\s,!]*)?(?:we(?:['’]?re| are)|this is|i['’]?m(?: at| with| from)?)\s*(?:an?|the)?[\s,]*$/i.test(own) || (!own.trim() && clause === sentence.replace(/[.。]\s*$/, "") && clause !== sentence && !DICTIONARY.has(squeeze(clause))));
      if (shop || (OPENS.test(said) && (isJapanese(said) || own !== clause || /\bopen/i.test(said)))) end = at;
    }
    rest += sentence.slice(end).replace(end ? /^[。.!！\s]+/ : /^(?!)/, "");
  }
  // With nothing after it, the shop is all there is to go on, unless they have just taken something off the order.
  return rest !== typed && (always || goodsIn(rest).length) ? rest.trim() : typed;
}

/** More makers buyers name beside a product. The product comes up as the closest line, and the page never says whose it is. */
const BRANDS = list(
  "qp, vermont, java, kokumaro, torokeru, lee, kum, kee, oi, ooi, kit, kat, kitkat, kadoya, kuki, maruhon, takemoto, somi, yamamori, momoya, dashida, hondashi, shimaya, kanemasa, kayanoya, kuze, fuku, nakano, uchibori, marukan, marukin, morita, shoda, hinode, fundokin, higashi, takara, kikkoman, ikari, oliver, kagome, kewpie, heinz, delmonte, mccormick, tabasco, sriracha, huy, fong, maggi, knorr, daikin, shinmei, zenrakuji, koda, kagayaki, tsuru, mai, yume, sekka, akita, shinode, lundberg, calrose, hinomaru, himawari, marufuku, sunaoshi, itsuki, hakubaku, akagi, shimadaya, tablemark, katokichi, ajikan, nichirei, maruha, nichiro, nissui, kyokuyo, trident, laoban, nongshim, samyang, ottogi, paldo, acecook, myojo, sapporo, ichiban, ichiran, ippudo, bibigo, pulmuone, morinu, mori, vitasoy, nasoya, azumaya, sagamiya, takano, mizkan, okame, shirakiku, wel, pac, welpac, jfc, dynasty, nishimoto, roland, ohsawa, muso, clearspring, yutaka, hime, ohmoriya, nico, niconico, koasa, takaokaya, hokkai, marukai, futaba, oshima, urashima, mishima, marumiya, ajishima, georgia, wonda, dydo, pokka, sangaria, kagome, doutor, ucc, agf, blendy, maxim, nescafe, lipton, ippodo, marukyu, koyamaen, aoi, encha, ogura, hatakosen, hichew, pocky, pretz, koala, lotte, meiji, umaibo, yaokin, bourbon, kasugai, kameda, amanoya, befco, sanko, seiki, ricola, tirol, ezaki, kracie, uha, oyatsu, calbee, jagariko, jagabee, tohato, koikeya, imuraya, maeda, akafuji, benihaze, misono, masahiro, victorinox, wusthof, benriner, oxo, vitamix, hario, kalita, iwatani, nichiban, kleenex, clorox, colgate, pantene, tsubaki, biore, magiclean, kirei, senka, rohto, daiso, muji, reynolds, ziploc, saran, dixie, solo",
);
/** The same in Japanese, for the names a kana reader would take for something else. */
const BRANDS_JA = /ハウス(?:食品)?|バーモント|ジャワ|こくまろ|ゴールデンカレー|とろける|ブルドッグ|ブルドック|オタフク|おたふく|にんべん|かどや(?:製油)?|カドヤ|九鬼|マルホン|桃屋|理研|リケン|永谷園|ミツカン|キッコーマン|ヤマサ|ヒゲタ|ヒガシマル|フンドーキン|盛田|正田|タカラ|宝(?=本?みりん)|日の出|カゴメ|キユーピー|キューピー|デルモンテ|ハインツ|エスビー|S&B|ヤマキ|マルトモ|シマヤ|茅乃舎|内堀|マルカン|イカリ|オリバー|マルちゃん|サッポロ一番|明星|エースコック|五木|はくばく|島田屋|シマダヤ|テーブルマーク|ニチレイ|マルハニチロ|ニッスイ|極洋|味の素|大塚|伊藤園|サンガリア|ダイドー|ポッカ|キーコーヒー|ブレンディ|ネスカフェ|リプトン|一保堂|辻利|明治|森永|グリコ|ロッテ|ブルボン|亀田(?:製菓)?|三幸|カルビー|湖池屋|東ハト|井村屋|花王|ライオン|資生堂|ツバキ|ビオレ|アタック|クレラップ|サランラップ|リード|貝印|ダイソー|大森屋|白子|山本山|丸美屋|三島|タカノ|おかめ|くめ納豆|さとの雪|森永|ふじっこ|フジッコ|柳屋|紀文|カネテツ/g;

const NAMED = new Set([
  ...BRANDS,
  ...  list(
    "spider, spot, melamine, stainless, porcelain, nonstick, silicone, acrylic, enamel, cast, iron, bamboo, granite, teflon, rubber, kikkoman, yamasa, higashimaru, mizkan, kewpie, kewpi, ajinomoto, nissin, maruchan, sapporo, itoen, ito, en, ucc, calbee, meiji, morinaga, glico, lotte, bourbon, kameda, marukome, hikari, hanamaruki, otafuku, bulldog, house, s, b, ebara, daisho, nagatanien, marutai, myojo, hime, shirakiku, nishiki, tamaki, kokuho, tamanishiki, yamamotoyama, riken, ninben, yamaki, marutomo, kagome, suntory, asahi, kirin, pocari, sweat, calpico, calpis, yakult, zojirushi, tiger, shun, global, tojiro, shiseido, lion, kao, unicharm, spam, cheerios, truffle, truffles, santoku, gyuto, nakiri, bath, robe, mixing, husk, custom, contain, contains, source, camp, stackable, microwave, microwavable, safe, rolled, omakase, lacquer, lacquered, chance, wa, ga, wo, o, no, to, ya, de, mo, ni, ka, desu, desuka, masu, kudasai, onegai, onegaishimasu, shimasu, arimasu, arimasuka, gozaimasu, gozaimasuka, imasu, imasuka, hoshii, hoshiidesu, kaitai, kaitaidesu, chumon, chuumon, mitsumori, nedan, hitsuyou, hitsuyo, kakaku, ikura, ikuradesuka, sumimasen, konnichiwa, konnichi, arigatou, arigatou gozaimasu, sagashite, sagashiteimasu, sagashitemasu, utte, okutte, todokete, haitatsu, zaiko, toriatsukai, hako, fukuro, ko, hon, mai, pakku, kesu, keesu, kyou, ashita, raishu, raishuu, konshu, konshuu, getsuyoubi, kayoubi, suiyoubi, mokuyoubi, kinyoubi, doyoubi, nichiyoubi, made, madeni, made ni, kara, gyomuyo, gyoumuyou, reito, reitou, nama, shinsen, shinsenna, kokusan, shokuhin, shokuzai, nihon, nihonsan, resutoran, izakaya, hoteru, mise, you, yo, ichi, san, shi, go, roku, nana, hachi, kyu, kyuu, ju, juu, nin, bun, donna, dore, nani, dono, oishii, live, dake, nomi, resutoran, tsukau, hoteru, raigetsu, kongetsu, kome, okome, dispenser, refill, entrance, lobby",
  ).map((word) => word.toLowerCase()),
]);
/** The ordinary words of asking and ordering in Japanese, beyond those already on the lists above. Nothing here can turn a sentence into a "no". */
const ORDINARY = /(?:の)?(?:やつ|もの)(?=[\s。、]|$)|(?:しゃぶしゃぶ|すき焼き|鍋|おでん|巻き寿司|手巻き|どんぶり|まかない)用(?:に|の)?|(?:使い|出し|食べ|買い|仕入れ|試し)たい(?:そう|とのこと|みたい|よう)です|(?:好き|おいし|美味し)そうな|(?:精米し|炊き|焼き|揚げ|打ち|挽き|でき)たての?|\d+人前(?:のを|の|を)?|新しく来た|料理長が|(?:量は)?(?:少なめ|多め|普通)で(?:大丈夫|いい|結構)です|(?:(?:昨日|先日|今朝|先ほど|さっき)(?:お)?)?(?:電話|メール|連絡)(?:を)?した(?:者|もの)(?:です)?が?|(?:取り|受け取り|引き取り)に(?:行(?:け|き)ます|伺(?:い|え)ます|行きたい(?:です)?)|何(?:本|個|箱|袋|枚|キロ|ケース)から|卸して|(?:もらえ|いただけ|頂け|くれ)(?:ます|る)(?=[?？]|$)|(?:って|は)?(?:無理|むり)(?:です|でしょう)?か|(?:辛|甘|高|大き|小さ|重|濃|しょっぱ)くない|(?:タモン|タムニング|デデド|ハガニア|アガニア|アガナ|マンギラオ|バリガダ|ジーゴ|イゴ|アガット|メリッソ|イナラハン|ハーモン|サイパン|ロタ|テニアン|グアム)(?:市|村|地区)?(?:内)?(?:です|の|で|にある|に|へ|まで|から)?|(?:小さな|小さい|新しい)?(?:お店|店|居酒屋|食堂|カフェ|レストラン|料理店|ホテル)(?:を|の者|です)|(?:を)?(?:やって|営んで|経営して|営業して|始めて|開いて)(?:い|おり)?ます|お?間に合い?ます(?:でしょう)?か|探して(?:おり|い)?ます|探しています|探しております|お?見積(?:もり|り)?(?:を)?(?:お願い(?:いた|致)?します|(?:いただ|頂)けますか|ください|下さい)?|(?:を)?(?:お願い(?:いた|致)?し(?:ます|たいです?)|お願いでき(?:ます|る|ません)(?:でしょう)?か)|(?:お)?取(?:り)?扱(?:い)?(?:は|が|って)?(?:あり|ござい|い|おり)?(?:ます|ません)?(?:でしょう)?か|(?:お)?取(?:り)?扱(?:い)?|(?:いただ|頂)け(?:ます|る|ません)(?:でしょう)?か|(?:いただ|頂)きたい(?:です|のですが|と思(?:います|っております))?|(?:可能|大丈夫)でしょうか|可能ですか|でしょうか|ありませんか|ございませんか|いませんか|おりませんか|(?:送|届け|配達し|納品し|用意し|手配し|入荷し|仕入れ|注文し|購入し|買)(?:っ)?(?:て)?(?:もらえ|いただけ|頂け|くれ)(?:ます|ません)か|(?:送|届け|配達|納品|用意|手配|入荷|注文|発注|購入|輸入|供給|提供)(?:は)?(?:して|し|でき|される|予定|可能)?(?:ます|ません)?か|(?:注文|発注|購入|手配|仕入れ|用意|配達|納品|検討|予約|相談)(?:を)?(?:したい|希望|をお願い)(?:です|のですが|と思います|と考えています)?|(?:を)?希望(?:します|しております|です)?|買(?:いたい|えます|える)|使(?:いたい|います|う|用)(?:です)?|欲しい(?:のですが|んですが)|ほしい(?:のですが|んですが)|(?:が)?必要(?:です|なのですが|になりました|としています)?|(?:お)?いくら(?:ですか|でしょうか|くらい|ぐらい|します)?|(?:どんな|どのような|どの|どれ|どちら|どこ|いつ|なに|何)(?:が|で(?!す)|に|まで)?|(?:お)?(?:値段|価格|料金|納期|送料|在庫|種類|サイズ|規格|数量|賞味期限|産地)(?:は|を|が|と|も)?|見せて(?:ください|下さい|いただけますか|もらえますか|ほしいです)?|教えて(?:ください|下さい|いただけますか|もらえますか|ほしいです)?|知りたい(?:です)?|(?:すぐ|早め|なるべく早く|できるだけ早く|至急)(?:に)?|(?:よろしく|宜しく)(?:お願い(?:いた|致)?します)?|(?:いつも)?お世話に(?:なっております|なっています|なります)|はじめまして|初めまして|おはようございます|こんばんは|ありがとうございます|お?問い?合わせ|(?:新規)?(?:開店|開業|オープン)(?:予定|します)?|(?:日本食|和食|寿司|ラーメン)?(?:レストラン|店|屋|居酒屋)(?:で|用|を|です)|ホテル(?:で|用|の)|(?:毎|今|来)(?:日|週|月|年)|(?:月|週)に?\d+回|第\d週|約|およそ|(?:お)?弁当用|(?:お)?子(?:様|供|ども)(?!会)(?:たち|達)?(?:用|向け)?|(?:業務|家庭|贈答|鍋|刺身|寿司|揚げ物|煮物|サラダ|朝食|宴会|客室)用(?:の|に)?|(?:一番|いちばん)?(?:安い|高い|大きい|小さい|大きな|小さな|太い|細い|厚い|薄い|甘い|辛い|濃い|長い|短い|軽い|丸い|白い|赤い|黒い|青い|新しい|古い|美味しい|おいしい|良い|よい)|(?:冷たい|温かい|あたたかい)|人気(?:の)?|おすすめ(?:の)?|お勧め(?:の)?|定番(?:の)?|本格的?(?:な)?|高品質(?:な)?|上質(?:な)?|普通(?:の)?|[一二三四五六七八九十百]+(?:箱|袋|本|個|枚|人|名|キロ|ケース|パック|缶|セット|丁|玉|匹|尾)|(?:お)?(?:ひと|ふた|み|よ)つ|(?:少し|たくさん|多め|少なめ)(?:に)?|(?:いろいろ|色々)(?:な)?|(?:ほか|他)に(?:も)?|(?:もらえ|いただけ|頂け|くれ)(?:ます|る)か|それ(?:と|から)|サンプル|見本|(?:お)?いくつ(?:から)?|新しく|(?:お)?店を(?:開く|開きます|開ける|出す)(?:ので|ため|予定)?|(?:初|はじ)めて|パーティー|イベント|結婚式|宴会|ずつ|の件(?:です(?:が|けど)?|で|について)?|ご?連絡(?:しました|いたしました|します|いたします)?|定期(?:的)?(?:に)?|(?:と|を)?(?:考えて|検討して)(?:います|おります)|検討中(?:です)?|できれば|可能であれば|(?:が)?(?:もう)?(?:なくなっ|足りなくなっ|切れてしまっ|なくなってしまっ)た(?:ので|ため)|メーカー|銘柄|ブランド|産地|原産国|原材料|成分|保存方法|(?:賞味|消費)期限|入数|入り数|単価|卸値|卸価格|割引|予算|合計|詳細|詳しく|情報|案内|資料|一覧|リスト|写真|メニュー(?:用)?|(?:入荷|発送|配送|出荷|到着)(?:予定|日|状況)?|状況|対応|確認|最低注文数(?:量)?|最小ロット|(?:注文|発注)(?:を)?(?:します|する予定)|(?:大き|小さ|厚|薄|太|細|辛|甘|濃い|安|早)め(?:の|に|で)?|(?:お)?(?:子ども|子供)(?!会)(?:たち|達)?(?:に|が|の|用|向け)?|(?:に|で|を|が)?(?:使う|使える|出す|出せる|置く|作る|作れる|食べる|食べられる|飲む|飲める|配る|合う|入れる|盛る|のせる|乗せる|添える|並べる|贈る|炊く|揚げる|焼く|煮る|提供する)(?=[^\s。、]|$)|[\d一二三四五六七八九十]+[百千万](?:箱|袋|本|個|枚|膳|食|人)?|\d+つ(?:ほど)?|送る|場合(?:の|は|に)?|(?:子供|子ども|町内|忘年|新年|歓迎|送別|懇親|運動|食事)会|(?:社員|修学|団体)旅行|(?:お)?問屋|(?:お)?食事|の具|いつも(?:の)?|前回と同じ|同じ(?:もの)?|先週と同じ|追加(?:で)?|続けて|引き続き|カット(?:して|済み)?|\d+(?:人前|ロール)|人前|ロール|まとめて|頃|ごろ|届(?:き|く)(?:ます)?|(?:なくな|切れ)りそう(?:です)?|お願いしたい(?:のですが|です)?|あと(?=[^はで])|それぞれ|あわせて|合わせて|一緒に|(?:見|食べ)てみたい(?:です)?|売って(?:い)?ます(?:か)?|置いて(?:い)?ます(?:か)?|扱って(?:い)?ます(?:か)?|(?:が)?あれば|(?:なら|でも)?(?:可|OK)/g;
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
const SAFE_WHOLE = /\bcan (?=the \w+ (?:be )?(?:ship|shipped|sent|travel|go|get|make it|come|fly) (?:to|by|on|in)\b)|\b(?:is it |not )?too late to (?:add|order)\b|\b(?:call|text|email) (?:me|us|her|him) back\b|\bswing by\b|\b(?:hunting|searching|shopping) for\b|\b(?:checking|wondering|asking|seeing) (?:whether|if)\b|\bbull-?\s?dog\b|\bin different$|\bdifferent (?:sizes?|kinds?|types?|colou?rs?|flavou?rs?|brands?)\b|\b(?:you|u|ya)(?: guys| all)? still (?:have|carry|sell|got)\b|\b(?:just|recently|newly) open(?:ed)?\b|\blately\b|\b(?:its|it's|this is|i'?m|my name is) [a-z]+ (?:from|at|with|here)\b/gi;
const NAMED_SELF = String.raw`\b(?:[Ii]t['’]?s|[Tt]his is|[Ii]['’]?m|[Mm]y name is)\s+(?:(?:[Cc]hef|[Mm]rs?\.?|[Mm]s\.?)\s+[A-Za-z][\w'’]+|[A-Z][\w'’]+(?:\s+[A-Z][\w'’]+)?)(?:\s+(?:from|at|with|here|of|over at)\b(?:\s+(?:the\s+)?[A-Z][\w'’]+){0,4})?`;
/** "It's Chef Tony from Nikko": who is writing, or whose party it is. Only a capital letter or a title makes it a name. */
const BY_NAME = new RegExp(String.raw`${NAMED_SELF}|\b[Cc]hef\s+[A-Z][\w'’]+(?:\s+here\b)?|\b[A-Z][\w'’]+ here\b|\b(?:from|at|for)\s+(?:the\s+)?[A-Z][\w'’]+(?:\s+[A-Z][\w'’]+){0,3}['’]s(?=\s|$)`, "g");
const INTRO = new RegExp(`(^|[.!?\\n]\\s*)(?:(?:[Hh]i|[Hh]ey|[Hh]ello|[Gg]ood (?:morning|afternoon|evening)|[Hh]afa [Aa]dai)(?: there| all| team)?[\\s,!.]+)?(?:${NAMED_SELF})\\s*(?:[.!,\\n]|$)\\s*`, "g");
/** "Miso and I are finished": the part after "and" is a sentence, not a second item we don't list. */
const SENTENCE = /^\W*(?:i|we|it|they|he|she|that|this)\s+(?:am|are|is|was|were)\b/i;
/** A picture that turns a thing down. */
const TURNED_DOWN = /[👎🙅🤮🤢🛑⛔🚫❌😡😤🗑]/u;
/** Japanese that turns a thing around, in whatever sentence it stands. "Running low" and "is there" don't. */
const JA_AGAINST =
  /(?<!少|すく|足り|切れ|もったい)な(?:い(?!ですか|でしょうか|か[?？。、\s]|かな)|かった|くて)|(?<!すみ)ません(?!か|でしょうか)|また(?:今度|次回|の機会)|飽き|懲り|こりごり|うんざり|さよなら|さらば|お別れ|まず[いか]|臭|(?<!豆)腐|壊|傷|古く|違(?!い)|間違|余っ|余り|多すぎ|過ぎ|すぎ|十分|充分|間に合(?!い?(?:ます|う)(?:でしょう)?か)|足りて|たくさんあ|山ほど|だらけ|ばかり|困|迷惑|文句|不評|不人気|売れ残|残(?:す|る|され|って)|代わり|替え|変え|切り替|交換|廃|処分|返[品金却]|苦情|解約|キャンセル|卒業|引き取|引き上げ|下げて|片付|持ち帰|捨|戻|減ら|控え|休み|休む|やめ|止|終わ|別の(?:店|会社|業者)|よそ|ほか(?:の(?:店|会社|業者)|で)|他(?:の(?:店|会社|業者)|で|社)|隣|ライバル|忘れて|勘弁|遠慮|脱|反対|アンチ|禁|怖|具合|体調|お腹|アレル|届きました|買ったばかり|もらって(?:い)?ます|自前|持参|保留/;
/** Ends by asking for the thing. */
const JA_ASKS =
  /(?:\d+\s?(?:箱|ケース|袋|本|個|枚|パック|缶|膳|丁|匹|尾|切れ|束|瓶|kg|g|キロ|グラム|リットル)(?:です|ほど|くらい|ぐらい|分|だけ|で)?|お願い(?:いた|致)?(?:します|したい(?:です|のですが)?|できますか|できますでしょうか)|(?:ください|下さい)(?:ますか|ませんか)?|(?:欲|ほ)しい(?:です|のですが|んです(?:が|けど)?)?|伺います|がいい(?:です)?|ま(?:す|せん)(?:でしょう)?か(?:ね)?|(?:でしょう|です)か|探して(?:い)?(?:ます|おります|る(?:んです|のです)(?:が|けど)?)|見せて(?:もらえますか|いただけますか)?|(?:買|使|食べ|頼み|仕入れ|注文し|試し|作り|出し|飲み|見|知り|ておき|置き|並べ|始め|揃え)(?:い)?たい(?:です|のですが|んです(?:が|けど)?|と思(?:って(?:い)?ます|います))?|(?:要|い)ります|必要(?:です|なんです|なのですが)?|いくら(?:です|くらい|ぐらい)?か?|(?:ある|ない|買える|もらえる|できる)(?:かな)?[?？])[。.!！?？〜～、\s]*(?:よろしく(?:お願いします)?[。!！]*)?$/;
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
  return said.replace(/\be[- ]mail/gi, "email").replace(BY_NAME, " ").replace(SAFE_WHOLE, " ").replace(/\b(?:less|fewer|more) than (?=\d)|\benough (?=.*\bfor \d)/gi, "");
}
/** What is left of a Japanese part once everything that is plainly searching or ordering is taken out. */
function strange(part: string, matched: boolean, refusal: boolean, asks: boolean): boolean {
  if (!isJapanese(part)) return false;
  const written = part.normalize("NFKC");
  if (HAVE.test(written)) return true;
  if (asks) return false;
  const rest = written.replace(BRANDS_JA, (name, at: number) => (DICTIONARY.has(squeeze(name)) ? name : at ? "、" : "")).replace(POLITE, " ").replace(ORDINARY, " ");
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
  if (TURNED_DOWN.test(typed) || /\bugh+\b|\b(?:ni|mo|wa) aki(?:ta|mashita|teru|teiru|teimasu)\b/i.test(typed) || /[、,，\n]\s*(?:(?:なし|無し)\s*(?:$|[、。,，.\n])|nashi\s*[.!]?\s*$)/i.test(typed)) return { found: [], held: [], other: result.other };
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
  const knows = (word: string) => OURS.has(word) || OURS.has(single(word)) || NAMED.has(word);
  const doubtful =
    unsureWords(open.map(({ english }) => english).join(", "), knows, open.map(({ english }) => english), holds).length > 0 ||
    open.some(({ text, matched }) => strange(text, matched, refusal, asks));
  return doubtful ? { found: [], held: toShow(result.found, open, holds, knows, refusal), other: result.other } : result;
}
interface OpenPart {
  text: string;
  matched: boolean;
  english: string;
}
/** Something of ours, asked for: "item" stands for it by then. */
const ASKED_FOR = /\b(?:needs?|wants?|get(?: me| us)?|send(?: me| us)?|like|love|order|looking for|have|carry|sell|got|bring|add) (?:[\w'’]+ ){0,3}item\b|\bitem(?: [\w'’]+){0,2} (?:please|pls|plz)\b/i;
/** What may mean "not this one" in Japanese: it's for later, it came last time, there is still some. */
const JA_DOUBT = /まだ|また(?!は)|今度|次回|後(?:で|に|回)|あとで|以前|前回(?!と同じ)|先日|先週(?!と同じ)|昨日|もう|しばらく|当面|当分|一旦|いったん|待|見送|けど|ですが|ますが|ましたが|でした|ました/;
const ROMAJI_DOUBT = /\b(?:wa|mo)\b(?!.*\b(?:ka|kudasai|onegai\w*|hoshii\w*)\W*$)/i;
/** "Show what we matched" never brings back what they may have ruled out: only the parts that read plainly by themselves, and none if a part that doesn't could be about any of them. */
function toShow(found: Found[], parts: OpenPart[], holds: (text: string) => boolean, knows: (word: string) => boolean, refusal: boolean): Found[] {
  // Two parts can read the same once their goods are "item", so each carries its place in spaces.
  const placed = parts.map(({ english: said }, i) => said + " ".repeat(i));
  const english = partsToShow(placed, (said) => holds(said.trimEnd()) || parts[placed.indexOf(said)]?.matched === true, knows);
  const reads = ({ text, matched }: OpenPart, i: number) => {
    const written = text.normalize("NFKC");
    if (isJapanese(text)) return !JA_AGAINST.test(written) && !JA_DOUBT.test(written) && !HAVE.test(written) && (JA_ASKS.test(written.trim()) || !strange(text, matched, refusal, false));
    return !ROMAJI_DOUBT.test(text) && (!matched || english.includes(placed[i]!));
  };
  if (!english.length || parts.some((part, i) => !part.matched && !reads(part, i))) return [];
  // After something that may be a no, a bare item may belong to it, until they ask again.
  let doubting = false;
  const plain = parts.filter((part, i) => {
    if (!reads(part, i)) doubting = true;
    else if (ASKED_FOR.test(part.english) || JA_ASKS.test(part.text.trim()) || ONLY_THIS.test(part.text) || cover(mend(tokenize(part.text))).some(amount)) doubting = false;
    return !doubting && part.matched && reads(part, i) && english.includes(placed[i]!);
  });
  const lines = new Set(plain.flatMap(({ text }) => look(text).found.map(({ line }) => line.id)));
  const asked = plain.flatMap(({ text }) => goodsIn(text));
  const doubted = parts.filter((part) => !plain.includes(part)).flatMap(({ text }) => goodsIn(text)).filter((word) => !asked.some((other) => sameThing(word, other)));
  return clear(found.filter(({ line }) => lines.has(line.id)), doubted);
}
/** Takes off any card that prints what was ruled out, and any drawing that shows it. */
function answer(typed: string): Result {
  const without = byName(typed) ? null : takeOut(typed);
  const result = decide(typed, without);
  if (!result.no) return result;
  const denied = [...(without?.denied ?? []), ...split(typed).flatMap(({ text }) => read(text).denied)];
  if (!denied.length) return result;
  // Ajinomoto is a seasoning and a maker, and no card says who made it.
  if (denied.some((word) => /^(?:ajinomoto|味の素)$/.test(word) || MAKERS.has(word))) return { found: [], other: { topic: "general", text: typed }, diet: true, no: true };
  const found = clear(result.found, denied);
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

/** "We run a nut-free kitchen" is about everything they cook. */
const VENUE = /^(?:kitchen|hotel|キッチン|きっちん|厨房|ホテル|ほてる|客室)$/;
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
    const things = cover(tokenize(parts[at]!.text)).filter((piece) => ["product", "elsewhere", "other", ...(parts[at]!.amount ? ["left"] : [])].includes(piece.kind) && thing(piece) && !VENUE.test(piece.text) && !NASHI.test(piece.text) && !/free|less$/.test(piece.text));
    const left = things.filter(({ text }) => !foods.includes(text)).length - (foods.includes(A_FOOD) || foods.includes(A_FOOD_EN) ? 1 : 0);
    if ((kind === "suitable" && PERSON.test(parts[at]!.text)) || left < 1) return nothing;
  }
  const also: string[] = [];
  let rest = false;
  const found = new Map<GoodsId, Found>();
  const clear = parts.map((part, i) => !refused.some((at) => at !== i && reaches(part, parts[at]!, i < at, parts.slice(Math.min(i, at) + 1, Math.max(i, at) + 1))));
  read.forEach((result, i) => {
    const rows = clear[i] ? result.found : [];
    const left = !rows.length && !(result.alcohol && !refused.length) && leftover(parts[i]!.text);
    if (left && !named(left, parts[i]!.text)) rest = true;
    else if (left) also.push(left);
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
    rest: rest || undefined,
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
